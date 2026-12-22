import * as apiTypes from '../../src/types/api.ts'
import axios from 'axios'
import { javascript } from '../typescript.mjs'
/** 验证表单错误的稳定身份、原生控件关联和最小滚动定位。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import * as vue from 'vue'
import { compileScript, parse } from 'vue/compiler-sfc'
import { curveIssue, curveIssues } from '../../src/app/energy/components/energyCurveGroups.ts'
import { nearestErrorScroll, usePwFormErrorFocus, vPwErrorControl } from '../../src/components/common/usePwFormErrorFocus.ts'

test('visible errors preserve the offset, and overflow moves only to the visible edge', () => {
  assert.equal(nearestErrorScroll(40, 60, 20, 100), 0)
  assert.equal(nearestErrorScroll(10, 54, 20, 100), -10)
  assert.equal(nearestErrorScroll(50, 120, 20, 100), 20)
  assert.equal(nearestErrorScroll(50, 200, 20, 100), 30)
})

test('first error uses current DOM order and focuses the edit control with no page scrolling', async () => {
  const issues = vue.ref([
    { key: 'item:last', label: 'Last', message: 'Missing last' },
    { key: 'item:first', label: 'First', message: 'Missing first' }
  ])
  const { errorRoot, field, control, locate } = usePwFormErrorFocus(issues)
  const focused = []
  const inner = { scrollTop: 100, clientTop: 0, clientHeight: 100, scrollHeight: 950,
    getBoundingClientRect: () => ({ top: 20 }) }
  const outer = { scrollTop: 10 }
  const pane = {}
  inner.parentElement = pane
  const target = (key, top, bottom) => ({
    parentElement: inner, dataset: { pwErrorTarget: key },
    getBoundingClientRect: () => ({ top, bottom }),
    querySelectorAll: () => [{ getClientRects: () => [1], closest: () => null, focus: options => focused.push([key, options]) }]
  })
  const previous = globalThis.getComputedStyle
  globalThis.getComputedStyle = () => ({ overflowY: 'auto' })
  try {
    errorRoot.value = { closest: () => pane, querySelectorAll: () => [
      target('item:first', 25, 85), target('item:last', 130, 145)
    ] }
    assert.equal(field('item:first').extra.props.id, control('item:first')['aria-describedby'])
    await locate()
    assert.equal(inner.scrollTop, 100)
    assert.equal(outer.scrollTop, 10)
    assert.deepEqual(focused, [['item:first', { preventScroll: true }]])
    issues.value = issues.value.filter(issue => issue.key !== 'item:first')
    assert.deepEqual(control('item:first'), {})
    await locate()
    assert.equal(inner.scrollTop, 125)
    assert.equal(outer.scrollTop, 10)
    await locate('item:first')
    assert.equal(focused.length, 2)
    assert.deepEqual(focused.at(-1), ['item:last', { preventScroll: true }])
  } finally {
    if (previous) globalThis.getComputedStyle = previous
    else delete globalThis.getComputedStyle
  }
})

test('composite input keeps its original description when the field error clears', () => {
  const attrs = new Map([['aria-describedby', 'baseline-help']])
  const input = {
    getAttribute: key => attrs.get(key),
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: key => attrs.delete(key)
  }
  const container = { matches: () => false, querySelector: () => input }
  vPwErrorControl.updated(container, { value: { 'aria-describedby': 'save-help' } })
  assert.equal(attrs.get('aria-describedby'), 'baseline-help save-help')
  assert.equal(attrs.get('aria-invalid'), 'true')
  vPwErrorControl.updated(container, { value: {} })
  assert.equal(attrs.get('aria-describedby'), 'baseline-help')
  assert.equal(attrs.has('aria-invalid'), false)
})

test('curve feedback identifies the current duplicate and invalid rows with the original priority', () => {
  const good = { meterId: 'a', metricKey: 'energy', valueType: 'number', enabled: true }
  const bad = { meterId: 'b', metricKey: 'not-in-group', enabled: true }
  assert.equal(curveIssue([good, bad, { ...good }], [good]), 'duplicateMetric')
  assert.deepEqual(curveIssues([good, bad, { ...good }], [good]), [
    { reason: 'duplicateMetric', index: 2 },
    { reason: 'invalidMetrics', index: 1 }
  ])
  assert.deepEqual(curveIssues([bad, good], [good]), [{ reason: 'invalidMetrics', index: 0 }])
  assert.equal(curveIssue([good], [good]), '')
})


test('late maintenance validation stays with submitted values and other field errors survive a correction', async () => {
  const source = await readFile(new URL('../../src/app/maintenance/views/FieldsPage.vue', import.meta.url), 'utf8')
  const { descriptor } = parse(source)
  const script = javascript(compileScript(descriptor, { id: 'maintenance-field-save' }).content)
    .replace(/^import\s+(.+?)\s+from\s+['"](.+?)['"];?$/gm, (_line, binding, name) => {
      const dependency = name.startsWith('ant-design-vue/es/') ? '{}' : `deps[${JSON.stringify(name)}]`
      return binding.split(/,\s*(?=\{)/).map(part => `const ${part.replace(/\bas\b/g, ':')} = ${dependency}`).join('\n')
    })
    .replace('export default', 'return')
  assert.match(descriptor.template.content, /<Form id="maintenance-field-form" :disabled="saving"/)
  const writes = []
  let reject
  const deps = {
    '@/types/api': apiTypes, axios,
    vue: { ...vue, onMounted() {}, onBeforeUnmount() {} },
    'vue-i18n': { useI18n: () => ({ t: key => key, locale: vue.ref('zh-CN') }) },
    '@/components/common/usePwFormErrorFocus': { usePwFormErrorFocus, vPwErrorControl },
    '@/components/common/PwFormErrorSummary.vue': {}, '@/components/common/BaseCard.vue': {}, '@/components/common/PwListCard.vue': {},
    '@/utils/tableColumnWidths': { useTableColumnWidths: () => ({}) },
    './fieldsAntTheme': { useFieldsAntTheme: () => ({ popupHost: vue.ref({}) }) },
    '../records': {},
    '../api/records': {
      readFieldDefinitions: async () => ({ fields: [] }),
      saveFieldDefinitions: (kind, fields) => {
        writes.push({ kind, fields: structuredClone(fields) })
        if (writes.length > 1) return Promise.resolve({ fields })
        return new Promise((_resolve, fail) => { reject = fail })
      }
    }
  }
  const scope = vue.effectScope()
  try {
    const component = new Function('deps', script)(deps)
    const state = scope.run(() => component.setup({}, { expose() {} }))
    await vue.nextTick()
    state.open({ currentTarget: null })
    Object.assign(state.draft.value, { fieldKey: 'sample', labelZh: '原始', labelEn: 'Original', sortOrder: 5 })
    const pending = state.submit()
    assert.equal(state.saving.value, true)
    await state.submit()
    assert.equal(writes.length, 1)
    // 模拟同一表单的值在请求等待期间被外部更新，禁止将旧值的失败附到新值。
    state.draft.value.labelZh = '已修正'
    const detail = ['sortOrder', 'labelEn', 'labelZh', 'labelEn'].map(key => ({ loc: ['body', 'fields', 0, key] }))
    reject({ response: { status: 422, data: { detail } } })
    await pending
    assert.equal(state.saving.value, false)
    assert.equal(state.dialog.value, true)
    assert.equal(writes[0].fields[0].labelZh, '原始')
    assert.deepEqual(state.issues.value.map(issue => issue.key), ['label-en', 'order'])
    state.draft.value.labelEn = 'Updated'
    assert.deepEqual(state.issues.value.map(issue => issue.key), ['order'])
    state.draft.value.sortOrder = 6
    await state.submit()
    assert.equal(state.dialog.value, false)
    assert.equal(writes.length, 2)
    assert.equal(writes[1].fields[0].labelZh, '已修正')
    assert.equal(writes[1].fields[0].sortOrder, 6)
  } finally {
    scope.stop()
  }
})
