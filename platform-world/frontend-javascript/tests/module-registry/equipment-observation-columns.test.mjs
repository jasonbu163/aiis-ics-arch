/** 设备与过程列表指标标题和假值展示的回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parse, compileScript } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import * as vue from 'vue'
import * as echarts from 'echarts'
import { curveIssue, curveTitle } from '../../src/app/energy/components/energyCurveGroups.js'
import { useFittedTableColumns } from '../../src/utils/useFittedTableColumns.js'
import { splitObservedPoints } from '../../src/app/monitor/components/observations/curveSeries.js'
import { metricField, metricTitle, metricValue } from '../../src/app/equipment/components/observations/columnModel.js'
import { useTableColumnWidths } from '../../src/utils/tableColumnWidths.js'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '../../src/utils/date.js'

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
  const script = compileScript(descriptor, { id: 'observation-records' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding} = deps[${JSON.stringify(name)}]`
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
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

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
    assert.deepEqual(state.columnSaveFailures.value, ['other7'])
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
  const script = compileScript(descriptor, { id: 'energy-admin' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding} = deps[${JSON.stringify(name)}]`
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
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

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
  const script = compileScript(parse(source).descriptor, { id: 'energy-admin-race' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  let mount
  const deps = {
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},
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
  const script = compileScript(descriptor, { id: 'curve-area-picker' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const group = vue.reactive({ title: '温度', series: [{ groupKey: 'heatZone1', groupLabel: '一号加热区', points: [] }] })
  const deps = {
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
  const script = compileScript(descriptor, { id: 'curve-axis' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const time = suffix => `2500-01-01T10:00:${suffix}+08:00`
  const group = { title: 'Temperature', unit: '°C', series: [{ groupKey: 'zone', groupLabel: 'Zone', label: 'Actual', points: [
    { observedAt: time('00.123001'), value: 10 }, { observedAt: time('00.123002'), value: 20 },
    { observedAt: time('01.000000'), present: false, value: null }, { observedAt: time('02.000000'), value: 30 },
    { observedAt: time('03.000000'), value: 40 }, { observedAt: time('03.000000'), value: 50 }
  ] }] }
  let chart
  const deps = {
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

async function energyPageFixture(api, { translate = key => key, parseDate = value => value,
  schedule = setInterval, unschedule = clearInterval } = {}) {
  const source = await readFile(new URL('../../src/app/energy/views/consumption.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = compileScript(descriptor, { id: 'energy-races' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  let mount, unmount
  const deps = {
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/pwFeedback': { useDialogReturnFocus: () => ({ capture() {}, restore() {} }) },
    '@/components/common/PwPagination.vue': {},

    vue: { ...vue, onMounted: fn => { mount = fn }, onBeforeUnmount: fn => { unmount = fn } },
    'vue-i18n': { useI18n: () => ({ t: translate, locale: vue.ref('zh-CN') }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/utils/date': { shanghaiInputToRfc3339: parseDate },
    '@/app/monitor/components/observations/CurveChart.vue': {},
    '../components/EnergyCurveStatus.vue': {},
    '../api/observations': { energyOptions: async () => [{ meterId: 'meter' }],
      energyConsumptionCurveGroups: async () => [], energyLatestTarget: async () => null, ...api },
    '../components/energyCurveGroups': { curveIssue, curveTitle }
  }
  const scope = vue.effectScope()
  const component = new Function('deps', 'setInterval', 'clearInterval', script)(deps, schedule, unschedule)
  const state = scope.run(() => component.setup({}, { expose() {} }))
  return { state, scope, mount, unmount }
}

test('energy statistics reject incomplete or non-increasing Shanghai history ranges in both languages', async () => {
  const expected = {
    'zh-CN': '请填写完整有效的起止时间，结束时间必须晚于开始时间',
    'en-US': 'Enter both times. The end time must be later than the start time.'
  }
  const start = '2026-11-23 00:00:00'
  const end = '2026-11-23 00:00:01'
  for (const [locale, message] of Object.entries(expected)) {
    const messages = JSON.parse(await readFile(new URL(`../../src/app/energy/locales/${locale}.json`, import.meta.url), 'utf8'))
    const calls = []
    const api = {
      energyDefinitions: async () => [{ meterId: 'meter', groupKey: 'power', metricKey: 'reading' }],
      energySamples: async params => {
        calls.push(['samples', params.from, params.to])
        return { items: [], totalPages: 0 }
      },
      energySummary: async params => {
        calls.push(['summary', params.from, params.to])
        return { amount: 0 }
      }
    }
    const { state, scope } = await energyPageFixture(api, {
      translate: key => key === 'energy.observation.invalidHistoryRange' ? messages.observation.invalidHistoryRange : key,
      parseDate: shanghaiInputToRfc3339
    })
    try {
      await state.loadCatalog()
      state.meter.value = 'meter'
      state.group.value = 'power'
      for (const invalidRange of [[start], ['', end], [start, start], [end, start]]) {
        state.range.value = invalidRange
        await state.load()
        assert.equal(state.rangeError.value, message, locale)
        assert.deepEqual(calls, [], locale)
      }
      state.range.value = [start, end]
      await state.load()
      assert.equal(state.rangeError.value, '', locale)
      assert.equal(state.summary.value.amount, 0, locale)
      assert.deepEqual(calls, [
        ['samples', '2026-11-23T00:00:00+08:00', '2026-11-23T00:00:01+08:00'],
        ['summary', '2026-11-23T00:00:00+08:00', '2026-11-23T00:00:01+08:00']
      ], locale)
    } finally { scope.stop() }
  }
})

test('energy statistics open on the latest readable meter with all filters blank and restore recent samples', async () => {
  const from = '2026-11-27T11:01:00.123001+08:00'
  const to = '2026-11-27T11:01:00.123002+08:00'
  const calls = []
  let items = [
    { id: '2', observedAt: to, quality: 'good', values: [{ metricKey: 'totalEnergy', value: 1010 }] },
    { id: '1', observedAt: from, quality: 'good', values: [{ metricKey: 'totalEnergy', value: 1000 }] }
  ]
  const selection = { meterId: 'meter-02', groupKey: 'electricity' }
  const { state, scope, mount } = await energyPageFixture({
    energyOptions: async () => [{ meterId: 'meter-01' }, { meterId: 'meter-02' }],
    energyDefinitions: async () => [{ ...selection, metricKey: 'totalEnergy', unit: 'kWh' }],
    energyLatestTarget: async params => {
      calls.push(['latest', params])
      return selection
    },
    energySamples: async params => {
      calls.push(['samples', params])
      return { items, totalPages: 3 }
    },
    energySummary: async params => {
      calls.push(['summary', params])
      return { latest: 1010, amount: 10 }
    }
  })
  try {
    await mount()
    const blank = ['latest', { meterId: undefined, groupKey: undefined, metricKey: undefined }]
    const request = ['samples', { ...selection, page: 1, pageSize: 20 }]
    assert.deepEqual(calls, [blank, request, ['summary', { ...selection, metricKey: 'totalEnergy', from, to }]])
    assert.deepEqual([state.curveKey.value, state.meter.value, state.group.value, state.metric.value], ['', '', '', ''])
    assert.equal(state.result.value.target.meterId, 'meter-02')
    assert.equal(state.range.value, null)
    assert.deepEqual(state.chartRange.value, [from, to])
    assert.equal(state.summary.value.latest, 1010)
    assert.deepEqual(state.chartGroups.value[0].series[0].points.map(point => point.value), [1000, 1010])

    state.range.value = ['2026-11-27T00:00:00+08:00', '2026-11-28T00:00:00+08:00']
    items = items.slice(0, 1)
    calls.length = 0
    await state.restore()
    assert.deepEqual(calls, [blank, request])
    assert.equal(state.range.value, null)
    assert.equal(state.summary.value.latest, 1010)
    assert.equal(state.summary.value.amount, null)
    assert.equal(state.summary.value.reason, 'insufficient_samples')
    assert.equal(state.emptyMessage.value, '')
    assert.deepEqual(state.chartGroups.value[0].series[0].points.map(point => point.value), [1010])

    calls.length = 0
    state.meter.value = 'meter-02'
    await vue.nextTick()
    state.meter.value = ''
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(calls, [blank, request])
    assert.equal(state.summary.value.latest, 1010)
  } finally { scope.stop() }
})

function deferred() {
  let resolve, reject
  const promise = new Promise((done, fail) => { resolve = done; reject = fail })
  return { promise, resolve, reject }
}

test('energy auto refresh follows recent captures, skips overlap, and pauses for fixed history', async () => {
  const reading = { groupKey: 'power', metricKey: 'reading' }
  const observedAt = '2026-11-27T11:03:00+08:00'
  const requests = [], timers = new Map()
  const pendingSample = deferred(), sampleRequested = deferred()
  let newest = 'A', nextTimer = 0
  const { state, scope, mount, unmount } = await energyPageFixture({
    energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }],
    energyDefinitions: async () => ['A', 'B'].map(meterId => ({ meterId, ...reading })),
    energyLatestTarget: async params => {
      requests.push(params)
      return { meterId: newest, groupKey: reading.groupKey }
    },
    energySamples: async ({ meterId, from }) => {
      if (meterId === 'B' && !from) {
        sampleRequested.resolve()
        await pendingSample.promise
      }
      const value = meterId === 'A' ? 1000 : 1010
      const items = [{ id: '1', observedAt, quality: 'good', values: [{ metricKey: reading.metricKey, value }] }]
      return { items, totalPages: 1 }
    },
    energySummary: async () => ({ latest: 1010 })
  }, {
    schedule: (tick, interval) => {
      assert.equal(interval, 5000)
      timers.set(++nextTimer, tick)
      return nextTimer
    },
    unschedule: timer => timers.delete(timer)
  })
  try {
    await mount()
    assert.equal(timers.size, 0)
    assert.equal(state.summary.value.latest, 1000)
    state.autoRefresh.value = true
    await vue.nextTick()
    assert.equal(timers.size, 1)
    const [tick] = timers.values()
    newest = 'B'
    const refresh = tick()
    await sampleRequested.promise
    assert.equal(state.summary.value.latest, 1000)
    await tick()
    assert.equal(requests.length, 2)
    pendingSample.resolve()
    await refresh
    assert.equal(state.result.value.target.meterId, 'B')
    assert.equal(state.summary.value.latest, 1010)

    const from = '2026-11-27T00:00:00+08:00', to = '2026-11-28T00:00:00+08:00'
    state.range.value = [from, to]
    await vue.nextTick()
    assert.equal(timers.size, 0)
    await tick()
    assert.equal(requests.length, 2)
    await state.load()
    assert.deepEqual({ from: requests.at(-1).from, to: requests.at(-1).to }, { from, to })
    state.range.value = null
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(timers.size, 1)
    assert.equal(state.summary.value.latest, 1010)
    assert.equal(requests.at(-1).from, undefined)
    unmount()
    assert.equal(timers.size, 0)
    await tick()
    assert.equal(requests.length, 4)
  } finally { scope.stop() }
})

test('a delayed automatic target cannot replace a manually selected energy meter', async () => {
  const latest = deferred(), requests = []
  const { state, scope } = await energyPageFixture({
    energyOptions: async () => [{ meterId: 'A' }, { meterId: 'B' }],
    energyDefinitions: async () => ['A', 'B'].map(meterId => ({ meterId, groupKey: 'power', metricKey: 'reading' })),
    energyLatestTarget: () => latest.promise,
    energySamples: async params => {
      requests.push(params.meterId)
      return { items: [], totalPages: 0 }
    }
  })
  try {
    await state.loadCatalog()
    const stale = state.load()
    state.meter.value = 'B'
    state.group.value = 'power'
    await state.load()
    latest.resolve({ meterId: 'A', groupKey: 'power' })
    await stale
    assert.deepEqual(requests, ['B'])
    assert.equal(state.result.value.target.meterId, 'B')
    assert.equal(state.failureStage.value, '')
  } finally { scope.stop() }
})

test('initialization and retry share the readable catalog request and recover from failure', async () => {
  const requests=[]
  const api={ energyOptions:async () => [{ meterId:'A' }], energyDefinitions:meter => {
    const wait=deferred(); requests.push({ meter, ...wait }); return wait.promise
  }, energySamples:async () => ({ items:[], totalPages:0 }), energySummary:async () => ({}) }
  const { state, scope } = await energyPageFixture(api)
  try {
    const first=state.retry(), shared=state.retry()
    assert.equal(requests.length,1)
    requests[0].reject(new Error('fixture failure')); await Promise.all([first, shared])
    assert.equal(state.failureStage.value,'catalog')
    const second=state.retry()
    assert.equal(requests.length,2)
    requests[1].resolve([{ meterId:'A', groupKey:'power', metricKey:'reading', nameZh:'读数', nameEn:'Reading', quantityKey:'energy', unit:'kWh' }])
    await second
    assert.equal(state.failureStage.value,'')
    assert.deepEqual(state.groups.value, ['power'])
    assert.equal(state.group.value, '')
  } finally { scope.stop() }
})

test('manual statistics can retry while the curve catalog is unresolved', async () => {
  const catalog = deferred()
  const unit = { meterId: 'A', groupKey: 'power', metricKey: 'usage' }
  const { state, scope } = await energyPageFixture({
    energyOptions: async () => [{ meterId: 'A' }],
    energyConsumptionCurveGroups: () => catalog.promise,
    energyDefinitions: async () => [unit],
    energyLatestTarget: async () => ({ meterId: 'A', groupKey: 'power' }),
    energySamples: async () => ({ items: [], totalPages: 0 }),
    energySummary: async () => ({ latest: 0, amount: null })
  })
  try {
    state.range.value = ['2026-11-24T00:00:00+08:00', '2026-11-24T01:00:00+08:00']
    await state.retry()
    assert.equal(state.curvesLoading.value, true)
    assert.equal(state.summary.value.latest, 0)
    catalog.reject(new Error('fixture curve catalog unavailable'))
    await vue.nextTick()
    await vue.nextTick()
    assert.equal(state.curvesFailed.value, true)
    assert.equal(state.summary.value.latest, 0)
  } finally { scope.stop() }
})

test('energy statistics hide empty charts while retaining a successful summary and drawable zero', async () => {
  const options = deferred()
  const metrics = [
    { meterId: 'A', groupKey: 'power', metricKey: 'usage', nameZh: '能耗', quantityKey: 'energy', unit: 'kWh' },
    { meterId: 'A', groupKey: 'power', metricKey: 'load', nameZh: '功率', quantityKey: 'power', unit: 'kW' }
  ]
  let items = []
  const { state, scope } = await energyPageFixture({
    energyOptions: () => options.promise,
    energyDefinitions: async () => metrics,
    energySamples: async () => ({ items, totalPages: 1 }),
    energySummary: async () => ({ latest: null, amount: null, state: 'incomplete', reason: 'boundary_missing' })
  })
  try {
    const first = state.retry()
    assert.equal(state.emptyMessage.value, 'common.loading')
    options.resolve([{ meterId: 'A' }])
    await first
    assert.equal(state.emptyMessage.value, 'energy.curves.noSamples')
    assert.equal(state.summary.value, null)
    state.meter.value = 'A'
    state.group.value = 'power'
    state.range.value = ['2026-11-24T00:00:00+08:00', '2026-11-24T01:00:00+08:00']
    assert.equal(state.emptyMessage.value, 'energy.observation.queryCurves')
    await state.load()
    assert.equal(state.emptyMessage.value, 'energy.curves.noSamples')
    assert.equal(state.summary.value.reason, 'boundary_missing')
    assert.deepEqual(state.chartGroups.value, [])
    items = [
      { id: '1', observedAt: '2026-11-24T00:01:00+08:00', values: [] },
      { id: '2', observedAt: '2026-11-24T00:02:00+08:00', values: [{ metricKey: 'usage', value: 0 }] }
    ]
    await state.load()
    assert.equal(state.emptyMessage.value, '')
    assert.equal(state.chartGroups.value.length, 1)
    const points = state.chartGroups.value[0].series[0].points
    assert.ok(points.some(point => point.present && point.value === 0))
    assert.ok(points.some(point => !point.present && point.value === null))
  } finally { scope.stop() }
})

test('leaving energy statistics prevents a delayed query from restoring the summary', async () => {
  const summary = deferred()
  const summaryRequested = deferred()
  const { state, scope, unmount } = await energyPageFixture({
    energyOptions: async () => [{ meterId: 'A' }],
    energyDefinitions: async () => [{ meterId: 'A', groupKey: 'power', metricKey: 'usage' }],
    energySamples: async () => ({ items: [], totalPages: 0 }),
    energySummary: () => { summaryRequested.resolve(); return summary.promise }
  })
  try {
    await state.retry()
    state.meter.value = 'A'
    state.group.value = 'power'
    state.range.value = ['2026-11-24T00:00:00+08:00', '2026-11-24T01:00:00+08:00']
    const query = state.load()
    await summaryRequested.promise
    unmount()
    summary.resolve({ latest: 0, amount: 0 })
    await query
    assert.equal(state.summary.value, null)
    assert.deepEqual(state.chartGroups.value, [])
  } finally { scope.stop() }
})

test('changing between groups with the same metric invalidates in-flight values and summaries', async () => {
  const calls = [], first = deferred(), secondSummary = deferred()
  const metrics = ['A', 'B'].map(groupKey => ({ meterId: 'meter', groupKey, metricKey: 'reading', nameZh: `Group ${groupKey}`,
    nameEn: `Group ${groupKey}`, quantityKey: 'energy', unit: 'kWh' }))
  const api = { energyDefinitions: async () => metrics,
    energySamples: async params => {
      calls.push(['samples', params.groupKey])
      if (params.groupKey === 'A') return first.promise
      return { items: [{ observedAt:'2026-11-17T10:00:00+08:00', values:[{ metricKey:'reading', value:0 }] }], totalPages:1 }
    },
    energySummary: async params => {
      calls.push(['summary', params.groupKey])
      return params.groupKey === 'B' ? secondSummary.promise : { source:'A', amount:111 }
    } }
  const { state, scope } = await energyPageFixture(api)
  try {
    await state.loadCatalog()
    state.meter.value = 'meter'; state.group.value = 'A'
    state.range.value = ['2026-11-17T00:00:00+08:00','2026-11-18T00:00:00+08:00']
    await vue.nextTick()
    const oldRequest = state.load()
    state.group.value = 'B'; await vue.nextTick()
    const currentRequest = state.load()
    first.resolve({ items:[{ observedAt:'2026-11-17T10:00:00+08:00', values:[{ metricKey:'reading', value:111 }] }], totalPages:1 })
    await oldRequest
    secondSummary.resolve({ source:'B', amount:0 })
    await currentRequest
    assert.equal(state.group.value, 'B')
    assert.equal(state.summary.value.source, 'B')
    assert.equal(state.chartGroups.value[0].title, 'Group B')
    assert.equal(state.chartGroups.value[0].series[0].points[0].value, 0)
    assert.equal(calls.some(([type, group]) => type === 'summary' && group === 'A'), false)
  } finally { scope.stop() }
})

test('late summaries, page results and errors cannot replace the current group and locale', async () => {
  const staleSummary = deferred(), stalePage = deferred(), calls = []
  const metrics = ['A', 'B'].map(groupKey => ({ meterId:'meter', groupKey, metricKey:'reading', nameZh:`区域${groupKey}`,
    nameEn:`Area ${groupKey}`, quantityKey:'energy', unit:'kWh' }))
  let mode = 'summary'
  const api = { energyDefinitions: async () => metrics,
    energySamples: async params => {
      calls.push(['samples', params.groupKey, params.page])
      if (mode === 'page' && params.groupKey === 'A' && params.page === 2) return stalePage.promise
      return { items:[{ observedAt:'2026-11-17T10:00:00+08:00',
        values:[{ metricKey:'reading', value:params.groupKey === 'A' ? 111 : 0 }] }],
      totalPages:mode === 'page' && params.groupKey === 'A' ? 2 : 1 }
    },
    energySummary: async params => {
      calls.push(['summary', params.groupKey])
      return params.groupKey === 'A' ? staleSummary.promise : { source:'B', amount:0 }
    } }
  const { state, scope } = await energyPageFixture(api)
  try {
    await state.loadCatalog()
    state.meter.value='meter'; state.group.value='A'
    state.range.value=['2026-11-17T00:00:00+08:00','2026-11-18T00:00:00+08:00']
    const old = state.load(); await vue.nextTick(); await vue.nextTick()
    assert.ok(calls.some(([kind, group]) => kind === 'summary' && group === 'A'))
    state.group.value='B'
    await state.load()
    staleSummary.resolve({ source:'A', amount:111 }); await old
    assert.equal(state.summary.value.source, 'B')
    assert.equal(state.chartGroups.value[0].series[0].points[0].value, 0)
    state.locale.value='en-US'
    assert.equal(state.chartGroups.value[0].title, 'Area B')
    mode='page'; state.group.value='A'
    const oldPage = state.load(); await vue.nextTick(); await vue.nextTick()
    state.group.value='B'; await state.load()
    stalePage.reject(new Error('late page failure')); await oldPage
    assert.equal(state.group.value, 'B')
    assert.equal(state.summary.value.source, 'B')
    assert.equal(state.failureStage.value, '')
    assert.equal(state.loading.value, false)
  } finally { scope.stop() }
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
  const script = compileScript(descriptor, { id:'independent-series' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      else if (binding.includes(',')) {
        const [def, named] = binding.split(/,(.+)/)
        return `const ${def} = deps[${JSON.stringify(name)}].default; const ${named.replace(/\bas\b/g, ':')} = deps[${JSON.stringify(name)}]`
      }
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const time = '2026-11-17T10:00:00.123456+08:00'
  const group = vue.reactive({ title:'Temperature', unit:'°C', series:[
    { groupKey:'zoneA', groupLabel:'Zone A', metricKey:'a', label:'Actual temperature', points:[{ observedAt:time,value:1 },{ observedAt:time,value:2 }] },
    { groupKey:'zoneB', groupLabel:'Zone B', metricKey:'b', label:'Actual temperature', lineStyle:'dashed', points:[{ observedAt:time,value:3 }] }
  ] })
  let chart
  const deps = {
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
  const script = compileScript(parse(source).descriptor, { id: 'observation-config' }).content
    .replace(/^import\s+([\s\S]+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
      return `const ${binding} = deps[${JSON.stringify(name)}]`
    }).replace('export default', 'return')
  const hooks = [], requests = []
  const slot1 = { target: 'latest', groupKey: 'heatZone1', slotNo: 1, metricKey: 'actual', enabled: true }
  const slot2 = { target: 'history', groupKey: 'heatZone2', slotNo: 1, metricKey: 'set', enabled: false }
  const deps = {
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
  const script = compileScript(descriptor, { id:'history-default-context' }).content
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) =>
      `const ${binding} = deps[${JSON.stringify(name)}]`).replace('export default', 'return')
  const at = hour => `2026-11-23T${hour}:00:00.123456+08:00`
  const anchor = { equipmentId:'newest', taskNo:'LATEST', observedAt:at('08'), from:at('00'), to:at('08') }
  const result = { groups:[{ curveGroupKey:'curve', series:[{ points:[{ value:0 }] }] }] }
  const empty = { anchor:null, recentTasks:[], hasCurves:true }
  const calls = [], hooks = []
  let nextContext = async params => params.equipmentId === 'empty' ? empty : { anchor, recentTasks:[anchor], hasCurves:true }
  const window = { clearInterval:() => {}, setInterval:() => 1 }
  const deps = {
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
    const component = new Function('deps','window',script)(deps,window)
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
    const inputs = [{ value:'' }, { value:'2026-11-22 06:00:00' }]
    state.typeRange({ target:inputs[0], currentTarget:{ querySelectorAll:() => inputs } })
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
