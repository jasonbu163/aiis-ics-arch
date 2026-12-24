// 本机独立启动仅接受公开页面配置，不读取项目或后端环境文件。
import { lstatSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { loadRegistry } from './check-module-manifests.mjs'
import { parseRolePageAccess } from '../src/config/pageAccess.js'

const host = '127.0.0.1'
const port = 5190
const target = 'http://127.0.0.1:18108'
const prefix = '^/api/v1(?:/|[?]|$)'

export async function localBusiness(root, mode) {
  // 仅正式源码布局启用，容器挂载的工程根不消费宿主选择文件。
  if (basename(root) !== 'frontend-javascript' || basename(dirname(root)) !== 'platform-world') return
  const file = join(root, '.local-business.json')
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return
  if (mode !== 'development' || Object.keys(process.env).some(key => /^VITE_/i.test(key))) {
    throw Error('Local business requires development mode without VITE_ overrides.')
  }

  let env
  try {
    if (!stat.isFile()) throw Error()
    const raw = readFileSync(file, 'utf8')
    const { supervisor, operator, schedulingAdopted } = JSON.parse(raw)
    // 合法页面 ID 中没有冒号。限定三个键，拒绝重复键和额外配置。
    if (raw.split(':').length !== 4 || !Array.isArray(supervisor)
      || !Array.isArray(operator) || typeof schedulingAdopted !== 'boolean') throw Error()
    env = {
      VITE_SUPERVISOR_PAGE_ACCESS_JSON: JSON.stringify(supervisor),
      VITE_OPERATOR_PAGE_ACCESS_JSON: JSON.stringify(operator),
      VITE_SCHEDULING_ADOPTED: String(schedulingAdopted),
      VITE_API_BASE_URL: '/api/v1',
      VITE_FRONTEND_MOCK_ENABLED: 'false',
      VITE_LOGIN_DEMO_ACCOUNTS_ENABLED: 'false'
    }
    parseRolePageAccess(env, await loadRegistry(root))
  } catch {
    throw Error('Invalid .local-business.json or Registry page grants.')
  }

  return {
    // Vite 5 的 envFile:false 只接受程序化入口。常规文件下不可能存在 .env 子文件。
    envDir: join(root, 'vite.config.js'),
    envPrefix: [],
    server: {
      host, port, strictPort: true, open: false, cors: false,
      fs: { allow: [root] },
      proxy: { [prefix]: { target, changeOrigin: true } }
    },
    plugin: {
      name: 'pw-local-business',
      configResolved(config) {
        const server = config.server
        if (config.root !== root.replaceAll('\\', '/') || server.host !== host || server.port !== port
          || !server.strictPort || server.open !== false || server.cors || server.https
          || server.proxy[prefix]?.target !== target || Object.keys(server.proxy).length !== 1
          || Object.keys(config.env).some(key => key.startsWith('VITE_'))) {
          throw Error('Conflicting local business Vite settings.')
        }
        Object.assign(config.env, env)
      }
    }
  }
}
