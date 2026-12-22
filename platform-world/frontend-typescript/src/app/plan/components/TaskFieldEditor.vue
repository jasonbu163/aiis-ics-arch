<!-- 计划、实绩与共享字段共用的管理表格、草稿和保存流程。 -->
<template>
  <div  :aria-busy="loading" class="task-field-editor">
    <div v-if="draftRows" class="pw-list-toolbar">
      <slot name="tools" />
      <a-tooltip :trigger="['hover','focus']" :title="tr('resetWidthsHint')">
        <ActionButton size="small" @click="columns.reset">{{ tr('resetWidths') }}</ActionButton>
      </a-tooltip>
    </div>
    <div v-else class="config-toolbar">
      <span v-if="config">{{ tr('configVersion') }}: {{ config?.configVersion }} / {{ tr('revision') }}: {{ config?.configRevision }}</span>
      <a-button @click="columns.reset">{{ tr('resetConfigWidths') }}</a-button>
    </div>
    <p v-if="!draftRows" class="config-hint">{{ tr('configHint') }}</p>
    <a-alert v-if="conflict" type="warning" :closable="false" show-icon :message="tr('errors.config_revision_conflict')" />
    <div class="config-table-wrap">
      <a-table :key="columns.version.value" class="vibe-table config-table pw-table-striped" :data-source="draftRows ?? rows" bordered :scroll="{ x: 'max-content', y: 'min(52vh, 560px)' }" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :width="columns.widths.name" :min-width="columnDefinitions.name.minWidth" :fixed="isNarrow ? false : 'left'" :title="tr('fieldName')" data-index="name" :resizable="true">
          <template #default="{ record: row }">
            <div class="field-key-cell">
              <a-input :disabled="!row._new" :title="row.name || undefined" v-model:value="row.name" />
              <a-button v-if="row._new" type="link" @click="removeDraft(row)">{{ tr('removeDraft') }}</a-button>
            </div>
          </template>
        </a-table-column>
        <a-table-column :width="columns.widths.slotNo" :min-width="columnDefinitions.slotNo.minWidth" :title="tr('slot')" data-index="slotNo" :resizable="true"><template #default="{ record: row }"><a-input-number :min="1" :max="100" :disabled="!row._new" v-model:value="row.slotNo" /></template></a-table-column>
        <a-table-column :width="columns.widths.type" :min-width="columnDefinitions.type.minWidth" :title="tr('type')" data-index="type" :resizable="true"><template #default="{ record: row }"><a-select :disabled="!row._new" v-model:value="row.type"><a-select-option v-for="type in types" :key="type" :value="type">{{ tr(`types.${type}`) }}</a-select-option></a-select></template></a-table-column>
        <a-table-column :min-width="columnDefinitions.labelZh.minWidth" :title="tr('labelZh')" data-index="labelZh" :width="columns.widths.labelZh" :resizable="true"><template #default="{ record: row }"><a-input v-model:value="row.labels['zh-CN']" /></template></a-table-column>
        <a-table-column :min-width="columnDefinitions.labelEn.minWidth" :title="tr('labelEn')" data-index="labelEn" :width="columns.widths.labelEn" :resizable="true"><template #default="{ record: row }"><a-input v-model:value="row.labels['en-US']" /></template></a-table-column>
        <a-table-column :width="columns.widths.unit" :min-width="columnDefinitions.unit.minWidth" :title="tr('unit')" data-index="unit" :resizable="true"><template #default="{ record: row }"><a-input :disabled="!row._new" v-model:value="row.unit" /></template></a-table-column>
        <a-table-column v-if="kind !== 'plan'" :width="columns.widths.performanceOwner" :min-width="columnDefinitions.performanceOwner.minWidth" :title="tr('owner')" data-index="performanceOwner" :resizable="true">
          <template #default="{ record: row }">
            <a-select @change="changeOwner(row)" v-model:value="row.performanceOwner">
              <a-select-option v-for="owner in owners" :key="owner" :value="owner">{{ tr(`owners.${owner}`) }}</a-select-option>
            </a-select>
          </template>
        </a-table-column>
        <a-table-column v-for="name in boolNames" :key="name" :width="columns.widths[name]" :min-width="definition(name)?.minWidth" align="center" :title="tr(name)" :data-index="name" :resizable="true">
          <template #default="{ record: row }"><a-checkbox class="table-cell-checkbox" :disabled="optionDisabled(row, name)" v-model:checked="row[name]" /></template>
        </a-table-column>
        <a-table-column v-for="name in orderNames" :key="name" :width="columns.widths[name]" :min-width="definition(name)?.minWidth" :title="tr(name)" :data-index="name" :resizable="true">
          <template #default="{ record: row }"><a-input-number :min="0" :max="65535" :precision="0" :placeholder="tr('slotDefault')" v-model:value="row[name]" /></template>
        </a-table-column>
        <a-table-column v-if="!draftRows" :title="tr('actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <a-popconfirm v-if="!row._new" :title="tr('confirmFieldDelete')" @confirm="deleteSaved(row)" :ok-text="tr('deleteField')" :cancel-text="$t('common.cancel')">
              <a-button type="link" :disabled="saving">{{ tr('deleteField') }}</a-button>
            </a-popconfirm>
          </div></template>
        </a-table-column>
      </a-table>
    </div>
    <div v-if="!draftRows" class="config-footer">
      <a-button :disabled="!config || loading || saving" @click="addRow">{{ tr('addField') }}</a-button>
      <a-button @click="cancel">{{ $t('common.cancel') }}</a-button>
      <a-button type="primary" :disabled="!config || loading" :loading="saving" @click="save">{{ $t('common.save') }}</a-button>
    </div>
  </div>
</template>
<script setup lang="ts">
import type { PropType } from 'vue'
import type { FieldApi } from '../types'
import { apiFailure } from '@/types/api'
import type { FieldPatch } from '../types'
import type { TaskField, TaskConfig } from '@/app/plan/types'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import { useI18n } from 'vue-i18n'
import { notify } from '@/components/common/pwFeedback'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { fieldSettings, settingDisabled as optionDisabled, updateFieldOwner as changeOwner } from './fieldSettings'

const props = defineProps({ kind: { type: String, required: true }, module: { type: String, required: true },
  api: { type: Object as PropType<FieldApi> }, draftRows: { type: Array as PropType<TaskField[]> } })
const emit = defineEmits<{ saved: []; deleted: []; cancel: [] }>()
const { t, te } = useI18n()
const tr = (key: string) => t(`${props.module}.workflow.${key}`)
const scope = computed(() => props.kind === 'shared' ? 'shared_sync' : `${props.kind}_local`)
const config = ref<TaskConfig | null>(null), rows = ref<TaskField[]>([]), original = ref<TaskField[]>([])
const loading = ref(false), saving = ref(false), conflict = ref(false)
const types = ['string', 'number', 'boolean']
const settings = computed(() => fieldSettings[props.kind])
const owners = computed(() => settings.value.owners)

const isNarrow = ref(false)
let viewportQuery: MediaQueryList
function updateViewport(event: MediaQueryList | MediaQueryListEvent) { isNarrow.value = event.matches }
const columnDefinitions = {
  name:{width:190,minWidth:150}, slotNo:{width:110,minWidth:90},
  type:{width:130,minWidth:100}, labelZh:{width:160,minWidth:120,flexible:true}, labelEn:{width:160,minWidth:120,flexible:true},
  unit:{width:110,minWidth:90}, performanceOwner:{width:170,minWidth:140},
  enabled:{width:105,minWidth:85}, isNullable:{width:105,minWidth:85}, syncEnabled:{width:110,minWidth:85},
  planEditable:{width:120,minWidth:95}, performanceEditable:{width:130,minWidth:105},
  planVisible:{width:105,minWidth:85}, performanceVisible:{width:115,minWidth:95},
  planOrder:{width:160,minWidth:140}, performanceOrder:{width:160,minWidth:140}
}
const definition = (key: string) => Object.entries(columnDefinitions).find(([name]) => name === key)?.[1]
const columns = useTableColumnWidths(`generic-task.field-settings.${props.kind}`, columnDefinitions)
const boolNames = computed(() => settings.value.switches)
const orderNames = computed(() => settings.value.orders)
const clone = (value:TaskField[]):TaskField[] => JSON.parse(JSON.stringify(value))

function showError(cause: unknown) {
  const error = apiFailure(cause)
  const key = error.response?.data?.errorCode?.replace('task.', '')
  if (key === 'config_revision_conflict') conflict.value = true
  const detail = error.response?.data?.details?.reason
  if (key === 'field_in_use' && detail === 'active_mapping_reference') {
    notify.error(tr('errors.active_mapping_reference'))
    return
  }
  notify.error(key && te(`${props.module}.workflow.errors.${key}`) ? tr(`errors.${key}`) : tr('requestFailed'))
}
function adopt(result: TaskConfig) {
  config.value = result
  original.value = result.fields.filter(field => field.scope === scope.value)
  rows.value = clone(original.value)
  conflict.value = false
}
let loadId = 0
async function load() {
  if (!props.api) return
  const id = ++loadId
  loading.value = true
  try {
    const result = await props.api.getConfig(props.module)
    if (id === loadId) adopt(result)
  } catch (error) {
    if (id === loadId) showError(error)
  } finally {
    if (id === loadId) loading.value = false
  }
}
function cancel() {
  rows.value = clone(original.value)
  conflict.value = false
  emit('cancel')
  if (props.kind === 'shared') return load()
}
function addRow() {
  const used = new Set(rows.value.map(field => field.slotNo))
  let slot = 1
  while (used.has(slot)) slot++
  if (slot > 100) {
    notify.error(tr('noSlots'))
    return
  }
  rows.value.push({ _new: true, scope: scope.value, slotNo: slot, name: '', type: 'string',
    labels: { 'zh-CN': '', 'en-US': '' }, unit: null, ...Object.fromEntries(boolNames.value.map(name => [name, false])),
    performanceOwner: props.kind === 'plan' ? null : 'manual',
    ...Object.fromEntries(orderNames.value.map(name => [name, null])) })
}
function removeDraft(row: TaskField) {
  rows.value = rows.value.filter(field => field !== row)
}
function changes() {
  const keys = ['name', 'type', 'unit', ...boolNames.value, ...orderNames.value]
  if (props.kind !== 'plan') keys.push('performanceOwner')
  return rows.value.map(row => {
    const before = original.value.find(field => field.slotNo === row.slotNo)
    const patch: FieldPatch = { scope: scope.value, slotNo: row.slotNo }
    for (const key of keys) if (!before || row[key] !== before[key]) patch[key] = row[key]
    if (!before || JSON.stringify(row.labels) !== JSON.stringify(before.labels)) patch.labels = row.labels
    return patch
  }).filter(patch => Object.keys(patch).length > 2)
}
async function save() {
  if (!props.api || !config.value) return
  saving.value = true
  try {
    const result = await props.api.saveConfig({ module: props.kind, configRevision: config.value.configRevision, changes: changes() })
    adopt(result)
    notify.success(tr('saved'))
    emit('saved')
  } catch (error) { showError(error) } finally { saving.value = false }
}
async function deleteSaved(row: TaskField) {
  if (!props.api || !config.value) return
  saving.value = true
  try {
    const result = await props.api.deleteField({ scope: scope.value, slotNo: row.slotNo, name: row.name,
      configRevision: config.value.configRevision })
    config.value = { ...config.value, configVersion: result.configVersion, configRevision: result.configRevision }
    rows.value = rows.value.filter(field => field !== row)
    original.value = original.value.filter(field => field.slotNo !== row.slotNo)
    notify.success(tr('deletedField'))
    emit('deleted')
  } catch (error) { showError(error) } finally { saving.value = false }
}
onMounted(() => {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    viewportQuery = window.matchMedia('(max-width: 600px)')
    updateViewport(viewportQuery)
    viewportQuery.addEventListener('change', updateViewport)
  }
  if (!props.draftRows) load()
})
onBeforeUnmount(() => {
  ++loadId
  viewportQuery?.removeEventListener('change', updateViewport)
})
</script>

<style scoped>
.config-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.config-hint { margin: 12px 0; color: var(--text-secondary); line-height: 1.5; }
.config-table-wrap { width: 100%; min-width: 0; overflow-x: auto; }
.config-table :deep(.ant-input-number), .config-table :deep(.ant-select), .config-table :deep(.ant-input) { width: 100%; max-width: 100%; }
.field-key-cell { display: flex; flex-direction: column; align-items: stretch; gap: 4px; }
.field-key-cell :deep(.ant-btn) { align-self: flex-start; }
.config-footer { margin-top: 16px; display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; }
.config-footer :deep(.ant-btn + .ant-btn) { margin-left: 0; }
</style>
