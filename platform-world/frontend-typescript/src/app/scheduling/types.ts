// 本模块的接口数据与视图模型。
export interface Version {
  id: number
  versionCode: string
  name: string
  effectiveFrom: string | null
  disabledFrom: string | null
  status: 'draft' | 'pending' | 'current' | 'disabling' | 'history' | 'disabled'
  remark: string | null
  enabledShifts: number
  totalShifts: number
}
export interface Shift {
  versionId: number
  id: number
  shiftCode: string
  shiftName: string
  startTime: string
  endTime: string
  endDayOffset: 0 | 1
  enabled: boolean
  sortOrder: number
}
export interface Team {
  id: number
  teamName: string
  leader: string | null
  phone: string | null
  members: number
  status: 'active' | 'inactive'
}
export interface Field {
  id: number
  fieldKey: string
  labelEn: string
  labelZh: string
  valueType: 'string' | 'number'
  valueScope: 'record' | 'shift'
  enabled: boolean
  multiline: boolean
  showInList: boolean
  required: boolean
  sortOrder: number
}
export type Values = Record<string, string | number | null>
export interface ShiftSnapshot {
  id: number
  shiftCode: string
  shiftName: string
  teamId: number | null
  teamName: string | null
  leader: string | null
  members: string | null
  startsAt: string | null
  endsAt: string | null
  items: Values
}
interface RecordIdentity {
  id: number
  date: string
  versionId: number | null
  source: string
  externalRef: string | null
}
export interface Created extends RecordIdentity {
  shiftCount: number
  created: boolean
}
export interface Entry extends RecordIdentity {
  remark: string | null
  items: Values
  shifts: ShiftSnapshot[]
  legacyShiftId: number | null
  createdAt: string | null
  updatedAt: string | null
}
export interface Effective {
  date: string
  version: Version | null
  fields: Field[]
  shifts: Shift[]
}
export interface RecordQuery {
  startDate?: string
  endDate?: string
  source?: string
  page?: number
  pageSize?: number
}
export type VersionInput = Pick<Version, 'versionCode' | 'name'> & { remark?: string | null }
export type ShiftInput = Pick<Shift, 'shiftCode' | 'shiftName' | 'startTime' | 'endTime'> &
  Partial<Pick<Shift, 'enabled' | 'endDayOffset' | 'sortOrder'>>
export type TeamInput = Pick<Team, 'teamName' | 'status'> & Partial<Pick<Team, 'members' | 'leader' | 'phone'>>
export type FieldInput = Pick<Field, 'fieldKey' | 'labelZh' | 'labelEn' | 'valueScope'> &
  Partial<Omit<Field, 'id'>>
export interface Changes {
  items?: Values
  shifts?: { shiftCode: string; items?: Values }[]
}
export interface CreateRecord {
  date: string
  remark?: string | null
  versionId?: number | null
  items?: Values
  shifts: { shiftCode: string; teamId: number; items?: Values }[]
}
