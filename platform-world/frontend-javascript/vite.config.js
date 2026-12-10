import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import { checkPageAccess } from './scripts/check-page-access.mjs'

export default defineConfig(async ({ mode, command, isPreview }) => {
  // 加载环境变量
  await checkPageAccess(process.cwd(), mode)
  const env = loadEnv(mode, process.cwd(), '')
  const appPort = parseInt(env.VITE_APP_PORT) || 5190
  
  return {
    plugins: [vue()],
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
    server: {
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
