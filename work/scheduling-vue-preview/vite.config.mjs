// 排班界面候选独立构建，复用 Core 前端的锁定依赖和公共组件。
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'

export default {
  base: './',
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('../../frontend-js/src', import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return
          if (id.includes('/element-plus/')) return 'vendor-element-plus'
          if (id.includes('/@element-plus/icons-vue/')) return 'vendor-element-icons'
          if (/\/(?:@vue|@intlify|vue|vue-router|vue-i18n|pinia)\//.test(id)) return 'vendor-vue'
        },
      },
    },
  },
}
