// 仅使用临时合成字节，禁止接入已安装应用或现场数据。
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, renameSync, writeFileSync, readFileSync, existsSync, rmSync, symlinkSync } from 'node:fs'
import { stage, collect, targets } from './sma-artifacts.mjs'

const sha = 'a'.repeat(40), batch = '42-1'
const name = 'sma-test-' + sha + '-' + batch + '-windows-x64'
const dir = 'incoming/' + name
const pkg = dir + '/' + name + '.exe'
const meta = dir + '/record.json'
const json = path => JSON.parse(readFileSync(path))
function fixture() {
  mkdirSync('incoming')
  for (const [platform, [ext, format, triple]] of Object.entries(targets)) {
    mkdirSync('payload')
    writeFileSync('payload/package.' + ext, 'synthetic ' + platform)
    const command = 'pnpm tauri build --ci --no-sign --target ' + triple + ' --bundles ' + format +
      (ext === 'exe' ? ' --config webview.json' : '') + ' -- --locked'
    stage(sha, batch, platform, { runner: 'mock', tools: 'mock', command, checks: 'mock', signature: 'mock' })
    const id = 'sma-test-' + sha + '-' + batch + '-' + platform
    renameSync(id, 'incoming/' + id)
    rmSync('payload', { recursive: true })
  }
}
const cases = {
  valid: null,
  missing: () => rmSync(pkg),
  duplicate: () => writeFileSync(dir + '/duplicate.exe', 'mock'),
  extra: () => mkdirSync('incoming/extra'),
  empty: () => writeFileSync(pkg, ''),
  link: () => { renameSync(pkg, 'outside'); symlinkSync('../../outside', pkg) },
  tampered: () => writeFileSync(pkg, 'synthetic windows-X64'),
  conflict: () => mkdirSync('summary')
}
for (const [key, value] of Object.entries({ file: '../outside', sha: 'b'.repeat(40), batch: '42-2',
  platform: 'linux-x64', version: '1.0.0', checks: '', bytes: 1, target: 'invalid' })) {
  cases[key] = () => writeFileSync(meta, JSON.stringify({ ...json(meta), [key]: value }))
}
for (const [label, mutate] of Object.entries(cases)) {
  test(label, () => {
    const cwd = process.cwd()
    mkdirSync('.local/ARCH-REL-003', { recursive: true })
    const tmp = mkdtempSync(cwd + '/.local/ARCH-REL-003/test-')
    try {
      process.chdir(tmp)
      fixture()
      if (mutate) {
        mutate()
        assert.throws(() => collect(sha, batch))
        assert(!existsSync('summary/manifest.json'))
        return
      }
      collect(sha, batch)
      const manifest = json('summary/manifest.json')
      assert.equal(manifest.packages.length, 3)
      const sums = manifest.packages.map(p => {
        const bytes = readFileSync('incoming/' + p.name + '/' + p.file)
        const hash = createHash('sha256').update(bytes).digest('hex')
        assert.equal(p.sha256, hash)
        assert.equal(p.bytes, bytes.length)
        return hash + '  ' + p.file
      })
      assert.equal(readFileSync('summary/SHA256SUMS.txt', 'utf8'), sums.join('\n') + '\n')
      assert.throws(() => collect(sha, batch))
      assert.deepEqual(json('summary/manifest.json'), manifest)
    } finally {
      process.chdir(cwd)
      rmSync(tmp, { recursive: true })
    }
  })
}
