<!-- 管理员维护停机及保养类型。业务台账继续保存稳定编码。 -->
<template>
  <div class="page-layout maintenance-types">
    <BaseCard class="workspace-switch-card">
      <template #title>
        <a-radio-group v-model:value="kind" name="maintenance-type-kind" :aria-label="label('title')"
          class="card-action-segmented card-action-segmented--independent" :disabled="saving">
          <a-radio-button v-for="value in typeConfigKinds" :key="value" :value="value">{{ label(value) }}</a-radio-button>
        </a-radio-group>
      </template>
    </BaseCard>
    <PwListCard :title="label(kind)">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="loading || !!loadError" @click="open(null, $event)">
            {{ actionLabel('add') }}
          </ActionButton>
          <ActionButton :loading="loading" @click="load">{{ recordLabel('refresh') }}</ActionButton>
        </div>
      </template>
      <template #tools>
        <a-tooltip :title="recordLabel('resetWidthsHint')">
          <ActionButton size="small" @click="widths.reset">{{ recordLabel('resetWidths') }}</ActionButton>
        </a-tooltip>
      </template>
      <a-alert v-if="loadError" type="error" show-icon :message="loadError" />
      <ClientPaginatedTable v-else :rows="rows" :reset-key="kind" v-slot="{ pageRows }">
        <a-table :key="kind + widths.version.value" :data-source="pageRows" :loading="loading" row-key="code"
          :pagination="false" :scroll="{ x: 'max-content' }" class="vibe-table pw-table-striped pw-list-table" bordered
          @resize-column="resizeColumn">
          <a-table-column v-for="key in dataFields" :key="key" :data-index="key" :title="fieldLabel(key)"
            :width="widths.widths[key]" :min-width="90" ellipsis resizable>
            <template #default="{ record }">
              <a-tag v-if="key === 'enabled'" :color="record.enabled ? 'success' : 'default'">
                {{ label(record.enabled ? 'enabled' : 'disabled') }}
              </a-tag>
              <template v-else>{{ record[key] ?? '—' }}</template>
            </template>
          </a-table-column>
          <a-table-column :title="recordLabel('actions')" :width="90" align="center" fixed="right">
            <template #default="{ record }">
              <ActionButton size="small" variant="row" @click="open(record, $event)">{{ recordLabel('edit') }}</ActionButton>
            </template>
          </a-table-column>
        </a-table>
      </ClientPaginatedTable>
    </PwListCard>
    <a-modal class="standard-form-dialog compact-form-dialog" width="min(680px, calc(100vw - 24px))" centered destroy-on-close
      :open="dialog" :title="actionLabel(editing ? 'edit' : 'add')" :closable="false" :keyboard="!saving" :mask-closable="!saving"
      :focus-trigger-after-close="false" :after-close="focus.restore" @cancel="close">
      <a-form ref="errorRoot" id="maintenance-type-form" layout="vertical" :disabled="saving" @submit.prevent="submit">
        <div class="dialog-form-grid">
          <a-form-item :label="fieldLabel('code')" html-for="maintenance-type-code" v-bind="errorField('code')" required>
            <a-input id="maintenance-type-code" v-model:value="draft.code" v-bind="control('code')" :disabled="editing" :maxlength="50" />
          </a-form-item>
          <a-form-item :label="fieldLabel('sortOrder')" html-for="maintenance-type-sort" v-bind="errorField('sortOrder')" required>
            <a-input-number id="maintenance-type-sort" v-model:value="draft.sortOrder" v-bind="control('sortOrder')" :precision="0" :min="0" :max="65535" />
          </a-form-item>
          <a-form-item v-for="key in labels" :key="key" :label="fieldLabel(key)" :html-for="'maintenance-type-' + key"
            v-bind="errorField(key)" required>
            <a-input :id="'maintenance-type-' + key" v-model:value="draft[key]" v-bind="control(key)" :maxlength="100" />
          </a-form-item>
          <a-form-item :label="fieldLabel('remark')" html-for="maintenance-type-remark">
            <a-textarea id="maintenance-type-remark" :value="draft.remark ?? undefined" @update:value="draft.remark = String($event)" :maxlength="500" :rows="2" />
          </a-form-item>
          <a-form-item :label="fieldLabel('enabled')" html-for="maintenance-type-enabled">
            <a-switch id="maintenance-type-enabled" v-model:checked="draft.enabled"
              :checked-children="label('enabled')" :un-checked-children="label('disabled')" />
          </a-form-item>
        </div>
      </a-form>
      <template #footer>
        <PwFormErrorSummary :issues="issues" :message="saveError" @locate="locate" />
        <ActionButton :disabled="saving" @click="close">{{ t('common.cancel') }}</ActionButton>
        <ActionButton variant="primary" html-type="submit" form="maintenance-type-form" :loading="saving">
          {{ t('common.save') }}
        </ActionButton>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/maintenance/types'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import PwListCard from '@/components/common/PwListCard.vue'
import { useDialogReturnFocus } from '@/components/common/pwFeedback'
import { usePwFormErrorFocus } from '@/components/common/usePwFormErrorFocus'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { createTypeConfig, readTypeConfigs, updateTypeConfig } from '../api/records'
import { typeConfigKinds } from '../records'

const { t } = useI18n()
const label = (key: string) => t('maintenance.types.' + key)
const recordLabel = (key: string) => t('maintenance.record.' + key)
const typeLabels = ['code', 'sortOrder', 'enabled']
const fieldLabel = (key: string) => typeLabels.includes(key) ? label(key) : recordLabel(key)
const labels = ['labelZh', 'labelEn'] as const
const dataFields = ['code', ...labels, 'sortOrder', 'enabled', 'remark']
const kind = ref(typeConfigKinds[0])
const actionLabel = (action:string) => label(kind.value === 'maintenance-logs' ? action + 'Project' : action)
const rows = ref<D.TypeConfig[]>([])
const loading = ref(false)
const dialog = ref(false)
const editing = ref(false)
const saving = ref(false)
const draft = ref<D.TypeConfig>({code:'',labelZh:'',labelEn:'',sortOrder:0,enabled:true,remark:''})
const attempted = ref(false)
const duplicate = ref<string|null>(null)
const saveError = ref('')
const loadError = ref('')
const focus = useDialogReturnFocus(() => dialog.value)
const defaults = { code: 140, labelZh: 180, labelEn: 180, sortOrder: 100, enabled: 100, remark: 220 }
const columns = Object.fromEntries(Object.entries(defaults).map(([key, width]) => [key, { width, minWidth: 90 }]))
const widths = computed(() => useTableColumnWidths('maintenance.types.' + kind.value, columns))
const resizeColumn = (width: number, column: import("ant-design-vue/es/table").ColumnType) => widths.value.onHeaderDragEnd(width, Number(column.width), { property: String(column.dataIndex) })
const requestMessage = (error: unknown, fallback: string) => {
  const code = apiFailure(error).response?.data?.errorCode
  return code === 'maintenance.types.not_ready' || code === 'maintenance.types.missing' ? t(code) : recordLabel(fallback)
}

let loadGeneration = 0
async function load() {
  const generation = ++loadGeneration
  loading.value = true
  loadError.value = ''
  try {
    const result = await readTypeConfigs(kind.value)
    if (generation === loadGeneration) rows.value = result.items
  } catch (error) {
    if (generation === loadGeneration) loadError.value = requestMessage(error, 'loadFailed')
  } finally {
    if (generation === loadGeneration) loading.value = false
  }
}
watch(kind, () => {
  rows.value = []
  load()
}, { immediate: true })

const issues = computed(() => {
  if (!attempted.value) return []
  const issues: D.Issue[] = []
  const add = (key: string, text: string) => issues.push({ key, label: fieldLabel(key), message: text })
  const value = draft.value
  if (!editing.value) {
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,49}$/.test(value.code)) add('code', label('codeFormat'))
    else if (duplicate.value === value.code) add('code', label('duplicate'))
  }
  if (!Number.isInteger(value.sortOrder) || value.sortOrder < 0 || value.sortOrder > 65535) {
    add('sortOrder', label('sortOrderRange'))
  }
  for (const key of labels) {
    if (!value[key].trim()) add(key, recordLabel('required'))
  }
  return issues
})
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)

function open(row: D.TypeConfig|null, event: MouseEvent) {
  focus.capture(event.currentTarget instanceof Element ? event.currentTarget : null)
  editing.value = !!row
  draft.value = row ? { ...row } : { code: '', labelZh: '', labelEn: '', sortOrder: 0, enabled: true, remark: '' }
  attempted.value = false
  duplicate.value = null
  saveError.value = ''
  dialog.value = true
}
function close() {
  if (!saving.value) dialog.value = false
}
async function submit() {
  if (saving.value) return
  attempted.value = true
  saveError.value = ''
  if (issues.value.length) {
    await locate()
    return
  }
  const { code, ...data } = draft.value
  saving.value = true
  try {
    if (editing.value) await updateTypeConfig(kind.value, code, data)
    else await createTypeConfig(kind.value, { ...data, code })
    dialog.value = false
    await load()
  } catch (error) {
    if (!editing.value && apiFailure(error).response?.status === 409) {
      duplicate.value = code
      saving.value = false
      await locate('code')
    } else {
      saveError.value = requestMessage(error, 'saveFailed')
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.maintenance-types {
  display: grid;
  align-content: start;
  gap: var(--space-md);
  min-width: 0;
}
.maintenance-types > :deep(.base-card) { height: auto; min-width: 0; }
</style>
