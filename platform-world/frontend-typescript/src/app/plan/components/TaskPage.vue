<!-- 计划与实绩列表、详情及业务字段编辑；业务数据来自对应正式 API。 -->
<template>
  <div ref="pageRoot" class="page-layout" :style="{ paddingTop: `${pagePadding}px` }">
    <PwListCard>
      <template #title>
        <h3 class="card-title">{{ tr('title') }}</h3>
        <a-tooltip placement="bottomLeft" :open="activeHelp === 'hint-1'" @open-change="activeHelp = $event ? 'hint-1' : ''" :trigger="['hover', 'focus']">
          <template #title><div class="help-content">{{ tr('timeZone') }}</div></template>
          <button class="help-trigger" type="button" :aria-label="tr('timeZone')" @click="activeHelp = 'hint-1'" @keydown.esc.stop="activeHelp = ''">
            <span class="pw-icon"><QuestionFilled /></span>
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton v-if="kind === 'plan' && canManage && configAvailable" variant="primary" @click="newPlan">{{ tr('newPlan') }}</ActionButton>
          <ActionButton :loading="loading" @click="load">{{ tr('refresh') }}</ActionButton>
        </div>
      </template>
      <template #filters>
        <a-form class="filter-form" @submit.prevent="search" layout="vertical">
          <div class="filter-keywords">
            <a-form-item :label="tr('taskNo')"><a-input v-model:value="filters.taskNo" allow-clear /></a-form-item>
            <a-form-item :label="tr('targetKey')"><a-input v-model:value="filters.targetKey" allow-clear /></a-form-item>
          </div>
          <div class="filter-conditions">
            <a-form-item :label="tr('productionStatus')"><a-select v-model:value="filters.productionStatus" allow-clear><a-select-option v-for="s in productionStates" :key="s" :value="s">{{ tr(`statuses.${s}`) }}</a-select-option></a-select></a-form-item>
            <a-form-item :label="$t('common.createdTimeRange')" html-for="task-created-range"
              @input.capture="clearEmptyCreatedBound">
              <a-range-picker id="task-created-range" :value="createdRange ?? undefined" @update:value="createdRange = $event ? [String($event[0] ?? ''), String($event[1] ?? '')] : null"
                value-format="YYYY-MM-DDTHH:mm:ss[+08:00]" format="YYYY-MM-DD HH:mm:ss"
                :show-time="true" :allow-empty="[true, true]" :separator="'–'"
                :placeholder="[$t('common.rangeStart'), $t('common.rangeEnd')]" />
            </a-form-item>
            <a-form-item class="filter-actions">
              <ActionButton variant="primary" html-type="submit">{{ $t('common.search') }}</ActionButton>
              <ActionButton @click="resetFilters">{{ $t('common.reset') }}</ActionButton>
            </a-form-item>
          </div>
        </a-form>
      </template>
      <template #tools>
          <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="tr('resetWidthsHint')">
            <ActionButton size="small" @click="columns.reset">{{ tr('resetWidths') }}</ActionButton>
          </a-tooltip>
      </template>
      <a-table :key="columns.version.value" class="vibe-table pw-table-striped pw-list-table" :data-source="items" bordered :scroll="{ x: 'max-content' }" :loading="loading" :pagination="false" :custom-row="record => ({ onClick: () => openDetail(record) })" @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column v-for="col in fixedColumns" :key="col" :width="columns.widths[col]" :min-width="100" :title="tr(col)" :data-index="col" :ellipsis="true" :resizable="true">
          <template #default="{ record: row }">{{ displayFixed(row, col) }}</template>
        </a-table-column>
        <a-table-column v-for="field in visibleFields" :key="fieldKey(field)" :width="columns.widths[fieldKey(field)]" :min-width="100" :title="fieldLabel(field)" :data-index="fieldKey(field)" :ellipsis="true" :resizable="true">
          <template #default="{ record: row }">{{ displayValue(row.items?.[field.name]) }}</template>
        </a-table-column>
        <a-table-column :title="tr('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions" :class="{ 'task-row-actions-pair': canEditRecord }" @click.stop>
              <ActionButton size="small" variant="secondary" class="task-row-detail" @click="openDetail(row, 'view', $event)">{{ tr('detail') }}</ActionButton>
              <ActionButton v-if="canEditRecord" size="small" variant="row" @click="openDetail(row, 'edit', $event)">{{ tr('dialog.edit') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
      <template #footer>
        <PwPagination v-model:current-page="filters.page" v-model:page-size="filters.pageSize" :page-sizes="[10,20,50,100]" :total="total" @current-change="load" @size-change="load" :show-size-changer="true" :show-quick-jumper="true" />
      </template>
    </PwListCard>

    <a-modal width="min(760px, calc(100vw - 24px))" class="standard-form-dialog task-detail-dialog" :keyboard="!saving" :open="detailOpen" :mask-closable="!saving" :closable="false" centered @cancel="!saving && closeDetail()" :focus-trigger-after-close="false" :after-close="focus.restore">
      <template #title>
        <h2 ref="dialogHeading" class="pw-dialog-heading" tabindex="-1">{{ dialogTitle }}</h2>
        <div v-if="mode === 'view' && canSupplement" class="detail-actions">
          <ActionButton @click="startSupplement">{{ tr('supplement') }}</ActionButton>
        </div>
      </template>
      <p v-if="detailLoading" class="detail-state" role="status">{{ tr('dialog.loading') }}</p>
      <div v-else-if="detailError" class="detail-load-error">
        <a-alert type="error" :closable="false" show-icon :message="detailError" />
        <ActionButton @click="detailTarget && openDetail(detailTarget, mode)">{{ tr('dialog.retry') }}</ActionButton>
      </div>
      <template v-else-if="record && mode === 'view'">
        <section class="detail-section">
          <h3>{{ tr('dialog.basic') }}</h3>
          <dl class="detail-grid pw-detail-fields">
            <div v-for="key in basicKeys" :key="key"><dt>{{ tr(key) }}</dt><dd>{{ displayFixed(record, key) }}</dd></div>
          </dl>
        </section>
        <section class="detail-section">
          <h3>{{ tr('dialog.business') }}</h3>
          <dl class="detail-grid pw-detail-fields">
            <div v-for="field in formFields" :key="fieldKey(field)">
              <dt>{{ fieldLabel(field) }}</dt><dd>{{ displayValue(record.items?.[field.name]) }}</dd>
            </div>
            <div class="detail-full"><dt>{{ tr('remark') }}</dt><dd>{{ displayValue(record.remark) }}</dd></div>
          </dl>
        </section>
        <section class="detail-section">
          <h3>{{ tr('dialog.times') }}</h3>
          <dl class="detail-grid pw-detail-fields">
            <div v-for="key in timeKeys" :key="key"><dt>{{ tr(key) }}</dt><dd>{{ displayFixed(record, key) }}</dd></div>
          </dl>
        </section>
      </template>
      <template v-else-if="form">
        <div v-if="saveError" ref="saveAlert" class="detail-save-error">
          <a-alert type="error" :closable="false" show-icon :message="saveError" />
        </div>
        <a-form :disabled="saving" @submit.prevent layout="vertical">
          <section class="detail-section">
            <h3>{{ tr('dialog.basic') }}</h3>
            <a-row :gutter="16" class="detail-form-row">
              <a-col :span="12"><a-form-item :label="tr('taskNo')" :required="mode === 'new'"><a-input :disabled="mode !== 'new'" v-model:value="form.taskNo" /></a-form-item></a-col>
              <a-col :span="12"><a-form-item :label="tr('targetKey')"><a-input :disabled="!canEditTarget" v-model:value="form.targetKey" /></a-form-item></a-col>
              <a-col v-if="kind === 'plan' || mode === 'supplement'" :span="12"><a-form-item :label="tr('priority')"><a-input-number :min="1" :max="10" :disabled="!canEditOrders" v-model:value="form.priority" /></a-form-item></a-col>
              <a-col :span="12">
                <a-form-item :label="tr('productionStatus')">
                  <a-select v-if="canEditOrders" :value="form.productionStatus ?? undefined" @update:value="form.productionStatus = isStatus($event) ? $event : null" allow-clear>
                    <a-select-option v-for="s in productionStates" :key="s" :value="s">{{ tr(`statuses.${s}`) }}</a-select-option>
                  </a-select>
                  <span v-else>{{ stateLabel(record?.productionStatus) }}</span>
                </a-form-item>
              </a-col>
              <a-col v-if="record && kind === 'performance'" :span="12"><a-form-item :label="tr('lastObservedAt')">{{ displayFixed(record, 'lastObservedAt') }}</a-form-item></a-col>
            </a-row>
          </section>
          <section class="detail-section">
            <h3>{{ tr('dialog.business') }}</h3>
            <a-row :gutter="16" class="detail-form-row">
              <a-col v-for="field in formFields" :key="fieldKey(field)" :span="12">
                <a-form-item :label="fieldLabel(field)" :help="numberPrecisionError(field)">
                  <div class="pw-field-with-action">
                    <a-input v-if="field.type === 'string'" :maxlength="255" :disabled="!fieldEditable(field)" :value="textInput(form.items[field.name])" @update:value="form.items[field.name] = $event" />
                    <a-input-number v-else-if="field.type === 'number'" :disabled="!fieldEditable(field)" :value="textInput(form.items[field.name])" @change="form.items[field.name] = $event" @input="trackNumberInput(field, $event)" />
                    <a-select v-else :disabled="!fieldEditable(field)" :value="booleanInput(form.items[field.name])" @update:value="form.items[field.name] = $event == null ? null : $event === 1" :allow-clear="field.isNullable">
                      <a-select-option :value="1">{{ tr('yes') }}</a-select-option><a-select-option :value="0">{{ tr('no') }}</a-select-option>
                    </a-select>
                    <ActionButton v-if="mode !== 'new' && field.isNullable && fieldEditable(field)" size="small"
                      :aria-label="`${tr('clearValue')} · ${fieldLabel(field)}`" :disabled="saving" @click="clearField(field)">{{ tr('clearValue') }}</ActionButton>
                  </div>
                </a-form-item>
              </a-col>
              <a-col :span="24"><a-form-item :label="tr('remark')"><a-textarea :maxlength="500" :disabled="!canEditRemark" :value="form.remark ?? undefined" @update:value="form.remark = $event" /></a-form-item></a-col>
              <a-col v-if="mode === 'supplement'" :span="24">
                <div class="backfill-option">
                  <a-checkbox v-model:checked="form.backfillExisting">{{ tr('backfillExisting') }}</a-checkbox>
                  <a-tooltip placement="top" :open="activeHelp === 'hint-2'" @open-change="activeHelp = $event ? 'hint-2' : ''" :trigger="['hover', 'focus']">
                    <template #title><div class="help-content">{{ tr('dialog.backfillHint') }}</div></template>
                    <button class="help-trigger" type="button" :aria-label="tr('dialog.backfillHint')"
                      @click="activeHelp = 'hint-2'">
                      <span class="pw-icon"><QuestionFilled /></span>
                    </button>
                  </a-tooltip>
                </div>
              </a-col>
            </a-row>
          </section>
        </a-form>
      </template>
      <template #footer>
        <div class="detail-actions">
          <ActionButton v-if="mode === 'view'" @click="closeDetail">{{ $t('common.close') }}</ActionButton>
          <template v-else>
            <ActionButton :disabled="saving" @click="cancelEdit">{{ $t('common.cancel') }}</ActionButton>
            <ActionButton v-if="canEditRemark" variant="primary" :loading="saving" @click="save">{{ $t('common.save') }}</ActionButton>
          </template>
        </div>
      </template>
    </a-modal>
  </div>
</template>
<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type { TaskField, TaskRow, TaskItems, TaskDraft, TaskApi, TaskUpdate, ProductionStatus, TaskQuery } from '@/app/plan/types'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { useI18n } from 'vue-i18n'
import { onBeforeRouteLeave } from 'vue-router'
import { useDialogReturnFocus, notify } from '@/components/common/pwFeedback'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import { useUserStore } from '@/store/user'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import PwListCard from '@/components/common/PwListCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTaskPagePadding } from './useTaskPagePadding'

const props = defineProps<{kind:'plan'|'performance'; api: TaskApi}>()
const { t, te, locale } = useI18n()
const tr = (key: string, params = {}) => t(`${props.kind}.workflow.${key}`, params)
const user = useUserStore()
const canManage = computed(() => (user.isAdmin || user.role === 'supervisor') && user.hasCapability('plan.write'))
const productionStates: ProductionStatus[] = ['new', 'running', 'completed', 'error']
function isStatus(value: unknown): value is ProductionStatus {
  return productionStates.some(status => status === value)
}
const defaults = { page: 1, pageSize: 20, taskNo: '', targetKey: '', productionStatus: '', createdFrom: '', createdTo: '', sortOrder: 'desc' }
const filterKey = `aiis-ics:task-filters:${props.kind}:${user.username}`
const filters = reactive({ ...defaults })
try {
  const saved: unknown = JSON.parse(localStorage.getItem(filterKey) ?? "null")
  if (saved && typeof saved === 'object') {
    for (const key of ['page', 'pageSize'] as const) {
      const value: unknown = Reflect.get(saved, key)
      if (typeof value === 'number' && Number.isInteger(value) && value > 0) filters[key] = value
    }
    for (const key of ['taskNo', 'targetKey', 'createdFrom', 'createdTo'] as const) {
      const value: unknown = Reflect.get(saved, key)
      if (typeof value === 'string') filters[key] = value
    }
    if ('productionStatus' in saved && isStatus(saved.productionStatus)) filters.productionStatus = saved.productionStatus
    if ('sortOrder' in saved && saved.sortOrder === 'asc') filters.sortOrder = 'asc'
  }
} catch { /* 本机偏好不可用时使用默认筛选。 */ }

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
    filters[target.id === 'task-created-range' ? 'createdFrom' : 'createdTo'] = ''
  }
}

const { pageRoot, pagePadding } = useTaskPagePadding()

const fields = ref<TaskField[]>([]), recordFields = ref<TaskField[]>([]), items = ref<TaskRow[]>([]), total = ref(0)
const loading = ref(false), saving = ref(false), configAvailable = ref(false)
const detailOpen = ref(false)
const focus = useDialogReturnFocus(() => detailOpen.value)
const record = ref<TaskRow | null>(null), form = ref<TaskDraft | null>(null), original = ref<TaskDraft | null>(null), mode = ref('view'), planFields = ref<TaskField[] | null>(null)
const detailTarget = ref<Pick<TaskRow,"id"|"taskNo"> | null>(null), detailLoading = ref(false), detailError = ref(''), saveError = ref('')
const dialogHeading = ref<HTMLElement | null>(null), saveAlert = ref<HTMLElement | null>(null)
const numberInputs = reactive(new Map<string,string>())
const formFields = computed(() => mode.value === 'supplement' ? planFields.value ?? [] : recordFields.value)
const flexibleColumns = new Set(['taskNo', 'targetKey'])
const fixedColumns = computed(() => props.kind === 'plan'
  ? ['taskNo', 'targetKey', 'productionStatus', 'priority', 'createdAt', 'updatedAt']
  : ['taskNo', 'targetKey', 'productionStatus', 'hasPlan', 'createdAt', 'lastObservedAt', 'updatedAt'])
const visibleFields = computed(() => fields.value.filter(f => f.enabled && f[`${props.kind}Visible`])
  .sort((a, b) => (a[`${props.kind}Order`] ?? a.slotNo) - (b[`${props.kind}Order`] ?? b.slotNo)))
const fieldKey = (field: TaskField) => `${field.scope}.${field.name}`
const columns = computed(() => useTableColumnWidths(`generic-task.${props.kind}`, Object.fromEntries([
  ...fixedColumns.value.map(key => [key, { width: key.endsWith('At') ? 180 : 150, minWidth: 100, flexible: flexibleColumns.has(key) }]),
  ...visibleFields.value.map(field => [fieldKey(field), { width: 150, minWidth: 100 }])
])))
const fieldLabel = (field: TaskField) => `${field.labels?.[locale.value] || field.labels?.['en-US'] || field.name}${field.unit ? ` (${field.unit})` : ''}`
const canEditOrders = computed(() => canManage.value && (props.kind === 'plan' || mode.value === 'supplement'))
const canEditTarget = computed(() => canEditOrders.value && (mode.value !== 'edit' || !record.value?.targetKey))
const canEditRecord = computed(() => props.kind === 'plan'
  ? canManage.value
  : ['admin', 'supervisor', 'operator'].includes(user.role) && user.hasCapability('performance.write'))
const canEditRemark = computed(() => !!form.value && (mode.value === 'supplement'
  ? canEditOrders.value && user.hasPageAccess('plan.list')
  : canEditRecord.value))
const canSupplement = computed(() => props.kind === 'performance' && canManage.value && user.hasPageAccess('plan.list') && record.value && !record.value.hasPlan && planFields.value)
const basicKeys = computed(() => ['taskNo', 'targetKey', 'productionStatus', props.kind === 'plan' ? 'priority' : 'hasPlan'])
const timeKeys = computed(() => props.kind === 'performance'
  ? ['createdAt', 'updatedAt', 'lastObservedAt', 'startedAt', 'completedAt']
  : ['createdAt', 'updatedAt'])
const dialogTitle = computed(() => {
  if (mode.value === 'new') return tr('newPlan')
  const identity = record.value?.taskNo ?? detailTarget.value?.taskNo ?? detailTarget.value?.id
  const key = { view: 'viewTitle', edit: 'editTitle', supplement: 'supplementTitle' }[mode.value]
  return identity == null ? tr('detail') : tr(`dialog.${key}`, { taskNo: identity })
})

const textInput = (value: unknown) => typeof value === "number" || typeof value === "string" ? value : undefined
const booleanInput = (value: unknown) => typeof value === "boolean" ? Number(value) : undefined
function displayValue(value: unknown) {
  if (value == null) return '—'
  return typeof value === 'boolean' ? tr(value ? 'yes' : 'no') : String(value)
}
function stateLabel(value: unknown) { return typeof value === "string" && isStatus(value) ? tr(`statuses.${value}`) : '—' }
function displayFixed(row: TaskRow, key: string) {
  // API 已返回固定业务时区的墙钟时间，只截取页面需要的秒级精度。
  if (key.endsWith('At')) return row[key] ? String(row[key]).slice(0, 19).replace('T', ' ') : '—'
  return key === 'productionStatus' ? stateLabel(row[key]) : displayValue(row[key])
}
function fieldEditable(field: TaskField) {
  if (canEditOrders.value) return field.planEditable
  return props.kind === 'performance' && field.performanceOwner === 'manual' && field.performanceEditable && canEditRemark.value
}
function trackNumberInput(field: TaskField, event: string | {target?: HTMLInputElement}) {
  const raw = typeof event === 'string' ? event : event.target?.value
  if (field.type === 'number' && typeof raw === 'string') numberInputs.set(field.name, raw)
}
function clearField(field: TaskField) {
  numberInputs.delete(field.name)
  if (form.value) form.value.items[field.name] = null
}
function numberPrecisionError(field: TaskField) {
  if (field.type !== 'number' || !fieldEditable(field)) return ''
  const raw = numberInputs.get(field.name) ?? String(form.value?.items[field.name] ?? '')
  const [coefficient, exponent = '0'] = raw.toLowerCase().split('e')
  const digits = coefficient.replace(/^[+-]/, '').replace('.', '')
  if (!/[1-9]/.test(digits)) return ''
  const trailingZeros = digits.length - digits.replace(/0+$/, '').length
  const fractionalDigits = (coefficient.split('.')[1]?.length ?? 0) - Number(exponent) - trailingZeros
  return fractionalDigits > 5 ? tr('dialog.numberPrecision') : ''
}
function errorLabel(error: unknown) {
  const key = apiFailure(error).response?.data?.errorCode?.replace('task.', '')
  return key && te(`${props.kind}.workflow.errors.${key}`) ? tr(`errors.${key}`) : tr('requestFailed')
}
let loadId = 0
async function load() {
  const id = ++loadId
  loading.value = true
  try {
    const { page, pageSize, taskNo, targetKey, productionStatus, createdFrom, createdTo, sortOrder } = filters
    const params: TaskQuery = { page, pageSize, sortOrder: sortOrder === 'asc' ? 'asc' : 'desc' }
    if (taskNo) params.taskNo = taskNo
    if (targetKey) params.targetKey = targetKey
    if (isStatus(productionStatus)) params.productionStatus = productionStatus
    if (createdFrom) params.createdFrom = createdFrom
    if (createdTo) {
      params.createdTo = createdTo
      params.endInclusive = true
    }
    const [config, result] = await Promise.all([props.api.getConfig(props.kind), props.api.list(params)])
    if (id !== loadId) return
    fields.value = config.fields
    configAvailable.value = true
    items.value = result.items
    total.value = result.total
  } catch (error) {
    if (id === loadId) notify.error(errorLabel(error))
  } finally {
    if (id === loadId) loading.value = false
  }
}
function search() { filters.page = 1; load() }
function resetFilters() { Object.assign(filters, defaults); load() }
function setForm(row?: Partial<TaskRow> | null) {
  numberInputs.clear()
  const items:TaskItems = Object.assign(Object.create(null), row?.items)
  const initial = { taskNo: row?.taskNo ?? '', targetKey: row?.targetKey ?? '', priority: row?.priority ?? 5,
    remark: row?.remark ?? null, productionStatus: row?.productionStatus ?? null, items, backfillExisting: false }
  original.value = initial
  form.value = { ...initial, items: Object.assign(Object.create(null), items) }
}
let intent = 0
function resetDetail(nextMode: string, target: Pick<TaskRow,"id"|"taskNo"> | null = null) {
  intent += 1
  mode.value = nextMode
  detailTarget.value = target
  record.value = null
  form.value = null
  original.value = null
  recordFields.value = []
  planFields.value = null
  detailLoading.value = false
  detailError.value = ''
  saveError.value = ''
  saving.value = false
  return intent
}
function closeDetail() {
  // 关闭时立即失效，淡出期间保留画面。每次打开初始化，不消费动画结束后的 model 更新。
  intent += 1
  detailOpen.value = false
  saving.value = false
  detailLoading.value = false
}
async function newPlan(event: MouseEvent) {
  if (!canManage.value) return
  focus.capture(event?.currentTarget instanceof Element ? event.currentTarget : null)
  const id = resetDetail('new')
  detailOpen.value = false
  try {
    const config = await props.api.getConfig('plan')
    if (id !== intent) return
    recordFields.value = config.fields.filter(f => f.enabled)
    setForm()
    detailOpen.value = true
  } catch (error) {
    if (id === intent) notify.error(errorLabel(error))
  }
}
async function openDetail(row: Pick<TaskRow,"id"|"taskNo">, nextMode = 'view', event?: MouseEvent) {
  if (nextMode === 'edit' && !canEditRecord.value) return
  if (event) focus.capture(event.currentTarget instanceof Element ? event.currentTarget : null)
  const id = resetDetail(nextMode, { id: row.id, taskNo: row.taskNo })
  detailLoading.value = true
  detailOpen.value = true
  try {
    const [value, config] = await Promise.all([props.api.detail(row.id), props.api.getConfig(props.kind)])
    if (id !== intent) return
    record.value = value
    recordFields.value = config.fields.filter(f => f.enabled)
    setForm(value)
  } catch (error) {
    if (id === intent) detailError.value = errorLabel(error)
    return
  } finally {
    if (id === intent) detailLoading.value = false
  }
  if (nextMode === 'view' && props.kind === 'performance' && canManage.value && user.hasPageAccess('plan.list') && !record.value.hasPlan) {
    try {
      const config = await props.api.getConfig('plan')
      if (id === intent) planFields.value = config.fields.filter(f => f.enabled)
    } catch { /* 实绩可继续查看，补建入口等待有效计划配置。 */ }
  }
}
function focusHeading() {
  const id = intent
  nextTick(() => { if (id === intent) dialogHeading.value?.focus() })
}
function startSupplement() {
  if (mode.value !== 'view' || !canSupplement.value) return
  mode.value = 'supplement'
  if (!record.value) return
  setForm({ taskNo: record.value.taskNo })
  focusHeading()
}
function cancelEdit() {
  if (saving.value) return
  if (mode.value !== 'supplement') {
    closeDetail()
    return
  }
  mode.value = 'view'
  saveError.value = ''
  setForm(record.value)
  focusHeading()
}
function changedValues() {
  const current = form.value
  const initial = original.value
  if (!initial || !current) throw new Error("Missing task draft")
  const body: TaskUpdate = { taskNo: current.taskNo }
  if (current.remark !== initial.remark) body.remark = current.remark
  if (canEditOrders.value) {
    if (canEditTarget.value && current.targetKey && current.targetKey !== initial.targetKey) body.targetKey = current.targetKey
    if (Number.isInteger(current.priority) && current.priority !== initial.priority) body.priority = current.priority
    if (current.productionStatus && current.productionStatus !== initial.productionStatus) body.productionStatus = current.productionStatus
  }
  if (mode.value === 'supplement' && current.backfillExisting) body.backfillExisting = true
  const patch = Object.fromEntries(formFields.value.filter(field => {
    const value = current.items[field.name]
    return fieldEditable(field) && value !== undefined && value !== initial.items[field.name] && (value !== null || field.isNullable)
  }).map(field => [field.name, current.items[field.name]]))
  if (Object.keys(patch).length) body.items = patch
  return body
}
async function save() {
  if (!detailOpen.value || mode.value === 'view' || saving.value || !canEditRemark.value) return
  if (formFields.value.some(numberPrecisionError)) return
  const id = intent
  saving.value = true
  saveError.value = ''
  try {
    const update = mode.value === 'supplement' ? props.api.upsertPlan : props.api.upsert
    if (!update) return
    await update(changedValues())
    if (id !== intent) return
    notify.success(tr('saved'))
    await load()
    if (id === intent) closeDetail()
  } catch (error) {
    if (id !== intent) return
    if (mode.value === 'new') notify.error(errorLabel(error))
    else {
      saveError.value = errorLabel(error)
      nextTick(() => { if (id === intent) saveAlert.value?.scrollIntoView({ block: 'nearest' }) })
    }
  } finally {
    if (id === intent) saving.value = false
  }
}

watch(filters, value => {
  try { localStorage.setItem(filterKey, JSON.stringify(value)) } catch { /* 本机偏好不可用不影响查询。 */ }
}, { deep: true })
onMounted(load)
onBeforeRouteLeave(closeDetail)
onBeforeUnmount(() => { closeDetail(); loadId += 1 })
const activeHelp = ref('')
</script>

<style scoped>
.page-layout { container-type: inline-size; }
.card-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35; overflow-wrap: anywhere; }
.help-trigger { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--text-secondary); font-size: 16px; cursor: pointer; }
.help-trigger:hover { color: var(--primary); }
.help-trigger:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.help-content { max-width: min(340px, calc(100vw - 56px)); white-space: normal; overflow-wrap: anywhere; }
.filter-form { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
.filter-keywords, .filter-conditions { display: grid; min-width: 0; gap: 12px; align-items: end; }
.filter-keywords { flex: 1 1 240px; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.filter-conditions {
  flex: 2 1 680px;
  grid-template-columns: minmax(110px, 1fr) minmax(340px, 2.8fr) max-content;
}
.filter-form :deep(.ant-form-item) { min-width: 0; margin-bottom: 0; }
.filter-form :deep(.ant-select), .filter-form :deep(.ant-input), .filter-form :deep(.ant-picker) { width: 100%; max-width: 100%; min-width: 0; }
.filter-actions :deep(.ant-form-item-control-input-content) { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.filter-actions :deep(.ant-btn + .ant-btn) { margin-left: 0; }
.task-row-actions-pair { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; }
.task-row-detail.ant-btn {
  background: transparent;
  border-color: var(--border-strong);
  color: var(--text-secondary);
}
.task-row-detail.ant-btn:hover,
.task-row-detail.ant-btn:focus-visible {
  background: var(--bg-overlay);
  color: var(--text-primary);
}
@container (max-width: 730px) {
  .filter-conditions { grid-template-columns: minmax(0, 1fr) max-content; }
  .filter-conditions > :first-child { grid-column: 1 / -1; }
}
@container (max-width: 440px) {
  .filter-conditions { grid-template-columns: minmax(0, 1fr); }
  .filter-actions :deep(.ant-form-item-control-input-content) { justify-content: flex-start; }
}


:global(.task-detail-dialog.ant-modal) {
  --task-dialog-inset: clamp(16px, 4vw, 32px);
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 24px);
  padding: 0;
  max-height: calc(100dvh - 24px);
}
:global(.task-detail-dialog .ant-modal-header) {
  flex: none;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 16px;
  min-height: 0;
  padding: 16px var(--task-dialog-inset);
}
:global(.task-detail-dialog .pw-dialog-heading) {
  min-width: 0;
  margin: 0;
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
:global(.task-detail-dialog .ant-modal-body) {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 18px var(--task-dialog-inset);
}
:global(.task-detail-dialog .ant-modal-footer) {
  flex: none;
  padding: 14px var(--task-dialog-inset);
}
.detail-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
.detail-actions :deep(.ant-btn + .ant-btn) { margin-left: 0; }
.detail-state { margin: 0; color: var(--text-secondary); }
.detail-load-error { display: grid; gap: 12px; justify-items: start; }
.detail-save-error { margin-bottom: 12px; }
.detail-section {
  min-width: 0;
  padding: 14px 16px;
  border: 1px solid var(--border-secondary);
  border-radius: 12px;
}
.detail-section + .detail-section { margin-top: 12px; }
.detail-section h3 { margin: 0 0 12px; color: var(--text-primary); font-size: 14px; font-weight: 590; }
.detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 16px; margin: 0; }
.detail-full { grid-column: 1 / -1; }
.detail-form-row :deep(.ant-form-item-label) { height: auto; white-space: normal; overflow-wrap: anywhere; }
.detail-form-row :deep(.ant-input-number), .detail-form-row :deep(.ant-select) { width: 100%; }
.detail-form-row :deep(.ant-checkbox-wrapper), .detail-form-row :deep(.ant-checkbox-label) { height: auto; white-space: normal; }
.backfill-option { display: flex; align-items: center; gap: 4px; }
@media (max-width: 520px) {
  .detail-grid { grid-template-columns: minmax(0, 1fr); }
  .detail-form-row :deep(.ant-col-12) { flex: 0 0 100%; max-width: 100%; }
}
</style>
