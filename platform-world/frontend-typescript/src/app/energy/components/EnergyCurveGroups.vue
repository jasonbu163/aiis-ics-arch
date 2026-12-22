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
        <a-select :aria-label="obs('meter')" :placeholder="obs('allConfigs')" v-model:value="draft.meterId" allow-clear show-search option-filter-prop="label">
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
      <a-table ref="tableRef" :key="columns.version.value" row-key="curveGroupKey" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
        <a-table-column :min-width="columnsDefinitions.curveGroupKey.minWidth" :title="tr('key')" data-index="curveGroupKey" :width="columns.widths.curveGroupKey" :resizable="true" />
        <a-table-column :min-width="columnsDefinitions.titleZh.minWidth" :title="tr('groupTitle')" data-index="titleZh" :width="columnWidth('titleZh')" :resizable="true">
          <template #default="{ record: row }">{{ curveTitle(row, locale) }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.meterId.minWidth" :title="obs('meter')" data-index="meterId" :width="columns.widths.meterId" :resizable="true">
          <template #default="{ record: row }"><div v-for="id in boundMeters(row)" :key="id">{{ meterLabel(id) }}</div></template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.groupKey.minWidth" :title="obs('group')" data-index="groupKey" :width="columns.widths.groupKey" :resizable="true">
          <template #default="{ record: row }">{{ groupLabel(row.groupKey) }}</template>
        </a-table-column>
        <a-table-column :min-width="columnsDefinitions.series.minWidth" :title="tr('series')" data-index="series" :width="columnWidth('series')" :resizable="true">
          <template #default="{ record: row }">
            <div v-for="item in row.series" :key="bindingKey(item)">
              {{ meterLabel(item.meterId) }} · {{ metricLabel(row, item) }} · {{ tr(item.lineStyle) }}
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

    <a-modal :title="tr(original ? 'editTitle' : 'addTitle')" class="standard-form-dialog compact-form-dialog" width="min(720px, calc(100vw - 32px))" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form ref="errorRoot" :disabled="saving" @submit.prevent="save" layout="vertical">
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('basic') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="tr('key')" v-bind="errorField('key')">
              <template #tooltip><EnergyFieldHelp :label="tr('key')" help-key="curve.key" /></template>
              <a-input :aria-label="tr('key')" v-bind="control('key')" :maxlength="64" :disabled="saving || !!original" v-model:value="form.curveGroupKey" />
            </a-form-item>
            <a-form-item :label="tr('titleZh')" v-bind="errorField('titleZh')">
              <template #tooltip><EnergyFieldHelp :label="tr('titleZh')" help-key="curve.titleZh" /></template>
              <a-input :aria-label="tr('titleZh')" v-bind="control('titleZh')" :maxlength="128" v-model:value="form.titleZh" />
            </a-form-item>
            <a-form-item :label="tr('titleEn')">
              <template #tooltip><EnergyFieldHelp :label="tr('titleEn')" help-key="curve.titleEn" /></template>
              <a-input :aria-label="tr('titleEn')" v-bind="control('titleZh')" :maxlength="128" v-model:value="form.titleEn" />
            </a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('dataRange') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="obs('group')" v-bind="errorField('group')" html-for="energy-curve-sampling-group">
              <template #tooltip><EnergyFieldHelp :label="obs('group')" help-key="curve.group" /></template>
              <a-select id="energy-curve-sampling-group" v-pw-error-control="control('group')" @change="form.series = []" v-model:value="form.groupKey" show-search option-filter-prop="label">
                <a-select-option v-for="group in formGroups" :key="group" :value="group" :label="groupLabel(group)">{{ groupLabel(group) }}</a-select-option>
              </a-select>
            </a-form-item>
          </div>
        </section>
        <section class="dialog-section">
          <div data-pw-error-target="series">
            <h3 class="dialog-section__title" tabindex="-1" data-pw-error-heading v-bind="control('series')">{{ tr('series') }}</h3>
            <p v-if="issueFor('series')" :id="errorId('series')" class="curve-inline-issue">{{ issueFor('series')?.message }}</p>
          </div>
          <a-alert v-if="original && originalIssue" type="warning" show-icon :closable="false" class="curve-form-issue" :message="tr('repairConfig')" />
          <div class="series-editor">
            <div v-for="(item, index) in form.series" :key="rowKey(item)" class="series-row">
              <div class="series-control" :data-pw-error-target="rowKey(item) + '-meter'">
                <label class="series-label" :for="`energy-curve-meter-${index}`">{{ obs('meter') }}</label>
                <a-select :id="`energy-curve-meter-${index}`" v-pw-error-control="control(rowKey(item) + '-meter')" :placeholder="obs('meter')" :aria-label="obs('meter')" v-model:value="item.meterId"
                  @change="item.metricKey = ''" show-search option-filter-prop="label">
                  <a-select-option v-if="item.meterId && !formMeters.includes(item.meterId)" :value="item.meterId" disabled>
                    {{ meterLabel(item.meterId) }}
                  </a-select-option>
                  <a-select-option v-for="id in formMeters" :key="id" :value="id" :label="meterLabel(id)">{{ meterLabel(id) }}</a-select-option>
                </a-select>
                <EnergyFieldHelp class="series-help" :label="obs('meter')" help-key="curve.series.meter" />
                <span v-if="issueFor(rowKey(item) + '-meter')" :id="errorId(rowKey(item) + '-meter')" class="curve-inline-issue">{{ issueFor(rowKey(item) + '-meter').message }}</span>
              </div>
              <div class="series-control" :data-pw-error-target="rowKey(item) + '-metric'">
                <label class="series-label" :for="`energy-curve-metric-${index}`">{{ obs('metric') }}</label>
                <a-select :id="`energy-curve-metric-${index}`" v-pw-error-control="control(rowKey(item) + '-metric')" :placeholder="obs('selectMetric')" :aria-label="obs('metric')" :disabled="saving || !item.meterId" v-model:value="item.metricKey" show-search option-filter-prop="label">
                  <a-select-option v-if="item.metricKey && !formMetrics(item.meterId).some(metric => metric.metricKey === item.metricKey)"
                    :value="item.metricKey" disabled>{{ item.metricKey }}</a-select-option>
                  <a-select-option v-for="metric in formMetrics(item.meterId)" :key="metric.metricKey" :value="metric.metricKey" :label="obs('metricOptionLabel', { name: name(metric), key: metric.metricKey })">{{ obs('metricOptionLabel', { name: name(metric), key: metric.metricKey }) }}</a-select-option>
                </a-select>
                <EnergyFieldHelp class="series-help" :label="obs('metric')" help-key="curve.series.metric" />
                <span v-if="issueFor(rowKey(item) + '-metric')" :id="errorId(rowKey(item) + '-metric')" class="curve-inline-issue">{{ issueFor(rowKey(item) + '-metric').message }}</span>
              </div>
              <div class="series-control series-control--style">
                <label class="series-label" :for="`energy-curve-lineStyle-${index}`">{{ tr('lineStyle') }}</label>
                <a-select :id="`energy-curve-lineStyle-${index}`" class="series-style" :aria-label="tr('lineStyle')" v-model:value="item.lineStyle">
                  <a-select-option value="solid">{{ tr('solid') }}</a-select-option>
                  <a-select-option value="dashed">{{ tr('dashed') }}</a-select-option>
                </a-select>
                <EnergyFieldHelp class="series-help" :label="tr('lineStyle')" help-key="curve.series.lineStyle" />
              </div>
              <div class="series-control--switch">
                <a-switch :aria-label="tr('seriesEnabled')" v-model:checked="item.enabled" />
                <EnergyFieldHelp class="series-help series-help--switch" :label="tr('seriesEnabled')" help-key="curve.series.enabled" />
              </div>
              <div class="table-actions">
                <ActionButton size="small" :disabled="saving || index === 0" @click="moveSeries(index, -1)">{{ tr('up') }}</ActionButton>
                <ActionButton size="small" :disabled="saving || index === form.series.length - 1" @click="moveSeries(index, 1)">{{ tr('down') }}</ActionButton>
                <ActionButton size="small" :disabled="saving" @click="form.series.splice(index, 1)">{{ tr('remove') }}</ActionButton>
              </div>
            </div>
            <div>
              <ActionButton size="small" :disabled="saving || !formMeters.length"
                @click="form.series.push({ meterId: formMeters.length === 1 ? formMeters[0] : '', metricKey: '', enabled: true, lineStyle: 'solid' })">{{ tr('addSeries') }}</ActionButton>
            </div>
          </div>
        </section>
        <section class="dialog-section">
          <h3 class="dialog-section__title">{{ tr('display') }}</h3>
          <div class="dialog-form-grid curve-fields">
            <a-form-item :label="tr('sortOrder')" v-bind="errorField('sortOrder')">
              <template #tooltip><EnergyFieldHelp :label="tr('sortOrder')" help-key="curve.sortOrder" /></template>
              <a-input-number :aria-label="tr('sortOrder')" v-bind="control('sortOrder')" :min="Number.MIN_SAFE_INTEGER" :max="Number.MAX_SAFE_INTEGER" :precision="0" v-model:value="form.sortOrder" />
            </a-form-item>
            <a-form-item :label="obs('enabled')">
              <template #tooltip><EnergyFieldHelp :label="obs('enabled')" help-key="curve.enabled" /></template>
              <a-switch :aria-label="obs('enabled')" v-model:checked="form.enabled" />
            </a-form-item>
          </div>
        </section>
      </a-form>
      <template #footer>
        <PwFormErrorSummary :issues="issues" :message="formIssue ? tr(formIssue) : ''" @locate="locate" />
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ obs('cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" @click="save">{{ obs('save') }}</ActionButton>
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
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { createEnergyCurveGroup, energyConfigs, energyCurveGroups, energyMeters, energySamplingGroups, updateEnergyCurveGroup } from '../api/observations'
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus, vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import { bindingKey, curveIssue, curveIssues, curveTitle } from './energyCurveGroups'

const { t, locale } = useI18n()
const tr = (key: string, params?: Record<string, unknown>) => t(`energy.curves.${key}`, params || {})
const obs = (key: string, params?: Record<string, unknown>) => t(`energy.observation.${key}`, params || {})
const name = (item: { nameEn?: string; nameZh?: string; meterId?: string }) => (locale.value.startsWith('en') ? item.nameEn || item.nameZh : item.nameZh || item.nameEn) || item.meterId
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
const rows = ref<D.Curve[]>([]), meters = ref<D.Meter[]>([]), definitions = ref<D.Metric[]>([])
const groupCatalog = ref<D.Group[]>([]), groupError = ref(false)
function groupLabel(key: string) {
  const item = groupCatalog.value.find(row => row.groupKey === key)
  return item ? obs('metricOptionLabel', { name: name(item), key }) : key
}
const loading = ref(true), loadError = ref(false), saving = ref(false), dialog = ref(false)
const focus = useDialogReturnFocus(() => dialog.value)
const form = reactive<D.Curve>({ curveGroupKey: '', titleZh: '', titleEn: '', groupKey: '', sortOrder: 0, enabled: true, series: [] }), original = ref<D.Curve | null>(null), formIssue = ref('')
const attempted = ref(false)
const groupRejection = ref('')
const seriesRejection = ref('')
watch(() => form.series, () => { seriesRejection.value = '' }, { deep: true })
const rowKeys = new WeakMap<D.Binding, string>()
let nextRowKey = 0
function rowKey(item: D.Binding) {
  if (!rowKeys.has(item)) rowKeys.set(item, `series-${++nextRowKey}`)
  return rowKeys.get(item)
}
const meterLabel = (id: string) => {
  const label = name(meters.value.find(meter => meter.meterId === id) || { meterId: id })
  return label === id ? id : obs('metricOptionLabel', { name: label, key: id })
}
const boundMeters = (row: D.Curve) => [...new Set(row.series.map(item => item.meterId))]
const availableFor = (key: string) => {
  const permitted = new Set(meters.value.map(meter => meter.meterId))
  return definitions.value.filter(item => item.groupKey === key && permitted.has(item.meterId))
}
const formDefinitions = computed(() => availableFor(form.groupKey))
const formMetrics = (id: string) => formDefinitions.value.filter(item => item.meterId === id && item.valueType === 'number')
const formMeters = computed(() => {
  const group = groupCatalog.value.find(item => item.groupKey === form.groupKey)
  const existing = new Set(original.value?.groupKey === form.groupKey ? boundMeters(original.value) : [])
  return [...new Set(formDefinitions.value.filter(item => item.valueType === 'number' &&
    (group?.enabled || existing.has(item.meterId))).map(item => item.meterId))]
})
const formGroups = computed(() => {
  const configured = new Set(definitions.value.filter(item => item.valueType === 'number' &&
    meters.value.some(meter => meter.meterId === item.meterId)).map(item => item.groupKey))
  const originalKey = original.value?.groupKey
  const keys = groupCatalog.value.filter(item =>
    item.groupKey === originalKey || (item.enabled && configured.has(item.groupKey))
  ).map(item => item.groupKey)
  if (originalKey && !keys.includes(originalKey)) keys.push(originalKey)
  return keys
})
const originalIssue = computed(() => original.value &&
  curveIssue(original.value.series, availableFor(original.value.groupKey)))
const visibleRows = computed(() => {
  const keyword = submitted.value.keyword
  return rows.value.filter(row => !keyword || [row.curveGroupKey, row.titleZh, row.titleEn, row.groupKey,
    groupLabel(row.groupKey), ...boundMeters(row).map(meterLabel),
    ...row.series.flatMap(item => [item.metricKey, metricLabel(row, item)])]
    .some(value => value.toLowerCase().includes(keyword)))
})
const emptyText = computed(() => loading.value ? t('common.loading') : !meters.value.length ? obs('noMeters') :
  obs(submitted.value.meterId || submitted.value.keyword ? 'noMatchingConfigs' : 'noConfigs'))
let generation = 0
let alive = true

function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  // 保留弹性列的拖动增量，切换工作区后仍按相同规则分配剩余空间。
  columns.onHeaderDragEnd(columns.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
function metricLabel(row: D.Curve, binding: D.Binding) {
  const metric = availableFor(row.groupKey).find(item => bindingKey(item) === bindingKey(binding))
  return metric ? obs('metricOptionLabel', { name: name(metric), key: binding.metricKey }) : binding.metricKey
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
function open(row: D.Curve | null | undefined, event: MouseEvent | undefined) {
  focus.capture(event?.currentTarget)
  original.value = row || null
  formIssue.value = ''
  attempted.value = false
  groupRejection.value = ''
  seriesRejection.value = ''
  Object.assign(form, row ? { ...row, series: row.series.map(item => ({ ...item })) } : {
    curveGroupKey: '', titleZh: '', titleEn: '', groupKey: formGroups.value[0] || '', sortOrder: 0, enabled: true, series: []
  })
  dialog.value = true
}
function moveSeries(index: number, offset: number) {
  const [item] = form.series.splice(index, 1)
  form.series.splice(index + offset, 0, item)
}
function beforeClose(done: () => void) {
  if (!saving.value) done()
}
const issues = computed(() => {
  if (!attempted.value) return []
  const found = new Map()
  const fail = (key: string, name: string, reason: string) => {
    const previous = found.get(key)
    const message = tr(reason)
    found.set(key, { key, label: name, message: previous ? previous.message + ' · ' + message : message })
  }
  if (!form.curveGroupKey) fail('key', tr('key'), 'keyRequired')
  if (!form.titleZh.trim() && !form.titleEn.trim()) fail('titleZh', tr('titleZh') + ' / ' + tr('titleEn'), 'missingTitle')
  if (!form.groupKey) fail('group', obs('group'), 'groupRequired')
  else if (form.groupKey === groupRejection.value) fail('group', obs('group'), 'samplingGroupUnavailable')
  const problems = curveIssues(form.series, formDefinitions.value)
  if (problems.some(problem => problem.reason === 'requiresEnabled')) fail('series', tr('series'), 'requiresEnabled')
  if (seriesRejection.value) fail('series', tr('series'), seriesRejection.value)
  form.series.forEach((item, index: number) => {
    for (const { reason } of problems.filter(problem => problem.index === index)) {
      const control = item.meterId ? 'metric' : 'meter'
      fail(rowKey(item) + '-' + control, tr('seriesRow', { row: index + 1, field: obs(control) }), reason)
    }
  })
  if (!Number.isSafeInteger(form.sortOrder)) fail('sortOrder', tr('sortOrder'), 'orderRequired')
  return [...found.values()]
})
const issueFor = (key: string) => issues.value.find(issue => issue.key === key)
const { errorRoot, errorId, field: errorField, control, locate } = usePwFormErrorFocus(issues)

async function save() {
  if (saving.value || !dialog.value) return
  formIssue.value = ''
  groupRejection.value = ''
  seriesRejection.value = ''
  attempted.value = true
  if (issues.value.length) {
    await locate()
    return
  }
  const { curveGroupKey, ...payload } = form
  const submittedSeries = JSON.stringify(payload.series)
  saving.value = true
  try {
    if (original.value) {
      const changes = Object.fromEntries(Object.entries(payload).filter(([key, value]) =>
        JSON.stringify(Reflect.get(original.value ?? {}, key)) !== JSON.stringify(value)))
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
    const reason = apiFailure(error).response?.data?.errorCode
    if (reason === 'equipment_observation.configuration_conflict') formIssue.value = 'conflict'
    else if (reason === 'equipment_observation.sampling_group_unavailable' && form.groupKey === payload.groupKey) {
      groupRejection.value = payload.groupKey
      saving.value = false
      await locate('group')
    } else {
      const seriesCodes: Record<string, string> = {
        'equipment_observation.curve_units': 'mixedUnits',
        'equipment_observation.curve_measurement_modes': 'mixedModes',
        'equipment_observation.curve_items': 'invalidMetrics'
      }
      if (reason && Object.hasOwn(seriesCodes, reason) && submittedSeries === JSON.stringify(form.series)) {
        seriesRejection.value = seriesCodes[reason]
        saving.value = false
        await locate('series')
      } else {
        formIssue.value = reason === 'equipment_observation.invalid_request' ? 'invalidFields' : 'saveFailed'
      }
    }
  } finally {
    saving.value = false
  }
}
onMounted(load)
onBeforeUnmount(() => { alive = false; generation++ })
</script>

<style scoped>
.curve-inline-issue {
  color: color-mix(in srgb, var(--danger) 78%, var(--text-primary));
  overflow-wrap: anywhere;
}
.series-control .curve-inline-issue { grid-column: 1 / -1; }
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
.series-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.series-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-sm); }
.curve-fields { grid-template-columns: minmax(0, 1fr); }
.series-control, .series-control--switch { position: relative; }
.series-control { flex: 1 1 220px; min-width: min(100%, 160px); }
.series-control .ant-select { display: flex; width: 100%; }
.series-control--style { flex: 0 1 105px; }
.series-control--switch { display: flex; }
/* 曲线行的标签原本只供辅助技术读取，帮助图标贴在控件边缘以保留行尺寸。 */
.series-row :deep(.series-help) {
  position: absolute;
  inset-block-start: -7px;
  inset-inline-end: 24px;
  z-index: 1;
  margin: 0;
  background: var(--bg-dialog);
}
.series-row :deep(.series-help--switch) { inset-inline-end: -3px; }
.series-row .table-actions { flex-wrap: wrap; }
</style>
