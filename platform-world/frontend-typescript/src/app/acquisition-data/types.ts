// 本模块的接口数据与视图模型。
export interface Plc {
  plcId: string
  dbNumbers: number[]
}
export interface SamplePoint {
  pointId: string
  name: string
  value: unknown
  dataType: string
  quality: 'good' | 'bad'
  reason: string | null
  observedAt: string
}
export interface Point extends SamplePoint {
  instanceId: string
  sourceGeneration: string
  sourceSeq: string
  sampleId: string
  plcId: string
  dbNumber: number
  sourceType: 'daa' | 'external'
}
export interface SampleSummary {
  id: string
  plcId: string
  dbNumber: number
  sourceType: 'daa' | 'external' | null
  sampledAt: string
  storedAt: string
  sourceGeneration: string
  sourceSeq: string
  groupId: string | null
  sampleId: string
  instanceId: string
  configRevision: string | null
  pointCount: number
}
export interface Sample extends SampleSummary {
  ingestContract: 'plc-facts/v2' | 'plc-facts/v3' | null
  points: SamplePoint[]
}
export interface Source {
  plcId: string
  sourceType: 'daa' | 'external'
  instanceId: string
  sourceGeneration: string
  registrationRevision: string
  updatedAt: string
  createdAt: string
}

export type Registration = Pick<Source, 'plcId' | 'sourceType' | 'instanceId' | 'sourceGeneration'>
export interface SourceChange {
  action: 'delete' | 'takeover' | 'edit'
  plcId: string
  expected: Pick<Source, 'instanceId' | 'sourceGeneration' | 'registrationRevision'>
  replacement?: Omit<Registration, 'plcId'>
  confirmTakeover?: boolean
  confirmDelete?: boolean
  sourceType?: 'daa' | 'external'
}

export interface Paging {
  page?: number
  pageSize?: number
}
export interface Scope extends Paging {
  plcId?: string
  dbNumber?: number
}
export interface HistoryQuery extends Scope {
  from?: string
  to?: string
  endInclusive?: boolean
}
export interface RegistrationResult {
  outcome: 'created' | 'updated' | 'replaced' | 'unchanged' | 'deleted'
  source: Source
}
