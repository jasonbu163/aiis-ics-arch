/** 维保三类私有记录和管理员字段配置的 HTTP 入口。 */
import request from '@/utils/request'

const recordPath = kind => '/maintenance/' + (kind === 'maintenance-logs' ? 'logs' : kind)

export const readRecords = (kind, params) => request.get(recordPath(kind), { params })
export const readRecord = (kind, id) => request.get(recordPath(kind) + '/' + id)
export const createRecord = (kind, data) => request.post(recordPath(kind), data)
export const updateRecord = (kind, id, data) => request.put(recordPath(kind) + '/' + id, data)
export const deleteRecord = (kind, id) => request.delete(recordPath(kind) + '/' + id)
export const readFieldDefinitions = recordType => request.get('/maintenance/field-configs', { params: { recordType } })
export const saveFieldDefinitions = (recordType, fields) =>
  request.put('/maintenance/field-configs', { fields }, { params: { recordType } })

const typeConfigPath = '/maintenance/type-configs'
const configOptions = recordType => ({ params: { recordType }, suppressErrorMessage: true })
export const readTypeConfigs = recordType => request.get(typeConfigPath, configOptions(recordType))
export const createTypeConfig = (recordType, data) => request.post(typeConfigPath, data, configOptions(recordType))
export const updateTypeConfig = (recordType, code, data) =>
  request.put(typeConfigPath + '/' + encodeURIComponent(code), data, configOptions(recordType))
