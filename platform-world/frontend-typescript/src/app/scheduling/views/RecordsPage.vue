<!-- 排班记录使用同一主卡承载卡头、独立查询区、动态列和左对齐分页。 -->
<template>
  <div class="page-layout schedule-layout">
    <PwListCard :title="t(singleDate ? 'scheduling.dayRecords' : 'scheduling.recordsTitle')">
      <template #actions>
        <div class="table-actions">
          <ActionButton v-if="singleDate && user.hasPageAccess('scheduling.calendar')" @click="router.push({ name: 'SchedulingCalendar' })">{{ t('scheduling.backCalendar') }}</ActionButton>
          <ActionButton v-if="canWrite" variant="primary" @click="open('new')">{{ t('common.add') }}</ActionButton>
        </div>
      </template>
      <template #filters>
        <a-form class="schedule-filters" layout="vertical" @submit.prevent="query">
          <a-form-item class="schedule-range" :label="t('scheduling.date')">
            <a-range-picker :value="draftRange ? [draftRange[0], draftRange[1]] : undefined" @update:value="value => draftRange = value?.map(String) ?? null" value-format="YYYY-MM-DD" format="YYYY-MM-DD"
              :placeholder="[t('scheduling.startDate'), t('scheduling.endDate')]" />
          </a-form-item>
          <a-form-item :label="t('scheduling.sourceLabel')">
            <a-select v-model:value="draftSource" allow-clear :placeholder="t('common.all')">
              <a-select-option v-for="source in sources" :key="source" :value="source">{{ sourceLabel(source, t) }}</a-select-option>
            </a-select>
          </a-form-item>
          <div class="table-actions">
            <ActionButton variant="primary" html-type="submit" size="small">{{ t('common.search') }}</ActionButton>
            <ActionButton size="small" @click="reset">{{ t('common.reset') }}</ActionButton>
          </div>
        </a-form>
      </template>
      <template #tools>
        <a-tooltip :title="t('scheduling.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
          <ActionButton size="small" @click="columns.reset">{{ t('scheduling.resetWidths') }}</ActionButton>
        </a-tooltip>
      </template>
      <a-alert v-if="loadError" type="error" show-icon :message="t('scheduling.error.load')" />
      <a-table :loading="loading" :key="columns.version.value" :data-source="pageRows" bordered row-key="id" :pagination="false"
        :scroll="{ x: 'max-content' }" class="vibe-table pw-table-striped pw-list-table"
        @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
        <template #emptyText><a-empty :image="simpleEmpty" :description="t('scheduling.noRecords')" /></template>
        <a-table-column data-index="date" :title="t('scheduling.date')" :width="columns.widths.date" :min-width="100" resizable />
        <a-table-column data-index="id" :title="t('scheduling.recordId')" :width="columns.widths.id" :min-width="74" resizable />
        <a-table-column data-index="summary" :title="t('scheduling.summary')"
          :width="columns.widths.summary === summaryWidth ? undefined : columns.widths.summary" :min-width="summaryWidth" :resizable="columns.widths.summary !== summaryWidth">
          <template #default="{ record: row }">
            <div class="schedule-column-content">
              <div v-for="slot in row.shifts" :key="slot.shiftCode" class="schedule-ellipsis">
                <span class="schedule-slot-label">{{ slot.shiftName }}</span> · {{ slot.teamName ?? t('scheduling.teamUnconfirmed') }}
              </div>
            </div>
          </template>
        </a-table-column>
        <a-table-column v-for="field in visibleFields" :key="field.fieldKey" :data-index="columnKey(field)"
          :title="fieldLabel(field, locale)" :width="columns.widths[columnKey(field)]" :min-width="104" resizable>
          <template #default="{ record: row }">
            <div v-if="field.valueScope === 'shift'" class="schedule-column-content">
              <div v-for="slot in row.shifts" :key="slot.shiftCode" class="schedule-field-line">
                <span class="schedule-slot-label">{{ slot.shiftName }}</span>
                <span class="schedule-ellipsis">{{ firstLine(slot.items[field.fieldKey]) }}</span>
              </div>
            </div>
            <span v-else>{{ display(row.items[field.fieldKey]) }}</span>
          </template>
        </a-table-column>
        <a-table-column data-index="source" :title="t('scheduling.sourceLabel')" :width="columns.widths.source" :min-width="92" resizable>
          <template #default="{ record: row }">{{ sourceLabel(row.source, t) }}</template>
        </a-table-column>
        <a-table-column :title="t('common.actions')" :width="actionWidth(1)" fixed="right" align="right" class-name="pw-action-column">
          <template #default="{ record: row }">
            <div v-measure-action="1" class="pw-action-cell"><div class="row-actions">
              <ActionButton variant="secondary" size="small" :aria-label="t('common.detail') + ' ' + row.id" @click="open('view', row)">{{ t('common.detail') }}</ActionButton>
              <ActionButton v-if="canWrite" variant="row" @click="open('edit', row)">{{ t('scheduling.editFields') }}</ActionButton>
            </div></div>
          </template>
        </a-table-column>
      </a-table>
      <template #footer>
        <PwPagination v-model:current-page="page" :page-size="pageSize" :page-sizes="[5, 10, 20, 50]"
          :total="total" show-size-changer @update:page-size="changePageSize" />
      </template>
    </PwListCard>
    <RecordDialog v-if="dialog && (dialog.mode === 'view' || canWrite)" :key="dialog.id" :mode="dialog.mode" :record="dialog.record" :date="dialog.date" :definitions="definitions"
      @close="dialog = null" @saved="afterSave" />
  </div>
</template>

<script setup lang="ts">
import type * as D from '@/app/scheduling/types'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Empty } from 'ant-design-vue'
import PwListCard from '@/components/common/PwListCard.vue'
import PwPagination from '@/components/common/PwPagination.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import RecordDialog from './RecordDialog.vue'
import { display, fieldLabel, sourceLabel, today } from './format'
import { getRecord, listFields, listRecords } from '../api'
import { useUserStore } from '@/store/user'

const { t, locale } = useI18n()
const { actionWidth, vMeasureAction } = useTableActionColumn()
const simpleEmpty = Empty.PRESENTED_IMAGE_SIMPLE
const user = useUserStore()
const route = useRoute()
const router = useRouter()
const draftRange = ref<string[] | null>(null)
const draftSource = ref<string>()
const range = ref<string[] | null>(null)
const source = ref('')
const page = ref(1)
const pageSize = ref(5)
const definitions = ref<D.Field[]>([])
const visibleFields = computed(() => definitions.value.filter(field => field.enabled && field.showInList))
const columnKey = (field: D.Field) => 'custom.' + field.fieldKey
const summaryWidth = 155
const columns = computed(() => useTableColumnWidths('scheduling.records', {
  date: { width: 112, minWidth: 100 },
  id: { width: 78, minWidth: 74 },
  summary: { width: summaryWidth, minWidth: summaryWidth },
  ...Object.fromEntries(visibleFields.value.map(field => [columnKey(field),
    { width: field.valueScope === 'shift' ? 235 : 125, minWidth: 104 }])),
  source: { width: 108, minWidth: 92 },
}))
const firstLine = (value: unknown) => String(display(value)).split('\n')[0]
const pageRows = ref<D.Entry[]>([])
const sources = ref(['web', 'legacy'])
const total = ref(0)
const recordWrite = ref(false)
const canWrite = computed(() => recordWrite.value && user.hasCapability('scheduling.write'))
const loading = ref(false)
const loadError = ref(false)
const refresh = ref(0)
watch([page, pageSize, range, source, refresh], async (_, __, onCleanup) => {
  let active = true
  onCleanup(() => { active = false })
  recordWrite.value = false
  loadError.value = false
  loading.value = true
  try {
    const [startDate, endDate] = range.value ?? []
    const [data, fields] = await Promise.all([
      listRecords({ page: page.value, pageSize: pageSize.value, startDate, endDate, source: source.value || undefined }),
      listFields()
    ])
    if (!active) return
    pageRows.value = data.items
    recordWrite.value = data.canWrite === true
    total.value = data.total
    definitions.value = fields
    sources.value = [...new Set([...sources.value, ...data.items.map(row => row.source), ...(data.sources ?? [])])]
  } catch {
    if (active) { loadError.value = true; pageRows.value = []; total.value = 0 }
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
const singleDate = computed(() => range.value?.[0] && range.value[0] === range.value[1])

function query() {
  range.value = draftRange.value?.length === 2 ? [...draftRange.value] : null
  source.value = draftSource.value ?? ''
  page.value = 1
  refresh.value++
}

function reset() {
  draftRange.value = null
  draftSource.value = undefined
  query()
  if (route.query.date) router.replace({ name: 'SchedulingRecords' })
}

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

function openDate(date: string) {
  draftRange.value = [date, date]
  draftSource.value = undefined
  query()
}

watch(() => [route.name, route.query.date], ([name, date], previous) => {
  if (name !== 'SchedulingRecords') return
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) openDate(date)
  else if (previous?.[0] === 'SchedulingRecords' && previous[1]) reset()
}, { immediate: true })
watch(total, total => { page.value = Math.min(page.value, Math.max(1, Math.ceil(total / pageSize.value))) })

type Mode = 'new' | 'edit' | 'view'
const dialog = ref<{ id: number; mode: Mode; record: D.Entry | null; date: string } | null>(null)
let dialogId = 0
async function open(mode: Mode, row: D.Entry | null = null) {
  try {
    const record = row ? await getRecord(row.id) : null
    dialog.value = { id: ++dialogId, mode, record, date: record?.date ?? range.value?.[0] ?? today() }
  } catch {
    loadError.value = true
  }
}
function afterSave(record: D.Entry | D.Created, created: boolean) {
  refresh.value++
  if (!created) return
  openDate(record.date)
  router.replace({ name: 'SchedulingRecords', query: { date: record.date } })
}
</script>
