<!-- 月历直接读取已保存排班。点日期时以当天为数据管理的筛选条件。 -->
<template>
  <div class="page-layout schedule-layout">
    <BaseCard class="schedule-calendar" :title="monthLabel" body-class="schedule-calendar-body">
      <template #actions>
        <div class="table-actions">
          <ActionButton :aria-label="t('schedule.previousMonth')" @click="step(-1)"><el-icon><ArrowLeft /></el-icon></ActionButton>
          <ActionButton @click="month = anchor()">{{ t('schedule.today') }}</ActionButton>
          <ActionButton :aria-label="t('schedule.nextMonth')" @click="step(1)"><el-icon><ArrowRight /></el-icon></ActionButton>
        </div>
      </template>
      <p class="schedule-subtle calendar-note">{{ t('schedule.timeBasis') }}</p>
      <el-calendar :model-value="month" class="schedule-month">
        <template #header><span aria-hidden="true" /></template>
        <template #date-cell="{ data }">
          <button v-if="data.type === 'current-month'" class="schedule-day" type="button" :data-day="data.day"
            :aria-current="data.day === businessDate ? 'date' : undefined"
            :aria-label="t('schedule.calendarDay', { date: data.day, summary: labelFor(data.day) })"
            @click.stop="router.push({ name: 'records', query: { date: data.day } })">
            <span class="schedule-day-number">{{ Number(data.day.slice(-2)) }}</span>
            <template v-if="daily.get(data.day)?.length === 1">
              <span v-for="slot in daily.get(data.day)[0].slots.slice(0, 2)" :key="slot.shiftCode" class="schedule-calendar-slot"
                :class="'slot-' + slot.shiftCode">{{ slot.shiftName }} · {{ slot.teamName ?? t('schedule.teamUnconfirmed') }}</span>
              <span v-if="daily.get(data.day)[0].slots.length > 2" class="schedule-subtle">
                {{ t('schedule.moreShifts', { count: daily.get(data.day)[0].slots.length - 2 }) }}
              </span>
            </template>
            <span v-else class="schedule-subtle">{{ labelFor(data.day) }}</span>
          </button>
          <div v-else class="schedule-day is-adjacent"><span class="schedule-day-number">{{ Number(data.day.slice(-2)) }}</span></div>
        </template>
      </el-calendar>
    </BaseCard>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { businessDate, schedule } from './schedule'

const { t } = useI18n()
const router = useRouter()
const anchor = () => new Date(businessDate + 'T12:00:00')
const month = ref(anchor())
const monthLabel = computed(() => t('schedule.month', { year: month.value.getFullYear(), month: month.value.getMonth() + 1 }))
const daily = computed(() => {
  const byDate = new Map()
  for (const record of schedule.records) {
    if (!byDate.has(record.date)) byDate.set(record.date, [])
    byDate.get(record.date).push(record)
  }
  return byDate
})

function step(delta) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + delta, 1, 12)
}

function labelFor(date) {
  const records = daily.value.get(date) ?? []
  if (!records.length) return t('schedule.unassigned')
  if (records.length > 1) return t('schedule.severalRecords', { count: records.length })
  return records[0].slots.map(slot => slot.shiftName + ' · ' + (slot.teamName ?? t('schedule.teamUnconfirmed'))).join(', ')
}
</script>

<style scoped>
.calendar-note { margin: 0 0 12px; }
.schedule-month { --el-calendar-border: 1px solid var(--border-primary); background: transparent; }
.schedule-month :deep(.el-calendar__header) { display: none; }
.schedule-month :deep(.el-calendar__body) { padding: 0; }
.schedule-month :deep(.el-calendar-table) { border-radius: 12px; overflow: hidden; table-layout: fixed; }
.schedule-month :deep(.el-calendar-table thead th) { padding: 9px 4px; background: var(--bg-secondary); color: var(--text-secondary); font-size: 12px; }
.schedule-month :deep(.el-calendar-table .el-calendar-day) { height: auto; padding: 0; }
.schedule-month :deep(.el-calendar-table td.is-selected) { background: transparent; }
.schedule-day { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: 100%; min-height: 96px; padding: 7px; border: 0; background: transparent; color: var(--text-primary); text-align: start; font: inherit; }
button.schedule-day { cursor: pointer; }
button.schedule-day:hover { background: var(--primary-subtle); }
.schedule-day:focus-visible { outline-offset: -2px; }
.schedule-day.is-adjacent { background: var(--bg-secondary); color: var(--text-muted); }
.schedule-day-number { display: grid; place-items: center; min-width: 22px; min-height: 22px; font-size: 13px; font-variant-numeric: tabular-nums; }
[aria-current="date"] .schedule-day-number { border-radius: 50%; background: var(--primary); color: var(--text-inverse); }
.schedule-calendar-slot { display: block; max-width: 100%; padding: 1px 6px; overflow: hidden; border-radius: 5px; background: var(--bg-secondary); text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }
.schedule-calendar-slot.slot-day { background: var(--el-color-success-light-9); color: var(--el-color-success-dark-2); }
.schedule-calendar-slot.slot-night { background: var(--primary-subtle); color: var(--primary-dark); }
@media (max-width: 980px) {
  .schedule-day { padding: 5px; min-height: 90px; }
  .schedule-calendar-slot { padding-inline: 3px; }
}
@media (max-width: 520px) {
  .schedule-month :deep(.el-calendar-table thead th) { font-size: 11px; }
  .schedule-day { min-height: 75px; padding: 3px; }
  .schedule-calendar-slot, .schedule-day .schedule-subtle { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 11px; }
}
</style>
