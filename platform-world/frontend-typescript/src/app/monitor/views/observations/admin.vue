<!-- 过程监控曲线配置、筛选与表单。 -->
<template>
  <div class="page-layout config-page process-curve-admin">
    <BaseCard :title="tr('curveConfig')">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" :disabled="saving || loading || failed" @click="open(undefined, $event)">{{ tr('add') }}</ActionButton>
        </div>
      </template>
      <a-form class="config-toolbar pw-card-tools" @submit.prevent="search" layout="vertical">
        <a-form-item :label="tr('category')">
          <a-select :placeholder="tr('allConfigs')" v-model:value="draft.category" allow-clear>
            <a-select-option v-for="(label, category) in categories" :key="category" :value="category">{{ t(label) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item class="config-toolbar__keyword" :label="tr('configKeyword')"><a-input v-model:value="draft.keyword" allow-clear /></a-form-item>
        <a-form-item class="config-toolbar__actions">
          <div class="table-actions">
            <ActionButton variant="primary" html-type="submit">{{ tr('search') }}</ActionButton>
            <ActionButton @click="resetFilters">{{ t('common.reset') }}</ActionButton>
          </div>
        </a-form-item>
      </a-form>
      <div class="pw-list-toolbar">
        <a-tooltip placement="top" :title="tr('resetWidths')">
          <ActionButton size="small" @click="columns.reset">{{ tr('resetWidthsButton') }}</ActionButton>
        </a-tooltip>
      </div>
      <a-alert v-if="failed" type="error" show-icon :closable="false" :message="tr('loadFailed')" />
      <div v-else class="config-table"  :aria-busy="loading">
        <ClientPaginatedTable :rows="visibleRows" :reset-key="JSON.stringify(submitted)" v-slot="{ pageRows }">
          <a-table ref="tableRef" :key="columns.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :width="columns.widths.curveGroupKey" :min-width="140" :title="t('equipment.observation.key')" data-index="curveGroupKey" :resizable="true" />
          <a-table-column :width="columns.widths.category" :min-width="110" :title="t('equipment.observation.category')" data-index="category" :resizable="true">
              <template #default="{ record: row }">{{ t(categories[row.category]) }}</template>
            </a-table-column>
          <a-table-column :min-width="columnsDefinitions.titleZh.minWidth" :title="t(locale.startsWith('en') ? 'equipment.observation.titleEn' : 'equipment.observation.titleZh')" data-index="titleZh" :width="columnWidth('titleZh')" :resizable="true">
            <template #default="{ record: row }">{{ locale.startsWith('en') ? row.titleEn : row.titleZh }}</template>
          </a-table-column>
          <a-table-column :min-width="columnsDefinitions.series.minWidth" :title="tr('items')" data-index="series" :width="columnWidth('series')" :resizable="true">
              <template #default="{ record: row }">{{ row.series.map(metricLabel).join(' / ') || '—' }}</template>
            </a-table-column>
            <a-table-column :width="columns.widths.enabled" :min-width="100" :title="t('equipment.observation.enabled')" data-index="enabled" :resizable="true">
              <template #default="{ text }">{{ text }}</template>
            </a-table-column>
          <a-table-column :title="t('equipment.observation.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell"><div class="row-actions"><ActionButton size="small" variant="row" @click="open(row, $event)">{{ t('equipment.observation.edit') }}</ActionButton></div></div></template>
          </a-table-column>
          </a-table>
        </ClientPaginatedTable>
      </div>
    </BaseCard>
    <a-modal :title="t(editing ? 'equipment.observation.edit' : 'equipment.observation.add')" class="standard-form-dialog compact-form-dialog" width="min(680px, 94vw)" :open="dialog" :mask-closable="true" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form class="dialog-form-grid curve-editor-form" layout="vertical">
        <a-form-item :label="t('equipment.observation.key')"><a-input :disabled="editing" v-model:value="form.curveGroupKey" /></a-form-item>
        <a-form-item :label="t('equipment.observation.category')">
          <a-select v-model:value="form.category">
            <a-select-option value="temperature">{{ t('equipment.temperature') }}</a-select-option>
            <a-select-option value="drive">{{ t('equipment.drive') }}</a-select-option>
            <a-select-option value="cleaning">{{ t('equipment.observation.cleaning') }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="t('equipment.observation.titleZh')"><a-input v-model:value="form.titleZh" /></a-form-item>
        <a-form-item :label="t('equipment.observation.titleEn')"><a-input v-model:value="form.titleEn" /></a-form-item>
        <a-form-item :label="t('equipment.observation.sortOrder')"><a-input-number v-model:value="form.sortOrder" /></a-form-item>
        <a-form-item :label="t('equipment.observation.enabled')"><a-switch v-model:checked="form.enabled" /></a-form-item>
        <a-form-item :label="t('equipment.observation.items')">
          <div class="item-list">
            <div v-for="(item, index) in form.series" :key="index" class="item-row">
              <a-select v-model:value="item.metricKey" show-search option-filter-prop="label">
                <a-select-option v-for="metric in available" :key="metric.metricKey" :value="metric.metricKey" :label="t('equipment.observation.metricOptionLabel', { name: locale.startsWith('en') ? metric.nameEn : metric.nameZh, key: metric.metricKey })">{{ t('equipment.observation.metricOptionLabel', { name: locale.startsWith('en') ? metric.nameEn : metric.nameZh, key: metric.metricKey }) }}</a-select-option>
              </a-select>
              <a-select class="series-line-style" :aria-label="t('monitor.observation.lineStyle')" v-model:value="item.lineStyle">
                <a-select-option value="solid">{{ t('monitor.observation.lineSolid') }}</a-select-option>
                <a-select-option value="dashed">{{ t('monitor.observation.lineDashed') }}</a-select-option>
              </a-select>
              <a-switch v-model:checked="item.enabled" />
              <ActionButton size="small" @click="form.series.splice(index, 1)">{{ t('equipment.observation.remove') }}</ActionButton>
            </div>
            <ActionButton size="small" @click="form.series.push({ metricKey: '', enabled: true, lineStyle: 'solid' })">{{ t('equipment.observation.addItem') }}</ActionButton>
          </div>
        </a-form-item>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('equipment.observation.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" @click="save">{{ t('equipment.observation.save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script setup lang="ts">
import type * as D from '@/app/monitor/types'
import type * as E from '@/app/equipment/types'
import { useDialogReturnFocus } from '@/components/common/pwFeedback'
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { metrics } from '@/app/equipment/api/observations'
import { curves, createCurve, updateCurve } from '../../api/observations'

const { t, locale } = useI18n()
const tr = (key: string) => t(`equipment.observation.${key}`)
const categories: Record<string, string> = { temperature: 'equipment.temperature', drive: 'equipment.drive', cleaning: 'equipment.observation.cleaning' }
const columnsDefinitions = {
  curveGroupKey: { width: 180, minWidth: 140 }, category: { width: 130, minWidth: 110 },
  titleZh: { width: 220, minWidth: 160, flexible: true }, series: { width: 210, minWidth: 160, flexible: true }, enabled: { width: 120, minWidth: 100 }
}
const columns = useTableColumnWidths('observation.curves', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['titleZh', 'series']
)
const draft = reactive({ category: '', keyword: '' })
const submitted = ref({ ...draft })
const loading = ref(false)
const failed = ref(false)
let generation = 0
const rows = ref<D.Curve[]>([])
const metricRows = ref<E.Metric[]>([])
const dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const editing = ref(false)
const saving = ref(false)
const form = reactive<D.Curve>({ curveGroupKey: '', category: 'temperature', titleZh: '', titleEn: '', enabled: true, sortOrder: 0, series: [] })
const available = computed(() => metricRows.value.filter(metric => metric.category === form.category && metric.valueType === 'number'))
const metricsByKey = computed(() => new Map(metricRows.value.map(metric => [metric.metricKey, metric])))
function metricLabel(item: D.Series) {
  const metric = metricsByKey.value.get(item.metricKey)
  return (locale.value.startsWith('en') ? metric?.nameEn : metric?.nameZh) || item.metricKey
}
const visibleRows = computed(() => {
  const keyword = submitted.value.keyword.toLowerCase()
  return rows.value.filter(row => !keyword || [row.curveGroupKey, row.titleZh, row.titleEn]
    .some(value => value?.toLowerCase().includes(keyword)))
})
const emptyText = computed(() => loading.value ? t('common.loading') :
  tr(Object.values(submitted.value).some(Boolean) ? 'noMatchingConfigs' : 'noConfigs'))
function search() {
  dialog.value = false
  submitted.value = { ...draft, keyword: draft.keyword.trim() }
  load()
}
function resetFilters() { Object.assign(draft, { category: '', keyword: '' }); search() }
function open(row: D.Curve | undefined, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  if (saving.value || loading.value || failed.value) return
  editing.value = !!row
  for (const key of Object.keys(form)) Reflect.deleteProperty(form, key)
  Object.assign(form, row ?? {
    curveGroupKey: '', category: submitted.value.category || 'temperature', titleZh: '', titleEn: '', enabled: true, sortOrder: 0, series: []
  })
  form.series = form.series.map(item => ({ lineStyle: 'solid', ...item }))
  dialog.value = true
}
async function load() {
  const id = ++generation
  loading.value = true
  failed.value = false
  try {
    const [curveRows, definitions] = await Promise.all([curves({ category: submitted.value.category || undefined }), metrics()])
    if (id !== generation) return
    rows.value = curveRows
    metricRows.value = definitions
  } catch {
    if (id === generation) failed.value = true
  } finally {
    if (id === generation) loading.value = false
  }
}
function beforeClose(done: () => void) { if (!saving.value) done() }
async function save() {
  if (!dialog.value || saving.value) return
  saving.value = true
  try {
    const { curveGroupKey, ...patch } = { ...form, series: form.series.map(item => ({ ...item })) }
    if (editing.value) await updateCurve(curveGroupKey, patch)
    else await createCurve({ curveGroupKey, ...patch })
    await load()
    dialog.value = false
  } finally { saving.value = false }
}
onMounted(load)
onBeforeUnmount(() => { generation++; dialog.value = false })
</script>

<style scoped>
.config-page { display: flex; flex-direction: column; gap: var(--space-lg); min-width: 0; container: observation-config / inline-size; }
.config-page > :deep(.base-card) { height: auto; min-width: 0; }
.config-page :deep(.base-card__header) { flex-wrap: wrap; padding-block: 10px; }
.config-toolbar {
  --config-card-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--config-card-inset)) 16px;
  padding: 0 var(--config-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.config-toolbar :deep(.ant-form-item) { flex: 0 1 180px; min-width: 0; }
.config-toolbar :deep(.config-toolbar__keyword) { flex: 1 1 180px; }
.config-toolbar :deep(.config-toolbar__actions) { flex: 0 1 auto; margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .config-toolbar { --config-card-inset: 18px; }
}
@container observation-config (max-width: 300px) {
  .config-toolbar { --config-card-inset: 8px; }
}
.config-toolbar :deep(.ant-input), .config-toolbar :deep(.ant-select) { width: 100%; }
.config-table { min-width: 0; min-height: 60px; }
.curve-editor-form.dialog-form-grid { grid-template-columns: minmax(0, 1fr); }
.item-list { display: grid; gap: 8px; width: 100%; }
.item-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; min-width: 0; }
.item-row .ant-select { flex: 1 1 220px; min-width: min(100%, 160px); }
.item-row .series-line-style { flex: 0 1 110px; min-width: 110px; }

@container observation-config (max-width: 300px) {
  .config-page :deep(.base-card__header), .config-page :deep(.base-card__body) { padding-inline: 8px; }
  .config-page :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
  .config-page :deep(.base-card__actions) { flex: 1 1 100%; min-width: 0; justify-content: flex-start; }
  .config-page :deep(.table-actions) { max-width: 100%; min-width: 0; justify-content: flex-start; }
  .config-page :deep(.table-actions .action-button) { min-width: 0; max-width: 100%; white-space: normal; overflow-wrap: anywhere; }
}
@media (max-width: 768px) {
  /* 展开侧栏时，为绝对定位的多行顶栏预留空间。 */
  @container observation-config (max-width: 300px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 56px; }
  }
  @container observation-config (max-width: 250px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 108px; }
  }
  @container observation-config (max-width: 200px) {
    .config-page > :deep(.base-card:first-child) { margin-block-start: 160px; }
  }
}
</style>
