<!-- 按质量字段配置展示、详情查看、人工新增和编辑任务质量结果。 -->
<template>
  <ConfigProvider :prefix-cls="antPrefix" icon-prefix-cls="pw-quality-anticon"
    :auto-insert-space-in-button="false" :theme="antTheme" :locale="antLocale">
    <div ref="routeFrame" class="quality-results-route" :style="{ maxWidth: availableWidth, paddingTop: headerInset }">
      <BaseCard class="quality-results-card">
        <template #title>
          <h3 ref="listTitle" class="card-title" tabindex="-1">{{ label('title') }}</h3>
          <Tooltip v-if="popupHost" :open="activePopup === 'help'" :title="label('timeZone')"
            :color="antTheme.token.colorBgElevated" :trigger="tooltipTriggers" placement="bottomLeft"
            :get-popup-container="getPagePopup" v-bind="hintLayer" overlay-class-name="pw-quality-hint"
            @open-change="setPopup('help', $event)">
            <button class="help-trigger" type="button" :aria-label="label('timeZone')">
              <QuestionFilled />
            </button>
          </Tooltip>
        </template>
        <template #actions>
          <div class="table-actions">
            <Button v-if="canWrite" type="primary" :disabled="loading || !!listError" @click="openCreate($event)">
              {{ label('create') }}
            </Button>
            <Button :loading="loading" @click="load">{{ label('refresh') }}</Button>
          </div>
        </template>

        <Form layout="vertical" class="filter-form pw-card-tools" @submit.prevent="search">
          <div class="filter-keywords">
            <FormItem :label="label('taskNo')" html-for="quality-filter-task">
              <Input id="quality-filter-task" v-model:value="filters.taskNo" allow-clear />
            </FormItem>
            <FormItem :label="label('targetKey')" html-for="quality-filter-target">
              <Input id="quality-filter-target" v-model:value="filters.targetKey" allow-clear />
            </FormItem>
          </div>
          <div class="filter-conditions">
            <FormItem :label="t('common.createdTimeRange')" html-for="quality-created-range"
              @input.capture="clearEmptyCreatedBound">
              <RangePicker v-if="popupHost" id="quality-created-range" :value="createdRange ?? undefined" @update:value="createdRange = $event ? [String($event[0] ?? ''), String($event[1] ?? '')] : null"
                value-format="YYYY-MM-DDTHH:mm:ss[+08:00]" format="YYYY-MM-DD HH:mm:ss"
                :show-time="true" :allow-empty="[true, true]" :separator="'–'"
                :placeholder="[t('common.rangeStart'), t('common.rangeEnd')]"
                :open="activePopup === 'createdRange'" :get-popup-container="getPagePopup" popup-class-name="pw-quality-date"
                @open-change="setPopup('createdRange', $event)" />
            </FormItem>
            <div class="filter-actions pw-card-tool-field">
              <div class="table-actions">
                <Button type="primary" html-type="submit">{{ t('common.search') }}</Button>
                <Button @click="resetFilters">{{ t('common.reset') }}</Button>
              </div>
            </div>
          </div>
        </Form>

        <div class="quality-list">
          <div class="quality-column-tools pw-list-toolbar">
            <Tooltip v-if="popupHost" :open="activePopup === 'reset'" :title="label('resetWidthsHint')"
              :color="antTheme.token.colorBgElevated" :trigger="tooltipTriggers" :get-popup-container="getPagePopup"
              v-bind="hintLayer" overlay-class-name="pw-quality-hint" @open-change="setPopup('reset', $event)">
              <Button size="small" :aria-description="label('resetWidthsHint')" @click="resetWidths">
                {{ label('resetWidths') }}
              </Button>
            </Tooltip>
          </div>
          <Alert v-if="listError" type="error" :message="listError" show-icon role="alert" />
          <div v-else ref="tableFrame" class="quality-table" :aria-busy="loading" @pointerdown.capture="captureResize">
            <div ref="actionMeasure" class="quality-action-measure" aria-hidden="true" inert>
              <span>{{ label('actions') }}</span>
              <div v-if="rows.length" class="quality-row-actions">
                <Button class="quality-row-action quality-row-action--view" size="small" type="default">{{ label('details') }}</Button>
                <Button v-if="canEdit" class="quality-row-action" size="small" type="text">{{ label('edit') }}</Button>
              </div>
            </div>
            <Table :key="columns.version" :columns="tableColumns" :data-source="rows" row-key="id"
              bordered size="small" :pagination="false" :loading="loading" :scroll="{ x: tableWidth }"
              @resize-column="resizeColumn">
              <template #headerCell="{ column }">
                <Tooltip v-if="popupHost && overflowingHeaders.has(String(column.key))"
                  :open="activePopup === headerPopupKey(String(column.key))" :title="column.title"
                  :color="antTheme.token.colorBgElevated" :trigger="['hover', 'focus']" placement="top"
                  :get-popup-container="getPagePopup" v-bind="hintLayer" overlay-class-name="pw-quality-hint"
                  @open-change="setPopup(headerPopupKey(String(column.key)), $event)">
                  <button type="button" class="quality-column-title quality-column-hint"
                    @click="setPopup(headerPopupKey(String(column.key)), true)">{{ column.title }}</button>
                </Tooltip>
                <span v-else class="quality-column-title">{{ column.title }}</span>
              </template>
              <template #bodyCell="{ column, record: row }">
                <div v-if="String(column.key) === 'actions'" class="quality-row-actions">
                  <Button class="quality-row-action quality-row-action--view" size="small" type="default" @click="open(row.taskNo, false, $event)">
                    {{ label('details') }}
                  </Button>
                  <Button v-if="canEdit" class="quality-row-action" size="small" type="text"
                    @click="open(row.taskNo, true, $event)">{{ label('edit') }}</Button>
                </div>
                <template v-else-if="hasResultField(column)">
                  <a v-if="column.field.type === 'link' && linkUrl(row.items[column.field.name])" class="quality-cell"
                    :href="linkUrl(row.items[column.field.name])" target="_blank" rel="noopener noreferrer"
                    :title="column.field.linkText || row.items[column.field.name]">
                    {{ column.field.linkText || row.items[column.field.name] }}
                  </a>
                  <span v-else class="quality-cell" :title="String(displayValue(column.field, row.items[column.field.name]))">
                    {{ displayValue(column.field, row.items[column.field.name]) }}
                  </span>
                </template>
                <span v-else class="quality-cell" :title="String(formatFixed(String(column.key), row[String(column.key)]))">
                  {{ formatFixed(String(column.key), row[String(column.key)]) }}
                </span>
              </template>
              <template #emptyText>{{ loading ? t('common.loading') : label('empty') }}</template>
            </Table>
          </div>
          <div class="quality-pagination pw-list-footer pw-pagination">
            <span>{{ t('common.total', { total }) }}</span>
            <Pagination :current="page" :page-size="pageSize" :total="total" size="small" :disabled="total === 0"
              :show-size-changer="false" show-less-items @change="page = $event" />
            <label class="quality-page-size-label" for="quality-page-size">{{ label('pageSize') }}</label>
            <Select v-if="popupHost" id="quality-page-size" :value="pageSize" :options="pageSizeOptions"
              size="small" :virtual="false" :open="activePopup === 'pageSize'" :get-popup-container="getPagePopup"
              popup-class-name="pw-quality-page-options" @dropdown-visible-change="setPopup('pageSize', $event)"
              @change="changePageSize(Number($event))" />
          </div>
        </div>
      </BaseCard>
    </div>

    <Modal v-if="popupHost" :open="dialogOpen" :title="label(creating ? 'create' : editing ? 'edit' : 'details')"
      :width="760" :z-index="2400" :get-container="getPagePopup" centered destroy-on-close
      :closable="false" :mask-closable="!saving" :keyboard="false" :focus-trigger-after-close="false"
      class="pw-quality-dialog" :after-close="restoreFocus" @cancel="closeDialog">
      <div ref="dialogBody" class="result-dialog-body" @scroll="positionDialogPopup">
        <Spin :spinning="detailLoading">
          <Alert v-if="detailError" type="error" :message="detailError" show-icon role="alert" />
          <Button v-if="detailError && !record && !creating" @click="open(selectedTask, editing)">{{ label('refresh') }}</Button>
          <Form v-if="record || creating" ref="errorRoot" id="quality-result-form" layout="vertical" novalidate
            :disabled="saving" @submit.prevent="submit">
            <section class="dialog-section">
              <h3 class="dialog-section__title">{{ label('basicInfo') }}</h3>
              <div v-if="creating" class="dialog-form-grid">
                <FormItem :label="label('taskNo')" html-for="quality-create-task" v-bind="errorField('taskNo')" required>
                  <Input id="quality-create-task" v-bind="control('taskNo')" v-model:value="identity.taskNo" :maxlength="50" />
                </FormItem>
                <FormItem :label="label('targetKey')" html-for="quality-create-target" v-bind="errorField('targetKey')">
                  <Input id="quality-create-target" v-bind="control('targetKey')" v-model:value="identity.targetKey" :maxlength="64" />
                </FormItem>
              </div>
              <dl v-else class="dialog-form-grid" :class="{ 'pw-detail-fields': !creating && !editing }">
                <div v-for="key in identityKeys" :key="key"><dt>{{ label(key) }}</dt><dd>{{ formatFixed(key, record?.[key]) }}</dd></div>
              </dl>
            </section>
            <section v-if="editing ? editableFields.length : fields.length" class="dialog-section">
              <h3 class="dialog-section__title">{{ label('resultFields') }}</h3>
              <div v-if="editing" class="dialog-form-grid">
                <FormItem v-for="field in editableFields" :key="field.name" :label="fieldLabel(field)" :html-for="fieldId(field)" v-bind="errorField(resultKey(field.name))">
                  <div class="result-input">
                    <Select v-if="field.type === 'boolean'" :id="fieldId(field)" v-pw-error-control="control(resultKey(field.name))"
                      :value="draft[field.name] === null ? nullOption : typeof draft[field.name] === 'boolean' ? Number(draft[field.name]) : undefined"
                      :options="booleanOptions(field)" :virtual="false" :open="activePopup === fieldId(field)"
                      :get-popup-container="getDialogPopup" popup-class-name="pw-quality-boolean-options"
                      @dropdown-visible-change="setDialogPopup(fieldId(field), $event)"
                      @change="draft[field.name] = $event === nullOption ? null : $event === 1" />
                    <Input v-else :id="fieldId(field)" v-bind="control(resultKey(field.name))" :value="String(draft[field.name] ?? '')"
                      :type="field.type === 'link' ? 'url' : 'text'"
                      :inputmode="field.type === 'number' ? 'decimal' : undefined"
                      :maxlength="field.type === 'link' ? 2048 : field.type === 'string' ? 255 : undefined"
                      @update:value="draft[field.name] = $event" />
                    <Button v-if="field.isNullable && field.type !== 'boolean'" size="small" class="result-clear"
                      :aria-label="`${label('clearValue')} · ${fieldLabel(field)}`" :disabled="saving"
                      @click="draft[field.name] = null">{{ label('clearValue') }}</Button>
                  </div>
                </FormItem>
              </div>
              <dl v-else class="dialog-form-grid" :class="{ 'pw-detail-fields': !creating && !editing }">
                <div v-for="field in fields" :key="field.name">
                  <dt>{{ fieldLabel(field) }}</dt>
                  <dd>
                    <a v-if="field.type === 'link' && linkUrl(record?.items[field.name])"
                      :href="linkUrl(record?.items[field.name])" target="_blank" rel="noopener noreferrer">
                      {{ field.linkText || record?.items[field.name] }}
                    </a>
                    <span v-else>{{ displayValue(field, record?.items[field.name]) }}</span>
                  </dd>
                </div>
              </dl>
            </section>
            <section v-if="record" class="dialog-section">
              <h3 class="dialog-section__title">{{ label('timeInfo') }}</h3>
              <dl class="dialog-form-grid" :class="{ 'pw-detail-fields': !creating && !editing }">
                <div v-for="key in timeKeys" :key="key"><dt>{{ label(key) }}</dt><dd>{{ formatFixed(key, record?.[key]) }}</dd></div>
              </dl>
            </section>
          </Form>
        </Spin>
      </div>
      <template #footer>
        <PwFormErrorSummary v-if="editing" :issues="issues" :message="saveError ? label(saveError) : ''" @locate="locate" />
        <Button :disabled="saving" @click="closeDialog">{{ label(editing ? 'cancel' : 'close') }}</Button>
        <Button v-if="editing && canWrite" type="primary" html-type="submit" form="quality-result-form"
          :loading="saving" :disabled="detailLoading || (!record && !creating)">{{ label('save') }}</Button>
      </template>
    </Modal>
  </ConfigProvider>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type { QualityQuery, QualityInput } from '../../types'
import type { ColumnType } from 'ant-design-vue/es/table'
function hasResultField(column: ColumnType<QualityResult> & { field?: QualityField }): column is ColumnType<QualityResult> & { field: QualityField } {
  return column.field !== undefined
}

import type { QualityField, QualityItems, QualityResult } from '@/app/quality/types'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus, vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import Alert from 'ant-design-vue/es/alert'
import Button from 'ant-design-vue/es/button'
import ConfigProvider from 'ant-design-vue/es/config-provider'
import { RangePicker } from 'ant-design-vue/es/date-picker'
import Form, { FormItem } from 'ant-design-vue/es/form'
import Input from 'ant-design-vue/es/input'
import Modal from 'ant-design-vue/es/modal'
import Pagination from 'ant-design-vue/es/pagination'
import Select from 'ant-design-vue/es/select'
import Spin from 'ant-design-vue/es/spin'
import Table from 'ant-design-vue/es/table'
import Tooltip from 'ant-design-vue/es/tooltip'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePwAntPage } from '@/components/common/usePwAntPage'
import BaseCard from '@/components/common/BaseCard.vue'
import { useUserStore } from '@/store/user'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createQualityResult, getQualityResult, listQualityResults, saveQualityResult } from '../../api'

const { t, locale } = useI18n()
const { antPrefix, antTheme, antLocale, popupHost, getPagePopup } = usePwAntPage(locale, 'pw-quality-ant', 'pw-quality-popups')
const label = (key: string) => t(`quality.results.${key}`)
const emptyFilters = () => ({ taskNo: '', targetKey: '', createdFrom: '', createdTo: '' })
const filters = reactive(emptyFilters())
const createdRange = computed<[string,string] | null>({
  get: (): [string,string] | null => filters.createdFrom || filters.createdTo
    ? [filters.createdFrom || "", filters.createdTo || ""]
    : null,
  set(value: [string,string] | null) {
    const [from, to] = value ?? []
    filters.createdFrom = from ?? ''
    filters.createdTo = to ?? ''
  }
})
function clearEmptyCreatedBound({ target }: Event) {
  if (!(target instanceof HTMLInputElement)) return
  if (target.tagName === 'INPUT' && target.value === '') {
    filters[target.id === 'quality-created-range' ? 'createdFrom' : 'createdTo'] = ''
  }
}

let applied = emptyFilters()
const rows = ref<QualityResult[]>([])
const fields = ref<QualityField[]>([])
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const pageSizeOptions = computed(() => [10, 20, 50, 100].map(value => ({
  value, label: `${value} ${antLocale.value.Pagination?.items_per_page}`
})))
function changePageSize(size: number) {
  pageSize.value = size
  page.value = Math.min(page.value, Math.max(1, Math.ceil(total.value / size)))
}
const loading = ref(false)
const listError = ref('')
const identityKeys = ['taskNo', 'targetKey']
const timeKeys = ['createdAt', 'updatedAt']
const fixedKeys = [...identityKeys, ...timeKeys]
const fieldKey = (field: QualityField) => `item.${field.name}`
const visibleFields = computed(() => fields.value.filter(field => field.visible))
const editableFields = computed(() => fields.value.filter(field => field.enabled !== false && field.editable))
const user = useUserStore()
const canWrite = computed(() => ['admin', 'supervisor', 'operator'].includes(user.role) && user.hasCapability('quality.write'))
const canEdit = computed(() => canWrite.value && editableFields.value.length > 0)
const columnLayout = computed(() => Object.fromEntries([
  ...fixedKeys.map(key => [key, {
    width: key.endsWith('At') ? 180 : 150, minWidth: 110, flexible: identityKeys.includes(key)
  }]),
  ...visibleFields.value.map(field => [fieldKey(field), { width: 155, minWidth: 100 }])
]))
const columns = shallowRef(reactive(useTableColumnWidths('quality.results', columnLayout.value)))
watch(() => JSON.stringify(visibleFields.value.map(fieldKey)), () => {
  columns.value = reactive(useTableColumnWidths('quality.results', columnLayout.value))
})

const tableFrame = ref<HTMLElement | null>(null)
const actionMeasure = ref<HTMLElement | null>(null)
const frameWidth = ref(0)
const actionWidth = ref(108)
const preferredTableWidth = computed(() =>
  Object.values<number>(columns.value.widths).reduce((sum, width) => sum + width, actionWidth.value))
const tableWidth = computed(() => Math.max(preferredTableWidth.value, frameWidth.value))
const tableColumns = computed(() => {
  const extra = tableWidth.value - preferredTableWidth.value
  const taskExtra = Math.floor(extra / 2)
  const extraWidths: Record<string,number> = { taskNo: taskExtra, targetKey: extra - taskExtra }
  const column = (key: string, title: string, field?:QualityField) => ({
    key,
    dataIndex: key,
    title,
    field,
    width: columns.value.widths[key] + (extraWidths[key] ?? 0),
    minWidth: columnLayout.value[key].minWidth,
    resizable: true,
    customHeaderCell: () => ({ class: undefined, 'data-quality-column': key })
  })
  return [
    ...fixedKeys.map(key => column(key, label(key))),
    ...visibleFields.value.map(field => column(fieldKey(field), fieldLabel(field), field)),
    { key: 'actions', title: label('actions'), width: actionWidth.value, fixed: 'right' as const, className: 'quality-actions-column' }
  ]
})

watch([tableFrame, actionMeasure], ([frame, measure], _, cleanup) => {
  if (!frame || !measure) return
  const observer = new ResizeObserver(() => {
    frameWidth.value = frame.clientWidth
    actionWidth.value = Math.ceil(measure.getBoundingClientRect().width) + 34
  })
  observer.observe(frame)
  observer.observe(measure)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })

let resizeStart: {key:string; actual:number; preferred:number} | undefined
function captureResize(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const handle = event.target.closest('.pw-quality-ant-table-resize-handle')
  const header = handle?.closest<HTMLElement>('[data-quality-column]')
  if (!header) return
  const key = header.dataset.qualityColumn
  if (!key) return
  resizeStart = { key, actual: header.getBoundingClientRect().width, preferred: columns.value.widths[key] }
}
function resizeColumn(width:number, column:ColumnType) {
  const key = String(column.key)
  if (resizeStart?.key !== key) return
  const { actual, preferred } = resizeStart
  const previous = columns.value.widths[key]
  columns.value.onHeaderDragEnd(width, actual + previous - preferred, { property: key })
}
function resetWidths() {
  resizeStart = undefined
  columns.value.reset()
}

const routeFrame = ref<HTMLElement | null>(null)
const availableWidth = ref<string>()
const headerInset = ref<string>()
let frameObserver: ResizeObserver | undefined
let mainContent: Element | null
let headerShell: Element | null | undefined
function fitRoute() {
  if (!mainContent || !routeFrame.value) return
  // 根壳有 1280 px 最小宽度。卡片按当前视口内的实际空间收敛。
  const style = getComputedStyle(mainContent)
  const gutter = Number.parseFloat(style.paddingRight)
  const left = routeFrame.value.getBoundingClientRect().left
  availableWidth.value = `${Math.max(0, document.documentElement.clientWidth - left - gutter)}px`
  if (headerShell) {
    const contentTop = mainContent.getBoundingClientRect().top + Number.parseFloat(style.paddingTop)
    // 顶栏的长面包屑可能换行，卡头仍需落在可操作区域。
    headerInset.value = `${Math.max(0, Math.ceil(headerShell.getBoundingClientRect().bottom + 8 - contentTop))}px`
  }
}

const activePopup = ref('')
const hintLayer = { zIndex: 2300 }
const tooltipTriggers: ('hover'|'focus'|'click')[] = ['hover', 'focus', 'click']
function setPopup(key: string, open: boolean) {
  if (open) activePopup.value = key
  else if (activePopup.value === key) activePopup.value = ''
}
const headerPopupKey = (key: string) => `header:${key}`
const overflowingHeaders = shallowRef(new Set())
watch([
  tableFrame,
  () => tableFrame.value && tableColumns.value,
  () => columns.value.version
], ([frame], _, cleanup) => {
  const headers = frame?.querySelectorAll<HTMLElement>('th[data-quality-column]') ?? []
  function measure() {
    const clipped = new Set()
    for (const header of headers) {
      const title = header.querySelector('.quality-column-title')
      if (title && title.scrollWidth > title.clientWidth) clipped.add(header.dataset.qualityColumn)
    }
    const previous = overflowingHeaders.value
    if (clipped.size === previous.size && [...clipped].every(key => previous.has(key))) return
    if (activePopup.value.startsWith('header:') && !clipped.has(activePopup.value.slice('header:'.length))) {
      activePopup.value = ''
    }
    overflowingHeaders.value = clipped
  }
  measure()
  if (!headers.length) return
  const observer = new ResizeObserver(measure)
  for (const header of headers) observer.observe(header)
  cleanup(() => observer.disconnect())
}, { flush: 'post' })

function onEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape' || (!activePopup.value && !dialogOpen.value)) return
  if (activePopup.value) activePopup.value = ''
  else closeDialog()
  event.preventDefault()
  event.stopPropagation()
}

let listRequest = 0
async function load() {
  const request = ++listRequest
  listError.value = ''
  loading.value = true
  try {
    const params: QualityQuery = { ...Object.fromEntries(Object.entries(applied).filter(([, value]) => value)),
      page: page.value, pageSize: pageSize.value }
    if (params.createdTo) params.endInclusive = true
    const result = await listQualityResults(params)
    if (request !== listRequest) return
    if (page.value > 1 && page.value > result.totalPages) {
      page.value = Math.max(1, result.totalPages)
      return
    }
    rows.value = result.items
    total.value = result.total
    fields.value = result.fields
  } catch {
    if (request === listRequest) listError.value = label('loadError')
  } finally {
    if (request === listRequest) loading.value = false
  }
}

watch([page, pageSize], load)

function search() {
  applied = { ...filters, taskNo: filters.taskNo.trim(), targetKey: filters.targetKey.trim() }
  if (page.value === 1) load()
  else page.value = 1
}

function resetFilters() {
  Object.assign(filters, emptyFilters())
  search()
}

function fieldLabel(field: QualityField) {
  const name = field.labels[locale.value] || field.labels['en-US'] || field.name
  return field.unit ? `${name} (${field.unit})` : name
}

function formatFixed(key: string, value: unknown) {
  const isTimestamp = key === 'createdAt' || key === 'updatedAt'
  return isTimestamp && typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value)
    ? value.slice(0, 19).replace('T', ' ')
    : value ?? label('emptyValue')
}

function linkUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 2048 ||
    !/^https?:\/\//i.test(value) || /[\s\\\p{C}]/u.test(value)) return ''
  try {
    const url = new URL(value)
    const authority = value.slice(value.indexOf('://') + 3).split(/[/?#]/, 1)[0]
    if (authority && url.hostname && url.port !== '0' && !/[@%]/.test(authority)) return url.href
  } catch { /* 历史无效值保持不可点击。 */ }
  return ''
}

function displayValue(field: QualityField, value: unknown) {
  if (value == null || field.type === 'link') return label('emptyValue')
  if (typeof value === 'boolean') return label(value ? 'yes' : 'no')
  return value
}

const listTitle = ref<HTMLElement | null>(null)
const dialogBody = ref<HTMLElement | null>(null)
let returnFocus: HTMLButtonElement | null
let popupScrollStart = 0
const getDialogPopup = (trigger: HTMLElement) => trigger.closest<HTMLElement>('.pw-quality-ant-modal-content') ?? trigger
const fieldId = (field: QualityField) => `quality-edit-${field.name}`
// Ant Select 的 undefined 表示未填，使用第三个选项明确表达 null。
const nullOption = 'null'
function booleanOptions(field: QualityField) {
  const options: {value:string|number; label:string}[] = [
    { value: 1, label: label('yes') },
    { value: 0, label: label('no') }
  ]
  if (field.isNullable || (!creating.value && draft.value[field.name] === null)) {
    options.unshift({ value: nullOption, label: label('emptyValue') })
  }
  return options
}
function setDialogPopup(key: string, open: boolean) {
  setPopup(key, open)
  if (!open) return
  popupScrollStart = dialogBody.value?.scrollTop ?? 0
  positionDialogPopup()
}
function positionDialogPopup() {
  if (!activePopup.value.startsWith('quality-edit-')) return
  const body = dialogBody.value
  if (!body) return
  getDialogPopup(body).style.setProperty('--pw-quality-popup-offset', `${popupScrollStart - body.scrollTop}px`)
}

const dialogOpen = ref(false)
const editing = ref(false)
const creating = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const saveError = ref('')
const attempted = ref(false)
const saving = ref(false)
const record = ref<QualityResult | null>(null)
const selectedTask = ref('')
const identity = reactive({ taskNo: '', targetKey: '' })
const draft = ref<QualityItems>({})
let detailRequest = 0
function openCreate(event: MouseEvent) {
  if (!canWrite.value) return
  returnFocus = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null
  activePopup.value = ''
  ++detailRequest
  creating.value = true
  editing.value = true
  record.value = null
  detailLoading.value = false
  detailError.value = ''
  saveError.value = ''
  attempted.value = false
  rejectedField.value = null
  Object.assign(identity, { taskNo: '', targetKey: '' })
  draft.value = Object.create(null)
  dialogOpen.value = true
}

function closeDialog() {
  if (!dialogOpen.value || saving.value) return
  ++detailRequest
  activePopup.value = ''
  draft.value = {}
  dialogOpen.value = false
}

function restoreFocus() {
  if (dialogOpen.value) return
  const target = returnFocus?.isConnected && !returnFocus.disabled ? returnFocus : listTitle.value
  target?.focus({ preventScroll: true })
  returnFocus = null
}

async function open(taskNo: string, edit: boolean, event?: MouseEvent) {
  if (event) returnFocus = event.currentTarget instanceof HTMLButtonElement ? event.currentTarget : null
  activePopup.value = ''
  const request = ++detailRequest
  selectedTask.value = taskNo
  dialogOpen.value = true
  creating.value = false
  record.value = null
  detailError.value = ''
  saveError.value = ''
  attempted.value = false
  editing.value = edit
  detailLoading.value = true
  try {
    const result = await getQualityResult(taskNo)
    if (request !== detailRequest) return
    record.value = result
    draft.value = { ...result.items }
  } catch {
    if (request === detailRequest) detailError.value = label('loadError')
  } finally {
    if (request === detailRequest) detailLoading.value = false
  }
}

const resultKey = (key: string) => 'result:' + key
const preparedResult = computed(() => {
  const create = creating.value
  const patch = []
  const issues: {key:string;label:string;message:string}[] = []
  const taskNo = create ? identity.taskNo.trim() : record.value?.taskNo ?? ''
  const targetKey = identity.targetKey.trim()
  const fail = (key:string, name:string, reason:string) => issues.push({ key, label: name, message: label(reason) })
  if (create && !/^[A-Za-z0-9._-]{1,50}$/.test(taskNo)) {
    fail('taskNo', label('taskNo'), 'invalidTaskNo')
  }
  if (create && targetKey && !/^[A-Za-z0-9._-]{1,64}$/.test(targetKey)) {
    fail('targetKey', label('targetKey'), 'invalidTargetKey')
  }
  for (const field of editableFields.value) {
    const key = field.name
    if (create && !Object.hasOwn(draft.value, key)) continue
    let value = draft.value[key] ?? null
    if (!create && value === (record.value?.items[key] ?? null)) continue
    if (create && field.isNullable && value === '' && ['number', 'link'].includes(field.type)) value = null
    if (value != null && field.type === 'number') {
      if (!/^-?\d{1,10}(?:\.\d{1,4})?$/.test(String(value))) {
        fail(resultKey(key), fieldLabel(field), 'invalidValue')
        continue
      }
      value = Number(value)
    }
    if (value != null && field.type === 'link' && !linkUrl(value)) {
      fail(resultKey(key), fieldLabel(field), 'invalidLink')
      continue
    }
    if (create || value !== record.value?.items[key]) patch.push([key, value])
  }
  return { issues, patch, taskNo, targetKey }
})
const rejectedField = ref<{ key:string; name?:string; reason:string; value:unknown } | null>(null)
const issues = computed(() => {
  if (!attempted.value) return []
  const local = preparedResult.value.issues
  const rejected = rejectedField.value
  if (!rejected || local.some(issue => issue.key === rejected.key)) return local
  const { key, reason, value, name } = rejected
  const field = editableFields.value.find(item => item.name === name)
  if (field ? draft.value[field.name] === value : creating.value && (key === "targetKey" ? identity.targetKey : identity.taskNo).trim() === value) {
    return [...local, { key, label: field ? fieldLabel(field) : label(key), message: label(reason) }]
  }
  return local
})

function getRejection(code:string | undefined, details:{field?:string;reason?:string} | undefined, taskNo: string, targetKey:string, submittedItems:QualityItems) {
  if (creating.value && code === 'quality.task_no_conflict') {
    return { key: 'taskNo', value: taskNo, reason: 'taskNoConflict' }
  }
  if (code !== 'quality.invalid_request' && code !== 'quality.forbidden' && code !== 'quality.target_conflict') return null
  const path = details?.field
  if (creating.value && path === 'taskNo') return { key: path, value: taskNo, reason: 'invalidTaskNo' }
  if (creating.value && path === 'targetKey') {
    return { key: path, value: targetKey, reason: code === 'quality.target_conflict' ? 'targetConflict' : 'invalidTargetKey' }
  }
  const field = editableFields.value.find(item => path === 'items.' + item.name)
  if (!field) return null
  const reasons: Record<string,string> = {
    field_not_nullable: 'valueRequired', expected_number: 'invalidValue', number_out_of_range: 'invalidValue',
    expected_boolean: 'invalidBoolean', invalid_url: 'invalidLink', expected_string_up_to_255: 'invalidText',
    invalid_unicode: 'invalidText', unknown_or_disabled_field: 'fieldUnavailable', field_not_editable: 'fieldUnavailable'
  }
  const reason = details?.reason && Object.hasOwn(reasons, details.reason) ? reasons[details.reason] : 'fieldRejected'
  return { key: resultKey(field.name), name: field.name, value: submittedItems[field.name], reason }
}
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)

async function submit() {
  if (!dialogOpen.value || !editing.value || !canWrite.value || saving.value || (!creating.value && !record.value)) return
  const create = creating.value
  const generation = detailRequest
  attempted.value = true
  saveError.value = ''
  rejectedField.value = null
  const { issues: invalid, patch, taskNo, targetKey } = preparedResult.value
  if (invalid.length) {
    await locate()
    return
  }
  if (!create && !patch.length) {
    closeDialog()
    return
  }
  const submittedItems = { ...draft.value }
  saving.value = true
  try {
    const body:QualityInput = { taskNo, items: Object.fromEntries(patch) }
    if (create) {
      if (targetKey) body.targetKey = targetKey
      await createQualityResult(body)
    } else {
      await saveQualityResult(body)
    }
    if (generation !== detailRequest) return
    saving.value = false
    closeDialog()
    await load()
  } catch (error) {
    if (generation !== detailRequest) return
    const response = apiFailure(error).response
    const code = response?.data?.errorCode
    const message = code === 'quality.task_no_conflict' ? 'taskNoConflict'
      : response?.status === 422 ? 'createInvalid'
      : response?.status === 401 ? 'createUnauthenticated'
      : response?.status === 403 ? 'createForbidden'
      : 'createUnknown'
    const rejected = getRejection(code, response?.data?.details, taskNo, targetKey, submittedItems)
    rejectedField.value = rejected
    if (rejected && issues.value.some(issue => issue.key === rejected.key)) {
      saving.value = false
      await locate()
    } else {
      saveError.value = create ? message : 'saveError'
    }
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  mainContent = routeFrame.value?.closest('.main-content') ?? null
  if (!mainContent) return
  headerShell = mainContent.previousElementSibling?.querySelector('.header-shell')
  fitRoute()
  frameObserver = new ResizeObserver(fitRoute)
  frameObserver.observe(mainContent)
  if (headerShell) frameObserver.observe(headerShell)
  window.addEventListener('resize', fitRoute)
  document.addEventListener('keydown', onEscape, true)
  load()
})

onBeforeUnmount(() => {
  ++listRequest
  ++detailRequest
  frameObserver?.disconnect()
  window.removeEventListener('resize', fitRoute)
  document.removeEventListener('keydown', onEscape, true)
})
</script>

<style scoped>
.quality-results-route { min-width: 0; }
.quality-results-card { height: auto; --quality-inset: 24px; container-type: inline-size; }
.quality-results-card :deep(.base-card__body) { padding: 0; }
.quality-results-card :deep(.base-card__header) { padding-inline: var(--quality-inset); }
.quality-results-card :deep(.base-card__header .table-actions button) { min-height: 40px; }
.card-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35; overflow-wrap: anywhere; }
.help-trigger {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: 24px; height: 24px; padding: 4px; border: 0; border-radius: 50%;
  background: transparent; color: var(--text-secondary); cursor: pointer;
}
.help-trigger:hover { color: var(--primary); }
.help-trigger:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
.filter-form {
  display: flex; flex-wrap: wrap; align-items: end; gap: 12px;
  padding: 16px var(--quality-inset); border-bottom: 1px solid var(--border-secondary);
}
.filter-keywords, .filter-conditions { display: grid; align-items: end; min-width: 0; gap: 12px; }
.filter-keywords { grid-template-columns: repeat(2, minmax(0, 1fr)); flex: 1 1 240px; }
.filter-conditions { grid-template-columns: minmax(0, 1fr) max-content; flex: 2 1 500px; }
.filter-form :deep(.pw-quality-ant-form-item) { min-width: 0; margin: 0; }
.filter-form :deep(.pw-quality-ant-picker) { width: 100%; }

.quality-list { padding: 12px var(--quality-inset) 24px; min-width: 0; }
.quality-table { position: relative; min-width: 0; }
.quality-table :deep(.pw-quality-ant-table-cell) { padding: 8px 12px !important; }
.quality-table :deep(.pw-quality-ant-table-thead > tr > th) { background: var(--bg-secondary); }
.quality-table :deep(td.quality-actions-column) { background: var(--bg-dialog); }
.quality-table :deep(.quality-actions-column) { padding-inline: 16px !important; box-shadow: -1px 0 var(--border-strong); }
.quality-table :deep(th.quality-actions-column) { text-align: center; }
.quality-column-title, .quality-cell { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.quality-column-title { padding-inline-end: 3px; }
.quality-column-hint {
  width: 100%; margin: 0; padding-block: 0; padding-inline-start: 0; border: 0;
  background: transparent; color: inherit; font: inherit; text-align: start; cursor: pointer;
}
.quality-column-hint:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
.quality-row-actions { display: flex; gap: 4px; justify-content: flex-end; }
.quality-row-action { border-color: var(--primary); color: color-mix(in srgb, var(--primary) 72%, var(--text-primary)); background: var(--primary-subtle); }
.quality-row-action--view { color: var(--text-secondary); background: var(--bg-dialog); border: 1px solid var(--border-strong); }
.quality-action-measure {
  position: absolute; visibility: hidden; pointer-events: none; display: flex; flex-direction: column;
  align-items: start; width: max-content; font: 600 13px var(--font-sans);
}
.quality-pagination {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; padding: 8px 12px;
}
.quality-pagination :deep(.pw-quality-ant-pagination) { display: flex; flex-wrap: wrap; }
.quality-pagination :deep(.pw-quality-ant-select) { min-width: 100px; }
.quality-page-size-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.result-dialog-body { min-height: 60px; overflow: auto; padding: 16px 24px; }
.result-dialog-body :deep(.pw-quality-ant-alert) { margin-bottom: 12px; }
.dialog-section + .dialog-section { border-top: 1px solid var(--border-primary); padding-top: 12px; }
.dialog-section__title { margin: 0 0 12px; color: var(--text-primary); font-size: 14px; font-weight: 600; }
.dialog-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
dl.pw-detail-fields { row-gap: 10px; }
.dialog-form-grid :deep(.pw-quality-ant-form-item) { margin-bottom: 14px; min-width: 0; }
.dialog-form-grid:not(.pw-detail-fields) dt { color: var(--text-secondary); }
.dialog-form-grid:not(.pw-detail-fields) dd { margin: 3px 0 12px; color: var(--text-primary); overflow-wrap: anywhere; }
.result-input { display: flex; align-items: center; gap: 8px; min-width: 0; }
.result-input .result-clear { flex: none; height: 24px; }
.result-input :deep(.pw-quality-ant-input) { flex: 1 1 110px; min-width: 0; }
.result-input :deep(.pw-quality-ant-select) { flex: 1; min-width: 0; }
a { color: var(--primary); text-decoration: underline; }

@container (max-width: 650px) {
  .quality-results-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 10px; }
  .quality-results-card :deep(.table-actions) { flex-wrap: wrap; }
}
@container (max-width: 440px) {
  .filter-conditions { grid-template-columns: minmax(0, 1fr); }
  .filter-actions { justify-self: end; }
}
@media (max-width: 600px) {
  .quality-results-card { --quality-inset: 16px; }
  .dialog-form-grid { grid-template-columns: minmax(0, 1fr); }
  .result-dialog-body { padding-inline: 16px; }
}

:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-content) {
  display: flex; flex-direction: column; max-height: calc(100dvh - 32px);
  padding: 0; border: 1px solid var(--border-strong);
}
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-header) {
  flex: none; margin: 0; padding: 16px 24px; border-bottom: 1px solid var(--border-primary);
  border-radius: 14px 14px 0 0;
}
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-title) {
  color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35;
}
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-body) { display: flex; min-height: 0; }
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-body > *) { flex: 1; }
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-footer) {
  flex: none; margin: 0; padding: 12px 24px; border-top: 1px solid var(--border-primary);
}
:global(.pw-quality-popups .pw-quality-dialog .pw-quality-ant-modal-footer .pw-quality-ant-btn) { height: 40px; }
:global(.pw-quality-popups .pw-quality-boolean-options) { translate: 0 var(--pw-quality-popup-offset, 0px); }
:global(.pw-quality-popups .pw-quality-page-options) { z-index: 2300; }
:global(.pw-quality-popups .pw-quality-date) { z-index: 2300; }
:global(.pw-quality-popups .pw-quality-hint .pw-quality-ant-tooltip-inner) {
  border: 1px solid var(--border-strong); color: var(--text-primary);
}
</style>
