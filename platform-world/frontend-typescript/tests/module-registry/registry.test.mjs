/** 文件路径: /frontend-typescript/tests/module-registry/registry.test.mjs
 * 功能描述: Registry 纯合同矩阵与当前源码接入回归；无网络、真实账号或外部 I/O。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import {
  assembleGlobalMessages, createModuleRegistry, canAccessRoute, accessibleNavigation, defaultAuthenticatedPath,
  resolveNavigationIcon, resolveMessage
} from '../../src/app/moduleManifest.ts'
import { loadRegistry } from '../../scripts/check-module-manifests.mjs'
import { createMemoryHistory, createRouter } from 'vue-router'
import energy from '../../src/app/energy/manifest.ts'
import { monitorModule } from '../../src/app/monitor/manifest.ts'
import { auxiliaryModule } from '../../src/app/auxiliary/manifest.ts'
import { equipmentModule } from '../../src/app/equipment/manifest.ts'

const admin = { isAdmin: true }
const access = (...ids) => ({ isAdmin: false, hasPageAccess: id => ids.includes(id) })
const component = () => Promise.resolve({ default: {} })
const globals = {
  'en-US': { breadcrumb: { legacy: 'Legacy page' } },
  'zh-CN': { breadcrumb: { legacy: '旧页面' } }
}

test('energy titles and reused chart text resolve with the other optional modules disabled', async () => {
  const modules = [energy, ...[monitorModule, auxiliaryModule, equipmentModule].map(module => ({ ...module, enabled: false }))]
  const manifests = Object.fromEntries(modules.map(module => [`/app/${module.name}/manifest.ts`, { default: module }]))
  const locales = {}
  for (const { name } of modules) {
    for (const locale of ['en-US', 'zh-CN']) {
      const file = `/app/${name}/locales/${locale}.json`
      locales[file] = JSON.parse(await readFile(new URL(`../../src${file}`, import.meta.url), 'utf8'))
    }
  }
  const registry = createModuleRegistry(manifests, locales, globals, { requiredModules: [] })
  assert.deepEqual(registry.activeModuleNames, ['energy'])
  const chartLabels = ['selectAreas', 'selectAll', 'chartLabel', 'curveLegend', 'noChartData', 'noVisibleSeries', 'precisionLimited']
  for (const locale of ['en-US', 'zh-CN']) {
    for (const label of chartLabels) {
      assert.equal(typeof resolveMessage(registry.messages[locale], `energy.observation.${label}`), 'string')
    }
    assert.equal(registry.messages[locale].monitor, undefined)
  }
})

function fixture(name = 'example', options = {}) {
  return {
    name, enabled: true, order: 100,
    navigation: { titleKey: `${name}.title` },
    routes: [{ path: `${name}/list`, name: `${name}List`, component,
      meta: { pageId: `${name}.list`, titleKey: `${name}.title`, navigation: { visible: true } }
    }], ...options
  }
}
function build(modules, change = () => {}, options = { requiredModules: [] }) {
  const manifests = Object.fromEntries(modules.map(module => [`/app/${module.name}/manifest.ts`, { default: module }]))
  const locales = Object.fromEntries(modules.flatMap(module => ['en-US', 'zh-CN'].map(locale => [
    `/app/${module.name}/locales/${locale}.json`, { title: locale === 'en-US' ? 'Example' : '示例' }
  ])))
  change(manifests, locales)
  return createModuleRegistry(manifests, locales, globals, options)
}
const four = (registry, provider) => ({
  routes: registry.routes.map(route => route.name),
  menus: accessibleNavigation(registry, provider).flatMap(group => group.children.map(leaf => leaf.name)),
  locales: Object.keys(registry.messages['en-US']),
  redirect: defaultAuthenticatedPath(registry, provider)
})

test('add/remove and enabled gate affect all four consumers; orphan grants never create entries', () => {
  const module = fixture()
  const enabled = four(build([module]), access('example.list'))
  assert.deepEqual(enabled, { routes: ['exampleList'], menus: ['exampleList'], locales: ['breadcrumb', 'example'], redirect: '/example/list' })
  const removed = four(build([]), access('example.list'))
  const disabled = four(build([fixture('example', { enabled: false })]), admin)
  assert.deepEqual(removed, { routes: [], menus: [], locales: ['breadcrumb'], redirect: '/login' })
  assert.deepEqual(disabled, removed)
})

test('required system must exist and explicitly remain enabled, never exempt from access', () => {
  assert.throws(() => build([], undefined, {}), /Missing required module/)
  assert.throws(() => build([fixture('system', { enabled: false })], undefined, {}), /Required module/)
  const system = fixture('system')
  delete system.enabled
  assert.throws(() => build([system], undefined, {}), /Required module/)
  assert.equal(accessibleNavigation(build([fixture('system')], undefined, {}), access()).length, 0)
})

test('legacy named export and global keys retain route/locale behavior and array default order', () => {
  const module = fixture('legacy')
  delete module.enabled
  delete module.navigation
  module.routes = ['ZFirst', 'ASecond'].map(name => ({ path: `legacy/${name}`, name, component,
    meta: { pageId: `legacy.${name}`, titleKey: 'breadcrumb.legacy' }
  }))
  const registry = build([module], manifests => {
    manifests['/app/legacy/manifest.ts'] = { legacyModule: module }
  })
  assert.equal(registry.activeModules[0].modern, false)
  assert.equal(registry.navigation.length, 0)
  assert.equal(registry.messages['en-US'].legacy.title, 'Example')
  assert.equal(defaultAuthenticatedPath(registry, admin), '/legacy/ZFirst')
  assert.deepEqual(registry.routes.map(route => route.name), ['ZFirst', 'ASecond'])
})

test('new-field detection enforces owned titles; missing nav produces no group', () => {
  for (const field of ['enabled', 'navigation', 'routeNavigation']) {
    const module = fixture()
    delete module.enabled
    delete module.navigation
    delete module.routes[0].meta.navigation
    module.routes[0].meta.titleKey = 'breadcrumb.legacy'
    if (field === 'enabled') module.enabled = true
    if (field === 'navigation') module.navigation = { titleKey: 'example.title' }
    if (field === 'routeNavigation') module.routes[0].meta.navigation = { visible: false }
    assert.throws(() => build([module]), /module namespace/)
  }
  const registry = build([fixture('example', { navigation: undefined })])
  assert.equal(registry.routes.length, 1)
  assert.equal(registry.navigation.length, 0)
})

test('legacy title cannot resolve only through a disabled module', () => {
  const legacy = { name: 'legacy', routes: [{ path: 'legacy/list', name: 'Legacy', component,
    meta: { pageId: 'legacy.list', titleKey: 'other.title' }
  }] }
  assert.throws(() => build([legacy, fixture('other', { enabled: false })]), /Inactive title namespace/)
})

test('legacy redirect parents, nested children, aliases and inherited access metadata remain compatible', async () => {
  const module = { name: 'legacy', routes: [{
    path: 'legacy', redirect: '/legacy/list', meta: { requiresAdmin: true },
    children: [{ path: 'list', alias: 'shortcut', name: 'LegacyList', component,
      meta: { pageId: 'legacy.list', titleKey: 'breadcrumb.legacy' } }]
  }] }
  const registry = build([module])
  assert.equal(registry.routes[0].redirect, '/legacy/list')
  assert.equal(registry.routes[0].children[0].alias, 'shortcut')
  assert.equal(registry.routes[0].component, undefined)
  const leaf = registry.routeRecords.find(route => route.name === 'LegacyList')
  assert.equal(leaf.path, '/legacy/list')
  assert.equal(canAccessRoute(leaf, access('legacy.list')), false)
  assert.equal(defaultAuthenticatedPath(registry, access('legacy.list')), '/login')
  assert.equal(defaultAuthenticatedPath(registry, admin), '/legacy/list')
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: registry.routes }] })
  assert.equal(router.resolve('/legacy/shortcut').name, 'LegacyList')
  await router.push('/legacy')
  assert.equal(router.currentRoute.value.path, '/legacy/list')
  assert.equal(router.currentRoute.value.meta.requiresAdmin, true)
  const minimal = build([{ name: 'legacy', routes: [{ path: 'legacy/redirect', redirect: '/login' }] }])
  assert.equal(minimal.routes[0].redirect, '/login')
  assert.equal(defaultAuthenticatedPath(minimal, admin), '/login')
})

test('QA-001: legacy optional parameters remain routable and absent from default/menu', () => {
  const route = { path: 'legacy/:id?', name: 'Optional', component,
    meta: { pageId: 'legacy.detail' } }
  const registry = build([{ name: 'legacy', routes: [route] }])
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: registry.routes }] })
  assert.equal(router.resolve('/legacy').name, 'Optional')
  assert.equal(router.resolve('/legacy/42').name, 'Optional')
  assert.equal(canAccessRoute(registry.routeRecords[0], access('legacy.detail')), true)
  assert.equal(defaultAuthenticatedPath(registry, admin), '/login')
  assert.deepEqual(accessibleNavigation(registry, admin), [])
  for (const path of ['legacy/list?query=1', 'legacy/list#hash']) {
    assert.throws(() => build([{ name: 'legacy', routes: [{ ...route, path }] }]), /Invalid route path/)
  }
})

test('QA-002: preserve one empty default child but reject duplicate sibling defaults', () => {
  const first = { path: '', name: 'First', component, meta: { pageId: 'legacy.first' } }
  const parent = { path: 'legacy', component: {}, children: [first] }
  const registry = build([{ name: 'legacy', routes: [parent] }])
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: registry.routes }] })
  assert.equal(router.resolve('/legacy').name, 'First')
  assert.equal(defaultAuthenticatedPath(registry, admin), '/legacy')
  parent.children.push({ ...first, name: 'Second', meta: { pageId: 'legacy.second' } })
  const conflicting = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: [parent] }] })
  assert.equal(conflicting.resolve({ name: 'First' }).fullPath, conflicting.resolve({ name: 'Second' }).fullPath)
  assert.throws(() => build([{ name: 'legacy', routes: [parent] }]), /Duplicate route path/)
})

test('QA-003: parent aliases propagate to nested child collision checks across modules', () => {
  const parent = { path: 'base', alias: ['/shortcut', '/alternate'], component: {}, children: [{
    path: 'list', name: 'Aliased', component, meta: { pageId: 'legacy.list' }
  }] }
  const valid = build([{ name: 'legacy', routes: [parent] }])
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: valid.routes }] })
  for (const path of ['/base/list', '/shortcut/list', '/alternate/list']) assert.equal(router.resolve(path).name, 'Aliased')
  for (const path of ['shortcut/list', 'alternate/list']) {
    const direct = { path, name: 'Direct', component, meta: { pageId: 'other.list' } }
    const ambiguous = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: [parent, direct] }] })
    assert.equal(ambiguous.resolve(`/${path}`).name, 'Aliased')
    assert.equal(ambiguous.resolve({ name: 'Direct' }).fullPath, `/${path}`)
    assert.throws(() => build([{ name: 'legacy', routes: [parent] }, { name: 'other', routes: [direct] }]), /Duplicate route path/)
  }
})

test('admin, granted, unknown and malformed providers share route/menu/default decisions', () => {
  const module = fixture()
  module.routes[0].meta.requiresAdmin = true
  const registry = build([module])
  const route = registry.routes[0]
  for (const provider of [undefined, {}, access(), access('example.list'), { isAdmin: 'true' }, { hasPageAccess: () => true }]) {
    assert.equal(canAccessRoute(route, provider), false)
    assert.deepEqual(accessibleNavigation(registry, provider), [])
    assert.equal(defaultAuthenticatedPath(registry, provider), '/login')
  }
  assert.equal(canAccessRoute(route, admin), true)
  assert.equal(defaultAuthenticatedPath(registry, admin), '/example/list')
  const ordinary = build([fixture()])
  for (const provider of [{ hasPageAccess: () => { throw Error('broken') } }, { hasPageAccess: () => 'yes' }, { isAdmin: true, isLoggedIn: false }]) {
    assert.equal(canAccessRoute(ordinary.routes[0], provider), false)
  }
  assert.equal(canAccessRoute(ordinary.routes[0], access('example.list')), true)
})

test('stable module/route sorting, two levels, invisible detail and empty group filtering', () => {
  const module = fixture('alpha', { order: 1 })
  module.routes.push({ path: 'alpha/detail/:id', name: 'Detail', component,
    meta: { pageId: 'alpha.detail', titleKey: 'alpha.title', navigation: { visible: false } } })
  const registry = build([fixture('zeta', { order: 1 }), module, fixture('first', { order: 0 })])
  assert.deepEqual(registry.activeModuleNames, ['first', 'alpha', 'zeta'])
  const menu = accessibleNavigation(registry, access('alpha.list', 'alpha.detail'))
  assert.deepEqual(menu.map(group => group.name), ['alpha'])
  assert.deepEqual(menu[0].children.map(leaf => leaf.name), ['alphaList'])
  assert.equal(defaultAuthenticatedPath(registry, access('alpha.detail')), '/login')
  assert.equal(resolveNavigationIcon('Known', { Known: 'icon' }, 'fallback'), 'icon')
  for (const hint of [undefined, 'unknown', '__proto__']) assert.equal(resolveNavigationIcon(hint, {}, 'fallback'), 'fallback')
})

test('duplicate module, route name, normalized path, pageId and namespaces fail explicitly', () => {
  assert.throws(() => build([fixture()], manifests => {
    manifests['other/app/example/manifest.ts'] = { default: fixture() }
  }), /Duplicate module name/)
  for (const property of ['name', 'path']) {
    const second = fixture('other')
    second.routes[0][property] = fixture().routes[0][property]
    assert.throws(() => build([fixture(), second]), /Duplicate route/)
  }
  const second = fixture('other')
  second.routes[0].path = '/EXAMPLE/list/'
  assert.throws(() => build([fixture(), second]), /Duplicate route path/)
  second.routes[0].path = 'other/list'
  second.routes[0].meta.pageId = 'example.list'
  assert.throws(() => build([fixture(), second]), /Duplicate pageId/)
  assert.throws(() => build([fixture(), fixture('other')], (manifests, locales) => {
    locales['/app/other/locales/example.en-US.json'] = { title: 'Collision' }
  }), /Duplicate locale namespace/)
  assert.throws(() => build([fixture()], (manifests, locales) => {
    locales['/app/example/locales/breadcrumb.en-US.json'] = { title: 'Collision' }
  }), /Duplicate locale namespace/)
})

test('invalid schema, dynamic visible route and incomplete bilingual title fail', () => {
  const edits = [
    module => { module.enabled = 'false' },
    module => { module.order = NaN },
    module => { module.navigation = false },
    module => { module.navigation = {} },
    module => { module.navigation.children = [] },
    module => { module.routes[0].meta.navigation.visible = 'true' },
    module => { module.routes[0].meta.navigation.order = '1' },
    module => { module.routes[0].meta.requiresAdmin = 'false' },
    module => { module.routes[0].path += '/:id' },
    module => { module.navigation.titleKey = 'example.missing' },
    module => { module.routes[0].meta.titleKey = 'example.missing' }
  ]
  for (const edit of edits) { const module = fixture(); edit(module); assert.throws(() => build([module]), /module-registry/) }
  assert.throws(() => build([fixture()], (manifests, locales) => { delete locales['/app/example/locales/zh-CN.json'] }), /Missing bilingual locale/)
  assert.throws(() => build([fixture()], (manifests, locales) => { locales['/app/example/locales/zh-CN.json'] = {} }), /Bilingual key mismatch/)
})

test('actual source preserves Core route identity, shell locales and default-disabled demo', async () => {
  const root = fileURLToPath(new URL('../../', import.meta.url))
  const registry = await loadRegistry(root)
  assert.deepEqual(registry.activeModuleNames.filter(name => name !== 'acquisition-data'), ['plan', 'performance', 'monitor', 'equipment', 'energy', 'auxiliary', 'scheduling', 'quality', 'maintenance', 'system'])
  assert.deepEqual(registry.routes.filter(route => !route.path.startsWith('acquisition-data/')).map(route => [route.name, route.path, route.meta.pageId]), [
    ['PlanList', 'plan/list', 'plan.list'],
    ['PlanLocalFields', 'plan/local-fields', 'plan.local-fields'],
    ['PlanSharedFields', 'plan/shared-fields', 'plan.shared-fields'],
    ['PerformanceList', 'performance/list', 'performance.list'],
    ['PerformanceLocalFields', 'performance/local-fields', 'performance.local-fields'],
    ['PerformanceSharedFields', 'performance/shared-fields', 'performance.shared-fields'],
    ['MonitorTemperature', 'monitor/temperature', 'monitor.temperature'],
    ['MonitorDrive', 'monitor/drive', 'monitor.drive'],
    ['MonitorCleaning', 'monitor/cleaning', 'monitor.cleaning'],
    ['MonitorObservationAdmin', 'monitor/observations/admin', 'monitor.observations.admin'],
    ['MonitorObservationData', 'monitor/observations/data', 'monitor.observations.data'],
    ['EquipmentProductionParameters', 'equipment/production-parameters', 'equipment.production-parameters'],
    ['EquipmentDrive', 'equipment/drive', 'equipment.drive'],
    ['EquipmentTemperature', 'equipment/temperature', 'equipment.temperature'],
    ['EquipmentCleaning', 'equipment/cleaning', 'equipment.cleaning'],
    ['EquipmentObservationAdmin', 'equipment/observations/admin', 'equipment.observations.admin'],
    ['EquipmentObservationData', 'equipment/observations/data', 'equipment.observations.data'],
    ['MonitorEnergy', 'monitor/consumption', 'monitor.energy'],
    ['AuxiliaryPrice', 'auxiliary/price', 'auxiliary.price'],
    ['EnergyObservationData', 'energy/observations/data', 'energy.observations.data'],
    ['EnergyObservationAdmin', 'energy/observations/admin', 'energy.observations.admin'],
    ['AuxiliaryShift', 'auxiliary/shift', 'auxiliary.shift'],
    ['SchedulingCalendar', 'scheduling/calendar', 'scheduling.calendar'],
    ['SchedulingRecords', 'scheduling/records', 'scheduling.records'],
    ['SchedulingConfig', 'scheduling/config', 'scheduling.config'],
    ['Scheduling', 'scheduling', undefined],
    ['QualityList', 'quality/list', 'quality.list'],
    ['QualityLocalFields', 'quality/local-fields', 'quality.local-fields'],
    ['QualitySPC', 'quality/spc', 'quality.spc'],
    ['QualityControl', 'quality/control/:id', 'quality.control'],
    ['AuxiliaryStop', 'auxiliary/stop', 'auxiliary.stop'],
    ['MaintenanceFaults', 'maintenance/faults', 'maintenance.fault'],
    ['MaintenanceLog', 'maintenance/log', 'maintenance.log'],
    ['MaintenanceFields', 'maintenance/fields', 'maintenance.fields'],
    ['MaintenanceTypes', 'maintenance/types', 'maintenance.types'],
    ['SystemUser', 'system/user', 'system.user']
  ])
  assert.equal(registry.modules.find(module => module.name === 'aiis_demo').enabled, false)
  assert.equal(registry.modules.find(module => module.name === 'dashboard').enabled, false)
  for (const id of ['performance.split','performance.print','performance.efficiency','performance.quality']) assert.equal(registry.routeRecords.some(route => route.meta.pageId === id), false)
  for (const locale of ['en-US', 'zh-CN']) {
    for (const key of ['system.title', 'system.user', 'system.roles.admin', 'user.profile', 'user.logout']) {
      assert.equal(typeof resolveMessage(registry.messages[locale], key), 'string', `${locale}:${key}`)
    }
    assert.equal(registry.messages[locale].aiis_demo, undefined)
  }
  assert.equal(registry.routes.some(route => route.path === 'system/dict'), false)
  assert.equal(defaultAuthenticatedPath(registry, access('system.projection-mapping')), '/login')
  const demo = await readFile(new URL('../../src/app/aiis_demo/views/example/index.vue', import.meta.url), 'utf8')
  assert.doesNotMatch(demo, /fetch\(|axios|setInterval|WebSocket|https?:\/\//)
  for (const relative of ['src/layouts/MainLayout.vue', 'src/components/navigation/ModuleNavigation.vue']) {
    const source = await readFile(`${root}/${relative}`, 'utf8')
    for (const match of source.matchAll(/\b(?:\$t|t)\(['"]([^'"]+)['"]/g)) {
      for (const locale of ['en-US', 'zh-CN']) {
        assert.equal(typeof resolveMessage(registry.messages[locale], match[1]), 'string', `${relative}:${locale}:${match[1]}`)
      }
    }
  }
})


test('adapted modules retain order, owned bilingual titles and current visible leaves', async () => {
  const registry = await loadRegistry(fileURLToPath(new URL('../../', import.meta.url)))
  const groups = [
    ['performance', 30, 'DataLine'], ['monitor', 40, 'Monitor'],
    ['equipment', 50, 'Monitor'], ['energy', 55, 'Cpu'], ['quality', 70, 'CircleCheck'], ['maintenance', 90, 'Notebook']
  ]
  const pages = [
    ['performance.list', 'performance.list', 10, 'List'],
    ['performance.local-fields', 'performance.workflow.fieldSettings', 15, 'Setting'],
    ['performance.shared-fields', 'performance.workflow.sharedFieldSettings', 20, 'Setting'],
    ['monitor.temperature', 'monitor.temperature', 30, 'TrendCharts'],
    ['monitor.drive', 'monitor.observation.drive', 40, 'TrendCharts'],
    ['monitor.cleaning', 'monitor.observation.cleaning', 50, 'TrendCharts'],
    ['monitor.observations.admin', 'monitor.observation.configManagement', 60, 'Setting'],
    ['monitor.observations.data', 'monitor.observation.dataManagement', 70, 'List'],
    ['equipment.production-parameters', 'equipment.productionParameters', 10, 'DataLine'],
    ['equipment.drive', 'equipment.drive', 20, 'Odometer'],
    ['equipment.temperature', 'equipment.temperature', 30, 'Operation'],
    ['equipment.cleaning', 'equipment.observation.cleaning', 40, 'Operation'],
    ['equipment.observations.admin', 'equipment.observation.configManagement', 50, 'Setting'],
    ['equipment.observations.data', 'equipment.observation.dataManagement', 60, 'List'],
    ['monitor.energy', 'energy.consumption', 10, 'TrendCharts'],
    ['auxiliary.price', 'energy.price.title', 20, 'PriceTag'],
    ['energy.observations.data', 'energy.data', 30, 'List'],
    ['energy.observations.admin', 'energy.configuration', 40, 'Setting'],
    ['quality.list', 'quality.list', 10, 'List'],
    ['quality.local-fields', 'quality.localFields.title', 15, 'Setting'],
    ['quality.spc', 'quality.spc', 20, 'DataAnalysis'],
    ['auxiliary.stop', 'maintenance.stop', 10, 'VideoPause'],
    ['maintenance.fault', 'maintenance.fault', 20, 'Warning'],
    ['maintenance.log', 'maintenance.log.title', 30, 'Document'],
    ['maintenance.fields', 'maintenance.fields', 40, 'Setting'],
    ['maintenance.types', 'maintenance.types.title', 50, 'Setting']
  ]
  const menu = accessibleNavigation(registry, admin)
  assert.deepEqual(menu.map(group => group.name), registry.activeModuleNames.filter(name => name !== 'auxiliary'))
  for (const [name, order, icon] of groups) {
    const module = registry.activeModules.find(module => module.name === name)
    assert.equal(module.enabled, true)
    assert.equal(module.order, order)
    assert.equal(module.navigation.titleKey, `${name}.title`)
    assert.equal(module.navigation.icon, icon)
  }
  const leaves = menu.filter(group => groups.some(([name]) => group.name === name))
    .flatMap(group => group.children)
  assert.deepEqual(leaves.map(leaf => leaf.route.meta.pageId), pages.map(([id]) => id))
  for (const [id, titleKey, order, icon] of pages) {
    const leaf = leaves.find(leaf => leaf.route.meta.pageId === id)
    assert.equal(leaf.titleKey, titleKey)
    assert.equal(leaf.icon, icon)
    assert.equal(leaf.route.meta.navigation.order, order)
  }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', children: registry.routes }] })
  for (const [id, titleKey] of [
    ['quality.control', 'quality.control.routeTitle']
  ]) {
    const route = registry.routeRecords.find(route => route.meta.pageId === id)
    assert.equal(route.meta.titleKey, titleKey)
    assert.equal(route.meta.navigation.visible, false)
    assert.match(route.path, /:id$/)
    assert.equal(router.resolve(route.path.replace(':id', '42')).name, route.name)
    assert.equal(canAccessRoute(route, access(id)), true)
    assert.equal(router.resolve(route.path.replace('/:id', '')).name, undefined)
    assert.equal(leaves.some(leaf => leaf.route.meta.pageId === id), false)
  }
  for (const [name] of groups) {
    const module = registry.activeModules.find(module => module.name === name)
    for (const route of module.routeRecords) {
      assert.equal(route.meta.parentTitleKey, `${name}.title`)
      for (const locale of ['en-US', 'zh-CN']) {
        for (const key of [module.navigation.titleKey, route.meta.titleKey, route.meta.parentTitleKey]) {
          const title = resolveMessage(registry.messages[locale], key)
          assert.equal(typeof title, 'string', `${locale}:${key}`)
          assert.doesNotMatch(title, /[{}]/, `${locale}:${key}`)
        }
      }
    }
  }
  assert.equal(resolveMessage(registry.messages['en-US'], 'quality.control.routeTitle'), 'Quality Control')
  assert.equal(resolveMessage(registry.messages['zh-CN'], 'quality.control.routeTitle'), '质量控制')
  for (const locale of ['en-US', 'zh-CN']) {
    assert.equal(resolveMessage(registry.messages[locale], 'quality.control.title'), undefined)
  }
})

test('Windows backslash file paths assemble the same global and module messages', () => {
  const root = 'D:\\ics-system\\aiis-ics-arch\\platform-world\\frontend-typescript\\src'
  const globals = assembleGlobalMessages({
    [`${root}\\locales\\en-US\\breadcrumb.json`]: { legacy: 'Legacy page' },
    [`${root}\\locales\\zh-CN\\breadcrumb.json`]: { legacy: '旧页面' }
  })
  assert.equal(globals['en-US'].breadcrumb.legacy, 'Legacy page')
  assert.equal(globals['zh-CN'].breadcrumb.legacy, '旧页面')
  const dir = `${root}\\app\\example`
  const registry = createModuleRegistry(
    { [`${dir}\\manifest.ts`]: { default: fixture('example') } },
    {
      [`${dir}\\locales\\en-US.json`]: { title: 'Example' },
      [`${dir}\\locales\\zh-CN.json`]: { title: '示例' }
    },
    globals,
    { requiredModules: [] }
  )
  assert.equal(registry.messages['en-US'].breadcrumb.legacy, 'Legacy page')
  assert.equal(registry.messages['en-US'].example.title, 'Example')
  assert.equal(registry.messages['zh-CN'].example.title, '示例')
})
