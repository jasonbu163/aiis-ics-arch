import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import type { ApiError } from '../types/api'
export interface Credentials { username: string; password: string }
export interface User { id: number; username: string; role: string; name: string; capabilities?: string[]; phone?: string | null; email?: string | null; status?: string; isActive?: boolean }
interface LoginResult { accessToken: string; refreshToken: string; user: User }
interface Envelope<T> { code: number; message: string; data: T; detail?: string; errorCode?: string; error_code?: string }
/**
 * 文件路径: /frontend-typescript/src/api/auth.ts
 * 功能描述: 用户认证相关 API 接口封装
 * 主要功能:
 *   - 用户登录/登出
 *   - 获取当前用户信息
 *   - Token 刷新
 */
import axios from 'axios'
import API_CONFIG from '@/config/api'
import { callApi } from './mockMode'
import * as mockApi from './mock/auth'

const authRequest = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT
})

const isLoginRequest = (config: AxiosRequestConfig) => config?.url?.split('?')[0]?.endsWith('/auth/login')

authRequest.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

const unwrapAuthResponse = <T>(response: AxiosResponse<T | Envelope<T>>): T => {
  const body = response?.data

  if (!body || typeof body !== 'object' || !('code' in body)) {
    return body as T
  }

  if (body.code === 200) {
    return body.data
  }

  const error: ApiError = new Error(body.message || body.errorCode || 'auth_request_failed')
  error.code = body.code
  error.errorCode = body.errorCode
  error.data = body.data
  throw error
}

const requestAuthContract = async <T>(config: AxiosRequestConfig) => {
  try {
    return unwrapAuthResponse<T>(await authRequest(config))
  } catch (caught) {
    if (!(caught instanceof Error)) throw caught
    const error = caught as ApiError & {response?: AxiosResponse<Envelope<unknown>>}
    if (error?.response?.data) {
      const body = error.response.data
      error.code = body.code || error.response.status || error.code
      error.errorCode = body.errorCode || error.error_code || error.errorCode
      error.data = body.data || error.data
      error.message = body.message || body.detail || error.message
    }
    if ((error?.response?.status === 401 || error?.code === 401) && !isLoginRequest(config)) {
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      window.location.href = '/login'
    }
    throw error
  }
}

/**
 * 用户登录
 * @param {Object} data - 登录信息 { username, password }
 */
export async function login(data: Credentials) {
  return callApi(
    () => mockApi.login(data),
    () => requestAuthContract<LoginResult>({ method: 'post', url: '/auth/login', data }),
    'auth.login'
  )
}

/**
 * 用户登出
 */
export async function logout() {
  return callApi(
    () => mockApi.logout(),
    () => requestAuthContract({ method: 'post', url: '/auth/logout' }),
    'auth.logout'
  )
}

/**
 * 获取当前用户信息
 */
export async function getCurrentUser() {
  return callApi(
    () => mockApi.getCurrentUser(),
    () => requestAuthContract<User>({ method: 'get', url: '/auth/me' }),
    'auth.getCurrentUser'
  )
}

/**
 * 更新当前用户资料
 * @param {Object} data - { name, phone, email }
 */
export async function updateCurrentUserProfile(data: Partial<User>) {
  return callApi(
    () => mockApi.updateCurrentUserProfile(data),
    () => requestAuthContract<User>({ method: 'patch', url: '/auth/me', data }),
    'auth.updateCurrentUserProfile'
  )
}

/**
 * 当前用户修改密码
 * @param {Object} data - { oldPassword, newPassword }
 */
export async function changeCurrentUserPassword(data: { oldPassword: string; newPassword: string }) {
  return callApi(
    () => mockApi.changeCurrentUserPassword(),
    () => requestAuthContract<{ requiresRelogin: boolean; requires_relogin?: boolean }>({ method: 'patch', url: '/auth/me/password', data }),
    'auth.changeCurrentUserPassword'
  )
}

/**
 * 刷新 Token
 * @param {Object} data - { refresh_token }
 */
export async function refreshToken(data: {refreshToken?: string; refresh_token?: string}) {
  return callApi(
    () => mockApi.refreshToken(),
    () => requestAuthContract<{accessToken: string}>({ method: 'post', url: '/auth/refresh', data }),
    'auth.refreshToken'
  )
}
