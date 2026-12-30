// 只运行假 uv。不给测试进程传入真实站点变量。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'

const root = resolve(import.meta.dirname, '..')
const uv = ['run', '--offline', '--no-sync', '--no-python-downloads', 'python', 'scripts/maintenance/db.py']

test('PowerShell forwards the same command and restores location', () => {
  const source = readFileSync(join(root, 'db.ps1'), 'utf8')
  for (const token of ['$PSScriptRoot', '../backend-python', 'uv ' + uv.join(' ') + ' @args',
    'exit $LASTEXITCODE', 'Pop-Location', '.venv/Scripts/python.exe']) assert.ok(source.includes(token))
})

test('sh and node forward actions from another cwd and fail closed without environment or uv',
  { skip: process.platform === 'win32' }, t => {
    const parent = resolve(root, '../../.local/ARCH-PW-036/dev')
    mkdirSync(parent, { recursive: true })
    const local = mkdtempSync(join(parent, 'entry-'))
    t.after(() => rmSync(local, { recursive: true, force: true }))
    const deploy = join(local, 'deployment')
    const backend = join(local, 'backend-python')
    mkdirSync(deploy)
    mkdirSync(join(backend, '.venv/bin'), { recursive: true })
    for (const name of ['db.mjs', 'db.sh']) copyFileSync(join(root, name), join(deploy, name))
    const run = (bin, file, args = []) => spawnSync(bin, [join(deploy, file), ...args],
      { cwd: local, env: { PATH: local + ':/usr/bin:/bin' }, encoding: 'utf8' })
    const entries = [['/bin/sh', 'db.sh'], [process.execPath, 'db.mjs']]

    writeFileSync(join(local, 'uv'), '#!/bin/sh\npwd\nprintf "%s\\n" "$@"\nexit 37\n', { mode: 0o700 })
    for (const entry of entries) assert.equal(run(...entry).status, 2)
    writeFileSync(join(backend, '.venv/bin/python'), '', { mode: 0o700 })
    rmSync(join(local, "uv"))
    for (const entry of entries) assert.equal(run(...entry).status, 127)
    writeFileSync(join(local, "uv"), '#!/bin/sh\npwd\nprintf "%s\\n" "$@"\nexit 37\n', { mode: 0o700 })
    for (const entry of entries) {
      for (const args of [[], ['help'], ['status'], ['init'], ['upgrade'], ['bootstrap-users'], ['invalid arg']]) {
        const result = run(...entry, args)
        assert.equal(result.status, 37)
        assert.deepEqual(result.stdout.trim().split('\n'), [backend, ...uv, ...args])
      }
    }
  })
