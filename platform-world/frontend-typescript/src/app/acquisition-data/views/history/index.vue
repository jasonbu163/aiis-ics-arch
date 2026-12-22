<!-- 文件路径: /frontend-typescript/src/app/acquisition-data/views/history/index.vue
     功能描述: 以上海采集时间查询分页样本及只读详情。 -->
<template>
  <div ref="pageRoot" class="page-layout" :style="{ paddingTop: `${pagePadding}px` }">
    <BaseCard class="data-card">
      <template #title>
        <h3 class="card-title">{{ $t('acquisition-data.history') }}</h3>
        <a-tooltip placement="bottomLeft" :open="activeHelp === 'hint-1'" @open-change="activeHelp = $event ? 'hint-1' : ''" :trigger="['hover', 'focus']">
          <template #title>
            <div class="help-content">
              <p>{{ $t('acquisition-data.timeZone') }}</p>
              <p>{{ $t('acquisition-data.retention') }}</p>
            </div>
          </template>
          <button class="help-trigger" type="button" :aria-label="$t('acquisition-data.help')" @click="activeHelp = 'hint-1'" @keydown.esc.stop="activeHelp = ''">
            <span class="pw-icon"><QuestionFilled /></span>
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
        </div>
      </template>
      <div class="filter-section">
        <a-form class="filter-form pw-card-tools" @submit.prevent="submit" layout="vertical">
          <a-form-item class="filter-source" :label="$t('acquisition-data.plc')">
            <a-select :title="plcId || undefined" :aria-label="plcId ? $t('acquisition-data.selectedPlc', { plcId }) : $t('acquisition-data.plc')" :placeholder="$t('acquisition-data.selectPlc')" :disabled="optionsState !== 'ready' || !options.length" v-model:value="plcId" allow-clear>
              <a-select-option v-for="item in options" :key="item.plcId" class="plc-option" :value="item.plcId">
                <span>{{ item.plcId }}</span>
              </a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item class="filter-source" :label="$t('acquisition-data.db')">
            <a-select :placeholder="$t('acquisition-data.selectDb')" :disabled="optionsState !== 'ready' || !options.length" :value="dbNumber ?? undefined" @update:value="value => dbNumber = typeof value === 'number' ? value : null" allow-clear>
              <a-select-option v-for="db in dbNumbers" :key="db" :value="db">{{ `DB${db}` }}</a-select-option>
            </a-select>
          </a-form-item>
          <div class="filter-tail">
            <a-form-item class="filter-range" :label="$t('acquisition-data.timeRange')" html-for="acquisition-history-range"
              @input.capture="captureRangeInput" @keydown.enter.capture="submitTypedRange" @keydown.esc.capture="typedRange = null">
              <a-range-picker id="acquisition-history-range" :value="range ? [range[0] ?? '', range[1] ?? ''] : undefined" @update:value="value => updateRange(value ? [String(value[0]), String(value[1])] : null)"
                value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm:ss"
                :show-time="true" :allow-empty="[true, true]" :separator="'–'"
                :placeholder="[$t('common.rangeStart'), $t('common.rangeEnd')]" />
            </a-form-item>
            <div class="filter-actions table-actions">
              <ActionButton variant="primary" :disabled="optionsState !== 'ready' || !options.length" :loading="state === 'loading'" html-type="submit">{{ $t('common.search') }}</ActionButton>
              <ActionButton :disabled="optionsState !== 'ready' || !options.length" @click="resetFilters">{{ $t('common.reset') }}</ActionButton>
            </div>
          </div>
        </a-form>
      </div>
      <div class="pw-list-toolbar acquisition-table-toolbar">
        <span v-if="recent && optionsState === 'ready' && options.length && state === 'ready'" class="pw-list-toolbar__start recent-hint">{{ $t('acquisition-data.recentHistory') }}</span>
        <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="$t('acquisition-data.resetWidthsHint')">
          <ActionButton size="small" @click="columns.reset">{{ $t('acquisition-data.resetWidths') }}</ActionButton>
        </a-tooltip>
      </div>
      <div v-if="optionsState !== 'ready'" class="message" role="status">
        {{ $t(optionsState.startsWith('common.') ? optionsState : `acquisition-data.${optionsState === 'empty' ? 'emptyOptions' : optionsState}`) }}
        <ActionButton v-if="optionsState.startsWith('common.')" size="small" @click="loadOptions">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="state === 'invalid'" class="message" role="alert">{{ $t('acquisition-data.invalidRange') }}</div>
      <div v-else-if="state.startsWith('common.')" class="message" role="alert">
        {{ $t(state?.startsWith('common.') ? state : `acquisition-data.${state}`) }}
        <ActionButton size="small" @click="loadHistory">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="!options.length && state === 'ready'" class="message" role="status">{{ $t('acquisition-data.emptyOptions') }}</div>
      <template v-else>
        <div class="table-scroll">
          <a-table ref="tableRef" :key="columns.version.value" class="vibe-table pw-table-striped" :data-source="rows" bordered :locale="{ emptyText: $t(state === 'loading' ? 'acquisition-data.loading' : 'acquisition-data.emptyHistory') }" :scroll="{ x: tableWidth }" :loading="state === 'loading'" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :width="columns.widths.plcId" :min-width="120" :title="$t('acquisition-data.plc')" data-index="plcId" :ellipsis="true" :resizable="true" />
            <a-table-column :width="columns.widths.dbNumber" :min-width="80" :title="$t('acquisition-data.db')" data-index="dbNumber" :resizable="true">
              <template #default="{ record: row }">DB{{ row.dbNumber }}</template>
            </a-table-column>
            <a-table-column :width="columns.widths.sourceType" :min-width="120" :title="$t('acquisition-data.columns.sourceType')" data-index="sourceType" :resizable="true">
              <template #default="{ record: row }">{{ $t(`acquisition-data.source.${sourceKey(row.sourceType)}`) }}</template>
            </a-table-column>
            <a-table-column :min-width="columnsDefinitions.sampleId.minWidth" :title="$t('acquisition-data.columns.sampleId')" data-index="sampleId" :width="columnWidth('sampleId')" :resizable="true" />
            <a-table-column :width="columns.widths.sampledAt" :min-width="170" :title="$t('acquisition-data.columns.sampledAt')" data-index="sampledAt" :resizable="true">
              <template #default="{ record: row }"><span :title="row.sampledAt || ''">{{ formatShanghaiDateTime(row.sampledAt) || $t('acquisition-data.missingTime') }}</span></template>
            </a-table-column>
            <a-table-column :min-width="columnsDefinitions.groupId.minWidth" :title="$t('acquisition-data.columns.groupId')" data-index="groupId" :width="columnWidth('groupId')" :resizable="true">
              <template #default="{ record: row }">{{ row.groupId ?? '—' }}</template>
            </a-table-column>
            <a-table-column :width="columns.widths.pointCount" :min-width="90" :title="$t('acquisition-data.columns.pointCount')" data-index="pointCount" :resizable="true" />
            <a-table-column :title="$t('acquisition-data.columns.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
              <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell"><div class="row-actions"><ActionButton size="small" variant="secondary" @click="openDetail(row.id)">{{ $t('acquisition-data.detail') }}</ActionButton></div></div></template>
            </a-table-column>
          </a-table>
        </div>
        <div v-if="state === 'ready' || (state === 'loading' && total > 0)" class="pagination-scroll">
          <PwPagination :current-page="page" :page-size="activePageSize" :page-sizes="recent ? [20, 50] : [20, 50, 100]" :total="total" class="pagination" @current-change="changePage" @size-change="changeSize" :show-size-changer="true" :show-quick-jumper="false" />
        </div>
      </template>
    </BaseCard>
    <HistoryDetailDialog :visible="detailVisible" :state="detailState" :detail="detail" @update:visible="setDetailVisible" @retry="retryDetail" />
  </div>
</template>

<script setup lang="ts">
import type * as D from '@/app/acquisition-data/types'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { getHistory, getHistoryDetail } from '../../api/index'
import { useAcquisitionScope, requestStatus, sourceKey } from '../../composables/useAcquisitionScope'
import HistoryDetailDialog from './HistoryDetailDialog.vue'

const { pageRoot, pagePadding, options, optionsState, plcId, dbNumber, dbNumbers, selection, loadOptions } = useAcquisitionScope('history')
const columnsDefinitions = {
  plcId: { width: 190, minWidth: 120 }, dbNumber: { width: 100, minWidth: 80 }, sourceType: { width: 140, minWidth: 120 },
  sampleId: { width: 260, minWidth: 150, flexible: true }, sampledAt: { width: 200, minWidth: 170 },
  groupId: { width: 190, minWidth: 120, flexible: true }, pointCount: { width: 110, minWidth: 90 }
}
const columns = useTableColumnWidths('acquisition-data.history', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['sampleId', 'groupId']
)
const range = ref<[string | null, string | null] | null>(null)
const submitted = ref<{ from?: string; to?: string; endInclusive?: boolean; plcId?: string; dbNumber?: number } | null>(null)
const recent = computed(() => !submitted.value?.from)
const rows = ref<D.SampleSummary[]>([])
const state = ref('idle')
const page = ref(1)
const pageSize = ref(50)
const recentPageSize = ref(20)
const activePageSize = computed(() => recent.value ? recentPageSize.value : pageSize.value)
const total = ref(0)
const detailVisible = ref(false)
const detailState = ref('idle')
const detail = ref<D.Sample | null>(null)
let selectedId = ''
let sequence = 0
let detailSequence = 0
let typedRange: (string | null)[] | null = null

function updateRange(value: [string, string] | null) {
  range.value = value
  typedRange = null
}

function captureRangeInput(event: Event) {
  if (!(event.currentTarget instanceof HTMLElement) || !(event.target instanceof HTMLInputElement)) return
  // 日期面板失焦时可能还原未确认的输入，保留原文供查询校验。
  const inputs = [...event.currentTarget.querySelectorAll('input')]
  const index = inputs.indexOf(event.target)
  if (index < 0) return
  typedRange ??= [...(range.value ?? ['', ''])]
  typedRange[index] = event.target.value
}

function submitTypedRange(event: KeyboardEvent) {
  if (!(event.target instanceof HTMLElement)) return
  if (!typedRange || event.target.tagName !== 'INPUT') return
  event.preventDefault()
  event.stopPropagation()
  return submit()
}

function clearDetail() {
  detailSequence++
  detailVisible.value = false
  detail.value = null
  selectedId = ''
  detailState.value = 'idle'
}
function invalidate() {
  sequence++
  rows.value = []
  total.value = 0
  page.value = 1
  submitted.value = null
  state.value = 'idle'
  clearDetail()
}
watch(optionsState, status => {
  if (status === 'ready') submit()
  else invalidate()
}, { flush: 'sync' })

function submit() {
  invalidate()
  if (optionsState.value !== 'ready') return
  const [from = '', to = ''] = (typedRange ?? range.value ?? []).map(value => value?.trim() ?? '')
  if (!from && !to) {
    updateRange(null)
    submitted.value = selection()
    return loadHistory()
  }
  const start = shanghaiInputToRfc3339(from)
  const end = shanghaiInputToRfc3339(to)
  const span = Date.parse(end) - Date.parse(start)
  if (!start || !end || !(span >= 0 && span <= 7 * 24 * 60 * 60 * 1000)) {
    if (typedRange && (!start || !end || span >= 0)) {
      range.value = [start ? from : null, end ? to : null]
    }
    state.value = 'invalid'
    return
  }
  updateRange([from, to])
  submitted.value = { ...selection(), from: start, to: end, endInclusive: true }
  return loadHistory()
}
function resetFilters() {
  plcId.value = ''
  dbNumber.value = null
  updateRange(null)
  return submit()
}
async function loadHistory() {
  if (!submitted.value || optionsState.value !== 'ready') return
  const current = ++sequence
  rows.value = []
  total.value = 0
  clearDetail()
  state.value = 'loading'
  try {
    const data = await getHistory({ ...submitted.value, page: page.value, pageSize: activePageSize.value })
    if (current !== sequence) return
    rows.value = data.items
    total.value = data.total
    state.value = 'ready'
  } catch (error) {
    if (current !== sequence) return
    total.value = 0
    state.value = requestStatus(error)
  }
}
function changePage(value: number) { if (page.value !== value) { page.value = value; loadHistory() } }
function changeSize(value: number) {
  const size = recent.value ? recentPageSize : pageSize
  if (size.value === value) return
  size.value = value
  page.value = 1
  loadHistory()
}
async function openDetail(id: string) {
  if (typeof id !== 'string' || !/^[1-9][0-9]*$/.test(id) || !rows.value.some(row => row.id === id)) return
  selectedId = id
  detailVisible.value = true
  detail.value = null
  detailState.value = 'loading'
  const current = ++detailSequence
  try {
    const data = await getHistoryDetail(id)
    if (current !== detailSequence) return
    const summary = rows.value.find(row => row.id === id)
    // 旧服务可能忽略 fullSample。缺失版本或历史未记录时仅接受旧上限。
    const contract = data?.ingestContract
    const limit = contract === 'plc-facts/v3' ? 1024 : contract == null || contract === 'plc-facts/v2' ? 512 : 0
    if (!summary || data?.id !== id || data.sampleId !== summary.sampleId || !Array.isArray(data.points)
      || data.points.length !== summary.pointCount || data.points.length !== data.pointCount
      || !data.points.length || data.points.length > limit
      || data.points.some(point => !point?.pointId) || new Set(data.points.map(point => point.pointId)).size !== data.points.length) {
      detailState.value = 'invalidSample'
      return
    }
    detail.value = data
    detailState.value = 'ready'
  } catch (error) {
    if (current !== detailSequence) return
    const status = requestStatus(error)
    if (status === 'common.request.unauthorized' || status === 'common.request.forbidden') {
      rows.value = []
      total.value = 0
      state.value = requestStatus(error)
      clearDetail()
    } else {
      detailState.value = status === 'common.request.notFound' ? 'unavailable' : status === 'common.request.conflict' ? 'invalidSample' : requestStatus(error)
    }
  }
}
function retryDetail() { if (selectedId) openDetail(selectedId) }
function setDetailVisible(value: boolean) { if (!value) clearDetail() }
onBeforeUnmount(() => { sequence++; detailSequence++ })
const activeHelp = ref('')
</script>

<style scoped>
/* 按侧栏展开后的实际内容宽度适配页面。 */
.page-layout { container-type: inline-size; }
.data-card { --data-inset: 24px; }
.data-card :deep(.base-card__body) { padding: 0; }
.data-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 12px; }
.data-card :deep(.base-card__actions) { min-width: 0; max-width: 100%; flex: 0 1 auto; }
.data-card :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
.card-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35; overflow-wrap: anywhere; }
.help-trigger { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--text-secondary); font-size: 16px; cursor: pointer; }
.help-trigger:hover { color: var(--primary); }
.help-trigger:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.help-content { max-width: min(340px, calc(100vw - 56px)); white-space: normal; overflow-wrap: anywhere; }
.help-content p { margin: 0; }
.help-content p + p { margin-top: 8px; }
.data-card :deep(.table-actions) { min-width: 0; max-width: 100%; flex-wrap: wrap; }
.plc-option { height: auto; min-height: 34px; padding-block: 6px; line-height: 1.4; white-space: normal; overflow-wrap: anywhere; }
.filter-section { padding: 16px var(--data-inset); border-bottom: 1px solid var(--border-secondary); }
.filter-form { display: flex; flex-wrap: wrap; align-items: end; gap: 16px; }
.filter-form :deep(.ant-form-item) { margin: 0; }
.filter-form :deep(.ant-select), .filter-form :deep(.ant-picker) { width: 100%; }
.filter-source { flex: 1 1 min(100%, 180px); min-width: 0; }
.filter-tail { display: flex; flex: 2 1 min(100%, 500px); flex-wrap: wrap; align-items: end; min-width: 0; gap: inherit; }
.filter-range { flex: 1 1 min(100%, 360px); min-width: 0; }
.filter-actions { margin-inline-start: auto; }
.acquisition-table-toolbar { margin: 12px var(--data-inset) var(--pw-list-gap); }
.table-scroll { width: 100%; padding: 0 var(--data-inset); min-width: 0; }
.recent-hint { color: var(--text-secondary); font-size: 13px; }
.pagination-scroll { width: 100%; padding: 0 var(--data-inset) 24px; }
.pagination { display: flex; justify-content: flex-start; flex-wrap: wrap; row-gap: 8px; }
.message { padding: 20px var(--data-inset); color: var(--text-secondary); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
@container (max-width: 640px) {
  .data-card { --data-inset: 16px; }
  .data-card :deep(.base-card__header) { padding-inline: var(--data-inset); }
}

@container (max-width: 180px) {
  .data-card :deep(.base-card__header) { padding: 12px 6px; gap: 8px; }
  .data-card :deep(.base-card__title-wrap), .data-card :deep(.base-card__actions) { width: 100%; min-width: 0; }
  .data-card :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
  .data-card :deep(.table-actions) { width: 100%; }
  .data-card { --data-inset: 6px; }
  .filter-form { gap: 8px; }
  .filter-form :deep(.ant-form-item-label) { white-space: normal; height: auto; line-height: 1.4; overflow-wrap: anywhere; }
}
</style>
