class TestElement {}
class TestInput extends TestElement {}
import * as apiTypes from '../../src/types/api.ts'
import axios from 'axios'
import { javascript } from '../typescript.mjs'
/** 设备与过程列表指标标题和假值展示的回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parse, compileScript } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import * as vue from 'vue'
import { usePwFormErrorFocus, vPwErrorControl } from '../../src/components/common/usePwFormErrorFocus.ts'
import * as echarts from 'echarts'
import { bindingKey, curveIssue, curveTitle, targetKey } from '../../src/app/energy/components/energyCurveGroups.ts'
import { useFittedTableColumns } from '../../src/utils/useFittedTableColumns.ts'
import { splitObservedPoints } from '../../src/app/monitor/components/observations/curveSeries.ts'
import { metricField, metricTitle, metricValue } from '../../src/app/equipment/components/observations/columnModel.ts'
import { useTableColumnWidths } from '../../src/utils/tableColumnWidths.ts'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '../../src/utils/date.ts'

test('metric columns retain stable keys and distinguish zero, false, empty and missing', () => {
  const row = { values: [{ metricKey: 'temperature', value: 0 }, { metricKey: 'ready', value: false }, { metricKey: 'coil', value: '' }] }
  assert.equal(metricField('temperature'), 'metric:temperature')
  assert.equal(metricValue(row, 'temperature'), '0')
  assert.equal(metricValue(row, 'ready'), 'false')
  assert.equal(metricValue(row, 'coil'), '')
  assert.equal(metricValue(row, 'other'), '—')
  assert.equal(metricValue({}, 'other'), '—')
})

test('localized titles show optional unit without changing the field key', () => {
  const metric = { nameZh: '实际温度', nameEn: 'Actual temperature', unit: '°C' }
  assert.equal(metricTitle(metric, 'zh-CN'), '实际温度 (°C)')
  assert.equal(metricTitle(metric, 'en-US'), 'Actual temperature (°C)')
  assert.equal(metricTitle({ ...metric, unit: null }, 'en-US'), 'Actual temperature')
})

test('actual list setup saves independent display settings and restores stable column widths', async () => {
  const source = await readFile(new URL('../../src/app/equipment/components/observations/RecordList.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'observation-records' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const fields = [{ groupKey: 'temperature', slotNo: 7, metricKey: 'actual', enabled: false, listVisible: false,
    listOrder: null, nameZh: '实际温度', nameEn: 'Actual temperature', unit: '°C' }]
  fields.push(...Array.from({ length: 8 }, (_, i) => ({
    ...fields[0], slotNo: 8 + i, metricKey: 'other' + i, nameEn: 'Other ' + i
  })))
  const calls = [], hooks = [], store = new Map()
  let rejectLast = true
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  const api = {
    equipmentOptions: async () => [], latestList: async () => ({ items: [], total: 0 }), latestDetail: async () => ({}), updateLatest: async () => {},
    observationListColumns: async target => ({ target, items: structuredClone(fields) }),
    updateBinding: async (target, group, slot, changes) => {
      calls.push({ target, group, slot, changes })
      if (slot === 15 && rejectLast) throw new Error('temporary failure')
      Object.assign(fields.find(field => field.slotNo === slot), changes)
    }
  }
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},
    '@/components/common/PwFormErrorSummary.vue': {},
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus, vPwErrorControl },

    vue: { ...vue, onMounted: fn => hooks.push(fn), onBeforeUnmount: () => {} }, 'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@ant-design/icons-vue': {}, '@/components/common/BaseCard.vue': {},
    '@/components/common/ActionButton.vue': {}, '@/utils/date': { formatShanghaiDateTime: v => v, shanghaiInputToRfc3339: v => v },
    '@/utils/tableColumnWidths': { useTableColumnWidths }, '../../api/observations': api,
    '@/app/monitor/api/observations': { monitorOptions: async () => [], historyList: async () => ({ items: [], total: 0 }), historyDetail: async () => ({}), updateHistory: async () => {} },
    './columnModel': { metricField, metricTitle, metricValue }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({ target: 'history' }, { expose() {} }))
    await Promise.all(hooks.map(fn => fn()))
    assert.equal(state.visibleColumns.value.length, 0)
    state.openColumnSettings()
    state.columnPageRows.value[0].listVisible = true
    state.columnDialog.value = false
    state.openColumnSettings()
    assert.equal(state.columnPageRows.value[0].listVisible, false)
    Object.assign(state.columnPageRows.value[0], { listVisible: true, listOrder: 10 })
    state.columnPage.value = 2
    state.columnPageRows.value[0].listVisible = true
    state.columnFilters.keyword = 'Other 3'
    state.searchColumnSettings()
    assert.equal(state.columnPageRows.value.length, 1)
    assert.equal(calls.length, 0)
    await state.saveColumnSettings()
    assert.deepEqual(calls, [
      { target: 'history', group: 'temperature', slot: 7, changes: { listVisible: true, listOrder: 10 } },
      { target: 'history', group: 'temperature', slot: 15, changes: { listVisible: true } }
    ])
    assert.equal(state.columnDialog.value, true)
    assert.deepEqual(state.columnIssues.value.map(issue => [issue.key, issue.message]), [
      [JSON.stringify(['temperature', 15]), 'equipment.observation.columnRetryRow']
    ])
    assert.equal(state.columnPage.value, 2)
    assert.equal(state.columnPageRows.value[0].metricKey, 'other7')
    assert.equal(state.listColumns.value.find(field => field.slotNo === 7).listVisible, true)
    assert.equal(state.listColumns.value.find(field => field.slotNo === 15).listVisible, false)
    rejectLast = false
    await state.saveColumnSettings()
    assert.equal(calls.length, 3)
    assert.equal(calls[2].slot, 15)
    assert.equal(state.columnDialog.value, false)
    assert.equal(fields[0].enabled, false)
    assert.equal(state.visibleColumns.value[0].metricKey, 'actual')
    state.columns.value.onHeaderDragEnd(240, 160, { property: 'metric:actual' })
    await state.loadColumns()
    assert.equal(state.columns.value.widths['metric:actual'], 240)
    state.columns.value.reset()
    assert.equal(state.columns.value.widths['metric:actual'], 160)
    assert.match(descriptor.template.content, /v-for="field in visibleColumns"/)
  } finally { scope.stop(); delete globalThis.localStorage }
})

const energySamplingGroups = async () => ['electricity', 'power'].map(groupKey => ({
  groupKey, nameZh: groupKey, nameEn: groupKey, enabled: true
}))

test('energy settings save column order and the sample list respects it', async () => {
  const source = await readFile(new URL('../../src/app/energy/components/EnergyAdmin.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'energy-admin' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const fields = [
    { meterId: 'meter1', groupKey: 'power', metricKey: 'a', slotNo: 1, listVisible: true, listOrder: 20, rules: {}, enabled: true },
    { meterId: 'meter1', groupKey: 'power', metricKey: 'b', slotNo: 2, listVisible: true, listOrder: 10, rules: {}, enabled: true },
    { meterId: 'meter1', groupKey: 'power', metricKey: 'c', slotNo: 3, listVisible: false, listOrder: 0, rules: {}, enabled: true },
    { meterId: 'meter1', groupKey: 'power', metricKey: 'd', slotNo: 4, listVisible: true, listOrder: null, rules: {}, enabled: true }
  ]
  const calls = [], hooks = [], store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  const api = {
    energyOptions: async () => [{ meterId: 'meter1' }], energyConfigs: async () => structuredClone(fields),
    createEnergyConfig: async () => {}, energyAdminSamples: async () => ({ items: [], total: 0 }), updateEnergySample: async () => {},
    updateEnergyConfig: async (meter, group, metric, changes) => { calls.push({ meter, group, metric, changes }) }
  }
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},
    '@/components/common/PwFormErrorSummary.vue': {},
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus, vPwErrorControl },

    vue: { ...vue, onMounted: fn => hooks.push(fn) }, 'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/utils/date': { formatShanghaiDateTime: value => value },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/utils/tableColumnWidths': { useTableColumnWidths }, '../api/observations': { energySamplingGroups, ...api }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({ kind: 'samples' }, { expose() {} }))
    state.meter.value = 'meter1'
    await state.load()
    assert.deepEqual(state.visibleColumns.value.map(field => field.metricKey), ['b', 'a', 'd'])
    assert.match(descriptor.template.content, /v-model:value="form\.listOrder"/)
    const editor = scope.run(() => component.setup({ kind: 'config', active: true }, { expose() {} }))
    await editor.loadConfig()
    editor.openConfig(editor.configs.value[0])
    editor.form.listOrder = 5
    await editor.save()
    assert.equal(calls[0].metric, 'a')
    assert.equal(calls[0].changes.listOrder, 5)
    assert.equal(calls[0].changes.listVisible, true)
    assert.equal(calls[0].changes.enabled, true)
  } finally { scope.stop(); delete globalThis.localStorage }
})

async function energyAdminFixture(kind, api) {
  const source = await readFile(new URL('../../src/app/energy/components/EnergyAdmin.vue', import.meta.url), 'utf8')
  const script = javascript(compileScript(parse(source).descriptor, { id: 'energy-admin-race' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  let mount
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},
    '@/components/common/PwFormErrorSummary.vue': {},
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus, vPwErrorControl },
 vue: { ...vue, onMounted: fn => { mount = fn }, onBeforeUnmount: () => {} },
    'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/utils/date': { formatShanghaiDateTime: value => value },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/utils/tableColumnWidths': { useTableColumnWidths }, '../api/observations': { energySamplingGroups, ...api } }
  const scope = vue.effectScope()
  const component = new Function('deps', script)(deps)
  const state = scope.run(() => component.setup({ kind, active: true }, { expose() {} }))
  return { state, mount, close() { scope.stop(); delete globalThis.localStorage } }
}

test('energy data defaults to all meters and scopes same-key metric columns to their own meters', async () => {
  const meters = [{ meterId: 'A' }, { meterId: 'B' }]
  const fields = meters.map(({ meterId }) => ({
    meterId, groupKey: 'power', metricKey: 'total', slotNo: 1, nameZh: '累计电量',
    nameEn: 'Cumulative electricity', unit: 'kWh', listVisible: true
  }))
  const records = meters.map(({ meterId }, index) => ({
    id: String(index + 1), meterId, groupKey: 'power', values: [{ metricKey: 'total', value: index * 15 }]
  }))
  const calls = [], writes = []
  const { state, mount, close } = await energyAdminFixture('samples', {
    energyOptions: async () => meters,
    energyConfigs: async ({ meterId }) => fields.filter(field => !meterId || field.meterId === meterId),
    energyAdminSamples: async params => {
      calls.push(params)
      const items = records.filter(row => !params.meterId || row.meterId === params.meterId)
      return { items, total: items.length }
    },
    updateEnergySample: async (id, changes) => { writes.push([id, changes]) }
  })
  try {
    await mount()
    assert.equal(state.sampleFilters.meter, '')
    assert.deepEqual(calls[0], { meterId: undefined, groupKey: undefined, page: 1, pageSize: 20 })
    const [a, b] = state.visibleColumns.value
    const aKey = state.fieldKey(a)
    assert.notEqual(aKey, state.fieldKey(b))
    assert.equal(state.metricTitle(b), '累计电量 (kWh) · B')
    assert.equal(state.metricValue(state.samples.value[0], a), '0')
    assert.equal(state.metricValue(state.samples.value[0], b), '—')
    assert.equal(state.metricValue(state.samples.value[1], b), '15')
    state.widths.value.onHeaderDragEnd(224, 160, { property: aKey })
    state.openSample(state.samples.value[1])
    assert.equal(state.dialog.value, true)
    state.form.remark = 'review'
    await state.save()
    assert.deepEqual(writes, [['2', { remark: 'review', reviewMark: null }]])

    state.page.value = 2
    await state.load()
    assert.equal(calls.at(-1).page, 2)
    assert.equal(state.widths.value.widths[aKey], 224)
    state.sampleFilters.group = ' power '
    await state.searchSamples()
    assert.deepEqual(calls.at(-1), { meterId: undefined, groupKey: 'power', page: 1, pageSize: 20 })
    state.sampleFilters.meter = 'B'
    await state.searchSamples()
    assert.equal(calls.at(-1).meterId, 'B')
    assert.equal(state.fieldKey(state.visibleColumns.value[0]), 'metric:power:total')
    assert.deepEqual(state.samples.value.map(row => row.meterId), ['B'])
    await state.resetSamples()
    assert.deepEqual(calls.at(-1), calls[0])
    assert.equal(state.sampleFilters.meter, '')
    assert.equal(state.widths.value.widths[aKey], 224)
  } finally { close() }
})

test('energy config selection rejects out-of-order results and stale edit targets', async () => {
  const requests = { A: deferred(), B: deferred() }, counts = {}, writes = []
  const field = meterId => ({ meterId, groupKey: 'power', metricKey: 'reading', slotNo: 1, rules: {}, listVisible: true })
  const api = { energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }], energyConfigs: ({ meterId }) => {
    if (!meterId) return Promise.resolve([field('A'), field('B')])
    counts[meterId] = (counts[meterId] || 0) + 1
    return counts[meterId] === 1 ? requests[meterId].promise : Promise.resolve([field(meterId)])
  }, createEnergyConfig: async value => writes.push(value), energyAdminSamples: async () => ({ items: [], total: 0 }),
  updateEnergySample: async () => {}, updateEnergyConfig: async (...args) => writes.push(args) }
  const { state, close } = await energyAdminFixture('config', api)
  try {
    await state.loadConfig()
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['A', 'B'])
    state.openConfig()
    assert.equal(state.form.meterId, '')
    await state.save()
    assert.equal(writes.length, 0)
    state.draft.meter = 'A'; const first = state.searchConfig()
    state.draft.meter = 'B'; const second = state.searchConfig()
    requests.B.resolve([field('B')]); await second
    requests.A.resolve([field('A')]); await first
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['B'])
    state.openConfig(field('A')); await state.save()
    assert.equal(writes.length, 0)
    state.openConfig(state.configs.value[0]); state.form.listOrder = 5
    state.form.meterId = 'A'; state.form.groupKey = 'other'; state.form.metricKey = 'other'
    await state.save()
    assert.deepEqual(writes[0].slice(0, 3), ['B', 'power', 'reading'])
    state.openConfig(state.configs.value[0]); state.draft.meter = 'A'
    await state.searchConfig()
    await state.save()
    assert.equal(writes.length, 1)
    await state.resetConfigFilters()
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['A', 'B'])
  } finally { close() }
})

test('energy samples retain current meter, group and page across delayed results and errors', async () => {
  const pending = new Map(), writes = [], sampleCalls = []
  const field = (meterId, groupKey = 'power') => ({ meterId, groupKey, metricKey: 'reading', slotNo: 1, rules: {}, listVisible: true })
  const key = p => `${p.meterId}:${p.groupKey || 'all'}:${p.page}`
  const api = { energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }],
    energyConfigs: async ({ meterId, groupKey }) => [field(meterId, groupKey || 'power')],
    energyAdminSamples: p => { sampleCalls.push(key(p)); const request = deferred(); pending.set(key(p), request); return request.promise },
    createEnergyConfig: async () => {}, updateEnergyConfig: async () => {}, updateEnergySample: async (...args) => { writes.push(args) } }
  const { state, close } = await energyAdminFixture('samples', api)
  const settle = async () => { await vue.nextTick(); await Promise.resolve(); await vue.nextTick() }
  const row = (meterId, id, groupKey = 'power') => ({ id, meterId, groupKey, values: [], remark: '', reviewMark: '' })
  try {
    state.sampleFilters.meter = 'A'; const a = state.searchSamples(); await settle()
    state.sampleFilters.meter = 'B'; const b = state.searchSamples(); await settle()
    pending.get('B:all:1').resolve({ items: [row('B', 'b')], total: 1 }); await b
    pending.get('A:all:1').resolve({ items: [row('A', 'a')], total: 1 }); await a
    assert.deepEqual(state.samples.value.map(item => item.id), ['b'])
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['B'])
    state.openSample(row('A', 'a')); await state.save(); assert.equal(writes.length, 0)
    state.openSample(state.samples.value[0]); state.form.remark = 'reviewed'; state.form.id = 'a'
    const saving = state.save(); await settle()
    pending.get('B:all:1').resolve({ items: [row('B', 'b')], total: 1 }); await saving
    assert.equal(writes[0][0], 'b')
    state.openSample(state.samples.value[0]); state.group.value = 'zone1'; await state.save()
    assert.equal(writes.length, 1)
    const first = state.load(); await settle()
    state.group.value = 'zone2'; const second = state.load(); await settle()
    pending.get('B:zone2:1').resolve({ items: [row('B', 'z2', 'zone2')], total: 60 }); await second
    pending.get('B:zone1:1').reject(new Error('obsolete')); await first
    assert.equal(state.failed.value, false); assert.equal(state.samples.value[0].id, 'z2')
    state.page.value = 2; const page2 = state.load(); await settle()
    assert.equal(state.total.value, 60)
    state.page.value = 3; const page3 = state.load(); await settle()
    pending.get('B:zone2:3').resolve({ items: [row('B', 'p3', 'zone2')], total: 3 }); await page3
    pending.get('B:zone2:2').resolve({ items: [row('B', 'p2', 'zone2')], total: 3 }); await page2
    assert.equal(state.samples.value[0].id, 'p3')
    assert.ok(sampleCalls.includes('B:zone2:3'))
  } finally { close() }
})

test('energy retry and an obsolete save failure cannot alter the new selection', async () => {
  const save = deferred(), writes = [], options = { attempts: 0 }
  const field = meterId => ({ meterId, groupKey: 'power', metricKey: 'reading', slotNo: 1, rules: {} })
  const api = { energyOptions: async () => { if (++options.attempts === 1) throw new Error('unavailable'); return [{ meterId: 'A' }, { meterId: 'B' }] },
    energyConfigs: async ({ meterId }) => meterId ? [field(meterId)] : [field('A'), field('B')], energyAdminSamples: async () => ({ items: [], total: 0 }),
    createEnergyConfig: async () => {}, updateEnergyConfig: (...args) => { writes.push(args); return save.promise }, updateEnergySample: async () => {} }
  const { state, close } = await energyAdminFixture('config', api)
  try {
    await state.loadConfig(); assert.equal(state.failed.value, true)
    await state.loadConfig()
    assert.equal(state.failed.value, false)
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['A', 'B'])
    state.openConfig(state.configs.value[0]); const saving = state.save()
    state.draft.meter = 'B'; await state.searchConfig()
    save.reject(new Error('old save failure')); await saving
    assert.equal(state.failed.value, false)
    assert.equal(state.saveError.value, '')
    assert.deepEqual(state.configs.value.map(item => item.meterId), ['B'])
    assert.equal(writes[0][0], 'A')
  } finally { close() }
})

test('superseded energy configuration request cannot start a sample request for the new meter', async () => {
  const a = deferred(), calls = []
  const api = { energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }],
    energyConfigs: ({ meterId }) => meterId === 'A' ? a.promise : Promise.resolve([]),
    energyAdminSamples: async p => { calls.push(p.meterId); return { items: [], total: 0 } }, createEnergyConfig: async () => {},
    updateEnergyConfig: async () => {}, updateEnergySample: async () => {} }
  const { state, close } = await energyAdminFixture('samples', api)
  try {
    state.sampleFilters.meter = 'A'; const first = state.searchSamples(); await vue.nextTick()
    state.sampleFilters.meter = 'B'; await state.searchSamples()
    a.resolve([]); await first
    assert.deepEqual(calls, ['B'])
  } finally { close() }
})

test('curve area picker uses localized labels while retaining stable group keys', async () => {
  const source = await readFile(new URL('../../src/app/monitor/components/observations/CurveChart.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'curve-area-picker' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const group = vue.reactive({ title: '温度', series: [{ groupKey: 'heatZone1', groupLabel: '一号加热区', points: [] }] })
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue: { ...vue, onMounted: () => {}, onBeforeUnmount: () => {} },
    'vue-i18n': { useI18n: () => ({ t: key => key }) }, '@/utils/echarts': { default: {}, getEChartsTheme: () => ({}) },
    '@/utils/date': { formatShanghaiDateTime: value => value }, '@/store/theme': { useThemeStore: () => ({ theme: 'light' }) },
    '@/components/common/ActionButton.vue': {}, './curveSeries': { splitObservedPoints: () => ({ line: [], simultaneous: [] }) }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({ group, range: [] }, { expose() {} }))
    assert.deepEqual(state.available.value, ['heatZone1'])
    assert.equal(state.areaLabels.value.get('heatZone1'), '一号加热区')
    group.series[0].groupLabel = 'Renamed Zone One'
    assert.equal(state.areaLabels.value.get('heatZone1'), 'Renamed Zone One')
    assert.deepEqual(state.selected.value, ['heatZone1'])
    assert.match(descriptor.template.content, /:value="key"[^>]*>\{\{ areaLabels\.get\(key\) \}\}/)
  } finally { scope.stop() }
})

test('actual ECharts time axis retains microsecond order and missing or simultaneous samples', async () => {
  const source = await readFile(new URL('../../src/app/monitor/components/observations/CurveChart.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'curve-axis' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const time = suffix => `2500-01-01T10:00:${suffix}+08:00`
  const group = { title: 'Temperature', unit: '°C', series: [{ groupKey: 'zone', groupLabel: 'Zone', label: 'Actual', points: [
    { observedAt: time('00.123001'), value: 10 }, { observedAt: time('00.123002'), value: 20 },
    { observedAt: time('01.000000'), present: false, value: null }, { observedAt: time('02.000000'), value: 30 },
    { observedAt: time('03.000000'), value: 40 }, { observedAt: time('03.000000'), value: 50 }
  ] }] }
  let chart
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue: { ...vue, onMounted: () => {}, onBeforeUnmount: () => {} }, 'vue-i18n': { useI18n: () => ({ t: key => key }) },
    '@/utils/echarts': { default: { init: () => (chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 1000, height: 400 })) }, getEChartsTheme: () => null },
    '@/utils/date': { formatShanghaiDateTime: value => value }, '@/store/theme': { useThemeStore: () => ({ theme: 'light' }) },
    '@/components/common/ActionButton.vue': {}, './curveSeries': { splitObservedPoints }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', 'getComputedStyle', script)(deps, () => ({ getPropertyValue: () => '#555555' }))
    const state = scope.run(() => component.setup({ group, range: [time('00'), time('04')] }, { expose() {} }))
    state.element.value = {}
    state.render()
    const line = chart.getModel().getSeriesByIndex(0).getData()
    const simultaneous = chart.getModel().getSeriesByIndex(1).getData()
    assert.ok(line.get('x', 0) < line.get('x', 1))
    assert.ok(chart.convertToPixel({ xAxisIndex: 0 }, line.get('x', 0)) < chart.convertToPixel({ xAxisIndex: 0 }, line.get('x', 1)))
    assert.equal(Number.isNaN(line.get('y', 2)), true)
    assert.equal(Number.isNaN(line.get('y', 4)), true)
    assert.equal(simultaneous.get('x', 0), simultaneous.get('x', 1))
    assert.deepEqual([simultaneous.get('y', 0), simultaneous.get('y', 1)], [40, 50])
    const original = group.series[0].points[0].observedAt
    assert.equal(line.getRawDataItem(0)[2], original)
    const formatter = chart.getOption().tooltip[0].formatter
    assert.match(formatter([{ axisValue: line.get('x', 0), marker: '', seriesName: 'Actual',
      value: line.getRawDataItem(0), data: line.getRawDataItem(0) }]), new RegExp(original.replace('+', '\\+')))
    assert.equal(state.precisionLimited.value, false)
    chart.dispose()
    const wideGroup = { ...group, series: [{ ...group.series[0], points: [
      { observedAt: '2600-01-01T00:00:00.123001Z', value: 1 },
      { observedAt: '2600-01-01T00:00:00.123002Z', value: 2 }
    ] }] }
    const wide = scope.run(() => component.setup({ group: wideGroup,
      range: ['2300-01-01T00:00:00Z', '2601-01-01T00:00:00Z'] }, { expose() {} }))
    wide.element.value = {}
    wide.render()
    assert.equal(wide.precisionLimited.value, true)
    assert.equal(chart.getModel().getSeriesByIndex(0).getData().count(), 2)
    assert.match(descriptor.template.content, /v-if="canPlot && precisionLimited"/)
  } finally { chart?.dispose(); scope.stop() }
})

async function energyPageFixture(api, { translate = key => key, language = 'zh-CN',
  schedule = setInterval, unschedule = clearInterval } = {}) {
  const source = await readFile(new URL('../../src/app/energy/views/consumption.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'energy-races' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  let mount, unmount
  const locale = vue.ref(language)
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue: { ...vue, onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn } },
    'vue-i18n': { useI18n: () => ({ t: translate, locale }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/utils/date': { shanghaiInputToRfc3339 },
    '@/app/monitor/components/observations/CurveChart.vue': {},
    '../components/EnergyCurveStatus.vue': {},
    '../api/observations': { energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }],
      energyDefinitions: async () => [metric('A'), metric('B')],
      energyConsumptionCurveGroups: async () => [],
      energyLatestTarget: async () => ({ meterId: 'A', groupKey: 'electricity' }),
      energySamples: async () => response([sample(8)]),
      energySummary: async () => ({ latest: 8, amount: 8 }),
      ...api },
    '../components/energyCurveGroups': { bindingKey, curveIssue, curveTitle, targetKey }
  }
  const scope = vue.effectScope()
  const component = new Function('deps', 'setInterval', 'clearInterval', script)(deps, schedule, unschedule)
  const state = scope.run(() => component.setup({}, { expose() {} }))
  return { state, locale, mount, close: () => { unmount(); scope.stop() } }
}

const start = '2026-11-24 00:00:00'
const end = '2026-11-24 01:00:00'
const time = second => `2026-11-24T00:00:${String(second).padStart(2, '0')}+08:00`
const metric = (meterId, groupKey = 'electricity') => ({
  meterId, groupKey, metricKey: 'reading', nameZh: `指标-${groupKey}`, nameEn: `Metric ${groupKey}`,
  unit: 'kWh', quantityKey: 'energy', valueType: 'number', measurementMode: 'cumulative'
})
const sample = (value, second = 25) => ({
  id: second, observedAt: time(second), quality: 'good',
  values: value === null ? [] : [{ metricKey: 'reading', value }]
})
const response = (items, totalPages = 1) => ({ items, totalPages })
const savedCurve = (curveGroupKey, meterId, groupKey = 'electricity') => ({
  curveGroupKey, groupKey, titleZh: curveGroupKey, titleEn: curveGroupKey, enabled: true,
  series: [{ meterId, metricKey: 'reading', enabled: true, lineStyle: 'solid' }]
})

function deferred() {
  let resolve, reject
  const promise = new Promise((done, fail) => { resolve = done; reject = fail })
  return { promise, resolve, reject }
}

async function until(predicate, message) {
  for (let attempt = 0; attempt < 25; attempt++) {
    if (predicate()) return
    await new Promise(resolve => setImmediate(resolve))
  }
  assert.fail(message)
}

async function assertEmptySavedCurve(group) {
  const source = await readFile(new URL('../../src/app/monitor/components/observations/CurveChart.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'energy-empty-chart' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (name === '@/utils/echarts') return 'const echarts = {}; const getEChartsTheme = () => ({})'
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const deps = {
    '@/types/api': apiTypes, axios,
    vue: { ...vue, onMounted: () => {}, onBeforeUnmount: () => {} },
    'vue-i18n': { useI18n: () => ({ t: key => key }) },
    '@/utils/date': { formatShanghaiDateTime },
    '@/store/theme': { useThemeStore: () => ({ theme: 'light' }) },
    '@/components/common/ActionButton.vue': {}, './curveSeries': { splitObservedPoints }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({ group, range: [], meterSeries: true }, { expose() {} }))
    assert.equal(state.canPlot.value, false)
    assert.equal(state.emptyReason.value, 'noChartData')
    assert.equal(state.shown.value.length, 1)
  } finally { scope.stop() }
}

test('energy statistics reject incomplete or non-increasing Shanghai history ranges in both languages', async () => {
  const expected = {
    'zh-CN': '请填写完整有效的起止时间，结束时间必须晚于开始时间',
    'en-US': 'Enter both times. The end time must be later than the start time.'
  }
  for (const [locale, message] of Object.entries(expected)) {
    const messages = JSON.parse(await readFile(new URL(`../../src/app/energy/locales/${locale}.json`, import.meta.url), 'utf8'))
    const calls = []
    const c = await energyPageFixture({
      energySamples: async params => { calls.push(['samples', params]); return response([]) },
      energySummary: async params => { calls.push(['summary', params]); return { amount: 0 } }
    }, { language: locale, translate: key => key === 'energy.observation.invalidHistoryRange' ? messages.observation.invalidHistoryRange : key })
    const { state: s } = c
    try {
      await c.mount()
      calls.length = 0
      s.meter.value = 'A'
      s.group.value = 'electricity'
      for (const invalid of [[start], ['', end], [start, start], [end, start], ['2026-02-30 00:00:00', end]]) {
        s.range.value = invalid
        await s.submitQuery()
        assert.equal(s.rangeError.value, message, locale)
        assert.deepEqual(calls, [])
      }
      s.range.value = [start, end]
      await s.submitQuery()
      assert.equal(s.rangeError.value, '')
      assert.equal(s.manualResult.value.summary.amount, 0)
      assert.deepEqual(calls.map(([kind, params]) => [kind, params.from, params.to]),
        ['samples', 'summary'].map(kind => [kind, '2026-11-24T00:00:00+08:00', '2026-11-24T01:00:00+08:00']))
    } finally { c.close() }
  }
})

test('energy statistics open on the latest readable meter with all filters blank and restore recent samples', async () => {
  const requests = []
  let curves = []
  let items = [sample(1010, 26), sample(1000, 25)]
  const c = await energyPageFixture({
    energyConsumptionCurveGroups: async () => curves,
    energyLatestTarget: async params => {
      requests.push(['latest', params]); return { meterId: 'B', groupKey: 'electricity' }
    },
    energySamples: async params => { requests.push(['samples', params]); return response(items, 3) },
    energySummary: async params => { requests.push(['summary', params]); return { latest: 1010, amount: 10 } }
  })
  const { state: s } = c
  try {
    await c.mount()
    assert.deepEqual(requests.map(x => x[0]), ['latest', 'samples', 'summary'])
    assert.deepEqual([s.selection.value, s.meter.value, s.group.value, s.metric.value], [s.MANUAL, '', '', ''])
    assert.equal(s.range.value, null)
    assert.deepEqual(requests[0][1], { meterId: undefined, groupKey: undefined, metricKey: undefined })
    assert.deepEqual(requests[1][1], { meterId: 'B', groupKey: 'electricity', page: 1, pageSize: 20 })
    assert.deepEqual(requests[2][1], { meterId: 'B', groupKey: 'electricity', metricKey: 'reading', from: time(25), to: time(26) })
    assert.equal(s.manualResult.value.summary.latest, 1010)
    assert.deepEqual(s.manualResult.value.bounds, [time(25), time(26)])
    assert.deepEqual(s.manualCharts.value[0].series[0].points.map(p => p.value), [1000, 1010])
    s.range.value = [start, end]
    items = items.slice(0, 1)
    requests.length = 0
    await s.restore()
    assert.equal(s.manualResult.value.summary.reason, 'insufficient_samples')
    assert.equal(s.manualResult.value.summary.latest, 1010)
    assert.equal(s.manualResult.value.summary.amount, null)
    assert.equal(s.range.value, null)
    assert.equal(s.emptyMessage.value, '')
    assert.deepEqual(s.manualCharts.value[0].series[0].points.map(point => point.value), [1010])
    assert.deepEqual(requests.map(x => x[0]), ['latest', 'samples'])
    requests.length = 0
    s.meter.value = 'B'
    await vue.nextTick()
    s.meter.value = ''
    await until(() => s.manualResult.value?.summary.latest === 1010, 'clearing manual filter did not show recent records')
    assert.deepEqual(requests.map(([kind]) => kind), ['latest', 'samples'])

    curves = [savedCurve('readable-b', 'B'), savedCurve('readable-a', 'A')]
    requests.length = 0
    await s.refreshCatalog()
    assert.equal(s.selection.value, s.OVERVIEW)
    assert.deepEqual(s.chartGroups.value.map(chart => chart.key), ['readable-b', 'readable-a'])
    assert.deepEqual(s.chartGroups.value.map(chart => chart.series[0].meterId), ['B', 'A'])
    assert.equal(s.manualResult.value, null)
    assert.deepEqual(requests.map(([kind, params]) => [kind, params.meterId]), [['samples', 'B'], ['samples', 'A']])
    await s.select(s.MANUAL)
    s.range.value = [start, end]
    await s.restore()
    assert.equal(s.selection.value, s.OVERVIEW)
    assert.equal(s.range.value, null)
    assert.deepEqual(s.chartGroups.value.map(chart => chart.key), ['readable-b', 'readable-a'])
  } finally { c.close() }
})

test('energy auto refresh follows recent captures, skips overlap, and pauses for fixed history', async () => {
  const held = deferred()
  let target = 'A', holding = true, timerId = 0, tick
  const latest = [], timers = new Map()
  const schedule = (tick, interval) => {
    assert.equal(interval, 5000)
    timers.set(++timerId, tick)
    return timerId
  }
  const c = await energyPageFixture({
    energyLatestTarget: async params => {
      latest.push(params)
      return { meterId: target, groupKey: 'electricity' }
    },
    energySamples: async ({ meterId, from }) => {
      if (meterId === 'B' && !from && holding) await held.promise
      return response([sample(meterId === 'A' ? 4 : 8)])
    }
  }, { schedule, unschedule: timer => timers.delete(timer) })
  const { state: s } = c
  try {
    await c.mount()
    assert.equal(s.autoRefresh.value, false)
    assert.equal(timers.size, 0)
    assert.equal(s.manualResult.value.summary.latest, 4)
    s.autoRefresh.value = true
    await vue.nextTick()
    assert.equal(timers.size, 1)
    tick = timers.values().next().value
    target = 'B'
    const first = tick()
    await until(() => latest.length === 2, 'poll did not request latest')
    await tick()
    assert.equal(latest.length, 2)
    assert.equal(s.manualResult.value.summary.latest, 4)
    holding = false
    held.resolve()
    await first
    assert.equal(s.manualResult.value.primary.meterId, 'B')
    assert.equal(s.manualResult.value.summary.latest, 8)
    s.range.value = [start, end]
    await vue.nextTick()
    assert.equal(timers.size, 0)
    await tick()
    assert.equal(latest.length, 2)
    await s.submitQuery()
    assert.deepEqual([latest.at(-1).from, latest.at(-1).to], ['2026-11-24T00:00:00+08:00', '2026-11-24T01:00:00+08:00'])
    s.range.value = null
    await until(() => latest.length === 4 && s.manualResult.value?.summary.latest === 8, 'recent restore did not fetch')
    assert.equal(timers.size, 1)
    assert.equal(latest.at(-1).from, undefined)
  } finally {
    held.resolve()
    c.close()
  }
  assert.equal(timers.size, 0)
  await tick()
  assert.equal(latest.length, 4)
})

test('a delayed automatic target cannot replace a manually selected energy meter', async () => {
  const target = deferred()
  const calls = []
  const c = await energyPageFixture({
    energyLatestTarget: () => target.promise,
    energySamples: async ({ meterId }) => { calls.push(meterId); return response([sample(8)]) }
  })
  const { state: s } = c
  try {
    const initial = c.mount()
    await until(() => s.loading.value, 'initial query was not started')
    s.meter.value = 'B'
    s.group.value = 'electricity'
    await s.submitQuery()
    target.resolve({ meterId: 'A', groupKey: 'electricity' })
    await initial
    assert.deepEqual(calls, ['B'])
    assert.equal(s.manualResult.value.primary.meterId, 'B')
    assert.equal(s.manualFailed.value, false)
  } finally { target.resolve(null); c.close() }
})

test('initialization and retry share the readable catalog request and recover from failure', async () => {
  const initialOptions = deferred(), initialDirectory = deferred(), freshDirectory = deferred()
  const completed = []
  let definitions = 0, options = 0, configs = 0, deny = false
  const recent = []
  const c = await energyPageFixture({
    energyOptions: async () => {
      if (++options !== 1) return [{ meterId: 'B' }]
      const meters = await initialOptions.promise
      completed.push('options')
      return meters
    },
    energyDefinitions: async () => {
      if (++definitions !== 1) return freshDirectory.promise
      const metrics = await initialDirectory.promise
      completed.push('definitions')
      return metrics
    },
    energyConsumptionCurveGroups: async () => {
      if (++configs === 1) throw new Error('initial curve list failure')
      return []
    },
    energyLatestTarget: async () => {
      const meterId = deny ? 'B' : 'A'
      recent.push(meterId)
      return { meterId, groupKey: 'electricity' }
    },
    energySamples: async ({ meterId }) => {
      if (deny && meterId === 'A') throw Object.assign(new Error('revoked meter'), { response: { status: 403 } })
      return response([sample(meterId === 'A' ? 4 : 8)])
    }
  })
  const { state: s } = c
  try {
    const initial = c.mount()
    await until(() => s.curvesFailed.value, 'curve warning did not appear')
    assert.deepEqual({ options, definitions, configs }, { options: 1, definitions: 1, configs: 1 })
    assert.deepEqual(completed, [])
    assert.equal(s.optionsLoading.value, true)
    const retry = s.retryCatalog()
    assert.deepEqual({ options, definitions, configs }, { options: 1, definitions: 1, configs: 2 })
    assert.deepEqual(completed, [])
    assert.deepEqual(recent, [])
    initialOptions.resolve([{ meterId: 'A' }])
    await until(() => completed.includes('options'), 'original meter options did not settle')
    assert.deepEqual(completed, ['options'])
    assert.deepEqual(recent, [])
    assert.equal(s.optionsLoading.value, true)
    initialDirectory.resolve([metric('A')])
    await Promise.all([initial, retry])
    assert.deepEqual(completed, ['options', 'definitions'])
    assert.deepEqual({ options, definitions, configs }, { options: 1, definitions: 1, configs: 2 })
    assert.deepEqual(s.definitions.value.map(item => item.meterId), ['A'])
    assert.deepEqual(s.meters.value.map(item => item.meterId), ['A'])
    assert.equal(s.group.value, '')
    assert.equal(s.catalogFailed.value, false)
    assert.equal(s.manualResult.value.summary.latest, 4)
    assert.deepEqual(recent, ['A'])

    deny = true
    s.meter.value = 'A'
    s.group.value = 'electricity'
    await s.submitQuery()
    await until(() => definitions === 2 && options === 2, 'sample HTTP 403 did not start a new catalog')
    assert.equal(s.meter.value, '')
    assert.equal(s.manualResult.value, null)
    freshDirectory.resolve([metric('B')])
    await until(() => s.manualResult.value?.summary.latest === 8, 'the authorized meter did not replace the revoked meter')
    assert.deepEqual(s.meters.value.map(item => item.meterId), ['B'])
    assert.deepEqual(s.definitions.value.map(item => item.meterId), ['B'])
    assert.deepEqual(recent, ['A', 'B'])
  } finally {
    initialOptions.resolve([])
    initialDirectory.resolve([])
    freshDirectory.resolve([])
    c.close()
  }

  const older = deferred(), newer = deferred()
  let reads = 0, owners = 0, selections = 0
  const permissionRace = await energyPageFixture({
    energyOptions: async () => [{ meterId: ++owners === 1 ? 'A' : 'B' }],
    energyDefinitions: () => ++reads === 1 ? older.promise : newer.promise,
    energyLatestTarget: async () => { selections++; return { meterId: 'B', groupKey: 'electricity' } }
  })
  const state = permissionRace.state
  try {
    const previous = permissionRace.mount()
    const replacement = state.refreshAfterPermissionChange(new Set(['A']))
    assert.deepEqual([reads, owners], [2, 2])
    older.resolve([metric('A')])
    await previous
    assert.deepEqual(state.meters.value, [])
    assert.equal(state.optionsLoading.value, true)
    assert.equal(selections, 0)
    const shared = state.retryCatalog()
    assert.deepEqual([reads, owners], [2, 2])
    newer.resolve([metric('B')])
    await Promise.all([replacement, shared])
    assert.deepEqual(state.meters.value.map(item => item.meterId), ['B'])
    assert.deepEqual(state.definitions.value.map(item => item.meterId), ['B'])
    assert.equal(state.manualResult.value.primary.meterId, 'B')
    assert.equal(selections, 1)
    assert.equal(state.optionsLoading.value, false)
  } finally {
    older.resolve([])
    newer.resolve([])
    permissionRace.close()
  }
})

test('manual statistics can retry while the curve catalog is unresolved', async () => {
  for (const configurationFails of [false, true]) {
    const config = deferred()
    let definitions = 0, options = 0
    const latest = []
    const c = await energyPageFixture({
      energyOptions: async () => { options++; return [{ meterId: 'A' }] },
      energyConsumptionCurveGroups: () => config.promise,
      energyDefinitions: async () => { if (++definitions === 1) throw new Error('temporary failure'); return [metric('A')] },
      energyLatestTarget: async params => { latest.push(params); return { meterId: 'A', groupKey: 'electricity' } },
      energySamples: async () => response([sample(0)]),
      energySummary: async () => ({ latest: 0, amount: null })
    })
    const { state: s } = c
    try {
      const initial = c.mount()
      await until(() => s.catalogFailed.value, 'initial directory failure missing')
      s.range.value = [start, end]
      const retry = s.retryCatalog()
      await until(() => s.manualResult.value?.summary.latest === 0, 'retry incorrectly waited on configuration')
      assert.deepEqual([definitions, options], [2, 2])
      assert.equal(s.curvesLoading.value, true)
      assert.equal(s.selection.value, s.MANUAL)
      assert.equal(s.queryUnavailable.value, false)
      assert.equal(s.manualCharts.value[0].series[0].points[0].value, 0)
      assert.equal(latest.length, 1)
      assert.equal(latest[0].to, '2026-11-24T01:00:00+08:00')
      if (configurationFails) config.reject(new Error('fixture curve list error'))
      else config.resolve([savedCurve('available-after-retry', 'A')])
      await Promise.all([initial, retry])
      assert.equal(s.curvesFailed.value, configurationFails)
      assert.deepEqual(s.curveGroups.value.map(curve => curve.curveGroupKey), configurationFails ? [] : ['available-after-retry'])
      assert.equal(s.manualResult.value.summary.latest, 0)
      assert.equal(s.selection.value, s.MANUAL)
      assert.equal(s.manualCharts.value[0].series[0].points[0].value, 0)
    } finally { config.resolve([]); c.close() }
  }
})

test('energy chart summaries follow enabled legend order and keep each meter independent', async () => {
  const series = ['B', 'A', 'C', 'D'].map(meterId => ({
    meterId, metricKey: 'reading', enabled: meterId !== 'D', lineStyle: 'solid'
  }))
  const requests = []
  const fixture = await energyPageFixture({
    energyOptions: async () => series.map(({ meterId }) => ({ meterId })),
    energyDefinitions: async () => series.map(({ meterId }) => metric(meterId)),
    energyConsumptionCurveGroups: async () => [{ ...savedCurve('Electricity', 'B'), series }],
    energySamples: async ({ meterId }) => response({
      A: [sample(200, 20), sample(170, 0)],
      B: [sample(150, 50), sample(110, 10)],
      C: []
    }[meterId]),
    energySummary: async params => {
      requests.push(params)
      return params.meterId === 'B'
        ? { latest: 150, amount: 40, state: 'complete' }
        : { latest: 200, amount: null, state: 'incomplete', reason: 'sample_gap' }
    }
  })
  try {
    await fixture.mount()
    const [chart] = fixture.state.chartGroups.value
    assert.equal(chart.meterCount, 3)
    assert.deepEqual(chart.series.map(item => [item.meterId, item.label, item.summary]), [
      ['B', 'B', { latest: 150, amount: 40, state: 'complete' }],
      ['A', 'A', { latest: 200, amount: null, state: 'incomplete', reason: 'sample_gap' }],
      ['C', 'C', null]
    ])
    assert.deepEqual(requests.sort((a, b) => a.meterId.localeCompare(b.meterId)), [
      { meterId: 'A', groupKey: 'electricity', metricKey: 'reading', from: time(0), to: time(20) },
      { meterId: 'B', groupKey: 'electricity', metricKey: 'reading', from: time(10), to: time(50) }
    ])
  } finally { fixture.close() }
})

test('energy statistics hide empty charts while retaining a successful summary and drawable zero', async () => {
  const options = deferred()
  let curves = [], items = []
  const c = await energyPageFixture({
    energyOptions: () => options.promise,
    energyConsumptionCurveGroups: async () => curves,
    energyDefinitions: async () => [metric('A'), {
      ...metric('A'), metricKey: 'load', quantityKey: 'power', unit: 'kW'
    }],
    energySamples: async () => response(items),
    energySummary: async () => ({ latest: null, amount: null, state: 'incomplete', reason: 'boundary_missing' })
  })
  const { state: s } = c
  try {
    const mounting = c.mount()
    assert.equal(s.emptyMessage.value, 'common.loading')
    options.resolve([{ meterId: 'A' }])
    await mounting
    assert.equal(s.emptyMessage.value, 'energy.curves.noSamples')
    assert.equal(s.manualResult.value.summary, null)
    s.range.value = [start, end]
    assert.equal(s.emptyMessage.value, 'energy.observation.queryCurves')
    await s.submitQuery()
    assert.equal(s.emptyMessage.value, 'energy.curves.noSamples')
    assert.equal(s.manualResult.value.summary.reason, 'boundary_missing')
    assert.deepEqual(s.manualCharts.value, [])
    items = [sample(0, 26), sample(null, 25)]
    await s.submitQuery()
    assert.equal(s.emptyMessage.value, '')
    assert.equal(s.manualCharts.value.length, 1)
    assert.deepEqual(s.manualCharts.value[0].series[0].points.map(p => [p.present, p.value]), [[false, null], [true, 0]])

    items = []
    curves = [savedCurve('No samples', 'A')]
    await s.refreshCatalog()
    await s.restore()
    assert.equal(s.selection.value, s.OVERVIEW)
    assert.equal(s.chartGroups.value.length, 1)
    const [chart] = s.chartGroups.value
    assert.equal(chart.title, 'No samples')
    assert.deepEqual(chart.series[0].points, [])
    await assertEmptySavedCurve(chart)
  } finally { options.resolve([]); c.close() }
})

test('leaving energy statistics prevents a delayed query from restoring the summary', async () => {
  for (const delayedKind of ['samples', 'summary']) {
    const pending = deferred(), requested = deferred()
    let summaries = 0
    const c = await energyPageFixture({
      energySamples: async params => {
        if (delayedKind === 'samples' && params.from) {
          requested.resolve()
          return pending.promise
        }
        return response([sample(8)])
      },
      energySummary: () => {
        summaries++
        requested.resolve()
        return pending.promise
      }
    })
    const { state: s } = c
    let closed = false
    try {
      await c.mount()
      s.range.value = [start, end]
      const loading = s.submitQuery()
      await requested.promise
      c.close()
      closed = true
      pending.resolve(delayedKind === 'samples' ? response([sample(42)]) : { latest: 42, amount: 42 })
      await loading
      assert.equal(s.manualResult.value, null)
      assert.deepEqual(s.manualCharts.value, [])
      assert.equal(summaries, delayedKind === 'summary' ? 1 : 0)
    } finally {
      pending.resolve(delayedKind === 'samples' ? response([]) : null)
      if (!closed) c.close()
    }
  }
})

test('changing between groups with the same metric invalidates in-flight values and summaries', async () => {
  const delayed = deferred(), requested = deferred()
  const summaries = [], requestedTargets = []
  const c = await energyPageFixture({
    energyDefinitions: async () => [metric('A', 'g1'), metric('B', 'g2'), metric('A', 'g2')],
    energyLatestTarget: async () => null,
    energySamples: async ({ meterId, groupKey }) => {
      requestedTargets.push([meterId, groupKey])
      if (groupKey === 'g1') { requested.resolve(); return delayed.promise }
      return response([sample(meterId === 'B' ? 0 : 12)])
    },
    energySummary: async ({ meterId, groupKey }) => {
      summaries.push([meterId, groupKey, 'reading'])
      return { source: groupKey, amount: 0 }
    }
  })
  const { state: s } = c
  try {
    await c.mount()
    s.meter.value = 'A'
    s.group.value = 'g1'
    s.range.value = [start, end]
    const old = s.submitQuery()
    await requested.promise
    s.meter.value = 'B'
    s.group.value = 'g2'
    await s.submitQuery()
    delayed.resolve(response([sample(111)]))
    await old
    assert.deepEqual(requestedTargets, [['A', 'g1'], ['B', 'g2']])
    assert.deepEqual(summaries, [['B', 'g2', 'reading']])
    assert.equal(s.group.value, 'g2')
    assert.equal(s.manualResult.value.summary.source, 'g2')
    assert.equal(s.manualCharts.value[0].title, '指标-g2')
    const [line] = s.manualCharts.value[0].series
    assert.deepEqual([line.meterId, line.groupKey, line.metricKey, line.points[0].value], ['B', 'g2', 'reading', 0])

    s.meter.value = 'A'
    await s.submitQuery()
    assert.equal(s.manualCharts.value[0].series[0].meterId, 'A')
    assert.equal(s.manualCharts.value[0].series[0].points[0].value, 12)
  } finally { delayed.resolve(response([])); c.close() }
})

test('late summaries, page results and errors cannot replace the current group and locale', async () => {
  const delayedSummary = deferred(), askedSummary = deferred()
  let delayedPage, askedPage
  let pageMode = false
  const c = await energyPageFixture({
    energyDefinitions: async () => [metric('A', 'g1'), metric('A', 'g2')],
    energyLatestTarget: async () => null,
    energySamples: async ({ groupKey, page }) => {
      if (pageMode && groupKey === 'g1' && page === 2) {
        askedPage.resolve()
        return delayedPage.promise
      }
      return response([sample(groupKey === 'g1' ? 111 : 0)], pageMode && groupKey === 'g1' ? 2 : 1)
    },
    energySummary: async ({ groupKey }) => {
      if (groupKey === 'g1') { askedSummary.resolve(); return delayedSummary.promise }
      return { source: 'g2', amount: 0 }
    }
  })
  const { state: s } = c
  try {
    await c.mount()
    s.meter.value = 'A'
    s.group.value = 'g1'
    s.range.value = [start, end]
    const oldSummary = s.submitQuery()
    await askedSummary.promise
    s.group.value = 'g2'
    await s.submitQuery()
    delayedSummary.resolve({ amount: 111 })
    await oldSummary
    assert.deepEqual(s.manualResult.value.summary, { source: 'g2', amount: 0 })
    assert.equal(s.manualCharts.value[0].series[0].points[0].value, 0)
    c.locale.value = 'en-US'
    assert.equal(s.manualCharts.value[0].title, 'Metric g2')
    pageMode = true
    for (const reject of [false, true]) {
      delayedPage = deferred()
      askedPage = deferred()
      s.group.value = 'g1'
      const oldPage = s.submitQuery()
      await askedPage.promise
      s.group.value = 'g2'
      await s.submitQuery()
      if (reject) delayedPage.reject(new Error('late page'))
      else delayedPage.resolve(response([sample(111)]))
      await oldPage
      assert.equal(s.group.value, 'g2')
      assert.deepEqual(s.manualResult.value.summary, { source: 'g2', amount: 0 })
      assert.equal(s.manualCharts.value[0].title, 'Metric g2')
      assert.equal(s.manualCharts.value[0].series[0].points[0].value, 0)
      assert.equal(s.manualFailed.value, false)
      assert.equal(s.loading.value, false)
    }
  } finally {
    delayedSummary.resolve(null)
    delayedPage?.resolve(response([]))
    c.close()
  }
})

test('stale device cards render their own real observed time in both languages', async () => {
  const source = await readFile(new URL('../../src/app/equipment/views/observations/cards.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const render = vue.compile(descriptor.template.content)
  const labels = { 'zh-CN': { sampledAt:'采集时间', stale:'陈旧' }, 'en-US': { sampledAt:'Sampled at', stale:'Stale' } }
  for (const language of ['zh-CN', 'en-US']) {
    const context = { applied:{ task:'' }, expanded:new Set(['c']), page:'production', initializing:false, loadingTasks:false,
      taskOptionsFailed:false, timeLabel:() => 'Clock', autoRefresh:true, missing:item => item.dataState === 'missing',
      tr:key => labels[language][key] || key, route:{ meta:{ titleKey:'test.title' } }, locale:language, equipment:'line', devices:[], tasks:[], manualTask:'',
      manualUnavailable:false, failed:false, loading:false, apply() {}, restore() {}, toggleTime() {},
      t:key => labels[language][key.split('.').at(-1)] || key,
      formatted:item => item.value === null ? '—' : String(item.value), formatShanghaiDateTime,
      data:{ taskNo:'task', tied:false, cards:[{ cardKey:'c', title:'Card', items:[
        { metricKey:'stale', label:'A', value:0, dataState:'stale', observedAt:'2026-11-17T02:30:45.123456Z' },
        { metricKey:'fresh', label:'B', value:1, dataState:'fresh', observedAt:'2026-11-17T03:00:00Z' },
        { metricKey:'missing', label:'C', value:null, dataState:'missing', observedAt:'2026-11-17T01:00:00Z' },
        { metricKey:'unknown-time', label:'D', value:false, dataState:'stale', observedAt:null }
      ] }] } }
    const app = vue.createSSRApp({ setup:() => context, render })
    app.config.globalProperties.$t = context.t
    const slot = { inheritAttrs:false, render() { return vue.h('div', { class: this.$attrs.class }, this.$slots.default?.()) } }
    for (const name of ['BaseCard','a-select','a-select-option','ActionButton','el-alert','el-empty','el-tag','el-switch','el-form','el-form-item','el-icon','Clock']) app.component(name, slot)
    app.component('el-tooltip', {
      inheritAttrs:false,
      render() { return vue.cloneVNode(this.$slots.default()[0], { 'aria-expanded':undefined }) }
    })
    app.directive('loading', { getSSRProps:() => ({}) })
    const html = await renderToString(app)
    assert.match(html, /<button[^>]*class="clock-action"[^>]*aria-expanded="true"/)
    assert.match(html, /2026-11-17 10:30:45/)
    assert.match(html, new RegExp(labels[language].sampledAt))
    assert.match(html, new RegExp(labels[language].stale))
    assert.match(html, new RegExp(`${labels[language].sampledAt}: —`))
    assert.match(html, /false/)
    assert.match(html, /2026-11-17 11:00:00/)
    assert.doesNotMatch(html, /2026-11-17 09:00:00/)
    assert.match(html, /observation-boolean[^>]*>false/)
    context.expanded.clear()
    const collapsed = await renderToString(app)
    assert.match(collapsed, /<button[^>]*class="clock-action"[^>]*aria-expanded="false"/)
    assert.doesNotMatch(collapsed, /class="observation-time"/)
  }
})

test('same metric labels from different regions remain identifiable and individually selectable', async () => {
  const source = await readFile(new URL('../../src/app/monitor/components/observations/CurveChart.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id:'independent-series' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const time = '2026-11-17T10:00:00.123456+08:00'
  const group = vue.reactive({ title:'Temperature', unit:'°C', series:[
    { groupKey:'zoneA', groupLabel:'Zone A', metricKey:'a', label:'Actual temperature', points:[{ observedAt:time,value:1 },{ observedAt:time,value:2 }] },
    { groupKey:'zoneB', groupLabel:'Zone B', metricKey:'b', label:'Actual temperature', lineStyle:'dashed', points:[{ observedAt:time,value:3 }] }
  ] })
  let chart
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},
 vue:{ ...vue, onMounted:() => {}, onBeforeUnmount:() => {} },
    'vue-i18n':{ useI18n:() => ({ t:key => key }) },
    '@/utils/echarts':{ default:{ init:() => (chart=echarts.init(null,null,{ renderer:'svg', ssr:true, width:1000, height:400 })) }, getEChartsTheme:() => null },
    '@/utils/date':{ formatShanghaiDateTime:value => value }, '@/store/theme':{ useThemeStore:() => ({ theme:'light' }) },
    '@/components/common/ActionButton.vue':{}, './curveSeries':{ splitObservedPoints } }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', 'getComputedStyle', script)(deps, () => ({ getPropertyValue: () => '#555555' }))
    const state = scope.run(() => component.setup({ group, range:['2026-11-17T09:00:00+08:00','2026-11-17T11:00:00+08:00'] }, { expose() {} }))
    state.element.value = {}
    state.render()
    const legend = state.shown.value
    assert.equal(new Set(legend.map(item => item.key)).size, 2)
    assert.match(legend[0].label, /Zone A.*Actual temperature/)
    assert.match(legend[1].label, /Zone B.*Actual temperature/)
    assert.equal(legend[1].type, 'dashed')
    const tooltip = chart.getOption().tooltip[0].formatter(legend.map(({ key }, i) => ({
      axisValue:1, marker:'', seriesName:key, value:[1,i], data:[1,i,time]
    })))
    assert.match(tooltip, /Zone A.*Actual temperature/)
    assert.match(tooltip, /Zone B.*Actual temperature/)
    state.toggleSeries(legend[0].key)
    state.render()
    assert.equal(chart.getOption().series.length, 1)
    assert.equal(chart.getOption().series[0].lineStyle.type, 'dashed')
    group.series[0].groupLabel = '一区'; group.series[1].groupLabel = '二区'
    group.series.forEach(item => { item.label = '实际温度' })
    assert.match(state.shown.value[0].label, /一区.*实际温度/)
    assert.match(state.shown.value[1].label, /二区.*实际温度/)
    assert.equal(state.hidden.value.has(state.shown.value[0].key), true)
    state.toggleSeries(state.shown.value[1].key)
    assert.equal(state.canPlot.value, false)
    assert.equal(state.shown.value.length, 2)
    assert.equal(state.emptyReason.value, 'noVisibleSeries')
    chart.dispose()
    const identical = { ...group, series:group.series.map((item, index) => ({ ...item, groupLabel:'同名区域',
      groupKey:index ? 'zone' : 'zone / part', metricKey:index ? 'part / value' : 'value', label:'实际值' })) }
    const same = scope.run(() => component.setup({ group:identical, range:[] }, { expose() {} }))
    assert.notEqual(same.shown.value[0].label, same.shown.value[1].label)
    const escaped = { ...group, series:[{ ...group.series[0], groupLabel:'<区域&一>', label:'<实际值>' }] }
    const escapedState = scope.run(() => component.setup({ group:escaped, range:[] }, { expose() {} }))
    escapedState.element.value = {}; escapedState.render()
    const formatter = chart.getOption().tooltip[0].formatter
    const key = escapedState.shown.value[0].key
    const html = formatter([{ axisValue:1, marker:'', seriesName:key, value:[1,1], data:[1,1,time] }])
    assert.match(html, /&lt;实际值&gt;/)
    assert.doesNotMatch(html, /<实际值/)
  } finally { chart?.dispose(); scope.stop() }
})

test('slots initially load both targets, preserve submitted filters, and reject stale results', async () => {
  const source = await readFile(new URL('../../src/app/equipment/views/observations/admin.vue', import.meta.url), 'utf8')
  const script = javascript(compileScript(parse(source).descriptor, { id: 'observation-config' }).content)
    .replace(/^import\s+([\s\S]+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const hooks = [], requests = []
  const slot1 = { target: 'latest', groupKey: 'heatZone1', slotNo: 1, metricKey: 'actual', enabled: true }
  const slot2 = { target: 'history', groupKey: 'heatZone2', slotNo: 1, metricKey: 'set', enabled: false }
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue: { ...vue, onMounted: fn => hooks.push(fn), onBeforeUnmount: () => {} },
    '@/components/common/pwFeedback': {},
    'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/utils/date': {}, '@/utils/tableColumnWidths': { useTableColumnWidths },
    '../../api/observations': {
      metricGroups: async () => [{ groupKey: 'heatZone1' }, { groupKey: 'heatZone2' }],
      metrics: async () => [{ metricKey: 'set', nameZh: '设定值', nameEn: 'Set temperature' }],
      cards: async () => [],
      bindings: params => { const wait = deferred(); requests.push({ params, ...wait }); return wait.promise }
    }
  }
  const scope = vue.effectScope()
  const settle = () => new Promise(resolve => setImmediate(resolve))
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({}, { expose() {} }))
    await hooks[0]()
    state.selectTab('slot')
    assert.deepEqual(requests[0].params, { target: undefined, groupKey: undefined })
    requests[0].resolve({ items: [slot1, slot2] })
    await settle()
    assert.deepEqual(state.visibleRows.value, [slot1, slot2])
    state.draft.scope = 'heatZone2'; state.draft.target = 'history'; state.draft.keyword = ' SET TEMPERATURE '
    assert.deepEqual(state.visibleRows.value, [slot1, slot2])
    state.search()
    assert.deepEqual(requests[1].params, { target: 'history', groupKey: 'heatZone2' })
    requests[1].resolve({ items: [slot2] })
    await settle()
    assert.deepEqual(state.visibleRows.value, [slot2])
    state.draft.keyword = 'unsubmitted'
    state.selectTab('group')
    state.selectTab('slot')
    assert.equal(state.draft.keyword, 'SET TEMPERATURE')
    state.resetFilters()
    assert.deepEqual(requests[3].params, { target: undefined, groupKey: undefined })
    requests[3].resolve({ items: [slot1, slot2] })
    await settle()
    requests[2].reject(new Error('old lookup'))
    await settle()
    assert.deepEqual(state.visibleRows.value, [slot1, slot2])
    assert.equal(state.failed.value, false)
  } finally { scope.stop() }
})

test('process page discovers scoped history and applies exact task or manual ranges', async t => {
  const source = await readFile(new URL('../../src/app/monitor/views/observations/curves.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id:'history-default-context' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) =>
      `const ${binding.replace(/\bas\b/g, ":")} = deps[${JSON.stringify(name)}]`).replace('export default', 'return')
  const at = hour => `2026-11-23T${hour}:00:00.123456+08:00`
  const anchor = { equipmentId:'newest', taskNo:'LATEST', observedAt:at('08'), from:at('00'), to:at('08') }
  const result = { groups:[{ curveGroupKey:'curve', series:[{ points:[{ value:0 }] }] }] }
  const empty = { anchor:null, recentTasks:[], hasCurves:true }
  const calls = [], hooks = []
  let nextContext = async params => params.equipmentId === 'empty' ? empty : { anchor, recentTasks:[anchor], hasCurves:true }
  const window = { clearInterval:() => {}, setInterval:() => 1 }
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue:{ ...vue, onMounted:fn => hooks.push(fn), onBeforeUnmount:() => {} },
    'vue-i18n':{ useI18n:() => ({ t:key => key, locale:vue.ref('zh-CN') }) },
    'vue-router':{ useRoute:() => vue.reactive({ meta:{ observationCategory:'temperature' } }) },
    '@/components/common/ActionButton.vue':{}, '@/components/common/BaseCard.vue':{},
    '@/app/equipment/components/observations/columnModel':{ sourceLabel: ({ equipmentId }) => equipmentId },
    '@/utils/date':{ formatShanghaiDateTime, shanghaiInputToRfc3339 },
    '../../components/observations/CurveChart.vue':{},
    '../../api/observations':{
      monitorOptions:async () => [{ equipmentId:'empty' }, { equipmentId:'newest' }, { equipmentId:'later' }],
      historyDefaultContext:async params => { calls.push(['context', params]); return nextContext(params) },
      historyCurves:async params => { calls.push(['curves', params]); return result }
    }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps','window','HTMLInputElement','HTMLElement',script)(deps,window,TestInput,TestElement)
    const state = scope.run(() => component.setup({}, { expose() {} }))
    await hooks[0]()
    assert.deepEqual(calls[0], ['context', { category:'temperature', equipmentId:undefined }])
    assert.equal(state.draft.equipmentId, '')
    assert.equal(state.appliedSource.value, 'newest')
    assert.equal(state.groups.value.length, 1)
    assert.deepEqual(state.draft.range, ['2026-11-23 00:00:00','2026-11-23 08:00:00'])
    assert.equal(calls[1][1].to, at('08'))

    const older = { equipmentId:'later', taskNo:'OLDER-MANUAL', from:'2026-11-21T22:00:00.654321+08:00',
      observedAt:'2026-11-22T06:00:00.654321+08:00', to:'2026-11-22T06:00:00.654321+08:00' }
    nextContext = async params => ({ anchor:params.taskNo ? older : anchor, recentTasks:[older], hasCurves:true })
    state.draft.taskNo = ' \tolder-manual  '
    state.editTask()
    await state.submit()
    assert.deepEqual(calls.at(-2), ['context', { category:'temperature', equipmentId:undefined, taskNo:'OLDER-MANUAL' }])
    assert.equal(calls.at(-1)[1].equipmentId, 'later')
    assert.equal(calls.at(-1)[1].from, older.from)
    assert.equal(calls.at(-1)[1].to, older.to)
    assert.equal(state.displayedMode.value, 'fixed')
    assert.equal(state.draft.equipmentId, '')
    assert.deepEqual(state.draft.range, ['2026-11-21 22:00:00','2026-11-22 06:00:00'])
    state.draft.taskNo = 'not-submitted'
    state.editTask()
    const callsBeforeRefresh = calls.length
    await state.refresh()
    assert.equal(calls.length, callsBeforeRefresh + 1)
    assert.equal(calls.at(-1)[1].taskNo, 'OLDER-MANUAL')
    assert.equal(calls.at(-1)[1].from, older.from)
    assert.equal(state.draft.taskNo, 'not-submitted')

    state.draft.taskNo = 'older-manual'
    const inputs = ['', '2026-11-22 06:00:00'].map(value => Object.assign(new TestInput(), {value}))
    state.typeRange({ target:inputs[0], currentTarget:Object.assign(new TestElement(), { querySelectorAll:() => inputs }) })
    const callsBeforeIncomplete = calls.length
    await state.submit()
    assert.equal(calls.length, callsBeforeIncomplete)
    assert.equal(state.formError.value, 'monitor.observation.invalidHistoryRange')
    assert.equal(state.applied.value.from, older.from)
    // Restore the untouched range before simulating an accepted calendar selection below.
    nextContext = async () => ({ anchor:older, recentTasks:[older], hasCurves:true })
    await state.restore()
    state.draft.range = ['2026-11-21 23:00:00','2026-11-22 02:00:00']
    state.editRange()
    const callsBeforeManual = calls.length
    await state.submit()
    assert.equal(calls.length, callsBeforeManual + 1)
    assert.equal(calls.at(-1)[1].taskNo, 'OLDER-MANUAL')
    assert.equal(calls.at(-1)[1].from, '2026-11-21T23:00:00+08:00')
    state.draft.taskNo = 'not-submitted'
    await state.refresh()
    assert.equal(calls.at(-1)[1].taskNo, 'OLDER-MANUAL')
    state.draft.range = ['2026-11-23 09:00:00','2026-11-23 00:00:00']
    state.editRange()
    await state.submit()
    assert.equal(state.formError.value, 'monitor.observation.invalidHistoryRange')
    assert.equal(state.applied.value.taskNo, 'OLDER-MANUAL')
    let release
    nextContext = () => new Promise(resolve => { release = resolve })
    const lateDefault = state.restore()
    state.draft.range = ['2026-11-23 00:00:00','2026-11-23 08:00:00']
    state.draft.taskNo = 'manual2'
    state.editRange()
    await state.submit()
    release({ anchor, recentTasks:[], hasCurves:true })
    await lateDefault
    assert.equal(state.applied.value.taskNo, 'MANUAL2')
    assert.equal(state.applied.value.to, '2026-11-23T08:00:00+08:00')
    assert.equal(state.displayedMode.value, 'fixed')
    nextContext = async () => empty
    state.draft.equipmentId = 'empty'
    await state.selectSource()
    await state.restore()
    assert.deepEqual(calls.at(-1), ['context', { category:'temperature', equipmentId:'empty' }])
    assert.equal(state.groups.value.length, 0)
    assert.equal(state.emptyMessage.value, 'monitor.observation.noHistorySamples')
    assert.equal(!!descriptor.template.content.match(/<EmptyAxes/), false)

    await t.test('repeated pending restores share a request, a changed source supersedes it', async () => {
      const pending = []
      nextContext = params => new Promise(resolve => pending.push({ params, resolve }))
      const restores = Array.from({ length: 12 }, () => state.restore())
      const oldRequests = [...pending]
      state.draft.equipmentId = 'newest'
      const suggestions = state.selectSource()
      const changed = state.restore()
      const changedRequest = pending.at(-1)
      for (const request of pending.slice(oldRequests.length)) request.resolve({ anchor, recentTasks:[anchor], hasCurves:true })
      await Promise.all([suggestions, changed])
      for (const request of oldRequests) request.resolve(empty)
      await Promise.all(restores)
      assert.deepEqual(oldRequests.map(({ params }) => params.equipmentId), ['empty'])
      assert.equal(changedRequest.params.equipmentId, 'newest')
      assert.equal(state.applied.value.equipmentId, 'newest')
    })

    await t.test('clearing an explicit source keeps later restores global', async () => {
      const later = { ...anchor, equipmentId:'later', taskNo:'LATER' }
      nextContext = async () => ({ anchor, recentTasks:[anchor], hasCurves:true })
      state.draft.equipmentId = ''
      await state.selectSource()
      await state.restore()
      assert.equal(state.draft.equipmentId, '')
      assert.equal(state.appliedSource.value, 'newest')
      assert.equal(calls.at(-2)[1].equipmentId, undefined)
      nextContext = async params => ({ anchor:params.equipmentId ? anchor : later, recentTasks:[], hasCurves:true })
      await state.restore()
      assert.equal(calls.at(-2)[1].equipmentId, undefined)
      assert.equal(state.draft.equipmentId, '')
      assert.equal(state.appliedSource.value, 'later')
      assert.equal(state.applied.value.taskNo, 'LATER')
    })

    await t.test('task discovery deduplicates, isolates late responses and retries errors by task', async () => {
      const pending = []
      nextContext = params => new Promise((resolve, reject) => pending.push({ params, resolve, reject }))
      state.draft.taskNo = 'slow'
      state.editTask()
      const repeated = Array.from({ length: 12 }, () => state.submit())
      assert.equal(pending.length, 1)
      assert.equal(state.emptyMessage.value, '')
      assert.equal(state.groups.value.length, 0)
      state.draft.taskNo = 'newer'
      state.editTask()
      const next = state.submit()
      assert.equal(pending.length, 2)
      state.draft.taskNo = 'still editing'
      state.editTask()
      pending[1].resolve({ anchor: { ...older, taskNo:'NEWER' }, recentTasks:[], hasCurves:true })
      await next
      pending[0].resolve({ anchor: { ...older, taskNo:'SLOW' }, recentTasks:[], hasCurves:true })
      await Promise.all(repeated)
      assert.equal(state.applied.value.taskNo, 'NEWER')
      assert.equal(state.draft.taskNo, 'still editing')

      state.draft.equipmentId = 'later'
      nextContext = async () => empty
      await state.selectSource()
      state.draft.taskNo = 'missing'
      state.editTask()
      await state.submit()
      assert.equal(calls.at(-1)[1].equipmentId, 'later')
      assert.equal(state.emptyMessage.value, 'monitor.observation.noHistoryTaskSamples')
      assert.equal(state.draft.taskNo, 'MISSING')
      assert.equal(state.applied.value, null)
      nextContext = async () => { throw { response:{ status:403 } } }
      await state.retry()
      assert.equal(calls.at(-1)[1].taskNo, 'MISSING')
      assert.equal(state.requestError.value, 'historySourceForbidden')
      assert.equal(state.emptyMessage.value, '')
    })
  } finally { scope.stop() }
})
