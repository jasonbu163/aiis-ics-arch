/** 过程曲线和管理员历史记录接口。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import type * as E from '../../equipment/types'
import request from '@/utils/request'

const quiet = { suppressErrorMessage: true }
export const monitorOptions = (includeDeleted?: boolean) => request.get<E.Device[]>('/monitor/observation-options', {
  ...quiet, params: includeDeleted ? { includeDeleted: true } : undefined
})
export const historyDefaultContext = (params?: { category: string; equipmentId?: string; taskNo?: string }) => request.get<{ recentTasks: E.Task[]; anchor: (D.Anchor & { observedAt: string }) | null; hasCurves: boolean }>('/monitor/history-default-context', { ...quiet, params })
export const historyCurves = (params: D.Anchor & { category: string }, language: string) => request.get<D.History>('/monitor/history-curves', { ...quiet, params, headers: { 'Accept-Language': language } })
export const curves = (params?: { category?: string }) => request.get<D.Curve[]>('/monitor/curve-configs', { ...quiet, params })
export const createCurve = (data: D.Curve) => request.post<D.Curve>('/monitor/curve-configs', data)
export const updateCurve = (key: string, data: Partial<Omit<D.Curve, 'curveGroupKey'>>) => request.patch<D.Curve>(`/monitor/curve-configs/${encodeURIComponent(key)}`, data)
export const historyList = (params?: E.LatestQuery & { from?: string; to?: string }) => request.get<Page<E.Sample>>('/monitor/admin/history-samples', { ...quiet, params })
export const historyDetail = (id: string | number) => request.get<E.Sample>(`/monitor/admin/history-samples/${encodeURIComponent(id)}`, quiet)
export const updateHistory = (id: string | number, data: { remark?: string | null; reviewMark?: 'abnormal' | 'reviewed' | null }) => request.patch<E.Sample>(`/monitor/admin/history-samples/${encodeURIComponent(id)}`, data)
