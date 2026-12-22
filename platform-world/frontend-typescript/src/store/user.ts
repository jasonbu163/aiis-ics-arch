import type { User, Credentials } from '@/api/auth'
/**
 * 文件路径: /frontend-typescript/src/store/user.ts
 * 功能描述: 用户认证状态管理，处理登录登出及用户信息
 * 主要功能:
 *   - 用户登录/登出状态管理
 *   - Token 持久化存储
 *   - 用户角色权限判断
 *   - 权限检查方法
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentUser, login as loginApi, logout as logoutApi } from '@/api/auth'
import { ROLE_PAGE_ACCESS } from '@/config/permissions'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')

  let parsedUserInfo: Partial<User> = {}
  try {
    const info = localStorage.getItem('userInfo')
    if (info) {
      const parsed = JSON.parse(info)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) parsedUserInfo = parsed
    }
  } catch (error) {
    console.error('解析 userInfo 失败:', error)
    localStorage.removeItem('userInfo')
  }

  // 本地缓存仅用于恢复身份，操作能力由当前会话重新确认。
  delete parsedUserInfo.capabilities
  const userInfo = ref(parsedUserInfo)
  const hasCapability = (action: string) => !!token.value && Array.isArray(userInfo.value.capabilities)
    && userInfo.value.capabilities.includes(action)

  const username = computed(() => userInfo.value.username || '')
  // A missing or unknown role must not inherit operator page access.
  const role = computed(() => typeof userInfo.value.role === 'string' ? userInfo.value.role : '')
  const roleName = computed(() => {
    const roleMap: Record<string, string> = {
      admin: '系统管理员',
      supervisor: '班组长',
      operator: '操作员'
    }
    return roleMap[role.value] || '未知'
  })
  const isAdmin = computed(() => role.value === 'admin')
  const isLoggedIn = computed(() => !!token.value)

  const pageAccess = computed(() => {
    const grants = Object.hasOwn(ROLE_PAGE_ACCESS, role.value) ? ROLE_PAGE_ACCESS[role.value] : undefined
    return Array.isArray(grants) ? grants : []
  })

  const hasPageAccess = (pageId: string) => {
    if (isAdmin.value) {
      return true
    }
    return pageAccess.value.includes(pageId)
  }

  const hasAnyPageAccess = (pageIds: string[]) => {
    if (isAdmin.value) {
      return true
    }
    return pageIds.some(pageId => pageAccess.value.includes(pageId))
  }

  const login = async (loginData: Credentials) => {
    try {
      const response = await loginApi(loginData)
      const accessToken = response.accessToken || ('access_token' in response && typeof response.access_token === 'string' ? response.access_token : '')
      const { user } = response

      token.value = accessToken
      userInfo.value = user

      localStorage.setItem('token', accessToken)
      localStorage.setItem('userInfo', JSON.stringify(user))

      console.log('登录成功，用户信息:', user)
      console.log('页面访问配置:', ROLE_PAGE_ACCESS[user.role] || [])

      return user
    } catch (error) {
      console.error('登录失败:', error)
      throw error
    }
  }

  const setUserInfo = (nextUserInfo: Partial<User> = {}) => {
    userInfo.value = {
      ...userInfo.value,
      ...nextUserInfo
    }
    localStorage.setItem('userInfo', JSON.stringify(userInfo.value))
  }

  const refreshSession = async () => {
    const currentToken = token.value
    if (!currentToken) return
    const user = await getCurrentUser()
    if (token.value !== currentToken) return
    setUserInfo({ ...user, capabilities: user.capabilities })
    return user
  }

  const clearSession = () => {
    token.value = ''
    userInfo.value = {}
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }

  const logout = async () => {
    try {
      await logoutApi()
    } catch (error) {
      console.error('登出失败:', error)
    } finally {
      clearSession()
    }
  }

  return {
    token,
    userInfo,
    username,
    role,
    roleName,
    isAdmin,
    isLoggedIn,
    pageAccess,
    hasCapability,
    refreshSession,
    hasPageAccess,
    hasAnyPageAccess,
    login,
    setUserInfo,
    clearSession,
    logout
  }
})
