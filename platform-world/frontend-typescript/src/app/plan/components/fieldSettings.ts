import type { TaskField } from '@/app/plan/types'
/** 字段管理三种作用域的可编辑设置与实绩归属规则。 */
type Toggle = 'enabled'|'isNullable'|'syncEnabled'|'planEditable'|'planVisible'|'performanceEditable'|'performanceVisible'
const basic: Toggle[] = ['enabled', 'isNullable']
const plan: Toggle[] = ['planEditable', 'planVisible']
const performance: Toggle[] = ['performanceEditable', 'performanceVisible']
const performanceOwners = ['automated', 'manual']

export const fieldSettings: Record<string, { owners: string[]; switches: Toggle[]; orders: ('planOrder'|'performanceOrder')[] }> = {
  shared: {
    owners: ['order_snapshot', 'snapshot_auto', ...performanceOwners],
    switches: [...basic, 'syncEnabled', ...plan, ...performance],
    orders: ['planOrder', 'performanceOrder']
  },
  plan: { owners: [], switches: [...basic, ...plan], orders: ['planOrder'] },
  performance: { owners: performanceOwners, switches: [...basic, ...performance], orders: ['performanceOrder'] }
}

export function settingDisabled(row: TaskField, key: string) {
  return (key === 'performanceEditable' && row.performanceOwner !== 'manual')
    || (key === 'syncEnabled' && row.performanceOwner === 'order_snapshot')
}

export function updateFieldOwner(row: TaskField) {
  if (settingDisabled(row, 'performanceEditable')) row.performanceEditable = false
  if (settingDisabled(row, 'syncEnabled')) row.syncEnabled = false
}
