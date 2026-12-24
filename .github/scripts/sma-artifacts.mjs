// SMA 试包：各原生作业封存一个包，汇总作业只读文件并复算。
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { copyFileSync, constants, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const targets = {
  'windows-x64': ['exe', 'nsis', 'x86_64-pc-windows-msvc', 'win32', 'x64'],
  'macos-arm64': ['dmg', 'dmg', 'aarch64-apple-darwin', 'darwin', 'arm64'],
  'linux-x64': ['deb', 'deb', 'x86_64-unknown-linux-gnu', 'linux', 'x64']
}
const version = '0.1.0'
const app = 'com.aiis.aw.semanticmappingagent'
function directory(path, entries) {
  assert(lstatSync(path).isDirectory(), path)
  assert.deepEqual(readdirSync(path).sort(), entries.sort())
}
function file(path) {
  const stat = lstatSync(path)
  assert(stat.isFile() && stat.nlink === 1 && stat.size > 0, path)
  return readFileSync(path)
}
function identity(sha, batch, platform) {
  assert.match(sha, /^[0-9a-f]{40}$/)
  assert.match(batch, /^[1-9]\d*-[1-9]\d*$/)
  assert(Object.hasOwn(targets, platform))
  const [ext, format, target] = targets[platform]
  const name = 'sma-test-' + sha + '-' + batch + '-' + platform
  return { app, version, sha, batch, platform, format, target, name, file: name + '.' + ext }
}
function record(id, bytes, evidence) {
  const { runner, tools, command, checks, signature } = evidence
  for (const text of [runner, tools, command, checks, signature]) assert.equal(typeof text === 'string' && !!text.trim(), true)
  assert.equal(command, 'pnpm tauri build --ci --no-sign --target ' + id.target + ' --bundles ' + id.format +
    (id.format === 'nsis' ? ' --config webview.json' : '') + ' -- --locked')
  return { ...id, runner, tools, command, checks, signature, features: 'default', runtimeVersion: 'pending-C',
    bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}
function write(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
}
export function stage(sha, batch, platform, evidence) {
  const id = identity(sha, batch, platform)
  directory('payload', ['package.' + targets[platform][0]])
  const source = join('payload', 'package.' + targets[platform][0])
  const data = record(id, file(source), evidence)
  mkdirSync(id.name)
  copyFileSync(source, join(id.name, id.file), constants.COPYFILE_EXCL)
  write(join(id.name, 'record.json'), data)
}
export function collect(sha, batch) {
  const ids = Object.keys(targets).map(p => identity(sha, batch, p))
  directory('incoming', ids.map(id => id.name))
  const packages = ids.map(id => {
    const dir = join('incoming', id.name)
    directory(dir, [id.file, 'record.json'])
    const data = JSON.parse(file(join(dir, 'record.json')))
    assert.deepEqual(data, record(id, file(join(dir, id.file)), data))
    return data
  })
  mkdirSync('summary')
  writeFileSync('summary/SHA256SUMS.txt', packages.map(p => p.sha256 + '  ' + p.file + '\n').join(''), { flag: 'wx' })
  write('summary/manifest.json', { purpose: 'SMA test only', sha, batch, versionSource: 'tauri.conf.json + Cargo.toml + package.json',
    verification: 'native package checks only', offline: 'pending-C', packages })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GITHUB_SHA: sha, BATCH: batch, PLATFORM: platform, RUNNER_OS, RUNNER_ARCH, ImageOS, ImageVersion,
    TOOLS: tools, COMMAND: command, CHECKS: checks, SIGNATURE: signature } = process.env
  if (process.argv[2] === 'collect') collect(sha, batch)
  else if (process.argv[2] === 'stage') {
    assert.deepEqual(targets[platform].slice(3), [process.platform, process.arch])
    stage(sha, batch, platform, { runner: [RUNNER_OS, RUNNER_ARCH, ImageOS, ImageVersion].join(' '), tools, command, checks, signature })
  } else console.log('Usage: node sma-artifacts.mjs stage|collect (workflow environment)')
}
