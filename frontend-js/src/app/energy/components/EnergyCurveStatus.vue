<!-- 曲线卡头读数与统计状态，支持悬停查看和点按固定。 -->
<template>
  <el-tooltip :visible="open" trigger="click" placement="bottom-end" effect="light" role="dialog" :aria-label="tr('statusDetails')"
    :persistent="false" popper-class="energy-curve-status-popper">
    <template #content>
      <div ref="details" class="energy-status-details" @pointerenter="showPreview" @pointerleave="leavePreview">
        <strong>{{ tr('statusDetails') }}</strong>
        <dl>
          <div v-if="metricTitle"><dt>{{ tr('metric') }}</dt><dd>{{ metricTitle }}</dd></div>
          <div><dt>{{ readingLabel }}</dt><dd>{{ value(summary.latest) }}</dd></div>
          <div><dt>{{ tr('sampledAt') }}</dt><dd>{{ formatShanghaiDateTime(summary.latestObservedAt) || '—' }}</dd></div>
          <div><dt>{{ tr('usage') }}</dt><dd>{{ value(summary.amount) }}</dd></div>
          <div><dt>{{ tr('statisticsState') }}</dt><dd>{{ detailsLabel }}</dd></div>
        </dl>
      </div>
    </template>
    <button ref="trigger" type="button" class="card-status-pill energy-status-trigger"
      :class="{ 'energy-status-warning': warning }" :aria-expanded="open"
      @pointerenter="showPreview" @pointerleave="leavePreview" @click="togglePinned">
      {{ label }}
      <el-icon aria-hidden="true"><ArrowDown /></el-icon>
    </button>
  </el-tooltip>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowDown } from '@element-plus/icons-vue'
import { formatShanghaiDateTime } from '@/utils/date'

const props = defineProps({
  summary: { type: Object, required: true },
  history: { type: Boolean, default: false },
  decimals: { type: Number, default: undefined },
  metricTitle: { type: String, default: '' }
})
const { t, locale } = useI18n()
const tr = (key, params) => t(`energy.observation.${key}`, params)
const readingLabel = computed(() => tr(props.history ? 'historyLastReading' : 'latestReading'))
const readingIssue = computed(() => props.summary.latestState !== 'known'
  ? tr(`latestState.${props.summary.latestState}`) : '')
const reason = computed(() => props.summary.reason ? tr(`reason.${props.summary.reason}`) : '')
const warning = computed(() => !!readingIssue.value ||
  (props.summary.state === 'incomplete' && props.summary.reason !== 'insufficient_samples'))
const label = computed(() => warning.value
  ? reason.value || readingIssue.value || tr(`result.${props.summary.state}`)
  : tr('statusReading', { label: readingLabel.value, value: value(props.summary.latest) }))
const detailsLabel = computed(() => [...new Set([
  tr(`result.${props.summary.state}`), reason.value, readingIssue.value
].filter(Boolean))].join(' · '))
const trigger = ref(null), details = ref(null)
const preview = ref(false), pinned = ref(false)
const open = computed(() => pinned.value || preview.value)
let leaveTimer

function value(amount) {
  if (amount == null) return '—'
  const decimals = props.decimals
  const options = Number.isInteger(decimals)
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : { maximumSignificantDigits: 21 }
  const display = new Intl.NumberFormat(locale.value, options).format(amount)
  return props.summary.unit ? `${display} ${props.summary.unit}` : display
}
function showPreview(event) {
  if (event.pointerType !== 'mouse') return
  clearTimeout(leaveTimer)
  preview.value = true
}
function leavePreview(event) {
  if (event.pointerType !== 'mouse' || pinned.value) return
  clearTimeout(leaveTimer)
  leaveTimer = setTimeout(() => { preview.value = false }, 200)
}
function close() {
  clearTimeout(leaveTimer)
  preview.value = false
  pinned.value = false
}
function togglePinned() {
  if (pinned.value) close()
  else {
    clearTimeout(leaveTimer)
    pinned.value = true
  }
}
function closeOutside(event) {
  if (open.value && !trigger.value?.contains(event.target) && !details.value?.contains(event.target)) close()
}
function closeOnEscape(event) {
  if (event.key !== 'Escape' || !open.value) return
  const inDetails = details.value?.contains(document.activeElement)
  close()
  if (inDetails) trigger.value?.focus()
}
onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('keydown', closeOnEscape)
})
onBeforeUnmount(() => {
  clearTimeout(leaveTimer)
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('keydown', closeOnEscape)
})
</script>

<style scoped>
.energy-status-trigger { cursor: pointer; font-family: inherit; text-align: start; }
.energy-status-trigger[aria-expanded="true"] .el-icon { transform: rotate(180deg); }
.energy-status-warning {
  border-color: color-mix(in srgb, var(--warning) 30%, transparent);
  background: color-mix(in srgb, var(--warning) 12%, var(--card-bg));
  color: color-mix(in srgb, var(--warning) 63%, var(--text-primary));
}
.energy-status-warning::before { background: var(--warning); }
.energy-status-details { padding: 10px 12px; min-width: 215px; max-width: min(300px, calc(100vw - 40px)); }
.energy-status-details strong { color: var(--text-secondary); font-size: 12px; }
.energy-status-details dl { margin: 5px 0 0; }
.energy-status-details dl > div {
  display: flex; justify-content: space-between; gap: 6px 12px; flex-wrap: wrap;
  padding: 5px 0; border-top: 1px solid var(--border-secondary);
}
.energy-status-details dt { color: var(--text-secondary); }
.energy-status-details dd { margin: 0; color: var(--text-primary); font-variant-numeric: tabular-nums; }
:global(.el-popper.energy-curve-status-popper) { padding: 0; }
</style>
