<!-- 管理员独立维护停机、故障与保养的自定义字段。Ant Design Vue 局部试点。 -->
<template>
  <div class="field-route">
    <ConfigProvider :prefix-cls="antPrefix" icon-prefix-cls="pw-fields-anticon" :auto-insert-space-in-button="false"
      :theme="antTheme" :locale="antLocale" :get-popup-container="getPagePopup">
      <div class="page-layout field-page" @pointerdown.capture="captureResize">
        <BaseCard class="field-switch-card">
          <template #title>
            <RadioGroup v-model:value="kind" name="maintenance-field-kind" class="field-kind-group" role="radiogroup"
              :aria-label="label('fields')">
              <RadioButton v-for="value in Object.keys(recordKinds)" :key="value" :value="value">
                {{ kindTitle(value) }}
              </RadioButton>
            </RadioGroup>
          </template>
        </BaseCard>

        <PwListCard>
          <template #title>
            <h3 ref="listTitle" class="base-card__title field-list-title" tabindex="-1">{{ kindTitle(kind) }}</h3>
          </template>
          <template #actions>
            <div class="table-actions field-card-actions">
              <Button type="primary" :disabled="!loaded || loading || saving" @click="open($event)">
                {{ label('addField') }}
              </Button>
              <Button :loading="loading" @click="load">{{ label('refresh') }}</Button>
            </div>
          </template>
          <Alert v-if="loadError" type="error" show-icon :message="label('loadFailed')" />
          <template v-if="!loadError" #tools>
              <Tooltip v-if="popupHost" v-model:open="resetHintOpen" :title="label('resetWidthsHint')"
                :color="antTheme.token.colorBgElevated" :trigger="['hover', 'focus', 'click']"
                :get-popup-container="getPagePopup" v-bind="resetLayer" overlay-class-name="pw-fields-reset-hint">
                <Button size="small" :aria-description="label('resetWidthsHint')" @click="resetWidths">
                  {{ label('resetWidths') }}
                </Button>
              </Tooltip>
          </template>
          <div v-if="!loadError" class="field-table-frame" :aria-busy="loading">
            <div ref="tableFrame" class="field-table-shell">
              <div ref="actionMeasure" class="field-action-measure" aria-hidden="true" inert>
                <span>{{ label('actions') }}</span>
                <Button v-if="pageRows.length" class="field-row-action" size="small" type="text">{{ label('edit') }}</Button>
              </div>
              <Table :key="kind + columns.version.value" :columns="tableColumns" :data-source="pageRows"
                row-key="fieldKey" size="small" bordered :pagination="false" :loading="loading"
                :scroll="{ x: tableWidth }" @resize-column="resizeColumn">
                <template #headerCell="{ column }">
                  <span class="field-column-title">{{ column.title }}</span>
                </template>
                <template #bodyCell="{ column, record }">
                  <div v-if="column.key === 'actions'" class="field-row-actions">
                    <Button class="field-row-action" size="small" type="text" :disabled="!loaded || loading"
                      @click="isField(record) && open($event, record)">{{ label('edit') }}</Button>
                  </div>
                  <span v-else class="field-cell-value" :title="String(isField(record) ? fieldValue(record, String(column.key)) : '')">
                    {{ isField(record) ? fieldValue(record, String(column.key)) : '' }}
                  </span>
                </template>
                <template #emptyText><span class="field-empty-text">{{ loading ? t('common.loading') : label('empty') }}</span></template>
              </Table>

              <div class="field-pagination pw-list-footer pw-pagination">
                <span>{{ t('common.total', { total: fields.length }) }}</span>
                <Pagination :current="page" :page-size="pageSize" :total="fields.length" size="small"
                  :show-size-changer="false" :show-less-items="true" @change="page = $event" />
                <label class="field-page-size-label" for="maintenance-field-page-size">{{ t('maintenance.fieldSettings.pageSize') }}</label>
                <Select v-if="popupHost" id="maintenance-field-page-size" :value="pageSize" :options="pageSizeOptions"
                  size="small" :virtual="false" :get-popup-container="getPagePopup" :open="pageSizeOpen"
                  popup-class-name="pw-fields-page-options" @dropdown-visible-change="pageSizeOpen = $event"
                  @change="changePageSize(Number($event))" />
              </div>
            </div>
          </div>
        </PwListCard>
      </div>

      <Modal v-if="popupHost" :open="dialog" :title="label(editing ? 'editField' : 'addField')" :closable="false"
        :get-container="getPagePopup" :width="700" :z-index="2400" centered destroy-on-close
        :mask-closable="!saving" :keyboard="false" :focus-trigger-after-close="false"
        class="pw-fields-dialog" :after-close="restoreFocus" @cancel="closeDialog()">
        <div ref="errorRoot" class="field-form-body" @scroll="positionTypeOptions">
          <Form id="maintenance-field-form" :disabled="saving" layout="vertical" novalidate @submit.prevent="submit">
            <div class="field-form-grid">
              <FormItem :label="label('fieldKey')" html-for="maintenance-field-key" v-bind="errorField('key')" required>
                <Input id="maintenance-field-key" v-bind="control('key')" v-model:value="draft.fieldKey" :disabled="saving || editing" :maxlength="64" />
              </FormItem>
              <FormItem :label="label('valueType')" html-for="maintenance-field-type" v-bind="errorField('type')" required>
                <Select id="maintenance-field-type" v-pw-error-control="control('type')" v-model:value="draft.valueType" :options="typeOptions"
                  :disabled="saving || editing" :virtual="false" :get-popup-container="getDialogPopup" popup-class-name="pw-fields-type-options"
                  :open="typePickerOpen" @dropdown-visible-change="setTypePickerOpen" />
              </FormItem>
              <FormItem :label="label('labelZh')" html-for="maintenance-field-label-zh" v-bind="errorField('label-zh')" required>
                <Input id="maintenance-field-label-zh" v-bind="control('label-zh')" v-model:value="draft.labelZh" :maxlength="120" />
              </FormItem>
              <FormItem :label="label('labelEn')" html-for="maintenance-field-label-en" v-bind="errorField('label-en')" required>
                <Input id="maintenance-field-label-en" v-bind="control('label-en')" v-model:value="draft.labelEn" :maxlength="120" />
              </FormItem>
              <FormItem :label="label('sortOrder')" html-for="maintenance-field-order" v-bind="errorField('order')">
                <Input id="maintenance-field-order" v-bind="{ ...control('order'), ...orderLimits }" v-model:value="draft.sortOrder" type="number" />
              </FormItem>
            </div>
            <div class="field-form-grid field-checkboxes">
              <FormItem v-for="key in switches" :key="key" v-bind="errorField(key)">
                <Checkbox v-bind="control(key)" v-model:checked="draft[key]">{{ label(key) }}</Checkbox>
              </FormItem>
            </div>
          </Form>
        </div>
        <template #footer>
          <PwFormErrorSummary :issues="issues" :message="error ? label(error) : ''" @locate="locate" />
          <Button :disabled="saving" @click="closeDialog()">{{ t('common.cancel') }}</Button>
          <Button type="primary" html-type="submit" form="maintenance-field-form"
            :loading="saving" :disabled="!loaded || loading">{{ t('common.save') }}</Button>
        </template>
      </Modal>
    </ConfigProvider>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
type FieldDraft = Omit<D.Field,'sortOrder'> & {sortOrder:number|string}
const emptyDraft = ():FieldDraft => ({fieldKey:'',labelZh:'',labelEn:'',valueType:'string', enabled:true,required:false,showInList:true,sortOrder:0,editableOnWeb:true,writableViaApi:false})
const resetLayer = {zIndex:2300}
const orderLimits = {min:0,max:65535,step:1}
function isField(row:object):row is D.Field {return 'fieldKey' in row}
import type * as D from '@/app/maintenance/types'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus, vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import Alert from 'ant-design-vue/es/alert'
import Button from 'ant-design-vue/es/button'
import Checkbox from 'ant-design-vue/es/checkbox'
import ConfigProvider from 'ant-design-vue/es/config-provider'
import Form, { FormItem } from 'ant-design-vue/es/form'
import Input from 'ant-design-vue/es/input'
import Modal from 'ant-design-vue/es/modal'
import Pagination from 'ant-design-vue/es/pagination'
import { RadioButton, RadioGroup } from 'ant-design-vue/es/radio'
import Select from 'ant-design-vue/es/select'
import Table from 'ant-design-vue/es/table'
import Tooltip from 'ant-design-vue/es/tooltip'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import PwListCard from '@/components/common/PwListCard.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { readFieldDefinitions, saveFieldDefinitions } from '../api/records'
import { recordKinds } from '../records'
import { useFieldsAntTheme } from './fieldsAntTheme'

const { t, locale } = useI18n()
const { antPrefix, antTheme, antLocale, popupHost, getPagePopup } = useFieldsAntTheme(locale)
const label = (key: string) => t('maintenance.record.' + (key === 'required' ? 'requiredFlag' : key))
const kindTitle = (value: string) => {
  const title = recordKinds[value].title
  return t('maintenance.' + (title === 'log' ? 'log.title' : title))
}

const kind = ref<D.RecordKind>('stop-records')
const fields = ref<D.Field[]>([])
const loading = ref(false)
const loaded = ref(false)
const loadError = ref(false)
let loadGeneration = 0
async function load() {
  const generation = ++loadGeneration
  loaded.value = false
  loading.value = true
  loadError.value = false
  try {
    const response = await readFieldDefinitions(kind.value)
    if (generation !== loadGeneration) return
    fields.value = response.fields
    loaded.value = true
  } catch {
    if (generation === loadGeneration) loadError.value = true
  } finally {
    if (generation === loadGeneration) loading.value = false
  }
}

const page = ref(1)
const pageSize = ref(20)
const pageSizeOptions = computed(() => [10, 20, 50, 100].map(value => ({
  value, label: t('maintenance.fieldSettings.rowsPerPage', { count: value })
})))
const pageRows = computed(() => fields.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}
watch(() => fields.value.length, total => {
  page.value = Math.min(page.value, Math.max(1, Math.ceil(total / pageSize.value)))
})

const fieldTypes = ['string', 'number', 'boolean']
const typeOptions = computed(() => fieldTypes.map(value => ({ value, label: label(value) })))
const switches = ['enabled', 'required', 'showInList', 'editableOnWeb', 'writableViaApi'] as const
const fieldColumns = ['fieldKey', 'labelZh', 'labelEn', 'valueType', 'sortOrder', ...switches]
const flexibleColumns = new Set(['labelZh', 'labelEn'])
const minWidth = 100
const columns = computed(() => useTableColumnWidths('maintenance.fields.' + kind.value,
  Object.fromEntries(fieldColumns.map(key => [key, { width: 135, minWidth, flexible: flexibleColumns.has(key) }]))))
const tableFrame = ref<HTMLElement | null>(null)
const actionMeasure = ref<HTMLElement | null>(null)
const frameWidth = ref(0)
const actionWidth = ref(72)
const preferredTableWidth = computed(() =>
  fieldColumns.reduce((total, key) => total + columns.value.widths[key], actionWidth.value))
const tableWidth = computed(() => Math.max(preferredTableWidth.value, frameWidth.value))
const tableColumns = computed(() => {
  const extra = tableWidth.value - preferredTableWidth.value
  const extraZh = Math.floor(extra / 2)
  return [
    ...fieldColumns.map(key => ({
      key,
      dataIndex: key,
      title: label(key),
      width: columns.value.widths[key] + (key === 'labelZh' ? extraZh : key === 'labelEn' ? extra - extraZh : 0),
      resizable: true,
      minWidth,
      customHeaderCell: () => ({class: undefined, 'data-field-column': key })
    })),
    { key: 'actions', title: label('actions'), width: actionWidth.value, fixed: 'right' as const, className: 'field-actions-column' }
  ]
})
function fieldValue(row: D.Field, key: string) {
  const value = row[key as keyof D.Field]
  if (key === 'valueType') return label(String(value))
  return typeof value === 'boolean' ? label(value ? 'yes' : 'no') : value
}
watch([tableFrame, actionMeasure], ([frame, measure], _, cleanup) => {
  if (!frame || !measure) return
  const observer = new ResizeObserver(() => {
    frameWidth.value = frame.clientWidth
    actionWidth.value = Math.max(72, Math.ceil(measure.getBoundingClientRect().width) + 34)
  })
  observer.observe(frame)
  observer.observe(measure)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })

let resizeStart: {key:string;kind:string;actual:number;preferred:number}|undefined
function captureResize(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const handle = event.target.closest('.pw-fields-ant-table-resize-handle')
  const header = handle?.closest<HTMLElement>('[data-field-column]')
  if (header) {
    const key = header.dataset.fieldColumn
    if (!key) return
    resizeStart = { key, kind: kind.value, actual: header.getBoundingClientRect().width, preferred: columns.value.widths[key] }
  }
}
function resizeColumn(width: number, column: import("ant-design-vue/es/table").ColumnType) {
  const key = String(column.key)
  if (resizeStart?.key !== key || resizeStart.kind !== kind.value) return
  const { actual, preferred } = resizeStart
  // Ant 连续上报相对于拖动起点的实宽。共享工具按前一偏好保存弹性列增量。
  const previous = columns.value.widths[key]
  columns.value.onHeaderDragEnd(Math.max(minWidth, width), actual + previous - preferred, { property: key })
}
function resetWidths() {
  resizeStart = undefined
  columns.value.reset()
}

const resetHintOpen = ref(false)
const pageSizeOpen = ref(false)
const getDialogPopup = (trigger: HTMLElement) => trigger.closest<HTMLElement>('.pw-fields-ant-modal-content') ?? trigger
function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (typePickerOpen.value) typePickerOpen.value = false
  else if (dialog.value) closeDialog()
  else if (pageSizeOpen.value) pageSizeOpen.value = false
  else if (resetHintOpen.value) resetHintOpen.value = false
  else return
  event.preventDefault()
  event.stopPropagation()
}
onMounted(() => document.addEventListener('keydown', onEscape, true))
onBeforeUnmount(() => {
  loadGeneration++
  dialogGeneration++
  document.removeEventListener('keydown', onEscape, true)
})

const listTitle = ref<HTMLElement | null>(null)
const dialog = ref(false)
const editing = ref(false)
const draft = ref<FieldDraft>(emptyDraft())
const error = ref('')
const saving = ref(false)
const attempted = ref(false)
const rejectedFields = ref<{key:string;name:keyof FieldDraft;value:unknown}[]>([])
const typePickerOpen = ref(false)
let popupScrollStart = 0
let dialogGeneration = 0
let returnFocus: HTMLButtonElement | null
function setTypePickerOpen(open: boolean) {
  typePickerOpen.value = open
  if (open) {
    popupScrollStart = errorRoot.value instanceof HTMLElement ? errorRoot.value.scrollTop : 0
    positionTypeOptions()
  }
}
function positionTypeOptions() {
  if (!typePickerOpen.value) return
  const body = errorRoot.value
  if (!(body instanceof HTMLElement)) return
  body.closest<HTMLElement>('.pw-fields-ant-modal-content')?.style.setProperty('--pw-fields-type-offset',
    `${popupScrollStart - body.scrollTop}px`)
}
function closeDialog(force = false) {
  if (!dialog.value || (saving.value && force !== true)) return
  dialogGeneration++
  typePickerOpen.value = false
  dialog.value = false
}
function restoreFocus() {
  if (dialog.value) return
  if (returnFocus?.isConnected && !returnFocus.disabled) returnFocus.focus({ preventScroll: true })
  else if (document.activeElement === document.body) listTitle.value?.focus({ preventScroll: true })
  returnFocus = null
}
function open(event: MouseEvent, row?: D.Field) {
  if (!popupHost.value || !loaded.value || loading.value || saving.value) return
  dialogGeneration++
  returnFocus = event.currentTarget && event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null
  resetHintOpen.value = false
  pageSizeOpen.value = false
  editing.value = !!row
  error.value = ''
  attempted.value = false
  rejectedFields.value = []
  draft.value = row ? { ...row } : emptyDraft()
  dialog.value = true
}
const preparedField = computed(() => {
  const { fieldKey, valueType, sortOrder } = draft.value
  const input = { ...draft.value, labelZh: draft.value.labelZh.trim(), labelEn: draft.value.labelEn.trim(),
    sortOrder: sortOrder === '' || sortOrder == null ? NaN : Number(sortOrder) }
  const validLabel = (value: string) => value.length >= 1 && value.length <= 120
  const issues = ([
    ['key', 'fieldKey', 'invalidFieldKey', /^[a-z][A-Za-z0-9_]{0,63}$/.test(fieldKey)],
    ['type', 'valueType', 'invalidValueType', fieldTypes.includes(valueType)],
    ['label-zh', 'labelZh', 'invalidFieldLabel', validLabel(input.labelZh)],
    ['label-en', 'labelEn', 'invalidFieldLabel', validLabel(input.labelEn)],
    ['order', 'sortOrder', 'invalidSortOrder', Number.isInteger(input.sortOrder) && input.sortOrder >= 0 && input.sortOrder <= 65535]
  ] satisfies [string,string,string,boolean][]).filter(([, , , valid]) => !valid)
    .map(([key, name, reason]) => ({ key, label: label(name), message: label(reason) }))
  return { input, issues }
})
const editableValidationKeys: Record<string,string> = {
  fieldKey: 'key', valueType: 'type', labelZh: 'label-zh', labelEn: 'label-en', sortOrder: 'order',
  ...Object.fromEntries(switches.map(key => [key, key]))
}
const issues = computed(() => {
  if (!attempted.value) return []
  const fieldIssues = new Map(preparedField.value.issues.map(issue => [issue.key, issue]))
  for (const { key, name, value } of rejectedFields.value) {
    if (Object.is(draft.value[name], value) && !fieldIssues.has(key)) {
      fieldIssues.set(key, { key, label: label(name), message: label('fieldRejected') })
    }
  }
  return Object.values(editableValidationKeys).map(key => fieldIssues.get(key)).filter(issue => issue !== undefined)
})
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)

async function submit() {
  if (!dialog.value || saving.value || !loaded.value || loading.value) return
  const generation = dialogGeneration
  const loadAtSubmit = loadGeneration
  const recordType = kind.value
  error.value = ''
  rejectedFields.value = []
  attempted.value = true
  const { input } = preparedField.value
  if (issues.value.length) {
    await locate()
    return
  }
  const submittedDraft = { ...draft.value }
  const wasEditing = editing.value
  const all = fields.value.map(field => field.fieldKey === input.fieldKey && wasEditing ? input : field)
  if (!wasEditing) all.push(input)
  typePickerOpen.value = false
  saving.value = true
  try {
    const response = await saveFieldDefinitions(recordType, all)
    if (kind.value === recordType && loadAtSubmit === loadGeneration) fields.value = response.fields
    if (generation === dialogGeneration && loadAtSubmit === loadGeneration) closeDialog(true)
  } catch (failure) {
    if (generation !== dialogGeneration) return
    const response = apiFailure(failure).response
    const details = response?.status === 422 ? response.data?.detail : null
    const rowIndex = all.indexOf(input)
    const rejected = new Map<string,{key:string;name:keyof FieldDraft;value:unknown}>()
    const paths = Array.isArray(details) ? details.map(item => item?.loc) : []
    for (const path of paths) {
      const name = path?.[3] as keyof FieldDraft
      const key = Object.hasOwn(editableValidationKeys, name) && editableValidationKeys[name]
      if (!Array.isArray(path) || path.length !== 4 || path[0] !== 'body' ||
        path[1] !== 'fields' || path[2] !== rowIndex || !key ||
        (wasEditing && ['fieldKey', 'valueType'].includes(name)) ||
        !Object.is(draft.value[name], submittedDraft[name])) {
        error.value = 'saveFailed'
        continue
      }
      rejected.set(key, { key, name, value: submittedDraft[name] })
    }
    rejectedFields.value = [...rejected.values()]
    if (issues.value.length) {
      saving.value = false
      await locate()
    } else {
      error.value = 'saveFailed'
    }
  } finally {
    saving.value = false
  }
}
watch(kind, () => {
  returnFocus = null
  closeDialog(true)
  resetHintOpen.value = false
  pageSizeOpen.value = false
  resizeStart = undefined
  page.value = 1
  fields.value = []
  load()
}, { immediate: true })
</script>

<style scoped>
.field-page { display: flex; flex-direction: column; gap: var(--space-md); min-width: 0; }
.field-page > .base-card { height: auto; min-width: 0; }
.field-page :deep(.base-card__header) { flex-wrap: wrap; }
.field-list-title {
  margin: 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
}
.field-switch-card :deep(.base-card__header) { min-height: auto; padding: 12px var(--space-lg); border-bottom: 0; }
@media (max-width: 600px) {
  .field-switch-card :deep(.base-card__header) { padding-inline: var(--space-md); }
}
.field-switch-card :deep(.base-card__body) { display: none; }
.field-kind-group { display: flex; flex-wrap: wrap; gap: 8px; }
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper) {
  height: auto;
  min-height: 40px;
  line-height: 22px;
  padding: 8px 15px;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  white-space: normal;
}
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper-checked) {
  color: var(--primary-on-solid);
  background: var(--primary);
  border-color: var(--primary);
}
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper-checked:hover) {
  color: var(--primary-on-solid);
  background: var(--primary-light);
  border-color: var(--primary-light);
}
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper-checked:active) {
  color: var(--primary-on-solid);
  background: var(--primary-dark);
  border-color: var(--primary-dark);
}
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper::before) { display: none; }
.field-kind-group :deep(.pw-fields-ant-radio-button-wrapper:focus-within) {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}
.field-card-actions :deep(button) { min-height: 40px; }
.field-table-shell {
  position: relative;
  min-width: 0;
}
.field-table-shell :deep(.pw-fields-ant-table-cell) { padding: 8px 12px !important; }
.field-table-shell :deep(.field-actions-column) {
  padding-inline: 16px !important;
  box-shadow: -1px 0 var(--border-strong);
}
.field-table-shell :deep(.pw-fields-ant-table-thead > tr > th) { background: var(--bg-secondary); }
.field-table-shell :deep(th.field-actions-column) { text-align: center; }
.field-table-shell :deep(.field-actions-column .field-column-title) { padding: 0; white-space: nowrap; }
.field-column-title { display: block; padding-inline-end: 3px; overflow-wrap: anywhere; }
.field-cell-value { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.field-empty-text { color: var(--text-secondary); }
.field-row-actions { display: flex; justify-content: flex-end; }
.field-row-action {
  border-color: var(--primary);
  color: color-mix(in srgb, var(--primary) 72%, var(--text-primary));
  background: var(--primary-subtle);
}
.field-action-measure {
  position: absolute;
  visibility: hidden;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  align-items: start;
  width: max-content;
  font: 600 13px var(--font-sans);
}
.field-pagination {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 8px 12px;
  font-size: 13px;
}
.field-page-size-label {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.field-pagination :deep(.pw-fields-ant-pagination) { display: flex; flex-wrap: wrap; }
.field-pagination :deep(.pw-fields-ant-select) { min-width: 102px; }

.field-form-body { min-height: 0; overflow: auto; padding: 16px 24px; }
.field-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.field-form-grid :deep(.pw-fields-ant-form-item) { margin-bottom: 14px; }
.field-checkboxes { padding-top: 12px; border-top: 1px solid var(--border-primary); gap: 12px 16px; }
.field-checkboxes :deep(.pw-fields-ant-form-item),
.field-checkboxes :deep(.pw-fields-ant-checkbox-wrapper) { margin: 0; }
@media (max-width: 520px) {
  .field-form-grid { grid-template-columns: minmax(0, 1fr); }
  .field-form-body { padding-inline: 16px; }
}
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-content) {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 32px);
  padding: 0;
  border: 1px solid var(--border-strong);
}
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-header) {
  flex: none;
  margin: 0;
  padding: 16px 24px;
  border-bottom: 1px solid var(--border-primary);
  border-radius: 14px 14px 0 0;
}
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-title) {
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
}
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-body) { display: flex; min-height: 0; }
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-body > *) { flex: 1; }
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-footer) {
  flex: none;
  margin: 0;
  padding: 12px 24px;
  border-top: 1px solid var(--border-primary);
}
:global(.pw-fields-popups .pw-fields-dialog .pw-fields-ant-modal-footer .pw-fields-ant-btn) { height: 40px; }
:global(.pw-fields-popups .pw-fields-type-options) {
  translate: 0 var(--pw-fields-type-offset, 0px);
}
:global(.pw-fields-popups .pw-fields-page-options) { z-index: 2300; }
:global(.pw-fields-popups .pw-fields-reset-hint .pw-fields-ant-tooltip-inner) {
  border: 1px solid var(--border-strong);
  color: var(--text-primary);
}
</style>
