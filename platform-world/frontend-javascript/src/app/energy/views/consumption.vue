<!-- 表计原始采样与明确口径统计，不把缺测伪装为零。 -->
<template>
  <div class="page-layout energy-consumption">
    <BaseCard :title="t('energy.consumption')">
      <template #actions>
        <div class="table-actions">
          <label class="card-action-switch">
            <span>{{ t('energy.observation.autoRefresh') }}</span>
            <a-switch :disabled="timeSelected" :aria-label="t('energy.observation.autoRefresh')" :checked="autoRefresh && !timeSelected" @update:checked="autoRefresh = $event" />
          </label>
          <ActionButton variant="refresh" @click="retry">{{ t('common.refresh') }}</ActionButton>
        </div>
      </template>
      <a-form class="energy-toolbar pw-card-tools" @submit.prevent="load()" layout="vertical">
        <a-form-item :label="tr('selector')">
          <a-select :placeholder="optionalFilter" :loading="curvesLoading" v-model:value="curveKey" allow-clear show-search option-filter-prop="label">
            <a-select-option v-if="curveKey && !selectedCurve" :value="curveKey" disabled :label="curveKey">{{ curveKey }}</a-select-option>
            <a-select-option v-for="row in curveGroups" :key="row.curveGroupKey" :value="row.curveGroupKey" :label="curveTitle(row, locale)">{{ curveTitle(row, locale) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="!curveKey" :label="t('energy.observation.meter')">
          <a-select :placeholder="optionalFilter" v-model:value="meter" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in meters" :key="item.meterId" :value="item.meterId" :label="meterLabel(item.meterId)">{{ meterLabel(item.meterId) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="!curveKey" :label="t('energy.observation.group')">
          <a-select :placeholder="optionalFilter" v-model:value="group" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in groups" :key="item" :value="item" :label="item">{{ item }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="!curveKey" :label="t('energy.observation.metric')">
          <a-select :placeholder="optionalFilter" v-model:value="metric" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in metricOptions" :key="item.metricKey" :value="item.metricKey" :label="t('energy.observation.metricOptionLabel', { name: metricName(item), key: item.metricKey })">{{ t('energy.observation.metricOptionLabel', { name: metricName(item), key: item.metricKey }) }}</a-select-option>
          </a-select>
        </a-form-item>
        <div class="energy-time-actions">
          <a-form-item class="energy-time-range" :label="t('energy.observation.historyTimeRange')" @input.capture="typeRange" :help="rangeError">
            <a-range-picker value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm:ss" :value="range"
              @update:value="commitRange" :show-time="true" :separator="'–'" @calendar-change="pickRange"
              :placeholder="[t('common.rangeStart'), t('common.rangeEnd')]" />
          </a-form-item>
          <a-form-item class="energy-filter-actions">
            <div class="table-actions">
              <ActionButton variant="primary" native-type="submit" :disabled="queryUnavailable">{{ t('energy.observation.search') }}</ActionButton>
              <ActionButton @click="restore">{{ t('common.reset') }}</ActionButton>
            </div>
          </a-form-item>
        </div>
      </a-form>
      <a-alert v-if="curvesFailed" type="warning" :closable="false" show-icon :message="tr('loadFailed')">
        <template #action>
          <ActionButton size="small" @click="retry">{{ t('energy.observation.retry') }}</ActionButton>
        </template>
      </a-alert>
      <p v-else-if="!curvesLoading && !curveGroups.length && !curveKey" class="curve-group-note" role="status">
        {{ tr('noneEnabled') }}
      </p>
      <a-alert v-if="curveUnavailable" type="warning" :closable="false" show-icon :message="tr('unavailable')" />
      <a-alert v-else-if="failureStage" type="error" show-icon :closable="false" :message="t('energy.observation.loadFailed')">
        <template #action>
          <ActionButton @click="retry">{{ t('energy.observation.retry') }}</ActionButton>
        </template>
      </a-alert>
      <template v-else>
        <p v-if="emptyMessage" class="curve-message" role="status">{{ emptyMessage }}</p>
        <div v-else-if="chartGroups.length" class="curve-grid">
          <p v-if="hasGaps" class="curve-group-note" role="status">{{ tr('gaps') }}</p>
          <CurveChart v-for="item in chartGroups" :key="JSON.stringify([result.target.meterId, result.target.groupKey, item.curveGroupKey])"
            :group="item" :range="chartRange" :zoom="!!result.curve" message-namespace="energy.observation">
            <template #subtitle>
              <div class="curve-source">{{ meterLabel(result.target.meterId) }}</div>
            </template>
            <template #leading-actions>
              <EnergyCurveStatus v-if="summary && item.series.some(series => series.metricKey === result.primary.metricKey)"
                :summary="summary" :history="!!result.range.length" :decimals="result.curve ? result.primary.decimals : undefined"
                :metric-title="item.series.length > 1 ? metricName(result.primary) : ''" />
            </template>
          </CurveChart>
        </div>
      </template>
    </BaseCard>
  </div>
</template>
<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { shanghaiInputToRfc3339 } from '@/utils/date'
import CurveChart from '@/app/monitor/components/observations/CurveChart.vue'
import EnergyCurveStatus from '../components/EnergyCurveStatus.vue'
import { energyOptions, energyDefinitions, energyLatestTarget, energySamples, energySummary, energyConsumptionCurveGroups } from '../api/observations'
import { curveIssue, curveTitle } from '../components/energyCurveGroups'

const { t, locale } = useI18n()
const tr = (key, params) => t(`energy.curves.${key}`, params || {})
const optionalFilter = computed(() => t('energy.observation.optionalFilter'))
const meters = ref([]), meter = ref(''), group = ref(''), metric = ref('')
const curveGroups = ref([]), curveKey = ref('')
const curvesLoading = ref(true), curvesFailed = ref(false), optionsLoading = ref(true)
const definitions = ref([])
const range = ref(null), typedRange = ref(null), pickingRange = ref(false), rangeError = ref('')
const result = ref(null), loading = ref(false), failureStage = ref('')
const autoRefresh = ref(false), draftChanged = ref(false)
const selectedCurve = computed(() => curveGroups.value.find(row => row.curveGroupKey === curveKey.value))
const meterMetrics = computed(() => definitions.value.filter(item => !meter.value || item.meterId === meter.value))
const groups = computed(() => [...new Set(meterMetrics.value.map(item => item.groupKey))])
const metricOptions = computed(() => {
  const options = new Map()
  for (const item of meterMetrics.value) {
    if ((!group.value || item.groupKey === group.value) && !options.has(item.metricKey)) options.set(item.metricKey, item)
  }
  return [...options.values()]
})
const curveUnavailable = computed(() => {
  if (!curveKey.value || curvesLoading.value || optionsLoading.value) return false
  if (failureStage.value === 'selectionUnavailable') return true
  if (!selectedCurve.value) return !curvesFailed.value
  return !failureStage.value && !!curveIssue(selectedCurve.value.series, targetMetrics(definitions.value, selectedCurve.value))
})
const queryUnavailable = computed(() => optionsLoading.value || !meters.value.length || !definitions.value.length ||
  failureStage.value === 'catalog' || curveUnavailable.value || (!!curveKey.value && !selectedCurve.value))
const inputRange = computed(() => typedRange.value ?? range.value)
const timeSelected = computed(() => pickingRange.value || !!inputRange.value?.some(Boolean))
const filtersBlank = computed(() => !curveKey.value && !meter.value && !group.value && !metric.value)
const historyRange = computed(() => {
  if (pickingRange.value || inputRange.value?.length !== 2) return []
  const [from, to] = inputRange.value.map(shanghaiInputToRfc3339)
  return from && to && from < to ? [from, to] : []
})
const summary = computed(() => result.value?.summary ?? null)
const chartRange = computed(() => result.value?.bounds ?? [])
const metricName = item => (locale.value.startsWith('en') ? item.nameEn || item.nameZh : item.nameZh || item.nameEn) || item.metricKey

function meterLabel(id) {
  const item = meters.value.find(row => row.meterId === id)
  const name = locale.value.startsWith('en') ? item?.nameEn || item?.nameZh : item?.nameZh || item?.nameEn
  return name ? t('energy.observation.metricOptionLabel', { name, key: id }) : id
}
function targetMetrics(catalog, target) {
  return catalog.filter(item => item.meterId === target.meterId && item.groupKey === target.groupKey)
}
function sampleRange(samples) {
  const from = samples[0]?.observedAt
  const to = samples.at(-1)?.observedAt
  return from && to && from < to ? [from, to] : []
}
function singleTimeSummary(samples, primary) {
  if (!samples.length) return null
  const values = samples.map(sample => sample.values.find(item => item.metricKey === primary.metricKey)?.value)
  const complete = values.every((value, index) => Number.isFinite(value) && samples[index].quality === 'good')
  const latestState = !complete ? 'incomplete' : new Set(values).size > 1 ? 'conflict' : 'known'
  return {
    latest: latestState === 'known' ? values[0] : null, latestState, latestObservedAt: samples.at(-1).observedAt,
    amount: null, state: 'incomplete', reason: 'insufficient_samples', unit: primary.unit
  }
}
const valuesBySample = computed(() => (result.value?.records ?? []).map(record => ({
  observedAt: record.observedAt, recordId: record.id, values: new Map(record.values.map(item => [item.metricKey, item.value]))
})))
function line(item, config) {
  return {
    groupKey: item.groupKey, metricKey: item.metricKey, label: metricName(item),
    lineStyle: config?.lineStyle, decimals: config ? item.decimals : undefined,
    points: valuesBySample.value.map(({ observedAt, recordId, values }) => ({
      observedAt, recordId, present: values.has(item.metricKey), value: values.get(item.metricKey) ?? null
    }))
  }
}
const finitePoint = point => point.present && Number.isFinite(point.value)
const chartGroups = computed(() => {
  if (!result.value?.records.length) return []
  const { curve, primary, metrics } = result.value
  if (curve) {
    const series = curve.series.filter(item => item.enabled).map(config =>
      line(metrics.find(item => item.metricKey === config.metricKey), config))
    return series.some(item => item.points.some(finitePoint)) ? [{
      curveGroupKey: curve.curveGroupKey, title: curveTitle(curve, locale.value), unit: primary.unit, series
    }] : []
  }
  const byUnit = new Map()
  for (const item of metrics) {
    const key = JSON.stringify([item.quantityKey, item.unit || ''])
    if (!byUnit.has(key)) byUnit.set(key, { curveGroupKey: key, title: metricName(item), unit: item.unit, series: [] })
    byUnit.get(key).series.push(line(item))
  }
  return [...byUnit.values()].filter(item => item.series.some(series => series.points.some(finitePoint)))
})
const hasGaps = computed(() => chartGroups.value.some(group => group.series.some(series => series.points.some(point => !finitePoint(point)))))
const emptyMessage = computed(() => {
  if (optionsLoading.value || (curveKey.value && curvesLoading.value) || (loading.value && !result.value)) return t('common.loading')
  if (curveKey.value && curvesFailed.value && !selectedCurve.value) return ''
  if (!meters.value.length) return t('energy.observation.noMeters')
  if (!definitions.value.length) return t('energy.observation.noEnergyMetrics')
  if (!result.value) return t('energy.observation.queryCurves')
  if (!result.value.records.length) return tr('noSamples')
  return chartGroups.value.length ? '' : tr('noValues')
})
let alive = true
let generation = 0
let curvesGeneration = 0
let catalogRequest
let refreshTimer

function invalidateSamples() {
  generation++
  result.value = null
  loading.value = false
  if (['samples', 'selectionUnavailable'].includes(failureStage.value)) failureStage.value = ''
}
function loadCatalog() {
  if (catalogRequest) return catalogRequest
  optionsLoading.value = true
  if (failureStage.value === 'catalog') failureStage.value = ''
  catalogRequest = Promise.all([energyOptions(), energyDefinitions()]).then(([available, metrics]) => {
    if (!alive) return
    meters.value = available
    definitions.value = metrics
  }).catch(() => {
    if (alive) failureStage.value = 'catalog'
  }).finally(() => {
    catalogRequest = null
    if (alive) optionsLoading.value = false
  })
  return catalogRequest
}
async function loadCurves() {
  const current = ++curvesGeneration
  curvesLoading.value = true
  curvesFailed.value = false
  try {
    const items = await energyConsumptionCurveGroups()
    if (current === curvesGeneration) curveGroups.value = items
  } catch {
    if (current === curvesGeneration) curvesFailed.value = true
  } finally {
    if (current === curvesGeneration) curvesLoading.value = false
  }
}
async function load(background = false) {
  if (!alive || queryUnavailable.value || (background && (loading.value || draftChanged.value || timeSelected.value))) return
  const selectedRange = historyRange.value
  const history = selectedRange.length > 0
  if (timeSelected.value && !history) {
    rangeError.value = t('energy.observation.invalidHistoryRange')
    return
  }
  rangeError.value = ''
  draftChanged.value = false
  const current = ++generation
  loading.value = true
  if (!background) result.value = null
  failureStage.value = ''
  const curve = selectedCurve.value
  const meterId = curve?.meterId || meter.value || undefined
  const groupKey = curve?.groupKey || group.value || undefined
  const metricKey = curve ? curve.series.find(item => item.enabled)?.metricKey : metric.value || undefined
  const timeParams = history ? { from: selectedRange[0], to: selectedRange[1] } : {}
  try {
    const target = meterId && groupKey ? { meterId, groupKey }
      : await energyLatestTarget({ meterId, groupKey, metricKey, ...timeParams })
    if (current !== generation) return
    if (!target) {
      result.value = { records: [], bounds: selectedRange }
      return
    }
    let metrics = targetMetrics(definitions.value, target)
    if (!metrics.length) metrics = targetMetrics(await energyDefinitions(target.meterId), target)
    if (current !== generation) return
    const configured = metrics.find(item => item.metricKey === metricKey)
    if (!metrics.length || (metricKey && !configured)) {
      result.value = { records: [], bounds: selectedRange }
      return
    }
    const params = { meterId: target.meterId, groupKey: target.groupKey, ...timeParams }
    const records = []
    let page = 1, response
    do {
      response = await energySamples({ ...params, page, pageSize: history ? 100 : 20 })
      if (current !== generation) return
      records.push(...response.items)
      page++
    } while (history && page <= response.totalPages)
    records.reverse()
    const latest = records.at(-1)
    const primary = configured || metrics.find(item => latest?.values.some(value => value.metricKey === item.metricKey &&
      Number.isFinite(value.value))) || metrics[0]
    const bounds = history ? selectedRange : sampleRange(records)
    const stats = bounds.length
      ? await energySummary({ ...params, metricKey: primary.metricKey, from: bounds[0], to: bounds[1] })
      : singleTimeSummary(records, primary)
    if (current === generation) result.value = { target, curve, primary, metrics, records, range: selectedRange, bounds, summary: stats }
  } catch (error) {
    if (current !== generation) return
    result.value = null
    failureStage.value = curve && [403, 404].includes(error.response?.status) ? 'selectionUnavailable' : 'samples'
  } finally {
    if (current === generation) loading.value = false
  }
}
async function retry() {
  invalidateSamples()
  const current = generation
  const catalog = loadCatalog()
  const curves = loadCurves()
  await (curveKey.value ? Promise.all([catalog, curves]) : catalog)
  if (current === generation) await load()
}
function clearDateDraft() {
  typedRange.value = null
  pickingRange.value = false
}
function commitRange(value) {
  range.value = value
  pickingRange.value = false
  if (value?.length === 2) typedRange.value = null
}
function typeRange(event) {
  // The date picker may clear rejected input on blur, so keep the explicitly typed bounds for validation.
  const fields = [...event.currentTarget.querySelectorAll('.ant-picker-input input')]
  if (!fields.includes(event.target)) return
  typedRange.value = fields.map(input => input.value)
  pickingRange.value = false
}
function pickRange(values) {
  typedRange.value = null
  pickingRange.value = !values?.[0] || !values?.[1]
}
function restore() {
  range.value = null
  clearDateDraft()
  rangeError.value = ''
  curveKey.value = ''
  meter.value = ''
  group.value = ''
  metric.value = ''
  return optionsLoading.value || failureStage.value === 'catalog' ? retry() : load()
}

watch(meter, () => {
  if (group.value && !groups.value.includes(group.value)) group.value = ''
  if (metric.value && !metricOptions.value.some(item => item.metricKey === metric.value)) metric.value = ''
}, { flush: 'sync' })
watch(group, () => {
  if (metric.value && !metricOptions.value.some(item => item.metricKey === metric.value)) metric.value = ''
}, { flush: 'sync' })
watch([curveKey, meter, group, metric, range, typedRange, pickingRange], () => {
  draftChanged.value = true
  rangeError.value = ''
  invalidateSamples()
}, { flush: 'sync', deep: true })
watch([curveKey, filtersBlank, timeSelected], ([key, blank, fixed], [previousKey, , wasFixed]) => {
  if (draftChanged.value && ((key && key !== previousKey) || (!fixed && (blank || wasFixed)))) load()
}, { flush: 'post' })
watch([autoRefresh, timeSelected], ([enabled, fixed]) => {
  clearInterval(refreshTimer)
  if (enabled && !fixed) refreshTimer = setInterval(() => load(true), 5000)
})
onMounted(retry)
onBeforeUnmount(() => {
  alive = false
  generation++
  curvesGeneration++
  clearInterval(refreshTimer)
})
</script>
<style scoped>
.energy-consumption { min-width: 0; }
.energy-toolbar {
  --energy-card-inset: var(--space-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--energy-card-inset)) var(--space-md);
  padding: 0 var(--energy-card-inset) var(--space-md);
  border-bottom: 1px solid var(--border-secondary);
}
.energy-toolbar :deep(.ant-form-item) { flex: 1 1 145px; min-width: 0; }
.energy-toolbar :deep(.ant-select), .energy-toolbar :deep(.ant-picker) { width: 100%; min-width: 0; }
.energy-time-actions {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: inherit;
  min-width: 0;
}
.energy-toolbar .energy-time-range { flex: 1 1 auto; width: 330px; }
.energy-toolbar .energy-filter-actions { flex: 0 0 auto; margin-inline-start: auto; max-width: 100%; }
.curve-source { margin-top: 4px; color: var(--text-secondary); font-size: 12px; overflow-wrap: anywhere; }
.curve-grid { display: grid; gap: var(--space-md); min-width: 0; }
.curve-group-note { color: var(--text-secondary); margin: var(--space-sm) 0; }
.curve-message { color: var(--text-secondary); text-align: center; padding: var(--space-md); }
@media (max-width: 1279px) {
  :global(body:has(.energy-consumption)) { min-width: 0; }
}
@media (max-width: 768px) { .energy-toolbar { --energy-card-inset: 18px; } }
@media (max-width: 600px) {
  :global(.main-layout:has(.energy-consumption)) { flex-direction: column; }
  :global(.main-layout:has(.energy-consumption) > .main-container) { flex: 1; min-height: 0; height: auto; }
  :global(.main-layout:has(.energy-consumption):not(:has(> .main-container-sidebar-hidden)) > .sidebar) {
    width: 100% !important; max-height: min(150px, 22dvh);
    flex: none; border-right: 0; border-bottom: 1px solid var(--border-primary);
  }
  :global(.main-layout:has(.energy-consumption):not(:has(> .main-container-sidebar-hidden)) .sidebar-brand-footer) {
    display: none;
  }
}
</style>
