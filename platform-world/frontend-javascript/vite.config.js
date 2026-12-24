import { defineConfig, loadEnv, normalizePath } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { localBusiness } from './scripts/local-business.mjs'
import { checkPageAccess } from './scripts/check-page-access.mjs'

const diagnosticImports = new Map([
  ['src/api/auth.js', './mock/auth'],
  ['src/app/dashboard/api/index.js', './mock'],
  ['src/app/quality/api/index.js', './mock'],
  ['src/app/system/api/dict.js', './mock'],
  ['src/app/system/api/user.js', './mock'],
  ['src/app/performance/api/efficiency.js', './mock'],
  ['src/app/performance/api/performance.js', './mock'],
  ['src/app/performance/api/print.js', './mock'],
  ['src/app/performance/api/split.js', './mock'],
  ['src/app/performance/api/lineage.js', './mock/lineage'],
  ['src/app/performance/api/transform.js', './mock/transform']
])

function excludeDiagnosticMock(root) {
  const handled = new Set()
  const appPath = id => normalizePath(path.relative(root, id))

  return {
    name: 'pw-exclude-diagnostic-mock',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const facade = appPath(id)
      const source = diagnosticImports.get(facade)
      if (!source) return

      const imports = this.parse(code).body.filter(node =>
        node.type === 'ImportDeclaration' && node.source.value === source
      )
      const [entry] = imports
      if (imports.length !== 1 || entry.specifiers.length !== 1
        || entry.specifiers[0].type !== 'ImportNamespaceSpecifier') {
        this.error(`Expected one diagnostic namespace import from ${source} in ${facade}`)
      }

      // 保留已关闭分支的回调绑定，切断静态依赖；callApi 仍按原开关调用真实请求。
      const binding = entry.specifiers[0].local.name
      handled.add(facade)
      return {
        code: code.slice(0, entry.start) + `const ${binding} = undefined;` + code.slice(entry.end),
        map: null
      }
    },
    generateBundle(_, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        const leaked = Object.keys(output.modules).map(appPath).find(file =>
          /^src\/(?:api\/mock\/|app\/[^/]+\/api\/mock(?:\/|\.))/.test(file)
        )
        if (leaked) {
          this.error(`Unexpected diagnostic module ${leaked} in ${output.fileName}`)
        }
      }
      this.info(`Excluded diagnostic namespace imports from ${handled.size} facades: ${[...handled].sort().join(', ')}`)
    }
  }
}

export default defineConfig(async ({ mode, command, isPreview }) => {
  const local = command === 'serve' && !isPreview && await localBusiness(__dirname, mode)
  if (!local) await checkPageAccess(process.cwd(), mode)
  const env = local ? {} : loadEnv(mode, process.cwd(), '')
  const appPort = parseInt(env.VITE_APP_PORT) || 5190
  
  return {
    // 生产客户端动态读取 import.meta.env，只向构建产物公开页面所需参数。
    envDir: local ? local.envDir : undefined,
    envPrefix: local ? local.envPrefix : command === 'build' ? [
      'VITE_API_BASE_URL', 'VITE_REQUEST_TIMEOUT', 'VITE_FRONTEND_MOCK_ENABLED',
      'VITE_SUPERVISOR_PAGE_ACCESS_JSON', 'VITE_OPERATOR_PAGE_ACCESS_JSON',
      'VITE_SCHEDULING_ADOPTED', 'VITE_SYSTEM_NAME_', 'VITE_SYSTEM_SUBTITLE_',
      'VITE_BRAND_LOGO_', 'VITE_BRAND_GLOW_'
    ] : 'VITE_',
    plugins: [
      vue(),
      local && local.plugin,
      {
        name: 'pw-protect-local-selector',
        configResolved(config) {
          config.server.fs.deny.push('.local-business.json')
        }
      },
      command === 'build' && env.VITE_FRONTEND_MOCK_ENABLED !== 'true' && excludeDiagnosticMock(__dirname)
    ],
    define: {
      __PW_LOGIN_DEMO_ACCOUNTS__: command === 'serve' && !isPreview
        && env.VITE_LOGIN_DEMO_ACCOUNTS_ENABLED === 'true'
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) {
              return
            }

            if (id.includes('echarts')) {
              return 'vendor-echarts'
            }

            // Keep Ant components and their Vue-specific dependencies in the lazy page graph.
            if (/\/node_modules\/(?:ant-design-vue|@ant-design\/icons-vue|vue-types)\//.test(id)) {
              return
            }

            if (id.includes('vue') || id.includes('pinia') || id.includes('vue-router')) {
              return 'vendor-vue'
            }
          }
        }
      }
    },
    server: local ? local.server : {
      port: appPort,
      open: env.VITE_OPEN_BROWSER === 'true',
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: env.VITE_PROXY_TARGET || 'http://localhost:8000',
          changeOrigin: true
        }
      }
    }
  }
})
