/** 设备状态的真实查询与管理员配置接口。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const quiet = { suppressErrorMessage: true }
export const equipmentOptions = (includeDeleted?: boolean) => request.get<D.Device[]>('/equipment/observation-options', {
  ...quiet, params: includeDeleted ? { includeDeleted: true } : undefined
})
export const latestCards = (params: { equipmentId: string; pageKey: string; taskNo?: string }, language: string) => request.get<D.Snapshot>('/equipment/latest-cards', { ...quiet, params, headers: { 'Accept-Language': language } })
export const sampledTasks = (equipmentId: string) => request.get<{ equipmentId: string; mostRecentTaskNo: string | null; tied: boolean; tasks: D.Task[] }>('/equipment/sampled-tasks', { ...quiet, params: { equipmentId } })
export const metricGroups = () => request.get<D.Group[]>('/equipment/metric-groups', quiet)
export const createMetricGroup = (data: D.GroupInput) => request.post<D.Group>('/equipment/metric-groups', data)
export const updateMetricGroup = (key: string, data: D.GroupPatch) => request.patch<D.Group>(`/equipment/metric-groups/${encodeURIComponent(key)}`, data)
export const metrics = () => request.get<D.Metric[]>('/equipment/metric-configs', quiet)
export const createMetric = (data: D.MetricInput) => request.post<D.Metric>('/equipment/metric-configs', data)
export const updateMetric = (key: string, data: D.MetricPatch) => request.patch<D.Metric>(`/equipment/metric-configs/${encodeURIComponent(key)}`, data)
export const bindings = (params?: { target?: string; groupKey?: string }) => request.get<{ items: D.Slot[] }>('/equipment/metric-slot-bindings', { ...quiet, params })
export const createBinding = (data: D.SlotInput) => request.post<D.Slot>('/equipment/metric-slot-bindings', data)
export const updateBinding = (target: string, group: string, slot: number, data: D.SlotPatch) => request.patch<D.Slot>(
  `/equipment/metric-slot-bindings/${encodeURIComponent(target)}/${encodeURIComponent(group)}/${slot}`, data)
export const observationListColumns = (target: string) => request.get<{ items: D.Slot[] }>('/equipment/observation-list-columns', { ...quiet, params: { target } })
export const cards = () => request.get<D.Card[]>('/equipment/card-configs', quiet)
export const createCard = (data: D.CardInput) => request.post<D.Card>('/equipment/card-configs', data)
export const updateCard = (key: string, data: D.CardPatch) => request.patch<D.Card>(`/equipment/card-configs/${encodeURIComponent(key)}`, data)
export const latestList = (params?: D.LatestQuery) => request.get<Page<D.Sample>>('/equipment/admin/latest-snapshots', { ...quiet, params })
export const latestDetail = (id: string | number) => request.get<D.Sample>(`/equipment/admin/latest-snapshots/${encodeURIComponent(id)}`, quiet)
export const updateLatest = (id: string | number, data: { remark?: string | null }) => request.patch<D.Sample>(`/equipment/admin/latest-snapshots/${encodeURIComponent(id)}`, data)

const sourcePath = (key: string) => '/equipment/write-sources/' + (
  key === '.' || key === '..' ? key.replaceAll('.', '%252E') : encodeURIComponent(key)
)
export const writeSources = () => request.get<D.Source[]>('/equipment/write-sources', quiet)
export const createWriteSource = (data: D.SourceInput) => request.post<D.Source>('/equipment/write-sources', data, quiet)
export const updateWriteSource = (key: string, data: Omit<D.SourceInput, 'sourceKey'>) => request.patch<D.Source>(sourcePath(key), data, quiet)
export const deleteWriteSource = (key: string) => request.delete<{ sourceKey: string; deleted: true }>(sourcePath(key), quiet)
