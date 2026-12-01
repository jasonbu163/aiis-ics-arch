<!-- 文件路径: /frontend-js/src/app/acquisition-data/views/history/index.vue
     功能描述: 以上海采集时间查询分页样本及只读详情。 -->
<template>
  <div ref="pageRoot" class="page-layout" :style="{ paddingTop: `${pagePadding}px` }">
    <BaseCard class="data-card">
      <template #title>
        <h3 class="card-title">{{ $t('acquisition-data.history') }}</h3>
        <el-tooltip placement="bottom-start" :trigger="['hover', 'focus']" :trigger-keys="[]">
          <template #content>
            <div class="help-content">
              <p>{{ $t('acquisition-data.timeZone') }}</p>
              <p>{{ $t('acquisition-data.retention') }}</p>
            </div>
          </template>
          <button class="help-trigger" type="button" :aria-label="$t('acquisition-data.help')" @click="$event.currentTarget.focus()" @keydown.esc.stop="$event.currentTarget.blur()">
            <el-icon><QuestionFilled /></el-icon>
          </button>
        </el-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <el-tooltip :content="$t('acquisition-data.resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ $t('acquisition-data.resetWidths') }}</ActionButton>
          </el-tooltip>
        </div>
      </template>
      <div class="filter-section">
        <el-form class="filter-form" label-position="top" @submit.prevent="submit">
          <el-form-item :label="$t('acquisition-data.plc')">
            <el-select v-model="plcId" :title="plcId || undefined" :aria-label="plcId ? $t('acquisition-data.selectedPlc', { plcId }) : $t('acquisition-data.plc')" :placeholder="$t('acquisition-data.selectPlc')" :disabled="optionsState !== 'ready' || !options.length" clearable>
              <el-option v-for="item in options" :key="item.plcId" class="plc-option" :label="item.plcId" :value="item.plcId">
                <span>{{ item.plcId }}</span>
              </el-option>
            </el-select>
          </el-form-item>
          <el-form-item :label="$t('acquisition-data.db')">
            <el-select v-model="dbNumber" :placeholder="$t('acquisition-data.selectDb')" :disabled="optionsState !== 'ready' || !options.length" clearable>
              <el-option v-for="db in dbNumbers" :key="db" :label="`DB${db}`" :value="db" />
            </el-select>
          </el-form-item>
          <el-form-item class="date-form-item" :label="$t('acquisition-data.from')">
            <div class="date-standard">
              <el-input v-model="from" :aria-label="$t('acquisition-data.from')" :placeholder="$t('acquisition-data.dateTimePlaceholder')" clearable @keydown.enter.prevent="submit" />
              <button class="date-picker-button" type="button" :aria-label="$t('acquisition-data.selectFromDateTime')" :title="$t('acquisition-data.selectFromDateTime')" @click="openDateTimePicker(fromPicker, 'from')"><el-icon><Calendar /></el-icon></button>
            </div>
            <div class="date-narrow">
              <el-input v-model="from" type="textarea" :rows="3" :aria-label="$t('acquisition-data.from')" :placeholder="$t('acquisition-data.dateTimePlaceholder')" @keydown.enter.prevent="submit" />
              <button class="date-picker-button" type="button" :aria-label="$t('acquisition-data.selectFromDateTime')" :title="$t('acquisition-data.selectFromDateTime')" @click="openDateTimePicker(fromPicker, 'from')"><el-icon><Calendar /></el-icon></button>
            </div>
            <input ref="fromPicker" class="date-native-picker" :class="{ 'is-visible': pickerFallback === 'from' }" type="datetime-local" step="1" :value="toNativeDateTime(from)" :aria-label="$t('acquisition-data.selectFromDateTime')" :tabindex="pickerFallback === 'from' ? 0 : -1" @input="selectDateTime('from', $event)">
          </el-form-item>
          <el-form-item class="date-form-item" :label="$t('acquisition-data.to')">
            <div class="date-standard">
              <el-input v-model="to" :aria-label="$t('acquisition-data.to')" :placeholder="$t('acquisition-data.dateTimePlaceholder')" clearable @keydown.enter.prevent="submit" />
              <button class="date-picker-button" type="button" :aria-label="$t('acquisition-data.selectToDateTime')" :title="$t('acquisition-data.selectToDateTime')" @click="openDateTimePicker(toPicker, 'to')"><el-icon><Calendar /></el-icon></button>
            </div>
            <div class="date-narrow">
              <el-input v-model="to" type="textarea" :rows="3" :aria-label="$t('acquisition-data.to')" :placeholder="$t('acquisition-data.dateTimePlaceholder')" @keydown.enter.prevent="submit" />
              <button class="date-picker-button" type="button" :aria-label="$t('acquisition-data.selectToDateTime')" :title="$t('acquisition-data.selectToDateTime')" @click="openDateTimePicker(toPicker, 'to')"><el-icon><Calendar /></el-icon></button>
            </div>
            <input ref="toPicker" class="date-native-picker" :class="{ 'is-visible': pickerFallback === 'to' }" type="datetime-local" step="1" :value="toNativeDateTime(to)" :aria-label="$t('acquisition-data.selectToDateTime')" :tabindex="pickerFallback === 'to' ? 0 : -1" @input="selectDateTime('to', $event)">
          </el-form-item>
          <el-form-item class="filter-actions"><ActionButton variant="primary" :disabled="optionsState !== 'ready' || !options.length" :loading="state === 'loading'" @click="submit">{{ $t('acquisition-data.query') }}</ActionButton></el-form-item>
        </el-form>
      </div>
      <div v-if="optionsState !== 'ready'" class="message" role="status">
        {{ $t(`acquisition-data.${optionsState === 'empty' ? 'emptyOptions' : optionsState}`) }}
        <ActionButton v-if="['error', 'forbidden'].includes(optionsState)" size="small" @click="loadOptions">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="state === 'invalid'" class="message" role="alert">{{ $t('acquisition-data.invalidRange') }}</div>
      <div v-else-if="state === 'idle'" class="message" role="status">{{ $t('acquisition-data.queryRange') }}</div>
      <div v-else-if="['error', 'forbidden'].includes(state)" class="message" role="alert">
        {{ $t(`acquisition-data.${state}`) }}
        <ActionButton size="small" @click="loadHistory">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="!options.length && state === 'ready'" class="message" role="status">{{ $t('acquisition-data.emptyOptions') }}</div>
      <template v-else>
        <div class="table-scroll">
          <p v-if="recent" class="recent-hint">{{ $t('acquisition-data.recentHistory') }}</p>
          <el-table :key="columns.version.value" v-loading="state === 'loading'" :data="rows" border stripe class="vibe-table"
            :empty-text="$t(state === 'loading' ? 'acquisition-data.loading' : 'acquisition-data.emptyHistory')" @header-dragend="columns.onHeaderDragEnd">
            <el-table-column prop="plcId" :label="$t('acquisition-data.plc')" :width="columns.widths.plcId" :min-width="120" show-overflow-tooltip />
            <el-table-column prop="dbNumber" :label="$t('acquisition-data.db')" :width="columns.widths.dbNumber" :min-width="80">
              <template #default="{ row }">DB{{ row.dbNumber }}</template>
            </el-table-column>
            <el-table-column prop="sourceType" :label="$t('acquisition-data.columns.sourceType')" :width="columns.widths.sourceType" :min-width="120">
              <template #default="{ row }">{{ $t(`acquisition-data.source.${sourceKey(row.sourceType)}`) }}</template>
            </el-table-column>
            <el-table-column prop="sampleId" :label="$t('acquisition-data.columns.sampleId')" :min-width="columns.widths.sampleId" />
            <el-table-column prop="sampledAt" :label="$t('acquisition-data.columns.sampledAt')" :width="columns.widths.sampledAt" :min-width="170">
              <template #default="{ row }"><span :title="row.sampledAt || ''">{{ formatShanghaiDateTime(row.sampledAt) || $t('acquisition-data.missingTime') }}</span></template>
            </el-table-column>
            <el-table-column prop="groupId" :label="$t('acquisition-data.columns.groupId')" :min-width="columns.widths.groupId">
              <template #default="{ row }">{{ row.groupId ?? '—' }}</template>
            </el-table-column>
            <el-table-column prop="pointCount" :label="$t('acquisition-data.columns.pointCount')" :width="columns.widths.pointCount" :min-width="90" />
            <TableActionColumn :label="$t('acquisition-data.columns.actions')">
              <template #default="{ row }"><div class="row-actions"><ActionButton size="small" variant="row" @click="openDetail(row.id)">{{ $t('acquisition-data.detail') }}</ActionButton></div></template>
            </TableActionColumn>
          </el-table>
        </div>
        <div v-if="state === 'ready' || (state === 'loading' && total > 0)" class="pagination-scroll">
          <el-pagination :current-page="page" :page-size="activePageSize" :page-sizes="recent ? [20, 50] : [20, 50, 100]" :total="total"
            layout="total, sizes, prev, pager, next" class="pagination" @current-change="changePage" @size-change="changeSize" />
        </div>
      </template>
    </BaseCard>
    <HistoryDetailDialog :visible="detailVisible" :state="detailState" :detail="detail" @update:visible="setDetailVisible" @retry="retryDetail" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { Calendar, QuestionFilled } from '@element-plus/icons-vue'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { getHistory, getHistoryDetail } from '../../api/index'
import { useAcquisitionScope, requestStatus, sourceKey } from '../../composables/useAcquisitionScope'
import HistoryDetailDialog from './HistoryDetailDialog.vue'

const { pageRoot, pagePadding, options, optionsState, plcId, dbNumber, dbNumbers, selection, loadOptions } = useAcquisitionScope('history')
const columns = useTableColumnWidths('acquisition-data.history', {
  plcId: { width: 190, minWidth: 120 }, dbNumber: { width: 100, minWidth: 80 }, sourceType: { width: 140, minWidth: 120 },
  sampleId: { width: 260, minWidth: 150, flexible: true }, sampledAt: { width: 200, minWidth: 170 },
  groupId: { width: 190, minWidth: 120, flexible: true }, pointCount: { width: 110, minWidth: 90 }
})
const from = ref('')
const to = ref('')
const recent = computed(() => !from.value.trim() && !to.value.trim())
const fromPicker = ref(null)
const toPicker = ref(null)
const pickerFallback = ref('')
const rows = ref([])
const state = ref('idle')
const page = ref(1)
const pageSize = ref(50)
const recentPageSize = ref(20)
const activePageSize = computed(() => recent.value ? recentPageSize.value : pageSize.value)
const total = ref(0)
const detailVisible = ref(false)
const detailState = ref('idle')
const detail = ref(null)
let submitted = null
let selectedId = ''
let sequence = 0
let detailSequence = 0

// datetime-local 是无时区的日历值，只做文本转换，避免按电脑时区改变上海时间。
function toNativeDateTime(value) {
  return shanghaiInputToRfc3339(value) ? value.replace(' ', 'T') : ''
}
function selectDateTime(field, event) {
  const raw = event.target.value
  if (raw && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(raw)) return
  let value = raw.replace('T', ' ')
  if (value && value.length === 16) value += ':00'
  if (value && !shanghaiInputToRfc3339(value)) return
  if (field === 'from') from.value = value
  else to.value = value
}
function openDateTimePicker(input, field) {
  if (typeof input?.showPicker === 'function') {
    try { input.showPicker(); return } catch { /* 显示原生输入框供手动打开 */ }
  }
  pickerFallback.value = field
  nextTick(() => input?.focus())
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
  submitted = null
  state.value = 'idle'
  clearDetail()
}
watch([plcId, dbNumber, optionsState, from, to], invalidate, { flush: 'sync' })
// 同步清除旧响应，批量合并 PLC 变化触发的 DB 清空，只发送一次请求。
watch([plcId, dbNumber, optionsState, recent], ([plc, db, status, isRecent], [oldPlc, oldDb, oldStatus]) => {
  if (status === 'ready' && (isRecent || plc !== oldPlc || db !== oldDb || status !== oldStatus)) submit()
})

function submit() {
  invalidate()
  if (optionsState.value !== 'ready') return
  if (recent.value) {
    submitted = selection()
    loadHistory()
    return
  }
  const start = shanghaiInputToRfc3339(from.value)
  const end = shanghaiInputToRfc3339(to.value)
  const span = Date.parse(end) - Date.parse(start)
  if (!start || !end || !(span > 0 && span <= 7 * 24 * 60 * 60 * 1000)) { state.value = 'invalid'; return }
  submitted = { ...selection(), from: start, to: end }
  loadHistory()
}
async function loadHistory() {
  if (!submitted || optionsState.value !== 'ready') return
  const current = ++sequence
  rows.value = []
  total.value = 0
  clearDetail()
  state.value = 'loading'
  try {
    const data = await getHistory({ ...submitted, page: page.value, pageSize: activePageSize.value })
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
function changePage(value) { if (page.value !== value) { page.value = value; loadHistory() } }
function changeSize(value) {
  const size = recent.value ? recentPageSize : pageSize
  if (size.value === value) return
  size.value = value
  page.value = 1
  loadHistory()
}
async function openDetail(id) {
  if (typeof id !== 'string' || !/^[1-9][0-9]*$/.test(id) || !rows.value.some(row => row.id === id)) return
  selectedId = id
  detailVisible.value = true
  detail.value = null
  detailState.value = 'loading'
  const current = ++detailSequence
  try {
    const data = await getHistoryDetail(id)
    if (current !== detailSequence) return
    detail.value = data
    detailState.value = 'ready'
  } catch (error) {
    if (current !== detailSequence) return
    const status = error?.response?.status ?? error?.code
    if (status === 401 || status === 403) {
      rows.value = []
      total.value = 0
      state.value = requestStatus(error)
      clearDetail()
    } else {
      detailState.value = status === 404 ? 'unavailable' : requestStatus(error)
    }
  }
}
function retryDetail() { if (selectedId) openDetail(selectedId) }
function setDetailVisible(value) { if (!value) clearDetail() }
onBeforeUnmount(() => { sequence++; detailSequence++ })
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
.date-standard { display: flex; align-items: center; width: 100%; gap: 4px; }
.date-standard :deep(.el-input) { min-width: 0; flex: 1; }
.date-narrow { display: none; }
.date-form-item :deep(.el-form-item__content) { position: relative; }
.date-picker-button { display: inline-flex; align-items: center; justify-content: center; padding: 2px; border: 0; background: transparent; color: var(--text-secondary); font-size: 16px; cursor: pointer; }
.date-picker-button:hover { color: var(--primary); }
.date-picker-button:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.date-native-picker { position: absolute; top: 50%; right: 4px; width: 1px; height: 1px; padding: 0; border: 0; opacity: 0; pointer-events: none; }
.date-native-picker.is-visible { position: static; width: 100%; height: 32px; margin-top: 8px; padding: 4px 8px; border: 1px solid var(--border-secondary); border-radius: 4px; opacity: 1; pointer-events: auto; color: var(--text-primary); background: var(--el-fill-color-blank); }
.filter-section { padding: 16px var(--data-inset); border-bottom: 1px solid var(--border-secondary); }
.filter-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr)); gap: 16px; align-items: end; }
.filter-form :deep(.el-form-item) { margin: 0; }
.filter-form :deep(.el-select), .filter-form :deep(.el-input), .filter-form :deep(.el-date-editor) { width: 100%; }
.table-scroll { width: 100%; padding: 20px var(--data-inset) 0; overflow-x: auto; }
.recent-hint { margin: 0 0 10px; color: var(--text-secondary); font-size: 13px; }
.pagination-scroll { width: 100%; padding: 18px var(--data-inset) 24px; overflow-x: auto; }
.pagination { display: flex; justify-content: flex-start; flex-wrap: wrap; row-gap: 8px; }
.message { padding: 20px var(--data-inset); color: var(--text-secondary); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
@container (max-width: 640px) {
  .data-card { --data-inset: 16px; }
  .data-card :deep(.base-card__header) { padding-inline: var(--data-inset); }
}

@container (min-width: 860px) {
  .filter-form { grid-template-columns: repeat(4, minmax(0, 1fr)) auto; }
}
@container (max-width: 180px) {
  .data-card :deep(.base-card__header) { padding: 12px 6px; gap: 8px; }
  .data-card :deep(.base-card__title-wrap), .data-card :deep(.base-card__actions) { width: 100%; min-width: 0; }
  .data-card :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
  .data-card :deep(.table-actions) { width: 100%; }
  .data-card { --data-inset: 6px; }
  .filter-form { gap: 8px; }
  .filter-form :deep(.el-form-item__label) { white-space: normal; height: auto; line-height: 1.4; overflow-wrap: anywhere; }
  .filter-form :deep(.el-input__wrapper) { padding-inline: 4px; }
}
@container (max-width: 250px) {
  .date-standard { display: none; }
  .date-narrow { display: flex; align-items: flex-start; width: 100%; gap: 4px; }
  .date-narrow :deep(.el-textarea) { min-width: 0; flex: 1; }
  .date-narrow :deep(.el-textarea__inner) { padding: 6px 4px; resize: none; }
}
</style>
