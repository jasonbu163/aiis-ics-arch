<!-- 共享的单节点预览及审计回执摘要，原始回执按需展开。 -->
<script setup lang="ts">
import { computed } from 'vue'
import { StatusCapsule } from '@aw-ui'
import { useI18n } from 'vue-i18n'
import { formatTestTime, type Preview, type TestResult } from '../../services/caNodeTest'

const props = defineProps<{ result?: TestResult; preview?: Preview }>()
const { t, te } = useI18n()
const key = (name: string) => 'flow-editor.' + name
const local = (name: string) => te(key(name)) ? t(key(name)) : name
const shown = computed(() => props.result ?? props.preview)
const target = computed(() => shown.value?.target)
const output = computed(() => props.result?.output)
const modeLabel = computed(() => shown.value?.mode ? local(shown.value.mode) : '—')
const origin = computed(() => {
  const record = props.result
  if (record?.version_source === 'unsaved') return t(key('newDraft'))
  if (record?.version_source === 'saved' && record.revision) return 'r' + record.revision
  if (record?.version_source === 'based_on_revision' && record.revision) {
    return t(key('basedOnRevision'), { revision: 'r' + record.revision })
  }
  return t(key('sourceUnrecorded'))
})
const replyCode = computed(() => typeof output.value?.status === 'number' ? output.value.status : undefined)
const outcomeLabel = computed(() => {
  if (!props.result) return ''
  if (replyCode.value !== undefined) return 'HTTP ' + replyCode.value
  if (props.result.status === 'completed' && typeof output.value?.type === 'string' && output.value.value !== undefined) return t(key('readComplete'))
  return local(props.result.status)
})
const tone = computed(() => {
  if (replyCode.value !== undefined) return replyCode.value >= 200 && replyCode.value < 300 ? 'success' : 'warning'
  if (props.result?.status === 'completed') return 'success'
  if (props.result?.status === 'failed' || props.result?.status === 'failed_before_send') return 'danger'
  return 'warning'
})
const inputValues = computed(() => Object.entries(shown.value?.inputs ?? {}))
const sample = computed(() => {
  if (props.preview?.sample) return props.preview.sample
  if (props.result?.mode === 'simulate' && typeof output.value?.type === 'string' && output.value.value !== undefined) {
    return { type: output.value.type, value: output.value.value }
  }
})
const httpQuery = computed(() => {
  if (typeof target.value?.query !== 'object' || !target.value.query) return ''
  const entries = Object.entries(target.value.query).map(([name,value]) => [name, String(value)])
  const query = new URLSearchParams(entries).toString()
  return query ? '?' + query : ''
})
const targetText = computed(() => {
  const binding = target.value
  if (typeof binding?.url === 'string' && typeof binding.method === 'string') return binding.method + ' ' + binding.url + httpQuery.value
  if (typeof binding?.db === 'number') {
    const byte = String(binding.byte ?? '—') + (typeof binding.bit === 'number' ? '.' + binding.bit : '')
    return [binding.resource, binding.point, 'DB' + binding.db, t(key('address')) + ' ' + byte, binding.type].filter(Boolean).join(' · ')
  }
  return '—'
})
const plcConnection = computed(() => {
  const connection = target.value?.connection
  if (!connection || typeof connection !== 'object') return
  const point = connection as Record<string,unknown>
  return typeof point.host==='string' ? `${point.host}:${point.port} · ${point.rack}/${point.slot}` : undefined
})
const responseSummary = computed(() => {
  if (output.value?.response === undefined || output.value.response === null) return '—'
  const formatted = JSON.stringify(output.value.response)
  return formatted.length > 160 ? formatted.slice(0, 160) + '…' : formatted
})
</script>

<template>
  <section v-if="shown" class="ffs-test-summary ca-fields" :aria-label="t(key(result?'testResult':'previewTarget'))" aria-live="polite">
    <div class="ca-bar">
      <strong>{{t(key(result?'testResult':'previewTarget'))}}</strong>
      <StatusCapsule v-if="result" :label="outcomeLabel" :tone="tone" />
    </div>
    <dl class="ffs-result-fields">
      <template v-if="result">
        <dt>{{t(key('flowId'))}}</dt><dd><code>{{ result.flow_id || '—' }}</code></dd>
        <dt>{{t(key('revision'))}}</dt><dd>{{origin}}</dd>
        <dt>{{t(key('nodeId'))}}</dt><dd><code>{{result.node_id || '—'}}</code></dd>
      </template>
      <dt>{{t(key('mode'))}}</dt><dd>{{modeLabel}}</dd>
      <dt>{{t(key('testTarget'))}}</dt><dd><code>{{targetText}}</code></dd>
      <template v-if="plcConnection"><dt>{{t(key('bindPlc'))}}</dt><dd><code>{{plcConnection}}</code></dd></template>
      <template v-if="Array.isArray(target?.header_names)&&target.header_names.length">
        <dt>{{t(key('headerNames'))}}</dt><dd><code>{{target.header_names.join(', ')}}</code></dd>
      </template>
      <template v-if="preview"><dt>{{t(key('timeout'))}}</dt><dd>{{preview.timeout_ms}}</dd></template>
      <dt v-if="typeof target?.body === 'object' && target.body">{{t(key('body'))}}</dt>
      <dd v-if="typeof target?.body === 'object' && target.body"><pre>{{JSON.stringify(target.body,null,2)}}</pre></dd>
      <dt>{{t(key('testInputs'))}}</dt>
      <dd>
        <ul v-if="inputValues.length">
          <li v-for="[reference,value] in inputValues" :key="reference"><code>{{reference}} · {{value.type}} = {{value.value}}</code></li>
        </ul>
        <code v-else-if="sample">{{sample.type}} = {{sample.value}}</code>
        <span v-else>—</span>
      </dd>
      <template v-if="result">
        <dt>{{t(key('status'))}}</dt><dd>{{local(result.status)}}</dd>
        <template v-if="result.error">
          <dt>{{t(key('testError'))}}</dt><dd role="status">{{local(result.error)}}</dd>
        </template>
        <dt>{{t(key('testOutput'))}}</dt>
        <dd>
          <template v-if="replyCode !== undefined">{{responseSummary}}</template>
          <template v-else-if="output?.value!==undefined"><strong>{{output.value}}</strong> · {{String(output.type??'—').toUpperCase()}}</template>
          <code v-else-if="output">{{JSON.stringify(output)}}</code>
          <span v-else>—</span>
        </dd>
        <template v-if="typeof output?.quality==='string'">
          <dt>{{t(key('quality'))}}</dt><dd>{{local(output.quality)}}</dd>
        </template>
        <dt>{{t(key('startedAt'))}}</dt><dd>{{formatTestTime(result.started_at)}}</dd>
        <dt>{{t(key('elapsed'))}}</dt><dd>{{typeof result.elapsed_ms==='number'?result.elapsed_ms+' ms':'—'}}</dd>
        <dt>{{t(key('actualIo'))}}</dt><dd>{{result.actual_io===true?t(key('ioYes')):result.actual_io===false?t(key('ioNo')):'—'}}</dd>
      </template>
    </dl>
    <p v-if="result?.status==='unknown'" class="ca-note">{{t(key('unknownExplanation'))}}</p>
    <details v-if="result"><summary>{{t(key('rawTestJson'))}}</summary><pre>{{JSON.stringify(result,null,2)}}</pre></details>
  </section>
</template>
