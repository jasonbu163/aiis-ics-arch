/**
 * 文件路径: /frontend-typescript/src/utils/request.ts
 * 功能描述: Axios HTTP 请求封装，统一处理请求和响应拦截
 * 主要功能:
 *   - 请求拦截器：自动添加 Token 认证头
 *   - 保持请求/响应字段命名与后端契约一致
 *   - 响应拦截器：统一错误处理和消息提示
 *   - 401 未授权自动跳转登录页
 */
import axios, { type AxiosRequestConfig } from 'axios'
import i18n from '@/locales'
import API_CONFIG from '../config/api'
import { notify } from '@/components/common/pwFeedback'

const request = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
})

const isLoginRequest = (config?: AxiosRequestConfig) => config?.url?.split('?')[0]?.endsWith('/auth/login')

request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

let redirecting = false
const categories: Record<number, string> = {
  401: 'unauthorized', 403: 'forbidden', 404: 'notFound', 409: 'conflict',
  422: 'invalidInput', 500: 'server', 503: 'notReady'
}

function failure(config: AxiosRequestConfig, status: number, body: Record<string, unknown> | null, cause: import('axios').AxiosError | null = null, invalid = false) {
  const code = typeof body?.code === 'number' ? body.code : undefined
  const nested = record(body?.data) ? body.data : undefined
  const errorCode = body?.errorCode ?? body?.error_code ?? nested?.errorCode ?? nested?.error_code
  const effective = status >= 400 ? status : code
  const kind = axios.isCancel(cause) ? 'cancelled'
    : invalid ? 'malformed'
    : effective === 401 || effective === 403 ? categories[effective]
    : errorCode === 'plc_facts_v2.scope_rejected' ? 'forbidden'
    : typeof errorCode === 'string' && errorCode.endsWith('.not_adopted') ? 'notAdopted'
    : typeof errorCode === 'string' && errorCode.endsWith('.not_ready') ? 'notReady'
    : categories[effective ?? 0] ?? (['ECONNABORTED', 'ETIMEDOUT'].includes(cause?.code ?? '') ? 'timeout'
      : !status && (cause?.request || cause?.code === 'ERR_NETWORK') ? 'offline' : 'unknown')
  const message = i18n.global.t(`common.request.${kind}`)
  // 旧表单依赖字段路径和业务原因。丢弃调试信息、输入原文和服务端消息。
  const details = record(body?.details) ? { field: body.details.field, reason: body.details.reason } : undefined
  const detail = effective === 422 && Array.isArray(body?.detail)
    ? body.detail.map(issue => ({ loc: issue?.loc })) : undefined
  const data = { code, errorCode, error_code: errorCode, details, detail, message }
  const error = Object.assign(new Error(message), {
    code: code ?? cause?.code, errorCode, error_code: errorCode, kind,
    phase: status ? 'response' : cause?.request ? 'transport' : 'request',
    response: status ? { status, data } : undefined, data,
    __CANCEL__: kind === 'cancelled'
  })
  if (!isLoginRequest(config) && kind !== 'cancelled') {
    if (kind === 'unauthorized') {
      if (!redirecting) {
        redirecting = true
        localStorage.removeItem('token')
        window.location.href = '/login'
      }
    } else if (!config?.suppressErrorMessage) notify.error(message)
  }
  return Promise.reject(error)
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

const nonempty = (value: unknown) => typeof value === 'string' && value.length > 0
const nullableText = (value: unknown) => value === null || typeof value === 'string'
const dbNumber = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 65535
const sourceType = (value: unknown) => value === 'daa' || value === 'external'

function sampleIdentity(row: Record<string, unknown>) {
  return nonempty(row.instanceId) && nonempty(row.sourceGeneration) && nonempty(row.sampleId)
    && typeof row.sourceSeq === 'string' && /^[1-9][0-9]*$/.test(row.sourceSeq)
}

function validSummary(row: Record<string, unknown>) {
  return sampleIdentity(row) && nonempty(row.plcId) && dbNumber(row.dbNumber)
    && typeof row.id === 'string' && /^[1-9][0-9]*$/.test(row.id)
    && nullableText(row.groupId) && nullableText(row.configRevision)
    && (row.sourceType === null || sourceType(row.sourceType))
    && nonempty(row.sampledAt) && nonempty(row.storedAt)
    && typeof row.pointCount === 'number' && Number.isInteger(row.pointCount) && row.pointCount > 0 && row.pointCount <= 1024
}

// 历史原始点允许省略名称和原因，实时点的两个键都必须存在。
function validPoint(row: unknown, latest: boolean) {
  if (!record(row) || !nonempty(row.pointId) || !nonempty(row.dataType) || !nonempty(row.observedAt)) return false
  if ((latest || 'name' in row) && typeof row.name !== 'string') return false
  if ((latest || 'reason' in row) && !nullableText(row.reason)) return false
  if (latest && (!sampleIdentity(row) || !sourceType(row.sourceType))) return false
  if (row.quality === 'bad') return row.value === null && nonempty(row.reason)
  return row.quality === 'good' && row.reason == null
    && (typeof row.value === 'boolean' || typeof row.value === 'string' || Number.isFinite(row.value))
}

function validSource(row: unknown) {
  return record(row) && ['plcId', 'registrationRevision', 'instanceId', 'sourceGeneration', 'createdAt', 'updatedAt']
    .every(key => typeof row[key] === 'string' && row[key])
    && sourceType(row.sourceType)
}

function validAcquisition(config: AxiosRequestConfig, data: unknown) {
  if (!record(data)) return false
  const url = config.url?.split('?')[0] ?? ''
  if (config.method === 'post' || config.method === 'patch') {
    const outcomes = config.method === 'post' ? ['created', 'unchanged'] : ['updated', 'replaced', 'unchanged', 'deleted']
    return typeof data.outcome === 'string' && outcomes.includes(data.outcome) && validSource(data.source)
  }
  if (url.includes('/history/')) {
    const contract = data.ingestContract
    const limit = contract === 'plc-facts/v3' ? 1024 : contract == null || contract === 'plc-facts/v2' ? 512 : 0
    return validSummary(data) && Array.isArray(data.points) && data.pointCount === data.points.length
      && data.points.length <= limit && data.points.every(point => validPoint(point, false))
      && new Set(data.points.map(point => point.pointId)).size === data.points.length
  }
  if (!Array.isArray(data.items)) return false
  if (url.endsWith('/options')) return data.items.every(row => nonempty(row?.plcId)
    && Array.isArray(row.dbNumbers) && row.dbNumbers.every(dbNumber))
  if (url.endsWith('/latest')) return data.items.every(row => validPoint(row, true))
  if (typeof data.total !== 'number' || !Number.isInteger(data.total) || data.total < data.items.length
      || typeof data.page !== 'number' || !Number.isInteger(data.page) || data.page < 1
      || typeof data.pageSize !== 'number' || !Number.isInteger(data.pageSize) || data.pageSize < 1
      || data.totalPages !== Math.ceil(data.total / data.pageSize)) return false
  if (url.endsWith('/acquisition-sources')) return data.items.every(validSource)
  if (url.endsWith('/history')) return data.items.every(row => record(row) && validSummary(row))
  return data.items.every(row => nonempty(row?.plcId) && dbNumber(row.dbNumber) && validPoint(row, true))
}

request.interceptors.response.use(
  ({ config, data, status }) => {
    if (config.responseType === 'blob' || config.responseType === 'arraybuffer') return data
    const acquisition = /^\/(acquisition-data\/|admin\/acquisition-sources)/.test(config.url ?? '')
    if (!data || typeof data !== 'object' || !Object.hasOwn(data, 'code')) {
      return acquisition ? failure(config, status, data, null, true) : data
    }
    if (data.code !== 200) return failure(config, status, data, null, typeof data.code !== 'number')
    if (acquisition && !validAcquisition(config, data.data)) return failure(config, status, data, null, true)
    return data.data
  },
  error => failure(error.config, error.response?.status ?? 0, error.response?.data, error)
)

declare module 'axios' {
  interface AxiosRequestConfig { suppressErrorMessage?: boolean }
}

// 拦截器已经解包 data，Axios 的第二个类型参数对应拦截后的返回值。
export default {
  get: <T = unknown>(url: string, config?: AxiosRequestConfig) => request.get<unknown,T>(url, config),
  delete: <T = unknown>(url: string, config?: AxiosRequestConfig) => request.delete<unknown,T>(url, config),
  post: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => request.post<unknown,T>(url, data, config),
  put: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => request.put<unknown,T>(url, data, config),
  patch: <T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig) => request.patch<unknown,T>(url, data, config)
}
