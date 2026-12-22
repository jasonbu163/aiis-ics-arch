<!-- 管理员按表计配置指标并只标注不可改写的能耗样本。 -->
<template>
  <BaseCard v-bind="cardProps">
    <template v-if="kind === 'config'" #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="!meters.length || !enabledGroups.length || saving || loading || failed" @click="openConfig(undefined, $event)">{{ tr('add') }}</ActionButton>
      </div>
    </template>
    <a-form v-if="kind === 'config'" class="config-toolbar pw-card-tools" @submit.prevent="searchConfig" layout="vertical">
      <a-form-item :label="t('energy.observation.meter')">
        <a-select :placeholder="tr('allConfigs')" v-model:value="draft.meter" allow-clear>
          <a-select-option v-for="item in meters" :key="item.meterId" :value="item.meterId">{{ meterLabel(item.meterId) }}</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item :label="tr('group')"><a-input v-model:value="draft.group" allow-clear /></a-form-item>
      <div class="config-toolbar__tail">
        <a-form-item :label="tr('configKeyword')"><a-input v-model:value="draft.keyword" allow-clear /></a-form-item>
        <a-form-item class="config-toolbar__actions">
          <div class="table-actions">
            <ActionButton variant="primary" html-type="submit">{{ tr('search') }}</ActionButton>
            <ActionButton @click="resetConfigFilters">{{ t('common.reset') }}</ActionButton>
          </div>
        </a-form-item>
      </div>
    </a-form>
    <form v-else class="config-toolbar sample-toolbar pw-card-tools" @submit.prevent="searchSamples">
      <label class="pw-card-tool-field">
        <span class="pw-card-tool-label">{{ t('energy.observation.meter') }}</span>
        <a-select :disabled="saving || !meters.length" :placeholder="tr('allConfigs')" v-model:value="sampleFilters.meter" allow-clear>
          <a-select-option v-for="item in meters" :key="item.meterId" :value="item.meterId">{{ meterLabel(item.meterId) }}</a-select-option>
        </a-select>
      </label>
      <label class="pw-card-tool-field">
        <span class="pw-card-tool-label">{{ tr('group') }}</span>
        <a-input :disabled="saving || !meters.length" v-model:value="sampleFilters.group" allow-clear />
      </label>
      <div class="sample-filter-actions pw-card-tool-field">
        <div class="table-actions">
          <ActionButton variant="primary" native-type="submit" :disabled="saving || !meters.length">{{ tr('search') }}</ActionButton>
          <ActionButton :disabled="saving || !meters.length" @click="resetSamples">{{ t('common.reset') }}</ActionButton>
        </div>
      </div>
    </form>
    <div class="pw-list-toolbar">
      <a-tooltip placement="top" :title="tr('resetWidths')">
        <ActionButton size="small" @click="widths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
      </a-tooltip>
    </div>
    <a-alert v-if="failed" type="error" show-icon :closable="false" :message="t('energy.observation.loadFailed')">
      <template #action>
        <ActionButton v-if="loadedSelection !== selection()" @click="isConfig ? loadConfig() : load()">{{ tr('retry') }}</ActionButton>
      </template>
    </a-alert>
    <a-alert v-if="isConfig && groupError" type="warning" :closable="false" show-icon :message="t('energy.samplingGroups.loadFailed')">
      <template #action>
        <ActionButton size="small" @click="loadConfig()">{{ tr('retry') }}</ActionButton>
      </template>
    </a-alert>
    <a-alert v-if="kind === 'config' && !failed && !loading && !meters.length" type="info" :closable="false" :message="t('energy.observation.noMeters')" />
    <template v-if="kind === 'config'">
      <ClientPaginatedTable v-if="!failed" :rows="filteredConfigs" :reset-key="JSON.stringify(submitted)" v-slot="{ pageRows }">
        <a-table ref="tableRef" :key="widths.version.value" :data-source="pageRows" bordered :locale="{ emptyText: emptyText }" :scroll="{ x: tableWidth }" :loading="loading" :pagination="false" @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
          <a-table-column :min-width="configColumns.meterId.minWidth" :title="t('energy.observation.meter')" data-index="meterId" :width="widths.widths.meterId" :resizable="true">
            <template #default="{ record: row }">{{ meterLabel(row.meterId) }}</template>
          </a-table-column>
          <a-table-column :min-width="configColumns.groupKey.minWidth" :title="t('energy.observation.group')" data-index="groupKey" :width="widths.widths.groupKey" :resizable="true">
            <template #default="{ record: row }">{{ groupLabel(row.groupKey) }}</template>
          </a-table-column>
          <a-table-column :min-width="configColumns.metricKey.minWidth" :title="t('energy.observation.key')" data-index="metricKey" :width="columnWidth('metricKey')" :resizable="true" />
          <a-table-column :min-width="configColumns.nameZh.minWidth" :title="tr(locale.startsWith('en') ? 'nameEn' : 'nameZh')" data-index="nameZh" :width="columnWidth('nameZh')" :resizable="true">
            <template #default="{ record: row }">{{ locale.startsWith('en') ? row.nameEn : row.nameZh }}</template>
          </a-table-column>
          <a-table-column :min-width="configColumns.measurementMode.minWidth" :title="t('energy.observation.measurementMode')" data-index="measurementMode" :width="widths.widths.measurementMode" :resizable="true"><template #default="{ record: row }">{{ t(`energy.observation.mode.${row.measurementMode}`) }}</template></a-table-column>
          <a-table-column :min-width="configColumns.unit.minWidth" :title="t('energy.observation.unit')" data-index="unit" :width="widths.widths.unit" :resizable="true" />
          <a-table-column :min-width="configColumns.enabled.minWidth" :title="tr('enabled')" data-index="enabled" :width="widths.widths.enabled" :resizable="true">
            <template #default="{ record: row }">{{ tr(row.enabled ? 'yes' : 'no') }}</template>
          </a-table-column>
          <a-table-column :title="t('energy.observation.actions')" fixed="right" align="right" class-name="pw-action-column" :width="actionWidth(1)"><template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell"><div class="row-actions">
            <ActionButton size="small" variant="row" :disabled="saving" @click="openConfig(row, $event)">{{ t('energy.observation.edit') }}</ActionButton>
          </div></div></template></a-table-column>
        </a-table>
      </ClientPaginatedTable>
    </template>
    <a-table ref="tableRef" v-else-if="!failed || loadedSelection === selection()" :key="widths.version.value" :data-source="samples" row-key="id" bordered
      :loading="{ spinning: loading, tip: t('common.loading') }" :scroll="{ x: tableWidth }" :pagination="false"
      @resize-column="(width, column) => resizeColumn(width, Number(column.width), { property: String(column.dataIndex) })">
      <template #emptyText>
        <span v-if="!loading" class="sample-result-status" role="status">{{ tr(meters.length ? 'noMatchingSamples' : 'noMeters') }}</span>
      </template>
      <a-table-column :min-width="dataColumns.id.minWidth" :title="t('energy.observation.recordId')" data-index="id" :width="widths.widths.id" :resizable="true" />
      <a-table-column :min-width="dataColumns.meterId.minWidth" :title="t('energy.observation.meter')" data-index="meterId" :width="columnWidth('meterId')" :resizable="true">
        <template #default="{ record: row }">{{ meterLabel(row.meterId) }}</template>
      </a-table-column>
      <a-table-column :min-width="dataColumns.groupKey.minWidth" :title="t('energy.observation.group')" data-index="groupKey" :width="columnWidth('groupKey')" :resizable="true" />
      <a-table-column :min-width="dataColumns.observedAt.minWidth" :title="t('energy.observation.sampledAt')" data-index="observedAt" :width="widths.widths.observedAt" :resizable="true"><template #default="{ record: row }">{{ formatShanghaiDateTime(row.observedAt) }}</template></a-table-column>
      <a-table-column :min-width="dataColumns.quality.minWidth" :title="t('energy.observation.quality')" data-index="quality" :width="widths.widths.quality" :resizable="true"><template #default="{ record: row }">{{ qualityLabel(row.quality) }}</template></a-table-column>
      <a-table-column :min-width="dataColumns.reviewMark.minWidth" :title="tr('reviewMark')" data-index="reviewMark" :width="widths.widths.reviewMark" :resizable="true">
        <template #default="{ record: row }">{{ row.reviewMark ? tr(row.reviewMark) : '—' }}</template>
      </a-table-column>
      <a-table-column v-for="field in visibleColumns" :key="fieldKey(field)" :min-width="metricColumnDefaults.minWidth" :title="metricTitle(field)" :data-index="fieldKey(field)" :width="widths.widths[fieldKey(field)]" :resizable="true">
        <template #default="{ record: row }">{{ metricValue(row, field) }}</template>
      </a-table-column>
      <a-table-column :title="t('energy.observation.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(2)"><template #default="{ record: row }"><div v-measure-action="2" class="pw-action-cell"><div class="row-actions">
        <ActionButton size="small" variant="secondary" :disabled="saving" @click="openSample(row, $event)">{{ tr('detail') }}</ActionButton>
      </div></div></template></a-table-column>
    </a-table>
    <PwPagination v-if="!isConfig && !failed" :current-page="page" :page-size="pageSize" :disabled="saving || loading" :page-sizes="[10, 20, 50, 100]" :total="total" @update:current-page="changePage" @update:page-size="changePageSize" :show-size-changer="true" :show-quick-jumper="false" />
    <a-modal :title="tr(isConfig ? (editing ? 'edit' : 'add') : 'detail')" class="standard-form-dialog compact-form-dialog" width="min(680px, 94vw)" :open="dialog" :mask-closable="!saving" :keyboard="!saving" :closable="false" centered @cancel="beforeClose(() => { dialog = false })" :focus-trigger-after-close="false" :after-close="focus.restore">
      <a-form v-if="kind === 'config'" ref="errorRoot" :disabled="saving" class="dialog-form-grid" layout="vertical">
        <a-form-item :label="t('energy.observation.meter')" v-bind="errorField('meterId')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.meter')" help-key="metric.meter" /></template>
          <a-select :disabled="saving || editing" :placeholder="t('energy.observation.selectMeter')" v-model:value="form.meterId" v-pw-error-control="control('meterId')">
            <a-select-option v-for="item in meters" :key="item.meterId" :value="item.meterId">{{ meterLabel(item.meterId) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="tr('group')" v-bind="errorField('groupKey')">
          <template #tooltip><EnergyFieldHelp :label="tr('group')" help-key="metric.group" /></template>
          <a-input v-if="editing" disabled :value="groupLabel(form.groupKey ?? '')" />
          <a-select v-else v-model:value="form.groupKey" v-pw-error-control="control('groupKey')" show-search option-filter-prop="label">
            <a-select-option v-for="item in enabledGroups" :key="item.groupKey" :value="item.groupKey" :label="groupLabel(item.groupKey)">{{ groupLabel(item.groupKey) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="t('energy.observation.key')" v-bind="errorField('metricKey')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.key')" help-key="metric.key" /></template>
          <a-input :disabled="saving || editing" v-model:value="form.metricKey" v-bind="control('metricKey')" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.slot')" v-bind="errorField('slotNo')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.slot')" help-key="metric.slot" /></template>
          <a-input-number :min="1" :max="100" :disabled="saving || (editing && !!form.firstUsedAt)" v-model:value="form.slotNo" v-bind="control('slotNo')" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.nameZh')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.nameZh')" help-key="metric.nameZh" /></template>
          <a-input v-model:value="form.nameZh" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.nameEn')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.nameEn')" help-key="metric.nameEn" /></template>
          <a-input v-model:value="form.nameEn" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.quantityKey')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.quantityKey')" help-key="metric.quantityKey" /></template>
          <a-input v-model:value="form.quantityKey" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.measurementMode')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.measurementMode')" help-key="metric.measurementMode" /></template>
          <a-select v-model:value="form.measurementMode">
            <a-select-option v-for="mode in modes" :key="mode" :value="mode">{{ t(`energy.observation.mode.${mode}`) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="t('energy.observation.unit')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.unit')" help-key="metric.unit" /></template>
          <a-input v-model:value="form.unit" allow-clear />
        </a-form-item>
        <a-form-item :label="t('energy.observation.decimals')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.decimals')" help-key="metric.decimals" /></template>
          <a-input-number :min="0" :max="12" v-model:value="form.decimals" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.enabled')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.enabled')" help-key="metric.enabled" /></template>
          <a-switch v-model:checked="form.enabled" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.columnVisible')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.columnVisible')" help-key="metric.columnVisible" /></template>
          <a-switch v-model:checked="form.listVisible" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.columnOrder')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.columnOrder')" help-key="metric.columnOrder" /></template>
          <a-input-number :min="0" :max="2147483647" v-model:value="form.listOrder" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.continuityConfirmed')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.continuityConfirmed')" help-key="metric.continuityConfirmed" /></template>
          <a-switch v-model:checked="form.rules.continuityConfirmed" />
        </a-form-item>
        <a-form-item :label="t('energy.observation.maxGapSeconds')">
          <template #tooltip><EnergyFieldHelp :label="t('energy.observation.maxGapSeconds')" help-key="metric.maxGapSeconds" /></template>
          <a-input-number :min="1" v-model:value="form.rules.maxGapSeconds" />
        </a-form-item>
      </a-form>
      <section v-else-if="sampleDetail" class="dialog-section">
        <a-descriptions :title="tr('recordOverview')" :column="2" bordered>
          <a-descriptions-item :label="tr('recordId')">{{ sampleDetail.id }}</a-descriptions-item>
          <a-descriptions-item :label="t('energy.observation.meter')">{{ meterLabel(sampleDetail.meterId) }}</a-descriptions-item>
          <a-descriptions-item :label="tr('group')">{{ sampleDetail.groupKey }}</a-descriptions-item>
          <a-descriptions-item :label="tr('sampledAt')">{{ formatShanghaiDateTime(sampleDetail.observedAt) }}</a-descriptions-item>
          <a-descriptions-item :label="tr('quality')">{{ qualityLabel(sampleDetail.quality) }}</a-descriptions-item>
        </a-descriptions>
        <div class="sample-values-heading pw-list-toolbar">
          <h3 class="dialog-section__title pw-list-toolbar__start">{{ tr('sampleValues') }}</h3>
          <a-tooltip placement="top" :title="tr('resetWidths')">
            <ActionButton size="small" @click="detailWidths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
          </a-tooltip>
        </div>
        <a-table :key="detailWidths.version.value" :data-source="sampleDetail.values" bordered :scroll="{ x: 'max-content' }" :pagination="false" @resize-column="(width, column) => detailWidths.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :width="detailWidths.widths.metricKey" :min-width="130" :title="tr('key')" data-index="metricKey" :resizable="true" />
          <a-table-column :min-width="detailWidthsDefinitions.value.minWidth" :title="tr('value')" data-index="value" :width="detailWidths.widths.value" :resizable="true">
            <template #default="{ record: row }">{{ String(row.value) }}</template>
          </a-table-column>
        </a-table>
      </section>
      <section v-if="!isConfig" class="dialog-section">
        <h3 class="dialog-section__title">{{ tr('managementRecord') }}</h3>
        <a-form :disabled="saving" class="dialog-form-grid" layout="vertical">
          <a-form-item :label="t('energy.observation.remark')"><a-textarea v-model:value="form.remark" /></a-form-item>
          <a-form-item :label="t('energy.observation.reviewMark')"><a-select v-model:value="form.reviewMark" allow-clear>
            <a-select-option value="abnormal">{{ t('energy.observation.abnormal') }}</a-select-option><a-select-option value="reviewed">{{ t('energy.observation.reviewed') }}</a-select-option>
          </a-select></a-form-item>
        </a-form>
      </section>
      <template #footer>
        <PwFormErrorSummary :issues="issues" :message="saveError ? tr(saveError) : ''" @locate="locate" />
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('energy.observation.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="isConfig && (!form.meterId || !form.groupKey)" @click="save">{{ t('energy.observation.save') }}</ActionButton>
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
import PwFormErrorSummary from '@/components/common/PwFormErrorSummary.vue'
import { usePwFormErrorFocus, vPwErrorControl } from '@/components/common/usePwFormErrorFocus'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { useFittedTableColumns } from '@/utils/useFittedTableColumns'
import { formatShanghaiDateTime } from '@/utils/date'
import { energyOptions, energyConfigs, energySamplingGroups, createEnergyConfig, updateEnergyConfig, energyAdminSamples, updateEnergySample } from '../api/observations'
const props = defineProps({ kind: { type: String, required: true } })
const { t, locale } = useI18n()
const tr = (key: string) => t(`energy.observation.${key}`)
const isConfig = props.kind === 'config'
const cardProps = computed(() => isConfig ? { title: t('energy.observation.energyConfig') }
  : { title: t('energy.observation.energyRecords'), class: 'energy-sample-card' })
const modes = ['cumulative', 'interval', 'instantaneous']
const baseColumns = {
  id: { width: 100, minWidth: 80 }, groupKey: { width: 140, minWidth: 110 }, metricKey: { width: 180, minWidth: 140 },
  nameZh: { width: 180, minWidth: 130 }, measurementMode: { width: 140, minWidth: 120 }, unit: { width: 100, minWidth: 80 },
  observedAt: { width: 190, minWidth: 170 }, quality: { width: 120, minWidth: 100 }
}
const sampleColumns = { meterId: { width: 172, minWidth: 140 }, reviewMark: { width: 115, minWidth: 105 } }
const tableId = `observation.energy.${props.kind}`
const configColumns = {
  meterId: { width: 210, minWidth: 160 }, groupKey: baseColumns.groupKey,
  metricKey: baseColumns.metricKey, nameZh: baseColumns.nameZh,
  measurementMode: baseColumns.measurementMode, unit: baseColumns.unit,
  enabled: { width: 100, minWidth: 100 }
}
const dataColumns = { ...baseColumns, ...sampleColumns }
const metricColumnDefaults = { width: 160, minWidth: 120 }
const widths = shallowRef(useTableColumnWidths(isConfig ? tableId : `${tableId}.all`, isConfig ? configColumns : dataColumns))
function resizeColumn(newWidth: number, oldWidth: number, column: { property: string; width?: number }) {
  const tableWidths = widths.value
  // 保存拖动偏移，表格继续按可用宽度分配剩余空间。
  tableWidths.onHeaderDragEnd(tableWidths.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
const detailWidthsDefinitions = {
  metricKey: { width: 180, minWidth: 130 }, value: { width: 120, minWidth: 100, flexible: true }
}
const detailWidths = useTableColumnWidths('observation.energy.detail', detailWidthsDefinitions)
const meter = ref(''), group = ref(''), meters = ref<D.Meter[]>([]), configs = ref<D.Metric[]>([]), samples = ref<D.Sample[]>([])
const page = ref(1), total = ref(0), failed = ref(false), dialog = ref(false), saving = ref(false), editing = ref(false), loading = ref(!isConfig)
const focus = useDialogReturnFocus(() => dialog.value)
const pageSize = ref(20)
const groupCatalog = ref<D.Group[]>([]), groupError = ref(false)
const enabledGroups = computed(() => groupCatalog.value.filter(item => item.enabled))
function groupLabel(key: string) {
  const item = groupCatalog.value.find(row => row.groupKey === key)
  return item ? t('energy.observation.metricOptionLabel', { name: locale.value.startsWith('en') ? item.nameEn : item.nameZh, key }) : key
}
const form = reactive<Partial<D.Metric> & { rules: D.Metric['rules']; remark?: string; reviewMark?: '' | 'reviewed' | 'abnormal' }>({ rules: {} })
const sampleFilters = reactive({ meter: '', group: '' })
const sampleDetail = ref<D.Sample | null>(null)
const blankFilters = () => ({ meter: '', group: '', keyword: '' })
const draft = reactive(blankFilters())
const submitted = ref(blankFilters())
const filteredConfigs = computed(() => {
  const needle = submitted.value.keyword.toLowerCase()
  return configs.value.filter(row => !needle || [row.metricKey, row.nameZh, row.nameEn]
    .some(value => value?.toLowerCase().includes(needle)))
})
const metersById = computed(() => new Map(meters.value.map(item => [item.meterId, item])))
const emptyText = computed(() => loading.value ? t('common.loading') :
  tr(Object.values(submitted.value).some(Boolean) ? 'noMatchingConfigs' : 'noConfigs'))
function meterLabel(id: string) {
  const meter = metersById.value.get(id)
  const name = locale.value.startsWith('en') ? meter?.nameEn : meter?.nameZh
  return name && name !== id ? `${name} (${id})` : id
}
function searchConfig() {
  submitted.value = { ...draft, group: draft.group.trim(), keyword: draft.keyword.trim() }
  return loadConfig()
}
function resetConfigFilters() { Object.assign(draft, blankFilters()); return searchConfig() }
let alive = true
let generation = 0, loadedSelection: string | null = null, editSelection: string | null = null, editTarget: Pick<D.Metric, "meterId" | "groupKey" | "metricKey"> | { id: string } | null = null
function selection() {
  return JSON.stringify(isConfig ? submitted.value : [meter.value, group.value, page.value, pageSize.value])
}
function invalidate(current: unknown[], previous?: unknown[]) {
  generation++; loadedSelection = null; editSelection = null; editTarget = null
  configs.value = []; samples.value = []; failed.value = false; loading.value = false; dialog.value = false
  if (!previous || current[0] !== previous[0] || current[1] !== previous[1]) total.value = 0
}
const visibleColumns = computed(() => configs.value.filter(field => field.listVisible).sort((a, b) =>
  (a.listOrder ?? Infinity) - (b.listOrder ?? Infinity) || a.groupKey.localeCompare(b.groupKey) ||
  a.slotNo - b.slotNo || a.metricKey.localeCompare(b.metricKey)))
const { tableRef, tableWidth, columnWidth } = useFittedTableColumns(() => {
  if (isConfig) return widths.value.widths
  const keys = ['id', 'meterId', 'groupKey', 'observedAt', 'quality', 'reviewMark', ...visibleColumns.value.map(fieldKey)]
  return Object.fromEntries(keys.map(key => [key, widths.value.widths[key]]))
}, () => actionWidth(isConfig ? 1 : 2), isConfig ? ['nameZh', 'metricKey'] : ['meterId', 'groupKey'])
function fieldKey(field: D.Metric) {
  const { meterId, groupKey, metricKey } = field
  return meter.value ? `metric:${groupKey}:${metricKey}` : `metric:${JSON.stringify([meterId, groupKey, metricKey])}`
}
function metricTitle(field: D.Metric) {
  const name = locale.value.startsWith('en') ? field.nameEn : field.nameZh
  const title = field.unit ? `${name} (${field.unit})` : name
  return !meter.value && meters.value.length > 1 ? `${title} · ${field.meterId}` : title
}
function metricValue(row: D.Sample, field: D.Metric) {
  if (row.meterId !== field.meterId || row.groupKey !== field.groupKey) return '—'
  const item = row.values.find(value => value.metricKey === field.metricKey)
  return item ? String(item.value) : '—'
}
function qualityLabel(value: 'good' | 'bad' | 'unknown') { return t({ good: 'energy.observation.qualityGood', bad: 'energy.observation.qualityBad', unknown: 'energy.observation.qualityUnknown' }[value] || 'energy.observation.qualityUnknown') }
function assign(value: object) { for (const key of Object.keys(form)) Reflect.deleteProperty(form, key); Object.assign(form, value) }
const saveError = ref('')
const rejectedConfig = ref<{ key: 'groupKey'; name: string; reason: string; value?: string } | null>(null)
const issues = computed(() => {
  if (!isConfig) return []
  const result: { key: string; label: string; message: string }[] = []
  const fail = (key: string, name: string, reason: string) => result.push({ key, label: tr(name), message: tr(reason) })
  if (!metersById.value.has(editTarget && 'meterId' in editTarget ? editTarget.meterId : form.meterId ?? '')) fail('meterId', 'meter', 'selectMeter')
  if (!form.groupKey) fail('groupKey', 'group', 'selectGroup')
  const rejected = rejectedConfig.value
  if (rejected && form[rejected.key] === rejected.value) fail(rejected.key, rejected.name, rejected.reason)
  return result
})
const { errorRoot, field: errorField, control, locate } = usePwFormErrorFocus(issues)
function openConfig(row: D.Metric | null | undefined, event: MouseEvent | undefined) {
  if (!meters.value.length || failed.value || loadedSelection !== selection() || saving.value ||
      (row && (!filteredConfigs.value.includes(row) || !metersById.value.has(row.meterId)))) return
  focus.capture(event?.currentTarget)
  saveError.value = ''
  rejectedConfig.value = null
  editing.value = !!row
  editSelection = selection()
  editTarget = row ? { meterId: row.meterId, groupKey: row.groupKey, metricKey: row.metricKey } : null
  assign(row ? { ...row, rules: { ...row.rules } } : { meterId: submitted.value.meter || '', groupKey: enabledGroups.value.find(item => item.groupKey === submitted.value.group)?.groupKey || '', metricKey: '', slotNo: 1,
    nameZh: '', nameEn: '', valueType: 'number', quantityKey: '', measurementMode: 'cumulative', unit: null, decimals: null,
    enabled: true, listVisible: false, listOrder: null, rules: {} })
  dialog.value = true
}
function searchSamples() {
  meter.value = sampleFilters.meter || ''
  group.value = sampleFilters.group.trim()
  page.value = 1
  return load()
}
function resetSamples() {
  Object.assign(sampleFilters, { meter: '', group: '' })
  return searchSamples()
}
function changePage(nextPage: number) {
  if (nextPage === page.value) return
  page.value = nextPage
  return load()
}
function changePageSize(size: number) {
  if (size === pageSize.value) return
  pageSize.value = size
  page.value = 1
  return load()
}
function openSample(row: D.Sample, event: MouseEvent | undefined) {
  if (loadedSelection !== selection() || saving.value || !samples.value.includes(row)) return
  focus.capture(event?.currentTarget)
  saveError.value = ''
  sampleDetail.value = row
  editSelection = selection(); editTarget = { id: row.id }
  assign({ id: row.id, remark: row.remark || '', reviewMark: row.reviewMark || '' }); dialog.value = true
}
async function loadConfig(closeEditor = true) {
  const request = ++generation, selected = selection()
  loadedSelection = null; editSelection = null; editTarget = null
  if (closeEditor) dialog.value = false
  configs.value = []; failed.value = false; loading.value = true
  const current = () => request === generation && selected === selection()
  try {
    const { meter, group } = submitted.value
    const [options, fields, groups] = await Promise.all([
      energyOptions(),
      energyConfigs({ meterId: meter || undefined, groupKey: group || undefined }),
      energySamplingGroups().catch(() => null)
    ])
    if (!current()) return
    meters.value = options
    configs.value = fields
    groupCatalog.value = groups || []
    groupError.value = groups === null
    loadedSelection = selected
  } catch {
    if (current()) failed.value = true
  } finally {
    if (current()) loading.value = false
  }
}
async function load(closeEditor = true) {
  const request = ++generation, selected = selection()
  loadedSelection = null; editSelection = null; editTarget = null
  if (closeEditor) {
    dialog.value = false
    configs.value = []
    samples.value = []
  }
  failed.value = false; loading.value = true
  const current = () => request === generation && selected === selection()
  try {
    if (!meters.value.length) {
      const options = await energyOptions()
      if (!current()) return
      meters.value = options
      if (!options.length) { total.value = 0; return }
    }
    const params = { meterId: meter.value || undefined, groupKey: group.value || undefined }
    const fields = await energyConfigs(params)
    if (!current()) return
    const data = await energyAdminSamples({ ...params, page: page.value, pageSize: pageSize.value })
    if (!current()) return
    samples.value = data.items; total.value = data.total
    const columnWidths = Object.fromEntries(fields.map(field => [fieldKey(field), metricColumnDefaults]))
    widths.value = useTableColumnWidths(meter.value ? tableId : `${tableId}.all`, { ...dataColumns, ...columnWidths })
    configs.value = fields; loadedSelection = selected
  } catch { if (current()) failed.value = true }
  finally { if (current()) loading.value = false }
}
function beforeClose(done: () => void) { if (!saving.value) done() }
async function save() {
  if (!dialog.value || saving.value || !editSelection || editSelection !== selection()) return
  if (isConfig && !metersById.value.has(editTarget && 'meterId' in editTarget ? editTarget.meterId : form.meterId ?? '')) return
  saveError.value = ''
  rejectedConfig.value = null
  const submittedGroup = form.groupKey
  const selected = editSelection, target = editTarget, isEditing = editing.value, request = generation
  saving.value = true
  try {
    if (props.kind === 'config') {
      const { meterId, groupKey, metricKey, firstUsedAt, ...fields } = form
      const payload: D.MetricPatch = { ...fields, unit: form.unit || null, rules: { ...form.rules } }
      if (payload.rules && payload.rules.maxGapSeconds == null) delete payload.rules.maxGapSeconds
      if (isEditing) {
        if (!target || !('meterId' in target)) return
        await updateEnergyConfig(target.meterId, target.groupKey, target.metricKey, payload)
      } else {
        const { slotNo, nameZh, nameEn, valueType, quantityKey, measurementMode, enabled } = fields
        if (meterId == null || groupKey == null || metricKey == null || slotNo == null || nameZh == null ||
          nameEn == null || valueType == null || quantityKey == null || measurementMode == null || enabled == null) {
          throw new Error('Incomplete metric configuration')
        }
        await createEnergyConfig({ ...payload, meterId, groupKey, metricKey, slotNo, nameZh, nameEn,
          valueType, quantityKey, measurementMode, enabled })
      }
    } else if (target && 'id' in target) await updateEnergySample(target.id, { remark: form.remark || null, reviewMark: form.reviewMark || null })
    if (alive && editSelection === selected && selection() === selected && dialog.value) {
      await (isConfig ? loadConfig(false) : load(false))
      if (alive && selection() === selected) dialog.value = false
    }
  } catch (error) {
    if (!alive || !dialog.value || editSelection !== selected || selection() !== selected || request !== generation) return
    const code = apiFailure(error).response?.data?.errorCode
    if (isConfig && !isEditing && form.groupKey === submittedGroup && code === 'equipment_observation.sampling_group_unavailable') {
      rejectedConfig.value = { key: 'groupKey', name: 'group', reason: 'samplingGroupUnavailable', value: submittedGroup }
      saving.value = false
      await locate('groupKey')
    } else {
      saveError.value = code === 'equipment_observation.configuration_conflict' ? 'configSaveConflict' : 'saveFailed'
    }
  } finally { saving.value = false }
}
if (isConfig) {
  onMounted(loadConfig)
} else {
  watch([meter, group, page, pageSize], invalidate, { flush: 'sync' })
  onMounted(load)
}
onBeforeUnmount(() => { alive = false; generation++; dialog.value = false })
</script>
<style scoped>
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
.config-toolbar :deep(.ant-form-item) { flex: 1 1 156px; min-width: 0; }
.config-toolbar__tail { display: flex; flex: 2 1 310px; flex-wrap: wrap; align-items: end; gap: inherit; min-width: 0; }
.config-toolbar :deep(.config-toolbar__actions) { flex: 0 1 auto; margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .config-toolbar { --config-card-inset: 18px; }
}
@container observation-config (max-width: 300px) {
  .config-toolbar { --config-card-inset: 8px; }
}
.config-toolbar :deep(.ant-input), .config-toolbar :deep(.ant-select) { width: 100%; }
.energy-sample-card { min-width: 0; height: auto; }
.sample-result-status { color: var(--text-secondary); }
.sample-toolbar label { flex: 1 1 144px; }
.sample-filter-actions { flex: 0 0 auto; margin-inline-start: auto; max-width: 100%; }
.sample-values-heading .dialog-section__title { margin-bottom: 0; }
@media (max-width: 1279px) {
  :global(body:has(.energy-sample-card)) { min-width: 0; }
}
@media (max-width: 600px) {
  :global(.main-layout:has(.energy-sample-card)) { flex-direction: column; }
  :global(.main-layout:has(.energy-sample-card) > .main-container) { flex: 1; min-height: 0; height: auto; }
  :global(.main-layout:has(.energy-sample-card):not(:has(> .main-container-sidebar-hidden)) > .sidebar) {
    width: 100% !important; max-height: min(150px, 22dvh);
    flex: none; border-right: 0; border-bottom: 1px solid var(--border-primary);
  }
  :global(.main-layout:has(.energy-sample-card):not(:has(> .main-container-sidebar-hidden)) .sidebar-brand-footer) {
    display: none;
  }
}
</style>
