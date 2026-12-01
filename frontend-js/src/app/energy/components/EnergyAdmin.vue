<!-- 管理员按表计配置指标并只标注不可改写的能耗样本。 -->
<template>
  <BaseCard v-bind="cardProps">
    <template v-if="kind === 'config'" #actions>
      <div class="table-actions">
        <ActionButton variant="primary" :disabled="!meters.length || !enabledGroups.length || saving || loading || failed" @click="openConfig()">{{ tr('add') }}</ActionButton>
        <el-tooltip :content="tr('resetWidths')" placement="top">
          <ActionButton @click="widths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
        </el-tooltip>
      </div>
    </template>
    <template v-else #actions>
      <el-tooltip :content="tr('resetWidths')" placement="top">
        <ActionButton @click="widths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
      </el-tooltip>
    </template>
    <el-form v-if="kind === 'config'" class="config-toolbar" label-position="top" @submit.prevent="searchConfig">
      <el-form-item :label="t('energy.observation.meter')">
        <el-select v-model="draft.meter" clearable :placeholder="tr('allConfigs')">
          <el-option v-for="item in meters" :key="item.meterId" :value="item.meterId" :label="meterLabel(item.meterId)" />
        </el-select>
      </el-form-item>
      <el-form-item :label="tr('group')"><el-input v-model="draft.group" clearable /></el-form-item>
      <el-form-item class="config-toolbar__keyword" :label="tr('configKeyword')"><el-input v-model="draft.keyword" clearable /></el-form-item>
      <el-form-item class="config-toolbar__actions">
        <div class="table-actions">
          <ActionButton variant="primary" @click="searchConfig">{{ tr('search') }}</ActionButton>
          <ActionButton @click="resetConfigFilters">{{ t('common.reset') }}</ActionButton>
        </div>
      </el-form-item>
    </el-form>
    <form v-else class="config-toolbar sample-toolbar" @submit.prevent="searchSamples">
      <label>{{ t('energy.observation.meter') }}
        <el-select v-model="sampleFilters.meter" :disabled="saving || !meters.length" clearable
          :value-on-clear="''" :placeholder="tr('allConfigs')">
          <el-option v-for="item in meters" :key="item.meterId" :value="item.meterId" :label="meterLabel(item.meterId)" />
        </el-select>
      </label>
      <label>{{ tr('group') }} <el-input v-model="sampleFilters.group" :disabled="saving || !meters.length" clearable /></label>
      <div class="table-actions">
        <ActionButton variant="primary" native-type="submit" :disabled="saving || !meters.length">{{ tr('search') }}</ActionButton>
        <ActionButton :disabled="saving || !meters.length" @click="resetSamples">{{ t('common.reset') }}</ActionButton>
      </div>
    </form>
    <el-alert v-if="failed" type="error" show-icon :closable="false" :title="t('energy.observation.loadFailed')">
      <ActionButton v-if="loadedSelection !== selection()" @click="isConfig ? loadConfig() : load()">{{ tr('retry') }}</ActionButton>
    </el-alert>
    <el-alert v-if="isConfig && groupError" :title="t('energy.samplingGroups.loadFailed')" type="warning" :closable="false" show-icon>
      <ActionButton size="small" @click="loadConfig">{{ tr('retry') }}</ActionButton>
    </el-alert>
    <el-alert v-if="kind === 'config' && !failed && !loading && !meters.length" type="info" :closable="false" :title="t('energy.observation.noMeters')" />
    <template v-if="kind === 'config'">
      <ClientPaginatedTable v-if="!failed" :rows="filteredConfigs" :reset-key="JSON.stringify(submitted)" v-slot="{ pageRows }">
        <el-table :key="widths.version.value" v-loading="loading" :data="pageRows" :empty-text="emptyText"
          border @header-dragend="resizeColumn">
          <el-table-column prop="meterId" :label="t('energy.observation.meter')" :min-width="widths.widths.meterId">
            <template #default="{ row }">{{ meterLabel(row.meterId) }}</template>
          </el-table-column>
          <el-table-column prop="groupKey" :label="t('energy.observation.group')" :min-width="widths.widths.groupKey" >
            <template #default="{ row }">{{ groupLabel(row.groupKey) }}</template>
          </el-table-column>
          <el-table-column prop="metricKey" :label="t('energy.observation.key')" :min-width="widths.widths.metricKey" />
          <el-table-column prop="nameZh" :label="tr(locale.startsWith('en') ? 'nameEn' : 'nameZh')" :min-width="widths.widths.nameZh">
            <template #default="{ row }">{{ locale.startsWith('en') ? row.nameEn : row.nameZh }}</template>
          </el-table-column>
          <el-table-column prop="measurementMode" :label="t('energy.observation.measurementMode')" :min-width="widths.widths.measurementMode"><template #default="{ row }">{{ t(`energy.observation.mode.${row.measurementMode}`) }}</template></el-table-column>
          <el-table-column prop="unit" :label="t('energy.observation.unit')" :min-width="widths.widths.unit" />
          <el-table-column prop="enabled" :label="tr('enabled')" :min-width="widths.widths.enabled">
            <template #default="{ row }">{{ tr(row.enabled ? 'yes' : 'no') }}</template>
          </el-table-column>
          <TableActionColumn :label="t('energy.observation.actions')"><template #default="{ row }"><div class="row-actions">
            <ActionButton size="small" variant="row" :disabled="saving" @click="openConfig(row)">{{ t('energy.observation.edit') }}</ActionButton>
          </div></template></TableActionColumn>
        </el-table>
      </ClientPaginatedTable>
    </template>
    <p v-else-if="loading" class="sample-message" role="status">{{ t('common.loading') }}</p>
    <p v-else-if="!failed && !meters.length" class="sample-message" role="status">{{ tr('noMeters') }}</p>
    <el-table v-else-if="!failed || loadedSelection === selection()" :key="widths.version.value" :data="samples"
      :empty-text="tr('noMatchingSamples')" border @header-dragend="resizeColumn">
      <el-table-column prop="id" :label="t('energy.observation.recordId')" :min-width="widths.widths.id" />
      <el-table-column prop="meterId" :label="t('energy.observation.meter')" :min-width="widths.widths.meterId">
        <template #default="{ row }">{{ meterLabel(row.meterId) }}</template>
      </el-table-column>
      <el-table-column prop="groupKey" :label="t('energy.observation.group')" :min-width="widths.widths.groupKey" />
      <el-table-column prop="observedAt" :label="t('energy.observation.sampledAt')" :min-width="widths.widths.observedAt"><template #default="{ row }">{{ formatShanghaiDateTime(row.observedAt) }}</template></el-table-column>
      <el-table-column prop="quality" :label="t('energy.observation.quality')" :min-width="widths.widths.quality"><template #default="{ row }">{{ qualityLabel(row.quality) }}</template></el-table-column>
      <el-table-column prop="reviewMark" :label="tr('reviewMark')" :min-width="widths.widths.reviewMark">
        <template #default="{ row }">{{ row.reviewMark ? tr(row.reviewMark) : '—' }}</template>
      </el-table-column>
      <el-table-column v-for="field in visibleColumns" :key="fieldKey(field)" :prop="fieldKey(field)"
        :label="metricTitle(field)" :min-width="widths.widths[fieldKey(field)]">
        <template #default="{ row }">{{ metricValue(row, field) }}</template>
      </el-table-column>
      <TableActionColumn :label="t('energy.observation.actions')"><template #default="{ row }"><div class="row-actions">
        <ActionButton size="small" variant="row" :disabled="saving" @click="openSample(row)">{{ tr('detail') }}</ActionButton>
      </div></template></TableActionColumn>
    </el-table>
    <el-pagination v-if="!isConfig && !failed" class="sample-pagination" :current-page="page" :page-size="pageSize"
      :disabled="saving || loading" :page-sizes="[10, 20, 50, 100]" :total="total"
      layout="total, sizes, prev, pager, next" @update:current-page="changePage" @update:page-size="changePageSize" />
    <el-dialog v-model="dialog" :title="tr(isConfig ? (editing ? 'edit' : 'add') : 'detail')" class="standard-form-dialog compact-form-dialog" width="min(680px, 94vw)" align-center
      :show-close="false" :close-on-click-modal="true" :before-close="beforeClose">
      <el-form v-if="kind === 'config'" label-position="top" class="dialog-form-grid">
        <el-form-item :label="t('energy.observation.meter')">
          <el-select v-model="form.meterId" :disabled="editing" :placeholder="t('energy.observation.selectMeter')">
            <el-option v-for="item in meters" :key="item.meterId" :value="item.meterId" :label="meterLabel(item.meterId)" />
          </el-select>
        </el-form-item>
        <el-form-item :label="tr('group')">
          <el-input v-if="editing" :model-value="groupLabel(form.groupKey)" disabled />
          <el-select v-else v-model="form.groupKey" filterable>
            <el-option v-for="item in enabledGroups" :key="item.groupKey" :value="item.groupKey" :label="groupLabel(item.groupKey)" />
          </el-select>
        </el-form-item>
        <el-form-item :label="t('energy.observation.key')"><el-input v-model="form.metricKey" :disabled="editing" /></el-form-item>
        <el-form-item :label="t('energy.observation.slot')"><el-input-number v-model="form.slotNo" :min="1" :max="100" :disabled="editing && !!form.firstUsedAt" /></el-form-item>
        <el-form-item :label="t('energy.observation.nameZh')"><el-input v-model="form.nameZh" /></el-form-item>
        <el-form-item :label="t('energy.observation.nameEn')"><el-input v-model="form.nameEn" /></el-form-item>
        <el-form-item :label="t('energy.observation.quantityKey')"><el-input v-model="form.quantityKey" /></el-form-item>
        <el-form-item :label="t('energy.observation.measurementMode')"><el-select v-model="form.measurementMode">
          <el-option v-for="mode in modes" :key="mode" :value="mode" :label="t(`energy.observation.mode.${mode}`)" />
        </el-select></el-form-item>
        <el-form-item :label="t('energy.observation.unit')"><el-input v-model="form.unit" clearable /></el-form-item>
        <el-form-item :label="t('energy.observation.decimals')"><el-input-number v-model="form.decimals" :min="0" :max="12" /></el-form-item>
        <el-form-item :label="t('energy.observation.enabled')"><el-switch v-model="form.enabled" /></el-form-item>
        <el-form-item :label="t('energy.observation.columnVisible')"><el-switch v-model="form.listVisible" /></el-form-item>
        <el-form-item :label="t('energy.observation.columnOrder')"><el-input-number v-model="form.listOrder" :min="0" :max="2147483647" /></el-form-item>
        <el-form-item :label="t('energy.observation.continuityConfirmed')"><el-switch v-model="form.rules.continuityConfirmed" /></el-form-item>
        <el-form-item :label="t('energy.observation.maxGapSeconds')"><el-input-number v-model="form.rules.maxGapSeconds" :min="1" /></el-form-item>
      </el-form>
      <section v-else-if="sampleDetail" class="dialog-section">
        <el-descriptions :title="tr('recordOverview')" :column="2" border>
          <el-descriptions-item :label="tr('recordId')">{{ sampleDetail.id }}</el-descriptions-item>
          <el-descriptions-item :label="t('energy.observation.meter')">{{ meterLabel(sampleDetail.meterId) }}</el-descriptions-item>
          <el-descriptions-item :label="tr('group')">{{ sampleDetail.groupKey }}</el-descriptions-item>
          <el-descriptions-item :label="tr('sampledAt')">{{ formatShanghaiDateTime(sampleDetail.observedAt) }}</el-descriptions-item>
          <el-descriptions-item :label="tr('quality')">{{ qualityLabel(sampleDetail.quality) }}</el-descriptions-item>
        </el-descriptions>
        <div class="sample-values-heading">
          <h3 class="dialog-section__title">{{ tr('sampleValues') }}</h3>
          <el-tooltip :content="tr('resetWidths')" placement="top">
            <ActionButton size="small" @click="detailWidths.reset">{{ tr('resetWidthsButton') }}</ActionButton>
          </el-tooltip>
        </div>
        <el-table :key="detailWidths.version.value" :data="sampleDetail.values" border @header-dragend="detailWidths.onHeaderDragEnd">
          <el-table-column prop="metricKey" :label="tr('key')" :width="detailWidths.widths.metricKey" :min-width="130" />
          <el-table-column prop="value" :label="tr('value')" :min-width="detailWidths.widths.value">
            <template #default="{ row }">{{ String(row.value) }}</template>
          </el-table-column>
        </el-table>
      </section>
      <section v-if="!isConfig" class="dialog-section">
        <h3 class="dialog-section__title">{{ tr('managementRecord') }}</h3>
        <el-form label-position="top" class="dialog-form-grid">
          <el-form-item :label="t('energy.observation.remark')"><el-input v-model="form.remark" type="textarea" /></el-form-item>
          <el-form-item :label="t('energy.observation.reviewMark')"><el-select v-model="form.reviewMark" clearable>
            <el-option value="abnormal" :label="t('energy.observation.abnormal')" /><el-option value="reviewed" :label="t('energy.observation.reviewed')" />
          </el-select></el-form-item>
        </el-form>
      </section>
      <template #footer>
        <div class="core-dialog-footer">
          <ActionButton :disabled="saving" @click="dialog = false">{{ t('energy.observation.cancel') }}</ActionButton>
          <ActionButton variant="primary" :loading="saving" :disabled="isConfig && (!form.meterId || !form.groupKey)" @click="save">{{ t('energy.observation.save') }}</ActionButton>
        </div>
      </template>
    </el-dialog>
  </BaseCard>
</template>
<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import TableActionColumn from '@/components/common/TableActionColumn.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import ClientPaginatedTable from '@/components/common/ClientPaginatedTable.vue'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { formatShanghaiDateTime } from '@/utils/date'
import { energyOptions, energyConfigs, energySamplingGroups, createEnergyConfig, updateEnergyConfig, energyAdminSamples, updateEnergySample } from '../api/observations'
const props = defineProps({ kind: { type: String, required: true } })
const { t, locale } = useI18n()
const tr = key => t(`energy.observation.${key}`)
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
const widths = shallowRef(useTableColumnWidths(isConfig ? tableId : `${tableId}.all`, isConfig ? {
  ...baseColumns, meterId: { width: 210, minWidth: 160 }, enabled: { width: 100, minWidth: 100 }
} : { ...baseColumns, ...sampleColumns }))
function resizeColumn(newWidth, oldWidth, column) {
  const tableWidths = widths.value
  // 保存拖动偏移，表格继续按可用宽度分配剩余空间。
  tableWidths.onHeaderDragEnd(tableWidths.widths[column.property] + newWidth - oldWidth, oldWidth, column)
  column.width = undefined
}
const detailWidths = useTableColumnWidths('observation.energy.detail', {
  metricKey: { width: 180, minWidth: 130 }, value: { width: 120, minWidth: 100, flexible: true }
})
const meter = ref(''), group = ref(''), meters = ref([]), configs = ref([]), samples = ref([])
const page = ref(1), total = ref(0), failed = ref(false), dialog = ref(false), saving = ref(false), editing = ref(false), loading = ref(!isConfig)
const pageSize = ref(20)
const groupCatalog = ref([]), groupError = ref(false)
const enabledGroups = computed(() => groupCatalog.value.filter(item => item.enabled))
function groupLabel(key) {
  const item = groupCatalog.value.find(row => row.groupKey === key)
  return item ? t('energy.observation.metricOptionLabel', { name: locale.value.startsWith('en') ? item.nameEn : item.nameZh, key }) : key
}
const form = reactive({})
const sampleFilters = reactive({ meter: '', group: '' })
const sampleDetail = ref(null)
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
function meterLabel(id) {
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
let generation = 0, loadedSelection = null, editSelection = null, editTarget = null
function selection() {
  return JSON.stringify(isConfig ? submitted.value : [meter.value, group.value, page.value, pageSize.value])
}
function invalidate(current, previous) {
  generation++; loadedSelection = null; editSelection = null; editTarget = null
  configs.value = []; samples.value = []; failed.value = false; loading.value = false; dialog.value = false
  if (!previous || current[0] !== previous[0] || current[1] !== previous[1]) total.value = 0
}
const visibleColumns = computed(() => configs.value.filter(field => field.listVisible).sort((a, b) =>
  (a.listOrder ?? Infinity) - (b.listOrder ?? Infinity) || a.groupKey.localeCompare(b.groupKey) ||
  a.slotNo - b.slotNo || a.metricKey.localeCompare(b.metricKey)))
function fieldKey(field) {
  const { meterId, groupKey, metricKey } = field
  return meter.value ? `metric:${groupKey}:${metricKey}` : `metric:${JSON.stringify([meterId, groupKey, metricKey])}`
}
function metricTitle(field) {
  const name = locale.value.startsWith('en') ? field.nameEn : field.nameZh
  const title = field.unit ? `${name} (${field.unit})` : name
  return !meter.value && meters.value.length > 1 ? `${title} · ${field.meterId}` : title
}
function metricValue(row, field) {
  if (row.meterId !== field.meterId || row.groupKey !== field.groupKey) return '—'
  const item = row.values.find(value => value.metricKey === field.metricKey)
  return item ? String(item.value) : '—'
}
function qualityLabel(value) { return t({ good: 'energy.observation.qualityGood', bad: 'energy.observation.qualityBad', unknown: 'energy.observation.qualityUnknown' }[value] || 'energy.observation.qualityUnknown') }
function assign(value) { for (const key of Object.keys(form)) delete form[key]; Object.assign(form, value) }
function openConfig(row) {
  if (!meters.value.length || failed.value || loadedSelection !== selection() || saving.value ||
      (row && (!filteredConfigs.value.includes(row) || !metersById.value.has(row.meterId)))) return
  editing.value = !!row
  editSelection = selection()
  editTarget = row ? { meterId: row.meterId, groupKey: row.groupKey, metricKey: row.metricKey } : null
  assign(row ? JSON.parse(JSON.stringify(row)) : { meterId: submitted.value.meter || '', groupKey: enabledGroups.value.find(item => item.groupKey === submitted.value.group)?.groupKey || '', metricKey: '', slotNo: 1,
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
function changePage(nextPage) {
  if (nextPage === page.value) return
  page.value = nextPage
  return load()
}
function changePageSize(size) {
  if (size === pageSize.value) return
  pageSize.value = size
  page.value = 1
  return load()
}
function openSample(row) {
  if (loadedSelection !== selection() || saving.value || !samples.value.includes(row)) return
  sampleDetail.value = row
  editSelection = selection(); editTarget = { id: row.id }
  assign({ id: row.id, remark: row.remark || '', reviewMark: row.reviewMark || '' }); dialog.value = true
}
async function loadConfig() {
  const request = ++generation, selected = selection()
  loadedSelection = null; editSelection = null; editTarget = null; dialog.value = false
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
async function load() {
  const request = ++generation, selected = selection()
  loadedSelection = null; editSelection = null; editTarget = null; dialog.value = false
  configs.value = []; samples.value = []; failed.value = false; loading.value = true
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
    const columnWidths = Object.fromEntries(fields.map(field => [fieldKey(field), { width: 160, minWidth: 120 }]))
    widths.value = useTableColumnWidths(meter.value ? tableId : `${tableId}.all`, { ...baseColumns, ...sampleColumns, ...columnWidths })
    configs.value = fields; loadedSelection = selected
  } catch { if (current()) failed.value = true }
  finally { if (current()) loading.value = false }
}
function beforeClose(done) { if (!saving.value) done() }
async function save() {
  if (!dialog.value || saving.value || !editSelection || editSelection !== selection()) return
  if (isConfig && !metersById.value.has(editTarget?.meterId ?? form.meterId)) return
  const selected = editSelection, target = editTarget, isEditing = editing.value, request = generation
  saving.value = true
  try {
    if (props.kind === 'config') {
      const payload = JSON.parse(JSON.stringify(form)); payload.unit = payload.unit || null
      if (payload.rules?.maxGapSeconds == null) delete payload.rules.maxGapSeconds
      if (isEditing) {
        delete payload.meterId; delete payload.groupKey; delete payload.metricKey; delete payload.firstUsedAt
        await updateEnergyConfig(target.meterId, target.groupKey, target.metricKey, payload)
      } else await createEnergyConfig(payload)
    } else await updateEnergySample(target.id, { remark: form.remark || null, reviewMark: form.reviewMark || null })
    if (isConfig) {
      if (alive) await loadConfig()
    } else if (editSelection === selected && selection() === selected && dialog.value) {
      dialog.value = false
      await load()
    }
  } catch {
    if (editSelection === selected && selection() === selected && (!isConfig || request === generation)) failed.value = true
  }
  finally { saving.value = false }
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
  gap: 4px 16px;
  margin: 0 calc(-1 * var(--config-card-inset)) 16px;
  padding-inline: var(--config-card-inset);
  border-bottom: 1px solid var(--border-secondary);
}
.config-toolbar :deep(.el-form-item) { flex: 0 1 180px; min-width: 0; }
.config-toolbar :deep(.config-toolbar__keyword) { flex: 1 1 180px; }
.config-toolbar :deep(.config-toolbar__actions) { flex: 0 1 auto; margin-inline-start: auto; max-width: 100%; }
@media (max-width: 768px) {
  .config-toolbar { --config-card-inset: 18px; }
}
@container observation-config (max-width: 300px) {
  .config-toolbar { --config-card-inset: 8px; }
}
.config-toolbar :deep(.el-input), .config-toolbar :deep(.el-select) { width: 100%; }
.energy-sample-card { min-width: 0; height: auto; }
.sample-toolbar { padding-block-end: var(--space-md); }
.sample-toolbar label {
  flex: 1 1 144px;
  min-width: 0;
  display: grid;
  gap: 6px;
  color: var(--text-secondary);
  font-size: var(--el-font-size-base);
}
.sample-toolbar .table-actions { flex: 0 0 auto; margin-inline-start: auto; max-width: 100%; }
.sample-message { color: var(--text-secondary); text-align: center; padding: var(--space-md); }
.sample-pagination { justify-content: flex-start; flex-wrap: wrap; row-gap: 8px; margin-top: 14px; }
.sample-values-heading { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); flex-wrap: wrap; }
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
