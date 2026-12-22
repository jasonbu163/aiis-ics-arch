import * as apiTypes from '../../src/types/api.ts'
import axios from 'axios'
import { javascript } from '../typescript.mjs'
/** 锁定采样组工作区入口、原始组键查询参数及配置选项来源。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse, compileScript } from 'vue/compiler-sfc'
import * as vue from 'vue'
import { usePwFormErrorFocus, vPwErrorControl } from '../../src/components/common/usePwFormErrorFocus.ts'
import { bindingKey, curveIssue, curveIssues, curveTitle } from '../../src/app/energy/components/energyCurveGroups.ts'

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
  assert.match(admin, /v-if="editing" disabled :value="groupLabel\(form\.groupKey \?\? ''\)"/)
  const facade = read('api/observations.ts')
  assert.match(facade, /request\.patch<D\.Group>\('\/energy\/sampling-groups', data, \{ \.\.\.quiet, params: \{ groupKey \} \}\)/)
  assert.match(facade, /request\.patch<D\.Metric>\('\/energy\/metric-configs', data, \{ params: \{ meterId, groupKey, metricKey \} \}\)/)

  const { descriptor } = parse(read('components/EnergyCurveGroups.vue'))
  const script = javascript(compileScript(descriptor, { id: 'energy-curve-catalog' }).content)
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
    '@/types/api': apiTypes, axios,
    vue: { ...vue, onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn } },
    'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/components/common/ClientPaginatedTable.vue': {},
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/utils/tableColumnWidths': { useTableColumnWidths: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns: () => ({}) },
    '@/components/common/PwFormErrorSummary.vue': {},
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus, vPwErrorControl },
    './energyCurveGroups': { bindingKey, curveIssue, curveIssues, curveTitle },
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
  assert.match(page, /:mask-closable="!saving"/)
  assert.match(page, /:keyboard="!saving"/)
  assert.match(page, /@cancel="beforeClose\(\(\) => \{ dialog = false \}\)"/)
  const zh = JSON.parse(read('locales/zh-CN.json')).samplingGroups
  const en = JSON.parse(read('locales/en-US.json')).samplingGroups
  assert.deepEqual(Object.keys(zh), Object.keys(en))
  assert.equal(zh.title, '采样组配置')
  assert.equal(en.title, 'Sampling Groups')
})

test('sampling group input preserves Unicode and checks the limits before saving', async () => {
  const page = read('components/EnergySamplingGroups.vue')
  assert.doesNotMatch(page, /maxlength/)
  const script = javascript(compileScript(parse(page).descriptor, { id: 'sampling-group-constraints' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) =>
      `const ${binding.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`)
    .replace('export default', 'return')
  const writes = []
  let complete
  const deps = {
    '@/types/api': apiTypes, axios,
    vue: { ...vue, onMounted() {} },
    'vue-i18n': { useI18n: () => ({ t: key => key }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/PwFormErrorSummary.vue': {},
    '@/components/common/BaseCard.vue': {}, '@/components/common/ClientPaginatedTable.vue': {},
    './EnergyFieldHelp.vue': {},
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus },
    '@/utils/tableColumnWidths': { useTableColumnWidths: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns: () => ({}) },
    '../api/observations': {
      energySamplingGroups: async () => [],
      createEnergySamplingGroup: payload => {
        writes.push(payload)
        return new Promise(resolve => { complete = resolve })
      }
    }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({}, { expose() {} }))
    state.openEditor()
    const groupKey = '😀'.repeat(64)
    const name = '界'.repeat(127) + '😀'
    Object.assign(state.form, { groupKey: groupKey + 'a', nameZh: ' ' + name + '字 ', nameEn: name + 'b' })
    assert.equal(state.valid.value, false)
    assert.deepEqual(state.issues.value.map(issue => issue.key), ['groupKey', 'nameZh', 'nameEn'])
    await state.save()
    assert.deepEqual(writes, [])
    assert.equal(state.form.groupKey, groupKey + 'a')
    assert.equal(state.form.nameZh, ' ' + name + '字 ')
    assert.equal(state.form.nameEn, name + 'b')
    Object.assign(state.form, { groupKey, nameZh: ' ' + name + ' ', nameEn: name })
    assert.equal(state.valid.value, true)
    const pending = state.save()
    state.beforeClose(() => { state.dialog.value = false })
    await state.save()
    assert.equal(state.dialog.value, true)
    assert.deepEqual(writes, [{ groupKey, nameZh: name, nameEn: name, sortOrder: 0, enabled: true }])
    complete()
    await pending
    assert.equal(state.dialog.value, false)
    state.openEditor()
    state.beforeClose(() => { state.dialog.value = false })
    assert.equal(state.dialog.value, false)
  } finally {
    scope.stop()
  }
})
