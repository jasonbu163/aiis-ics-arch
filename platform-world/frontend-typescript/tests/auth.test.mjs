import { createServer as createHttpServer } from 'node:http'
// 真实 Axios 拦截器和响应处理。测试适配器只在本进程内返回合成数据。
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import axios from 'axios'
import { fileURLToPath } from 'node:url'

test('authentication, session refresh, logout and unauthorized session cleanup', async () => {
  const source = fileURLToPath(new URL('../src', import.meta.url))
  const calls = []
  const adapter = axios.defaults.adapter
  const storage = new Map()
  const identity = { id: 1, username: 'sample', name: 'Sample', role: 'operator', capabilities: [] }
  const tokens = { accessToken: 'opaque', refreshToken: 'next', user: identity }
  let status = 200
  axios.defaults.adapter = async config => {
    calls.push([config.method, config.url, config.headers.Authorization, config.data])
    return { config, status: 200, data: { code: status, message: 'fixture', data: config.url === '/auth/me' ? identity : tokens } }
  }
  globalThis.localStorage = { getItem: key => storage.get(key), removeItem: key => storage.delete(key) }
  globalThis.window = { location: { href: '/' } }
  const server = await createServer({
    configFile: false, envFile: false, resolve: { alias: { '@': source } },
    server: { middlewareMode: true, hmr: { server: createHttpServer() }, watch: null }, optimizeDeps: { noDiscovery: true }
  })
  try {
    const auth = await server.ssrLoadModule('/src/api/auth.ts')
    const credentials = { username: 'sample', password: 'fixture' }
    assert.deepEqual(await auth.login(credentials), tokens)
    assert.deepEqual(calls[0], ['post', '/auth/login', undefined, JSON.stringify(credentials)])
    storage.set('token', tokens.accessToken)
    storage.set('userInfo', JSON.stringify(identity))
    assert.deepEqual(await auth.getCurrentUser(), identity)
    assert.deepEqual(calls.at(-1), ['get', '/auth/me', 'Bearer opaque', undefined])
    await auth.refreshToken({ refreshToken: 'next' })
    assert.deepEqual(calls.at(-1), ['post', '/auth/refresh', 'Bearer opaque', '{"refreshToken":"next"}'])
    await auth.logout()
    assert.equal(calls.at(-1)[1], '/auth/logout')
    status = 403
    await assert.rejects(auth.getCurrentUser(), { code: 403 })
    assert.equal(storage.size, 2)
    status = 401
    await assert.rejects(auth.login(credentials), { code: 401 })
    assert.equal(storage.size, 2)
    await assert.rejects(auth.getCurrentUser(), { code: 401 })
    assert.equal(storage.size, 0)
    assert.equal(window.location.href, '/login')
  } finally {
    await server.close()
    axios.defaults.adapter = adapter
    delete globalThis.localStorage
    delete globalThis.window
  }
})
