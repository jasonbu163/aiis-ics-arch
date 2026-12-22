// PW 分页结果及解包错误
export interface Page<T> { items: T[]; total: number; page: number; pageSize: number; totalPages: number }
export interface ApiError extends Error { code?: number; errorCode?: string; error_code?: string; data?: unknown }

interface Failure {
  response?: { status?: number; data?: { errorCode?: string; details?: { field?: string; reason?: string }; detail?: unknown; message?: string } }
  code?: number
  errorCode?: string
  error_code?: string
  data?: { errorCode?: string }
  message?: string
}

export function apiFailure(error: unknown): Failure {
  return error && typeof error === 'object' ? error as Failure : {}
}
