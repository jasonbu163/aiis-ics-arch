/** 实绩来源、分合卷与效率统计。 */
export interface Summary {
  performanceId?:number
  effectiveWeight?:number|null
  weight?:number|null
  effectiveWeightSource?:string
  committedSourceAllocatedWeight?:number|null
  availableWeight?:number|null
  errorCode?:string
}
export interface Source extends Summary {
  id:number
  coilNo:string
  recordSource?:string
  grade?:string
  spec?:string
  createdAt?:string
  startTime?:string
  endTime?:string
  parentCoilNo?:string
  splitNo?:string
  performanceCoilNo?:string
}
export type SourceList = Source[] | Partial<Record<'list'|'data'|'records'|'rows'|'items',Source[]>>
export type Summaries = Record<string,Summary>
export interface Allocation { performanceId:number; allocatedWeight:number|null }
export interface Target {coilNo:string; grade:string; spec:string; remark:string}
export interface Split extends Target {clientId:string; allocatedWeight:number|null}
export interface Transform {id:number; transformType:string; status:string; createdAt:string; confirmedAt?:string; requestedReason?:string; lineageEntries:{performanceId?:number}[]}
export interface Trend {date:string; oee:number; availability?:number; performance?:number; quality?:number}
export interface Downtime {name?:string;value?:number;reason?:string;duration?:number}
export interface Efficiency {items:EfficiencyRow[];total:number;downtimeAnalysis:Downtime[]}

// 未挂载的旧实绩界面仅保留原有调用与诊断数据的字段。
export type Selection = { dataSource?: 'legacy' | 'http'; equipmentId?: string; ready?: boolean; valid?: boolean }
export type LegacyQuery = Selection & {
  page?: number; pageSize?: number; startDate?: string; endDate?: string; shift?: string
  parentCoilNo?: string; observationStatus?: 'in_production' | 'not_in_production' | 'unknown'
  groupBy?: string; coilNo?: string; grade?: string; splitNo?: string; performanceId?: number
}
export type LegacyUpdate = {
  totalLength?: number | null; diameter?: number | null; density?: number | null
  startTime?: string | null; endTime?: string | null; outputQuantity?: number | null
  qualifiedQuantity?: number | null; efficiencyRate?: number | null; qualityScore?: number | null
  isSplit?: boolean | null; remark?: string | null; spec?: string | null; grade?: string | null; weight?: number | null
}
export type LegacyWrite = LegacyUpdate & {
  coilNo: string; grade: string; weight: number; planId: number; productionDate: string; parentCoilNo?: string | null
}
export type SplitWrite = {performanceId: number; splitNo: string; weight: number; spec: string}
export type SplitUpdate = {splitNo?: string | null; weight?: number | null; spec?: string | null}
export type SplitResult = SplitWrite & {id: number; createdAt: string; performanceCoilNo?: string}
export type TransformTarget = {
  coilNo: string; grade?: string | null; spec?: string | null; remark?: string | null; targetPerformanceId?: number
}
export type SplitInput = {
  sourcePerformanceId: number; targets: (TransformTarget & {allocatedWeight: number})[]; reason?: string | null
}
export type MergeInput = {
  sources: {performanceId: number; allocatedWeight: number}[]; target: TransformTarget; reason?: string | null
}
export type WeightInput = {effectiveWeight: number; reason: string}
export type EfficiencyRow = {
  date: string; shift: string; plannedTime: number; runningTime: number; downtime: number; processedCoils: number; oee: number
}
