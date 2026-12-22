<!-- 月历直接读取已保存排班。点日期时以当天为数据管理的筛选条件。 -->
<template>
  <div class="page-layout schedule-layout">
    <BaseCard class="schedule-calendar" body-class="schedule-calendar-body">
      <template #title>
        <h3 class="schedule-calendar-title">{{ t('scheduling.calendar') }}</h3>
        <a-tooltip v-model:open="timeHelpOpen" placement="bottomLeft" :trigger="['hover', 'focus']"
          :title="t('scheduling.timeBasis')">
          <button class="schedule-calendar-info" type="button" :aria-label="t('scheduling.calendarTimeInfo')"
            @click="timeHelpOpen = true" @keydown.esc.stop="timeHelpOpen = false">
            <InfoCircle aria-hidden="true" />
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton v-if="canAdd" variant="primary" @click="openCreate">{{ t('common.add') }}</ActionButton>
          <ActionButton variant="refresh" :loading="loading" @click="refreshCalendar">{{ t('common.refresh') }}</ActionButton>
        </div>
      </template>
      <a-alert v-if="failed" type="error" show-icon :message="t('scheduling.error.load')" />
      <div class="schedule-calendar-frame">
        <div class="schedule-calendar-toolbar">
          <span class="schedule-calendar-month">{{ monthLabel }}</span>
          <div class="schedule-calendar-nav">
            <a-date-picker class="schedule-month-picker" :value="month" picker="month" :allow-clear="false"
              :format="locale === 'zh-CN' ? 'YYYY年M月' : 'MMM YYYY'" :aria-label="t('scheduling.chooseMonth')"
              @update:value="selectMonth" />
            <ActionButton size="small" :aria-label="t('scheduling.previousMonth')" @click="step(-1)"><ArrowLeft aria-hidden="true" /></ActionButton>
            <ActionButton size="small" @click="selectMonth(anchor())">{{ t('scheduling.today') }}</ActionButton>
            <ActionButton size="small" :aria-label="t('scheduling.nextMonth')" @click="step(1)"><ArrowRight aria-hidden="true" /></ActionButton>
          </div>
        </div>
        <div class="schedule-calendar-grid">
          <a-spin :spinning="loading">
            <a-config-provider :locale="calendarProvider">
              <a-calendar :value="month" :header-render="hideHeader" class="schedule-month">
                <template #dateFullCellRender="{ current }">
                  <CalendarDateCell :date="current.format('YYYY-MM-DD')" :adjacent="!current.isSame(month, 'month')"
                    :today="current.format('YYYY-MM-DD') === today()" :records="daily.get(current.format('YYYY-MM-DD'))"
                    :can-open="canOpenRecords" :open="previewDate === current.format('YYYY-MM-DD')"
                    @preview="setPreview(current.format('YYYY-MM-DD'), $event)" @navigate="openDate(current.format('YYYY-MM-DD'))" />
                </template>
              </a-calendar>
            </a-config-provider>
          </a-spin>
        </div>
        <div class="schedule-calendar-footer" aria-hidden="true" />
      </div>
    </BaseCard>
    <RecordDialog v-if="createDate && canAdd" mode="new" :date="createDate" :definitions="[]"
      @close="createDate = ''" @saved="refreshCalendar" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { InfoCircleOutlined as InfoCircle, LeftOutlined as ArrowLeft, RightOutlined as ArrowRight } from '@ant-design/icons-vue'
import enUS from 'ant-design-vue/es/locale/en_US'
import zhCN from 'ant-design-vue/es/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { today } from './format'
import CalendarDateCell from './CalendarDateCell.vue'
import RecordDialog from './RecordDialog.vue'
import { getCalendar, listRecords } from '../api'
import { useUserStore } from '@/store/user'

const { t, locale } = useI18n()
const router = useRouter()
const user = useUserStore()
const anchor = () => dayjs(today())
const month = ref(anchor())
const monthKey = computed(() => month.value.format('YYYY-MM'))
const createDate = ref('')
const timeHelpOpen = ref(false)
const canWrite = ref(false)
const canOpenRecords = computed(() => user.hasPageAccess('scheduling.records'))
const canAdd = computed(() => canOpenRecords.value && canWrite.value && user.hasCapability('scheduling.write'))
const calendarProvider = computed(() => {
  const chinese = locale.value === 'zh-CN'
  const source = chinese ? zhCN : enUS
  const weekday = new Intl.DateTimeFormat(locale.value, { weekday: chinese ? 'long' : 'short', timeZone: 'UTC' })
  return {
    ...source,
    Calendar: {
      ...source.Calendar,
      lang: {
        ...source.Calendar?.lang,
        shortWeekDays: Array.from({ length: 7 }, (_, day) => weekday.format(Date.UTC(2024, 0, day + 7)))
      }
    }
  }
})
watch(canOpenRecords, async (allowed, _, onCleanup) => {
  canWrite.value = false
  if (!allowed) return
  let active = true
  onCleanup(() => { active = false })
  try {
    const permissions = await listRecords({ page: 1, pageSize: 1 })
    if (active) canWrite.value = permissions.canWrite === true
  } catch {
    // 保持只读看板可用，新增授权无法确认时不展示写入口。
  }
}, { immediate: true })
const hideHeader = () => null
const monthLabel = computed(() => t('scheduling.month', { year: month.value.year(), month: month.value.month() + 1 }))
const daily = ref(new Map<string, import('../types').Entry[]>())
const previewDate = ref('')
watch(previewDate, (date, _, onCleanup) => {
  if (!date) return
  function dismissPreview(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    previewDate.value = ''
  }
  document.addEventListener('keydown', dismissPreview, true)
  onCleanup(() => document.removeEventListener('keydown', dismissPreview, true))
})
const failed = ref(false)
const loading = ref(false)
const refreshIndex = ref(0)
watch([monthKey, refreshIndex], async ([value], previous, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  previewDate.value = ''
  failed.value = false
  loading.value = true
  if (previous?.[0] !== value) daily.value = new Map()
  try {
    const days = await getCalendar(value)
    if (active) daily.value = new Map(days.map(day => [day.date, day.records]))
  } catch {
    if (active) failed.value = true
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })

function refreshCalendar() {
  refreshIndex.value++
}

function selectMonth(value: string | import('dayjs').Dayjs | null) {
  if (value) month.value = typeof value === 'string' ? dayjs(value) : value
}

function openCreate() {
  if (!canAdd.value) return
  previewDate.value = ''
  const current = anchor()
  createDate.value = month.value.isSame(current, 'month') ? current.format('YYYY-MM-DD') : month.value.startOf('month').format('YYYY-MM-DD')
}

function step(delta: number) {
  month.value = month.value.add(delta, 'month').startOf('month')
}

function setPreview(date: string, open: boolean) {
  if (open) previewDate.value = date
  else if (previewDate.value === date) previewDate.value = ''
}

function openDate(date: string) {
  previewDate.value = ''
  router.push({ name: 'SchedulingRecords', query: { date } })
}
</script>

<style scoped>
.schedule-calendar-frame {
  --schedule-band-height: var(--pw-list-band-height, 40px);
  --schedule-band-gap: var(--pw-list-gap, 10px);
  border: 1px solid var(--border-primary);
  border-radius: var(--pw-list-radius, 12px);
  overflow: hidden;
}
.schedule-calendar-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; }
.schedule-calendar-info {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-secondary);
  font-size: 16px;
  cursor: pointer;
}
.schedule-calendar-info:hover { color: var(--primary); }
.schedule-calendar-info:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.schedule-calendar-toolbar,
.schedule-calendar-footer {
  box-sizing: border-box;
  min-height: var(--schedule-band-height);
  background: var(--bg-tertiary);
}
.schedule-calendar-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 5px 12px;
  border-bottom: 1px solid var(--border-primary);
}
.schedule-calendar-month { color: var(--text-primary); font-size: 14px; font-weight: 590; }
.schedule-calendar-nav { display: flex; align-items: center; gap: 6px; margin-inline-start: auto; }
.schedule-calendar-nav .action-button { height: 28px; }
.schedule-month-picker.ant-picker { width: 116px; height: 28px; padding-block: 2px; border-radius: 9px; }
.schedule-calendar-grid { display: block; margin-block: var(--schedule-band-gap); }
.schedule-calendar-footer { border-top: 1px solid var(--border-primary); }
.schedule-month { background: transparent; }
.schedule-month :deep(.ant-picker-panel) { border: 0; background: transparent; }
.schedule-month :deep(.ant-picker-body) { padding: 0; }
.schedule-month :deep(.ant-picker-content) { border-spacing: 0; table-layout: fixed; }
.schedule-calendar-frame .schedule-month :deep(.ant-picker-content thead th) {
  box-sizing: border-box;
  height: var(--schedule-band-height);
  padding: 6px 4px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  text-align: center;
  font-size: 13px;
  font-weight: 510;
}
.schedule-month :deep(.ant-picker-cell) { padding: 0; border-top: 1px solid var(--border-secondary); border-inline-end: 1px solid var(--border-secondary); vertical-align: top; }
.schedule-month :deep(.ant-picker-cell:last-child) { border-inline-end: 0; }
@media (max-width: 520px) {
  .schedule-calendar-frame .schedule-month :deep(.ant-picker-content thead th) { font-size: 11px; }
}
</style>
