<!-- 从表计管理工作区维护表计定义与登录角色可读范围。 -->
<template>
  <BaseCard :title="meter('title')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || saving || failed" @click="openEditor(undefined, $event)">{{ tr('add') }}</ActionButton>
      </div>
    </template>
    <a-form class="meter-toolbar pw-card-tools" @submit.prevent="keyword = draft.trim().toLowerCase()" layout="vertical">
      <a-form-item class="meter-toolbar__keyword" :label="tr('configKeyword')">
        <a-input v-model:value="draft" allow-clear />
      </a-form-item>
      <a-form-item class="meter-toolbar__actions">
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
      <a-table ref="tableRef" :key="columns.version.value" row-key="meterId" :data-source="pageRows" bordered :locale="{ emptyText: meter(rows.length ? 'noMatching' : 'empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :min-width="columnsDefinitions.meterId.minWidth" :title="meter('key')" data-index="meterId" :width="columns.widths.meterId" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameZh.minWidth" :title="meter('nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.nameEn.minWidth" :title="meter('nameEn')" data-index="nameEn" :width="columnWidth('nameEn')" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.readRoles.minWidth" :title="meter('roles')" data-index="readRoles" :width="columns.widths.readRoles" :resizable="true">
          <template #default="{ record: row }">{{ row.readRoles.map(roleLabel).join(' / ') || '—' }}</template>
        </a-table-column>
        <a-table-column :title="tr('actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions">
              <ActionButton size="small" variant="row" :disabled="saving || loading" @click="openEditor(row, $event)">{{ tr('edit') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
    </ClientPaginatedTable>

    <a-modal :title="meter(editing ? 'editTitle' : 'addTitle')" class="standard-form-dialog compact-form-dialog" width="min(560px, calc(100vw - 32px))" :keyboard="!saving" :open="dialog" :mask-closable="!saving" :closable="false" centered @cancel="!saving && (dialog = false)" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form @submit.prevent="save" layout="vertical">
        <fieldset class="meter-section">
          <legend>{{ meter('basic') }}</legend>
          <a-form-item :label="meter('key')">
            <template #tooltip><EnergyFieldHelp :label="meter('key')" help-key="meter.key" /></template>
            <a-input :disabled="!!editing || saving" :maxlength="64" v-model:value="form.meterId" />
          </a-form-item>
          <a-form-item :label="meter('nameZh')">
            <template #tooltip><EnergyFieldHelp :label="meter('nameZh')" help-key="meter.nameZh" /></template>
            <a-input :disabled="saving" :maxlength="128" v-model:value="form.nameZh" />
          </a-form-item>
          <a-form-item :label="meter('nameEn')">
            <template #tooltip><EnergyFieldHelp :label="meter('nameEn')" help-key="meter.nameEn" /></template>
            <a-input :disabled="saving" :maxlength="128" v-model:value="form.nameEn" />
          </a-form-item>
        </fieldset>
        <fieldset class="meter-section">
          <legend>
            {{ meter('roles') }}
            <EnergyFieldHelp :label="meter('roles')" help-key="meter.roles" />
          </legend>
          <a-checkbox-group :disabled="saving" :aria-label="meter('roles')" v-model:value="form.readRoles">
            <a-checkbox v-for="role in roleOptions" :key="role" :value="role">{{ roleLabel(role) }}</a-checkbox>
          </a-checkbox-group>
        </fieldset>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ tr('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="!valid" @click="save">{{ tr('save') }}</ActionButton>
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
import { useDialogReturnFocus, notify } from '@/components/common/pwFeedback'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { createEnergyMeter, energyMeters, updateEnergyMeter } from '../api/observations'

const { t, te } = useI18n()
const tr = (key: string) => t(`energy.observation.${key}`)
const meter = (key: string) => t(`energy.meters.${key}`)
const roleLabel = (role: string) => te(`system.roles.${role}`) ? t(`system.roles.${role}`) : role
const columnsDefinitions = {
  meterId: { width: 155, minWidth: 140 }, nameZh: { width: 135, minWidth: 125 },
  nameEn: { width: 135, minWidth: 125 }, readRoles: { width: 160, minWidth: 140 }
}
const columns = useTableColumnWidths('energy.meters', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['nameZh', 'nameEn']
)
const rows = ref<D.Meter[]>([])
const draft = ref('')
const keyword = ref('')
const loading = ref(false)
const saving = ref(false)
const failed = ref(false)
const dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const editing = ref<D.Meter | null>(null)
const form = reactive({ meterId: '', nameZh: '', nameEn: '', readRoles: [] as string[] })
const valid = computed(() => form.meterId.length > 0 && form.meterId === form.meterId.trim()
  && form.nameZh.trim() && form.nameEn.trim())
const roleOptions = computed(() => [...new Set(['admin', 'supervisor', 'operator',
  ...rows.value.flatMap(row => row.readRoles), ...form.readRoles])])
const visibleRows = computed(() => rows.value.filter(row =>
  [row.meterId, row.nameZh, row.nameEn, ...row.readRoles].some(value => value.toLowerCase().includes(keyword.value))
))

function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  // 保存拖动偏移，表格继续按可用宽度分配各列的剩余空间。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}

function resetFilters() {
  draft.value = ''
  keyword.value = ''
}

function openEditor(row: D.Meter | undefined, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  editing.value = row || null
  Object.assign(form, row
    ? { ...row, readRoles: [...row.readRoles] }
    : { meterId: '', nameZh: '', nameEn: '', readRoles: ['admin'] })
  dialog.value = true
}

async function load() {
  if (loading.value) return
  loading.value = true
  failed.value = false
  try {
    rows.value = await energyMeters()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function save() {
  if (!dialog.value || !valid.value || saving.value) return
  const { meterId, nameZh, nameEn, readRoles } = form
  const current = editing.value
  const data = current ? { meterId } : { meterId, nameZh, nameEn, readRoles }
  if (current) {
    if (nameZh !== current.nameZh) data.nameZh = nameZh
    if (nameEn !== current.nameEn) data.nameEn = nameEn
    if (readRoles.length !== current.readRoles.length || readRoles.some(role => !current.readRoles.includes(role))) {
      data.readRoles = readRoles
    }
    if (Object.keys(data).length === 1) {
      dialog.value = false
      return
    }
  }
  saving.value = true
  try {
    await (current ? updateEnergyMeter(data) : createEnergyMeter({ meterId, nameZh, nameEn, readRoles }))
    await load()
    dialog.value = false
  } catch (error) {
    notify.error(meter(apiFailure(error).response?.status === 409 ? 'conflict' : 'saveFailed'))
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.meter-toolbar {
  --meter-card-inset: 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--meter-card-inset)) var(--space-md);
  padding: 0 var(--meter-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.meter-toolbar__keyword { flex: 1 1 180px; min-width: 0; }
.meter-toolbar__actions { margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .meter-toolbar { --meter-card-inset: 18px; }
}
.meter-section { border: 0; margin: 0; padding: 0; min-inline-size: 0; }
.meter-section legend { font-weight: 600; margin-block-end: var(--space-sm); }
.meter-section + .meter-section { border-block-start: 1px solid var(--border-secondary); padding-block-start: var(--space-sm); }
</style>
