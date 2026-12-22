/** 实绩打印的离线合同。使用纯字符串渲染，不调用本机打印机。 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { performanceModule } from '../manifest.ts'
import { planModule } from '../../plan/manifest.ts'
import { createPerformancePrintDocument } from './print-document.ts'
import {
  createPrintPreviewSampleLabel, normalizePrintTemplate, renderPrintDocumentHtml
} from './print-template.ts'

const t = key => key

test('print template normalizes bounds without changing user input', () => {
  const input = { fontSize: 30, scale: 20, margin: { left: -1 }, paper: 'unknown' }
  const template = normalizePrintTemplate(input)
  assert.equal(template.fontSize, 18)
  assert.equal(template.scale, 70)
  assert.equal(template.margin.left, 0)
  assert.equal(template.margin.right, 10)
  assert.equal(template.paper, 'A4')
  assert.equal(input.margin.left, -1)
})

test('print documents escape dynamic data, hide disabled sections and keep label order', async () => {
  const first = { ...createPrintPreviewSampleLabel(), coilNo: '<one>' }
  const second = { ...first, coilNo: 'two&three' }
  const html = renderPrintDocumentHtml([first, second], {
    title: '<script>test</script>', sections: { quality: false }
  }, t)
  assert.doesNotMatch(html, /<script>|<one>|<table class="print-quality-table"/)
  assert.match(html, /&lt;script&gt;test&lt;\/script&gt;/)
  assert.ok(html.includes('&lt;one&gt;') && html.indexOf('&lt;one&gt;') < html.indexOf('two&amp;three'))
  assert.equal((html.match(/<article class="print-label-page"/g) ?? []).length, 2)
  assert.equal(await createPerformancePrintDocument([], {}, t), false)
})

test('retired plan linkage, standalone printing, efficiency and split workbenches remain outside active routes', () => {
  for (const module of [planModule, performanceModule]) {
    assert.deepEqual(module.routes.map(route => route.path).sort(), [
      module.name + '/list', module.name + '/local-fields', module.name + '/shared-fields'
    ])
  }
})
