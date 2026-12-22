/** 计划和实绩共用的动态字段与任务合同。 */
export interface TaskField {
  scope: string
  slotNo: number
  name: string
  labels: Record<string, string>
  type: 'string' | 'number' | 'boolean'
  unit?: string | null
  enabled?: boolean
  isNullable?: boolean
  performanceOwner?: 'order_snapshot' | 'automated' | 'manual' | 'snapshot_auto' | null
  syncEnabled?: boolean
  planEditable?: boolean
  performanceEditable?: boolean
  planVisible?: boolean
  performanceVisible?: boolean
  planOrder?: number | null
  performanceOrder?: number | null
  status?: string
  [key: string]: string | number | boolean | Record<string, string> | null | undefined
}
export interface TaskConfig {
  configVersion: number
  configRevision: string
  fields: TaskField[]
}
export type TaskItems = Record<string, string | number | boolean | null>
export interface TaskRow {
  id: string
  taskNo: string
  targetKey?: string | null
  productionStatus?: ProductionStatus | null
  priority?: number
  remark?: string | null
  hasPlan?: boolean
  items: TaskItems
  startedAt?: string | null
  completedAt?: string | null
  lastObservedAt?: string | null
  createdAt: string
  updatedAt: string
  [key: string]: string | number | boolean | TaskItems | null | undefined
}
export interface TaskDraft {
  taskNo: string
  targetKey: string
  remark: string | null
  priority: number
  productionStatus: ProductionStatus | null
  items: TaskItems
  backfillExisting: boolean
}
export type ProductionStatus = 'new' | 'running' | 'completed' | 'error'
export type TaskQuery = {
  page?: number; pageSize?: number; taskNo?: string; targetKey?: string
  productionStatus?: ProductionStatus; createdFrom?: string; createdTo?: string; endInclusive?: boolean; sortOrder?: 'asc' | 'desc'
}
export type TaskUpdate = Partial<Omit<TaskDraft, 'productionStatus'>> & {
  taskNo: string; producerId?: string | null; fieldConfigVersion?: number | null; productionStatus?: ProductionStatus
}
export type TaskResult = {outcome:'created'|'updated'|'unchanged';configVersion:number}
export type PlanResult = TaskResult & {plan:TaskRow}
export type PerformanceResult = TaskResult & {performance:TaskRow; planSync:{outcome:'skipped'|'synced'|'unchanged';reason:'no_plan'|null;statusChanged:boolean;fieldsChanged:string[]}}
export type TaskApi = Pick<typeof import('./api'), 'list'|'detail'|'getConfig'> & {
  upsert: (body:TaskUpdate) => Promise<PlanResult|PerformanceResult>
  upsertPlan?: typeof import('./api').upsert
}
export type FieldApi = Pick<typeof import('./api'), 'getConfig'|'saveConfig'|'deleteField'>

export type FieldKey = Pick<TaskField, 'scope'|'slotNo'|'name'>
export type FieldSummary = FieldKey & Pick<TaskField, 'labels'|'status'>
export type FieldPatch = Partial<TaskField> & Pick<TaskField,'scope'|'slotNo'>
export type FieldDeletion = Omit<TaskConfig,'fields'> & {outcome:'deleted'} & (FieldKey | {deleted:FieldKey[]})
