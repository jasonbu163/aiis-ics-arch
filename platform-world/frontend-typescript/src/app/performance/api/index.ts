import type { TaskConfig, TaskRow, TaskQuery, TaskUpdate, PerformanceResult } from '@/app/plan/types'
import type { Page } from '@/types/api'
/** 当前实绩与人工反馈 API；补建复用普通计划创建。 */
import request from '@/utils/request'

export { getConfig, saveConfig, deleteField, upsert as upsertPlan } from '@/app/plan/api'

const options = { suppressErrorMessage: true }

export const list = (params: TaskQuery) => request.get<Page<TaskRow>>('/performances', { ...options, params })
export const detail = (id: string) => request.get<TaskRow>(`/performances/${id}`, options)
export const upsert = (body: TaskUpdate) => request.post<PerformanceResult>('/performances/upsert', body, options)
