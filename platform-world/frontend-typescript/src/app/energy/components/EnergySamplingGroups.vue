<!-- 能耗配置管理的采样组目录、关键词筛选和双语维护。 -->
<template>
  <BaseCard :title="tr('title')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor(undefined, $event)">{{ obs('add') }}</ActionButton>
      </div>
    </template>
    <a-form class="sampling-group-toolbar pw-card-tools" @submit.prevent="keyword = draft.trim().toLowerCase()" layout="vertical">
      <a-form-item class="sampling-group-toolbar__keyword" :label="obs('configKeyword')">
        <a-input v-model:value="draft" allow-clear />
      </a-form-item>
      <a-form-item class="sampling-group-toolbar__actions">
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit">{{ obs('search') }}</ActionButton>
          <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
        </div>
      </a-form-item>
    </a-form>
    <div class="pw-list-toolbar">
      <a-tooltip placement="top" :title="obs('resetWidths')">
        <ActionButton size="small" @click="columns.reset()">{{ obs('resetWidthsButton') }}</ActionButton>
      </a-tooltip>
    </div>
    <a-alert v-if="failed" type="error" :closable="false" show-icon :message="tr('loadFailed')">
      <template #action>
        <ActionButton size="small" @click="load">{{ obs('retry') }}</ActionButton>
      </template>
    </a-alert>
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="keyword" v-slot="{ pageRows }">
      <a-table ref="tableRef" :key="columns.version.value" row-key="groupKey" :data-source="pageRows" bordered :locale="{ emptyText: loading ? t('common.loading') : tr(rows.length ? 'noMatching' : 'empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :min-width="columnsDefinitions.groupKey.minWidth" :title="tr('key')" data-index="groupKey" :width="columns.widths.groupKey" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameZh.minWidth" :title="obs('nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameEn.minWidth" :title="obs('nameEn')" data-index="nameEn" :width="columnWidth('nameEn')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.sortOrder.minWidth" :title="t('energy.curves.sortOrder')" data-index="sortOrder" :width="columns.widths.sortOrder" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.enabled.minWidth" :title="t('energy.curves.status')" data-index="enabled" :width="columns.widths.enabled" :resizable="true">
          <template #default="{ record: row }">{{ t(row.enabled ? 'energy.curves.active' : 'energy.curves.inactive') }}</template>
        </a-table-column>
        <a-table-column :title="obs('actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions">
              <ActionButton variant="row" size="small" :disabled="loading || saving" @click="openEditor(row, $event)">{{ obs('edit') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
    </ClientPaginatedTable>
    <a-modal :title="tr(editing ? 'editTitle' : 'addTitle')" class="standard-form-dialog compact-form-dialog" width="min(560px, calc(100vw - 32px))" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form ref="errorRoot" :disabled="saving" @submit.prevent="save" layout="vertical">
        <section class="dialog-section">
          <div class="dialog-form-grid">
            <a-form-item :label="tr('key')" v-bind="errorField('groupKey')">
              <template #tooltip><EnergyFieldHelp :label="tr('key')" help-key="sampling.key" /></template>
              <a-input :disabled="!!editing" v-model:value="form.groupKey" v-bind="control('groupKey')" />
            </a-form-item>
            <a-form-item :label="obs('nameZh')" v-bind="errorField('nameZh')">
              <template #tooltip><EnergyFieldHelp :label="obs('nameZh')" help-key="sampling.nameZh" /></template>
              <a-input v-model:value="form.nameZh" v-bind="control('nameZh')" />
            </a-form-item>
            <a-form-item :label="obs('nameEn')" v-bind="errorField('nameEn')">
              <template #tooltip><EnergyFieldHelp :label="obs('nameEn')" help-key="sampling.nameEn" /></template>
              <a-input v-model:value="form.nameEn" v-bind="control('nameEn')" />
            </a-form-item>
            <a-form-item :label="t('energy.curves.sortOrder')" v-bind="errorField('sortOrder')">
              <template #tooltip><EnergyFieldHelp :label="t('energy.curves.sortOrder')" help-key="sampling.sortOrder" /></template>
              <a-input-number :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" :precision="0" v-model:value="form.sortOrder" v-bind="control('sortOrder')" />
            </a-form-item>
            <a-form-item :label="obs('enabled')">
              <template #tooltip><EnergyFieldHelp :label="obs('enabled')" help-key="sampling.enabled" /></template>
              <a-switch :aria-label="obs('enabled')" v-model:checked="form.enabled" />
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <PwFormErrorSummary :issues="issues" :message="issue ? tr(issue) : ''" @locate="locate" />
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ obs('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="!valid" @click="save">{{ obs('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </BaseCard>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/energy/types'
import EnergyFieldHelp from './EnergyFieldHelp.vue'
import { useDialogReturnFocus } from '@/components/common/pwFeedback'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus } from '@/components/common/usePwFormErrorFocus'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { createEnergySamplingGroup, energySamplingGroups, updateEnergySamplingGroup } from '../api/observations'

const { t } = useI18n()
const tr = (key: string) => t(`energy.samplingGroups.${key}`)
const obs = (key: string) => t(`energy.observation.${key}`)
const columnsDefinitions = {
  groupKey: { width: 150, minWidth: 120 }, nameZh: { width: 140, minWidth: 110 },
  nameEn: { width: 140, minWidth: 110 }, sortOrder: { width: 96, minWidth: 80 },
  enabled: { width: 106, minWidth: 96 }
}
const columns = useTableColumnWidths('energy.sampling-groups', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['nameZh', 'nameEn']
)
const rows = ref<D.Group[]>([]), draft = ref(''), keyword = ref('')
const loading = ref(false), saving = ref(false), failed = ref(false), issue = ref('')
const dialog = ref(false), editing = ref<D.Group | null>(null)
const focus = useDialogReturnFocus(() => dialog.value)
const blank = () => ({ groupKey: '', nameZh: '', nameEn: '', sortOrder: 0, enabled: true })
const form = reactive(blank())
// 保留键及输入文本，按后端字符串规范化后的码点计数。
const stripName = (value: string) => value.replace(/^\p{White_Space}+|\p{White_Space}+$/gu, '')
const names = computed(() => ({ nameZh: stripName(form.nameZh), nameEn: stripName(form.nameEn) }))
const issues = computed(() => {
  const result: { key: string; label: string; message: string }[] = []
  const fail = (key: string, label: string, reason: string) => result.push({ key, label, message: tr(reason) })
  if (!form.groupKey || form.groupKey !== form.groupKey.trim()) fail('groupKey', tr('key'), 'keyRequired')
  else if ([...form.groupKey].length > 64) fail('groupKey', tr('key'), 'keyTooLong')
  for (const key of ['nameZh', 'nameEn'] as const) {
    if (!names.value[key]) fail(key, obs(key), 'nameRequired')
    else if ([...names.value[key]].length > 128) fail(key, obs(key), 'nameTooLong')
  }
  if (!Number.isSafeInteger(form.sortOrder)) fail('sortOrder', t('energy.curves.sortOrder'), 'orderRequired')
  return result
})
const valid = computed(() => !issues.value.length)
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)
const visibleRows = computed(() => rows.value.filter(row =>
  [row.groupKey, row.nameZh, row.nameEn].some(value => value.toLowerCase().includes(keyword.value))
))

function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
function resetFilters() {
  draft.value = ''
  keyword.value = ''
}
function openEditor(row: D.Group | undefined, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  editing.value = row || null
  issue.value = ''
  Object.assign(form, row || blank())
  dialog.value = true
}
function beforeClose(done: () => void) {
  if (!saving.value) done()
}
async function load() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  try {
    rows.value = await energySamplingGroups()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
async function save() {
  if (!dialog.value || saving.value || !valid.value) return
  const { groupKey, sortOrder, enabled } = form
  const fields = { ...names.value, sortOrder, enabled }
  issue.value = ''
  saving.value = true
  try {
    if (editing.value) {
      const changes = Object.fromEntries(Object.entries(fields).filter(([key, value]) => Reflect.get(editing.value ?? {}, key) !== value))
      if (Object.keys(changes).length) await updateEnergySamplingGroup(groupKey, changes)
    } else {
      await createEnergySamplingGroup({ groupKey, ...fields })
    }
    await load()
    dialog.value = false
  } catch (error) {
    issue.value = apiFailure(error).response?.data?.errorCode === 'equipment_observation.configuration_conflict'
      ? 'conflict' : 'saveFailed'
  } finally {
    saving.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.sampling-group-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--space-lg)) var(--space-md);
  padding: 0 var(--space-lg) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.sampling-group-toolbar__keyword { flex: 1 1 180px; min-width: 0; }
.sampling-group-toolbar__actions { margin-inline-start: auto; max-width: 100%; }
</style>
