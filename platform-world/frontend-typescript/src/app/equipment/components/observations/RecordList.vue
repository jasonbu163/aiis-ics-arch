<!-- 按任务、设备和采样组管理实时快照或过程历史。 -->
<template>
  <BaseCard class="record-card" :title="isHistory ? t('monitor.observation.processRecords') : tr('snapshots')">
    <template #actions>
      <div class="table-actions">
        <ActionButton :disabled="columnSaving" @click="openColumnSettings">{{ tr('columnSettings') }}</ActionButton>
      </div>
    </template>
    <form class="record-toolbar pw-card-tools" @submit.prevent="search">
      <label class="pw-card-tool-field">
        <span class="pw-card-tool-label">{{ tr('deviceOrSource') }}</span>
        <a-select :placeholder="tr('allConfigs')" v-model:value="filters.equipmentId" allow-clear show-search option-filter-prop="label">
          <a-select-option v-for="device in devices" :key="device.equipmentId" :value="device.equipmentId" :label="recordSourceLabel(device, locale.startsWith('en') ? device.nameEn : device.nameZh)">{{ recordSourceLabel(device, locale.startsWith('en') ? device.nameEn : device.nameZh) }}</a-select-option>
        </a-select>
      </label>
      <label class="pw-card-tool-field">
        <span class="pw-card-tool-label">{{ tr('group') }}</span>
        <a-input v-model:value="filters.groupKey" allow-clear />
      </label>
      <label class="pw-card-tool-field">
        <span class="pw-card-tool-label">{{ tr('taskNo') }}</span>
        <a-input v-model:value="filters.taskNo" allow-clear />
      </label>
      <div class="record-filter-tail" :class="{ 'record-filter-tail--history': isHistory }">
        <label v-if="isHistory" class="record-toolbar__range pw-card-tool-field">
          <span class="pw-card-tool-label">{{ tr('sampledAt') }}</span>
          <a-range-picker value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm:ss" v-model:value="range"
            :show-time="true" :separator="'–'" :placeholder="[t('common.rangeStart'), t('common.rangeEnd')]" />
        </label>
        <div class="record-filter-actions pw-card-tool-field">
          <div class="table-actions">
            <ActionButton variant="primary" native-type="submit">{{ tr('search') }}</ActionButton>
            <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
          </div>
        </div>
      </div>
    </form>
    <div class="pw-list-toolbar">
      <a-tooltip placement="top" :title="tr('resetWidths')">
        <ActionButton size="small" @click="columns.reset">{{ tr('resetWidthsButton') }}</ActionButton>
      </a-tooltip>
    </div>
    <a-alert v-if="failed || columnFailed" type="error" show-icon :closable="false" :message="t('equipment.observation.loadFailed')" />
    <a-table ref="tableRef" :key="columns.version.value" :data-source="items" bordered :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
      <a-table-column :min-width="fixedColumns.id.minWidth" :title="t('equipment.observation.recordId')" data-index="id" :width="columns.widths.id" :resizable="true" />
      <a-table-column :min-width="fixedColumns.taskNo.minWidth" :title="t('equipment.observation.taskNo')" data-index="taskNo" :width="columns.widths.taskNo" :resizable="true" />
      <a-table-column :min-width="fixedColumns.equipmentId.minWidth" :title="t('equipment.observation.deviceOrSource')" data-index="equipmentId" :width="columnWidth('equipmentId')" :resizable="true">
        <template #default="{ record: row }">{{ recordSourceLabel(row, row.equipmentId) }}</template>
      </a-table-column>
      <a-table-column :min-width="fixedColumns.groupKeys.minWidth" :title="t('equipment.observation.group')" data-index="groupKeys" :width="columnWidth('groupKeys')" :resizable="true">
        <template #default="{ record: row }">{{ row.groupKeys?.join(', ') || '—' }}</template>
      </a-table-column>
      <a-table-column :min-width="fixedColumns.observedAt.minWidth" :title="t('equipment.observation.sampledAt')" data-index="observedAt" :width="columns.widths.observedAt" :resizable="true">
        <template #default="{ record: row }">{{ formatShanghaiDateTime(row.observedAt) }}</template>
      </a-table-column>
      <a-table-column :min-width="fixedColumns.quality.minWidth" :title="t('equipment.observation.quality')" data-index="quality" :width="columns.widths.quality" :resizable="true">
        <template #default="{ record: row }">{{ qualityLabel(row.quality) }}</template>
      </a-table-column>
      <a-table-column v-if="isHistory" :min-width="fixedColumns.reviewMark.minWidth" :title="t('equipment.observation.reviewMark')" data-index="reviewMark" :width="columns.widths.reviewMark" :resizable="true">
        <template #default="{ record: row }">{{ reviewLabel(row.reviewMark) }}</template>
      </a-table-column>
      <a-table-column v-for="field in visibleColumns" :key="field.metricKey" :min-width="metricColumnDefaults.minWidth" :title="metricTitle(field)" :data-index="metricField(field.metricKey)" :width="columns.widths[metricField(field.metricKey)]" :resizable="true">
        <template #default="{ record: row }">{{ metricValue(row, field.metricKey) }}</template>
      </a-table-column>
      <a-table-column :title="tr('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
        <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell"><div class="row-actions"><ActionButton size="small" variant="secondary" @click="open(row.id, $event)">{{ t('equipment.observation.detail') }}</ActionButton></div></div></template>
      </a-table-column>
    </a-table>
    <PwPagination :current-page="page" :page-size="pageSize" :total="total" :page-sizes="[10, 20, 50, 100]" @update:current-page="changePage" @update:page-size="changePageSize" :show-size-changer="true" :show-quick-jumper="false" />
    <a-modal class="standard-form-dialog record-column-dialog" width="min(760px, 94vw)" :open="columnDialog" :mask-closable="!columnSaving" :keyboard="!columnSaving" :closable="false" centered @cancel="!columnSaving && (columnDialog = false)">
      <template #title>
        <div class="record-dialog-title">
          <h2 class="pw-dialog-heading">{{ tr('columnSettings') }}</h2>
          <a-tooltip placement="top" :title="tr('columnSettingsHint')">
            <button type="button" class="record-dialog-help" :aria-label="tr('columnSettingsHint')">
              <span class="pw-icon"><QuestionFilled /></span>
            </button>
          </a-tooltip>
        </div>
      </template>
      <form class="record-toolbar column-toolbar" @submit.prevent="searchColumnSettings">
        <label>{{ tr('group') }}
          <a-select :placeholder="tr('allConfigs')" v-model:value="columnFilters.group" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="group in columnGroups" :key="group" :value="group" :label="group">{{ group }}</a-select-option>
          </a-select>
        </label>
        <label>{{ tr('columnVisible') }}
          <a-select :placeholder="tr('allConfigs')" v-model:value="columnFilters.visibility" allow-clear>
            <a-select-option value="shown">{{ tr('yes') }}</a-select-option>
            <a-select-option value="hidden">{{ tr('no') }}</a-select-option>
          </a-select>
        </label>
        <label class="record-toolbar__keyword">{{ tr('configKeyword') }}
          <a-input :placeholder="tr('columnKeywordPlaceholder')" v-model:value="columnFilters.keyword" allow-clear />
        </label>
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ tr('search') }}</ActionButton>
          <ActionButton @click="resetColumnSettings">{{ t('common.reset') }}</ActionButton>
        </div>
      </form>
      <div ref="errorRoot" class="column-table-section">
        <div class="pw-list-toolbar">
          <a-tooltip placement="top" :title="tr('resetWidths')">
            <ActionButton size="small" @click="columnWidths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-table :key="columnWidths.version.value" :row-key="columnKey" :data-source="columnPageRows" bordered :locale="{ emptyText: tr(listColumns.length ? 'noMatchingConfigs' : 'empty') }" :scroll="{ x: 'max-content' }" :pagination="false" @resize-column="(width, column) => columnWidths.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :min-width="columnWidthDefaults.metricKey.minWidth" :title="tr('key')" data-index="metricKey" :width="columnWidths.widths.metricKey" :resizable="true">
            <template #default="{ record: row }"><strong>{{ metricTitle(row) }}</strong><br><small>{{ row.groupKey }} · {{ row.metricKey }}</small>
              <p v-if="columnIssue(row)" :id="errorId(columnKey(row))" class="column-inline-issue">{{ columnIssue(row)?.message }}</p>
            </template>
          </a-table-column>
          <a-table-column :width="columnWidths.widths.enabled" :min-width="100" :title="tr('writeEnabled')" data-index="enabled" :resizable="true">
            <template #default="{ record: row }">{{ tr(row.enabled ? 'yes' : 'no') }}</template>
          </a-table-column>
          <a-table-column :width="columnWidths.widths.listVisible" :min-width="95" :title="tr('columnVisible')" data-index="listVisible" :resizable="true">
            <template #default="{ record: row }">
              <div :data-pw-error-target="columnIssue(row)?.control === 'listVisible' ? columnKey(row) : undefined">
              <a-switch :disabled="columnSaving" v-bind="columnIssue(row)?.control === 'listVisible' ? control(columnKey(row)) : {}" :aria-label="metricTitle(row) + ' · ' + tr('columnVisible')" v-model:checked="row.listVisible" />
              </div>
            </template>
          </a-table-column>
          <a-table-column :width="columnWidths.widths.listOrder" :min-width="176" :title="tr('columnOrder')" data-index="listOrder" :resizable="true">
            <template #default="{ record: row }">
              <div :data-pw-error-target="columnIssue(row)?.control === 'listOrder' ? columnKey(row) : undefined">
              <a-input-number class="column-order-input" v-bind="columnIssue(row)?.control === 'listOrder' ? control(columnKey(row)) : {}" :min="0" :max="2147483647" :precision="0" :disabled="columnSaving" :aria-label="metricTitle(row) + ' · ' + tr('columnOrder')" @change="row.listOrder = $event ?? null" :value="row.listOrder" />
              </div>
            </template>
          </a-table-column>
        </a-table>
        <PwPagination v-model:current-page="columnPage" :page-size="columnPageSize" :total="filteredColumns.length" :show-size-changer="false" :show-quick-jumper="false" />
      </div>
      <template #footer>
        <PwFormErrorSummary :issues="columnIssues" @locate="locateColumnIssue" />
        <div class="core-dialog-footer">
          <ActionButton :disabled="columnSaving" @click="columnDialog = false">{{ tr('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="columnSaving" @click="saveColumnSettings">{{ tr('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
    <a-modal class="standard-form-dialog record-detail-dialog" width="min(820px, 94vw)" destroy-on-close :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="dialog = false" :focus-trigger-after-close="false" :after-close="focus.restore">
      <template #title>
        <h2 class="pw-dialog-heading record-detail-title">{{ tr(isHistory ? 'historyDetail' : 'snapshotDetail') }}</h2>
        <a-tag v-if="detail" :color="detail.quality === 'good' ? 'success' : detail.quality === 'bad' ? 'error' : 'default'">
          {{ tr('quality') }} · {{ qualityLabel(detail.quality) }}
        </a-tag>
      </template>
      <template v-if="detail">
        <section class="record-detail-section">
          <h3>{{ tr('recordOverview') }}</h3>
          <dl class="dialog-form-grid pw-detail-fields">
            <div><dt>{{ tr('recordId') }}</dt><dd>{{ detail.id }}</dd></div>
            <div><dt>{{ tr('taskNo') }}</dt><dd>{{ detail.taskNo }}</dd></div>
            <div><dt>{{ tr('deviceOrSource') }}</dt><dd>{{ recordSourceLabel(detail, detail.equipmentId) }}</dd></div>
            <div><dt>{{ tr('sampledAtShanghai') }}</dt><dd>{{ formatShanghaiDateTime(detail.observedAt) }}</dd></div>
            <div><dt>{{ tr('group') }}</dt><dd>{{ detail.groupKeys?.join(', ') || '—' }}</dd></div>
          </dl>
        </section>
        <section class="record-detail-section">
          <div class="record-detail-heading pw-list-toolbar">
            <h3 class="pw-list-toolbar__start">{{ tr('sampleValues') }} <small>· {{ tr('detailMetricCount', { count: detail.values?.length ?? 0 }) }}</small></h3>
            <a-tooltip placement="top" :title="tr('resetWidths')">
              <ActionButton size="small" @click="detailColumns.reset">{{ tr('resetWidthsButton') }}</ActionButton>
            </a-tooltip>
          </div>
          <a-table :key="detailColumns.version.value" :data-source="detail.values" bordered :scroll="{ x: 'max-content' }" :pagination="false" @resize-column="(width, column) => detailColumns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
            <a-table-column :min-width="detailColumnsDefinitions.nameZh.minWidth" :title="tr('detailMetric')" data-index="nameZh" :width="detailColumns.widths.nameZh" :resizable="true">
              <template #default="{ record: row }">{{ metricTitle(row) }}</template>
            </a-table-column>
            <a-table-column :min-width="detailColumnsDefinitions.metricKey.minWidth" :title="tr('key')" data-index="metricKey" :width="detailColumns.widths.metricKey" :resizable="true" />
            <a-table-column :min-width="detailColumnsDefinitions.value.minWidth" align="right" :title="tr('value')" data-index="value" :width="detailColumns.widths.value" :resizable="true">
              <template #default="{ record: row }"><strong>{{ String(row.value) }}</strong></template>
            </a-table-column>
          </a-table>
          <details class="record-detail-source">
            <summary>{{ tr('detailSource') }}</summary>
            <dl class="dialog-form-grid pw-detail-fields">
              <div><dt>{{ tr('detailProducer') }}</dt><dd>{{ detail.producerId || '—' }}</dd></div>
              <div><dt>{{ tr('detailMapping') }}</dt><dd>{{ detail.mappingId || '—' }}</dd></div>
              <div><dt>{{ tr('detailMappingRevision') }}</dt><dd>{{ detail.mappingRevision || '—' }}</dd></div>
            </dl>
            <pre v-if="detail.sourceRefs != null">{{ JSON.stringify(detail.sourceRefs, null, 2) }}</pre>
          </details>
        </section>
        <section class="record-detail-section">
          <h3>{{ tr('managementRecord') }}</h3>
          <a-form class="dialog-form-grid record-detail-form" :class="{ 'is-history': isHistory }" layout="vertical">
            <a-form-item :label="tr('remark')"><a-textarea v-model:value="edit.remark" /></a-form-item>
            <a-form-item v-if="isHistory" :label="tr('reviewMark')">
              <a-select v-model:value="edit.reviewMark" allow-clear>
                <a-select-option value="abnormal">{{ tr('abnormal') }}</a-select-option>
                <a-select-option value="reviewed">{{ tr('reviewed') }}</a-select-option>
              </a-select>
            </a-form-item>
          </a-form>
        </section>
      </template>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ tr('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" @click="save">{{ tr('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </BaseCard>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/equipment/types'
import { useDialogReturnFocus } from '@/components/common/pwFeedback'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus } from '@/components/common/usePwFormErrorFocus'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { equipmentOptions, latestList, latestDetail, updateLatest, observationListColumns, updateBinding } from '../../api/observations'
import { monitorOptions, historyList, historyDetail, updateHistory } from '@/app/monitor/api/observations'
import { metricField, metricTitle as localizedMetricTitle, metricValue, sourceLabel } from './columnModel'

const props = defineProps({ target: { type: String, required: true } })
const isHistory = computed(() => props.target === 'history')
const { t, locale } = useI18n()
const tr = (key: string, params: Record<string, unknown> = {}) => t(`equipment.observation.${key}`, params)
const fixedColumns = {
  id: { width: 100, minWidth: 80 },
  taskNo: { width: 150, minWidth: 120 }, equipmentId: { width: 150, minWidth: 120, flexible: true },
  groupKeys: { width: 140, minWidth: 110, flexible: true }, observedAt: { width: 190, minWidth: 170 },
  quality: { width: 120, minWidth: 110 }, reviewMark: { width: 130, minWidth: 110 }
}
const metricColumnDefaults = { width: 160, minWidth: 120 }
const columns = shallowRef(useTableColumnWidths(`observation.${props.target}`, fixedColumns))
const detailColumnsDefinitions = {
  metricKey: { width: 190, minWidth: 140 }, nameZh: { width: 180, minWidth: 140 },
  value: { width: 130, minWidth: 100 }
}
const detailColumns = useTableColumnWidths(`observation.${props.target}.detail`, detailColumnsDefinitions)
const columnWidthDefaults = {
  metricKey: { width: 235, minWidth: 140, flexible: true }, enabled: { width: 115, minWidth: 100 },
  listVisible: { width: 105, minWidth: 95 }, listOrder: { width: 184, minWidth: 176 }
}
const columnWidths = shallowRef(useTableColumnWidths(`observation.${props.target}.column-settings`, columnWidthDefaults))
const filters = reactive({ equipmentId: '', groupKey: '', taskNo: '' })
const range = ref<[string,string]>()
let submittedFilters: Record<string,string> = {}
const devices = ref<D.Device[]>([])
const items = ref<D.Sample[]>([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const saving = ref(false)
const failed = ref(false)
const columnFailed = ref(false)
const dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const columnDialog = ref(false)
const columnSaving = ref(false)
const listColumns = ref<D.Slot[]>([])
const visibleColumns = computed(() => listColumns.value.filter(field => field.listVisible))
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(() => {
  const keys = Object.keys(fixedColumns).filter(key => key !== 'reviewMark' || isHistory.value)
  keys.push(...visibleColumns.value.map(field => metricField(field.metricKey)))
  return Object.fromEntries(keys.map(key => [key, columns.value.widths[key]]))
}, () => actionWidth(1), ['equipmentId', 'groupKeys'])
const columnDraft = ref<D.Slot[]>([])
const columnFilters = reactive({ group: '', visibility: '', keyword: '' })
const appliedColumnFilters = ref<{group: string; keyword: string; matchingVisibility: Set<string> | null}>({group: '', keyword: '', matchingVisibility: null})
const columnSaveFailures = ref<{field: D.Slot; reason: string; control: string}[]>([])
const columnKey = (row: D.Slot) => JSON.stringify([row.groupKey, row.slotNo])
const columnIssues = computed(() => columnSaveFailures.value.map(({ field, reason, control }) => ({
  key: columnKey(field), label: `${metricTitle(field)} · ${field.groupKey} · ${field.metricKey}`, message: tr(reason), control
})))
const columnIssue = (row: D.Slot) => columnIssues.value.find(issue => issue.key === columnKey(row))
const { errorRoot, errorId, control, locate } = usePwFormErrorFocus(columnIssues)
const columnPage = ref(1)
const columnPageSize = 8
const columnGroups = computed(() => [...new Set(columnDraft.value.map(field => field.groupKey))])
const matchesColumnKeyword = (field: D.Slot, keyword: string) => !keyword ||
  [field.metricKey, field.nameZh, field.nameEn].some(value => value?.toLowerCase().includes(keyword))
const filteredColumns = computed(() => {
  const { group, matchingVisibility, keyword } = appliedColumnFilters.value
  return columnDraft.value.filter(field => (!group || field.groupKey === group) &&
    (!matchingVisibility || matchingVisibility.has(columnKey(field))) && matchesColumnKeyword(field, keyword))
})
const columnPageRows = computed(() => filteredColumns.value.slice((columnPage.value - 1) * columnPageSize, columnPage.value * columnPageSize))
const detail = ref<D.Sample | null>(null)
const edit = reactive<{ remark: string; reviewMark: 'abnormal' | 'reviewed' | '' }>({ remark: '', reviewMark: '' })
let generation = 0
let detailGeneration = 0
let columnGeneration = 0
let columnDialogGeneration = 0

function recordSourceLabel(row: {sourceKey?: string; sourceName?: string; sourceDeleted?: boolean}, fallback: string) {
  const label = sourceLabel(row, fallback)
  return row.sourceDeleted ? t('equipment.observation.deletedSource', { label }) : label
}

function metricTitle(field: D.Slot) { return localizedMetricTitle(field, locale.value) }
async function loadColumns() {
  const current = ++columnGeneration
  const target = props.target
  try {
    const result = await observationListColumns(target)
    if (current !== columnGeneration || target !== props.target) return
    listColumns.value = result.items
    columnFailed.value = false
    const fields = Object.fromEntries(result.items.map(field => [metricField(field.metricKey), metricColumnDefaults]))
    columns.value = useTableColumnWidths(`observation.${target}`, { ...fixedColumns, ...fields })
  } catch { if (current === columnGeneration) columnFailed.value = true }
}
function openColumnSettings() {
  if (columnSaving.value) return
  columnDialogGeneration++
  columnDraft.value = listColumns.value.map(field => ({ ...field }))
  columnSaveFailures.value = []
  resetColumnSettings()
  columnDialog.value = true
}
function searchColumnSettings() {
  const { group, visibility, keyword } = columnFilters
  const matchingVisibility = visibility
    ? new Set(columnDraft.value.filter(field => field.listVisible === (visibility === 'shown')).map(columnKey))
    : null
  appliedColumnFilters.value = { group, matchingVisibility, keyword: keyword.trim().toLowerCase() }
  columnPage.value = 1
}
function resetColumnSettings() {
  Object.assign(columnFilters, { group: '', visibility: '', keyword: '' })
  searchColumnSettings()
}
async function locateColumnIssue(key: string) {
  const field = columnDraft.value.find(row => columnKey(row) === key)
  if (!field || !columnDialog.value || columnSaving.value) return
  const { group, matchingVisibility, keyword } = appliedColumnFilters.value
  const filters = { ...appliedColumnFilters.value }
  if (group && group !== field.groupKey) filters.group = columnFilters.group = ''
  if (matchingVisibility && !matchingVisibility.has(key)) {
    filters.matchingVisibility = null
    columnFilters.visibility = ''
  }
  if (!matchesColumnKeyword(field, keyword)) filters.keyword = columnFilters.keyword = ''
  appliedColumnFilters.value = filters
  const index = filteredColumns.value.indexOf(field)
  if (index < 0) return
  columnPage.value = Math.floor(index / columnPageSize) + 1
  await locate(key)
}
async function saveColumnSettings() {
  if (!columnDialog.value || columnSaving.value) return
  const request = columnDialogGeneration
  const target = props.target
  const originals = new Map(listColumns.value.map(field => [columnKey(field), field]))
  const edits = columnDraft.value.flatMap(field => {
    const before = originals.get(columnKey(field))
    if (!before) return []
    const changes: Partial<Pick<D.Slot, 'listOrder' | 'listVisible'>> = {}
    if (before.listVisible !== field.listVisible) changes.listVisible = field.listVisible
    if (before.listOrder !== field.listOrder) changes.listOrder = field.listOrder
    return Object.keys(changes).length ? [{ field, changes }] : []
  })
  if (!edits.length) { columnDialog.value = false; return }
  columnSaving.value = true
  columnSaveFailures.value = []
  const saved = new Map(), failures = []
  try {
    for (const { field, changes } of edits) {
      try {
        await updateBinding(target, field.groupKey, field.slotNo, changes)
        saved.set(columnKey(field), changes)
      } catch (error) {
        const reason = apiFailure(error).response?.data?.errorCode === 'equipment_observation.configuration_conflict'
          ? 'columnSaveConflict' : 'columnRetryRow'
        failures.push({ field, reason, control: 'listVisible' in changes ? 'listVisible' : 'listOrder' })
      }
      if (request !== columnDialogGeneration || props.target !== target) return
    }
    listColumns.value = listColumns.value.map(field => ({ ...field, ...saved.get(columnKey(field)) })).sort((a, b) =>
      (a.listOrder ?? Infinity) - (b.listOrder ?? Infinity) || a.groupKey.localeCompare(b.groupKey) || a.metricKey.localeCompare(b.metricKey))
    columnSaveFailures.value = failures
    if (!failures.length) columnDialog.value = false
  } finally { columnSaving.value = false }
  if (failures.length) {
    const first = columnDraft.value.find(row => columnIssue(row))
    if (first) await locateColumnIssue(columnKey(first))
  }
}

function reviewLabel(value: string) {
  if (value === 'abnormal') return t('equipment.observation.abnormal')
  if (value === 'reviewed') return t('equipment.observation.reviewed')
  return value ?? ''
}

function qualityLabel(value: string) {
  if (value === 'good') return t('equipment.observation.qualityGood')
  if (value === 'bad') return t('equipment.observation.qualityBad')
  if (value === 'unknown') return t('equipment.observation.qualityUnknown')
  return value ?? '—'
}

async function load() {
  const current = ++generation
  loading.value = true
  const params = { ...submittedFilters, page: page.value, pageSize: pageSize.value }
  try {
    const result = await (isHistory.value ? historyList(params) : latestList(params))
    if (current === generation) { items.value = result.items; total.value = result.total; failed.value = false }
  } catch { if (current === generation) failed.value = true }
  finally { if (current === generation) loading.value = false }
}
function changePage(nextPage: number) {
  if (nextPage === page.value) return
  page.value = nextPage
  return load()
}
function changePageSize(nextSize: number) {
  if (nextSize === pageSize.value) return
  pageSize.value = nextSize
  page.value = 1
  return load()
}
function search() {
  submittedFilters = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
  if (isHistory.value && range.value?.length === 2) {
    submittedFilters.from = shanghaiInputToRfc3339(range.value[0])
    submittedFilters.to = shanghaiInputToRfc3339(range.value[1])
  }
  page.value = 1
  detailGeneration++
  dialog.value = false
  return load()
}
function resetFilters() {
  Object.assign(filters, { equipmentId: '', groupKey: '', taskNo: '' })
  range.value = undefined
  search()
}
async function open(id: string, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  const current = ++detailGeneration
  try {
    const value = await (isHistory.value ? historyDetail(id) : latestDetail(id))
    if (current !== detailGeneration) return
    detail.value = value
    edit.remark = value.remark || ''
    edit.reviewMark = value.reviewMark === 'abnormal' || value.reviewMark === 'reviewed' ? value.reviewMark : ''
    dialog.value = true
  } catch { if (current === detailGeneration) failed.value = true }
}
async function save() {
  if (!detail.value || saving.value) return
  const current = detailGeneration
  saving.value = true
  try {
    const payload: {remark: string | null; reviewMark?: 'abnormal' | 'reviewed' | null} = { remark: edit.remark || null }
    if (isHistory.value) payload.reviewMark = edit.reviewMark || null
    await (isHistory.value ? updateHistory(detail.value.id, payload) : updateLatest(detail.value.id, payload))
    if (current === detailGeneration) {
      await load()
      if (current === detailGeneration) dialog.value = false
    }
  } catch {
    // The shared request client surfaces the error. Keep the editor and draft intact for retry.
  } finally { saving.value = false }
}
watch(filteredColumns, rows => {
  columnPage.value = Math.min(columnPage.value, Math.max(1, Math.ceil(rows.length / columnPageSize)))
})
watch(() => props.target, target => {
  columnWidths.value = useTableColumnWidths(`observation.${target}.column-settings`, columnWidthDefaults)
  generation++; detailGeneration++; columnGeneration++; columnDialogGeneration++
  submittedFilters = {}
  items.value = []; listColumns.value = []; page.value = 1; total.value = 0
  dialog.value = false; columnDialog.value = false
  loadColumns(); load()
})
onBeforeUnmount(() => { columnDialogGeneration++ })
onMounted(async () => {
  try { devices.value = await (isHistory.value ? monitorOptions(true) : equipmentOptions(true)); await Promise.all([load(), loadColumns()]) }
  catch { failed.value = true }
})
</script>

<style scoped>
.record-card { height: auto; min-width: 0; }
.record-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 10px; }
.record-card :deep(.base-card__actions) { min-width: 0; max-width: 100%; }
.record-toolbar {
  --record-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 10px 16px;
  margin: 0 calc(-1 * var(--record-inset)) 16px;
  padding: 0 var(--record-inset) 16px;
  border-bottom: 1px solid var(--border-secondary);
}
.record-toolbar label { flex: 1 1 130px; min-width: 0; }
.record-toolbar:not(.pw-card-tools) label { display: grid; gap: 6px; color: var(--text-secondary); }
.record-toolbar .record-toolbar__range { flex-basis: 310px; }
.record-toolbar .record-toolbar__keyword { flex-grow: 1.5; }
.record-toolbar :deep(.ant-picker), .record-toolbar :deep(.ant-select) { width: 100%; }
.record-filter-tail { display: flex; flex-wrap: wrap; align-items: end; gap: inherit; margin-inline-start: auto; min-width: 0; }
.record-filter-tail--history { flex: 2 1 450px; }
.record-filter-actions, .record-toolbar:not(.pw-card-tools) .table-actions { margin-inline-start: auto; }
:global(.record-column-dialog.ant-modal) {
  --column-dialog-inset: 24px;
  max-width: calc(100vw - 24px);
  padding: 0;
}
:global(:is(.record-column-dialog, .record-detail-dialog) .ant-modal-header) {
  flex: none;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 16px;
  min-height: 68px;
  padding: 10px var(--space-lg);
}
:global(.record-column-dialog .ant-modal-body) { padding: 0; }
:global(.record-column-dialog .ant-modal-footer) { padding: 16px var(--column-dialog-inset); }
.record-toolbar.column-toolbar { margin: 0; padding: 16px var(--column-dialog-inset); }
.column-table-section { min-width: 0; padding: 16px var(--column-dialog-inset); }
.column-order-input { width: 100%; max-width: 150px; }
.record-dialog-title, .record-detail-heading { display: flex; align-items: center; gap: 8px; }
.record-dialog-title h2.pw-dialog-heading, h2.record-detail-title.pw-dialog-heading {
  margin: 0;
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
}
.record-detail-heading h3 { margin: 0; }
.record-detail-heading { justify-content: space-between; gap: 12px; margin-bottom: 8px; }
:global(.record-detail-dialog.ant-modal) {
  --detail-inset: 24px;
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 24px);
  max-height: calc(100dvh - 24px);
  padding: 0;
}
:global(.record-detail-dialog .ant-modal-body) {
  min-height: 0;
  padding: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
:global(.record-detail-dialog .ant-modal-footer) {
  flex: none;
  padding: 12px var(--detail-inset);
}
.record-detail-title { min-width: 0; overflow-wrap: anywhere; }
.record-detail-heading small { color: var(--text-secondary); }
.record-detail-section { min-width: 0; padding: 14px var(--detail-inset); }
.record-detail-section + .record-detail-section { border-top: 1px solid var(--border-secondary); }
.record-detail-section h3 { margin: 0 0 8px; font-size: 15px; }
.record-detail-section .record-detail-heading h3 { margin: 0; }
.record-detail-source { margin-top: 10px; }
.record-detail-source summary { width: fit-content; color: var(--text-secondary); cursor: pointer; }
.record-detail-source .pw-detail-fields { margin-top: 8px; }
.record-detail-source pre { margin-bottom: 0; padding: 8px; background: var(--bg-secondary); border-radius: 8px; }
.record-detail-form { grid-template-columns: minmax(0, 1fr); }
.record-detail-form.is-history { grid-template-columns: minmax(0, 1fr) minmax(140px, 25%); }
.record-detail-form :deep(.ant-form-item) { margin-bottom: 0; }
.record-dialog-help { display: inline-grid; place-items: center; border: 0; background: transparent; color: var(--text-secondary); cursor: pointer; }
.ant-pagination { margin-top: 14px; max-width: 100%; overflow-x: auto; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; }
@media (max-width: 768px) {
  :global(:is(.record-column-dialog, .record-detail-dialog) .ant-modal-header) {
    min-height: 60px;
    padding-inline: 18px;
  }
  :global(.record-column-dialog.ant-modal) { --column-dialog-inset: 12px; }
  :global(.record-detail-dialog.ant-modal) { --detail-inset: 14px; }
  .record-detail-form.is-history { grid-template-columns: minmax(0, 1fr); }
  .record-toolbar:not(.column-toolbar) { --record-inset: 18px; }
  .record-toolbar .record-toolbar__range { flex-basis: 100%; }
}
</style>
