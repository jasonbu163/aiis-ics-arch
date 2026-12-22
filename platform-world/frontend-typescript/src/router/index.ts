import { isAxiosError } from 'axios'
/**
 * 文件路径: /frontend-typescript/src/router/index.ts
 * 功能描述: 消费统一模块 Registry，配置认证壳、默认入口及一致的页面访问 gate。
 */
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'
import { moduleRegistry, moduleRoutes } from '@/app/moduleRegistry'
import { canAccessRoute, defaultAuthenticatedPath } from '@/app/moduleManifest'

const routes = [
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    meta: { requiresAuth: false },
    children: [{
      path: '', name: 'Login', component: () => import('@/pages/login/index.vue'),
      meta: { titleKey: 'breadcrumb.login', requiresAuth: false }
    }]
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: () => defaultAuthenticatedPath(moduleRegistry, useUserStore()),
    children: moduleRoutes as import('vue-router').RouteRecordRaw[]
  }
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach(async (to, from, next) => {
  if (to.name === 'Login') return next()
  const access = useUserStore()
  if (!access.isLoggedIn) return next('/login')
  if (!from.matched.length) {
    try {
      await access.refreshSession()
    } catch (error) {
      if ((isAxiosError(error) && error.response?.status === 401) || (error instanceof Error && 'code' in error && error.code === 401)) {
        access.clearSession()
        return next('/login')
      }
      // 临时网络故障保留原页面入口，未确认能力时隐藏受控操作。
    }
  }
  // 必须匹配活动 Registry；未知/已删除 URL 和残留 pageId grant 均不能重建页面。
  const matched = to.matched.at(-1)
  const canonical = matched?.aliasOf || matched
  const route = moduleRegistry.routeRecords.find(route => route.name !== undefined
    ? route.name === canonical?.name : route.path === canonical?.path)
  if (!route || !canAccessRoute({ ...route, meta: to.meta }, access)) {
    const fallback = defaultAuthenticatedPath(moduleRegistry, access)
    return next(fallback !== to.path ? fallback : '/login')
  }
  next()
})

export default router
