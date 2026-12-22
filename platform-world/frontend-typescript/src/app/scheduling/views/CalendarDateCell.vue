<!-- 日期格保留紧凑摘要，浮层展示当天全部排班。 -->
<template>
  <div v-if="adjacent" class="schedule-day is-adjacent">
    <span class="schedule-day-number">{{ dayNumber }}</span>
  </div>
  <a-popover v-else-if="latest" placement="bottomLeft" :open="open" :trigger="['hover', 'focus']"
    :mouse-enter-delay="0.3" :mouse-leave-delay="0.24" :overlay-style="overlayStyle" destroy-tooltip-on-hide
    @update:open="emit('preview', $event)">
    <template #content>
      <section :id="panelId" class="schedule-day-preview" role="region" :aria-label="dayLabel">
        <header class="schedule-day-preview-header">
          <strong>{{ date }}</strong>
          <span>{{ t('scheduling.dailyRecordCount', records.length) }}</span>
        </header>
        <ol ref="scrollArea" class="schedule-day-preview-records">
          <li v-for="(record, index) in records" :key="record.id" class="schedule-day-preview-record" :data-record-id="record.id">
            <div class="schedule-day-preview-meta">
              <strong>{{ t('scheduling.calendarRecordId', { id: record.id }) }}</strong>
              <span v-if="record.versionId != null">{{ t('scheduling.calendarVersionId', { id: record.versionId }) }}</span>
              <span v-if="index === 0" class="schedule-day-preview-latest">{{ t('scheduling.calendarLatest') }}</span>
            </div>
            <div class="schedule-day-preview-shifts">
              <span v-for="slot in record.shifts" :key="slot.shiftCode" class="schedule-calendar-slot schedule-calendar-slot-full"
                :style="shiftColor(slot.shiftCode)">{{ shiftSummary(slot) }}</span>
            </div>
          </li>
        </ol>
        <footer v-if="canOpen" class="schedule-day-preview-footer">{{ t('scheduling.calendarOpenDayHint') }}</footer>
      </section>
    </template>
    <button class="schedule-day" type="button" :data-day="date" :aria-current="today ? 'date' : undefined" :aria-label="dayLabel"
      :aria-expanded="open" :aria-controls="open ? panelId : undefined" :aria-disabled="canOpen ? undefined : 'true'"
      @click.stop="openRecords" @keydown="handlePreviewKeys">
      <span class="schedule-day-number">{{ dayNumber }}</span>
      <span class="schedule-calendar-summary">
        <span v-for="slot in latest.shifts.slice(0, visibleShifts)" :key="slot.shiftCode" class="schedule-calendar-slot"
          :style="shiftColor(slot.shiftCode)">{{ shiftSummary(slot) }}</span>
      </span>
      <span v-if="remainingShifts || remainingRecords" class="schedule-calendar-counts">
        <span v-if="remainingShifts" class="schedule-calendar-more-shifts">{{ t('scheduling.moreShifts', { count: remainingShifts }) }}</span>
        <span v-if="remainingRecords" class="schedule-calendar-more-records">{{ t('scheduling.compactMoreRecords', { count: remainingRecords }) }}</span>
      </span>
    </button>
  </a-popover>
  <button v-else class="schedule-day" type="button" :data-day="date" :aria-current="today ? 'date' : undefined"
    :aria-label="dayLabel" :disabled="!canOpen" @click.stop="openRecords">
    <span class="schedule-day-number">{{ dayNumber }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  date: { type: String, required: true },
  adjacent: { type: Boolean, default: false },
  today: { type: Boolean, default: false },
  canOpen: { type: Boolean, default: false },
  records: { type: Array as import('vue').PropType<import('../types').Entry[]>,  default: () => [] },
  open: { type: Boolean, default: false }
})
const emit = defineEmits<{ navigate: []; preview: [visible: boolean] }>()
const { t, locale } = useI18n()
const visibleShifts = 2
// 外层仅负责定位，背景、圆角和阴影交给 Ant 的内层面板。
const overlayStyle = { width: 'min(344px, calc(100vw - 24px))', background: 'transparent', boxShadow: 'none' }
const scrollArea = ref<HTMLElement | null>(null)
const latest = computed(() => props.records[0])
const remainingShifts = computed(() => Math.max(0, (latest.value?.shifts.length ?? 0) - visibleShifts))
const remainingRecords = computed(() => Math.max(0, props.records.length - 1))
const dayNumber = computed(() => Number(props.date.slice(-2)))
const panelId = computed(() => 'schedule-day-preview-' + props.date)

const shiftSummary = (slot: import('../types').ShiftSnapshot) => slot.shiftName + ' · ' + (slot.teamName ?? t('scheduling.teamUnconfirmed'))
const dayLabel = computed(() => {
  const joiner = locale.value === 'zh-CN' ? '，' : ', '
  const parts = latest.value
    ? [t('scheduling.latestSummary', { summary: latest.value.shifts.map(shiftSummary).join(joiner) })]
    : [t('scheduling.unassigned')]
  if (remainingRecords.value) parts.push(t('scheduling.moreRecords', remainingRecords.value))
  return t('scheduling.calendarDay', { date: props.date, summary: parts.join(joiner) })
})

const namedShiftHues = new Map([
  ['day', 211], ['night', 276], ['early', 153], ['middle', 39], ['service', 182]
])
const palette = [153, 211, 39, 276, 331, 182, 10]
function shiftColor(code: string) {
  let hue = namedShiftHues.get(code)
  if (hue === undefined) {
    let hash = 0
    for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    hue = palette[hash % palette.length]
  }
  return { '--schedule-shift-hue': hue }
}

function openRecords() {
  if (props.canOpen) emit('navigate')
}

function handlePreviewKeys(event: KeyboardEvent) {
  if (!props.open) return
  const area = scrollArea.value
  if (!area) return
  const increments: Record<string, number> = {
    ArrowDown: 32, ArrowUp: -32,
    PageDown: area.clientHeight, PageUp: -area.clientHeight,
    Home: -area.scrollHeight, End: area.scrollHeight
  }
  if (!Object.hasOwn(increments, event.key)) return
  event.preventDefault()
  event.stopPropagation()
  area.scrollTop += increments[event.key]
}
</script>

<style scoped>
.schedule-day {
  --schedule-day-height: 96px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  width: 100%;
  height: var(--schedule-day-height);
  padding: 5px 7px;
  border: 0;
  overflow: hidden;
  background: transparent;
  color: var(--text-primary);
  text-align: start;
  font: inherit;
}
button.schedule-day { cursor: pointer; }
button.schedule-day:disabled, button.schedule-day[aria-disabled='true'] { cursor: default; }
button.schedule-day:not(:disabled):hover { background: var(--primary-subtle); }
.schedule-day:focus-visible { outline-offset: -2px; }
.schedule-day.is-adjacent { background: var(--bg-secondary); color: var(--text-muted); }
.schedule-day-number {
  display: grid;
  flex: 0 0 20px;
  place-items: center;
  min-width: 20px;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}
[aria-current="date"] .schedule-day-number { border-radius: 50%; background: var(--primary); color: var(--text-inverse); }
.schedule-calendar-summary { display: grid; flex-shrink: 0; justify-items: start; gap: 2px; width: 100%; min-width: 0; }
.schedule-calendar-slot {
  box-sizing: border-box;
  display: block;
  max-width: 100%;
  padding: 1px 5px;
  border-radius: 5px;
  overflow: hidden;
  background: color-mix(in srgb, hsl(var(--schedule-shift-hue) 59% 52%) 21%, var(--bg-dialog));
  color: var(--text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  line-height: 14px;
}
.schedule-calendar-counts {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  gap: 1px 5px;
  max-width: 100%;
  color: var(--text-secondary);
  font-size: 11px;
  line-height: 12px;
}
.schedule-calendar-counts > span { white-space: nowrap; }

.schedule-day-preview {
  display: flex;
  flex-direction: column;
  max-height: min(336px, calc(100dvh - 72px));
  color: var(--text-primary);
}
.schedule-day-preview-header, .schedule-day-preview-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
}
.schedule-day-preview-header { justify-content: space-between; padding-bottom: 8px; border-bottom: 1px solid var(--border-secondary); }
.schedule-day-preview-header > strong { font-variant-numeric: tabular-nums; }
.schedule-day-preview-header > span,
.schedule-day-preview-meta > span,
.schedule-day-preview-footer { color: var(--text-secondary); font-size: 12px; }
.schedule-day-preview-records {
  min-height: 0;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  list-style: none;
}
.schedule-day-preview-record { display: grid; gap: 6px; min-width: 0; padding: 8px 0; }
.schedule-day-preview-record + .schedule-day-preview-record { border-top: 1px solid var(--border-secondary); }
.schedule-day-preview-meta .schedule-day-preview-latest {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--primary-subtle);
  color: var(--text-primary);
}
.schedule-day-preview-shifts { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px; }
.schedule-calendar-slot-full { padding: 3px 6px; white-space: normal; overflow-wrap: anywhere; line-height: 1.4; }
.schedule-day-preview-footer { padding-top: 8px; border-top: 1px solid var(--border-secondary); }

@media (max-width: 1300px) {
  .schedule-day { --schedule-day-height: 88px; padding-block: 3px; gap: 2px; }
  .schedule-calendar-counts { line-height: 11px; }
}
@media (max-width: 980px) {
  .schedule-day { padding-inline: 5px; }
  .schedule-calendar-slot { padding-inline: 3px; }
}
@media (max-width: 520px) {
  .schedule-day { padding-inline: 3px; }
  .schedule-calendar-slot { font-size: 11px; }
  .schedule-calendar-counts { gap: 0 3px; font-size: 10px; }
}
</style>
