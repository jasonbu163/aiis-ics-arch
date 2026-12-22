export interface UserRow { id:number; username:string; name:string; role:string; status:string; email?:string|null; phone?:string|null; createdAt:string | null; updatedAt?: string | null; isActive?: boolean }
export type UserQuery = { page?: number; pageSize?: number; username?: string; role?: string }
export type UserCreate = {username: string; password: string; name: string; role?: string; phone?: string | null; email?: string | null}
export type UserUpdate = {name?: string | null; role?: string | null; isActive?: boolean | null; status?: string | null; phone?: string | null; email?: string | null}
export type PasswordReset = {newPassword: string}
interface UserList { page:number; pageSize:number; items:UserRow[]; total:number }
interface Envelope<T> {code:number; data:T; message?:string; detail?:string; errorCode?:string}
import type { ApiError } from '@/types/api'
import type { AxiosRequestConfig, AxiosResponse } from 'axios'
/**
 * 文件路径: /frontend-typescript/src/app/system/api/user.ts
 * 功能描述: 用户管理相关 API 接口封装
 * 主要功能:
 *   - 用户列表查询
 *   - 用户详情获取
 *   - 用户创建/更新/删除
 *   - 直接消费后端统一契约
 */
import axios from 'axios'
import API_CONFIG from '@/config/api'
import { callApi } from '@/api/mockMode'
import * as mockApi from './mock'

const systemUserRequest = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT
})

systemUserRequest.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function isUserEnvelope<T>(body: T | Envelope<T>): body is Envelope<T> {
  return !!body && typeof body === 'object' && 'code' in body
}

const unwrapUserResponse = <T>(response: AxiosResponse<Envelope<T> | T>):T => {
  const body = response?.data

  if (!isUserEnvelope(body)) {
    return body
  }

  if (body.code === 200) {
    return body.data
  }

  const error: ApiError = new Error(body.message || body.errorCode || 'system_user_request_failed')
  error.code = body.code
  error.errorCode = body.errorCode
  error.data = body.data
  throw error
}

const requestUserContract = async <T>(config: AxiosRequestConfig):Promise<T> => {
  try {
    return unwrapUserResponse<T>(await systemUserRequest<Envelope<T> | T>(config))
  } catch (cause) {
    if (!(cause instanceof Error)) throw cause
    const error = cause as ApiError & { response?: AxiosResponse<Envelope<unknown>> }
    if (error?.response?.data) {
      const body = error.response.data
      error.code = body.code || error.response.status || error.code
      error.errorCode = body.errorCode || error.error_code || error.errorCode
      error.data = body.data || error.data
      error.message = body.message || body.detail || error.message
    }
    if (error?.response?.status === 401 || Number(error?.code) === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      window.location.href = '/login'
    }
    throw error
  }
}

/**
 * 获取用户列表
 * @param {Object} params - 查询参数 { page, page_size, username, role }
 */
export async function getUserList(params: UserQuery) {
  return callApi(
    () => mockApi.getUserList(params),
    () => requestUserContract<UserList>({ method: 'get', url: '/users', params }),
    'user.getUserList'
  )
}

/**
 * 获取用户详情
 * @param {number} id - 用户 ID
 */
export async function getUserById(id: number) {
  return callApi(
    () => mockApi.getUserById(id),
    () => requestUserContract<UserRow>({ method: 'get', url: `/users/${id}` }),
    'user.getUserById'
  )
}

/**
 * 创建用户
 * @param {Object} data - 用户数据 { username, name, password, role, phone, email }
 */
export async function createUser(data: UserCreate) {
  return callApi(
    () => mockApi.createUser(data),
    () => requestUserContract<UserRow>({ method: 'post', url: '/users', data }),
    'user.createUser'
  )
}

/**
 * 更新用户
 * @param {number} id - 用户 ID
 * @param {Object} data - 更新数据 { name, role, phone, email }
 */
export async function updateUser(id: number, data: UserUpdate) {
  return callApi(
    () => mockApi.updateUser(id, data),
    () => requestUserContract<UserRow>({ method: 'put', url: `/users/${id}`, data }),
    'user.updateUser'
  )
}

/**
 * 重置目标用户密码
 * @param {number} id - 用户 ID
 * @param {Object} data - { newPassword }
 */
export async function resetUserPassword(id: number, data: PasswordReset) {
  return callApi(
    () => mockApi.resetUserPassword(id, data),
    () => requestUserContract<{requiresRelogin: boolean}>({ method: 'patch', url: `/users/${id}/password`, data }),
    'user.resetUserPassword'
  )
}

/**
 * 删除用户
 * @param {number} id - 用户 ID
 */
export async function deleteUser(id: number) {
  return callApi(
    () => mockApi.deleteUser(id),
    () => requestUserContract<null>({ method: 'delete', url: `/users/${id}` }),
    'user.deleteUser'
  )
}
