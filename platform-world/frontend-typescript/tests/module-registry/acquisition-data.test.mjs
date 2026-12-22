class TestElement {}
class TestInput extends TestElement { tagName = 'INPUT' }
import * as apiTypes from '../../src/types/api.ts'
import axios from 'axios'
import { javascript } from '../typescript.mjs'
/** 文件路径: /frontend-typescript/tests/module-registry/acquisition-data.test.mjs
 * 功能描述: 采集模块装配、授权、上海时间与本机列宽偏好的回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parse, compileScript } from 'vue/compiler-sfc'
import * as vue from 'vue'
import { useFittedTableColumns } from '../../src/utils/useFittedTableColumns.ts'
import { loadRegistry } from '../../scripts/check-module-manifests.mjs'
import { acquisitionDataModule } from '../../src/app/acquisition-data/manifest.ts'
import { createModuleRegistry, accessibleNavigation, canAccessRoute, defaultAuthenticatedPath, resolveMessage } from '../../src/app/moduleManifest.ts'
import { parseRolePageAccess } from '../../src/config/pageAccess.ts'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '../../src/utils/date.ts'
import { useTableColumnWidths } from '../../src/utils/tableColumnWidths.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
const registry = await loadRegistry(root)
const pageIds = ['acquisition-data.realtime', 'acquisition-data.history']
const env = (supervisor = [], operator = []) => ({
  VITE_SUPERVISOR_PAGE_ACCESS_JSON: JSON.stringify(supervisor),
  VITE_OPERATOR_PAGE_ACCESS_JSON: JSON.stringify(operator)
})
const access = ids => ({ isAdmin: false, isLoggedIn: true, hasPageAccess: id => ids.includes(id) })

test('assembly, ordering, bilingual titles, single grants and original default', () => {
  const module = registry.activeModules.find(item => item.name === 'acquisition-data')
  assert.equal(module.order, 100)
  assert.deepEqual(module.routeRecords.map(route => [route.name, route.path, route.meta.pageId, route.meta.navigation.order]), [
    ['AcquisitionDataRealtime', '/acquisition-data/realtime', pageIds[0], 10],
    ['AcquisitionDataHistory', '/acquisition-data/history', pageIds[1], 20],
    ['AcquisitionDataSources', '/acquisition-data/sources', 'acquisition-data.sources', 30]
  ])
  const admin = { isAdmin: true, isLoggedIn: true }
  const sources = module.routeRecords.find(route => route.meta.pageId === 'acquisition-data.sources')
  assert.equal(canAccessRoute(sources, admin), true)
  assert.equal(canAccessRoute(sources, access(['acquisition-data.sources'])), false)
  assert.equal(defaultAuthenticatedPath(registry, admin), '/plan/list')
  assert.equal(defaultAuthenticatedPath(registry, access(['plan.list', ...pageIds])), '/plan/list')
  for (const id of pageIds) {
    const grants = parseRolePageAccess(env([id], [id]), registry)
    const provider = access(grants.operator)
    assert.deepEqual(accessibleNavigation(registry, provider).flatMap(group => group.children.map(leaf => leaf.route.meta.pageId)), [id])
    assert.equal(defaultAuthenticatedPath(registry, provider), `/${id.replace('.', '/')}`)
    assert.equal(canAccessRoute(module.routeRecords.find(route => route.meta.pageId === id), provider), true)
  }
  assert.equal(accessibleNavigation(registry, access(['plan.list'])).some(group => group.name === 'acquisition-data'), false)
  assert.equal(canAccessRoute(module.routeRecords[0], { ...admin, isLoggedIn: false }), false)
  for (const locale of ['en-US', 'zh-CN']) {
    for (const key of ['acquisition-data.title', ...pageIds, 'acquisition-data.sources', 'acquisition-data.forbidden', 'acquisition-data.unavailable']) {
      assert.equal(typeof resolveMessage(registry.messages[locale], key), 'string', `${locale}:${key}`)
    }
  }
})

test('disabling removes routes, navigation and locales and rejects residual grants', async () => {
  const languages = Object.fromEntries(await Promise.all(['en-US', 'zh-CN'].map(async locale => [
    `/app/acquisition-data/locales/${locale}.json`, JSON.parse(await readFile(`${root}/src/app/acquisition-data/locales/${locale}.json`, 'utf8'))
  ])))
  const disabled = createModuleRegistry(
    { '/app/acquisition-data/manifest.ts': { acquisitionDataModule: { ...acquisitionDataModule, enabled: false } } },
    languages, { 'en-US': {}, 'zh-CN': {} }, { requiredModules: [] }
  )
  assert.deepEqual(disabled.activeModuleNames, [])
  assert.deepEqual(disabled.routes, [])
  assert.deepEqual(disabled.navigation, [])
  assert.equal(disabled.messages['en-US']['acquisition-data'], undefined)
  assert.equal(defaultAuthenticatedPath(disabled, { isAdmin: true }), '/login')
  assert.throws(() => parseRolePageAccess(env(pageIds), disabled), /disabled pageId/)
})

test('Shanghai timestamps and strict wall-clock validation are independent of machine time zone', () => {
  assert.equal(shanghaiInputToRfc3339('2026-03-08 02:30:00'), '2026-03-08T02:30:00+08:00')
  for (const invalid of ['', '2026-02-30 00:00:00', '2026-01-01 24:00:00', '2026-01-01T00:00:00', null]) assert.equal(shanghaiInputToRfc3339(invalid), '')
  assert.equal(formatShanghaiDateTime('2026-11-10T21:56:44.313915+08:00'), '2026-11-10 21:56:44')
  assert.equal(formatShanghaiDateTime('2026-11-10T13:56:44Z'), '2026-11-10 21:56:44')
  for (const invalid of [null, '', 'not-a-time', '2026-11-10T21:56:44']) assert.equal(formatShanghaiDateTime(invalid), '')
  const code = `import {formatShanghaiDateTime,shanghaiInputToRfc3339} from './src/utils/date.ts'; console.log(JSON.stringify([formatShanghaiDateTime('2026-03-08T02:30:00+08:00'),shanghaiInputToRfc3339('2026-03-08 02:30:00')]))`
  for (const TZ of ['Asia/Shanghai', 'America/Los_Angeles']) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, env: { ...process.env, TZ }, encoding: 'utf8' })
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(JSON.parse(result.stdout), ['2026-03-08 02:30:00', '2026-03-08T02:30:00+08:00'])
  }
})

test('column widths isolate tables, restore valid fields and ignore stale or invalid preferences', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  try {
    const definitions = { pointId: { width: 160, minWidth: 100 }, value: { width: 130, minWidth: 90 } }
    const one = useTableColumnWidths('test.one', definitions)
    one.onHeaderDragEnd(230, 160, { property: 'pointId' })
    const dragged = { property: 'value', width: 50, realWidth: 50 }
    one.onHeaderDragEnd(50, 130, dragged)
    assert.equal(one.widths.value, 90)
    assert.equal(dragged.width, 90)
    assert.equal(dragged.realWidth, 90)
    assert.equal(useTableColumnWidths('test.one', definitions).widths.pointId, 230)
    assert.equal(useTableColumnWidths('test.two', definitions).widths.pointId, 160)
    store.set('aiis-ics-architecture:table-widths:test.one', JSON.stringify({ pointId: -1, value: 'bad', retired: 400 }))
    const invalid = useTableColumnWidths('test.one', definitions)
    assert.deepEqual({ ...invalid.widths }, { pointId: 160, value: 130 })
    one.reset()
    assert.equal(one.widths.pointId, 160)
    assert.equal(store.has('aiis-ics-architecture:table-widths:test.one'), false)
    assert.equal(one.version.value, 1)
  } finally { delete globalThis.localStorage }
})

test('dragging a flexible table column saves only its preferred width and preserves fill', () => {
  const store = new Map()
  globalThis.localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) }
  try {
    const definitions = { name: { width: 180, minWidth: 120, flexible: true } }
    const layout = useTableColumnWidths('test.flexible', definitions)
    const column = { property: 'name', width: 320, realWidth: 320, minWidth: 180 }
    layout.onHeaderDragEnd(320, 290, column)
    assert.equal(layout.widths.name, 210)
    assert.equal(column.width, undefined)
    assert.equal(column.minWidth, 210)
    assert.equal(useTableColumnWidths('test.flexible', definitions).widths.name, 210)
    layout.reset()
    assert.equal(useTableColumnWidths('test.flexible', definitions).widths.name, 180)
  } finally { delete globalThis.localStorage }
})

// 执行实际的 SFC setup 和 scope composable，替换网络与生命周期；不复制页面业务逻辑。
const scopeSource = await readFile(`${root}/src/app/acquisition-data/composables/useAcquisitionScope.ts`, 'utf8')
const sfcSources = Object.fromEntries(await Promise.all(['realtime', 'history', 'sources'].map(async name => [name,
  await readFile(`${root}/src/app/acquisition-data/views/${name}/index.vue`, 'utf8')
])))
const importsToDeps = source => source.replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, module) => {
  if (binding.startsWith('{')) binding = binding.replace(/\bas\b/g, ':')
  return `const ${binding} = deps[${JSON.stringify(module)}]`
})
const makeScope = new Function('deps', `${importsToDeps(javascript(scopeSource)).replace(/^export /gm, '')}\nreturn { useAcquisitionScope, requestStatus, rawValue, qualityKey, sourceKey }`)
const makePage = name => {
  const { descriptor } = parse(sfcSources[name])
  const executable = importsToDeps(javascript(compileScript(descriptor, { id: `acquisition-${name}` }).content)).replace('export default', 'return')
  return { component: new Function('HTMLElement', 'HTMLInputElement', 'deps', executable).bind(null, TestElement, TestInput), template: descriptor.template.content }
}
const deferred = () => {
  let resolve, reject
  const promise = new Promise((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}
const options = [{ plcId: 'PLC-A', dbNumbers: [1, 21] }, { plcId: 'PLC-B', dbNumbers: [2, 21] }]
const tick = async () => { await vue.nextTick(); await Promise.resolve(); await vue.nextTick() }
function acquisitionPage(name, handlers = {}) {
  const hooks = [], unmounts = [], calls = [], optionCalls = []
  const customVue = { ...vue, onMounted: hook => hooks.push(hook), onBeforeUnmount: hook => unmounts.push(hook) }
  const api = {
    getOptions: params => { optionCalls.push(params); return handlers.options ? handlers.options(params) : Promise.resolve({ items: options }) },
    browseLatest: params => { calls.push(params); return handlers.list ? handlers.list(params) : Promise.resolve({ items: [], total: 0 }) },
    getHistory: params => { calls.push(params); return handlers.list ? handlers.list(params) : Promise.resolve({ items: [], total: 0 }) },
    getHistoryDetail: id => handlers.detail ? handlers.detail(id) : Promise.resolve({ id, points: [] })
  }
  const scope = makeScope({ '@/types/api': apiTypes, vue: customVue, '../api/index': api })
  const { component, template } = makePage(name)
  const deps = {
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '@/components/common/PwPagination.vue': {},

    vue: customVue, '@ant-design/icons-vue': { QuestionCircleOutlined: {} },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/utils/date': { formatShanghaiDateTime, shanghaiInputToRfc3339 },
    '@/utils/tableColumnWidths': { useTableColumnWidths }, '../../api/index': api,
    '../../composables/useAcquisitionScope': scope, './HistoryDetailDialog.vue': {}
  }
  const effect = vue.effectScope()
  const state = effect.run(() => component(deps).setup({}, { expose() {} }))
  return { state, calls, optionCalls, template, mount: async () => { hooks.forEach(fn => fn()); await tick() },
    unmount: () => { unmounts.forEach(fn => fn()); effect.stop() } }
}

test('realtime preserves compatible DB and applies selected filters only on search', async () => {
  const p = acquisitionPage('realtime')
  await p.mount()
  assert.deepEqual(p.optionCalls, [undefined])
  assert.deepEqual(p.calls, [{ page: 1, pageSize: 50 }])
  assert.deepEqual(p.state.dbNumbers.value, [1, 2, 21])
  p.state.dbNumber.value = 21; await tick()
  p.state.plcId.value = 'PLC-A'; await tick()
  assert.equal(p.state.dbNumber.value, 21)
  assert.equal(p.calls.length, 1)
  await p.state.queryLatest()
  assert.deepEqual(p.calls.at(-1), { plcId: 'PLC-A', dbNumber: 21, page: 1, pageSize: 50 })
  p.state.dbNumber.value = 1; await tick()
  const before = p.calls.length
  p.state.plcId.value = 'PLC-B'; await tick()
  assert.equal(p.state.dbNumber.value, null)
  assert.equal(p.calls.length, before)
  await p.state.queryLatest()
  assert.equal(p.calls.length, before + 1)
  assert.deepEqual(p.calls.at(-1), { plcId: 'PLC-B', page: 1, pageSize: 50 })
  p.state.dbNumber.value = 21; await tick()
  p.state.plcId.value = ''; await tick()
  assert.equal(p.state.dbNumber.value, 21)
  await p.state.queryLatest()
  assert.deepEqual(p.calls.at(-1), { dbNumber: 21, page: 1, pageSize: 50 })
  p.state.search.value = 'unapplied'
  p.state.changeSize(20); await tick()
  assert.deepEqual(p.calls.at(-1), { dbNumber: 21, page: 1, pageSize: 20 })
  p.state.changePage(2); await tick()
  assert.deepEqual(p.calls.at(-1), { dbNumber: 21, page: 2, pageSize: 20 })
  const beforeReset = p.calls.length
  await p.state.resetFilters()
  assert.equal(p.calls.length, beforeReset + 1)
  assert.deepEqual(p.calls.at(-1), { page: 1, pageSize: 20 })
  assert.equal(p.state.search.value, '')
  assert.equal(p.state.dbNumber.value, null)
  for (const field of ['plcId', 'dbNumber', 'sourceType']) assert.match(p.template, new RegExp(`data-index="${field}"`))
  p.unmount()
})

test('realtime search submits a literal server search and ignores late responses', async () => {
  const old = deferred(), recent = deferred()
  let n = 0
  const p = acquisitionPage('realtime', { list: () => ++n === 1 ? old.promise : recent.promise })
  await p.mount()
  p.state.rows.value = [{ pointId: 'old' }]; p.state.total.value = 4
  p.state.search.value = '  %_\\ X  '
  await tick()
  assert.deepEqual(p.state.rows.value, [{ pointId: 'old' }])
  assert.equal(p.state.total.value, 4)
  assert.equal(p.calls.length, 1)
  const submitted = p.state.queryLatest()
  assert.deepEqual(p.state.rows.value, [])
  assert.equal(p.state.total.value, 0)
  assert.equal(p.calls.length, 2)
  assert.deepEqual(p.calls.at(-1), { pointSearch: '%_\\ X', page: 1, pageSize: 50 })
  recent.resolve({ items: [{ pointId: 'new' }], total: 1 }); await submitted
  old.resolve({ items: [{ pointId: 'late' }], total: 99 }); await tick()
  assert.deepEqual(p.state.rows.value, [{ pointId: 'new' }])
  assert.equal(p.state.total.value, 1)
  p.unmount()
})

test('empty authorized scope still makes the default list request and exposes failures separately', async () => {
  for (const name of ['realtime', 'history']) {
    const p = acquisitionPage(name, { options: async () => ({ items: [] }) })
    await p.mount()
    assert.equal(p.state.optionsState.value, 'ready')
    assert.equal(p.calls.length, 1)
    assert.equal(p.state.state.value, 'ready')
    assert.deepEqual(p.state.options.value, [])
    p.unmount()
    const q = acquisitionPage(name, { options: async () => ({ items: [] }), list: async () => { throw Error('offline') } })
    await q.mount()
    assert.equal(q.calls.length, 1)
    assert.equal(q.state.state.value, 'common.request.unknown')
    q.unmount()
  }
})

test('actual history setup queries recent samples, filters independently and validates explicit times', async () => {
  const p = acquisitionPage('history')
  await p.mount()
  assert.deepEqual(p.optionCalls, [{ view: 'history' }])
  assert.equal(p.calls.length, 1)
  assert.equal(p.calls[0].page, 1)
  assert.equal(p.calls[0].pageSize, 20)
  assert.equal('from' in p.calls[0], false)
  assert.equal('to' in p.calls[0], false)
  assert.equal('plcId' in p.calls[0], false)
  assert.equal('dbNumber' in p.calls[0], false)
  p.state.updateRange(['2026-11-01 10:00:00', null])
  p.state.submit(); await tick()
  assert.equal(p.state.state.value, 'invalid')
  p.state.updateRange(['2026-11-01 10:00:00', '2026-11-08 10:00:00'])
  await tick(); assert.equal(p.calls.length, 1)
  p.state.submit(); await tick()
  assert.equal(p.calls.length, 2)
  assert.equal(p.calls.at(-1).from, '2026-11-01T10:00:00+08:00')
  assert.equal(p.calls.at(-1).pageSize, 50)
  p.state.dbNumber.value = 2; await tick()
  assert.equal(p.calls.length, 2)
  await p.state.submit()
  assert.equal(p.calls.length, 3)
  assert.equal(p.calls.at(-1).dbNumber, 2)
  p.state.plcId.value = 'PLC-A'; await tick()
  assert.equal(p.state.dbNumber.value, null)
  assert.equal(p.calls.length, 3)
  await p.state.submit()
  assert.equal(p.calls.length, 4)
  assert.equal(p.calls.at(-1).plcId, 'PLC-A')
  p.state.updateRange(['2026-11-01 10:00:00', '2026-11-08 10:00:01'])
  p.state.submit(); await tick()
  assert.equal(p.calls.length, 4)
  assert.equal(p.state.state.value, 'invalid')
  p.state.updateRange(null); await tick()
  assert.equal(p.calls.length, 4)
  await p.state.submit()
  assert.equal(p.calls.length, 5)
  assert.deepEqual(p.calls.at(-1), { plcId: 'PLC-A', page: 1, pageSize: 20 })
  p.state.changePage(2); await tick()
  assert.deepEqual(p.calls.at(-1), { plcId: 'PLC-A', page: 2, pageSize: 20 })
  p.state.changeSize(50); await tick()
  assert.deepEqual(p.calls.at(-1), { plcId: 'PLC-A', page: 1, pageSize: 50 })
  const beforeReset = p.calls.length
  await p.state.resetFilters()
  assert.equal(p.calls.length, beforeReset + 1)
  assert.deepEqual(p.calls.at(-1), { page: 1, pageSize: 50 })
  assert.equal(p.state.plcId.value, '')
  assert.match(p.template, /<a-table-column[^>]+columns\.actions/)
  for (const field of ['plcId', 'dbNumber', 'sourceType']) assert.match(p.template, new RegExp(`data-index="${field}"`))
  p.unmount()
})

test('history range selection and typed Enter preserve Shanghai wall time and seconds', async () => {
  const p = acquisitionPage('history')
  await p.mount()
  p.state.updateRange(['2026-03-08 02:30:42', '2026-03-08 03:30:00'])
  await p.state.submit()
  assert.equal(p.calls.at(-1).to, '2026-03-08T03:30:00+08:00')
  assert.equal(p.calls.at(-1).endInclusive, true)
  const start = new TestInput()
  const end = Object.assign(new TestInput(), { value: '2026-03-08 03:35:12' })
  const currentTarget = Object.assign(new TestElement(), { querySelectorAll: () => [start, end] })
  p.state.captureRangeInput({ currentTarget, target: end })
  assert.equal(p.calls.length, 2)
  let prevented = false
  await p.state.submitTypedRange({ target: end, preventDefault() { prevented = true }, stopPropagation() {} })
  assert.equal(prevented, true)
  assert.equal(p.calls.at(-1).from, '2026-03-08T02:30:42+08:00')
  assert.equal(p.calls.at(-1).to, '2026-03-08T03:35:12+08:00')
  assert.deepEqual(p.state.range.value, ['2026-03-08 02:30:42', '2026-03-08 03:35:12'])
  end.value = '2026-02-30 00:00:00'
  p.state.captureRangeInput({ currentTarget, target: end })
  await p.state.submit()
  assert.equal(p.calls.length, 3)
  assert.equal(p.state.state.value, 'invalid')
  p.unmount()
})

test('history submission invalidates in-flight list and detail; missing source has a bilingual label', async () => {
  const oldList = deferred(), oldDetail = deferred()
  let count = 0
  const p = acquisitionPage('history', { list: () => ++count === 1 ? oldList.promise : Promise.resolve({ items: [{ id: '7' }], total: 1 }), detail: () => oldDetail.promise })
  await p.mount()
  p.state.plcId.value = 'PLC-A'; await tick()
  assert.equal(p.calls.length, 1)
  await p.state.submit()
  assert.deepEqual(p.state.rows.value, [{ id: '7' }])
  const pending = p.state.openDetail('7')
  p.state.updateRange(['2026-11-01 10:00:00', null])
  assert.equal(p.state.detailVisible.value, true)
  assert.deepEqual(p.state.rows.value, [{ id: '7' }])
  p.state.submit()
  assert.equal(p.state.detailVisible.value, false)
  assert.deepEqual(p.state.rows.value, [])
  oldDetail.resolve({ id: '7', points: [] }); oldList.resolve({ items: [{ id: '2' }], total: 2 })
  await pending; await tick()
  assert.equal(p.state.detail.value, null)
  assert.deepEqual(p.state.rows.value, [])
  assert.equal(p.state.total.value, 0)
  for (const locale of ['en-US', 'zh-CN']) {
    for (const type of ['daa', 'external', 'unrecorded']) assert.equal(typeof resolveMessage(registry.messages[locale], `acquisition-data.source.${type}`), 'string')
  }
  p.unmount()
})

function sourcesPage(handlers = {}) {
  const calls = [], successes = [], confirms = [], errors = [], loads = []
  const customVue = { ...vue, onMounted: () => {}, onBeforeUnmount: () => {} }
  function save(body) {
    if (handlers.save) return handlers.save(body)
    if (!body.action) return { outcome: 'created', source: { ...body, registrationRevision: 'new' } }
    const prior = body.action === 'delete' ? state.rows.value.find(row => row.plcId === body.plcId) : state.editing.value
    if (body.action === 'delete') return { outcome: 'deleted', source: prior }
    if (body.action === 'edit' && body.sourceType === prior.sourceType) return { outcome: 'unchanged', source: prior }
    return { outcome: body.replacement ? 'replaced' : 'updated',
      source: { ...prior, ...(body.replacement ?? { sourceType: body.sourceType }), registrationRevision: 'new' } }
  }
  const api = {
    getSources: async () => { loads.push(true); return { items: [], total: 0 } },
    createSource: async body => { calls.push(['POST', body]); return save(body) },
    updateSource: async body => { calls.push(['PATCH', body]); return save(body) }
  }
  const deps = {
    '../../composables/useAcquisitionScope': { requestStatus: () => 'common.request.unknown' },
    '@/types/api': apiTypes, axios,
    '@/components/common/useTableActionColumn': { useTableActionColumn: () => ({}) },
    '@/components/common/PwPagination.vue': {},

    vue: customVue,
    '@/components/common/pwFeedback': { captureDialogFocus: () => () => {}, notify: { success: message => successes.push(message), warning() {}, error: message => errors.push(message) },
      confirmAction: async (...args) => { confirms.push(args); return handlers.confirm?.(...args) } },
    'vue-i18n': { useI18n: () => ({ t: key => key }) },
    '@/components/common/ActionButton.vue': {}, '@/components/common/BaseCard.vue': {},
    '@/utils/date': { formatShanghaiDateTime }, '@/utils/tableColumnWidths': { useTableColumnWidths },
    '@/utils/useFittedTableColumns': { useFittedTableColumns },
    '../../api/index': api
  }
  const { component, template } = makePage('sources')
  const effect = vue.effectScope()
  const state = effect.run(() => component(deps).setup({}, { expose() {} }))
  state.loading.value = false
  return { state, template, calls, successes, confirms, errors, loads, unmount: () => effect.stop() }
}

test('deleting a source requires confirmation and submits its displayed revision', async () => {
  const row = { plcId: 'plc-a', sourceType: 'daa', instanceId: 'inst',
    sourceGeneration: 'gen', registrationRevision: 'rev' }
  const cancelled = sourcesPage({ confirm: () => { throw Error('cancel') } })
  cancelled.state.rows.value = [row]
  await cancelled.state.removeSource(row)
  assert.deepEqual(cancelled.calls, [])
  cancelled.unmount()
  const confirmed = sourcesPage()
  confirmed.state.rows.value = [row]
  await confirmed.state.removeSource(row)
  assert.deepEqual(confirmed.calls, [['PATCH', { action: 'delete', plcId: 'plc-a',
    expected: { instanceId: 'inst', sourceGeneration: 'gen', registrationRevision: 'rev' }, confirmDelete: true }]])
  assert.equal(confirmed.confirms.length, 1)
  confirmed.unmount()
  const conflict = sourcesPage({ save: async () => { throw { response: { status: 409 } } } })
  conflict.state.rows.value = [row]
  await conflict.state.removeSource(row)
  assert.deepEqual(conflict.errors, ['acquisition-data.sourceConfig.conflict'])
  assert.equal(conflict.loads.length, 1)
  conflict.unmount()
})

test('source form saves four fields, copies committed identities and confirms takeover', async () => {
  const p = sourcesPage()
  const row = { plcId: 'plc/中文', sourceType: 'external', instanceId: 'old',
    sourceGeneration: 'old-gen', registrationRevision: 'rev' }
  p.state.showParameters(row)
  assert.deepEqual(JSON.parse(p.state.parameters.value), { instanceId: 'old', plcId: 'plc/中文', sourceGeneration: 'old-gen' })
  p.state.openEdit(row)
  p.state.draft.sourceType = 'daa'
  await p.state.save()
  assert.equal(p.confirms.length, 0)
  assert.deepEqual(p.calls[0], ['PATCH', { action: 'edit', plcId: 'plc/中文',
    expected: { instanceId: 'old', sourceGeneration: 'old-gen', registrationRevision: 'rev' }, sourceType: 'daa' }])
  p.state.openEdit(row)
  p.state.draft.sourceGeneration = 'new-gen'
  await p.state.save()
  assert.equal(p.confirms.length, 1)
  assert.deepEqual(p.calls[1], ['PATCH', { action: 'takeover', plcId: 'plc/中文',
    expected: { instanceId: 'old', sourceGeneration: 'old-gen', registrationRevision: 'rev' },
    replacement: { sourceType: 'external', instanceId: 'old', sourceGeneration: 'new-gen' }, confirmTakeover: true }])
  p.state.openNew()
  Object.assign(p.state.draft, { sourceType: 'external', plcId: 'plc/new', instanceId: 'inst', sourceGeneration: 'new' })
  await p.state.save()
  assert.deepEqual(p.calls[2], ['POST', { sourceType: 'external', plcId: 'plc/new', instanceId: 'inst', sourceGeneration: 'new' }])
  assert.doesNotMatch(p.template, /readDbNumbers|dbNumbers/)
  p.unmount()
})

test('source save feedback distinguishes unknown commit, unavailable service and each 409 conflict', async () => {
  const cases = [
    [503, 'commit_outcome_unknown', 'unconfirmed'], [503, 'not_ready', 'notReady'],
    [409, 'generation_reused', 'generationReused'],
    [409, 'source_conflict', 'sourceConflict'], [409, 'revision_conflict', 'conflict']
  ]
  for (const [status, code, message] of cases) {
    const p = sourcesPage({ save: async () => { throw { response: { status, data: { errorCode: `acquisition_sources.${code}` } } } } })
    p.state.openEdit({ plcId: 'plc', sourceType: 'external', instanceId: 'inst', sourceGeneration: 'gen',
      registrationRevision: 'rev', dbNumbers: [21], readDbNumbers: [] })
    await p.state.save()
    const key = message === 'unconfirmed' ? 'acquisition-data.unconfirmed' : `acquisition-data.sourceConfig.${message}`
    assert.equal(p.state.formError.value, key)
    if (message === 'unconfirmed') {
      await p.state.save()
      await p.state.load()
      assert.equal(p.state.blocked.value, true)
    }
    assert.equal(p.state.visible.value, true)
    assert.equal(p.calls.length, 1)
    assert.equal(p.successes.length, 0)
    for (const locale of ['en-US', 'zh-CN']) {
      assert.equal(typeof resolveMessage(registry.messages[locale], key), 'string')
    }
    p.unmount()
  }
})

test('source registration and edit preserve valid Unicode identities and reject invalid UTF-8 or edge whitespace', async () => {
  const p = sourcesPage()
  const legal = ['\uFEFFPLC', 'PLC\uFEFF', 'PLC\u0085middle', '😀'.repeat(32)]
  const illegal = ['\u0085PLC', 'PLC\u0085', '\u00a0PLC', 'PLC\u2003', '\uD800PLC', 'PLC\uDC00', '😀'.repeat(33), 'a\u007fb']
  for (const field of ['plcId', 'instanceId', 'sourceGeneration']) {
    for (const value of legal) {
      p.state.openNew()
      Object.assign(p.state.draft, { sourceType: 'external', plcId: 'plc', instanceId: 'inst', sourceGeneration: 'gen', dbText: '21', [field]: value })
      const before = p.calls.length
      await p.state.save()
      assert.equal(p.calls.length, before + 1, `${field}: ${JSON.stringify(value)}`)
      assert.equal(p.calls.at(-1)[1][field], value)
    }
    for (const value of illegal) {
      p.state.openNew()
      Object.assign(p.state.draft, { sourceType: 'external', plcId: 'plc', instanceId: 'inst', sourceGeneration: 'gen', dbText: '21', [field]: value })
      const before = p.calls.length
      await p.state.save()
      assert.equal(p.calls.length, before, `${field}: ${JSON.stringify(value)}`)
      assert.equal(p.state.formError.value, 'acquisition-data.sourceConfig.invalid')
    }
  }
  const plcId = '\uFEFFPLC'
  p.state.openEdit({ plcId, sourceType: 'external', instanceId: 'inst', sourceGeneration: 'gen',
    registrationRevision: 'rev' })
  await p.state.save()
  assert.equal(p.calls.at(-1)[0], 'PATCH')
  assert.equal(p.calls.at(-1)[1].plcId, plcId)
  assert.equal(p.calls.at(-1)[1].action, 'edit')
  p.unmount()
})

test('history detail requires complete, distinct points and explicit v3 above 512', async () => {
  const summary = { id: '7', sampleId: 'sample', pointCount: 512 }
  let data
  const p = acquisitionPage('history', { list: async () => ({ items: [summary], total: 1 }), detail: async () => data })
  await p.mount()
  for (const [version, count, valid] of [[undefined,512,true], [null,512,true], ['plc-facts/v2',512,true],
    [undefined,513,false], [null,513,false], ['plc-facts/v2',513,false], ['unknown',1,false],
    ['plc-facts/v3',1024,true], ['plc-facts/v3',1025,false]]) {
    summary.pointCount = count
    data = { ...summary, points: Array.from({ length: count }, (_, i) => ({ pointId: String(i) })) }
    if (version !== undefined) data.ingestContract = version
    await p.state.openDetail('7')
    assert.equal(p.state.detailState.value, valid ? 'ready' : 'invalidSample')
  }
  data.points.pop()
  await p.state.openDetail('7')
  assert.equal(p.state.detailState.value, 'invalidSample')
  summary.pointCount = data.pointCount = 1024
  data.points[1] = data.points[0]
  await p.state.openDetail('7')
  assert.equal(p.state.detailState.value, 'invalidSample')
  assert.equal(p.state.detail.value, null)
  assert.equal(makeScope({ '@/types/api': apiTypes, vue, '../api/index': {} }).rawValue(-0), '-0')
  p.unmount()
})

test('shared interceptor preserves response semantics, classifies failures and redirects only once', async () => {
  const source = await readFile(`${root}/src/utils/request.ts`, 'utf8')
  const script = javascript(source).replace(/^import .*$/gm, '').split('export default')[0]
  let success, reject, redirects = 0, cleared = 0
  const messages = []
  const config = { url: '/acquisition-data/options', suppressErrorMessage: true }
  const client = { interceptors: { request: { use() {} }, response: { use(ok, bad) { success = ok; reject = bad } } } }
  new Function('axios', 'API_CONFIG', 'notify', 'i18n', 'window', 'localStorage', 'console', script)(
    { create: () => client, isCancel: e => e?.__CANCEL__ }, {}, { error: key => messages.push(key) },
    { global: { t: key => key } }, { location: { set href(url) { assert.equal(url, '/login'); redirects++ } } },
    { removeItem() { cleared++ } }, { error: () => assert.fail('unsafe diagnostic') })
  // 将来源页面与实际解包回调串联。形状正确仍可能与本次提交冲突。
  const original = { plcId: 'P1', instanceId: 'I1', sourceGeneration: 'G1', sourceType: 'daa',
    registrationRevision: 'R1', createdAt: '2026-11-11T12:00:00+08:00', updatedAt: '2026-11-11T12:00:00+08:00' }
  const replaced = { ...original, instanceId: 'I2', sourceGeneration: 'G2', registrationRevision: 'R2' }
  const created = { ...replaced, plcId: 'P2' }
  const updated = { ...original, sourceType: 'external', registrationRevision: 'R2' }
  for (const [operation, outcome, returned, confirmed] of [
    ['add', 'created', created, true], ['add', 'unchanged', created, true],
    ['add', 'created', { ...created, plcId: 'P3' }, false], ['add', 'created', null, false],
    ['edit', 'updated', updated, true], ['edit', 'unchanged', updated, false],
    ['edit', 'updated', { ...updated, registrationRevision: 'R1' }, false],
    ['edit', 'updated', { ...updated, sourceType: 'daa' }, false],
    ['same', 'unchanged', original, true], ['same', 'updated', original, false],
    ['same', 'unchanged', { ...original, registrationRevision: 'R2' }, false],
    ['takeover', 'replaced', replaced, true], ['takeover', 'updated', replaced, false],
    ['takeover', 'replaced', { ...replaced, registrationRevision: 'R1' }, false],
    ['takeover', 'replaced', { ...replaced, instanceId: 'I3' }, false],
    ['takeover', 'replaced', { ...replaced, sourceGeneration: 'G3' }, false],
    ['delete', 'deleted', original, true], ['delete', 'unchanged', original, false],
    ['delete', 'deleted', { ...original, registrationRevision: 'R2' }, false],
    ['delete', 'deleted', { ...original, sourceType: 'external' }, false]
  ]) {
    const p = sourcesPage({ save: body => success({
      config: { url: '/admin/acquisition-sources', method: body.action ? 'patch' : 'post', suppressErrorMessage: true },
      status: 200, data: { code: 200, data: { outcome, source: returned } }
    }) })
    p.state.rows.value = [original]
    if (operation === 'delete') await p.state.removeSource(original)
    else {
      if (operation === 'add') p.state.openNew()
      else p.state.openEdit(original)
      const input = { add: created, same: original, edit: updated, takeover: replaced }[operation]
      for (const key of ['plcId', 'sourceType', 'instanceId', 'sourceGeneration']) p.state.draft[key] = input[key]
      await p.state.save()
      if (!confirmed) {
        assert.equal(p.state.visible.value, true)
        assert.equal(p.state.draft.instanceId, input.instanceId)
        await p.state.save()
      }
    }
    assert.equal(p.calls.length, 1)
    assert.equal(p.successes.length, Number(confirmed), operation + '/' + outcome)
    assert.equal(p.state.blocked.value, !confirmed)
    assert.equal(p.loads.length, Number(confirmed))
    if (!confirmed) assert.equal(p.state.notice.value, 'acquisition-data.unconfirmed')
    p.unmount()
  }
  const business = data => success({ config, status: 200, data })
  const rejected = (status, extra = {}) => reject({ config, response: status && { status, data: { message: 'SECRET', details: { field: 'id' } } }, ...extra })
  for (const [status, kind] of [[403, 'forbidden'], [404, 'notFound'], [409, 'conflict'], [422, 'invalidInput'], [500, 'server'], [503, 'notReady']]) {
    await assert.rejects(rejected(status), e => e.kind === kind && e.response.status === status
      && e.response.data.details.field === 'id' && !JSON.stringify(e).includes('SECRET'))
  }
  await assert.rejects(business({ code: 503, error_code: 'plc_facts_v2.not_ready' }),
    e => e.response.status === 200 && e.code === 503 && e.errorCode === e.response.data.errorCode && e.kind === 'notReady')
  await assert.rejects(business({ code: 503, errorCode: 'scheduling.not_adopted' }), e => e.kind === 'notAdopted')
  for (const data of [null, {}, { code: 200 }, { code: 200, data: { items: [{}] } }]) {
    await assert.rejects(business(data), e => e.kind === 'malformed')
  }
  for (const [code, kind] of [['ERR_NETWORK', 'offline'], ['ETIMEDOUT', 'timeout'], ['401', 'unknown'], ['ERR_CANCELED', 'cancelled']]) {
    await assert.rejects(rejected(0, { code, __CANCEL__: code === 'ERR_CANCELED' }), e => e.kind === kind && !e.response)
  }
  // 使用已注册的真实响应拦截器，覆盖成功信封内字段缺失与旧详情。
  const check = (path, data) => success({ config: { ...config, url: path }, status: 200, data: { code: 200, data } })
  const malformed = (path, data) => assert.rejects(check(path, data), e => e.kind === 'malformed')
  const omit = (row, key) => Object.fromEntries(Object.entries(row).filter(([field]) => field !== key))
  const page = row => ({ items: [row], total: 1, page: 1, pageSize: 50, totalPages: 1 })
  const time = '2026-01-01T00:00:00+08:00'
  const binding = { instanceId: 'I', sourceGeneration: 'G', sourceType: 'daa' }
  const identity = { ...binding, sampleId: 'S', sourceSeq: '1' }
  const point = { pointId: 'X', dataType: 'BOOL', observedAt: time, value: false, quality: 'good' }
  const live = { ...identity, ...point, name: 'X', reason: null }
  const browse = { ...live, plcId: 'P', dbNumber: 1 }
  const summary = { ...identity, id: '1', plcId: 'P', dbNumber: 1, groupId: null, configRevision: null,
    sourceType: null, sampledAt: time, storedAt: time, pointCount: 1 }
  const registration = { ...binding, plcId: 'P', registrationRevision: 'rev', createdAt: time, updatedAt: time }
  const items = row => ({ items: [row] })
  const detailPath = '/acquisition-data/history/1'
  const detail = row => ({ ...summary, points: [row] })
  for (const [path, row, wrap] of [
    ['/acquisition-data/options', { plcId: 'P', dbNumbers: [1] }, items],
    ['/acquisition-data/latest', live, items], ['/acquisition-data/latest/browse', browse, page],
    ['/acquisition-data/history', summary, page], [detailPath, point, detail],
    ['/admin/acquisition-sources', registration, page]
  ]) {
    const valid = wrap(row)
    assert.equal(check(path, valid), valid)
    for (const key of Object.keys(row)) await malformed(path, wrap(omit(row, key)))
    if ('quality' in row) {
      await malformed(path, wrap({ ...row, quality: 'unknown' }))
      const missing = wrap({ ...row, quality: 'bad', value: null, reason: 'missing' })
      assert.equal(check(path, missing), missing)
      for (const reason of [undefined, null, '']) await malformed(path, wrap({ ...row, quality: 'bad', value: null, reason }))
      await malformed(path, wrap({ ...row, quality: 'bad', reason: 'missing' }))
      await malformed(path, wrap({ ...row, value: null }))
    }
  }
  await malformed('/acquisition-data/options', items({ plcId: 'P', dbNumbers: ['1'] }))
  await malformed('/acquisition-data/history', page({ ...summary, pointCount: null }))
  for (const [count, contract, valid] of [
    [512, undefined, true], [512, null, true], [512, 'plc-facts/v2', true], [513, undefined, false],
    [513, null, false], [513, 'plc-facts/v2', false], [1024, 'plc-facts/v3', true],
    [1025, 'plc-facts/v3', false], [1, 'plc-facts/v4', false]
  ]) {
    const data = { ...summary, pointCount: count, ...(contract === undefined ? {} : { ingestContract: contract }),
      points: Array.from({ length: count }, (_, i) => ({ ...point, pointId: String(i) })) }
    if (valid) assert.equal(check(detailPath, data), data)
    else await malformed(detailPath, data)
  }
  await malformed(detailPath, { ...summary, pointCount: 2, points: [point, point] })
  const plain = { items: [] }
  assert.equal(business({ code: 200, data: plain }), plain)
  for (const responseType of ['blob', 'arraybuffer', 'json']) assert.equal(success({ config: { responseType }, data: plain }), plain)
  await assert.rejects(rejected(401, { config: { url: '/auth/login' } }))
  assert.deepEqual([messages.length, redirects, cleared], [0, 0, 0])
  await assert.rejects(rejected(500, { config: {} }))
  assert.deepEqual(messages, ['common.request.server'])
  await Promise.all([assert.rejects(rejected(401)), assert.rejects(business({ code: 401 }))])
  assert.deepEqual([redirects, cleared], [1, 1])
})
