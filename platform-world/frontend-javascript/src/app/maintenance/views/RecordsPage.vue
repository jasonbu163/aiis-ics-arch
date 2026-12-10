<!-- 停机、故障及保养台账。固定字段和扩展字段均通过私有 HTTP API 读取。 -->
<template>
  <div class="page-layout">
    <BaseCard class="record-card">
      <template #title>
        <h3 class="card-title">{{ title }}</h3>
        <a-tooltip placement="bottomLeft" color="#252a32" :open="timeHelpOpen" @open-change="timeHelpOpen = $event"
          :trigger="['hover', 'focus']" :title="label('timeHelp.' + config.title)">
          <button type="button" class="title-help" :aria-label="label('timeHelpLabel')"
            @click="timeHelpOpen = true" @keydown.esc.stop="timeHelpOpen = false">
            <span class="pw-icon"><QuestionFilled /></span>
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="loading || !!loadError" @click="open('new', undefined, $event)">{{ t('common.add') }}</ActionButton>
          <ActionButton v-if="isLog" :loading="loading" @click="load">{{ t('maintenance.log.actions.updateCycle') }}</ActionButton>
          <ActionButton :loading="loading" @click="load">{{ label('refresh') }}</ActionButton>
        </div>
      </template>
      <a-form class="filter-section pw-card-tools" @submit.prevent="search" layout="vertical">
        <a-form-item class="filter-object" :label="label(config.objectFilter)">
          <a-input v-model:value="draftFilter[config.objectFilter]" allow-clear />
        </a-form-item>
        <a-form-item :label="label('status')">
          <a-select v-model:value="draftFilter.status" allow-clear>
            <a-select-option v-for="value in config.status" :key="value" :value="value">{{ statusLabel(value) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="label('source')"><a-input v-model:value="draftFilter.source" allow-clear /></a-form-item>
        <a-form-item v-if="kind === 'stop-records'" :label="label('shift')">
          <a-input v-model:value="draftFilter.shift" allow-clear />
        </a-form-item>
        <div class="filter-tail">
          <a-form-item v-if="kind !== 'fault-logs'" class="filter-type" :label="label(isLog ? 'maintenanceType' : 'stopType')">
            <a-select v-model:value="draftFilter[isLog ? 'maintenanceType' : 'stopType']" allow-clear>
              <a-select-option v-for="[value, text] in choices(isLog ? 'maintenanceType' : 'stopType')" :key="value" :value="value">{{ text }}</a-select-option>
            </a-select>
          </a-form-item>
          <div class="filter-time-actions">
            <a-form-item class="filter-time" :label="label(isLog ? 'maintenanceDateRange' : 'timeRange')">
              <a-range-picker :value-format="config.time === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'" v-model:value="draftRange"
                :show-time="config.time === 'datetime'" :separator="'–'"
                :placeholder="[t('common.rangeStart'), t('common.rangeEnd')]" />
            </a-form-item>
            <div class="pw-card-tool-field filter-actions">
              <div class="table-actions">
                <ActionButton native-type="submit" variant="primary">{{ t('common.search') }}</ActionButton>
                <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
              </div>
            </div>
          </div>
        </div>
      </a-form>
      <div class="pw-list-panel" style="--pw-list-inset: var(--space-lg)">
        <div class="pw-list-toolbar">
          <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="label('resetWidthsHint')">
            <ActionButton size="small" @click="columns.reset">{{ label('resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-alert v-if="loadError" role="alert" type="error" :closable="false" :message="loadError" />
        <a-table v-else :key="kind + columns.version.value" row-key="id" class="vibe-table pw-table-striped pw-list-table" :data-source="rows" bordered :locale="{ emptyText: label('empty') }" :scroll="{ x: &quot;max-content&quot; }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column v-for="[key, type] in tableFields" :key="key" :width="columns.widths[key]" :min-width="90" :title="label(key)" :data-index="key" :ellipsis="true" :resizable="true">
            <template #default="{ record: row }">
              <a-tag v-if="key === 'status'" :color="statusTone(row.status)">{{ statusLabel(row.status) }}</a-tag>
              <span v-else>{{ cell(row, key, type) }}</span>
            </template>
          </a-table-column>
          <a-table-column v-for="field in visibleFields" :key="field.fieldKey" :width="columns.widths[dynamicKey(field)]" :min-width="90" :title="fieldLabel(field)" :data-index="dynamicKey(field)" :ellipsis="true" :resizable="true">
            <template #default="{ record: row }">{{ display(row.items?.[field.fieldKey]) }}</template>
          </a-table-column>
          <a-table-column :title="label('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
              <div class="row-actions">
                <ActionButton variant="secondary" size="small" @click="open('view', row, $event)">{{ label('view') }}</ActionButton>
                <ActionButton variant="row" @click="open('edit', row, $event)">{{ label('edit') }}</ActionButton>
                <ActionButton v-if="isLog" variant="success" @click="open('complete', row, $event)">{{ t('maintenance.log.actions.complete') }}</ActionButton>
                <ActionButton variant="danger" size="small" @click="open('delete', row, $event)">{{ label('delete') }}</ActionButton>
              </div>
            </div></template>
          </a-table-column>
        </a-table>
        <PwPagination v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]" :total="total" @change="load" :show-size-changer="true" :show-quick-jumper="false" />
      </div>
    </BaseCard>

    <a-modal :title="dialogTitle" destroy-on-close :width="mode === 'delete' ? 'min(416px, calc(100vw - 24px))' : 'min(760px, calc(100vw - 24px))'" class="standard-form-dialog compact-form-dialog" :class="{ 'pw-compact-confirm': mode === 'delete' }" :keyboard="!saving" :open="dialog" :mask-closable="!saving" :closable="false" centered @cancel="!saving && (dialog = false)" :focus-trigger-after-close="false" :after-close="finishDialogClose">
      <a-alert v-if="dialogError" type="error" :closable="false" role="alert" :message="dialogError" />
      <div v-if="mode === 'delete'">
        <p>{{ label('deleteConfirm') }}</p>
        <p class="pw-confirm-target">#{{ form.id }}<template v-if="form.faultName || form.maintenanceName || form.equipmentCode"> · {{ form.faultName || form.maintenanceName || form.equipmentCode }}</template></p>
      </div>
      <div v-else-if="mode === 'view'"  :aria-busy="detailLoading">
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
      <a-form v-else @submit.prevent="submit" layout="vertical"><a-spin :spinning="detailLoading">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ label('fixed') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item v-for="[key, type, required] in editFields" :key="key" :label="label(key)" :required="!!required">
              <a-select v-if="type === 'maintenance'" :disabled="mode !== 'new'" :loading="itemsLoading" v-model:value="form[key]" show-search option-filter-prop="label">
                <a-select-option v-for="item in maintenanceItems" :key="item.id" :value="item.id" :label="item.name">{{ item.name }}</a-select-option>
              </a-select>
              <a-select v-else-if="choices(type).length" v-model:value="form[key]" :allow-clear="!required">
                <a-select-option v-for="[value, text] in choices(type)" :key="value" :value="value">{{ text }}</a-select-option>
              </a-select>
              <a-date-picker v-else-if="type === 'datetime' || type === 'date'" :value-format="type === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'" v-model:value="form[key]"
                :show-time="type === 'datetime'" :placeholder="t(type === 'date' ? 'common.selectDate' : 'common.selectDateTime')" />
              <a-input-number v-else-if="type === 'integer'" :precision="0" :min="1" v-model:value="form[key]" />
              <a-input v-else :maxlength="limits[key]" v-model:value="form[key]" />
            </a-form-item>
          </div>
        </section>
        <section v-if="editableFields.length && mode !== 'complete'" class="dialog-section">
          <h3 class="dialog-section__title">{{ label('custom') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item v-for="field in editableFields" :key="field.fieldKey" :label="fieldLabel(field)" :required="field.required && mode === 'new'">
              <div class="pw-field-with-action">
                <a-input-number v-if="field.valueType === 'number'" v-model:value="customDraft[field.fieldKey]" />
                <a-select v-else-if="field.valueType === 'boolean'" v-model:value="customDraft[field.fieldKey]" allow-clear>
                  <a-select-option :value="true">{{ label('yes') }}</a-select-option>
                  <a-select-option :value="false">{{ label('no') }}</a-select-option>
                </a-select>
                <a-input v-else v-model:value="customDraft[field.fieldKey]" />
                <ActionButton v-if="!field.required && Object.hasOwn(customDraft, field.fieldKey)" size="small"
                  :aria-label="`${label('clearValue')} · ${fieldLabel(field)}`" @click="customDraft[field.fieldKey] = null">{{ label('clearValue') }}</ActionButton>
              </div>
            </a-form-item>
          </div>
        </section>
      </a-spin></a-form>
      <template #footer>
        <div class="core-dialog-footer" v-focus-confirm-cancel="dialog && mode === 'delete'">
          <ActionButton :disabled="saving" @click="dialog = false">{{ mode === 'view' ? label('close') : t('common.cancel') }}</ActionButton>
          <ActionButton v-if="mode !== 'view'" :variant="mode === 'delete' ? 'danger' : 'primary'" :loading="saving"
            :disabled="detailLoading || !detailReady" @click="submit">
            {{ mode === 'delete' ? label('delete') : t('common.save') }}
          </ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { useDialogReturnFocus, vFocusConfirmCancel } from '@/components/common/pwFeedback'
import PwPagination from '@/components/common/PwPagination.vue'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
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
const timeHelpOpen = ref(false)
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
const focus = useDialogReturnFocus(() => dialog.value)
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
function finishDialogClose() {
  if (dialog.value) return
  clearDialog()
  focus.restore()
}
function clearDialog() {
  dialogGeneration++
  itemsGeneration++
  detailLoading.value = false
  detailReady.value = false
}
async function open(nextMode, row = {}, event) {
  focus.capture(event?.currentTarget)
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
    if (kind === props.kind) {
      if (action === 'new') page.value = 1
      if (action === 'delete' && rows.value.length === 1 && page.value > 1) page.value--
      await load()
    }
    if (generation === dialogGeneration) dialog.value = false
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
const statusTone = status => ['active', 'overdue'].includes(status) ? 'error'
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
.filter-section { padding-inline: var(--space-lg); }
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
.filter-section :deep(.ant-form-item) { flex: 1 1 116px; min-width: min(116px, 100%); margin: 0; }
.filter-section :deep(.filter-object) { flex-basis: 178px; min-width: min(156px, 100%); }
.filter-section :deep(.filter-time) { flex: 2 1 286px; min-width: min(260px, 100%); }
.filter-section :deep(.ant-input), .filter-section :deep(.ant-select), .filter-section :deep(.ant-picker) { width: 100%; min-width: 0; }
.filter-actions { margin-inline-start: auto; }
dt { color: var(--text-secondary); }
dd { margin: 4px 0 0; overflow-wrap: anywhere; }

@media (768px < width < 1280px) {
  .record-card :deep(.base-card__header) {
    flex-wrap: wrap;
    gap: 8px 16px;
    padding-block: 12px;
  }
  .record-card :deep(.base-card__actions) {
    max-width: 100%;
    margin-inline-start: auto;
  }
}
</style>
