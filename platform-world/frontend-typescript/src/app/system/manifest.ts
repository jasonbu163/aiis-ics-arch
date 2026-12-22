/**
 * 文件路径: /frontend-typescript/src/app/system/manifest.ts
 * 功能描述: 系统模块前端 manifest，集中声明模块路由
 * 主要功能:
 *   - 暴露用户管理页面路由定义
 *   - 保持 router 实例和导航守卫仍由 src/router 统一管理
 */

export const systemModule = {
  name: 'system',
  enabled: true,
  order: 200,
  navigation: { titleKey: 'system.title', icon: 'Setting' },
  routes: [
    {
      path: 'system/user',
      name: 'SystemUser',
      component: () => import('./views/user/index.vue'),
      meta: {
        titleKey: 'system.user',
        pageId: 'system.user',
        parentTitleKey: 'system.title',
        navigation: { visible: true, order: 10, icon: 'User' }
      }
    }
  ]
}
