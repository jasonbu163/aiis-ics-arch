import { javascript } from '../typescript.mjs'
/** 文件路径: /frontend-typescript/tests/module-registry/page-access.test.mjs
 * 功能描述: 角色配置正反例、三角色决策、Vite env 优先级与双语模块接入回归。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, cp } from 'node:fs/promises'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { createPinia, defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { parseRolePageAccess } from '../../src/config/pageAccess.ts'
import { loadRegistry } from '../../scripts/check-module-manifests.mjs'
import { checkPageAccess } from '../../scripts/check-page-access.mjs'
import { canAccessRoute, accessibleNavigation, defaultAuthenticatedPath, resolveMessage } from '../../src/app/moduleManifest.ts'
const root = fileURLToPath(new URL('../../', import.meta.url))
const env = (supervisor = [], operator = []) => ({
  VITE_SUPERVISOR_PAGE_ACCESS_JSON: JSON.stringify(supervisor),
  VITE_OPERATOR_PAGE_ACCESS_JSON: JSON.stringify(operator)
})
const registry = await loadRegistry(root)

test('role arrays reject missing, broken, duplicate, forbidden and non-subset configuration', () => {
  assert.deepEqual(parseRolePageAccess(env(), registry), { supervisor: [], operator: [] })
  for (const role of ['SUPERVISOR', 'OPERATOR']) {
    const key = `VITE_${role}_PAGE_ACCESS_JSON`
    for (const raw of [undefined, '', '{broken', '{}', 'null', '[null]', '[4]', '["bad"]', '["/plan/list"]', '["performance.list","performance.list"]']) {
      assert.throws(() => parseRolePageAccess({ ...env(), [key]: raw }, registry), new RegExp(key))
    }
  }
  assert.throws(() => parseRolePageAccess({ ...env(), VITE_ROLE_PAGE_ACCESS_JSON: '{}' }, registry), /retired/)
  assert.throws(() => parseRolePageAccess(env(['missing.list']), registry), /unknown pageId missing.list/)
  assert.throws(() => parseRolePageAccess(env(['aiis_demo.example']), registry), /disabled pageId aiis_demo.example/)
  assert.throws(() => parseRolePageAccess(env(['system.projection-mapping']), registry), /unknown pageId/)
  assert.throws(() => parseRolePageAccess(env(['monitor.realtime']), registry), /unknown pageId/)
  for (const id of ['equipment.observations.admin', 'monitor.observations.admin', 'energy.observations.admin', 'energy.observations.data', 'plan.local-fields', 'performance.local-fields', 'quality.local-fields', 'maintenance.fields', 'maintenance.types'])
    assert.throws(() => parseRolePageAccess(env([id]), registry), /admin-only pageId/)
  for (const retired of ['dashboard.home','performance.split','performance.print','performance.efficiency','performance.quality']) assert.throws(() => parseRolePageAccess(env([retired]), registry), /unknown pageId|disabled pageId/)
  assert.throws(() => parseRolePageAccess(env(['plan.list'], ['performance.list']), registry), /absent from VITE_SUPERVISOR/)
  assert.deepEqual(parseRolePageAccess(env(['plan.list', 'performance.list'], ['plan.list']), registry).operator, ['plan.list'])
})

test('admin, supervisor, operator and unknown share route/menu/default decisions', () => {
  const grants = parseRolePageAccess(env(['plan.list', 'performance.list'], ['plan.list']), registry)
  const matrix = {
    admin: { paths: [
      '/plan/list', '/plan/local-fields', '/plan/shared-fields', '/performance/list', '/performance/local-fields', '/performance/shared-fields',
      '/monitor/temperature', '/monitor/drive',
      '/monitor/cleaning', '/monitor/observations/admin', '/monitor/observations/data', '/equipment/production-parameters', '/equipment/drive',
      '/equipment/temperature', '/equipment/cleaning', '/equipment/observations/admin', '/equipment/observations/data',
      '/monitor/consumption', '/auxiliary/price', '/energy/observations/data', '/energy/observations/admin',
      '/auxiliary/shift', '/scheduling/calendar', '/scheduling/records', '/scheduling/config', '/quality/list', '/quality/local-fields', '/quality/spc',
      '/quality/control/:id', '/auxiliary/stop', '/maintenance/faults', '/maintenance/log', '/maintenance/fields', '/maintenance/types', '/system/user'
    ], menus: ['plan', 'performance', 'monitor', 'equipment', 'energy', 'scheduling', 'quality', 'maintenance', 'system'], entry: '/plan/list' },
    supervisor: { paths: ['/plan/list', '/performance/list'], menus: ['plan', 'performance'], entry: '/plan/list' },
    operator: { paths: ['/plan/list'], menus: ['plan'], entry: '/plan/list' },
    unknown: { paths: [], menus: [], entry: '/login' }
  }
  for (const [role, expected] of Object.entries(matrix)) {
    const access = { isAdmin: role === 'admin', hasPageAccess: id => (grants[role] || []).includes(id) }
    assert.deepEqual(registry.routeRecords.filter(route => !route.path.startsWith('/acquisition-data/') && canAccessRoute(route, access)).map(route => route.path), expected.paths)
    assert.deepEqual(accessibleNavigation(registry, access).filter(group => group.name !== 'acquisition-data').map(group => group.name), expected.menus)
    assert.equal(defaultAuthenticatedPath(registry, access), expected.entry)
    assert.equal(registry.routes.some(route => route.name === 'AiisDemoExample'), false)
  }
})

test('the existing stop grant opens the original URL under maintenance without widening access', () => {
  const grants = parseRolePageAccess(env(['auxiliary.stop', 'auxiliary.shift'], ['auxiliary.stop']), registry)
  const access = { isAdmin: false, hasPageAccess: id => grants.operator.includes(id) }
  const menu = accessibleNavigation(registry, access)
  assert.deepEqual(menu.map(group => group.name), ['maintenance'])
  assert.deepEqual(menu[0].children.map(leaf => leaf.path), ['/auxiliary/stop'])
  assert.equal(defaultAuthenticatedPath(registry, access), '/auxiliary/stop')
})

test('energy navigation preserves both existing page grants and restricts management to admins', () => {
  const legacyPages = [
    ['monitor.energy', '/monitor/consumption', 'MonitorEnergy'],
    ['auxiliary.price', '/auxiliary/price', 'AuxiliaryPrice']
  ]
  for (const [id, path, name] of legacyPages) {
    const grants = parseRolePageAccess(env([id], [id]), registry)
    const page = registry.routeRecords.find(route => route.meta.pageId === id)
    assert.equal(page.path, path)
    assert.equal(page.name, name)
    for (const role of ['supervisor', 'operator']) {
      const access = { isAdmin: false, hasPageAccess: pageId => grants[role].includes(pageId) }
      assert.equal(canAccessRoute(page, access), true)
      const menu = accessibleNavigation(registry, access)
      assert.deepEqual(menu.map(group => group.name), ['energy'])
      assert.deepEqual(menu[0].children.map(leaf => leaf.path), [path])
    }
    assert.equal(canAccessRoute(page, { isAdmin: true, hasPageAccess: () => false }), true)
    assert.equal(canAccessRoute(page, { isAdmin: false, hasPageAccess: () => false }), false)
  }
  const adminMenu = accessibleNavigation(registry, { isAdmin: true }).find(group => group.name === 'energy')
  assert.deepEqual(adminMenu.children.map(leaf => leaf.path), [
    '/monitor/consumption', '/auxiliary/price', '/energy/observations/data', '/energy/observations/admin'
  ])
  assert.ok(adminMenu.children.slice(2).every(leaf => leaf.route.meta.requiresAdmin))
  assert.equal(registry.routeRecords.some(route => route.path === '/monitor/energy'), false)
  assert.throws(() => parseRolePageAccess(env(['monitor.consumption'], []), registry), /monitor\.consumption/)
})

test('Vite shared env, local/mode and process priority feed the same checker', async () => {
  const fixture = await mkdtemp(join(root, '.access-test-'))
  const roleKeys = ['VITE_SUPERVISOR_PAGE_ACCESS_JSON', 'VITE_OPERATOR_PAGE_ACCESS_JSON', 'VITE_ROLE_PAGE_ACCESS_JSON']
  const original = Object.fromEntries(roleKeys.map(key => [key, process.env[key]]))
  for (const key of roleKeys) delete process.env[key]
  try {
    await mkdir(join(fixture, 'src'), { recursive: true })
    await cp(join(root, 'src/app'), join(fixture, 'src/app'), { recursive: true })
    await cp(join(root, 'src/locales'), join(fixture, 'src/locales'), { recursive: true })
    await writeFile(join(fixture, 'package.json'), '{"type":"module"}')
    await writeFile(join(fixture, '.env'), "VITE_SUPERVISOR_PAGE_ACCESS_JSON='[\"plan.list\",\"performance.list\"]'\nVITE_OPERATOR_PAGE_ACCESS_JSON='[]'\n")
    for (const mode of ['development', 'production']) assert.deepEqual((await checkPageAccess(fixture, mode)).grants.operator, [])
    await writeFile(join(fixture, '.env.local'), "VITE_OPERATOR_PAGE_ACCESS_JSON='[\"plan.list\"]'\n")
    assert.deepEqual((await checkPageAccess(fixture, 'development')).grants.operator, ['plan.list'])
    await writeFile(join(fixture, '.env.production'), "VITE_OPERATOR_PAGE_ACCESS_JSON='[\"performance.list\"]'\n")
    assert.deepEqual((await checkPageAccess(fixture, 'production')).grants.operator, ['performance.list'])
    await writeFile(join(fixture, '.env.production.local'), "VITE_OPERATOR_PAGE_ACCESS_JSON='[\"plan.list\",\"performance.list\"]'\n")
    assert.equal((await checkPageAccess(fixture, 'production')).grants.operator.length, 2)
    process.env.VITE_OPERATOR_PAGE_ACCESS_JSON = '["plan.list"]'
    assert.deepEqual((await checkPageAccess(fixture, 'production')).grants.operator, ['plan.list'])
    process.env.VITE_OPERATOR_PAGE_ACCESS_JSON = '["missing.list"]'
    assert.throws(() => parseRolePageAccess(loadEnv('production', fixture, 'VITE_'), registry), /unknown pageId/)
    // 实际 Vite config 必须在启动 dev 和构建前拒绝进程覆盖的未知授权。
    await cp(join(root, 'scripts'), join(fixture, 'scripts'), { recursive: true })
    await cp(join(root, 'src/config'), join(fixture, 'src/config'), { recursive: true })
    await cp(join(root, 'vite.config.ts'), join(fixture, 'vite.config.ts'))
    const { symlink } = await import('node:fs/promises')
    await symlink(join(root, 'node_modules'), join(fixture, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir')
    for (const args of [[], ['build'], ['build', '--mode', 'development']]) {
      const result = spawnSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), ...args], { cwd: fixture, encoding: 'utf8' })
      assert.equal(result.status, 1)
      assert.match(result.stderr, /unknown pageId missing.list/)
    }
  } finally {
    for (const key of roleKeys) {
      if (original[key] === undefined) delete process.env[key]
      else process.env[key] = original[key]
    }
    await rm(fixture, { recursive: true, force: true })
  }
})

test('pilot literal i18n keys resolve in both assembled languages', async () => {
  async function walk(directory) {
    for (const item of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, item.name)
      if (item.isDirectory()) await walk(path)
      else if (/\.(vue|js)$/.test(item.name)) {
        const source = await readFile(path, 'utf8')
        for (const match of source.matchAll(/\b(?:\$t|t)\(['"]([^'"]+)['"]/g)) {
          for (const locale of ['en-US', 'zh-CN']) assert.equal(typeof resolveMessage(registry.messages[locale], match[1]), 'string', `${path}:${locale}:${match[1]}`)
        }
      }
    }
  }
  await walk(join(root, 'src/app/plan'))
})


test('current host and Docker grant shapes never gain pages from enabled modules', () => {
  for (const [configuration, expected] of [
    [env(['plan.list', 'performance.list', 'system.user'], ['plan.list', 'performance.list']), {
      supervisor: ['plan.list', 'performance.list', 'system.user'], operator: ['plan.list', 'performance.list']
    }],
    [env(), { supervisor: [], operator: [] }]
  ]) {
    const grants = parseRolePageAccess(configuration, registry)
    for (const role of ['supervisor', 'operator', 'unknown']) {
      const provider = { isAdmin: false, hasPageAccess: id => (grants[role] || []).includes(id) }
      assert.deepEqual(registry.routeRecords.filter(route => canAccessRoute(route, provider))
        .map(route => route.meta.pageId), expected[role] || [])
      assert.deepEqual(accessibleNavigation(registry, provider).flatMap(group => group.children)
        .map(leaf => leaf.route.meta.pageId), expected[role] || [])
      assert.equal(defaultAuthenticatedPath(registry, provider), (expected[role] || []).length ? '/plan/list' : '/login')
    }
  }
})

test('public new-page grants align menu, route and default; parameter details stay hidden', () => {
  for (const pageId of ['performance.list',
    'monitor.temperature', 'monitor.energy', 'monitor.drive', 'monitor.cleaning', 'equipment.production-parameters',
    'equipment.drive', 'equipment.temperature', 'equipment.cleaning', 'quality.list', 'quality.spc', 'maintenance.log',
    'quality.control']) {
    const grants = parseRolePageAccess(env([pageId], [pageId]), registry)
    const route = registry.routeRecords.find(route => route.meta.pageId === pageId)
    for (const role of ['supervisor', 'operator']) {
      const provider = { isAdmin: false, hasPageAccess: id => grants[role].includes(id) }
      assert.deepEqual(registry.routeRecords.filter(record => canAccessRoute(record, provider))
        .map(record => record.meta.pageId), [pageId])
      const leaves = accessibleNavigation(registry, provider).flatMap(group => group.children)
      const hidden = route.path.includes(':id')
      assert.deepEqual(leaves.map(leaf => leaf.route.meta.pageId), hidden ? [] : [pageId])
      assert.equal(defaultAuthenticatedPath(registry, provider), hidden ? '/login' : route.path)
    }
    const denied = { isAdmin: false, hasPageAccess: () => false }
    assert.equal(canAccessRoute(route, denied), false)
    assert.deepEqual(accessibleNavigation(registry, denied), [])
    assert.equal(defaultAuthenticatedPath(registry, denied), '/login')
  }
})

test('action grants follow the authenticated session independently from cached page access', async () => {
  const saved = new Map([['token', 'old'], ['userInfo', JSON.stringify({ role: 'supervisor', capabilities: ['plan.write'] })]])
  const storage = {
    getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key)
  }
  const source = await readFile(join(root, 'src/store/user.ts'), 'utf8')
  const createStore = new Function('defineStore', 'ref', 'computed', 'localStorage', 'ROLE_PAGE_ACCESS',
    'getCurrentUser', 'loginApi', 'logoutApi', javascript(source).replace(/^import .*$/gm, '').replace('export const useUserStore =', 'return'))
  const user = { role: 'supervisor', capabilities: ['plan.write'] }
  let current = user
  const store = createStore(defineStore, ref, computed, storage, { supervisor: ['plan.list'] },
    async () => current, async () => ({ user, access_token: 'new' }), async () => {})(createPinia())
  assert.equal(store.hasCapability('plan.write'), false)
  await store.refreshSession()
  assert.equal(store.hasCapability('plan.write'), true)
  assert.equal(store.hasCapability('plan.read'), false)
  current = { role: 'supervisor' }
  await store.refreshSession()
  assert.equal(store.hasCapability('plan.write'), false)
  assert.equal(store.hasPageAccess('plan.list'), true)
  await store.login({})
  assert.equal(store.hasCapability('plan.write'), true)
  let finish
  current = new Promise(resolve => { finish = resolve })
  const pending = store.refreshSession()
  await store.logout()
  finish(user)
  await pending
  assert.equal(store.hasCapability('plan.write'), false)
  assert.equal(saved.size, 0)
})
