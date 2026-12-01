<!-- 排班记录使用同一主卡承载卡头、独立查询区、动态列和左对齐分页。 -->
<template>
  <div class="page-layout schedule-layout">
    <BaseCard :title="t(singleDate ? 'schedule.dayRecords' : 'schedule.recordsTitle')" body-class="schedule-list-body">
      <template #actions>
        <div class="table-actions">
          <ActionButton v-if="singleDate" @click="router.push({ name: 'calendar' })">{{ t('schedule.backCalendar') }}</ActionButton>
          <el-tooltip :content="t('schedule.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ t('schedule.resetWidths') }}</ActionButton>
          </el-tooltip>
          <ActionButton variant="primary" @click="open('new')">{{ t('common.add') }}</ActionButton>
        </div>
      </template>
      <el-form class="schedule-filters" label-position="top" size="large" @submit.prevent="query">
        <el-form-item class="schedule-range" :label="t('schedule.date')">
          <el-date-picker v-model="draftRange" type="daterange" value-format="YYYY-MM-DD"
            :start-placeholder="t('schedule.startDate')" :end-placeholder="t('schedule.endDate')" />
        </el-form-item>
        <el-form-item :label="t('schedule.sourceLabel')">
          <el-select v-model="draftSource" clearable :placeholder="t('common.all')">
            <el-option v-for="source in sources" :key="source" :value="source" :label="t('schedule.source.' + source)" />
          </el-select>
        </el-form-item>
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ t('common.search') }}</ActionButton>
          <ActionButton @click="reset">{{ t('common.reset') }}</ActionButton>
        </div>
      </el-form>
      <div class="schedule-results">
        <el-table :key="columns.version.value" :data="pageRows" class="vibe-table" border stripe row-key="id"
          :empty-text="t('schedule.noRecords')" @header-dragend="columns.onHeaderDragEnd">
          <el-table-column prop="date" :label="t('schedule.date')" :width="columns.widths.date" :min-width="100" />
          <el-table-column prop="id" :label="t('schedule.recordId')" :width="columns.widths.id" :min-width="74" />
          <el-table-column prop="summary" :label="t('schedule.summary')"
            :width="columns.widths.summary === summaryWidth ? undefined : columns.widths.summary" :min-width="summaryWidth">
            <template #default="{ row }">
              <div class="schedule-column-content">
                <div v-for="slot in row.slots" :key="slot.shiftCode" class="schedule-ellipsis">
                  <span class="schedule-slot-label">{{ slot.shiftName }}</span> · {{ slot.teamName ?? t('schedule.teamUnconfirmed') }}
                </div>
              </div>
            </template>
          </el-table-column>
          <el-table-column v-for="field in visibleFields" :key="field.fieldKey" :prop="columnKey(field)"
            :label="fieldLabel(field, locale)" :width="columns.widths[columnKey(field)]" :min-width="104">
            <template #default="{ row }">
              <div v-if="field.valueScope === 'shift'" class="schedule-column-content">
                <div v-for="slot in row.slots" :key="slot.shiftCode" class="schedule-field-line">
                  <span class="schedule-slot-label">{{ slot.shiftName }}</span>
                  <span class="schedule-ellipsis">{{ firstLine(slot.items[field.fieldKey]) }}</span>
                </div>
              </div>
              <span v-else>{{ display(row.items[field.fieldKey]) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="source" :label="t('schedule.sourceLabel')" :width="columns.widths.source" :min-width="92">
            <template #default="{ row }">{{ t('schedule.source.' + row.source) }}</template>
          </el-table-column>
          <el-table-column :label="t('common.actions')" width="152" :resizable="false" fixed="right">
            <template #default="{ row }">
              <div class="row-actions">
                <ActionButton variant="row" :aria-label="t('common.detail') + ' ' + row.id" @click="open('view', row)">{{ t('common.detail') }}</ActionButton>
                <ActionButton variant="secondary" size="small" @click="open('edit', row)">{{ t('schedule.editFields') }}</ActionButton>
              </div>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="schedule-pagination" v-model:current-page="page" :page-size="pageSize"
          :page-sizes="[5, 10, 20, 50]" :pager-count="5" :total="matched.length" layout="total, sizes, prev, pager, next"
          @update:page-size="changePageSize" />
      </div>
    </BaseCard>
    <RecordDialog v-if="dialog" :key="dialog.id" :mode="dialog.mode" :record="dialog.record" :date="dialog.date"
      @close="dialog = null" @saved="afterSave" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import RecordDialog from './RecordDialog.vue'
import { businessDate, display, fieldLabel, schedule, sources } from './schedule'

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()
const draftRange = ref(null)
const draftSource = ref('')
const range = ref(null)
const source = ref('')
const page = ref(1)
const pageSize = ref(5)
const visibleFields = computed(() => schedule.fields.filter(field => field.enabled && field.showInList))
const columnKey = field => 'custom.' + field.fieldKey
const summaryWidth = 155
const columns = computed(() => useTableColumnWidths('scheduling-preview.records', {
  date: { width: 112, minWidth: 100 },
  id: { width: 78, minWidth: 74 },
  summary: { width: summaryWidth, minWidth: summaryWidth },
  ...Object.fromEntries(visibleFields.value.map(field => [columnKey(field),
    { width: field.valueScope === 'shift' ? 235 : 125, minWidth: 104 }])),
  source: { width: 108, minWidth: 92 },
}))
const firstLine = value => String(display(value)).split('\n')[0]
const matched = computed(() => {
  const [from, to] = range.value ?? []
  return schedule.records.filter(row => (!from || row.date >= from) && (!to || row.date <= to)
    && (!source.value || source.value === row.source))
    .sort((left, right) => right.date.localeCompare(left.date) || right.id - left.id)
})
const pageRows = computed(() => matched.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const singleDate = computed(() => range.value?.[0] && range.value[0] === range.value[1])

function query() {
  range.value = draftRange.value?.length === 2 ? [...draftRange.value] : null
  source.value = draftSource.value ?? ''
  page.value = 1
}

function reset() {
  draftRange.value = null
  draftSource.value = ''
  query()
  if (route.query.date) router.replace({ name: 'records' })
}

function changePageSize(size) {
  pageSize.value = size
  page.value = 1
}

function openDate(date) {
  draftRange.value = [date, date]
  draftSource.value = ''
  query()
}

watch(() => [route.name, route.query.date], ([name, date], previous) => {
  if (name !== 'records') return
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) openDate(date)
  else if (previous?.[0] === 'records' && previous[1]) reset()
}, { immediate: true })
watch(() => matched.value.length, total => { page.value = Math.min(page.value, Math.max(1, Math.ceil(total / pageSize.value))) })

const dialog = ref(null)
let dialogId = 0
function open(mode, record = null) {
  dialog.value = { id: ++dialogId, mode, record, date: record?.date ?? range.value?.[0] ?? businessDate }
}
function afterSave(record, created) {
  if (!created) return
  openDate(record.date)
  router.replace({ name: 'records', query: { date: record.date } })
}
</script>
