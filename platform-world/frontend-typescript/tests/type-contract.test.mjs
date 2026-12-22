// 编译真实 Vue 模板和 API 调用。仅接受标记行上的参数或赋值类型错误。
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'

test('strict templates and request types reject each invalid argument', () => {
  const fixture = readFileSync(new URL('type-contract/invalid.vue', import.meta.url), 'utf8')
  const expected = fixture.split('\n').flatMap((line, index) =>
    /(?:\/\/|<!--) reject/.test(line) ? [index + 1] : [])
  assert.equal(expected.length, 19)
  const cli = createRequire(import.meta.url).resolve('vue-tsc/bin/vue-tsc.js')
  const { status, stdout, stderr } = spawnSync(process.execPath, [
    cli, '--noEmit', '--pretty', 'false', '-p', 'tests/type-contract/tsconfig.json'
  ], { cwd: new URL('../', import.meta.url), encoding: 'utf8' })
  assert.equal(status, 2, stderr || stdout)
  const diagnostics = stdout.split('\n').filter(line => line.includes('error TS'))
  const actual = diagnostics.map(line => {
    const match = /^tests\/type-contract\/invalid\.vue\((\d+),\d+\): error TS(?:2322|2345):/.exec(line.replaceAll('\\', '/'))
    assert.ok(match, line)
    return Number(match[1])
  })
  assert.deepEqual(actual, expected, stdout)
})
