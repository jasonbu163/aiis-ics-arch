/** 能耗统计、表计配置与样本标注的现有登录接口。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const quiet = { suppressErrorMessage: true }
export const energyOptions = () => request.get<D.Meter[]>('/energy/consumption/options', quiet)
export const energyDefinitions = (meterId?: string) => request.get<D.Metric[]>('/energy/consumption/definitions', { ...quiet, params: { meterId } })
export const energyLatestTarget = (params?: D.MetricQuery) => request.get<Pick<D.Sample, 'meterId' | 'groupKey' | 'observedAt'> | null>('/energy/consumption/latest-target', { ...quiet, params })
export const energySamples = (params: D.SampleQuery & { meterId: string }) => request.get<Page<D.Sample>>('/energy/consumption/samples', { ...quiet, params })
export const energySummary = (params: Required<D.MetricQuery>) => request.get<D.SummaryResponse>('/energy/consumption/summary', { ...quiet, params })
export const energyConfigs = (params?: D.TargetQuery) => request.get<D.Metric[]>('/energy/metric-configs', { ...quiet, params })
export const createEnergyConfig = (data: D.MetricInput) => request.post<D.Metric>('/energy/metric-configs', data)
export const updateEnergyConfig = (meterId: string, groupKey: string, metricKey: string, data: D.MetricPatch) =>
  request.patch<D.Metric>('/energy/metric-configs', data, { params: { meterId, groupKey, metricKey } })
export const energyAdminSamples = (params?: D.SampleQuery) => request.get<Page<D.Sample>>('/energy/admin/consumption-samples', { ...quiet, params })
export const updateEnergySample = (id: string | number, data: { remark?: string | null; reviewMark?: 'abnormal' | 'reviewed' | null }) => request.patch<D.Sample>(`/energy/admin/consumption-samples/${encodeURIComponent(id)}`, data)

const sourcePath = (key: string) => '/energy/write-sources/' + (
  key === '.' || key === '..' ? key.replaceAll('.', '%252E') : encodeURIComponent(key)
)
export const energyWriteSources = () => request.get<D.Source[]>('/energy/write-sources', quiet)
export const createEnergyWriteSource = (data: { sourceKey: string; name: string | null; enabled: boolean }) => request.post<D.Source>('/energy/write-sources', data, quiet)
export const updateEnergyWriteSource = (key: string, data: { name?: string | null; enabled: boolean }) => request.patch<D.Source>(sourcePath(key), data, quiet)
export const deleteEnergyWriteSource = (key: string) => request.delete<{ sourceKey: string; deleted: true }>(sourcePath(key), quiet)

export const energySamplingGroups = () => request.get<D.Group[]>('/energy/sampling-groups', quiet)
export const createEnergySamplingGroup = (data: D.GroupInput) => request.post<D.Group>('/energy/sampling-groups', data, quiet)
export const updateEnergySamplingGroup = (groupKey: string, data: Partial<Omit<D.GroupInput, 'groupKey'>>) =>
  request.patch<D.Group>('/energy/sampling-groups', data, { ...quiet, params: { groupKey } })

export const energyMeters = () => request.get<D.Meter[]>('/energy/meters', quiet)
export const createEnergyMeter = (data: D.MeterInput & Pick<D.Meter, 'nameZh' | 'nameEn'>) => request.post<D.Meter>('/energy/meters', data, quiet)
export const updateEnergyMeter = (data: D.MeterInput) => request.patch<D.Meter>('/energy/meters', data, quiet)

export const energyCurveGroups = (params?: { meterId?: string }) => request.get<D.Curve[]>('/energy/curve-configs-v2', { ...quiet, params })
export const energyConsumptionCurveGroups = () => request.get<D.Curve[]>('/energy/consumption/curve-configs-v2', quiet)
export const createEnergyCurveGroup = (data: D.Curve) => request.post<D.Curve>('/energy/curve-configs-v2', data, quiet)

const curvePathKey = (key: string) => {
  // 浏览器会移除单独的点段；以不同编码保留字面百分号标识。
  if (key === '.' || key === '..') return key.replaceAll('.', '%252e')
  if (key === '%2e' || key === '%2e%2e') return key.replaceAll('%2e', '%25%32%65')
  return encodeURIComponent(key)
}
export const updateEnergyCurveGroup = (key: string, data: Partial<Omit<D.Curve, 'curveGroupKey'>>) =>
  request.patch<D.Curve>(`/energy/curve-configs-v2/${curvePathKey(key)}`, data, quiet)
