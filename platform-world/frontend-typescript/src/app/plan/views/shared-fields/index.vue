<!-- 计划、实绩本地字段与共享字段复用的主表和配置操作。 -->
<template>
  <div ref="pageRoot" class="shared-field-page" :style="{ paddingTop: `${pagePadding}px` }">
    <BaseCard>
      <template #title>
        <h3 class="card-title">{{ tr(isLocal ? 'local.title' : 'sharedFieldSettings') }}</h3>
        <a-tooltip placement="bottomLeft" :open="activeHelp === 'hint-1'" @open-change="activeHelp = $event ? 'hint-1' : ''" :trigger="['hover', 'focus']">
          <template #title><div class="help-content">{{ tr(isLocal ? 'local.help' : 'shared.help') }}</div></template>
          <button class="help-trigger" type="button" :aria-label="tr(isLocal ? 'local.helpLabel' : 'shared.helpLabel')"
            @click="activeHelp = 'hint-1'" @keydown.esc.stop="activeHelp = ''">
            <span class="pw-icon"><QuestionFilled /></span>
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton v-if="isLocal" :disabled="busy" @click="router.push(`/${module}/list`)">{{ tr('local.back') }}</ActionButton>
          <span v-if="config" class="card-status-pill">{{ tr('configVersion') }} {{ config.configVersion }} / {{ tr('revision') }} {{ config?.configRevision }}</span>
          <ActionButton variant="primary" :disabled="!config || loading" @click="addField">{{ tr('addField') }}</ActionButton>
          <ActionButton :loading="loading" @click="load">{{ tr('refresh') }}</ActionButton>
        </div>
      </template>

      <a-form class="shared-filters pw-card-tools" :class="{ 'shared-filters--plan': !settings.owners.length }" @submit.prevent="search" layout="vertical">
        <a-form-item :label="tr('shared.search')"><a-input :aria-label="tr('shared.search')" v-model:value="filters.keyword" allow-clear /></a-form-item>
        <a-form-item :label="tr('enabled')">
          <a-select :aria-label="tr('enabled')" v-model:value="filters.enabled">
            <a-select-option value="">{{ tr('shared.all') }}</a-select-option>
            <a-select-option value="enabled">{{ tr('shared.enabled') }}</a-select-option>
            <a-select-option value="disabled">{{ tr('shared.disabled') }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="settings.owners.length" :label="tr('owner')">
          <a-select :aria-label="tr('owner')" v-model:value="filters.owner">
            <a-select-option value="">{{ tr('shared.all') }}</a-select-option>
            <a-select-option v-for="owner in settings.owners" :key="owner" :value="owner">{{ tr('owners.' + owner) }}</a-select-option>
          </a-select>
        </a-form-item>
        <div class="shared-filter-actions pw-card-tool-field">
          <div class="table-actions">
            <ActionButton variant="primary" native-type="submit">{{ t('common.search') }}</ActionButton>
            <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
          </div>
        </div>
      </a-form>

      <a-alert v-if="loadError" type="error" :closable="false" show-icon :message="groupText('loadFailed')" />
      <div class="pw-list-panel" style="--pw-list-inset: var(--shared-inset)">
        <div class="pw-list-toolbar">
          <div class="pw-list-toolbar__start">
            <span aria-live="polite">{{ tr('shared.selected', { count: selections.size }) }}</span>
            <div class="table-actions">
              <ActionButton size="small" :disabled="!selections.size || loading" @click="openEdit('batch', selectedRows, $event)">{{ tr('shared.batchEdit') }}</ActionButton>
              <ActionButton size="small" :disabled="!selections.size || loading" @click="openDelete('batch', selectedRows, $event)">{{ tr('shared.batchDelete') }}</ActionButton>
            </div>
          </div>
          <a-tooltip :trigger="['hover', 'focus']" :title="tr('resetWidthsHint')">
            <ActionButton size="small" @click="columns.reset">{{ tr('resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-table ref="tableRef" :key="columns.version.value" :row-key="identity" class="vibe-table pw-table-striped pw-list-table" :row-class-name="selectionRowClass" :data-source="pageRows" bordered :locale="{ emptyText: config && fields.length ? tr('shared.noMatches') : groupText('noFields') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
          <a-table-column align="center" :resizable="false" :width="selectionColumnWidth">
            <template #title>
              <a-checkbox class="table-cell-checkbox" :indeterminate="someOnPage && !wholePage" :disabled="!pageRows.length" :aria-label="tr('shared.selectPage')" @update:checked="selectPage" :checked="wholePage" />
            </template>
            <template #default="{ record: row }">
              <a-checkbox class="table-cell-checkbox" :aria-label="tr('shared.selectRow', { name: row.name })" @update:checked="selectRow(row, $event)" :checked="selections.has(identity(row))" />
            </template>
          </a-table-column>
          <a-table-column v-for="(label, key) in columnLabels" :key="key" :width="columnWidth(key)" :min-width="columnDefinitions[key].minWidth" :title="tr(label ?? '')" :data-index="key" :ellipsis="true" :resizable="true">
            <template #default="{ record: row }">
              <a-tag v-if="key === 'enabled'" :color="row.enabled ? 'success' : 'default'">{{ tr(row.enabled ? 'shared.enabled' : 'shared.disabled') }}</a-tag>
              <template v-else>{{ cell(row, key) }}</template>
            </template>
          </a-table-column>
          <a-table-column :title="tr('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
              <div class="row-actions">
                <ActionButton variant="row" :disabled="loading" @click="openEdit('single', [row], $event)">{{ tr('shared.edit') }}</ActionButton>
                <ActionButton size="small" variant="danger" :disabled="loading" @click="openDelete('single', [row], $event)">{{ tr('deleteField') }}</ActionButton>
              </div>
            </div></template>
          </a-table-column>
        </a-table>
        <PwPagination v-model:current-page="page" v-model:page-size="pageSize" :total="filtered.length" :page-sizes="[10,20,50,100]" :show-size-changer="true" :show-quick-jumper="false" />
      </div>
    </BaseCard>

    <a-modal :title="tr(editTitle)" :width="editMode === 'batch' ? 'min(1400px, calc(100vw - 24px))' : 'min(720px, calc(100vw - 24px))'" destroy-on-close class="standard-form-dialog shared-dialog" :class="{ 'single-field-dialog': editMode !== 'batch' }" :open="editOpen" :mask-closable="!busy" :keyboard="!busy" :closable="false" centered @cancel="cancelEdit" :focus-trigger-after-close="false" :after-close="restoreDialogFocus">
      <a-alert v-if="message" ref="editAlert" type="warning" :closable="false" show-icon :message="message" />
      <ActionButton v-if="isLocal && pendingReconciliation && !reconciliation.length"
        :loading="busy" @click="retryReconciliation">{{ tr('local.retryRead') }}</ActionButton>
      <div v-if="reconciliation.length" class="shared-reconciliation" role="status">
        <p>{{ tr('shared.currentRevision', { revision: config?.configRevision }) }}</p>
        <ul><li v-for="item in reconciliation" :key="identity(item)">{{ describe(item) }} · {{ tr(item.status ?? "") }}</li></ul>
      </div>
      <TaskFieldEditor v-if="editMode === 'batch'" :aria-busy="busy" :kind="settingsKind" :module="module" :draft-rows="draftRows">
        <template #tools>
          <div class="pw-list-toolbar__start shared-table-note">{{ tr('shared.batchHint', { count: draftRows.length }) }}</div>
        </template>
      </TaskFieldEditor>
      <SharedFieldForm v-else-if="draftRows.length" v-model="draftRows[0]" :kind="settingsKind" :tr="tr" :is-new="editMode === 'new'" :disabled="busy"
        @keydown.esc.capture="cancelFromFieldHelp" />
      <template #footer>
        <div class="table-actions" :class="{ 'single-field-actions': editMode !== 'batch' }">
          <ActionButton :disabled="busy" @click="cancelEdit">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="busy" :disabled="blocked" @click="save">{{ t('common.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="deleteMode === 'single' ? tr('dialog.deleteTitle') : groupText('deleteTitle', { count: targets.length })" width="min(540px, calc(100vw - 24px))" destroy-on-close class="standard-form-dialog compact-form-dialog pw-compact-confirm" :open="deleteOpen" :mask-closable="!busy" :keyboard="!busy" :closable="false" centered @cancel="!busy && (deleteOpen = false)" :focus-trigger-after-close="false" :after-close="restoreDialogFocus">
      <a-alert v-if="message" ref="deleteAlert" type="warning" :closable="false" show-icon :message="message" />
      <ActionButton v-if="isLocal && pendingReconciliation && !reconciliation.length"
        :loading="busy" @click="retryReconciliation">{{ tr('local.retryRead') }}</ActionButton>
      <p class="shared-description">{{ tr(deleteMode === 'single' ? 'dialog.deletePrompt' : 'shared.deleteHint') }}</p>
      <p v-if="deleteMode === 'single'" class="shared-description">{{ tr('dialog.externalReferences') }}</p>
      <p v-if="reconciliation.length">{{ tr('shared.currentRevision', { revision: config?.configRevision }) }}</p>
      <ul class="shared-targets">
        <li v-for="item in (reconciliation.length ? reconciliation : targets)" :key="identity(item)">
          {{ describe(item) }}<template v-if="item.status"> · {{ tr(item.status ?? "") }}</template>
        </li>
      </ul>
      <template #footer>
        <div class="core-dialog-footer" v-focus-confirm-cancel="deleteOpen">
          <ActionButton :disabled="busy" @click="deleteOpen = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="danger" :loading="busy" :disabled="blocked" @click="confirmDelete">{{ tr(deleteMode === 'single' || isLocal ? 'local.confirmDelete' : 'deleteField') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type { FieldKey, FieldSummary, FieldPatch } from '../../types'
import type { TaskField, TaskConfig } from '@/app/plan/types'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { captureDialogFocus, notify, vFocusConfirmCancel } from '@/components/common/pwFeedback'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import TaskFieldEditor from '../../components/TaskFieldEditor.vue'
import { fieldSettings } from '../../components/fieldSettings'
import { useTaskPagePadding } from '../../components/useTaskPagePadding'
import { getConfig, saveConfig, deleteField, deleteSharedFields, deleteLocalFields } from '../../api'
import SharedFieldForm from './SharedFieldForm.vue'

const props = defineProps({ module: { type: String, required: true }, scope: { type: String, default: 'shared_sync' } })
const { t, te, locale } = useI18n()
const tr = (key: string, params = {}) => t(`${props.module}.workflow.${key}`, params)
const { pageRoot, pagePadding } = useTaskPagePadding()
const router = useRouter()
const scope = props.scope ?? 'shared_sync'
const isLocal = scope !== 'shared_sync'
const groupText = (key: string, params: Record<string,string | number> = {}) => tr(`${isLocal ? 'local' : 'shared'}.${key}`, params)
const settingsKind = isLocal ? props.module : 'shared'
const settings = fieldSettings[settingsKind]

const nameLocales: Record<string,string> = { labelZh: 'zh-CN', labelEn: 'en-US' }
const columnLabels = { name:'fieldName', labelZh:'labelZh', labelEn:'labelEn', slotNo:'slot', type:'type', unit:'unit',
  ...(settings.owners.length ? { performanceOwner:'owner' } : {}), enabled:'enabled' }
const selectionColumnWidth = 54
const columnDefinitions = { name:{width:190,minWidth:130}, labelZh:{width:146,minWidth:110,flexible:true}, labelEn:{width:174,minWidth:130,flexible:true}, slotNo:{width:80,minWidth:64},
  type:{width:100,minWidth:85}, unit:{width:90,minWidth:65}, performanceOwner:{width:130,minWidth:110}, enabled:{width:104,minWidth:84} }
const columns = useTableColumnWidths(isLocal ? `generic-task.local-fields.${settingsKind}` : 'generic-task.shared-fields', columnDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(() => {
  const visibleWidths = Object.fromEntries(Object.keys(columnLabels).map(key => [key, columns.widths[key]]))
  return { ...visibleWidths, selection: selectionColumnWidth }
}, () => actionWidth(1), ['labelZh', 'labelEn'])
const identity = (row: FieldKey) => `${row.scope}/${row.slotNo}/${row.name}`
const wireIdentity = ({ scope, slotNo, name }: FieldKey) => ({ scope, slotNo, name })
const describe = (row: FieldSummary) => tr('shared.identity', { ...wireIdentity(row), label: row.labels?.[locale.value] || row.name })
function cell(row: TaskField, key: string) {
  if (nameLocales[key]) return row.labels?.[nameLocales[key]] ?? '—'
  if (key === 'type') return tr('types.' + row.type)
  if (key === 'performanceOwner') return tr('owners.' + row.performanceOwner)
  return row[key] ?? '—'
}

const config = ref<TaskConfig | null>(null)
const fields = computed(() => (config.value?.fields ?? []).filter(row => row.scope === scope).sort((a, b) => a.slotNo - b.slotNo))
const loading = ref(false)
const loadError = ref(false)
const page = ref(1)
const pageSize = ref(20)
const emptyFilters = { keyword: '', enabled: '', owner: '' }
const filters = reactive({ ...emptyFilters })
const applied = ref(emptyFilters)
const filtered = computed(() => {
  const { keyword, enabled, owner } = applied.value
  return fields.value.filter(row => (!keyword || [row.name, ...Object.values(row.labels)].some(value => value.toLowerCase().includes(keyword)))
    && (!enabled || row.enabled === (enabled === 'enabled')) && (!owner || row.performanceOwner === owner))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
watch([() => filtered.value.length, pageSize], () => { page.value = Math.min(page.value, Math.max(1, Math.ceil(filtered.value.length / pageSize.value))) })
const selections = ref(new Set())
const selectionRowClass = (row: TaskField) => selections.value.has(identity(row)) ? 'is-batch-selected' : ''
const selectedRows = computed(() => fields.value.filter(row => selections.value.has(identity(row))))
const wholePage = computed(() => !!pageRows.value.length && pageRows.value.every(row => selections.value.has(identity(row))))
const someOnPage = computed(() => pageRows.value.some(row => selections.value.has(identity(row))))

function selectRow(row: TaskField, value: unknown) {
  if (value) selections.value.add(identity(row))
  else selections.value.delete(identity(row))
}
function selectPage(value: unknown) { for (const row of pageRows.value) selectRow(row, value) }
function search() {
  applied.value = { ...filters, keyword: filters.keyword.trim().toLowerCase() }
  page.value = 1
  selections.value.clear()
}
function resetFilters() { Object.assign(filters, emptyFilters); search() }
function adopt(result: TaskConfig, inform = false) {
  const previous = config.value?.configRevision
  config.value = result
  loadError.value = false
  if (previous && previous !== result.configRevision) {
    if (inform && selections.value.size) notify.info(tr('shared.selectionChanged'))
    selections.value.clear()
  } else selections.value = new Set(selectedRows.value.map(identity))
}
let loadSequence = 0
async function load() {
  if (busy.value) return
  const sequence = ++loadSequence
  loading.value = true
  try {
    const result = await getConfig(props.module)
    if (sequence === loadSequence) adopt(result, true)
  } catch {
    if (sequence === loadSequence) loadError.value = true
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

const editOpen = ref(false), deleteOpen = ref(false), busy = ref(false), blocked = ref(false)
const message = ref('')
const editAlert = ref<{ $el: HTMLElement } | null>(null), deleteAlert = ref<{ $el: HTMLElement } | null>(null)
const reconciliation = ref<FieldSummary[]>([])
const pendingReconciliation = ref<{rows: FieldSummary[]; isDelete: boolean; patches: FieldPatch[]} | null>(null)
const editMode = ref('')
const editTitle = computed(() => editMode.value === 'single' && isLocal
  ? 'local.editTitle' : ({ new:'addField', single:'shared.editTitle', batch:'shared.batchEdit' })[editMode.value] ?? '')
const draftRows = ref<TaskField[]>([])
const targets = ref<TaskField[]>([])
let original: TaskField[] = []
let revision: string
const deleteMode = ref('')
watch(message, value => {
  if (!value) return
  const alert = editOpen.value && editMode.value !== 'batch' ? editAlert.value
    : deleteOpen.value && deleteMode.value === 'single' ? deleteAlert.value : null
  alert?.$el.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })
const cloneRows = (rows: TaskField[]) => rows.map(row => ({ ...row, labels: { ...row.labels } }))
const changeKeys = ['name', 'type', 'unit', ...(settings.owners.length ? ['performanceOwner'] : []),
  ...settings.orders, ...settings.switches]

function beginOperation() {
  if (!config.value) return
  revision = config.value.configRevision
  blocked.value = false
  message.value = ''
  reconciliation.value = []
  pendingReconciliation.value = null
}
let focusAfterDialog: (() => void) | undefined
function restoreDialogFocus() {
  if (editOpen.value || deleteOpen.value) return
  focusAfterDialog?.()
  focusAfterDialog = undefined
}

function openEdit(mode: string, rows: TaskField[], event: MouseEvent) {
  focusAfterDialog = captureDialogFocus(event?.currentTarget instanceof Element ? event.currentTarget : null)
  beginOperation()
  editMode.value = mode
  original = mode === 'new' ? [] : rows
  draftRows.value = cloneRows(rows)
  editOpen.value = true
}
function addField(event: MouseEvent) {
  const used = new Set(fields.value.map(row => row.slotNo))
  const slotNo = Array.from({ length: 100 }, (_, index) => index + 1).find(slot => !used.has(slot))
  if (!slotNo) { notify.warning(tr('noSlots')); return }
  openEdit('new', [{ scope, slotNo, name:'', type:'string', unit:null, labels:{ 'zh-CN':'', 'en-US':'' },
    ...(settings.owners.length ? { performanceOwner:'manual' } : {}),
    ...Object.fromEntries(settings.switches.map(name => [name, false])),
    ...Object.fromEntries(settings.orders.map(name => [name, null])) }], event)
}
function openDelete(mode: string, rows: TaskField[], event: MouseEvent) {
  focusAfterDialog = captureDialogFocus(event?.currentTarget instanceof Element ? event.currentTarget : null)
  beginOperation()
  deleteMode.value = mode
  targets.value = rows
  deleteOpen.value = true
}
function changes() {
  return draftRows.value.map((row, index) => {
    const before = original[index]
    const patch: FieldPatch = { scope: row.scope, slotNo: row.slotNo }
    for (const key of changeKeys) {
      const nullable = ['unit', 'planOrder', 'performanceOrder'].includes(key)
      const value = nullable ? row[key] ?? null : row[key]
      const previous = nullable ? before?.[key] ?? null : before?.[key]
      if (!before || value !== previous) patch[key] = value
    }
    if (!before || ['zh-CN','en-US'].some(lang => row.labels[lang] !== before.labels[lang])) patch.labels = { ...row.labels }
    return patch
  }).filter(patch => Object.keys(patch).length > 2)
}
function validDraft() {
  return draftRows.value.every(row => /^[a-z][A-Za-z0-9_]{0,63}$/.test(row.name)
    && Number.isInteger(row.slotNo) && row.slotNo >= 1 && row.slotNo <= 100
    && ['zh-CN','en-US'].every(lang => row.labels[lang]?.trim() && row.labels[lang].length <= 128))
}
function submittedValuesMatch(current: TaskField, patch: FieldPatch) {
  return Object.entries(patch).every(([key, value]) => key === 'labels'
    ? Object.entries(value ?? {}).every(([lang, text]) => current.labels[lang] === text) : current[key] === value)
}
async function reconcile() {
  if (!pendingReconciliation.value) return
  const { rows, isDelete, patches } = pendingReconciliation.value
  message.value = tr('shared.unknown')
  try {
    adopt(await getConfig(props.module), true)
    const current = new Map(fields.value.map(row => [identity(row), row]))
    reconciliation.value = rows.map((row, index) => {
      const actual = current.get(identity(row))
      let status = actual ? 'shared.present' : 'shared.absent'
      if (actual && !isDelete) status = submittedValuesMatch(actual, patches[index]) ? 'shared.matches' : 'shared.differs'
      return { ...wireIdentity(row), labels: row.labels, status }
    })
  } catch { message.value = groupText('unknownRefreshFailed') }
}
async function retryReconciliation() {
  if (busy.value || !pendingReconciliation.value) return
  busy.value = true
  try { await reconcile() } finally { busy.value = false }
}
async function reportFailure(cause: unknown, rows: FieldSummary[], isDelete: boolean, patches: FieldPatch[] = []) {
  const error = apiFailure(cause)
  const body = error.response?.data
  const code = body?.errorCode?.replace('task.', '')
  if (!error.response || code === 'commit_unknown') {
    blocked.value = true
    pendingReconciliation.value = { rows, isDelete, patches }
    await reconcile()
    return
  }
  const path = body?.details?.field ?? ''
  const reason = body?.details?.reason
  const index = /^fields\.(\d+)\.(?:name|scope|slotNo)$/.exec(path)?.[1]
  const row = index !== undefined ? rows[Number(index)] : isDelete && deleteMode.value === 'single' && path === 'name' ? rows[0] : null
  const reasonKey = `shared.reasons.${reason}`
  const localSaveKey = `local.saveReasons.${reason}`
  const errorKey = `errors.${code}`
  const exists = (key: string) => te(`${props.module}.workflow.${key}`)
  const details = isLocal && !isDelete && code === 'invalid_request' && exists(localSaveKey) ? tr(localSaveKey)
    : exists(reasonKey) ? tr(reasonKey) : exists(errorKey) ? tr(errorKey) : tr('requestFailed')
  message.value = row ? `${describe(row)} · ${details}` : details
  blocked.value = isDelete || code === 'config_revision_conflict'
}
function cancelEdit() {
  if (!busy.value) editOpen.value = false
}
function cancelFromFieldHelp(event: KeyboardEvent) {
  // Visible child tooltips consume Escape in the feedback host before it reaches this form.
  // The existing help button stops bubbling even after its tooltip has closed.
  if (!busy.value && event.target instanceof Element && event.target.closest('.field-form-help-trigger')) cancelEdit()
}

async function save() {
  if (busy.value || blocked.value) return
  if (!validDraft()) { message.value = tr('shared.invalidDraft'); return }
  if (editMode.value === 'new' && fields.value.some(row => row.slotNo === draftRows.value[0].slotNo)) {
    message.value = groupText('slotOccupied', { slot: draftRows.value[0].slotNo })
    return
  }
  const patch = changes()
  if (!patch.length) { editOpen.value = false; return }
  const submitted = patch.map(change => {
    const row = draftRows.value.find(draft => draft.slotNo === change.slotNo)
    if (!row) throw new Error("Missing field draft")
    return { ...wireIdentity(row), labels: { ...row.labels } }
  })
  busy.value = true
  message.value = ''
  try {
    adopt(await saveConfig({ module: settingsKind, configRevision: revision, changes: patch }))
    editOpen.value = false
    notify.success(tr('saved'))
  } catch (error) { await reportFailure(error, submitted, false, patch) }
  finally { busy.value = false }
}
async function confirmDelete() {
  if (busy.value || blocked.value) return
  busy.value = true
  message.value = ''
  const rows = targets.value
  const requested = rows.map(wireIdentity)
  const batch = { fields: requested, configRevision: revision }
  try {
    const result = deleteMode.value === 'single' ? await deleteField({ ...requested[0], configRevision: revision })
      : isLocal ? await deleteLocalFields({ ...batch, module: settingsKind }) : await deleteSharedFields(batch)
    if (!config.value) return
    const removed = new Set(('deleted' in result ? result.deleted : [result]).map(identity))
    config.value = { ...config.value, configVersion: result.configVersion, configRevision: result.configRevision,
      fields: config.value.fields.filter(row => !removed.has(identity(row))) }
    for (const key of removed) selections.value.delete(key)
    deleteOpen.value = false
    notify.success(tr('deletedField'))
  } catch (error) { await reportFailure(error, rows, true) }
  finally { busy.value = false }
}
onMounted(load)
watch(() => props.module, () => {
  if (busy.value) return
  editOpen.value = false
  deleteOpen.value = false
  config.value = null
  loadError.value = false
  resetFilters()
  load()
})
const activeHelp = ref('')
</script>

<style scoped>
.shared-field-page { min-width: 0; container-type: inline-size; --shared-inset: 24px; }
.shared-field-page :deep(.base-card__body) { min-width: 0; padding: 0; }
.shared-field-page :deep(.base-card__header) { flex-wrap: wrap; padding-block: 12px; }
.shared-field-page :deep(.base-card__actions) { min-width: 0; max-width: 100%; flex: 0 1 auto; }
.card-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35; overflow-wrap: anywhere; }
.help-trigger { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--text-secondary); font-size: 16px; cursor: pointer; }
.help-trigger:hover { color: var(--primary); }
.help-trigger:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.help-content { max-width: min(340px, calc(100vw - 56px)); white-space: normal; overflow-wrap: anywhere; }
.shared-filters { display: grid; grid-template-columns: minmax(0, 2fr) repeat(var(--shared-filter-columns, 2), minmax(0, 1fr)) auto; gap: 12px; align-items: end; padding: 16px var(--shared-inset); border-bottom: 1px solid var(--border-secondary); }
.shared-filters--plan { --shared-filter-columns: 1; }
.shared-filters :deep(.ant-form-item) { min-width: 0; margin-bottom: 0; }
.shared-filters :deep(.ant-select) { width: 100%; min-width: 0; }
.shared-description { margin: 0 0 12px; }
.shared-table-note { min-width: 0; overflow-wrap: anywhere; }
.shared-targets, .shared-reconciliation ul { padding-inline-start: 20px; margin: 8px 0; overflow-wrap: anywhere; }
.shared-dialog :deep(.ant-alert) { margin-bottom: 10px; }
:global(.standard-form-dialog.shared-dialog.ant-modal) { max-height: calc(100dvh - 24px); }
:global(.standard-form-dialog.shared-dialog.single-field-dialog.ant-modal) {
  --field-dialog-inset: clamp(16px, 4vw, 32px);
  max-width: calc(100vw - 24px);
  padding: 0;
}
:global(.single-field-dialog .ant-modal-header) {
  flex: none;
  min-height: 0;
  padding: 16px var(--field-dialog-inset);
}
:global(.single-field-dialog .pw-dialog-heading) {
  min-width: 0;
  font-size: 16px;
  font-weight: 590;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
:global(.single-field-dialog .ant-modal-body) {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 18px var(--field-dialog-inset);
}
:global(.single-field-dialog .ant-modal-footer) {
  flex: none;
  padding: 14px var(--field-dialog-inset);
}
.single-field-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.single-field-actions :deep(.ant-btn + .ant-btn) { margin-left: 0; }
@container (max-width: 680px) {
  .shared-filters { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .shared-filters > :first-child { grid-column: 1 / -1; }
  .shared-filter-actions { grid-column: 1 / -1; justify-self: end; }
}
@container (max-width: 400px) {
  .shared-filters { grid-template-columns: minmax(0, 1fr); }
  .shared-field-page :deep(.base-card__header) { padding-inline: 12px; }
}
@media (max-width: 600px) {
  .shared-field-page { --shared-inset: 16px; }
}
</style>
