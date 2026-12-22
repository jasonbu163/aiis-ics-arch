/**
 * 文件路径: /frontend-typescript/src/app/auxiliary/manifest.ts
 * 功能描述: 辅助模块前端 manifest，集中声明模块路由
 * 主要功能:
 *   - 暴露班组页面路由定义
 *   - 保持 router 实例和导航守卫仍由 src/router 统一管理
 */

export const auxiliaryModule = {
  name: 'auxiliary',
  enabled: true,
  navigation: { titleKey: 'auxiliary.title', icon: 'Tools' },
  order: 60,
  routes: [
    {
      path: 'auxiliary/shift',
      name: 'AuxiliaryShift',
      component: () => import('../scheduling/views/LegacyEntry.vue'),
      meta: {
        titleKey: 'auxiliary.shift.title',
        pageId: 'auxiliary.shift',
        parentTitleKey: 'auxiliary.title',
        navigation: { visible: false, order: 20, icon: 'Timer' }
      }
    }
  ]
}
