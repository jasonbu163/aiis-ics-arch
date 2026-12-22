/** 三类台账的固定字段、筛选和现有业务状态。 */
export const recordKinds: Record<string, { title: string; objectFilter: string; status: string[]; time: string; fields: [string, string, boolean?, number?][] }> = {
  'stop-records': {
    title: 'stop', objectFilter: 'lineCode', status: ['active', 'completed'], time: 'datetime',
    fields: [
      ['lineCode', 'text', true, 140], ['taskNo', 'text', false, 160],
      ['startTime', 'datetime', true, 180], ['endTime', 'datetime', false, 180],
      ['duration', 'calculated'], ['status', 'status'], ['stopType', 'stopType'], ['reason', 'text'], ['shift', 'text'], ['operator', 'text']
    ]
  },
  'fault-logs': {
    title: 'fault', objectFilter: 'equipmentCode', status: ['open', 'resolved'], time: 'datetime',
    fields: [
      ['lineCode', 'text', false, 140], ['taskNo', 'text', false, 160],
      ['equipmentCode', 'text', true], ['faultName', 'text', true, 180], ['faultCode', 'text'],
      ['occurredAt', 'datetime', true, 180], ['recoveredAt', 'datetime', false, 180], ['status', 'status']
    ]
  },
  'maintenance-logs': {
    title: 'log', objectFilter: 'equipmentCode', status: ['normal', 'warning', 'overdue', 'pending'], time: 'date',
    fields: [
      ['equipmentCode', 'text', true, 170], ['maintenanceType', 'maintenanceType', true, 160],
      ['lastDate', 'date'], ['operator', 'text'], ['lineCode', 'text', false, 140], ['taskNo', 'text', false, 160],
      ['content', 'text', false, 200], ['cycleDays', 'integer'], ['nextDate', 'calculated'], ['status', 'calculated'],
      ['remark', 'text']
    ]
  }
}

export const typeConfigKinds: import('./types').TypeKind[] = ['stop-records', 'maintenance-logs']

/** 仅用于输入预览，提交及回显以后端计算为准。 */
export function previewSchedule(lastDate: string, cycleDays: number | null, today: string) {
  if (!lastDate || cycleDays == null) return { nextDate: null, status: 'pending' }
  const due = Date.parse(lastDate) + cycleDays * 86400000
  if (due > Date.parse('9999-12-31') || !Number.isFinite(due)) return null
  const days = (due - Date.parse(today)) / 86400000
  return {
    nextDate: new Date(due).toISOString().slice(0, 10),
    status: days < 0 ? 'overdue' : days <= 7 ? 'warning' : 'normal'
  }
}
