// 本模块的接口数据与视图模型。
export interface Series {
  metricKey: string
  groupKey?: string
  enabled: boolean
  lineStyle?: 'solid' | 'dashed'
  color?: string
  sortOrder?: number
}
export interface Curve {
  curveGroupKey: string
  titleZh: string
  titleEn: string
  category: 'temperature' | 'drive' | 'cleaning'
  series: Series[]
  sortOrder: number
  enabled: boolean
}
export interface Anchor {
  from: string
  to: string
  equipmentId: string
  taskNo?: string
}
export interface ChartPoint {
  observedAt: string
  value: number|null
  present: boolean
}
export interface ChartSeries {
  metricKey: string
  label: string
  meterId?: string
  groupKey: string
  groupLabel?: string
  decimals?: number
  intervalSeconds?: number
  unit?: string
  lineStyle?: string
  points: ChartPoint[]
  color?: string
}
export interface ChartGroup {
  curveGroupKey: string
  title: string
  series: ChartSeries[]
  unit: string | null
}
export interface History {
  groups: ChartGroup[]
  equipmentId: string
  taskNo: string | null
}
