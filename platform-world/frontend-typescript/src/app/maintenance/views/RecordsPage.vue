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
          <ActionButton v-if="canWrite" variant="primary" :disabled="loading || !!loadError" @click="open('new', undefined, $event)">{{ t('common.add') }}</ActionButton>
          <ActionButton :loading="loading" @click="load">{{ label('refresh') }}</ActionButton>
        </div>
      </template>
      <a-form class="filter-section pw-card-tools" @submit.prevent="search" layout="vertical">
        <a-form-item v-for="key in codeFilters" :key="key" class="filter-object" :label="label(key)">
          <a-input v-model:value="draftFilter[key]" allow-clear />
        </a-form-item>
        <a-form-item v-if="config.objectFilter !== 'lineCode'" class="filter-object" :label="label(config.objectFilter)">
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
        <a-table v-else :key="kind + columns.version.value" row-key="id" class="vibe-table pw-table-striped pw-list-table" :data-source="rows" bordered :locale="{ emptyText: label('empty') }" :scroll="{ x: 'max-content' }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
          <a-table-column v-for="[key, type] in tableFields" :key="key" :width="columns.widths[key]" :min-width="90" :title="label(key)" :data-index="key" :ellipsis="true" :resizable="true">
            <template #default="{ record: row }">
              <a-tag v-if="key === 'status' && hasSchedule(row)" :color="statusTone(row.status)">{{ statusLabel(row.status) }}</a-tag>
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
                <ActionButton v-if="canWrite" variant="row" @click="open('edit', row, $event)">{{ label('edit') }}</ActionButton>
                <ActionButton v-if="canWrite" variant="danger" size="small" @click="open('delete', row, $event)">{{ label('delete') }}</ActionButton>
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
        <p class="pw-confirm-target">#{{ form.id }}<template v-if="isLog"> · {{ form.equipmentCode || label('missingCode') }}</template><template v-else-if="form.faultName || form.equipmentCode"> · {{ form.faultName || form.equipmentCode }}</template></p>
      </div>
      <div v-else-if="mode === 'view'" :aria-busy="detailLoading">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ label('fixed') }}</h3>
          <dl class="dialog-form-grid pw-detail-fields">
            <div v-for="[key, type] in detailFields" :key="key"><dt>{{ label(key) }}</dt><dd>{{ cell(form, key, type) }}</dd></div>
          </dl>
        </section>
        <section v-if="Object.keys(form.items || {}).length" class="dialog-section">
          <h3 class="dialog-section__title">{{ label('custom') }}</h3>
          <dl class="dialog-form-grid pw-detail-fields">
            <div v-for="(value, key) in form.items" :key="key"><dt>{{ definitionLabel(key) }}</dt><dd>{{ display(value) }}</dd></div>
          </dl>
        </section>
      </div>
      <a-form v-else ref="errorRoot" :disabled="saving" @submit.prevent="submit" layout="vertical"><a-spin :spinning="detailLoading">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ label('fixed') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item v-for="[key, type, required] in editFields" :key="key" :label="label(key)" :required="!!required" v-bind="errorField(key)">
              <span v-if="type === 'calculated'" role="status">
                {{ key === 'status' ? statusLabel(preview?.status) : display(preview?.nextDate) }}
              </span>
              <span v-else-if="key === 'status' && kind === 'stop-records'" role="status">
                <a-tag v-if="stopStatus" :color="statusTone(stopStatus)">{{ statusLabel(stopStatus) }}</a-tag>
                <template v-else>—</template>
              </span>
              <a-select v-pw-error-control="control(key)" v-else-if="type === 'status' || isConfiguredType(type)" :value="textValue(form[key])" @update:value="form[key] = $event == null ? undefined : String($event)" :allow-clear="!required">
                <a-select-option v-for="[value, text, disabled] in editChoices(type)" :key="value" :value="value" :disabled="!!disabled">{{ text }}</a-select-option>
              </a-select>
              <a-date-picker v-pw-error-control="control(key)" v-else-if="type === 'datetime' || type === 'date'" :value-format="type === 'date' ? 'YYYY-MM-DD' : 'YYYY-MM-DD HH:mm:ss'" :value="textValue(form[key])" @update:value="form[key] = $event == null ? undefined : String($event)"
                :show-time="type === 'datetime'" :placeholder="t(type === 'date' ? 'common.selectDate' : 'common.selectDateTime')" />
              <a-input-number v-bind="control(key)" v-else-if="type === 'integer'" :precision="0" :min="0" :max="2147483647" :value="scalarInput(form[key])" @update:value="form[key] = $event == null ? undefined : Number($event)" />
              <a-input v-bind="control(key)" v-else :placeholder="key === 'equipmentCode' && legacyCode ? label('missingCode') : undefined" :maxlength="limits[key]" :value="scalarInput(form[key])" @update:value="form[key] = $event == null ? undefined : String($event)" />
            </a-form-item>
          </div>
        </section>
        <section v-if="editableFields.length" class="dialog-section">
          <h3 class="dialog-section__title">{{ label('custom') }}</h3>
          <div class="dialog-form-grid">
            <a-form-item v-for="field in editableFields" :key="field.fieldKey" :label="fieldLabel(field)" :required="field.required && mode === 'new'" v-bind="errorField(extensionKey(field.fieldKey))">
              <div class="pw-field-with-action">
                <a-input-number v-bind="control(extensionKey(field.fieldKey))" v-if="field.valueType === 'number'" :value="scalarInput(customDraft[field.fieldKey])" @update:value="customDraft[field.fieldKey] = $event" />
                <a-select v-pw-error-control="control(extensionKey(field.fieldKey))" v-else-if="field.valueType === 'boolean'" :value="boolValue(customDraft[field.fieldKey])" @update:value="customDraft[field.fieldKey] = $event == null ? undefined : $event === 1" allow-clear>
                  <a-select-option :value="1">{{ label('yes') }}</a-select-option>
                  <a-select-option :value="0">{{ label('no') }}</a-select-option>
                </a-select>
                <a-input v-bind="control(extensionKey(field.fieldKey))" v-else :value="scalarInput(customDraft[field.fieldKey])" @update:value="customDraft[field.fieldKey] = $event" />
                <ActionButton v-if="!field.required && Object.hasOwn(customDraft, field.fieldKey)" size="small"
                  :aria-label="`${label('clearValue')} · ${fieldLabel(field)}`" :disabled="saving" @click="customDraft[field.fieldKey] = null">{{ label('clearValue') }}</ActionButton>
              </div>
            </a-form-item>
          </div>
        </section>
      </a-spin></a-form>
      <template #footer>
        <PwFormErrorSummary v-if="mode !== 'view' && mode !== 'delete'" :issues="issues" :message="saveError" @locate="locate" />
        <div class="core-dialog-footer" v-focus-confirm-cancel="dialog && mode === 'delete'">
          <ActionButton :disabled="saving" @click="dialog = false">{{ mode === 'view' ? label('close') : t('common.cancel') }}</ActionButton>
          <ActionButton v-if="canWrite && mode !== 'view'" :variant="mode === 'delete' ? 'danger' : 'primary'" :loading="saving"
            :disabled="detailLoading || !detailReady" @click="submit">
            {{ mode === 'delete' ? label('delete') : t('common.save') }}
          </ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
const textValue = (value:unknown) => typeof value === 'string' ? value : undefined
const scalarInput = (value:unknown) => typeof value === 'string' || typeof value === 'number' ? value : undefined
const boolValue = (value:unknown) => typeof value === 'boolean' ? Number(value) : undefined
type Choice = [string,string,boolean?]
import { apiFailure } from '@/types/api'
import * as D from '@/app/maintenance/types'
import { useDialogReturnFocus, vFocusConfirmCancel } from '@/components/common/pwFeedback'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus, vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import PwPagination from '@/components/common/PwPagination.vue'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createRecord, deleteRecord, readRecord, readRecords, updateRecord } from '../api/records'
import { previewSchedule, recordKinds } from '../records'

const { t, locale } = useI18n()
const user = useUserStore()
const props = defineProps({ kind: { type: String as import('vue').PropType<D.RecordKind>, required: true } })
const canWrite = computed(() => user.hasCapability(
  props.kind === 'stop-records' ? 'maintenance.stop_records.write' : 'maintenance.records.write'
))
const config = computed(() => recordKinds[props.kind])
const isLog = computed(() => props.kind === 'maintenance-logs')
const title = computed(() => t('maintenance.' + (isLog.value ? 'log.title' : config.value.title)))
const label = (key: string) => t('maintenance.record.' + key)
const fieldLabel = (field: Pick<D.Field,"labelEn"|"labelZh">) => locale.value === 'zh-CN' ? field.labelZh : field.labelEn
const dynamicKey = (field: D.Field) => 'items.' + field.fieldKey
const codeFilters = ['lineCode', 'taskNo']
const limits:Record<string,number> = { taskNo: 50, lineCode: 64, equipmentCode: 64, faultCode: 64, faultName: 255, reason: 500, shift: 50,
  operator: 50, content: 500, remark: 500 }
const sourceField:D.FieldSpec = ['source', 'source', false, 110]
const flexibleColumns = new Set(['taskNo', 'lineCode', 'reason', 'equipmentCode', 'faultName', 'content', 'remark'])
const hasSchedule = (row: D.EntryDraft) => !isLog.value || row.cycleDays != null
const visibleFieldsFor = (showSchedule: boolean) => config.value.fields.filter(([, type]) => showSchedule || type !== 'calculated')
const logId = computed<D.FieldSpec[]>(() => isLog.value ? [['id', 'calculated', false, 100]] : [])
const tableFields = computed(() => {
  if (isLog.value) return [...logId.value, ...visibleFieldsFor(rows.value.some(hasSchedule)), sourceField]
  const count = props.kind === 'stop-records' ? 2 : 3
  const rest = config.value.fields.slice(count)
  if (props.kind === 'fault-logs') {
    const [status] = rest.splice(rest.findIndex(([key]) => key === 'status'), 1)
    rest.splice(rest.findIndex(([key]) => key === 'faultCode') + 1, 0, status)
  }
  return [...config.value.fields.slice(0, count), sourceField, ...rest]
})
const detailFields = computed<D.FieldSpec[]>(() => [...logId.value, ...visibleFieldsFor(hasSchedule(form.value)), sourceField, ['createdAt', 'datetime'], ['updatedAt', 'datetime']])
const timeHelpOpen = ref(false)
const rows = ref<D.Entry[]>([])
const definitions = ref<D.Field[]>([])
const typeOptions = ref<D.TypeOption[]>([])
const visibleFields = computed(() => definitions.value.filter(field => field.showInList))
const editableFields = computed(() => definitions.value.filter(field => field.editableOnWeb))
const columns = computed(() => useTableColumnWidths('maintenance.' + props.kind, Object.fromEntries([
  ...tableFields.value.map(([key, , , width]) => [key, { width: width || 140, minWidth: 90, flexible: flexibleColumns.has(key) }]),
  ...visibleFields.value.map(field => [dynamicKey(field), { width: 150, minWidth: 90 }])
])))
const draftFilter = ref<Record<string,string>>({})
const draftRange = ref<[string,string]>()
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
    typeOptions.value = result.typeOptions || []
  } catch {
    if (generation === loadGeneration) loadError.value = label('loadFailed')
  } finally {
    if (generation === loadGeneration) loading.value = false
  }
}
function search() {
  const query = Object.fromEntries(Object.entries(draftFilter.value).filter(([, value]) => value))
  for (const key of isLog.value ? [...codeFilters, 'equipmentCode'] : codeFilters) {
    if (query[key]?.trim()) query[key] = query[key].trim()
    else delete query[key]
  }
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
  draftRange.value = undefined
  search()
}

const dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const mode = ref('view')
const form = ref<D.EntryDraft>({})
const stopStatus = computed(() => {
  const start = shanghaiInputToRfc3339(form.value.startTime)
  if (!start) return null
  if (!form.value.endTime) return 'active'
  const end = shanghaiInputToRfc3339(form.value.endTime)
  return end && end >= start ? 'completed' : null
})
const originalType = ref<string>()
const customDraft = ref<D.Items>({})
const detailLoading = ref(false)
const detailReady = ref(false)
const saving = ref(false)
const dialogError = ref('')
const saveError = ref('')
const attempted = ref(false)
const serverIssues = ref<D.ServerIssue[]>([])
let dialogGeneration = 0
const dialogTitle = computed(() => title.value + ' · ' + label(mode.value) + (isLog.value && form.value.id ? ' #' + form.value.id : ''))
const originalLog = ref<D.EntryDraft>({})
const legacyCode = computed(() => isLog.value && mode.value === 'edit' && !originalLog.value.equipmentCode)
const shanghaiToday = () => formatShanghaiDateTime(new Date()).slice(0, 10)
const today = ref(shanghaiToday())
let dayCheck: ReturnType<typeof setTimeout> | undefined
function scheduleRefresh() {
  clearTimeout(dayCheck)
  if (!isLog.value) return
  const midnight = Date.parse(shanghaiInputToRfc3339(today.value + ' 00:00:00'))
  dayCheck = setTimeout(refreshDate, midnight + 86400000 - Date.now())
}
async function refreshDate() {
  today.value = shanghaiToday()
  scheduleRefresh()
  load()
  if (dialog.value && mode.value === 'view' && form.value.id != null) {
    const generation = dialogGeneration
    try {
      const detail: D.EntryDraft = await readRecord(props.kind, form.value.id)
      if (generation === dialogGeneration) form.value = detail
    } catch {
      if (generation === dialogGeneration) dialogError.value = label('loadFailed')
    }
  }
}
const preview = computed(() => previewSchedule(form.value.lastDate ?? "", form.value.cycleDays ?? null, today.value))
const editFields = computed<D.FieldSpec[]>(() => {
  if (!isLog.value) return visibleFieldsFor(false)
  const fields = visibleFieldsFor(hasSchedule(form.value))
  if (mode.value === 'new') return fields
  return fields.map(([key, type, required]):D.FieldSpec => [key, type, required && originalLog.value[key] != null])
})
function finishDialogClose() {
  if (dialog.value) return
  clearDialog()
  focus.restore()
}
function clearDialog() {
  dialogGeneration++
  detailLoading.value = false
  detailReady.value = false
}
async function open(nextMode: string, row: D.EntryDraft = {}, event?: MouseEvent) {
  focus.capture(event?.currentTarget instanceof Element ? event.currentTarget : null)
  const generation = ++dialogGeneration
  const kind = props.kind
  mode.value = nextMode
  originalLog.value = {}
  form.value = { ...row }
  originalType.value = undefined
  customDraft.value = {}
  dialogError.value = ''
  saveError.value = ''
  attempted.value = false
  serverIssues.value = []
  detailLoading.value = false
  detailReady.value = false
  if (nextMode === 'new') {
    form.value = kind === 'stop-records' ? {} : { status: config.value.status[0] }
    if (kind === 'stop-records') form.value.startTime = formatShanghaiDateTime(new Date())
    if (kind === 'fault-logs') form.value.occurredAt = formatShanghaiDateTime(new Date())
    if (isLog.value) {
      form.value = { lastDate: shanghaiToday(), operator: user.username || undefined }
    }
  }
  dialog.value = true
  if (nextMode === 'new' || nextMode === 'delete') {
    detailReady.value = true
    return
  }
  detailLoading.value = true
  try {
    if (row.id == null) return
    const detail: D.EntryDraft = await readRecord(kind, row.id)
    if (generation !== dialogGeneration) return
    form.value = { ...row, ...detail }
    if (isLog.value) originalLog.value = detail
    originalType.value = textValue(detail[isLog.value ? 'maintenanceType' : 'stopType'])
    if (nextMode === 'edit') {
      for (const [key, type] of config.value.fields) {
        if (type === 'datetime' && form.value[key]) form.value[key] = formatShanghaiDateTime(form.value[key])
      }
      const values = detail.items || {}
      customDraft.value = Object.fromEntries(editableFields.value.filter(field => Object.hasOwn(values, field.fieldKey))
        .map(field => [field.fieldKey, values[field.fieldKey]]))
    }
    detailReady.value = true
  } catch {
    if (generation === dialogGeneration) dialogError.value = label('loadFailed')
  } finally {
    if (generation === dialogGeneration) detailLoading.value = false
  }
}
const extensionKey = (key: string) => 'item:' + key
const preparedRecord = computed(() => {
  const values:D.EntryDraft = {}
  const errors = new Map<string,D.Issue>()
  const fail = (key: string, reason: string) => errors.set(key, { key, label: label(key), message: label(reason) })
  for (const [key, type, required] of editFields.value) {
    if (type === 'calculated') continue
    if (key === 'status' && props.kind === 'stop-records') continue
    const value = typeof form.value[key] === 'string' && !isConfiguredType(type) ? form.value[key].trim() : form.value[key]
    const unchangedType = isConfiguredType(type) && mode.value === 'edit' && value === originalType.value
    if (required && !unchangedType && (mode.value === 'new' || key !== 'lineCode') && (value == null || value === '')) fail(key, 'required')
    if (unchangedType) continue
    if (isConfiguredType(type) && value === undefined) {
      values[key] = null
      continue
    }
    if (isLog.value && mode.value === 'edit' && (key === 'cycleDays' || key === 'lastDate') && value == null) {
      values[key] = null
      continue
    }
    if (value === undefined || (legacyCode.value && key === 'equipmentCode' && !value)) continue
    values[key] = type === 'datetime' && value ? shanghaiInputToRfc3339(value) : value === '' ? null : value
    if (type === 'datetime' && value && !values[key]) fail(key, 'invalidTimeValue')
  }
  values.items = Object.fromEntries(Object.entries(customDraft.value).filter(([, value]) => value !== undefined))
  if (mode.value === 'new') {
    for (const field of editableFields.value) {
      if (!field.required || values.items[field.fieldKey] != null) continue
      const key = extensionKey(field.fieldKey)
      errors.set(key, { key, label: fieldLabel(field), message: label('required') })
    }
  }
  if (props.kind === 'stop-records') {
    values.endTime ??= null
    if (values.endTime && Date.parse(String(values.endTime)) < Date.parse(String(values.startTime))) fail('endTime', 'stopTimeOrder')
    values.duration = values.endTime ? Math.round((Date.parse(String(values.endTime)) - Date.parse(String(values.startTime))) / 60000) : 0
  }
  if (props.kind === 'fault-logs' && values.recoveredAt && Date.parse(String(values.recoveredAt)) < Date.parse(String(values.occurredAt))) {
    fail('recoveredAt', 'faultTimeOrder')
  }
  if (isLog.value && !preview.value) fail('cycleDays', 'dateOverflow')
  const order = [...editFields.value.map(([key]) => key), ...editableFields.value.map(field => extensionKey(field.fieldKey))]
  return { values, issues: order.map(key => errors.get(key)).filter(issue => issue !== undefined) }
})
function recordFieldIssue(location:unknown, submittedForm:D.EntryDraft, submittedItems:D.Items):D.ServerIssue|null {
  if (!Array.isArray(location)) return null
  const [body, key, item] = location
  if (body !== 'body') return null
  if (key === 'items' && location.length === 3) {
    const field = editableFields.value.find(field => field.fieldKey === item)
    if (field && Object.is(customDraft.value[item], submittedItems[item])) {
      return { key: extensionKey(item), label: fieldLabel(field), value: submittedItems[item], item }
    }
  }
  if (location.length === 2 && Object.is(form.value[key], submittedForm[key]) &&
    editFields.value.some(([name]) => key === name)) {
    return { key, label: label(key), value: submittedForm[key] }
  }
  return null
}
const issues = computed(() => {
  if (!attempted.value) return []
  const local = preparedRecord.value.issues
  const current = serverIssues.value.filter(issue => !local.some(entry => entry.key === issue.key) &&
    (issue.item ? customDraft.value[issue.item] : form.value[issue.key]) === issue.value)
  return [...local, ...current.map(issue => ({ ...issue, message: label('fieldRejected') }))]
})
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)
async function submit() {
  if (!canWrite.value) return
  if (!dialog.value || saving.value || !detailReady.value || mode.value === 'view') return
  const generation = dialogGeneration
  const kind = props.kind
  const action = mode.value
  const id = form.value.id
  saveError.value = ''
  serverIssues.value = []
  if (action !== 'delete') {
    attempted.value = true
    if (issues.value.length) {
      await locate()
      return
    }
  } else {
    dialogError.value = ''
  }
  const values = action === 'delete' ? {} : preparedRecord.value.values
  const submittedForm = { ...form.value }
  const submittedItems = { ...customDraft.value }
  saving.value = true
  try {
    if (action === 'delete' && id != null) await deleteRecord(kind, id)
    else if (action === 'new' && D.isRecordCreate(kind, values)) await createRecord(kind, values)
    else if (action === 'edit' && id != null && D.isRecordUpdate(kind, values)) await updateRecord(kind, id, values)
    else {
      dialogError.value = label('saveFailed')
      return
    }
    if (kind === props.kind) {
      if (action === 'new') page.value = 1
      if (action === 'delete' && rows.value.length === 1 && page.value > 1) page.value--
      await load()
    }
    if (generation === dialogGeneration) dialog.value = false
  } catch (error) {
    if (generation !== dialogGeneration) return
    if (action === 'delete') {
      dialogError.value = label('saveFailed')
      return
    }
    const response = apiFailure(error).response
    if (response?.data?.errorCode === 'maintenance.types.invalid_type') {
      const key = isLog.value ? 'maintenanceType' : 'stopType'
      serverIssues.value = [{ key, label: label(key), value: submittedForm[key], message: t(isLog.value ? 'maintenance.types.invalidProject' : 'maintenance.types.invalid_type') }]
    } else if (response?.data?.errorCode === 'maintenance.types.not_ready') {
      saveError.value = t('maintenance.types.not_ready')
    }
    const details = response?.status === 422 ? response.data?.detail : null
    if (Array.isArray(details)) {
      const found = details.map(detail => recordFieldIssue(detail?.loc, submittedForm, submittedItems))
      serverIssues.value = [...new Map(found.filter(issue => issue !== null).map(issue => [issue.key, issue])).values()]
      if (found.some(issue => !issue)) saveError.value = label('saveFailed')
    }
    if (issues.value.length) {
      saving.value = false
      await locate()
    } else if (!saveError.value) {
      saveError.value = label('saveFailed')
    }
  } finally {
    saving.value = false
  }
}
function statusLabel(value:unknown) {
  if (value == null || value === '') return '—'
  const key = isLog.value ? 'maintenance.log.status.' + value : 'maintenance.record.states.' + value
  const text = t(key)
  return text === key ? String(value) : text
}
const statusTone = (status: string) => ['active', 'overdue'].includes(status) ? 'error'
  : ['open', 'warning', 'pending'].includes(status) ? 'warning' : 'success'
const display = (value:unknown) => value == null || value === '' ? '—' : typeof value === 'boolean' ? label(value ? 'yes' : 'no') : value
const definitionLabel = (key: string) => {
  const field = definitions.value.find(item => item.fieldKey === key)
  return field ? fieldLabel(field) : key
}
const isConfiguredType = (type: string) => type === 'maintenanceType' || type === 'stopType'
function choices(type: string):Choice[] {
  if (type === 'status') return config.value.status.map(value => [value, statusLabel(value)])
  if (isConfiguredType(type)) return typeOptions.value.map(option => [option.code, fieldLabel(option)])
  return []
}
function editChoices(type: string) {
  if (!isConfiguredType(type)) return choices(type)
  const enabled:Choice[] = typeOptions.value.filter(option => option.enabled).map(option => [option.code, fieldLabel(option)])
  const current = mode.value === 'edit' ? originalType.value : null
  if (current && !enabled.some(([code]) => code === current)) {
    const option = typeOptions.value.find(option => option.code === current)
    enabled.unshift([current, option ? fieldLabel(option) : current, true])
  }
  return enabled
}
function cell(row: D.EntryDraft, key: string, type: string) {
  if (!hasSchedule(row) && type === 'calculated' && key !== 'id') return '—'
  if (key === 'status') return statusLabel(row[key])
  if (key === 'source' && row[key] === 'web') return label('sourceWeb')
  if (type === 'datetime') return display(formatShanghaiDateTime(row[key]))
  if (key === 'equipmentCode' && isLog.value && !row[key]) return label('missingCode')
  return choices(type).find(([value]) => value === row[key])?.[1] ?? display(row[key])
}
onBeforeUnmount(() => {
  clearTimeout(dayCheck)
  clearDialog()
})
watch(() => props.kind, () => {
  today.value = shanghaiToday()
  scheduleRefresh()
  dialog.value = false
  clearDialog()
  rows.value = []
  definitions.value = []
  typeOptions.value = []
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
