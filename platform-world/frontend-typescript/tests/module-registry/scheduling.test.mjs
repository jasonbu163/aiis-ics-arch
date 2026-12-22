/** 排班户用入口及中英文模块内容校验。 */
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { loadRegistry } from '../../scripts/check-module-manifests.mjs'

test('Scheduling contributes three independently guarded pages and a month-calendar redirect', async () => {
  const registry = await loadRegistry(fileURLToPath(new URL('../../', import.meta.url)))
  const module = registry.modules.find(item => item.name === 'scheduling')
  assert.equal(module.enabled, true)
  assert.deepEqual(module.routeRecords.filter(route => !route.redirect).map(route => [route.path, route.meta.pageId]), [
    ['/scheduling/calendar', 'scheduling.calendar'],
    ['/scheduling/records', 'scheduling.records'],
    ['/scheduling/config', 'scheduling.config']
  ])
  assert.equal(module.routeRecords.find(route => route.path === '/scheduling').redirect.name, 'SchedulingCalendar')
  assert.ok(registry.messages['zh-CN'].scheduling.title)
  assert.ok(registry.messages['en-US'].scheduling.title)
  const legacy = registry.routeRecords.find(route => route.path === '/auxiliary/shift')
  assert.equal(legacy.meta.pageId, 'auxiliary.shift')
  assert.equal(legacy.meta.navigation.visible, false)
  assert.match(String(legacy.component), /LegacyEntry\.vue/)
})

test('version column defaults adapt to text and cap the table footprint', async () => {
  const { VERSION_COLUMN_MAX, VERSION_COLUMN_MIN, versionColumnWidth } = await import(
    '../../src/app/scheduling/views/versionColumnWidth.ts'
  )
  assert.equal(versionColumnWidth([42]), VERSION_COLUMN_MIN)
  assert.equal(versionColumnWidth([45, 156]), 188)
  assert.equal(versionColumnWidth([800, 240]), VERSION_COLUMN_MAX)
})
