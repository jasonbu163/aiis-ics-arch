<!-- 能耗曲线配置工作区，含筛选、列宽及四组字段的编辑弹窗。 -->
<template>
  <BaseCard :title="tr('title')">
    <template #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="loading || !!loadError || saving || groupError || !meters.length" @click="open(undefined, $event)">
          {{ obs('add') }}
        </ActionButton>
      </div>
    </template>
    <a-form class="curve-filters pw-card-tools" @submit.prevent="search" layout="vertical">
      <a-form-item :label="obs('meter')">
        <a-select :placeholder="obs('allConfigs')" v-model:value="draft.meterId" allow-clear show-search option-filter-prop="label">
          <a-select-option v-for="meter in meters" :key="meter.meterId" :value="meter.meterId" :label="name(meter)">{{ name(meter) }}</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item class="curve-filters__keyword" :label="obs('configKeyword')"><a-input v-model:value="draft.keyword" allow-clear /></a-form-item>
      <a-form-item class="curve-filters__actions">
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
    <a-alert v-if="groupError" type="warning" :closable="false" show-icon :message="t('energy.samplingGroups.loadFailed')">
      <template #action>
        <ActionButton size="small" @click="load">{{ obs('retry') }}</ActionButton>
      </template>
    </a-alert>
    <a-alert v-if="loadError" type="error" :closable="false" show-icon :message="obs('loadFailed')">
      <template #action>
        <ActionButton size="small" @click="load">{{ obs('retry') }}</ActionButton>
      </template>
    </a-alert>
    <ClientPaginatedTable v-else :rows="visibleRows" :reset-key="JSON.stringify(submitted)" v-slot="{ pageRows }">
      <a-table ref="tableRef" :key="columns.version.value" row-key="curveGroupKey" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, column.width, { property: column.dataIndex })">
        <a-table-column :min-width="columnsDefinitions.curveGroupKey.minWidth" :title="tr('key')" data-index="curveGroupKey" :width="columns.widths.curveGroupKey" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.titleZh.minWidth" :title="tr('groupTitle')" data-index="titleZh" :width="columnWidth('titleZh')" :resizable="true">
          <template #default="{ record: row }">{{ curveTitle(row, locale) }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.meterId.minWidth" :title="obs('meter')" data-index="meterId" :width="columns.widths.meterId" :resizable="true">
          <template #default="{ record: row }">{{ meterLabel(row.meterId) }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.groupKey.minWidth" :title="obs('group')" data-index="groupKey" :width="columns.widths.groupKey" :resizable="true">
          <template #default="{ record: row }">{{ groupLabel(row.groupKey) }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.series.minWidth" :title="tr('series')" data-index="series" :width="columnWidth('series')" :resizable="true">
          <template #default="{ record: row }">
            <div v-for="item in row.series" :key="item.metricKey">
              {{ metricLabel(row, item.metricKey) }} · {{ tr(item.lineStyle) }}
              <template v-if="!item.enabled"> · {{ tr('inactive') }}</template>
            </div>
          </template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.sortOrder.minWidth" :title="tr('sortOrder')" data-index="sortOrder" :width="columns.widths.sortOrder" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.enabled.minWidth" :title="tr('status')" data-index="enabled" :width="columns.widths.enabled" :resizable="true">
          <template #default="{ record: row }">{{ tr(row.enabled ? 'active' : 'inactive') }}</template>
        </a-table-column>
        <a-table-column :title="obs('actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)">
          <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
            <div class="row-actions">
              <ActionButton variant="row" size="small" :disabled="loading || saving" @click="open(row, $event)">{{ obs('edit') }}</ActionButton>
            </div>
          </div></template>
        </a-table-column>
      </a-table>
    </ClientPaginatedTable>

    <a-modal :title="tr(original ? 'editTitle' : 'addTitle')" class="standard-form-dialog compact-form-dialog" width="min(720px, calc(100vw - 32px))" :open="dialog" :mask-closable="true" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form :disabled="saving" @submit.prevent="save" layout="vertical">
        <a-alert v-if="formIssue" class="curve-form-issue" type="error" :closable="false" show-icon :message="tr(formIssue)" />
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('basic') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="tr('key')"><a-input maxlength="64" :disabled="!!original" v-model:value="form.curveGroupKey" /></a-form-item>
            <a-form-item :label="tr('titleZh')"><a-input maxlength="128" v-model:value="form.titleZh" /></a-form-item>
            <a-form-item :label="tr('titleEn')"><a-input maxlength="128" v-model:value="form.titleEn" /></a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('dataRange') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="obs('meter')">
              <a-select @change="changeMeter" v-model:value="form.meterId" show-search option-filter-prop="label">
                <a-select-option v-for="meter in meters" :key="meter.meterId" :value="meter.meterId" :label="name(meter) === meter.meterId ? meter.meterId : obs('metricOptionLabel', { name: name(meter), key: meter.meterId })">{{ name(meter) === meter.meterId ? meter.meterId : obs('metricOptionLabel', { name: name(meter), key: meter.meterId }) }}</a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item :label="obs('group')">
              <a-select @change="form.series = []" v-model:value="form.groupKey" show-search option-filter-prop="label">
                <a-select-option v-for="group in formGroups" :key="group" :value="group" :label="groupLabel(group)">{{ groupLabel(group) }}</a-select-option>
              </a-select>
            </a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('series') }}</h3>
          <a-alert v-if="original && originalIssue" type="warning" show-icon :closable="false" class="curve-form-issue" :message="tr('repairConfig')" />
          <div class="series-editor">
            <div v-for="(item, index) in form.series" :key="index" class="series-row">
              <a-select :placeholder="obs('selectMetric')" :aria-label="obs('metric')" v-model:value="item.metricKey" show-search option-filter-prop="label">
                <a-select-option v-for="metric in formMetrics" :key="metric.metricKey" :value="metric.metricKey" :label="obs('metricOptionLabel', { name: name(metric), key: metric.metricKey })">{{ obs('metricOptionLabel', { name: name(metric), key: metric.metricKey }) }}</a-select-option>
              </a-select>
              <a-select class="series-style" :aria-label="tr('lineStyle')" v-model:value="item.lineStyle">
                <a-select-option value="solid">{{ tr('solid') }}</a-select-option>
                <a-select-option value="dashed">{{ tr('dashed') }}</a-select-option>
              </a-select>
              <a-switch :aria-label="tr('seriesEnabled')" v-model:checked="item.enabled" />
              <div class="table-actions">
                <ActionButton size="small" :disabled="index === 0" @click="moveSeries(index, -1)">{{ tr('up') }}</ActionButton>
                <ActionButton size="small" :disabled="index === form.series.length - 1" @click="moveSeries(index, 1)">{{ tr('down') }}</ActionButton>
                <ActionButton size="small" @click="form.series.splice(index, 1)">{{ tr('remove') }}</ActionButton>
              </div>
            </div>
            <div>
              <ActionButton size="small" :disabled="!formMetrics.length"
                @click="form.series.push({ metricKey: '', enabled: true, lineStyle: 'solid' })">{{ tr('addSeries') }}</ActionButton>
            </div>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('display') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="tr('sortOrder')">
              <a-input-number :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" :precision="0" v-model:value="form.sortOrder" />
            </a-form-item>
            <a-form-item :label="obs('enabled')"><a-switch v-model:checked="form.enabled" /></a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ obs('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" @click="save">{{ obs('save') }}</ActionButton>
        </div>
      </template>
    </a-modal>
  </BaseCard>
</template>

<script setup>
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
import { createEnergyCurveGroup, energyConfigs, energyCurveGroups, energyMeters, energySamplingGroups, updateEnergyCurveGroup } from '../api/observations'
import { curveIssue, curveTitle } from './energyCurveGroups'

const { t, locale } = useI18n()
const tr = key => t(`energy.curves.${key}`)
const obs = (key, params) => t(`energy.observation.${key}`, params || {})
const name = item => (locale.value.startsWith('en') ? item.nameEn || item.nameZh : item.nameZh || item.nameEn) || item.meterId
const columnsDefinitions = {
  curveGroupKey: { width: 165, minWidth: 120 }, titleZh: { width: 160, minWidth: 110 },
  meterId: { width: 150, minWidth: 100 }, groupKey: { width: 135, minWidth: 100 },
  series: { width: 230, minWidth: 130 }, sortOrder: { width: 90, minWidth: 72 }, enabled: { width: 100, minWidth: 80 }
}
const columns = useTableColumnWidths('energy.curve-groups', columnsDefinitions)
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(
  () => columns.widths, () => actionWidth(1), ['titleZh', 'series']
)
const draft = reactive({ meterId: '', keyword: '' })
const submitted = ref({ ...draft })
const rows = ref([]), meters = ref([]), definitions = ref([])
const groupCatalog = ref([]), groupError = ref(false)
function groupLabel(key) {
  const item = groupCatalog.value.find(row => row.groupKey === key)
  return item ? obs('metricOptionLabel', { name: name(item), key }) : key
}
const loading = ref(true), loadError = ref(false), saving = ref(false), dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const form = reactive({}), original = ref(null), formIssue = ref('')
const meterLabel = id => name(meters.value.find(meter => meter.meterId === id) || { meterId: id })
const availableFor = (meter, group) => definitions.value.filter(item => item.meterId === meter && item.groupKey === group)
const formMetrics = computed(() => availableFor(form.meterId, form.groupKey).filter(item => item.valueType === 'number'))
const formGroups = computed(() => {
  const configured = new Set(definitions.value.filter(item => item.meterId === form.meterId).map(item => item.groupKey))
  const originalKey = original.value?.meterId === form.meterId ? original.value?.groupKey : undefined
  const keys = groupCatalog.value.filter(item =>
    item.groupKey === originalKey || (item.enabled && configured.has(item.groupKey))
  ).map(item => item.groupKey)
  if (originalKey && !keys.includes(originalKey)) keys.push(originalKey)
  return keys
})
const originalIssue = computed(() => curveIssue(original.value.series, availableFor(original.value.meterId, original.value.groupKey)))
const visibleRows = computed(() => {
  const keyword = submitted.value.keyword
  return rows.value.filter(row => !keyword || [row.curveGroupKey, row.titleZh, row.titleEn, row.groupKey,
    meterLabel(row.meterId), ...row.series.flatMap(item => [item.metricKey, metricLabel(row, item.metricKey)])]
    .some(value => value.toLowerCase().includes(keyword)))
})
const emptyText = computed(() => loading.value ? t('common.loading') : !meters.value.length ? obs('noMeters') :
  obs(submitted.value.meterId || submitted.value.keyword ? 'noMatchingConfigs' : 'noConfigs'))
let generation = 0
let alive = true

function resizeColumn(newWidth, oldWidth, column) {
  // 保留弹性列的拖动增量，切换工作区后仍按相同规则分配剩余空间。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
function metricLabel(row, key) {
  const metric = availableFor(row.meterId, row.groupKey).find(item => item.metricKey === key)
  return metric ? obs('metricOptionLabel', { name: name(metric), key }) : key
}
async function load() {
  const request = ++generation
  loading.value = true
  loadError.value = false
  try {
    const [configs, catalog, metrics, groups] = await Promise.all([
      energyCurveGroups({ meterId: submitted.value.meterId || undefined }), energyMeters(), energyConfigs(),
      energySamplingGroups().catch(() => null)
    ])
    if (request !== generation) return
    rows.value = configs
    meters.value = catalog.filter(meter => meter.readRoles.includes('admin'))
    definitions.value = metrics
    groupCatalog.value = groups || []
    groupError.value = groups === null
  } catch {
    if (request === generation) loadError.value = true
  } finally {
    if (request === generation) loading.value = false
  }
}
function search() {
  submitted.value = { meterId: draft.meterId, keyword: draft.keyword.trim().toLowerCase() }
  return load()
}
function resetFilters() {
  Object.assign(draft, { meterId: '', keyword: '' })
  return search()
}
function open(row, event) {
  focus.capture(event?.currentTarget)
  original.value = row || null
  formIssue.value = ''
  const meter = submitted.value.meterId || meters.value[0]?.meterId || ''
  Object.assign(form, row ? { ...row, series: row.series.map(item => ({ ...item })) } : {
    curveGroupKey: '', titleZh: '', titleEn: '', meterId: meter, groupKey: '', sortOrder: 0, enabled: true, series: []
  })
  if (!row) changeMeter()
  dialog.value = true
}
function changeMeter() {
  form.groupKey = formGroups.value[0] || ''
  form.series = []
}
function moveSeries(index, offset) {
  const [item] = form.series.splice(index, 1)
  form.series.splice(index + offset, 0, item)
}
function beforeClose(done) {
  if (!saving.value) done()
}
async function save() {
  if (saving.value || !dialog.value) return
  formIssue.value = !form.curveGroupKey || !form.meterId || !form.groupKey || !Number.isSafeInteger(form.sortOrder) ? 'invalidFields' :
    !form.titleZh.trim() && !form.titleEn.trim() ? 'missingTitle' : curveIssue(form.series, formMetrics.value)
  if (formIssue.value) return
  const { curveGroupKey, ...payload } = form
  saving.value = true
  try {
    if (original.value) {
      const changes = Object.fromEntries(Object.entries(payload).filter(([key, value]) =>
        JSON.stringify(original.value[key]) !== JSON.stringify(value)))
      if (Object.keys(changes).length) await updateEnergyCurveGroup(curveGroupKey, changes)
    } else {
      await createEnergyCurveGroup({ curveGroupKey, ...payload })
    }
    if (alive) {
      await load()
      dialog.value = false
    }
  } catch (error) {
    if (!alive) return
    const reason = error.response?.data?.errorCode
    if (reason === 'equipment_observation.configuration_conflict') formIssue.value = 'conflict'
    else if (reason === 'equipment_observation.sampling_group_unavailable') formIssue.value = 'samplingGroupUnavailable'
    else if (reason === 'equipment_observation.curve_units') formIssue.value = 'mixedUnits'
    else if (reason === 'equipment_observation.curve_items') formIssue.value = 'invalidMetrics'
    else if (reason === 'equipment_observation.invalid_request') formIssue.value = 'invalidFields'
    else formIssue.value = 'saveFailed'
  } finally {
    saving.value = false
  }
}
onMounted(load)
onBeforeUnmount(() => { alive = false; generation++ })
</script>

<style scoped>
.curve-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--space-lg)) var(--space-md);
  padding: 0 var(--space-lg) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.curve-filters :deep(.ant-form-item) { flex: 0 1 180px; min-width: 0; }
.curve-filters :deep(.curve-filters__keyword) { flex: 1 1 180px; }
.curve-filters :deep(.curve-filters__actions) { flex: 0 1 auto; margin-inline-start: auto; }
.curve-filters :deep(.ant-input), .curve-filters :deep(.ant-select) { width: 100%; }
.curve-form-issue { margin-block-end: var(--space-sm); }
.series-editor { display: grid; gap: var(--space-sm); }
.series-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-sm); }
.curve-fields { grid-template-columns: minmax(0, 1fr); }
.series-row .ant-select { flex: 1 1 220px; min-width: min(100%, 160px); }
.series-row .series-style { flex: 0 1 105px; }
.series-row .table-actions { flex-wrap: wrap; }
</style>
