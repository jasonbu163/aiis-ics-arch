/** 维保三类私有记录和管理员字段配置的 HTTP 入口。 */
import type * as D from '../types'
import type { Page } from '@/types/api'
import request from '@/utils/request'

const recordPath = (kind: D.RecordKind) => '/maintenance/' + (kind === 'maintenance-logs' ? 'logs' : kind)

export const readRecords = <K extends D.RecordKind>(kind: K, params?: D.RecordQuery) => request.get<Omit<Page<D.RecordOutput<K>>, "totalPages"> & { fieldDefinitions: D.Field[]; typeOptions?: D.TypeOption[] }>(recordPath(kind), { params })
export const readRecord = <K extends D.RecordKind>(kind: K, id: number) => request.get<D.RecordOutput<K>>(recordPath(kind) + '/' + id)
export const createRecord = <K extends D.RecordKind>(kind: K, data: D.RecordCreate[NoInfer<K>]) => request.post<D.RecordOutput<K>>(recordPath(kind), data)
export const updateRecord = <K extends D.RecordKind>(kind: K, id: number, data: D.RecordUpdate<NoInfer<K>>) => request.put<D.RecordOutput<K>>(recordPath(kind) + '/' + id, data)
export const deleteRecord = (kind: D.RecordKind, id: number) => request.delete<null>(recordPath(kind) + '/' + id)
export const readFieldDefinitions = (recordType: D.RecordKind) => request.get<{ recordType: D.RecordKind; fields: D.Field[] }>('/maintenance/field-configs', { params: { recordType } })
export const saveFieldDefinitions = (recordType: D.RecordKind, fields: D.Field[]) =>
  request.put<{ recordType: D.RecordKind; fields: D.Field[] }>('/maintenance/field-configs', { fields }, { params: { recordType } })

const typeConfigPath = '/maintenance/type-configs'
const configOptions = (recordType: D.TypeKind) => ({ params: { recordType }, suppressErrorMessage: true })
export const readTypeConfigs = (recordType: D.TypeKind) => request.get<{ recordType: D.TypeKind; items: D.TypeConfig[] }>(typeConfigPath, configOptions(recordType))
export const createTypeConfig = (recordType: D.TypeKind, data: D.TypeCreate) => request.post<D.TypeConfig>(typeConfigPath, data, configOptions(recordType))
export const updateTypeConfig = (recordType: D.TypeKind, code: string, data: D.TypeUpdate) =>
  request.put<D.TypeConfig>(typeConfigPath + '/' + encodeURIComponent(code), data, configOptions(recordType))
