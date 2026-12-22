// 设备配置数字清空后仍由 API 校验。复用真实保存分支，模拟 422 后纠正重试。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { javascript } from './typescript.mjs'

const source = readFileSync(new URL('../src/app/equipment/views/observations/admin.vue', import.meta.url), 'utf8')
const editor = javascript(source.slice(source.indexOf('function setNumber('), source.indexOf('onMounted(load)')))
const group = { groupKey: 'qa', category: 'temperature', nameZh: '温度', nameEn: 'Temp', enabled: true, sortOrder: 0 }
const card = { cardKey: 'qa', pageKey: 'temperature', titleZh: '温度', titleEn: 'Temp', enabled: true, sortOrder: 0, items: [] }
const slot = { groupKey: 'qa', target: 'latest', metricKey: 't01', enabled: true, slotNo: 1 }

for (const [mode, action, row, id] of [
  ['group', 'createMetricGroup', group],
  ['group', 'updateMetricGroup', group, 'groupKey'],
  ['card', 'createCard', card],
  ['card', 'updateCard', card, 'cardKey'],
  ['slot', 'createBinding', slot]
]) {
  test(action + ' forwards a cleared number, keeps the rejected draft and saves the correction', async () => {
    const key = mode === 'slot' ? 'slotNo' : 'sortOrder'
    const form = structuredClone(row)
    const dialog = { value: true }
    const saving = { value: false }
    const calls = []
    const rejection = Object.assign(new Error('numeric field invalid'), { response: { status: 422 } })
    const deps = {
      form, dialog, saving, mounted: false, active: { value: mode },
      mode: { value: mode }, editing: { value: Boolean(id) },
      [action]: async (...args) => {
        calls.push(structuredClone(args))
        if (args.at(-1)[key] === null) throw rejection
      }
    }
    const { save, setNumber } = Function(...Object.keys(deps), editor + '\nreturn { save, setNumber }')(...Object.values(deps))
    const expected = value => {
      const payload = { ...row, [key]: value }
      if (id) delete payload[id]
      return id ? [row[id], payload] : [payload]
    }

    setNumber(key, null)
    await assert.rejects(save(), error => error === rejection)
    assert.deepEqual(calls, [expected(null)])
    assert.deepEqual(form, { ...row, [key]: null })
    assert.equal(dialog.value, true)
    assert.equal(saving.value, false)

    setNumber(key, 2)
    await save()
    assert.deepEqual(calls, [expected(null), expected(2)])
    assert.equal(dialog.value, false)
    assert.equal(saving.value, false)
  })
}
