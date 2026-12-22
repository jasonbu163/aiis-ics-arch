import type { FieldDeletion, FieldPatch, FieldKey, TaskConfig, TaskRow, TaskQuery, TaskUpdate, PlanResult } from '@/app/plan/types'
import type { Page } from '@/types/api'
/** 当前计划及字段配置，业务键原样保留。 */
import request from '@/utils/request'

const options = { suppressErrorMessage: true }

export const list = (params: TaskQuery) => request.get<Page<TaskRow>>('/plans', { ...options, params })
export const detail = (id: string) => request.get<TaskRow>(`/plans/${id}`, options)
export const upsert = (body: TaskUpdate) => request.post<PlanResult>('/plans/upsert', body, options)
export const getConfig = (module: string) => request.get<TaskConfig>('/task-field-configs', { ...options, params: { module } })
export const saveConfig = (body: {module:string;configRevision:string;changes:FieldPatch[]}) => request.put<TaskConfig>('/task-field-configs', body, options)
export const deleteField = (body: FieldKey & {configRevision:string}) => request.post<FieldDeletion>('/task-field-configs/delete', body, options)
export const deleteSharedFields = (body: {fields:FieldKey[];configRevision:string}) => request.post<FieldDeletion>('/task-field-configs/batch-delete', body, options)
export const deleteLocalFields = (body: {fields:FieldKey[];configRevision:string;module:string}) => request.post<FieldDeletion>('/task-field-configs/local/batch-delete', body, options)
