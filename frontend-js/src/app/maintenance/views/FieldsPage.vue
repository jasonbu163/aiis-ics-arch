<!-- 管理员独立维护停机、故障与保养的自定义字段。 -->
<template>
  <div class="page-layout field-page">
    <BaseCard class="field-switch-card">
      <template #title>
        <el-radio-group v-model="kind" class="card-action-segmented card-action-segmented--independent"
          :aria-label="label('fields')">
          <el-radio-button v-for="(config, value) in recordKinds" :key="value" :value="value">
            <ActionButton tag="span" :variant="value === kind ? 'primary' : 'secondary'">
              {{ t('maintenance.' + (config.title === 'log' ? 'log.title' : config.title)) }}
            </ActionButton>
          </el-radio-button>
        </el-radio-group>
      </template>
    </BaseCard>
    <BaseCard :title="sectionTitle">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="!loaded || loading" @click="open()">{{ label('addField') }}</ActionButton>
          <el-tooltip :content="label('resetWidthsHint')" placement="top" :trigger="['hover', 'focus']">
            <ActionButton @click="columns.reset">{{ label('resetWidths') }}</ActionButton>
          </el-tooltip>
          <ActionButton :loading="loading" @click="load">{{ label('refresh') }}</ActionButton>
        </div>
      </template>
      <el-alert v-if="loadError" type="error" role="alert" :title="loadError" :closable="false" />
      <ClientPaginatedTable v-else :rows="fields" :reset-key="kind" v-slot="{ pageRows }">
        <el-table :key="kind + columns.version.value" v-loading="loading" :data="pageRows" border stripe
          class="vibe-table" row-key="fieldKey" :empty-text="label('empty')" @header-dragend="columns.onHeaderDragEnd">
          <el-table-column v-for="key in fieldColumns" :key="key" :prop="key" :label="label(key)"
            :width="flexibleColumns.has(key) ? undefined : columns.widths[key]"
            :min-width="flexibleColumns.has(key) ? columns.widths[key] : 100" show-overflow-tooltip>
            <template #default="{ row }">
              {{ key === 'valueType' ? label(row[key]) : typeof row[key] === 'boolean' ? label(row[key] ? 'yes' : 'no') : row[key] }}
            </template>
          </el-table-column>
          <TableActionColumn :label="label('actions')">
            <template #default="{ row }"><div class="row-actions">
              <ActionButton variant="row" @click="open(row)">{{ label('edit') }}</ActionButton>
            </div></template>
          </TableActionColumn>
        </el-table>
      </ClientPaginatedTable>
    </BaseCard>

    <el-dialog v-model="dialog" :title="label(editing ? 'editField' : 'addField')" :show-close="false" align-center
      width="min(700px, calc(100vw - 24px))" destroy-on-close class="standard-form-dialog compact-form-dialog"
      :close-on-click-modal="true" @closed="clearDialog">
      <el-alert v-if="error" role="alert" type="error" :title="error" :closable="false" />
      <el-form label-position="top" @submit.prevent="submit">
        <section class="dialog-section">
          <div class="dialog-form-grid">
            <el-form-item :label="label('fieldKey')" required><el-input v-model="draft.fieldKey" :disabled="editing" maxlength="64" /></el-form-item>
            <el-form-item :label="label('valueType')" required>
              <el-select v-model="draft.valueType" :disabled="editing">
                <el-option v-for="type in fieldTypes" :key="type" :value="type" :label="label(type)" />
              </el-select>
            </el-form-item>
            <el-form-item :label="label('labelZh')" required><el-input v-model="draft.labelZh" maxlength="120" /></el-form-item>
            <el-form-item :label="label('labelEn')" required><el-input v-model="draft.labelEn" maxlength="120" /></el-form-item>
            <el-form-item :label="label('sortOrder')"><el-input-number v-model="draft.sortOrder" :min="0" :max="65535" :precision="0" /></el-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <div class="dialog-form-grid">
            <el-checkbox v-for="key in switches" :key="key" v-model="draft[key]">{{ label(key) }}</el-checkbox>
          </div>
        </section>
      </el-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton @click="dialog = false">{{ t('common.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" @click="submit">{{ t('common.save') }}</ActionButton>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { readFieldDefinitions, saveFieldDefinitions } from '../api/records'
import { recordKinds } from '../records'

const { t } = useI18n()
const label = key => t('maintenance.record.' + (key === 'required' ? 'requiredFlag' : key))
const kind = ref('stop-records')
const sectionTitle = computed(() => t('maintenance.' + (kind.value === 'maintenance-logs' ? 'log.title' : recordKinds[kind.value].title)))
const fieldTypes = ['string', 'number', 'boolean']
const switches = ['enabled', 'required', 'showInList', 'editableOnWeb', 'writableViaApi']
const fieldColumns = ['fieldKey', 'labelZh', 'labelEn', 'valueType', 'sortOrder', ...switches]
const flexibleColumns = new Set(['labelZh', 'labelEn'])
const columns = computed(() => useTableColumnWidths('maintenance.fields.' + kind.value,
  Object.fromEntries(fieldColumns.map(key => [key, { width: 135, minWidth: 100, flexible: flexibleColumns.has(key) }]))))
const fields = ref([])
const loading = ref(false)
const loaded = ref(false)
const loadError = ref('')
let loadGeneration = 0
async function load() {
  const generation = ++loadGeneration
  loaded.value = false
  loading.value = true
  loadError.value = ''
  try {
    const response = await readFieldDefinitions(kind.value)
    if (generation !== loadGeneration) return
    fields.value = response.fields
    loaded.value = true
  } catch {
    if (generation === loadGeneration) loadError.value = label('loadFailed')
  } finally {
    if (generation === loadGeneration) loading.value = false
  }
}

const dialog = ref(false)
const editing = ref(false)
const draft = ref({})
const error = ref('')
const saving = ref(false)
let dialogGeneration = 0
function clearDialog() { dialogGeneration++ }
function open(row) {
  dialogGeneration++
  editing.value = !!row
  error.value = ''
  draft.value = row ? { ...row } : { fieldKey: '', labelZh: '', labelEn: '', valueType: 'string',
    enabled: true, required: false, showInList: true, sortOrder: 0, editableOnWeb: true, writableViaApi: false }
  dialog.value = true
}
async function submit() {
  if (saving.value || !loaded.value) return
  const generation = dialogGeneration
  const recordType = kind.value
  const input = { ...draft.value, labelZh: draft.value.labelZh.trim(), labelEn: draft.value.labelEn.trim() }
  if (!/^[a-z][A-Za-z0-9_]{0,63}$/.test(input.fieldKey) || !input.labelZh || !input.labelEn || input.sortOrder == null) {
    error.value = label('invalidField')
    return
  }
  const all = fields.value.map(field => field.fieldKey === input.fieldKey && editing.value ? input : field)
  if (!editing.value) all.push(input)
  saving.value = true
  error.value = ''
  try {
    const response = await saveFieldDefinitions(recordType, all)
    if (kind.value === recordType) fields.value = response.fields
    if (generation === dialogGeneration) dialog.value = false
  } catch {
    if (generation === dialogGeneration) error.value = label('saveFailed')
  } finally {
    saving.value = false
  }
}
watch(kind, () => {
  clearDialog()
  dialog.value = false
  fields.value = []
  load()
}, { immediate: true })
</script>

<style scoped>
.field-page { display: flex; flex-direction: column; gap: var(--space-md); }
.field-page > .base-card { height: auto; }
.field-switch-card :deep(.base-card__header) {
  padding-block: 12px;
  border-bottom: 0;
}
.field-switch-card :deep(.base-card__body) { display: none; }

/* 与台账页采用同一平板尺寸，保留共享外壳的小屏布局。 */
@media (768px < width < 1280px) {
  .field-page { max-width: calc(100% - (1280px - 100vw)); }
}
</style>
