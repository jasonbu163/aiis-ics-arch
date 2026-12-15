/** 锁定采样组工作区入口、原始组键查询参数及配置选项来源。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse, compileScript } from 'vue/compiler-sfc'
import * as vue from 'vue'
import { bindingKey, curveIssue, curveTitle } from '../../src/app/energy/components/energyCurveGroups.js'

const read = relative => readFileSync(new URL(`../../src/app/energy/${relative}`, import.meta.url), 'utf8')

test('configuration opens on the sampling group catalog with ordered workspaces', () => {
  const page = read('views/admin.vue')
  const order = [...page.matchAll(/<a-radio-button value="([^"]+)"/g)].map(match => match[1])
  assert.deepEqual(order, ['groups', 'meters', 'metrics', 'curves', 'sources', 'prices'])
  assert.match(page, /const active = ref\('groups'\)/)
  assert.match(page, /<EnergySamplingGroups v-if="active === 'groups'"/)
  for (const key of order.slice(1)) assert.ok(page.includes(`v-else-if="active === '${key}'"`))
})

test('new configuration uses enabled catalog groups and existing references keep their keys', async () => {
  const admin = read('components/EnergyAdmin.vue')
  assert.match(admin, /groupCatalog\.value\.filter\(item => item\.enabled\)/)
  assert.match(admin, /v-if="editing" disabled :value="groupLabel\(form\.groupKey\)"/)
  const facade = read('api/observations.js')
  assert.match(facade, /request\.patch\('\/energy\/sampling-groups', data, \{ \.\.\.quiet, params: \{ groupKey \} \}\)/)
  assert.match(facade, /request\.patch\('\/energy\/metric-configs', data, \{ params: \{ meterId, groupKey, metricKey \} \}\)/)

  const { descriptor } = parse(read('components/EnergyCurveGroups.vue'))
  const script = compileScript(descriptor, { id: 'energy-curve-catalog' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) =>
      `const ${binding.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`)
    .replace('export default', 'return')
  const stoppedKey = 'legacy/group'
  const activeKey = 'active.group'
  const existing = { curveGroupKey: 'existing', groupKey: stoppedKey, titleZh: '原图', titleEn: '',
    sortOrder: 1, enabled: true, series: [{ meterId: 'meter-a', metricKey: 'reading', enabled: true, lineStyle: 'solid' }] }
  const meters = ['meter-a', 'meter-b'].map(meterId => ({ meterId, readRoles: ['admin'] }))
  const definitions = meters.flatMap(({ meterId }) => [stoppedKey, activeKey].map(groupKey => ({
    meterId, groupKey, metricKey: 'reading', valueType: 'number', quantityKey: 'energy', unit: 'kWh'
  })))
  const groups = [{ groupKey: stoppedKey, enabled: false }, { groupKey: activeKey, enabled: true }]
  const created = [], updated = []
  let mount, unmount
  const deps = {
    vue: { ...vue, onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn } },
    'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/components/common/ClientPaginatedTable.vue': {},
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/utils/tableColumnWidths': { useTableColumnWidths: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns: () => ({}) },
    './energyCurveGroups': { bindingKey, curveIssue, curveTitle },
    '../api/observations': {
      energyCurveGroups: async () => [existing], energyMeters: async () => meters,
      energyConfigs: async () => definitions, energySamplingGroups: async () => groups,
      createEnergyCurveGroup: async data => created.push(data),
      updateEnergyCurveGroup: async (key, patch) => updated.push([key, patch])
    }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({}, { expose() {} }))
    await mount()
    state.open()
    assert.deepEqual(state.formGroups.value, [activeKey])
    assert.equal(state.form.groupKey, activeKey)
    assert.deepEqual(state.formMeters.value, ['meter-a', 'meter-b'])
    assert.deepEqual(state.formMetrics('meter-b').map(metric => metric.metricKey), ['reading'])
    Object.assign(state.form, { curveGroupKey: 'new', titleEn: 'New chart',
      series: [{ ...existing.series[0], meterId: 'meter-b' }] })
    await state.save()
    assert.deepEqual(created, [{ curveGroupKey: 'new', groupKey: activeKey, titleZh: '', titleEn: 'New chart',
      sortOrder: 0, enabled: true, series: [{ ...existing.series[0], meterId: 'meter-b' }] }])

    state.open(existing)
    assert.deepEqual(state.formGroups.value, [stoppedKey, activeKey])
    assert.equal(state.form.groupKey, stoppedKey)
    assert.deepEqual(state.form.series, existing.series)
    assert.deepEqual(state.formMeters.value, ['meter-a'])
    assert.deepEqual(state.formMetrics('meter-a').map(metric => metric.metricKey), ['reading'])
    state.form.titleZh = '新标题'
    await state.save()
    assert.deepEqual(updated, [['existing', { titleZh: '新标题' }]])
  } finally {
    unmount?.()
    scope.stop()
  }
})

test('catalog table preserves widths, fixed actions, compact editor and two locales', () => {
  const page = read('components/EnergySamplingGroups.vue')
  assert.match(page, /useTableColumnWidths\('energy.sampling-groups'/)
  assert.match(page, /<a-table-column[^>]+obs\('actions'\)/)
  assert.match(page, /<a-table-column[^>]+fixed="right"[^>]+align="right"/)
  assert.match(page, /standard-form-dialog compact-form-dialog/)
  assert.match(page, /:mask-closable="true"/)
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
