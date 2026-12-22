<!-- 文件路径: /frontend-typescript/src/app/acquisition-data/views/sources/index.vue
     功能描述: 管理员登记、接管或删除 PLC 来源。 -->
<template>
  <div ref="pageRoot" class="page-layout" :style="{ paddingTop: `${pagePadding}px` }">
    <BaseCard class="data-card" :title="t('acquisition-data.sourceConfig.title')">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="blocked" @click="openNew">{{ t('acquisition-data.sourceConfig.new') }}</ActionButton>
          <ActionButton variant="refresh" :loading="loading" @click="load">{{ t('acquisition-data.refresh') }}</ActionButton>
        </div>
      </template>
      <div v-if="loadError" class="message" role="alert">{{ t(loadError) }}</div>
      <div v-if="notice" class="message" role="status">{{ notice }}</div>
      <div v-if="!loading && !loadError" class="pw-list-panel" style="--pw-list-inset: var(--data-inset)">
        <div class="pw-list-toolbar">
          <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="t('acquisition-data.resetWidthsHint')">
            <ActionButton size="small" @click="columns.reset">{{ t('acquisition-data.resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-table ref="tableRef" :key="columns.version.value" class="vibe-table pw-table-striped pw-list-table" :data-source="rows" bordered :locale="{ emptyText: t('acquisition-data.sourceConfig.empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :width="columns.widths.plcId" :title="t('acquisition-data.sourceConfig.plcId')" data-index="plcId" :ellipsis="true" :min-width="130" :resizable="true" />
          <a-table-column :width="columns.widths.sourceType" :title="t('acquisition-data.sourceConfig.sourceType')" data-index="sourceType" :min-width="110" :resizable="true">
            <template #default="{ record: row }">{{ t(`acquisition-data.source.${row.sourceType}`) }}</template>
          </a-table-column>
          <a-table-column :min-width="columnsDefinitions.instanceId.minWidth" :title="t('acquisition-data.sourceConfig.instanceId')" data-index="instanceId" :ellipsis="true" :width="columnWidth('instanceId')" :resizable="true" />
          <a-table-column :width="columns.widths.sourceGeneration" :title="t('acquisition-data.sourceConfig.generation')" data-index="sourceGeneration" :ellipsis="true" :min-width="130" :resizable="true" />
          <a-table-column :min-width="columnsDefinitions.createdAt.minWidth" :title="t('acquisition-data.sourceConfig.createdAt')" data-index="createdAt" :width="columnWidth('createdAt')" :resizable="true">
            <template #default="{ record: row }">{{ formatShanghaiDateTime(row.createdAt) || '—' }}</template>
          </a-table-column>
          <a-table-column :title="t('acquisition-data.columns.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1, compactActions ? 108 : 0)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell" :inert="blocked || undefined">
              <a-dropdown v-if="compactActions" :trigger="['click']">
                <ActionButton variant="row" :loading="deleting === row.plcId" @click="rememberCompactTrigger">{{ t('acquisition-data.columns.actions') }}</ActionButton>
                <template #overlay>
                  <a-menu @click="({ key }) => handleSourceAction(key, row)">
                    <a-menu-item key="edit">{{ t('acquisition-data.sourceConfig.edit') }}</a-menu-item>
                    <a-menu-item key="parameters">{{ t('acquisition-data.sourceConfig.parameters') }}</a-menu-item>
                    <a-menu-item key="delete" :disabled="deleting === row.plcId">
                      {{ t('acquisition-data.sourceConfig.delete') }}
                    </a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
              <div v-else class="row-actions">
                <ActionButton variant="row" @click="openEdit(row, $event.currentTarget)">{{ t('acquisition-data.sourceConfig.edit') }}</ActionButton>
                <ActionButton variant="secondary" size="small" @click="showParameters(row, $event.currentTarget)">{{ t('acquisition-data.sourceConfig.parameters') }}</ActionButton>
                <ActionButton variant="danger" size="small" :loading="deleting === row.plcId" @click="removeSource(row)">{{ t('acquisition-data.sourceConfig.delete') }}</ActionButton>
              </div>
            </div></template>
          </a-table-column>
        </a-table>
        <PwPagination v-if="!loadError" :current-page="page" :page-size="pageSize" :total="total" :page-sizes="[20, 50, 100]" @current-change="changePage" @size-change="changeSize" :show-size-changer="true" :show-quick-jumper="false" />
      </div>
    </BaseCard>

    <a-modal :title="t(editing ? 'acquisition-data.sourceConfig.editTitle' : 'acquisition-data.sourceConfig.new')" class="standard-form-dialog compact-form-dialog" width="min(680px, calc(100vw - 24px))" :keyboard="!saving && !confirming" :open="visible" :mask-closable="!saving && !confirming" :closable="false" centered @cancel="!saving && !confirming && (visible = false)" :focus-trigger-after-close="false" :after-close="restoreEditorFocus">
      <a-form :disabled="!!pending || saving || confirming" @submit.prevent="save" layout="vertical">
        <div class="source-fields">
          <a-form-item :label="t('acquisition-data.sourceConfig.sourceType')">
            <a-select v-model:value="draft.sourceType">
              <a-select-option value="daa">{{ t('acquisition-data.source.daa') }}</a-select-option>
              <a-select-option value="external">{{ t('acquisition-data.source.external') }}</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item :label="t('acquisition-data.sourceConfig.plcId')">
            <a-input :disabled="!!editing" v-model:value="draft.plcId" />
            <small v-if="editing">{{ t('acquisition-data.sourceConfig.readonly') }}</small>
          </a-form-item>
          <a-form-item :label="t('acquisition-data.sourceConfig.instanceId')">
            <a-input ref="instanceInput" v-model:value="draft.instanceId" />
          </a-form-item>
          <a-form-item :label="t('acquisition-data.sourceConfig.generation')">
            <a-input ref="generationInput" v-model:value="draft.sourceGeneration" />
          </a-form-item>
        </div>
        <div v-if="loadError || formError" role="alert" class="source-error">{{ loadError ? t(loadError) : formError }}</div>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving || confirming" @click="visible = false">{{ t('acquisition-data.sourceConfig.cancel') }}</ActionButton>
          <ActionButton v-if="pending || loadError" :loading="loading" @click="load">{{ t('acquisition-data.checkRegistry') }}</ActionButton>
          <ActionButton variant="primary" :disabled="blocked || stale" :loading="saving" @click="save">{{ t('acquisition-data.sourceConfig.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
    <a-modal class="standard-form-dialog compact-form-dialog" width="min(680px, calc(100vw - 24px))" :open="parametersVisible" mask-closable :closable="false" centered @cancel="parametersVisible = false" :focus-trigger-after-close="false" :after-close="restoreParametersFocus">
      <template #title>
        <h2 class="pw-dialog-heading">{{ t('acquisition-data.sourceConfig.parameters') }}</h2>
      </template>
      <div class="pw-list-toolbar">
        <ActionButton size="small" @click="copyParameters">{{ t('acquisition-data.sourceConfig.copy') }}</ActionButton>
      </div>
      <a-textarea ref="parametersInput" :rows="8" readonly :value="parameters" />
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="parametersVisible = false">{{ t('acquisition-data.close') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/acquisition-data/types'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { captureDialogFocus, notify, confirmAction } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { requestStatus } from '../../composables/useAcquisitionScope'
import { createSource, getSources, updateSource } from '../../api/index'

const { t } = useI18n()
const pageRoot = ref<HTMLElement | null>(null)
const pagePadding = ref(0)
const compactActions = ref(false)
const rows = ref<D.Source[]>([])
const page = ref(1)
const pageSize = ref(50)
const total = ref(0)
const loading = ref(true)
const loadError = ref('')
const saving = ref(false)
const confirming = ref(false)
const deleting = ref('')
const visible = ref(false)
const editing = ref<D.Source | null>(null)
const formError = ref('')
const parametersVisible = ref(false)
const parameters = ref('')
const parametersInput = ref<{ resizableTextArea?: { textArea?: HTMLTextAreaElement } } | null>(null)
const instanceInput = ref<HTMLInputElement | null>(null)
const generationInput = ref<HTMLInputElement | null>(null)
const draft = reactive<D.Registration>({ sourceType: 'daa', plcId: '', instanceId: '', sourceGeneration: '' })
const columnsDefinitions = {
  plcId: { width: 180, minWidth: 130 }, sourceType: { width: 130, minWidth: 110 },
  instanceId: { width: 180, minWidth: 130, flexible: true }, sourceGeneration: { width: 180, minWidth: 130 },
  createdAt: { width: 190, minWidth: 170, flexible: true }
}
const columns = useTableColumnWidths('acquisition-data.sources', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1, compactActions.value ? 108 : 0), ['instanceId', 'createdAt']
)
// Match backend edge whitespace; /u rejects lone surrogates but accepts valid pairs.
const validId = (value: string) => {
  return typeof value === 'string' && !!value &&
    !/[\u0000-\u001f\u007f\uD800-\uDFFF]|^\p{White_Space}|\p{White_Space}$/u.test(value) &&
    new TextEncoder().encode(value).length <= 128
}
let requestSequence = 0
let observer: ResizeObserver | undefined

const pending = ref<D.Registration | null>(null)
const notice = ref('')
const stale = ref(false)
let pendingDelete = false
let pendingBefore: D.Source | null = null
const blocked = computed(() => loading.value || !!loadError.value || !!pending.value || saving.value || !!deleting.value || confirming.value)

function sameRegistration(row: D.Registration, input: D.Registration) {
  return row.plcId === input.plcId && row.sourceType === input.sourceType
    && row.instanceId === input.instanceId && row.sourceGeneration === input.sourceGeneration
}

// 共享层已核验回执结构。这里按本次提交快照核对业务身份、操作结果和登记版本。
function confirmsWrite(result: D.RegistrationResult, input: D.Registration, before: D.Source | null, remove = false) {
  if (!result?.source || !sameRegistration(result.source, input)) return false
  if (!before) return result.outcome === 'created' || result.outcome === 'unchanged'
  const sameVersion = result.source.registrationRevision === before.registrationRevision
  if (remove) return result.outcome === 'deleted' && sameVersion
  if (sameRegistration(before, input)) return result.outcome === 'unchanged' && sameVersion
  const takeover = before.instanceId !== input.instanceId || before.sourceGeneration !== input.sourceGeneration
  return result.outcome === (takeover ? 'replaced' : 'updated') && !sameVersion
}

function reconcile() {
  const expected = pending.value
  if (!expected) return
  const row = rows.value.find(item => item.plcId === expected.plcId)
  const matched = row && sameRegistration(row, expected) && (!pendingBefore
    || (row.registrationRevision === pendingBefore.registrationRevision) === sameRegistration(pendingBefore, expected))
  // 只有单次读取覆盖全部登记时，缺失才能说明当前已无该来源。
  if (pendingDelete ? row || page.value !== 1 || total.value !== rows.value.length : !matched) return
  notice.value = pendingDelete ? t('acquisition-data.absent')
    : t('acquisition-data.matched') + ' ' + row?.registrationRevision
  pending.value = null
  pendingBefore = null
  visible.value = false
}

function writeFailure(cause: unknown, input: D.Registration, before: D.Source | null, remove = false) {
  const error = apiFailure(cause)
  const code = error?.errorCode ?? error?.response?.data?.errorCode
  const status = (error.response?.status === 200 ? error.code : error.response?.status) ?? 0
  const rejected = code === 'acquisition_sources.not_ready' || (status >= 400 && status < 500 && status !== 408)
  if (!rejected || code === 'acquisition_sources.commit_outcome_unknown') {
    pending.value = { ...input }
    pendingDelete = remove
    pendingBefore = before
    notice.value = t('acquisition-data.unconfirmed')
    formError.value = notice.value
    return
  }
  if (status === 401 || status === 403) {
    rows.value = []
    total.value = 0
    visible.value = false
    loadError.value = requestStatus(error)
    return
  }
  const message = code === 'acquisition_sources.generation_reused' ? t('acquisition-data.sourceConfig.generationReused')
    : code === 'acquisition_sources.source_conflict' ? t('acquisition-data.sourceConfig.sourceConflict')
    : code === 'acquisition_sources.not_ready' ? t('acquisition-data.sourceConfig.notReady')
    : status === 409 ? t('acquisition-data.sourceConfig.conflict') : t(requestStatus(error))
  if (remove) notify.error(message)
  else formError.value = message
  if (status === 409 || status === 404) {
    stale.value = true
    void load()
  }
}

async function load() {
  const current = ++requestSequence
  loading.value = true
  loadError.value = ''
  rows.value = []
  total.value = 0
  parametersVisible.value = false
  try {
    const data = await getSources({ page: page.value, pageSize: pageSize.value })
    if (current !== requestSequence) return
    rows.value = data.items
    total.value = data.total
    reconcile()
  } catch (error) {
    if (current !== requestSequence) return
    loadError.value = requestStatus(error)
  } finally {
    if (current === requestSequence) loading.value = false
  }
}
function changePage(value: number) { page.value = value; load() }
function changeSize(value: number) { pageSize.value = value; page.value = 1; load() }
let compactTrigger: EventTarget | null | undefined
let focusAfterEditor: (() => void) | undefined
let focusAfterParameters: (() => void) | undefined

function rememberCompactTrigger(event: MouseEvent) { compactTrigger = event.currentTarget }
function restoreEditorFocus() {
  if (visible.value) return
  focusAfterEditor?.()
  focusAfterEditor = undefined
}
function restoreParametersFocus() {
  if (parametersVisible.value) return
  focusAfterParameters?.()
  focusAfterParameters = undefined
}

function handleSourceAction(command: string | number, row: D.Source) {
  const trigger = compactTrigger
  compactTrigger = undefined
  if (command === 'edit') return openEdit(row, trigger)
  if (command === 'parameters') return showParameters(row, trigger)
  if (command === 'delete') return removeSource(row)
}
function openNew(event: MouseEvent) {
  if (blocked.value) return
  stale.value = false
  notice.value = ''
  focusAfterEditor = captureDialogFocus(event?.currentTarget)
  editing.value = null
  Object.assign(draft, { sourceType: 'daa', plcId: '', instanceId: '', sourceGeneration: '' })
  formError.value = ''
  visible.value = true
}
function openEdit(row: D.Source, trigger?: EventTarget | null) {
  if (blocked.value) return
  stale.value = false
  notice.value = ''
  focusAfterEditor = captureDialogFocus(trigger)
  editing.value = row
  Object.assign(draft, { sourceType: row.sourceType, plcId: row.plcId, instanceId: row.instanceId,
    sourceGeneration: row.sourceGeneration })
  formError.value = ''
  visible.value = true
}
function showParameters(row: D.Source, trigger?: EventTarget | null) {
  if (blocked.value) return
  focusAfterParameters = captureDialogFocus(trigger)
  parameters.value = JSON.stringify({ instanceId: row.instanceId, plcId: row.plcId,
    sourceGeneration: row.sourceGeneration }, null, 2)
  parametersVisible.value = true
}
async function copyParameters() {
  if (blocked.value) return
  try {
    await navigator.clipboard.writeText(parameters.value)
    notify.success(t('acquisition-data.sourceConfig.copied'))
  } catch {
    parametersInput.value?.resizableTextArea?.textArea?.select()
    notify.warning(t('acquisition-data.sourceConfig.copyFailed'))
  }
}
async function removeSource(row: D.Source) {
  if (blocked.value) return
  stale.value = false
  notice.value = ''
  confirming.value = true
  try {
    await confirmAction(t('acquisition-data.sourceConfig.deleteNotice', { plcId: row.plcId }),
      t('acquisition-data.sourceConfig.deleteTitle'), {
        confirmButtonText: t('acquisition-data.sourceConfig.deleteConfirm'),
        cancelButtonText: t('acquisition-data.sourceConfig.cancel'), type: 'warning', confirmButtonType: 'danger', showClose: false
      })
  } catch { return }
  finally { confirming.value = false }
  if (blocked.value || !rows.value.includes(row)) return
  deleting.value = row.plcId
  try {
    const result = await updateSource({ action: 'delete', plcId: row.plcId,
      expected: { instanceId: row.instanceId, sourceGeneration: row.sourceGeneration,
        registrationRevision: row.registrationRevision }, confirmDelete: true })
    if (!confirmsWrite(result, row, row, true)) return writeFailure(null, row, row, true)
    notify.success(t('acquisition-data.sourceConfig.deleted'))
    if (rows.value.length === 1 && page.value > 1) page.value--
    await load()
  } catch (error) {
    writeFailure(error, row, row, true)
  } finally { deleting.value = '' }
}
async function save() {
  if (blocked.value || stale.value) return
  if (![draft.plcId, draft.instanceId, draft.sourceGeneration].every(validId)) {
    formError.value = t('acquisition-data.sourceConfig.invalid')
    return
  }
  const input = { sourceType: draft.sourceType, plcId: draft.plcId, instanceId: draft.instanceId,
    sourceGeneration: draft.sourceGeneration }
  const before = editing.value
  const takeover = before && (before.instanceId !== input.instanceId ||
    before.sourceGeneration !== input.sourceGeneration)
  if (takeover) {
    confirming.value = true
    const editedInput = before.instanceId !== input.instanceId ? instanceInput : generationInput
    try {
      await confirmAction(t('acquisition-data.sourceConfig.takeoverNotice', {
        plcId: before.plcId, oldType: t(`acquisition-data.source.${before.sourceType}`),
        oldInstance: before.instanceId, oldGeneration: before.sourceGeneration,
        newType: t(`acquisition-data.source.${input.sourceType}`),
        newInstance: input.instanceId, newGeneration: input.sourceGeneration
      }), t('acquisition-data.sourceConfig.takeoverTitle'), {
        confirmButtonText: t('acquisition-data.sourceConfig.confirm'), cancelButtonText: t('acquisition-data.sourceConfig.cancel'),
        type: 'warning', confirmButtonType: 'danger', showClose: false, nested: true,
        returnFocus: () => { if (visible.value) editedInput.value?.focus({ preventScroll: true }) }
      })
    } catch { return }
    finally { confirming.value = false }
  }
  const body: D.SourceChange | D.Registration = before ? {
    action: takeover ? 'takeover' : 'edit', plcId: before.plcId,
    expected: { instanceId: before.instanceId, sourceGeneration: before.sourceGeneration, registrationRevision: before.registrationRevision },
    ...(takeover ? { replacement: { sourceType: input.sourceType, instanceId: input.instanceId,
      sourceGeneration: input.sourceGeneration }, confirmTakeover: true } : { sourceType: input.sourceType })
  } : input
  if (blocked.value || stale.value) return
  saving.value = true
  formError.value = ''
  try {
    const result = await ('action' in body ? updateSource(body) : createSource(body))
    if (!confirmsWrite(result, input, before)) return writeFailure(null, input, before)
    notify.success(t('acquisition-data.sourceConfig.saved'))
    await load()
    visible.value = false
  } catch (error) {
    writeFailure(error, input, before)
  } finally { saving.value = false }
}
onMounted(() => {
  const root = pageRoot.value
  const main = root?.closest('main')
  const header = main?.parentElement?.querySelector('header.header')
  if (root) {
    const update = () => {
      const bounds = root.getBoundingClientRect()
      compactActions.value = bounds.width <= 420
      if (main && header) pagePadding.value = Math.max(0, Math.ceil(header.getBoundingClientRect().bottom - bounds.top - main.scrollTop + 8))
    }
    observer = new ResizeObserver(update)
    observer.observe(root)
    if (main && header) { observer.observe(main); observer.observe(header) }
    update()
  }
  load()
})
onBeforeUnmount(() => { requestSequence++; observer?.disconnect() })
</script>

<style scoped>
.source-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 16px; }
.source-fields small { display: block; width: 100%; color: var(--pw-text-color-secondary); }
.source-error { color: var(--pw-color-danger); margin-bottom: 12px; }
.page-layout { container-type: inline-size; }
.data-card { --data-inset: 24px; }
.data-card :deep(.base-card__body) { padding: 0; }
.data-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 12px; }
.data-card :deep(.base-card__actions) { min-width: 0; max-width: 100%; flex: 0 1 auto; }
.message { padding: 20px var(--data-inset); color: var(--text-secondary); }
@container (max-width: 640px) {
  .data-card { --data-inset: 16px; }
  .data-card :deep(.base-card__header) { padding-inline: var(--data-inset); }
}
@container (max-width: 320px) {
  .data-card { --data-inset: 8px; }
  .data-card :deep(.base-card__actions) { width: 100%; }
}
@media (max-width: 620px) { .source-fields { grid-template-columns: minmax(0, 1fr); } }
</style>
