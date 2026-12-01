// 排班预览的合成夹具及日期、版次、班次快照规则。
import { reactive } from 'vue'

export const businessDate = '2026-12-01'
export const sources = ['web', 'mes', 'legacy']

function shift(shiftCode, shiftName, startTime, endTime, endDayOffset = 0, enabled = true) {
  return { shiftCode, shiftName, startTime, endTime, endDayOffset, enabled }
}

const versions = [
  { id: 1, name: '常规轮班', effectiveFrom: '2026-11-01', disabledFrom: null, slots: [
    shift('day', '白班', '08:00', '20:00'),
    shift('night', '夜班', '20:00', '08:00', 1),
  ] },
  { id: 2, name: '四班轮转', effectiveFrom: null, disabledFrom: null, slots: [
    shift('early', '晨班', '04:00', '10:00'),
    shift('day', '白班', '10:00', '16:00'),
    shift('middle', '中班', '16:00', '22:00'),
    shift('night', '夜班', '22:00', '04:00', 1),
    shift('service', '检修班', '07:00', '09:00', 0, false),
  ] },
]

const teams = [
  { id: 1, name: '甲班', leader: '周宁', members: 8, phone: null, status: 'active' },
  { id: 2, name: '乙班', leader: '陈玮', members: 7, phone: null, status: 'active' },
  { id: 3, name: '丙班', leader: '林青', members: 8, phone: null, status: 'active' },
  { id: 4, name: '丁班', leader: '许岚', members: 7, phone: null, status: 'active' },
]

const fields = [
  { fieldKey: 'workContent', labelZh: '工作内容', labelEn: 'Work content', valueType: 'string',
    valueScope: 'shift', multiline: true, enabled: true, required: false, showInList: true },
  { fieldKey: 'plannedChecks', labelZh: '计划抽检数', labelEn: 'Planned inspections', valueType: 'number',
    valueScope: 'record', multiline: false, enabled: true, required: false, showInList: true },
]

export function nextDay(date) {
  const day = new Date(date + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() + 1)
  return day.toISOString().slice(0, 10)
}

function snapshot(date, definition, teamId, items) {
  const team = teams.find(candidate => candidate.id === teamId)
  const { shiftCode, shiftName, startTime, endTime, endDayOffset } = definition
  return {
    shiftCode, shiftName, teamId: team?.id ?? null, teamName: team?.name ?? null,
    leader: team ? team.leader : teamId,
    startsAt: team ? date + 'T' + startTime + ':00+08:00' : null,
    endsAt: team ? (endDayOffset ? nextDay(date) : date) + 'T' + endTime + ':00+08:00' : null,
    items: { ...items },
  }
}

const fixture = [
  ['2026-11-27', 3, 4], ['2026-11-28', 3, 4], ['2026-11-30', 4, 1],
  ['2026-12-01', 1, 3, { day: '核对交接清单，完成班前点检。' }], ['2026-12-02', 1, 3],
  ['2026-12-03', 2, 4, { day: '确认首件，巡查入料辊道。', night: '巡检冷却水路。\n交接前复核当班记录。' }, 8],
  ['2026-12-04', 2, 4], ['2026-12-05', 3, 1], ['2026-12-07', 4, 2],
  ['2026-12-08', 4, 2], ['2026-12-09', 1, 3], ['2026-12-10', 1, 3],
  ['2026-12-12', 3, 1], ['2026-12-12', '何宁', '柳然'],
  ['2026-12-14', 4, 2], ['2026-12-15', 4, 2], ['2026-12-16', 1, 3],
  ['2026-12-17', 1, 3], ['2026-12-18', 2, 4], ['2026-12-19', 2, 4],
  ['2026-12-21', 3, 1], ['2026-12-22', 3, 1], ['2026-12-24', 4, 2],
  ['2026-12-25', 4, 2, { day: '领取当班点检表。' }, 4],
  ['2026-12-26', 1, 3], ['2026-12-28', 2, 4], ['2026-12-29', 2, 4],
  ['2026-12-30', 3, 1, { day: '巡查送料区。', night: '核对交接和点检。' }, 6],
  ['2026-12-11', 3, 4, { day: '核对设备点检任务。', night: '确认接班清单。' }, 5, 'mes'],
]

const records = fixture.map(([date, dayTeam, nightTeam, work = {}, checks, source = 'web'], index) => {
  const legacy = typeof dayTeam === 'string'
  const [day, night] = versions[0].slots
  return {
    id: 3101 + index, date, ruleVersionId: legacy ? null : 1, source: legacy ? 'legacy' : source,
    externalRef: source === 'mes' ? 'MES-20261211-V1' : null,
    remark: date === '2026-12-03' ? '换班时清点记录表。' : '',
    items: checks == null ? {} : { plannedChecks: checks },
    slots: [snapshot(date, day, dayTeam, { workContent: work.day }), snapshot(date, night, nightTeam, { workContent: work.night })],
  }
})

export const schedule = reactive({ versions, teams, fields, records })
let nextId = 3101 + records.length

export function effectiveVersion(date) {
  const latest = schedule.versions.filter(row => row.effectiveFrom && row.effectiveFrom <= date)
    .sort((left, right) => right.effectiveFrom.localeCompare(left.effectiveFrom))[0]
  return latest?.disabledFrom && date >= latest.disabledFrom ? undefined : latest
}

export const enabledSlots = version => version?.slots.filter(slot => slot.enabled) ?? []
export const enabledFields = scope => schedule.fields.filter(field => field.enabled && field.valueScope === scope)
export const fieldLabel = (field, locale) => locale === 'zh-CN' ? field.labelZh : field.labelEn
export const fieldType = field => field.multiline ? 'multiline' : field.valueType
export const display = value => value === '' || value == null ? '—' : value
export const cellTime = value => value ? value.slice(0, 19).replace('T', ' ') : ''

export function revisionStatus(version) {
  if (!version.effectiveFrom) return 'draft'
  if (version.disabledFrom && (version.disabledFrom <= businessDate || version.disabledFrom === version.effectiveFrom)) return 'disabled'
  if (version.effectiveFrom > businessDate) return 'pending'
  if (effectiveVersion(businessDate)?.id !== version.id) return 'history'
  return version.disabledFrom ? 'disabling' : 'current'
}

export function appendRecord(input, version) {
  const byCode = new Map(enabledSlots(version).map(slot => [slot.shiftCode, slot]))
  const record = {
    id: nextId++, date: input.date, ruleVersionId: version.id, source: 'web',
    externalRef: null, remark: input.remark, items: { ...input.items },
    slots: input.slots.map(slot => snapshot(input.date, byCode.get(slot.shiftCode), slot.teamId, slot.items)),
  }
  schedule.records.push(record)
  return record
}

export function copyRecord(record) {
  return { ...record, items: { ...record.items }, slots: record.slots.map(slot => ({ ...slot, items: { ...slot.items } })) }
}
