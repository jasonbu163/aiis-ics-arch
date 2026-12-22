/** 能耗曲线工作区、双语文案及与后端一致的序列校验。 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { bindingKey, curveIssue, curveTitle, targetKey } from '../../src/app/energy/components/energyCurveGroups.ts'

const source = file => readFile(new URL('../../src/app/energy/' + file, import.meta.url), 'utf8')
const metric = (metricKey, quantityKey, unit, enabled = true, meterId = 'meter-a', measurementMode = 'cumulative') =>
  ({ meterId, metricKey, quantityKey, unit, enabled, measurementMode, valueType: 'number' })
const line = (metricKey, enabled = true, meterId = 'meter-a') => ({ meterId, metricKey, enabled })

test('energy curve ordering and validation ignore the metric write flag', () => {
  const definitions = [metric('zero', 'power', undefined), metric('spare', 'power', '', false),
    metric('other', 'energy', ''), metric('watt', 'power', 'W')]
  assert.equal(curveIssue([line('spare'), line('zero')], definitions), '')
  assert.equal(curveIssue([line('other', false), line('zero')], definitions), '')
  assert.equal(curveIssue([line('zero'), line('zero', false)], definitions), 'duplicateMetric')
  assert.equal(curveIssue([line('zero'), line('other')], definitions), 'mixedUnits')
  assert.equal(curveIssue([line('zero'), line('watt')], definitions), 'mixedUnits')
  assert.equal(curveIssue([line('spare', false)], definitions), 'requiresEnabled')
  assert.equal(curveIssue([line('missing', false), line('spare')], definitions), 'invalidMetrics')
  const config = { titleZh: '功率', titleEn: '', curveGroupKey: 'power' }
  assert.equal(curveTitle(config, 'en-US'), '功率')
  assert.equal(curveTitle({ ...config, titleZh: '', titleEn: 'Power' }, 'zh-CN'), 'Power')
})

test('curve settings are in the energy admin workspace with matching locale keys', async () => {
  const [admin, dialog, en, zh] = await Promise.all([
    source('views/admin.vue'), source('components/EnergyCurveGroups.vue'),
    source('locales/en-US.json').then(JSON.parse), source('locales/zh-CN.json').then(JSON.parse)
  ])
  assert.match(admin, /value="curves"[^\n]*energy\.curves\.title/)
  assert.match(admin, /<EnergyCurveGroups v-else-if="active === 'curves'/)
  assert.match(dialog, /useTableColumnWidths\('energy\.curve-groups'/)
  assert.match(dialog, /:mask-closable="!saving"/)
  assert.match(dialog, /:keyboard="!saving"/)
  assert.match(dialog, /@cancel="beforeClose\(\(\) => \{ dialog = false \}\)"/)
  assert.deepEqual(Object.keys(en.curves).sort(), Object.keys(zh.curves).sort())
})


test('bindings keep same-named metrics independent and require common units and modes', () => {
  const definitions = [
    metric('total', 'volume', 'm³'), metric('total', 'volume', 'm³', true, 'meter-b'),
    metric('interval', 'volume', 'm³', true, 'meter-b', 'interval')
  ]
  const a = line('total')
  const b = line('total', true, 'meter-b')
  assert.notEqual(bindingKey(a), bindingKey(b))
  assert.notEqual(targetKey({ ...a, groupKey: 'arbitrary' }), targetKey({ ...b, groupKey: 'arbitrary' }))
  assert.equal(curveIssue([a, b], definitions), '')
  assert.equal(curveIssue([a, b, b], definitions), 'duplicateMetric')
  assert.equal(curveIssue([a, line('interval', true, 'meter-b')], definitions), 'mixedModes')
  assert.equal(curveIssue([a, line('interval', false, 'meter-b')], definitions), '')
  assert.equal(curveIssue([a, line('total', true, 'unknown')], definitions), 'invalidMetrics')
})

test('configuration and statistics consume the versioned Bearer facade', async () => {
  const [api, view, editor] = await Promise.all([
    source('api/observations.ts'), source('views/consumption.vue'), source('components/EnergyCurveGroups.vue')
  ])
  assert.match(api, /consumption\/curve-configs-v2/)
  assert.match(api, /request\.patch<D\.Curve>\(`\/energy\/curve-configs-v2\//)
  assert.match(view, /const OVERVIEW/)
  assert.match(view, /const MANUAL/)
  assert.match(view, /meter-series/)
  assert.match(view, /const samples = new Map<string, Promise<D\.Sample\[\]>>\(\)/)
  assert.match(view, /pageSize: history \? 100 : 20/)
  assert.match(editor, /item\.meterId/)
  assert.match(editor, /@change="item\.metricKey = ''"/)
})
