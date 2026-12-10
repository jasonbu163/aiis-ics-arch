<!-- 管理员维护质量模块的本地字段，不修改报告值。 -->
<template>
  <div class="page-layout">
    <BaseCard :title="label('title')" class="quality-field-card">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="!config || loading || config.definitions.length >= 100" @click="open('new', undefined, $event)">
            {{ label('add') }}
          </ActionButton>
          <ActionButton :loading="loading" @click="load">{{ label('refresh') }}</ActionButton>
        </div>
      </template>
      <div class="filter-section">
        <a-form class="filter-form pw-card-tools" @submit.prevent="search" layout="vertical">
          <a-form-item :label="label('keyword')"><a-input v-model:value="keywords" allow-clear /></a-form-item>
          <a-form-item :label="label('enabled')">
            <a-select v-model:value="enabled" allow-clear>
              <a-select-option value="yes">{{ label('on') }}</a-select-option>
              <a-select-option value="no">{{ label('off') }}</a-select-option>
            </a-select>
          </a-form-item>
          <div class="filter-actions pw-card-tool-field">
            <div class="table-actions">
              <ActionButton variant="primary" native-type="submit">{{ $t('common.search') }}</ActionButton>
              <ActionButton @click="resetFilters">{{ $t('common.reset') }}</ActionButton>
            </div>
          </div>
        </a-form>
      </div>
      <div class="pw-list-panel" style="--pw-list-inset: var(--quality-inset)">
        <div class="pw-list-toolbar">
          <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="label('resetWidthsHint')">
            <ActionButton size="small" @click="columns.reset">{{ label('resetWidths') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-alert v-if="loadError" type="error" :closable="false" role="alert" :message="loadError" />
        <a-table ref="tableRef" v-else :key="columns.version.value" row-key="name" class="vibe-table pw-table-striped pw-list-table" :data-source="visibleRows" bordered :locale="{ emptyText: label('empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column v-for="key in fieldColumns" :key="key" :width="columnWidth(key)" :min-width="90" :title="label(key)" :data-index="key" :ellipsis="true" :resizable="true">
            <template #default="{ record: row }">{{ columnValue(row, key) }}</template>
          </a-table-column>
          <a-table-column :title="label('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
              <div class="row-actions">
                <ActionButton variant="secondary" size="small" @click="open('view', row, $event)">{{ label('view') }}</ActionButton>
                <ActionButton variant="row" @click="open('edit', row, $event)">{{ label('edit') }}</ActionButton>
              </div>
            </div></template>
          </a-table-column>
        </a-table>
        <PwPagination v-model:current-page="page" :page-size="pageSize" :page-sizes="[10, 20, 50, 100]" :total="filtered.length" @update:page-size="changePageSize" :show-size-changer="true" :show-quick-jumper="false" />
      </div>
    </BaseCard>

    <a-modal class="standard-form-dialog compact-form-dialog" width="min(720px, calc(100vw - 24px))" :title="label(mode === 'new' ? 'add' : mode)" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="!saving && (dialog = false)" :after-close="restoreDialogFocus">
      <a-alert v-if="saveError" class="field-feedback" type="error" :closable="false" role="alert" :message="saveError" />
      <div v-if="conflicted" class="field-feedback">
        <ActionButton :loading="loading" @click="reloadForConflict">{{ label('reloadConflict') }}</ActionButton>
      </div>
      <div v-if="review" class="field-feedback">
        <p>{{ label('reviewConflict') }}</p>
        <pre>{{ review }}</pre>
      </div>
      <a-form v-if="draft" id="quality-local-field-form" @submit.prevent="submit" layout="vertical">
        <QualityFieldForm v-model="draft" :is-new="mode === 'new'" :readonly="mode === 'view'" :disabled="saving" />
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ label(mode === 'view' ? 'close' : 'cancel') }}</ActionButton>
          <ActionButton v-if="mode !== 'view'" variant="primary" native-type="submit" form="quality-local-field-form"
            :disabled="conflicted || loading" :loading="saving">{{ label('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { getQualityFieldConfig, saveQualityFieldConfig } from '../../api'
import QualityFieldForm from '../../components/QualityFieldForm.vue'

const { t } = useI18n()
const label = key => t(`quality.localFields.${key}`)
const config = ref(null)
const loading = ref(false)
const loadError = ref('')
const dialog = ref(false)
const mode = ref('new')
const draft = ref(null)
const saving = ref(false)
const saveError = ref('')
const conflicted = ref(false)
const review = ref('')
const keywords = ref('')
const enabled = ref('')
const activeKeywords = ref('')
const activeEnabled = ref('')
const page = ref(1)
const pageSize = ref(20)
const fieldColumns = ['name', 'labelZh', 'labelEn', 'type', 'unit', 'linkText', 'enabled', 'visible', 'editable', 'order']
const flexibleColumns = ['labelZh', 'labelEn']
const columns = useTableColumnWidths('quality.local-fields', Object.fromEntries(fieldColumns.map(key => [key, {
  width: ['name', 'labelZh', 'labelEn', 'linkText'].includes(key) ? 155 : 104, minWidth: 90,
  flexible: flexibleColumns.includes(key)
}])))
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), flexibleColumns
)
const filtered = computed(() => (config.value?.definitions ?? []).filter(field =>
  (!activeKeywords.value || [field.name, ...Object.values(field.labels)].some(value => value.toLowerCase().includes(activeKeywords.value))) &&
  (!activeEnabled.value || field.enabled === (activeEnabled.value === 'yes'))
))
const visibleRows = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
watch(filtered, rows => { page.value = Math.min(page.value, Math.max(1, Math.ceil(rows.length / pageSize.value))) })

function changePageSize(size) {
  pageSize.value = size
  page.value = 1
}

function columnValue(field, key) {
  if (key === 'labelZh' || key === 'labelEn') return field.labels[key === 'labelZh' ? 'zh-CN' : 'en-US']
  if (key === 'type') return label(field.type)
  if (key === 'enabled') return label(field.enabled ? 'on' : 'off')
  if (typeof field[key] === 'boolean') return label(field[key] ? 'yes' : 'no')
  return field[key] ?? label('emptyValue')
}

function search() {
  activeKeywords.value = keywords.value.trim().toLowerCase()
  activeEnabled.value = enabled.value
  page.value = 1
}

function resetFilters() {
  keywords.value = ''
  enabled.value = ''
  search()
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    config.value = await getQualityFieldConfig()
    return true
  } catch {
    loadError.value = label('loadError')
    return false
  } finally {
    loading.value = false
  }
}

let dialogTrigger = null
function restoreDialogFocus() {
  const target = dialogTrigger
  dialogTrigger = null
  if (target?.isConnected) target.focus({ preventScroll: true })
}

function open(action, field, event) {
  dialogTrigger = event?.currentTarget ?? null
  mode.value = action
  draft.value = field ? { ...field, labels: { ...field.labels } } : {
    name: '', labels: { 'zh-CN': '', 'en-US': '' }, type: 'string', unit: null,
    linkText: null, enabled: true, visible: true, editable: false, isNullable: true, order: 0
  }
  saveError.value = ''
  conflicted.value = false
  review.value = ''
  dialog.value = true
}

async function reloadForConflict() {
  if (!await load()) return
  const current = config.value.definitions.find(field => field.name === draft.value.name)
  review.value = current ? JSON.stringify(current, null, 2) : label('emptyValue')
  saveError.value = ''
  conflicted.value = false
}

async function submit() {
  if (mode.value === 'view' || conflicted.value || saving.value || loading.value || !draft.value) return
  saveError.value = ''
  const row = { ...draft.value, labels: { ...draft.value.labels } }
  row.name = row.name.trim()
  if (!/^[a-z][A-Za-z0-9_]{0,63}$/.test(row.name) || Object.values(row.labels).some(value => !value.trim())) {
    saveError.value = label('invalidDefinition')
    return
  }
  row.unit = row.unit?.trim() || null
  row.linkText = row.type === 'link' ? row.linkText?.trim() || null : null
  const definitions = config.value.definitions.slice()
  const index = definitions.findIndex(field => field.name === row.name)
  if (mode.value === 'new' && index >= 0) {
    saveError.value = label('duplicate')
    return
  }
  if (index < 0) definitions.push(row)
  else definitions[index] = row
  saving.value = true
  try {
    config.value = await saveQualityFieldConfig({ revision: config.value.revision, definitions })
    dialog.value = false
  } catch (error) {
    const code = error.response?.data?.errorCode
    conflicted.value = ['quality.config_revision_conflict', 'quality.commit_unknown'].includes(code) || !error.response
    saveError.value = label(conflicted.value ? 'conflict' : 'saveError')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.quality-field-card { height: auto; --quality-inset: 24px; container-type: inline-size; }
.quality-field-card :deep(.base-card__body) { padding: 0; }
.quality-field-card :deep(.base-card__header) { padding-inline: var(--quality-inset); }
.filter-section { padding: 16px var(--quality-inset); border-bottom: 1px solid var(--border-secondary); }
.filter-form { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto; gap: 12px; align-items: end; }
.filter-form :deep(.ant-select) { width: 100%; min-width: 0; }
.filter-form :deep(.ant-form-item) { min-width: 0; margin: 0; }
.field-feedback { margin-bottom: 12px; }
.field-feedback pre { max-height: 180px; overflow: auto; white-space: pre-wrap; }
@container (max-width: 680px) {
  .filter-form { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .filter-form > :first-child, .filter-actions { grid-column: 1 / -1; }
  .filter-actions { justify-self: end; }
}
@container (max-width: 550px) {
  .quality-field-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 10px; }
  .quality-field-card :deep(.table-actions) { flex-wrap: wrap; }
}
@container (max-width: 400px) {
  .filter-form { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 600px) {
  .quality-field-card { --quality-inset: 16px; }
}
</style>
