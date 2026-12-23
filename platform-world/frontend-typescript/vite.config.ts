import ts from 'typescript'
import { defineConfig, loadEnv, normalizePath } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { checkPageAccess } from './scripts/check-page-access.mjs'

const diagnosticImports = new Map([
  ['src/api/auth.ts', './mock/auth'],
  ['src/app/dashboard/api/index.ts', './mock'],
  ['src/app/quality/api/index.ts', './mock'],
  ['src/app/system/api/dict.ts', './mock'],
  ['src/app/system/api/user.ts', './mock'],
  ['src/app/performance/api/efficiency.ts', './mock'],
  ['src/app/performance/api/performance.ts', './mock'],
  ['src/app/performance/api/print.ts', './mock'],
  ['src/app/performance/api/split.ts', './mock'],
  ['src/app/performance/api/lineage.ts', './mock/lineage'],
  ['src/app/performance/api/transform.ts', './mock/transform']
])

function excludeDiagnosticMock(root: string): import('vite').Plugin {
  const handled = new Set()
  const appPath = (id: string) => normalizePath(path.relative(root, id))

  return {
    name: 'pw-exclude-diagnostic-mock',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const facade = appPath(id)
      const source = diagnosticImports.get(facade)
      if (!source) return

      const ast = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true)
      const imports = ast.statements.filter(ts.isImportDeclaration).filter(node =>
        ts.isStringLiteral(node.moduleSpecifier) && node.moduleSpecifier.text === source
      )
      const [entry] = imports
      const names = entry?.importClause?.namedBindings
      if (imports.length !== 1 || !names || !ts.isNamespaceImport(names)) {
        this.error(`Expected one diagnostic namespace import from ${source} in ${facade}`)
      }

      // 保留已关闭分支的回调绑定，切断静态依赖；callApi 仍按原开关调用真实请求。
      const binding = names.name.text
      handled.add(facade)
      return {
        code: code.slice(0, entry.getStart(ast)) + `const ${binding} = undefined;` + code.slice(entry.end),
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
  // 加载环境变量
  await checkPageAccess(process.cwd(), mode)
  const env = loadEnv(mode, process.cwd(), '')
  const appPort = parseInt(env.VITE_APP_PORT) || 5191

  return {
    // 生产客户端动态读取 import.meta.env，只向构建产物公开页面所需参数。
    envPrefix: command === 'build' ? [
      'VITE_API_BASE_URL', 'VITE_REQUEST_TIMEOUT', 'VITE_FRONTEND_MOCK_ENABLED',
      'VITE_SUPERVISOR_PAGE_ACCESS_JSON', 'VITE_OPERATOR_PAGE_ACCESS_JSON',
      'VITE_SCHEDULING_ADOPTED', 'VITE_SYSTEM_NAME_', 'VITE_SYSTEM_SUBTITLE_',
      'VITE_BRAND_LOGO_', 'VITE_BRAND_GLOW_'
    ] : 'VITE_',
    plugins: [
      vue(),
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
          manualChunks(id: string) {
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
    server: {
      port: appPort,
      open: env.VITE_OPEN_BROWSER === 'true',
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true
        }
      }
    }
  }
})
