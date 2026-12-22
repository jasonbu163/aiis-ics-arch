<!-- 能耗写入来源的独立登记、查询、启停和逻辑删除。 -->
<template>
  <BaseCard :title="source('title')" class="energy-write-sources">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor(undefined, $event)">{{ tr('add') }}</ActionButton>
      </div>
    </template>
    <a-form class="source-toolbar pw-card-tools" @submit.prevent="keyword = draft.trim().toLowerCase()" layout="vertical">
      <a-form-item class="source-toolbar__keyword" :label="tr('configKeyword')">
        <a-input v-model:value="draft" allow-clear />
      </a-form-item>
      <a-form-item class="source-toolbar__actions">
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ tr('search') }}</ActionButton>
          <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
        </div>
      </a-form-item>
    </a-form>
    <div class="pw-list-toolbar">
      <a-tooltip placement="top" :title="tr('resetWidths')">
        <ActionButton size="small" @click="columns.reset()">{{ tr('resetWidthsButton') }}</ActionButton>
      </a-tooltip>
    </div>
    <a-alert v-if="failed" type="error" show-icon :closable="false" :message="tr('loadFailed')">
      <template #action>
        <ActionButton size="small" @click="load">{{ tr('retry') }}</ActionButton>
      </template>
    </a-alert>
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="keyword" v-slot="{ pageRows }">
      <a-table ref="tableRef" :key="columns.version.value" row-key="sourceKey" :data-source="pageRows" bordered :locale="{ emptyText: source(rows.length ? 'noMatching' : 'empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :min-width="columnsDefinitions.sourceKey.minWidth" :title="source('key')" data-index="sourceKey" :width="columnWidth('sourceKey')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.name.minWidth" :title="source('name')" data-index="name" :width="columnWidth('name')" :resizable="true">
          <template #default="{ record: row }">{{ row.name || '—' }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.enabled.minWidth" :title="source('status')" data-index="enabled" :width="columns.widths.enabled" :resizable="true">
          <template #default="{ record: row }">
            <a-tag :color="row.enabled ? 'success' : 'default'">{{ source(row.enabled ? 'enabled' : 'disabled') }}</a-tag>
          </template>
        </a-table-column>
        <a-table-column :title="tr('actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions">
              <ActionButton variant="row" :disabled="saving || loading" @click="openEditor(row, $event)">{{ tr('edit') }}</ActionButton>
              <ActionButton size="small" :disabled="saving || loading" @click="changeSource(row, false, $event)">
                {{ source(row.enabled ? 'disable' : 'enable') }}
              </ActionButton>
              <ActionButton variant="danger" size="small" :disabled="saving || loading" @click="changeSource(row, true, $event)">
                {{ source('remove') }}
              </ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
    </ClientPaginatedTable>

    <a-modal :title="source(editing ? 'editTitle' : 'addTitle')" class="standard-form-dialog compact-form-dialog" width="min(540px, calc(100vw - 32px))" :keyboard="!saving" :open="dialog" :mask-closable="!saving" :closable="false" centered @cancel="!saving && (dialog = false)" :focus-trigger-after-close="false" :after-close="restoreSourceFocus">
      <a-form @submit.prevent="save" layout="vertical">
        <a-form-item :label="source('key')">
          <template #tooltip><EnergyFieldHelp :label="source('key')" help-key="source.key" /></template>
          <a-input :disabled="!!editing || saving" :maxlength="64" v-model:value="form.sourceKey" />
          <small v-if="!editing">{{ source('keyHint') }}</small>
        </a-form-item>
        <a-form-item :label="source('name')">
          <template #tooltip><EnergyFieldHelp :label="source('name')" help-key="source.name" /></template>
          <a-input :disabled="saving" :maxlength="128" v-model:value="form.name" />
        </a-form-item>
        <a-form-item :label="source('status')">
          <template #tooltip><EnergyFieldHelp :label="source('status')" help-key="source.status" /></template>
          <a-switch :aria-label="source('status')" :disabled="saving" v-model:checked="form.enabled" />
        </a-form-item>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ tr('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="!sourceKeyPattern.test(form.sourceKey)"
            @click="save">{{ tr('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>

    <a-modal :title="source(deleting ? 'removeTitle' : 'disableTitle')" class="standard-form-dialog compact-form-dialog pw-compact-confirm" width="min(540px, calc(100vw - 32px))" :keyboard="!saving" :open="confirmationOpen" :mask-closable="!saving" :closable="false" centered @cancel="!saving && (confirmationOpen = false)" :focus-trigger-after-close="false" :after-close="restoreSourceFocus">
      <p>{{ t(`energy.writeSources.${deleting ? 'removeHint' : 'disableHint'}`, { key: pendingSource?.sourceKey }) }}</p>
      <template #footer>
        <div class="core-dialog-footer" v-focus-confirm-cancel="confirmationOpen">
          <ActionButton :disabled="saving" @click="confirmationOpen = false">{{ tr('cancel') }}</ActionButton>
          <ActionButton variant="danger" :loading="saving" @click="confirmChange">
            {{ source(deleting ? 'remove' : 'disable') }}
          </ActionButton>
        </div>
      </template>
    </a-modal>
  </BaseCard>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/energy/types'
import EnergyFieldHelp from './EnergyFieldHelp.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { captureDialogFocus, notify, vFocusConfirmCancel } from '@/components/common/pwFeedback'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { createEnergyWriteSource, deleteEnergyWriteSource, energyWriteSources, updateEnergyWriteSource } from '../api/observations'

const { t } = useI18n()
const tr = (key: string) => t(`energy.observation.${key}`)
const source = (key: string) => t(`energy.writeSources.${key}`)
const columnsDefinitions = {
  sourceKey: { width: 185, minWidth: 140 }, name: { width: 150, minWidth: 125 }, enabled: { width: 105, minWidth: 90 }
}
const columns = useTableColumnWidths('energy.writeSources', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['sourceKey', 'name']
)
const sourceKeyPattern = /^[A-Za-z0-9_.-]{1,64}$/
const rows = ref<D.Source[]>([])
const draft = ref('')
const keyword = ref('')
const loading = ref(false)
const saving = ref(false)
const failed = ref(false)
const dialog = ref(false)
const confirmationOpen = ref(false)
const pendingSource = ref<D.Source | null>(null)
const deleting = ref(false)
const editing = ref(false)
const form = reactive({ sourceKey: '', name: '', enabled: true })
const visibleRows = computed(() => rows.value.filter(row =>
  [row.sourceKey, row.name].some(value => value?.toLowerCase().includes(keyword.value))
))

async function load() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  try {
    rows.value = await energyWriteSources()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  // 保存拖动偏移，表格继续按可用宽度分配剩余空间。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}

function resetFilters() {
  draft.value = ''
  keyword.value = ''
}

let focusAfterSource: (() => void) | undefined
function restoreSourceFocus() {
  if (dialog.value || confirmationOpen.value) return
  focusAfterSource?.()
  focusAfterSource = undefined
}

function openEditor(row: D.Source | undefined, event: MouseEvent | undefined) {
  focusAfterSource = captureDialogFocus(event?.currentTarget)
  editing.value = !!row
  Object.assign(form, { sourceKey: row?.sourceKey ?? '', name: row?.name ?? '', enabled: row?.enabled ?? true })
  dialog.value = true
}

async function mutate(action: () => Promise<unknown>) {
  if (saving.value) return
  saving.value = true
  try {
    await action()
    await load()
    dialog.value = false
    confirmationOpen.value = false
  } catch (error) {
    notify.error(source(apiFailure(error).response?.status === 409 ? 'conflict' : 'saveFailed'))
  } finally {
    saving.value = false
  }
}

function save() {
  if (!dialog.value || !sourceKeyPattern.test(form.sourceKey)) return
  const { sourceKey, name, enabled } = form
  const data = { name: name || null, enabled }
  return mutate(() => editing.value ? updateEnergyWriteSource(sourceKey, data) : createEnergyWriteSource({ sourceKey, ...data }))
}

function changeSource(row: D.Source, remove: boolean, event: MouseEvent | undefined) {
  if (!remove && !row.enabled) return mutate(() => updateEnergyWriteSource(row.sourceKey, { enabled: true }))
  focusAfterSource = captureDialogFocus(event?.currentTarget)
  pendingSource.value = row
  deleting.value = remove
  confirmationOpen.value = true
}

function confirmChange() {
  if (!confirmationOpen.value || !pendingSource.value) return
  const key = pendingSource.value.sourceKey
  return mutate(() => deleting.value ? deleteEnergyWriteSource(key) : updateEnergyWriteSource(key, { enabled: false }))
}

onMounted(load)
</script>

<style scoped>
.energy-write-sources { container: energy-write-sources / inline-size; }
.source-toolbar {
  --source-card-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--source-card-inset)) 16px;
  padding: 0 var(--source-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.source-toolbar .source-toolbar__keyword { flex: 1 1 180px; min-width: 0; }
.source-toolbar .source-toolbar__actions { margin-inline-start: auto; }
@container energy-write-sources (max-width: 1020px) {
  .source-toolbar { --source-card-inset: 18px; }
}
@container energy-write-sources (max-width: 560px) {
  .source-toolbar { --source-card-inset: 8px; }
}
</style>
