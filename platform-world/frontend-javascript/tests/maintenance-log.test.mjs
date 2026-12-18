/** 保养日志仅在表单预览日期及状态。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { previewSchedule, recordKinds } from '../src/app/maintenance/records.js'

test('equipment lookup and due-date preview use calendar days', () => {
  assert.equal(recordKinds['maintenance-logs'].objectFilter, 'equipmentCode')
  for (const [cycle, status] of [[0, 'overdue'], [1, 'warning'], [8, 'warning'], [9, 'normal']]) {
    assert.equal(previewSchedule('2024-02-28', cycle, '2024-02-29').status, status)
  }
  assert.deepEqual(previewSchedule('2024-02-29', 0, '2024-02-29'), { nextDate: '2024-02-29', status: 'warning' })
  assert.deepEqual(previewSchedule(null, 0, '2024-02-29'), { nextDate: null, status: 'pending' })
  assert.equal(previewSchedule('9999-12-31', 1, '2024-02-29'), null)
})

test('quick entry starts with device, project, date and operator', () => {
  const fields = recordKinds['maintenance-logs'].fields
  assert.deepEqual(fields.slice(0, 4).map(([key]) => key), ['equipmentCode', 'maintenanceType', 'lastDate', 'operator'])
  assert.deepEqual(fields.filter(([, , required]) => required).map(([key]) => key), ['equipmentCode', 'maintenanceType'])
})

test('maintenance logs expose no retired item fields or translations', async () => {
  const { readFile } = await import('node:fs/promises')
  const retired = /^(maintenanceId|maintenanceCode|maintenanceName|equipmentName.*)$/
  assert.ok(recordKinds['maintenance-logs'].fields.every(([key]) => !retired.test(key)))
  for (const locale of ['zh-CN', 'en-US']) {
    const url = new URL(`../src/app/maintenance/locales/${locale}.json`, import.meta.url)
    JSON.parse(await readFile(url, 'utf8'), (key, value) => {
      assert.doesNotMatch(key, retired)
      return value
    })
  }
})
