/** 确保能耗六项配置的字段帮助与两份模块翻译同步。 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const read = path => readFileSync(new URL(`../../src/app/energy/${path}`, import.meta.url), 'utf8')

const workspaces = {
  EnergySamplingGroups: 'sampling',
  EnergyMeters: 'meter',
  EnergyAdmin: 'metric',
  EnergyCurveGroups: 'curve',
  EnergyWriteSources: 'source',
  EnergyPriceItems: 'price'
}

function leaves(value, prefix) {
  return Object.entries(value).flatMap(([key, entry]) => {
    const path = `${prefix}${key}`
    if (typeof entry === 'string') {
      assert.ok(entry.trim(), `empty hint ${path}`)
      return [path]
    }
    return leaves(entry, `${path}.`)
  })
}

test('all six editors bind field help to both energy locales', () => {
  const used = []
  for (const [component, group] of Object.entries(workspaces)) {
    const modal = read(`components/${component}.vue`).match(/<a-modal[\s\S]*?<\/a-modal>/)[0]
    const form = modal.match(/<a-form[\s\S]*?<\/a-form>/)[0]
    const keys = [...form.matchAll(/help-key="([^"]+)"/g)].map(match => match[1])
    assert.ok(keys.length > 0)
    assert.ok(keys.every(key => key.startsWith(`${group}.`)))
    const labels = [...form.matchAll(/<a-form-item :label=/g)]
    const labelHelp = [...form.matchAll(/<template #tooltip><EnergyFieldHelp/g)]
    assert.equal(labelHelp.length, labels.length, `missing label help in ${component}`)
    used.push(...keys)
  }
  for (const key of ['meter.roles', 'curve.series.meter', 'curve.series.metric', 'curve.series.lineStyle', 'curve.series.enabled']) {
    assert.ok(used.includes(key), `missing help for ${key}`)
  }
  for (const locale of ['zh-CN', 'en-US']) {
    const fieldHelp = JSON.parse(read(`locales/${locale}.json`)).fieldHelp
    assert.match(fieldHelp.label, /\{label\}/)
    assert.match(fieldHelp.label, /\{hint\}/)
    assert.deepEqual(leaves(fieldHelp, '').sort(), ['label', ...used].sort())
  }
})
