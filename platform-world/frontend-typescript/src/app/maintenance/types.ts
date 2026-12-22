// 本模块的接口数据与视图模型。
export interface Field {
  fieldKey: string
  labelEn: string
  labelZh: string
  valueType: 'number' | 'boolean' | 'string'
  enabled: boolean
  required: boolean
  showInList: boolean
  editableOnWeb: boolean
  writableViaApi: boolean
  sortOrder: number
}
export interface TypeOption {
  code: string
  labelEn: string
  labelZh: string
  enabled: boolean
  sortOrder: number
}
export type Scalar = string | number | boolean | null
export type Items = Record<string, Scalar | undefined>
export type FieldSpec = [string,string,boolean?,number?]
export interface EntryDraft {
  id?: number
  lastDate?: string|null
  cycleDays?: number|null
  items?: Items
  [key: string]: string | number | null | Items | undefined
}
export interface Entry extends EntryDraft {id:number}
export interface Issue {key:string;label:string;message:string}
export interface ServerIssue {key:string;label:string;message?:string;value:unknown;item?:string}
export interface TypeConfig extends TypeOption {remark?:string|null}

export type RecordKind = 'stop-records' | 'fault-logs' | 'maintenance-logs'
export type TypeKind = Exclude<RecordKind, 'fault-logs'>
export type RecordQuery = {
  page?: number; pageSize?: number; taskNo?: string; lineCode?: string; source?: string
  equipmentCode?: string; status?: string; shift?: string; stopType?: string
  startTime?: string; endTime?: string; maintenanceType?: string; startDate?: string; endDate?: string
}
type Shared = { taskNo?: string | null; lineCode?: string | null; items?: Items }
type Stop = Shared & {
  startTime: string; endTime?: string | null; duration?: number | null; shift?: string | null
  operator?: string | null; reason?: string | null; stopType?: string | null; status?: string
}
type Log = Shared & {
  equipmentCode: string; maintenanceType?: string | null; content?: string | null
  lastDate?: string | null; nextDate?: string | null; cycleDays?: number | null
  status?: string; operator?: string | null; remark?: string | null
}
type Fault = Shared & {
  equipmentCode: string; faultName: string; faultCode?: string | null
  occurredAt: string; recoveredAt?: string | null; status?: 'open' | 'resolved'
}
export type RecordCreate = { 'stop-records': Stop; 'maintenance-logs': Log; 'fault-logs': Fault }
type Updates = {
  'maintenance-logs': Partial<Omit<Log, 'status'>> & {status?: string | null}
  'stop-records': Partial<Omit<Stop, 'startTime' | 'status'>> & {startTime?: string | null; status?: string | null}
  'fault-logs': { [Key in keyof Fault]?: Fault[Key] | (Key extends 'items' ? never : null) }
}
export type RecordUpdate<K extends RecordKind> = Updates[K]
export type RecordOutput<K extends RecordKind> = RecordCreate[K] & {
  id: number; createdAt: string; updatedAt: string | null; source: string | null; status: string; items: Items
}
export type TypeUpdate = Pick<TypeConfig, 'labelZh' | 'labelEn'> & Partial<Omit<TypeConfig, 'code'>>
export type TypeCreate = TypeUpdate & {code: string}

// 动态表单的键来自当前记录类型，提交前逐一检查固定字段。
export function isRecordUpdate<K extends RecordKind>(kind: K, values: EntryDraft): values is EntryDraft & RecordUpdate<K> {
  const textKeys = ['taskNo', 'lineCode', 'status']
  if (kind === 'maintenance-logs') textKeys.push('equipmentCode', 'maintenanceType', 'content', 'lastDate', 'nextDate', 'operator', 'remark')
  if (kind === 'stop-records') textKeys.push('startTime', 'endTime', 'shift', 'operator', 'reason', 'stopType')
  if (kind === 'fault-logs') textKeys.push('equipmentCode', 'faultCode', 'faultName', 'occurredAt', 'recoveredAt')
  return Object.entries(values).every(([key, value]) => {
    if (key === 'items') {
      return value === undefined || (value !== null && typeof value === 'object' && !Array.isArray(value) &&
        Object.values(value).every(item => item == null || ['string', 'number', 'boolean'].includes(typeof item)))
    }
    if (key === 'cycleDays' && kind === 'maintenance-logs' || key === 'duration' && kind === 'stop-records') {
      return value == null || typeof value === 'number'
    }
    if (key === 'status' && kind === 'fault-logs') return value == null || value === 'open' || value === 'resolved'
    if (key === 'equipmentCode' && kind === 'maintenance-logs') return typeof value === 'string'
    return textKeys.includes(key) && (value == null || typeof value === 'string')
  })
}

export function isRecordCreate<K extends RecordKind>(kind: K, values: EntryDraft): values is EntryDraft & RecordCreate[K] {
  if (!isRecordUpdate(kind, values) || values.status === null) return false
  if (kind === 'stop-records') return typeof values.startTime === 'string'
  return typeof values.equipmentCode === 'string' && (kind === 'maintenance-logs' ||
    typeof values.faultName === 'string' && typeof values.occurredAt === 'string')
}
