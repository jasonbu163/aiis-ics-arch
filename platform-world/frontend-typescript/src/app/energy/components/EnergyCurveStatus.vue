<!-- 曲线卡头逐表读数与用量，支持悬停查看和点按固定。 -->
<template>
  <a-popover trigger="click" placement="bottomRight" role="dialog" :aria-label="tr('statusDetails')" :open="open" overlay-class-name="energy-curve-status-popper">
    <template #content>
      <div ref="details" class="energy-status-details" :class="{ 'energy-status-details--multiple': multiple }"
        :tabindex="multiple ? 0 : undefined" @pointerenter="showPreview" @pointerleave="leavePreview">
        <strong>{{ tr('statusDetails') }}</strong>
        <div v-for="row in rows" :key="row.key">
          <h4 v-if="multiple">{{ row.label }}</h4>
          <dl>
            <div v-if="metricTitle"><dt>{{ tr('metric') }}</dt><dd>{{ metricTitle }}</dd></div>
            <div><dt>{{ readingLabel }}</dt><dd>{{ row.reading }}</dd></div>
            <div><dt>{{ tr('sampledAt') }}</dt><dd>{{ row.sampledAt }}</dd></div>
            <div><dt>{{ tr('usage') }}</dt><dd>{{ row.usage }}</dd></div>
            <div><dt>{{ tr('statisticsState') }}</dt><dd>{{ row.state }}</dd></div>
          </dl>
        </div>
      </div>
    </template>
    <button ref="trigger" type="button" class="card-status-pill energy-status-trigger"
      :class="{ 'energy-status-warning': warning }" :aria-expanded="open"
      @pointerenter="showPreview" @pointerleave="leavePreview" @click="togglePinned">
      {{ label }}
      <span aria-hidden="true" class="pw-icon"><ArrowDown /></span>
    </button>
  </a-popover>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { DownOutlined as ArrowDown } from '@ant-design/icons-vue'
import { formatShanghaiDateTime } from '@/utils/date'

const props = defineProps({
  entries: { type: Array as import('vue').PropType<{
    meterId?: string; metricKey?: string; label?: string; summary?: import('../types').Summary | null; decimals?: number
  }[]>, required: true },
  history: { type: Boolean, default: false },
  meterCount: { type: Number, default: 1 },
  metricTitle: { type: String, default: '' }
})
const { t, locale } = useI18n()
const tr = (key: string, params?: Record<string, unknown>) => t(`energy.observation.${key}`, params ?? {})
const readingLabel = computed(() => tr(props.history ? 'historyLastReading' : 'latestReading'))
const multiple = computed(() => props.meterCount > 1)
const rows = computed(() => props.entries.map(({ meterId, metricKey, label, summary, decimals }) => {
  const result = summary ? tr(`result.${summary.state}`) : tr('noMatchingSamples')
  const readingIssue = summary && summary.latestState !== 'known' ? tr(`latestState.${summary.latestState}`) : ''
  const reason = summary?.reason ? tr(`reason.${summary.reason}`) : ''
  return {
    key: JSON.stringify([meterId, metricKey]), label,
    reading: value(summary?.latest, summary?.unit, decimals),
    sampledAt: formatShanghaiDateTime(summary?.latestObservedAt) || '—',
    usage: value(summary?.amount, summary?.unit, decimals),
    state: [...new Set([result, reason, readingIssue].filter(Boolean))].join(' · '),
    warning: !!readingIssue || (summary?.state === 'incomplete' && summary.reason !== 'insufficient_samples'),
    warningLabel: reason || readingIssue || result
  }
}))
const warning = computed(() => !multiple.value && rows.value[0].warning)
const label = computed(() => {
  if (multiple.value) return tr('statusDetails')
  return warning.value ? rows.value[0].warningLabel
    : tr('statusReading', { label: readingLabel.value, value: rows.value[0].reading })
})
const trigger = ref<HTMLElement | null>(null), details = ref<HTMLElement | null>(null)
const preview = ref(false), pinned = ref(false)
const open = computed(() => pinned.value || preview.value)
let leaveTimer: ReturnType<typeof setTimeout> | undefined

function value(amount?: number | null, unit?: string, decimals?: number) {
  if (amount == null) return '—'
  const options = Number.isInteger(decimals)
    ? { minimumFractionDigits: decimals, maximumFractionDigits: decimals }
    : { maximumSignificantDigits: 21 }
  const display = new Intl.NumberFormat(locale.value, options).format(amount)
  return unit ? `${display} ${unit}` : display
}
function showPreview(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  clearTimeout(leaveTimer)
  preview.value = true
}
function leavePreview(event: PointerEvent) {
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
function closeOutside(event: Event) {
  if (!(event.target instanceof Node)) return
  if (open.value && !trigger.value?.contains(event.target) && !details.value?.contains(event.target)) close()
}
function closeOnEscape(event: KeyboardEvent) {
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
.energy-status-trigger[aria-expanded="true"] .pw-icon { transform: rotate(180deg); }
.energy-status-warning {
  border-color: color-mix(in srgb, var(--warning) 30%, transparent);
  background: color-mix(in srgb, var(--warning) 12%, var(--card-bg));
  color: color-mix(in srgb, var(--warning) 63%, var(--text-primary));
}
.energy-status-warning::before { background: var(--warning); }
.energy-status-details { padding: 10px 12px; min-width: 215px; max-width: min(300px, calc(100vw - 40px)); }
.energy-status-details--multiple {
  width: min(390px, calc(100vw - 40px));
  max-width: none;
  max-height: min(480px, 52dvh);
  overflow-y: auto;
}
.energy-status-details strong { color: var(--text-secondary); font-size: 12px; }
.energy-status-details h4 { margin: 12px 0 0; color: var(--text-primary); font-size: 13px; overflow-wrap: anywhere; }
.energy-status-details dl { margin: 5px 0 0; }
.energy-status-details dl > div {
  display: flex; justify-content: space-between; gap: 6px 12px; flex-wrap: wrap;
  padding: 5px 0; border-top: 1px solid var(--border-secondary);
}
.energy-status-details dt { color: var(--text-secondary); }
.energy-status-details dd { margin: 0; color: var(--text-primary); font-variant-numeric: tabular-nums; }
.energy-status-details--multiple dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 12px; }
.energy-status-details--multiple dl > div { display: block; padding: 4px 0; }
.energy-status-details--multiple dd { overflow-wrap: anywhere; }
</style>
