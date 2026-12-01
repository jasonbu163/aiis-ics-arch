/** 维保三类私有记录和管理员字段配置的 HTTP 入口。 */
import request from '@/utils/request'

export const readRecords = (kind, params) => request.get('/' + kind, { params })
export const readRecord = (kind, id) => request.get('/' + kind + '/' + id)
export const createRecord = (kind, data) => request.post('/' + kind, data)
export const updateRecord = (kind, id, data) => request.put('/' + kind + '/' + id, data)
export const deleteRecord = (kind, id) => request.delete('/' + kind + '/' + id)
export const readFieldDefinitions = recordType => request.get('/maintenance/field-configs', { params: { recordType } })
export const saveFieldDefinitions = (recordType, fields) =>
  request.put('/maintenance/field-configs', { fields }, { params: { recordType } })

export const readMaintenanceItems = params => request.get('/items', { params })
