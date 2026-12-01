/** 锁定采样组工作区入口、原始组键查询参数及配置选项来源。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = relative => readFileSync(new URL(`../../src/app/energy/${relative}`, import.meta.url), 'utf8')

test('configuration opens on the sampling group catalog with ordered workspaces', () => {
  const page = read('views/admin.vue')
  const order = [...page.matchAll(/<el-radio-button value="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(order, ['groups', 'meters', 'metrics', 'curves', 'sources', 'prices'])
  assert.match(page, /const active = ref\('groups'\)/)
  assert.match(page, /<EnergySamplingGroups v-if="active === 'groups'"/)
  for (const key of order.slice(1)) assert.ok(page.includes(`v-else-if="active === '${key}'"`))
})

test('new configuration uses enabled catalog groups and existing references keep their keys', () => {
  const admin = read('components/EnergyAdmin.vue')
  assert.match(admin, /groupCatalog\.value\.filter\(item => item\.enabled\)/)
  assert.match(admin, /v-if="editing" :model-value="groupLabel\(form\.groupKey\)" disabled/)
  const curves = read('components/EnergyCurveGroups.vue')
  assert.match(curves, /original\.value\?\.meterId === form\.meterId/)
  assert.match(curves, /item\.groupKey === originalKey \|\| \(item\.enabled && configured\.has\(item\.groupKey\)\)/)
  const facade = read('api/observations.js')
  assert.match(facade, /request\.patch\('\/energy\/sampling-groups', data, \{ \.\.\.quiet, params: \{ groupKey \} \}\)/)
  assert.match(facade, /request\.patch\('\/energy\/metric-configs', data, \{ params: \{ meterId, groupKey, metricKey \} \}\)/)
})

test('catalog table preserves widths, fixed actions, compact editor and two locales', () => {
  const page = read('components/EnergySamplingGroups.vue')
  assert.match(page, /useTableColumnWidths\('energy.sampling-groups'/)
  assert.match(page, /<TableActionColumn[^>]+obs\('actions'\)/)
  const actionColumn = readFileSync(new URL('../../src/components/common/TableActionColumn.vue', import.meta.url), 'utf8')
  assert.match(actionColumn, /<el-table-column[^>]+fixed="right"[^>]+align="center"/)
  assert.match(page, /standard-form-dialog compact-form-dialog/)
  assert.match(page, /:close-on-click-modal="true"/)
  const zh = JSON.parse(read('locales/zh-CN.json')).samplingGroups
  const en = JSON.parse(read('locales/en-US.json')).samplingGroups
  assert.deepEqual(Object.keys(zh), Object.keys(en))
  assert.equal(zh.title, '采样组配置')
  assert.equal(en.title, 'Sampling Groups')
})

test('sampling group input preserves Unicode and checks the limits before saving', () => {
  const page = read('components/EnergySamplingGroups.vue')
  assert.doesNotMatch(page, /maxlength/)
  assert.match(page, /\[\.\.\.form\.groupKey\]\.length > 64/)
  assert.match(page, /Object\.values\(names\.value\)\.some\(name => \[\.\.\.name\]\.length > 128\)/)
  assert.match(page, /!lengthInvalid\.value && form\.groupKey/)
  assert.match(page, /lengthInvalid \? 'lengthError' : issue/)
})
