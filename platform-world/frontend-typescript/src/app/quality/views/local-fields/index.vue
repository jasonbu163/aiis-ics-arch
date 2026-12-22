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
        <a-table ref="tableRef" v-else :key="columns.version.value" row-key="name" class="vibe-table pw-table-striped pw-list-table" :data-source="visibleRows" bordered :locale="{ emptyText: label('empty') }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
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

    <a-modal class="standard-form-dialog compact-form-dialog" width="min(720px, calc(100vw - 24px))" :title="label(mode === 'new' ? 'add' : mode)" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="closeDialog" :after-close="restoreDialogFocus">
      <a-form v-if="draft" ref="errorRoot" id="quality-local-field-form" @submit.prevent="submit" layout="vertical">
        <QualityFieldForm v-model="draft" :is-new="mode === 'new'" :readonly="mode === 'view'" :disabled="saving" :error-field="errorField" :error-control="control" />
      </a-form>
      <template #footer>
        <PwFormErrorSummary v-if="mode !== 'view'" :issues="issues" :message="saveError ? label(saveError) : ''" @locate="locate" />
        <div v-if="conflicted" class="field-feedback">
          <ActionButton :loading="loading" @click="reloadForConflict">{{ label('reloadConflict') }}</ActionButton>
        </div>
        <div v-if="review" class="field-feedback">
          <p role="status">{{ label('reviewConflict') }}</p>
          <pre tabindex="0">{{ review }}</pre>
        </div>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="closeDialog">{{ label(mode === 'view' ? 'close' : 'cancel') }}</ActionButton>
          <ActionButton v-if="mode !== 'view'" variant="primary" native-type="submit" form="quality-local-field-form"
            :disabled="conflicted || loading" :loading="saving">{{ label('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type { QualityField, QualityConfig } from '@/app/quality/types'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus } from '@/components/common/usePwFormErrorFocus'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
const label = (key: string) => t(`quality.localFields.${key}`)
const config = ref<QualityConfig | null>(null)
const loading = ref(false)
const loadError = ref('')
const dialog = ref(false)
const mode = ref('new')
const draft = ref<QualityField | null>(null)
const saving = ref(false)
const saveError = ref('')
const attempted = ref(false)
const rejectedField = ref<{key:string; value:unknown} | null>(null)
let dialogGeneration = 0
onBeforeUnmount(() => { dialogGeneration++ })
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

function changePageSize(size: number) {
  pageSize.value = size
  page.value = 1
}

function columnValue(field: QualityField, key: string) {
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

let dialogTrigger: HTMLElement | null = null
function restoreDialogFocus() {
  const target = dialogTrigger
  dialogTrigger = null
  if (target?.isConnected) target.focus({ preventScroll: true })
}

function closeDialog() {
  if (!saving.value) {
    dialogGeneration++
    dialog.value = false
  }
}

function open(action: string, field: QualityField | undefined, event: MouseEvent) {
  dialogGeneration++
  attempted.value = false
  rejectedField.value = null
  dialogTrigger = event?.currentTarget instanceof HTMLElement ? event.currentTarget : null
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
  const generation = dialogGeneration
  if (!await load() || generation !== dialogGeneration) return
  const current = config.value?.definitions.find(field => field.name === draft.value?.name)
  review.value = current ? JSON.stringify(current, null, 2) : label('emptyValue')
  saveError.value = ''
  conflicted.value = false
}

const issues = computed(() => {
  if (!attempted.value || !draft.value || !config.value) return []
  const name = draft.value.name.trim()
  const duplicate = mode.value === 'new' && config.value.definitions.some(field => field.name === name)
  const local = ([
    ['name', 'invalidName', !/^[a-z][A-Za-z0-9_]{0,63}$/.test(name)],
    ['name', 'duplicate', duplicate],
    ['labelZh', 'labelRequired', !draft.value.labels['zh-CN'].trim()],
    ['labelEn', 'labelRequired', !draft.value.labels['en-US'].trim()]
  ] satisfies [string,string,boolean][]).filter(([, , invalid]) => invalid)
    .map(([key, reason]) => ({ key, label: label(key), message: label(reason) }))
  const rejected = rejectedField.value
  if (rejected && draftValue(rejected.key) === rejected.value && !local.some(issue => issue.key === rejected.key)) {
    local.push({ key: rejected.key, label: label(rejected.key), message: label('fieldRejected') })
  }
  return local
})
const draftValue = (key: string, entry = draft.value) => key === 'labelZh' ? entry?.labels['zh-CN']
  : key === 'labelEn' ? entry?.labels['en-US'] : entry?.[key]

function rejectedDefinition(details: {field?:string} | undefined, rowIndex: number, submittedDraft: QualityField) {
  const prefix = `definitions.${rowIndex}.`
  const path = details?.field
  if (!path?.startsWith(prefix)) return null
  const name = path.slice(prefix.length)
  const key = name === 'labels.zh-CN' ? 'labelZh' : name === 'labels.en-US' ? 'labelEn' : name
  if (!['name', 'type', 'labelZh', 'labelEn', 'linkText', 'unit', 'order'].includes(key)) return null
  if (mode.value !== 'new' && ['name', 'type', 'unit'].includes(key)) return null
  if (key === 'linkText' && draft.value?.type !== 'link') return null
  const value = draftValue(key, submittedDraft)
  return Object.is(draftValue(key), value) ? { key, value } : null
}
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)

async function submit() {
  if (!config.value) return
  if (!dialog.value || mode.value === 'view' || conflicted.value || saving.value || loading.value || !draft.value) return
  const generation = dialogGeneration
  saveError.value = ''
  rejectedField.value = null
  attempted.value = true
  if (issues.value.length) {
    await locate()
    return
  }
  const submittedDraft = { ...draft.value, labels: { ...draft.value.labels } }
  const row = { ...submittedDraft, name: submittedDraft.name.trim() }
  row.unit = row.unit?.trim() || null
  row.linkText = row.type === 'link' ? row.linkText?.trim() || null : null
  const definitions = config.value.definitions.slice()
  const index = definitions.findIndex(field => field.name === row.name)
  if (index < 0) definitions.push(row)
  else definitions[index] = row
  saving.value = true
  try {
    const result = await saveQualityFieldConfig({ revision: config.value.revision, definitions })
    if (generation !== dialogGeneration) return
    config.value = result
    dialog.value = false
  } catch (cause) {
    const error = apiFailure(cause)
    if (generation !== dialogGeneration) return
    const code = error.response?.data?.errorCode
    conflicted.value = ['quality.config_revision_conflict', 'quality.commit_unknown'].includes(code ?? '') || !error.response
    const rejected = code === 'quality.invalid_request'
      ? rejectedDefinition(error.response?.data?.details, index < 0 ? definitions.length - 1 : index, submittedDraft) : null
    if (rejected) {
      rejectedField.value = rejected
      saving.value = false
      await locate(rejected.key)
    } else {
      saveError.value = conflicted.value ? 'conflict' : 'saveError'
    }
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
.field-feedback pre { max-height: min(100px, 15dvh); overflow: auto; white-space: pre-wrap; }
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
