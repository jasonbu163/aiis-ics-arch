// 维护操作只由 Python 实现，快捷入口不加载站点或运行部署器。
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cwd = new URL('../backend-python/', import.meta.url)
const python = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
if (!existsSync(new URL(python, cwd))) {
  console.error('Prepare backend-python/.venv first.')
  process.exitCode = 2
} else {
  const result = spawnSync('uv', ['run', '--offline', '--no-sync', '--no-python-downloads',
    'python', 'scripts/maintenance/db.py', ...process.argv.slice(2)],
  { cwd: fileURLToPath(cwd), stdio: 'inherit' })
  if (result.error) console.error('Check uv and the backend environment.')
  process.exitCode = result.status ?? 127
}
