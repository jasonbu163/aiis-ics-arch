// 首装凭据仅在控制器内存与一次性维护进程的标准输入中传递。
import { parseEnv } from 'node:util'
import { randomBytes } from 'node:crypto'
import { check } from '../windows/common.mjs'

export function clearBootstrapShell() {
  for (const key of Object.keys(process.env)) {
    if (/^(ADMIN|SUPERVISOR|OPERATOR)_BOOTSTRAP_/i.test(key)) delete process.env[key]
  }
}

export function initialAdmin(source, dev, stat) {
  const invalid = 'Invalid initial admin input. Use unique KEY=value lines, single quotes for special characters and no escapes.'
  const parsed = parseEnv(source)
  const values = new Set()
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*#/.test(line)) continue
    if (!/^\s*(?:export\s+)?ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)\b/i.test(line)) {
      check(!/\$\{?ADMIN_BOOTSTRAP_(USERNAME|PASSWORD)/i.test(line), invalid)
      continue
    }
    const match = /^(ADMIN_BOOTSTRAP_(?:USERNAME|PASSWORD))=(?:""|'([^'"\x60\\]*)'|([^'"\x60\\#$]*))$/u.exec(line)
    check(match, invalid)
    const [, key, quoted, plain] = match
    const value = quoted ?? plain ?? ''
    check(!values.has(key) && parsed[key] === value && !/[\s\p{Cc}\p{Cf}\ufffd]/u.test(value), invalid)
    values.add(key)
  }
  for (const key of ['ADMIN_BOOTSTRAP_USERNAME','ADMIN_BOOTSTRAP_PASSWORD']) {
    check(Object.hasOwn(parsed,key) === values.has(key), invalid)
  }
  const username = parsed.ADMIN_BOOTSTRAP_USERNAME || 'admin'
  const password = parsed.ADMIN_BOOTSTRAP_PASSWORD || ''
  check(/^[a-zA-Z0-9_.-]{3,20}$/.test(username), 'Use 3-20 letters, digits, dots, underscores or hyphens for the initial username.')
  check(dev || password, 'Fill ADMIN_BOOTSTRAP_PASSWORD in this site’s compose.env before init.')
  if (password) {
    check([...password].length >= 12 && password.length <= 20 &&
      Buffer.byteLength(password) <= 72 && /[a-z]/i.test(password) && /[0-9]/.test(password),
      'Use 12-20 characters including English letters and digits for the initial password (72 UTF-8 bytes max).')
    if (stat) check(stat.isFile() && stat.nlink === 1 && (process.platform === 'win32' ||
      stat.uid === process.getuid() && !(stat.mode & 0o077)), 'Use an owner-only file (chmod 600) without links.')
  }
  return { username, password }
}

// 在导入应用前只设置当前 Python 进程。禁止 Docker 日志驱动持久化维护输出。
const script = `import json, os, runpy, sys
username, password = json.load(sys.stdin)
os.environ.update(ADMIN_BOOTSTRAP_USERNAME=username, ADMIN_BOOTSTRAP_PASSWORD=password,
    ADMIN_BOOTSTRAP_ENABLED="True", ADMIN_BOOTSTRAP_ROLE="admin", ADMIN_BOOTSTRAP_RESET_PASSWORD="False",
    SUPERVISOR_BOOTSTRAP_ENABLED="False", OPERATOR_BOOTSTRAP_ENABLED="False")
runpy.run_path("main.py", run_name="__main__")`

export function createAdmin({username,password}, save, run) {
  if (!password) {
    password = 'Aa1!' + randomBytes(8).toString('hex')
    save('initial-admin.txt', password + '\n')
  }
  const output = run(['python','-c',script,'--maintenance','bootstrap-users'], JSON.stringify([username,password]))
  const rows = output.split(/\r?\n/).filter(line => line.includes('target=admin_user'))
  check(rows.length === 1 && rows[0] === 'target=admin_user status=created username=' + username + ' role=admin',
    'Check bootstrap result')
}
