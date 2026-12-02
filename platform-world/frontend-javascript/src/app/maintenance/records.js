/** 三类台账的固定字段、筛选和现有业务状态。 */
export const recordKinds = {
  'stop-records': {
    title: 'stop', objectFilter: 'lineCode', status: ['active', 'completed'], time: 'datetime',
    fields: [
      ['lineCode', 'text', true, 125], ['startTime', 'datetime', true, 180], ['endTime', 'datetime', false, 180],
      ['duration', 'calculated'], ['status', 'status'], ['stopType', 'stopType'], ['reason', 'text'], ['shift', 'text'], ['operator', 'text']
    ]
  },
  'fault-logs': {
    title: 'fault', objectFilter: 'equipmentCode', status: ['open', 'resolved'], time: 'datetime',
    fields: [
      ['equipmentCode', 'text', true], ['faultName', 'text', true, 180], ['faultCode', 'text'],
      ['occurredAt', 'datetime', true, 180], ['recoveredAt', 'datetime', false, 180], ['status', 'status']
    ]
  },
  'maintenance-logs': {
    title: 'log', objectFilter: 'equipmentName', status: ['normal', 'warning', 'overdue', 'pending'], time: 'date',
    fields: [
      ['maintenanceId', 'maintenance', true, 170], ['maintenanceType', 'maintenanceType', true], ['content', 'text', true, 200],
      ['lastDate', 'date', true], ['nextDate', 'calculated'], ['cycleDays', 'integer', true], ['status', 'calculated'],
      ['operator', 'text'], ['remark', 'text']
    ]
  }
}

export const stopTypes = ['equipment', 'coilChange', 'material', 'scheduled', 'qualityIssue', 'other']
export const maintenanceTypes = ['daily', 'level1', 'level2', 'level3']
