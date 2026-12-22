// 本模块的接口数据与视图模型。
export interface Meter {
  meterId: string
  nameEn: string
  nameZh: string
  readRoles: string[]
}
export interface Group {
  groupKey: string
  nameEn: string
  nameZh: string
  enabled: boolean
  sortOrder: number
}
export interface Metric {
  rules: { continuityConfirmed?: boolean; maxGapSeconds?: number }
  firstUsedAt?: string
  meterId: string
  groupKey: string
  metricKey: string
  nameEn: string
  nameZh: string
  unit: string
  quantityKey: string
  measurementMode: 'cumulative' | 'interval' | 'instantaneous'
  valueType: 'number'
  decimals: number
  slotNo: number
  enabled: boolean
  listOrder: number
  listVisible: boolean
}
export interface Binding {
  meterId: string
  metricKey: string
  enabled: boolean
  lineStyle: 'solid' | 'dashed'
}
export interface Curve {
  curveGroupKey: string
  groupKey: string
  titleEn: string
  titleZh: string
  series: Binding[]
  enabled: boolean
  sortOrder: number
}
export interface Source {
  sourceKey: string
  nameZh: string
  nameEn: string
  name: string
  enabled: boolean
  firstUsedAt: string
  remark: string
}
export interface Reading {
  metricKey: string
  value: number
  nameZh: string
  nameEn: string
  unit: string | null
  measurementMode: Metric['measurementMode']
}
export interface Sample {
  quality: 'good' | 'bad' | 'unknown'
  id: string
  meterId: string
  groupKey: string
  observedAt: string
  intervalStartAt: string | null
  intervalEndAt: string | null
  createdAt: string
  updatedAt: string
  values: Reading[]
  reviewMark: string
  remark: string
}
export interface PriceLabel {
  itemKey: string
  nameZh: string | null
  nameEn: string | null
  unit: string | null
}
export interface PriceItem extends PriceLabel {
  sortOrder: number
  enabled: boolean
}
export interface Price {
  observedAt: string | null
  price: string | null
  operator: string | null
  remark: string | null
  updatedAt: string | null
}
export type CurrentPrice = PriceLabel & Price
export interface Hour {
  hourStart: string
  remark: string | null
  values: Record<string, Price>
}

export interface SummaryResponse extends Summary, Required<MetricQuery> {
  measurementMode: Metric['measurementMode']
  quantityKey: string
}
export interface Summary {
  latest?: number | null
  latestObservedAt?: string
  latestState: string
  amount: number | null
  state: string
  reason?: string
  unit: string
}

export type MeterInput = Pick<Meter, 'meterId'> & Partial<Pick<Meter, 'nameZh' | 'nameEn' | 'readRoles'>>
export type GroupInput = Pick<Group, 'groupKey' | 'nameZh' | 'nameEn' | 'enabled' | 'sortOrder'>
export type MetricInput = Pick<Metric, 'meterId' | 'groupKey' | 'metricKey' | 'slotNo' |
  'nameZh' | 'nameEn' | 'valueType' | 'quantityKey' | 'measurementMode' | 'enabled'> & {
  unit?: string | null
  decimals?: number | null
  listOrder?: number | null
  listVisible?: boolean
  rules?: Metric['rules']
}
export type MetricPatch = Partial<Omit<MetricInput, 'meterId' | 'groupKey' | 'metricKey'>>
export interface PriceInput {
  nameZh: string | null
  nameEn: string | null
  unit: string | null
  sortOrder: number
  enabled: boolean
}
export interface HourInput {
  observedAt: string | null
  items: Record<string, { price: string; remark?: string }>
  remark?: string
}

export interface TargetQuery {
  meterId?: string
  groupKey?: string
}
export interface SampleQuery extends TargetQuery {
  from?: string
  to?: string
  page?: number
  pageSize?: number
}
export interface MetricQuery extends TargetQuery {
  metricKey?: string
  from?: string
  to?: string
}
