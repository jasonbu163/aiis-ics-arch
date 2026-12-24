// 仅使用临时选择文件和工程内的真实页面 Registry，不读取用户配置。
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { localBusiness } from '../scripts/local-business.mjs'

test('native local selector validates Registry grants and rejects overrides', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'pw-local-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const root = join(temp, 'platform-world', 'frontend-javascript')
  mkdirSync(root, { recursive: true })
  const select = () => localBusiness(root, 'development')
  assert.equal(await select(), undefined)
  cpSync(new URL('../src', import.meta.url), join(root, 'src'), { recursive: true })
  writeFileSync(join(root, 'package.json'), '{"type":"module"}')
  const file = join(root, '.local-business.json')
  const valid = { supervisor: ['plan.list'], operator: [], schedulingAdopted: false }
  for (const patch of [{ operator: ['performance.list'] }, { supervisor: ['unknown.page'] },
    { schedulingAdopted: 'true' }, { target: 'other' }]) {
    writeFileSync(file, JSON.stringify({ ...valid, ...patch }))
    await assert.rejects(select, /Invalid/)
  }
  writeFileSync(file, JSON.stringify(valid))
  const { server, plugin } = await select()
  const config = { root: root.replaceAll('\\', '/'), server, env: {} }
  plugin.configResolved(config)
  assert.equal(config.env.VITE_API_BASE_URL, '/api/v1')
  assert.equal(config.env.VITE_FRONTEND_MOCK_ENABLED, 'false')
  assert.throws(() => plugin.configResolved({ ...config, env: {}, server: { ...server, open: true } }))
  await assert.rejects(localBusiness(root, 'production'), /development mode/)
})
