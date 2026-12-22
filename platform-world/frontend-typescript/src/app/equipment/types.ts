// 本模块的接口数据与视图模型。
export interface Device {
  equipmentId: string
  name: string
  nameZh: string
  nameEn: string
  enabled: boolean
  sourceKey: string
  sourceName: string
}
export interface Task {
  taskNo: string
  observedAt: string
}
export interface Group {
  groupKey: string
  nameEn: string
  nameZh: string
  category: Category
  enabled: boolean
  sortOrder: number
}
export interface Metric {
  sourceGroupKey: string
  metricKey: string
  nameEn: string
  nameZh: string
  category: string
  unit: string
  decimals: number
  valueType: 'number' | 'boolean' | 'string'
}
export interface Slot {
  target: 'latest' | 'history'
  groupKey: string
  slotNo: number
  enabled: boolean
  metricKey: string
  listOrder: number
  listVisible: boolean
  nameEn: string
  nameZh: string
  unit: string
  valueType: 'number' | 'boolean' | 'string'
}
export interface Source {
  sourceKey: string
  name: string
  sourceName: string
  enabled: boolean
  firstUsedAt: string
  remark: string
}
export interface Card {
  cardKey: string
  titleEn: string
  titleZh: string
  pageKey: Category
  items: DisplayItem[]
  enabled: boolean
  sortOrder: number
}
export interface Reading {
  dataState: string
  metricKey: string
  value: string | number | boolean | null
  valueType: Metric['valueType']
  sourceGroupKey: string
  unit: string
  quality: string
  decimals: number
  label: string
  observedAt: string
}
export interface SampleValue {
  metricKey: string
  groupKey: string
  nameZh: string
  nameEn: string
  unit: string | null
  decimals: number | null
  valueType: Metric['valueType']
  value: string | number | boolean | null
}
export interface Sample {
  quality: string
  groupKeys?: string[]
  sourceRefs?: unknown
  id: string
  equipmentId: string
  taskNo: string
  groupKey: string
  observedAt: string
  sourceKey: string
  sourceName: string
  sourceDeleted: boolean
  mappingId: string
  mappingRevision: number
  producerId: string
  values: SampleValue[]
  createdAt: string
  updatedAt: string
  remark: string
  reviewMark: string
}
export interface Snapshot {
  equipmentId: string
  tied: boolean
  taskNo: string | null
  taskState: 'sampled' | 'none'
  observedAt: string | null
  cards: SnapshotCard[]
}
export interface SnapshotCard {
  items: Reading[]
  cardKey: string
  title: string
}

export type Category = 'production' | 'cleaning' | 'temperature' | 'drive'
// 数字控件清空后发送显式 null，由接口返回字段错误。成功记录仍要求数字。
export type GroupInput = Omit<Group, 'sortOrder'> & { sortOrder: number | null }
export type GroupPatch = Partial<Omit<GroupInput, 'groupKey'>>
export type MetricInput = Pick<Metric, 'metricKey' | 'sourceGroupKey' | 'category' | 'nameZh' | 'nameEn' | 'valueType'> & {
  unit?: string | null
  decimals?: number | null
}
export type MetricPatch = Partial<Omit<MetricInput, 'metricKey' | 'sourceGroupKey' | 'category'>>
export type SlotInput = Pick<Slot, 'target' | 'groupKey' | 'metricKey' | 'enabled'> & { slotNo: number | null }
export interface SlotPatch {
  enabled?: boolean | null
  listVisible?: boolean | null
  listOrder?: number | null
}
export interface DisplayItem {
  metricKey: string
  enabled: boolean
}
export type CardInput = Omit<Card, 'sortOrder'> & { sortOrder: number | null }
export type CardPatch = Partial<Omit<CardInput, 'cardKey'>>
export interface SourceInput {
  sourceKey: string
  name?: string | null
  enabled?: boolean
}
export interface LatestQuery {
  equipmentId?: string
  groupKey?: string
  taskNo?: string
  page?: number
  pageSize?: number
}
