<!-- 停机、故障及保养台账。固定字段和扩展字段均通过私有 HTTP API 读取。 -->
<template>
  <div class="page-layout">
    <BaseCard class="record-card">
      <template #title>
        <h3 class="card-title">{{ title }}</h3>
        <el-tooltip :content="label('timeHelp.' + config.title)" placement="bottom-start"
          :trigger="['hover', 'focus']" :trigger-keys="[]">
          <button type="button" class="title-help" :aria-label="label('timeHelpLabel')"
            @click="$event.currentTarget.focus()" @keydown.esc.stop="$event.currentTarget.blur()">
            <el-icon><QuestionFilled /></el-icon>
          </button>
        </el-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="loading || !!loadError" @click="open('new')">{{ t('common.add') }}</ActionButton>
          <ActionButton v-if="isLog" :loading="loading" @click="load">{{ t('maintenance.log.actions.updateCycle') }}</ActionButton>
          <el-tooltip :content="label('resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ label('resetWidths') }}</ActionButton>
          </el-tooltip>
          <ActionButton :loading="loading" @click="load">{{ label('refresh') }}</ActionButton>
        </div>
      </template>
      <el-form class="filter-section" label-position="top" size="large" @submit.prevent="search">
        <el-form-item class="filter-object" :label="label(config.objectFilter)">
          <el-input v-model="draftFilter[config.objectFilter]" clearable />
        </el-form-item>
        <el-form-item :label="label('status')">
          <el-select v-model="draftFilter.status" clearable>
            <el-option v-for="value in config.status" :key="value" :label="statusLabel(value)" :value="value" />
          </el-select>
        </el-form-item>
        <el-form-item :label="label('source')"><el-input v-model="draftFilter.source" clearable /></el-form-item>
        <el-form-item v-if="kind === 'stop-records'" :label="label('shift')">
          <el-input v-model="draftFilter.shift" clearable />
        </el-form-item>
        <div class="filter-tail">
          <el-form-item v-if="kind !== 'fault-logs'" class="filter-type" :label="label(isLog ? 'maintenanceType' : 'stopType')">
            <el-select v-model="draftFilter[isLog ? 'maintenanceType' : 'stopType']" clearable>
              <el-option v-for="[value, text] in choices(isLog ? 'maintenanceType' : 'stopType')"
                :key="value" :label="text" :value="value" />
            </el-select>
          </el-form-item>
          <div class="filter-time-actions">
            <el-form-item class="filter-time" :label="label('timeRange')">
              <el-date-picker v-model="draftRange" :type="config.time === 'date' ? 'daterange' : 'datetimerange'"
                :value-format="config.time === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'"
                :start-placeholder="label('rangeStart')" :end-placeholder="label('rangeEnd')" />
            </el-form-item>
            <div class="table-actions filter-actions">
              <ActionButton native-type="submit" variant="primary">{{ t('common.search') }}</ActionButton>
              <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
            </div>
          </div>
        </div>
      </el-form>
      <div class="table-scroll">
        <el-alert v-if="loadError" role="alert" type="error" :closable="false" :title="loadError" />
        <el-table v-else :key="kind + columns.version.value" v-loading="loading" :data="rows" row-key="id"
          stripe border class="vibe-table" :empty-text="label('empty')" @header-dragend="columns.onHeaderDragEnd">
          <el-table-column v-for="[key, type] in tableFields" :key="key" :prop="key" :label="label(key)"
            :width="flexibleColumns.has(key) ? undefined : columns.widths[key]"
            :min-width="flexibleColumns.has(key) ? columns.widths[key] : 90" show-overflow-tooltip>
            <template #default="{ row }">
              <el-tag v-if="key === 'status'" :type="statusTone(row.status)">{{ statusLabel(row.status) }}</el-tag>
              <span v-else>{{ cell(row, key, type) }}</span>
            </template>
          </el-table-column>
          <el-table-column v-for="field in visibleFields" :key="field.fieldKey" :prop="dynamicKey(field)"
            :label="fieldLabel(field)" :width="columns.widths[dynamicKey(field)]" :min-width="90" show-overflow-tooltip>
            <template #default="{ row }">{{ display(row.items?.[field.fieldKey]) }}</template>
          </el-table-column>
          <TableActionColumn :label="label('actions')">
            <template #default="{ row }">
              <div class="row-actions">
                <ActionButton variant="row" @click="open('view', row)">{{ label('view') }}</ActionButton>
                <ActionButton variant="row" @click="open('edit', row)">{{ label('edit') }}</ActionButton>
                <ActionButton v-if="isLog" variant="success" @click="open('complete', row)">{{ t('maintenance.log.actions.complete') }}</ActionButton>
                <ActionButton variant="danger" @click="open('delete', row)">{{ label('delete') }}</ActionButton>
              </div>
            </template>
          </TableActionColumn>
        </el-table>
      </div>
      <div class="pagination-row">
        <el-pagination v-model:current-page="page" v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]" :total="total" layout="total, sizes, prev, pager, next" @change="load" />
      </div>
    </BaseCard>

    <el-dialog v-model="dialog" :title="dialogTitle" :show-close="false" align-center destroy-on-close
      width="min(760px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog"
      :close-on-click-modal="true" @closed="clearDialog">
      <el-alert v-if="dialogError" type="error" :closable="false" :title="dialogError" role="alert" />
      <p v-if="mode === 'delete'">{{ label('deleteConfirm') }}</p>
      <div v-else-if="mode === 'view'" v-loading="detailLoading">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ label('fixed') }}</h3>
          <dl class="dialog-form-grid">
            <div v-for="[key, type] in detailFields" :key="key"><dt>{{ label(key) }}</dt><dd>{{ cell(form, key, type) }}</dd></div>
          </dl>
        </section>
        <section v-if="Object.keys(form.items || {}).length" class="dialog-section">
          <h3 class="dialog-section__title">{{ label('custom') }}</h3>
          <dl class="dialog-form-grid">
            <div v-for="(value, key) in form.items" :key="key"><dt>{{ definitionLabel(key) }}</dt><dd>{{ display(value) }}</dd></div>
          </dl>
        </section>
      </div>
      <el-form v-else v-loading="detailLoading" label-position="top" @submit.prevent="submit">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ label('fixed') }}</h3>
          <div class="dialog-form-grid">
            <el-form-item v-for="[key, type, required] in editFields" :key="key" :label="label(key)" :required="!!required">
              <el-select v-if="type === 'maintenance'" v-model="form[key]" filterable :disabled="mode !== 'new'" :loading="itemsLoading">
                <el-option v-for="item in maintenanceItems" :key="item.id" :label="item.name" :value="item.id" />
              </el-select>
              <el-select v-else-if="choices(type).length" v-model="form[key]" :clearable="!required">
                <el-option v-for="[value, text] in choices(type)" :key="value" :label="text" :value="value" />
              </el-select>
              <el-date-picker v-else-if="type === 'datetime' || type === 'date'" v-model="form[key]" :type="type"
                :value-format="type === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'" />
              <el-input-number v-else-if="type === 'integer'" v-model="form[key]" :precision="0" :min="1" />
              <el-input v-else v-model="form[key]" :maxlength="limits[key]" />
            </el-form-item>
          </div>
        </section>
        <section v-if="editableFields.length && mode !== 'complete'" class="dialog-section">
          <h3 class="dialog-section__title">{{ label('custom') }}</h3>
          <div class="dialog-form-grid">
            <el-form-item v-for="field in editableFields" :key="field.fieldKey" :label="fieldLabel(field)" :required="field.required && mode === 'new'">
              <el-input-number v-if="field.valueType === 'number'" v-model="customDraft[field.fieldKey]" />
              <el-select v-else-if="field.valueType === 'boolean'" v-model="customDraft[field.fieldKey]" clearable
                :value-on-clear="null">
                <el-option :label="label('yes')" :value="true" />
                <el-option :label="label('no')" :value="false" />
              </el-select>
              <el-input v-else v-model="customDraft[field.fieldKey]" />
              <ActionButton v-if="!field.required && Object.hasOwn(customDraft, field.fieldKey)" size="small"
                @click="customDraft[field.fieldKey] = null">{{ label('clearValue') }}</ActionButton>
            </el-form-item>
          </div>
        </section>
      </el-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="dialog = false">{{ mode === 'view' ? label('close') : t('common.cancel') }}</ActionButton>
          <ActionButton v-if="mode !== 'view'" :variant="mode === 'delete' ? 'danger' : 'primary'" :loading="saving"
            :disabled="detailLoading || !detailReady" @click="submit">
            {{ mode === 'delete' ? label('delete') : t('common.save') }}
          </ActionButton>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { QuestionFilled } from '@element-plus/icons-vue'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createRecord, deleteRecord, readMaintenanceItems, readRecord, readRecords, updateRecord } from '../api/records'
import { maintenanceTypes, recordKinds, stopTypes } from '../records'

const { t, locale } = useI18n()
const props = defineProps({ kind: { type: String, required: true } })
const config = computed(() => recordKinds[props.kind])
const isLog = computed(() => props.kind === 'maintenance-logs')
const title = computed(() => t('maintenance.' + (isLog.value ? 'log.title' : config.value.title)))
const label = key => t('maintenance.record.' + key)
const fieldLabel = field => locale.value === 'zh-CN' ? field.labelZh : field.labelEn
const dynamicKey = field => 'items.' + field.fieldKey
const limits = { lineCode: 64, equipmentCode: 64, faultCode: 64, faultName: 255, reason: 500, shift: 50,
  operator: 50, content: 500, remark: 500 }
const sourceField = ['source', 'source', false, 110]
const flexibleColumns = new Set(['lineCode', 'reason', 'equipmentCode', 'faultName', 'content', 'remark'])
const tableFields = computed(() => {
  const [first, ...rest] = config.value.fields
  return [first, sourceField, ...rest]
})
const detailFields = computed(() => [...config.value.fields, sourceField, ['createdAt', 'datetime'], ['updatedAt', 'datetime']])
const rows = ref([])
const definitions = ref([])
const visibleFields = computed(() => definitions.value.filter(field => field.showInList))
const editableFields = computed(() => definitions.value.filter(field => field.editableOnWeb))
const columns = computed(() => useTableColumnWidths('maintenance.' + props.kind, Object.fromEntries([
  ...tableFields.value.map(([key, , , width]) => [key, { width: width || 140, minWidth: 90, flexible: flexibleColumns.has(key) }]),
  ...visibleFields.value.map(field => [dynamicKey(field), { width: 150, minWidth: 90 }])
])))
const draftFilter = ref({})
const draftRange = ref(null)
const filters = ref({})
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
let loadGeneration = 0

async function load() {
  const generation = ++loadGeneration
  loading.value = true
  loadError.value = ''
  try {
    const result = await readRecords(props.kind, { ...filters.value, page: page.value, pageSize: pageSize.value })
    if (generation !== loadGeneration) return
    rows.value = result.items
    total.value = result.total
    if (JSON.stringify(result.fieldDefinitions) !== JSON.stringify(definitions.value)) definitions.value = result.fieldDefinitions || []
  } catch {
    if (generation === loadGeneration) loadError.value = label('loadFailed')
  } finally {
    if (generation === loadGeneration) loading.value = false
  }
}
function search() {
  const query = Object.fromEntries(Object.entries(draftFilter.value).filter(([, value]) => value))
  if (draftRange.value?.length) {
    const [start, end] = draftRange.value
    if (isLog.value) Object.assign(query, { startDate: start, endDate: end })
    else Object.assign(query, { startTime: shanghaiInputToRfc3339(start), endTime: shanghaiInputToRfc3339(end) })
  }
  filters.value = query
  page.value = 1
  load()
}
function resetFilters() {
  draftFilter.value = {}
  draftRange.value = null
  search()
}

const dialog = ref(false)
const mode = ref('view')
const form = ref({})
const customDraft = ref({})
const detailLoading = ref(false)
const detailReady = ref(false)
const saving = ref(false)
const dialogError = ref('')
let dialogGeneration = 0
const dialogTitle = computed(() => title.value + ' · ' + label(mode.value))
const editFields = computed(() => mode.value === 'complete'
  ? [['lastDate', 'date', true], ['operator', 'text', true], ['remark', 'text']]
  : config.value.fields.filter(([, type]) => type !== 'calculated'))
const maintenanceItems = ref([])
const itemsLoading = ref(false)
let itemsGeneration = 0
async function loadItems() {
  const generation = ++itemsGeneration
  itemsLoading.value = true
  try {
    let page = 1
    const result = await readMaintenanceItems({ page, pageSize: 100 })
    const options = [...result.items]
    while (options.length < result.total && generation === itemsGeneration) {
      const next = await readMaintenanceItems({ page: ++page, pageSize: 100 })
      if (!next.items.length) break
      options.push(...next.items)
    }
    if (generation === itemsGeneration) maintenanceItems.value = options
  } catch {
    if (generation === itemsGeneration) dialogError.value = label('loadFailed')
  } finally {
    if (generation === itemsGeneration) itemsLoading.value = false
  }
}
function clearDialog() {
  dialogGeneration++
  itemsGeneration++
  detailLoading.value = false
  detailReady.value = false
}
async function open(nextMode, row = {}) {
  const generation = ++dialogGeneration
  const kind = props.kind
  mode.value = nextMode
  form.value = { ...row }
  customDraft.value = {}
  dialogError.value = ''
  detailLoading.value = false
  detailReady.value = false
  if (nextMode === 'new') {
    form.value = { status: config.value.status[0] }
    if (kind === 'stop-records') form.value.startTime = formatShanghaiDateTime(new Date())
    if (kind === 'fault-logs') form.value.occurredAt = formatShanghaiDateTime(new Date())
    if (isLog.value) {
      form.value.lastDate = formatShanghaiDateTime(new Date()).slice(0, 10)
      loadItems()
    }
  }
  dialog.value = true
  if (nextMode === 'new' || nextMode === 'delete') {
    detailReady.value = true
    return
  }
  if (isLog.value) {
    maintenanceItems.value = [{ id: row.maintenanceId, name: row.maintenanceName || String(row.maintenanceId) }]
  }
  detailLoading.value = true
  try {
    const detail = await readRecord(kind, row.id)
    if (generation !== dialogGeneration) return
    form.value = { ...row, ...detail, maintenanceName: row.maintenanceName }
    if (nextMode === 'edit') {
      for (const [key, type] of config.value.fields) {
        if (type === 'datetime' && form.value[key]) form.value[key] = formatShanghaiDateTime(form.value[key])
      }
      const values = detail.items || {}
      customDraft.value = Object.fromEntries(editableFields.value.filter(field => Object.hasOwn(values, field.fieldKey))
        .map(field => [field.fieldKey, values[field.fieldKey]]))
    }
    if (nextMode === 'complete') form.value.lastDate = formatShanghaiDateTime(new Date()).slice(0, 10)
    detailReady.value = true
  } catch {
    if (generation === dialogGeneration) dialogError.value = label('loadFailed')
  } finally {
    if (generation === dialogGeneration) detailLoading.value = false
  }
}
function payload() {
  const values = {}
  for (const [key, type, required] of editFields.value) {
    const value = typeof form.value[key] === 'string' ? form.value[key].trim() : form.value[key]
    if (required && (mode.value === 'new' || key !== 'lineCode') && (value == null || value === '')) throw Error(label('required'))
    if (value === undefined || (type === 'maintenance' && mode.value !== 'new')) continue
    values[key] = type === 'datetime' && value ? shanghaiInputToRfc3339(value) : value === '' ? null : value
    if (type === 'datetime' && value && !values[key]) throw Error(label('invalidTime'))
  }
  if (mode.value !== 'complete') {
    values.items = Object.fromEntries(Object.entries(customDraft.value).filter(([, value]) => value !== undefined))
    if (mode.value === 'new' && editableFields.value.some(field => field.required && values.items[field.fieldKey] == null)) {
      throw Error(label('required'))
    }
  }
  if (props.kind === 'stop-records') {
    if (values.endTime && new Date(values.endTime) < new Date(values.startTime)) throw Error(label('invalidTime'))
    values.duration = values.endTime ? Math.round((new Date(values.endTime) - new Date(values.startTime)) / 60000) : 0
  }
  if (props.kind === 'fault-logs' && values.recoveredAt && new Date(values.recoveredAt) < new Date(values.occurredAt)) {
    throw Error(label('invalidTime'))
  }
  if (isLog.value && mode.value !== 'complete' && values.lastDate && values.cycleDays) {
    const next = new Date(Date.parse(values.lastDate + 'T00:00:00Z') + values.cycleDays * 86400000)
    values.nextDate = next.toISOString().slice(0, 10)
    const today = formatShanghaiDateTime(new Date()).slice(0, 10)
    const days = (Date.parse(values.nextDate) - Date.parse(today)) / 86400000
    values.status = days < 0 ? 'overdue' : days <= 7 ? 'warning' : 'normal'
  }
  if (mode.value === 'complete') values.status = 'normal'
  return values
}
async function submit() {
  if (saving.value || !detailReady.value) return
  const generation = dialogGeneration
  const kind = props.kind
  const action = mode.value
  const id = form.value.id
  let values
  dialogError.value = ''
  try {
    if (action !== 'delete') values = payload()
  } catch (error) {
    dialogError.value = error.message
    return
  }
  saving.value = true
  try {
    if (action === 'delete') await deleteRecord(kind, id)
    else if (action === 'new') await createRecord(kind, values)
    else await updateRecord(kind, id, values)
    if (generation === dialogGeneration) dialog.value = false
    if (kind === props.kind) {
      if (action === 'new') page.value = 1
      if (action === 'delete' && rows.value.length === 1 && page.value > 1) page.value--
      await load()
    }
  } catch {
    if (generation === dialogGeneration) dialogError.value = label('saveFailed')
  } finally {
    saving.value = false
  }
}
function statusLabel(value) {
  if (value == null || value === '') return '—'
  const key = isLog.value ? 'maintenance.log.status.' + value : 'maintenance.record.states.' + value
  const text = t(key)
  return text === key ? value : text
}
const statusTone = status => ['active', 'overdue'].includes(status) ? 'danger'
  : ['open', 'warning', 'pending'].includes(status) ? 'warning' : 'success'
const display = value => value == null || value === '' ? '—' : typeof value === 'boolean' ? label(value ? 'yes' : 'no') : value
const definitionLabel = key => {
  const field = definitions.value.find(item => item.fieldKey === key)
  return field ? fieldLabel(field) : key
}
function choices(type) {
  if (type === 'status') return config.value.status.map(value => [value, statusLabel(value)])
  if (type === 'maintenanceType') return maintenanceTypes.map(value => [value, t('maintenance.log.type.' + value)])
  if (type === 'stopType') return stopTypes.map(value => [value, t('maintenance.record.stopTypes.' + value)])
  return []
}
function cell(row, key, type) {
  if (key === 'status') return statusLabel(row[key])
  if (key === 'source' && row[key] === 'web') return label('sourceWeb')
  if (type === 'datetime') return display(formatShanghaiDateTime(row[key]))
  if (type === 'maintenance') return display(row.maintenanceName ?? row[key])
  return choices(type).find(([value]) => value === row[key])?.[1] ?? display(row[key])
}
watch(() => props.kind, () => {
  dialog.value = false
  clearDialog()
  rows.value = []
  definitions.value = []
  resetFilters()
}, { immediate: true })
</script>

<style scoped>
.record-card :deep(.base-card__body) { padding: 0; }
.card-title {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.title-help {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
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
.title-help:hover { color: var(--primary); }
.title-help:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.filter-section, .table-scroll, .pagination-row { padding-inline: var(--space-lg); }
.filter-section { display: flex; align-items: end; flex-wrap: wrap; gap: 12px; padding-block: 16px; border-bottom: 1px solid var(--border-secondary); }
.filter-tail, .filter-time-actions {
  display: flex;
  flex: 3 1 450px;
  align-items: end;
  flex-wrap: wrap;
  gap: inherit;
  min-width: 0;
}
/* 类型筛选为 116px，和时间操作组之间保留 12px 的列间距。 */
.filter-tail:has(.filter-type) { flex-basis: 578px; }
.filter-section :deep(.el-form-item) { flex: 1 1 116px; min-width: min(116px, 100%); margin: 0; }
.filter-section :deep(.filter-object) { flex-basis: 178px; min-width: min(156px, 100%); }
.filter-section :deep(.filter-time) { flex: 2 1 286px; min-width: min(260px, 100%); }
.filter-section :deep(.el-form-item__label) { height: auto; line-height: 1.4; white-space: normal; }
.filter-section :deep(.el-input), .filter-section :deep(.el-select), .filter-section :deep(.el-date-editor) { width: 100%; min-width: 0; }
.filter-actions { margin-inline-start: auto; }
.table-scroll { overflow-x: auto; padding-block-start: 20px; }
.pagination-row { display: flex; padding-block: 18px 24px; overflow-x: auto; }
dt { color: var(--text-secondary); }
dd { margin: 4px 0 0; overflow-wrap: anywhere; }

/* 共享外壳的桌面最小宽度为 1280px，台账在平板上仍按可视区排版。 */
@media (768px < width < 1280px) {
  .page-layout { max-width: calc(100% - (1280px - 100vw)); }
}
</style>
