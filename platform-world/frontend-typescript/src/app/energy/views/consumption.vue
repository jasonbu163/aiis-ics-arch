<!-- 展示表计原始采样及统计，图例标识表计，缺测按缺失处理。 -->
<template>
  <div class="page-layout energy-consumption">
    <BaseCard :title="t('energy.consumption')">
      <template #actions>
        <div class="table-actions">
          <label class="card-action-switch">
            <span>{{ t('energy.observation.autoRefresh') }}</span>
            <a-switch :disabled="timeSelected" :aria-label="t('energy.observation.autoRefresh')" :checked="autoRefresh && !timeSelected" @update:checked="autoRefresh = Boolean($event)" />
          </label>
          <ActionButton variant="refresh" @click="refreshCatalog()">{{ t('common.refresh') }}</ActionButton>
        </div>
      </template>
      <a-form class="energy-toolbar pw-card-tools" @submit.prevent="submitQuery" layout="vertical">
        <a-form-item :label="tr('selector')" html-for="energy-statistics-mode">
          <a-select id="energy-statistics-mode" :loading="curvesLoading"
            :value="selection" @select="select" show-search option-filter-prop="label">
            <a-select-option v-if="curveGroups.length" :value="OVERVIEW" :label="tr('overview')">{{ tr('overview') }}</a-select-option>
            <a-select-option v-for="row in curveGroups" :key="row.curveGroupKey" :value="row.curveGroupKey"
              :label="curveTitle(row, locale)">{{ curveTitle(row, locale) }}</a-select-option>
            <a-select-option :value="MANUAL" :label="tr('manual')">{{ tr('manual') }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="selection === MANUAL" :label="t('energy.observation.meter')" html-for="energy-statistics-meter">
          <a-select id="energy-statistics-meter" :placeholder="optionalFilter" v-model:value="meter" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in meters" :key="item.meterId" :value="item.meterId" :label="meterLabel(item.meterId)">{{ meterLabel(item.meterId) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="selection === MANUAL" :label="t('energy.observation.group')" html-for="energy-statistics-group">
          <a-select id="energy-statistics-group" :placeholder="optionalFilter" v-model:value="group" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in groups" :key="item" :value="item" :label="item">{{ item }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item v-if="selection === MANUAL" :label="t('energy.observation.metric')" html-for="energy-statistics-metric">
          <a-select id="energy-statistics-metric" :placeholder="optionalFilter" v-model:value="metric" allow-clear show-search option-filter-prop="label">
            <a-select-option v-for="item in metricOptions" :key="item.metricKey" :value="item.metricKey" :label="t('energy.observation.metricOptionLabel', { name: metricName(item), key: item.metricKey })">{{ t('energy.observation.metricOptionLabel', { name: metricName(item), key: item.metricKey }) }}</a-select-option>
          </a-select>
        </a-form-item>
        <div class="energy-time-actions">
          <a-form-item class="energy-time-range" :label="t('energy.observation.historyTimeRange')" @input.capture="typeRange" @pointerdown.capture="clearPickerDraft" :help="rangeError">
            <a-range-picker value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm:ss" :value="range ? [range[0], range[1]] : undefined"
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
          <ActionButton size="small" @click="retryCatalog">{{ t('energy.observation.retry') }}</ActionButton>
        </template>
      </a-alert>
      <p v-else-if="!curvesLoading && !curveGroups.length && selection === MANUAL" class="curve-group-note" role="status">
        {{ tr('noneEnabled') }}
      </p>
      <a-alert v-if="selectionLost" type="warning" :closable="false" show-icon :message="tr('selectionLost')" />
      <a-alert v-if="catalogFailed || manualFailed" type="error" show-icon :closable="false" :message="t('energy.observation.loadFailed')">
        <template #action>
          <ActionButton @click="retryCatalog">{{ t('energy.observation.retry') }}</ActionButton>
        </template>
      </a-alert>
      <p v-else-if="emptyMessage" class="curve-message" role="status">{{ emptyMessage }}</p>
      <p v-if="hasGaps" class="curve-group-note" role="status">{{ tr('gaps') }}</p>
      <div v-if="selection !== MANUAL" class="curve-grid">
        <template v-for="item in chartGroups" :key="item.key">
          <BaseCard v-if="item.issue || item.busy || !item.bounds" :title="item.title">
            <a-alert v-if="item.issue" :type="item.issue === 'unavailable' ? 'warning' : 'error'"
              show-icon :message="tr(item.issue)">
              <template v-if="item.issue === 'cardLoadFailed'" #action>
                <ActionButton size="small" :disabled="loading" @click="retryCard(item.key)">{{ t('energy.observation.retry') }}</ActionButton>
              </template>
            </a-alert>
            <p v-else class="curve-message" role="status">{{ t(draftChanged ? 'energy.observation.queryCurves' : 'common.loading') }}</p>
          </BaseCard>
          <CurveChart v-else :group="item" :range="item.bounds" zoom meter-series message-namespace="energy.observation">
            <template #leading-actions>
              <EnergyCurveStatus v-if="item.meterCount > 1 || item.series[0]?.summary" :history="item.history"
                :entries="item.meterCount > 1 ? item.series : item.series.slice(0, 1)" :meter-count="item.meterCount"
                :metric-title="item.meterCount === 1 && item.series.length > 1 ? metricName(item.series[0].definition) : ''" />
            </template>
          </CurveChart>
        </template>
      </div>
      <div v-else-if="manualCharts.length && manualResult && 'primary' in manualResult" class="curve-grid">
        <CurveChart v-for="item in manualCharts" :key="JSON.stringify([manualResult.primary.meterId, manualResult.primary.groupKey, item.key])"
          :group="item" :range="manualResult.bounds" meter-series message-namespace="energy.observation">
          <template #leading-actions>
            <EnergyCurveStatus v-if="manualResult.summary && item.series.some(line => manualResult && 'primary' in manualResult && line.metricKey === manualResult.primary.metricKey)"
              :entries="[{ summary: manualResult.summary }]" :history="manualResult.history"
              :metric-title="item.series.length > 1 ? metricName(manualResult.primary) : ''" />
          </template>
        </CurveChart>
      </div>
    </BaseCard>
  </div>
</template>
<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/energy/types'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { shanghaiInputToRfc3339 } from '@/utils/date'
import CurveChart from '@/app/monitor/components/observations/CurveChart.vue'
import EnergyCurveStatus from '../components/EnergyCurveStatus.vue'
import { energyOptions, energyDefinitions, energyLatestTarget, energySamples, energySummary, energyConsumptionCurveGroups } from '../api/observations'
import { bindingKey, curveIssue, curveTitle, targetKey } from '../components/energyCurveGroups'

const OVERVIEW = -1
const MANUAL = -2
const REQUEST_LIMIT = 4

const { t, locale } = useI18n()
const tr = (key: string, params?: Record<string, unknown>) => t(`energy.curves.${key}`, params || {})
const optionalFilter = computed(() => t('energy.observation.optionalFilter'))
const meters = ref<D.Meter[]>([]), meter = ref(''), group = ref(''), metric = ref('')
const curveGroups = ref<D.Curve[]>([]), selection = ref<string | number>(MANUAL)
const curvesLoading = ref(true), curvesFailed = ref(false), optionsLoading = ref(true)
const definitions = ref<D.Metric[]>([])
const range = ref<string[] | null>(null), typedRange = ref<string[] | null>(null), pickingRange = ref(false), rangeError = ref('')
interface CurveData {
  issue?: string
  busy?: boolean
  series?: Series[]
  bounds?: string[]
  history?: boolean
  unit?: string
  meterCount?: number
}
const cards = ref(new Map<string, CurveData>()), manualResult = ref<ManualData | { records: [] } | null>(null), loading = ref(false)
const catalogFailed = ref(false), manualFailed = ref(false), selectionLost = ref(false)
const autoRefresh = ref(false), draftChanged = ref(false)
const curveByKey = computed(() => new Map<string | number, D.Curve>(curveGroups.value.map(row => [row.curveGroupKey, row])))
const activeCurves = computed(() => {
  if (selection.value === OVERVIEW) return curveGroups.value
  const row = curveByKey.value.get(selection.value)
  return row ? [row] : []
})
const definitionsByTarget = computed(() => {
  const index = new Map<string, D.Metric[]>()
  for (const item of definitions.value) {
    const key = targetKey(item)
    if (!index.has(key)) index.set(key, [])
    index.get(key)?.push(item)
  }
  return index
})
const meterMetrics = computed(() => definitions.value.filter(item => !meter.value || item.meterId === meter.value))
const groups = computed(() => [...new Set(meterMetrics.value.map(item => item.groupKey))])
const metricOptions = computed(() => {
  const options = new Map<string, D.Metric>()
  for (const item of meterMetrics.value) {
    if ((!group.value || item.groupKey === group.value) && !options.has(item.metricKey)) options.set(item.metricKey, item)
  }
  return [...options.values()]
})
const queryUnavailable = computed(() => optionsLoading.value || catalogFailed.value ||
  (selection.value === MANUAL && (!meters.value.length || !definitions.value.length)))
const inputRange = computed(() => typedRange.value ?? range.value)
const manualBlank = computed(() => selection.value === MANUAL && !meter.value && !group.value && !metric.value)
const timeSelected = computed(() => pickingRange.value || !!inputRange.value?.some(Boolean))
const historyRange = computed(() => {
  if (pickingRange.value || inputRange.value?.length !== 2) return []
  const [from, to] = inputRange.value.map(shanghaiInputToRfc3339)
  return from && to && from < to ? [from, to] : []
})
const metricName = (item: D.Metric) => (locale.value.startsWith('en') ? item.nameEn || item.nameZh : item.nameZh || item.nameEn) || item.metricKey

function meterLabel(id: string) {
  const item = meters.value.find(row => row.meterId === id)
  const name = locale.value.startsWith('en') ? item?.nameEn || item?.nameZh : item?.nameZh || item?.nameEn
  return name ? t('energy.observation.metricOptionLabel', { name, key: id }) : id
}
function sampleRange(samples: D.Sample[]) {
  const from = samples[0]?.observedAt
  const to = samples.at(-1)?.observedAt
  return from && to && from < to ? [from, to] : []
}
function combinedRange(series: Series[]) {
  const times = series.flatMap(line => line.points.map(point => point.observedAt)).sort()
  const from = times[0], to = times.at(-1)
  return from && to && from < to ? [from, to] : []
}
function singleTimeSummary(samples: D.Sample[], primary: D.Metric) {
  if (!samples.length) return null
  const values = samples.map(sample => sample.values.find(item => item.metricKey === primary.metricKey)?.value)
  const complete = values.every((value, index: number) => Number.isFinite(value) && samples[index].quality === 'good')
  const latestState = !complete ? 'incomplete' : new Set(values).size > 1 ? 'conflict' : 'known'
  return {
    latest: latestState === 'known' ? values[0] : null, latestState, latestObservedAt: samples.at(-1)?.observedAt,
    amount: null, state: 'incomplete', reason: 'insufficient_samples', unit: primary.unit
  }
}
function points(records: D.Sample[], metricKey: string) {
  return records.map(record => {
    const item = record.values.find(value => value.metricKey === metricKey)
    return { observedAt: record.observedAt, recordId: record.id, present: item != null, value: item?.value ?? null }
  })
}
function line(item: D.Metric, records: D.Sample[], config?: D.Binding) {
  return {
    meterId: item.meterId, groupKey: item.groupKey, metricKey: item.metricKey,
    definition: item, lineStyle: config?.lineStyle, decimals: config ? item.decimals : undefined,
    points: points(records, item.metricKey)
  }
}
type Series = ReturnType<typeof line> & { summary?: D.Summary | null }
interface ManualData {
  primary: D.Metric
  records: D.Sample[]
  metrics: D.Metric[]
  bounds: string[]
  history: boolean
  summary: D.Summary | null
}
function labels(series: Series[]) {
  const multipleMetrics = new Set(series.map(item => item.metricKey)).size > 1
  return series.map(item => ({
    ...item, label: multipleMetrics ? `${meterLabel(item.meterId)} · ${metricName(item.definition)}` : meterLabel(item.meterId)
  }))
}
const finitePoint = (point: ReturnType<typeof points>[number]) => point.present && Number.isFinite(point.value)
const manualCharts = computed(() => {
  const result = manualResult.value
  if (!result?.records.length || !('metrics' in result)) return []
  const byUnit = new Map<string, { key: string; title: string; unit: string; series: Series[] }>()
  for (const item of result.metrics) {
    const key = JSON.stringify([item.quantityKey, item.unit || ''])
    if (!byUnit.has(key)) byUnit.set(key, { key, title: metricName(item), unit: item.unit, series: [] })
    byUnit.get(key)?.series.push(line(item, result.records))
  }
  return [...byUnit.values()].filter(item => item.series.some(series => series.points.some(finitePoint)))
    .map(item => ({ ...item, series: labels(item.series) }))
})
const chartGroups = computed(() => activeCurves.value.map(curve => {
  const data = cards.value.get(curve.curveGroupKey)
  return {
    meterCount: 0, ...data, key: curve.curveGroupKey, title: curveTitle(curve, locale.value),
    series: labels(data?.series || [])
  }
}))
const hasGaps = computed(() => [...chartGroups.value, ...manualCharts.value].some(chart =>
  chart.series.some(series => series.points.some(point => !finitePoint(point)))))
const emptyMessage = computed(() => {
  if (optionsLoading.value || (curvesLoading.value && !manualChosen && !manualResult.value) ||
      (loading.value && selection.value === MANUAL && !manualResult.value)) return t('common.loading')
  if (selection.value !== MANUAL) return ''
  if (!meters.value.length) return t('energy.observation.noMeters')
  if (!definitions.value.length) return t('energy.observation.noEnergyMetrics')
  if (!manualResult.value) return t('energy.observation.queryCurves')
  if (!manualResult.value.records.length) return tr('noSamples')
  return manualCharts.value.length ? '' : tr('noValues')
})

let alive = true
let generation = 0
let catalogGeneration = 0
let pendingMeterCatalog: Promise<[D.Meter[], D.Metric[]]> | undefined
let refreshTimer: ReturnType<typeof setInterval> | undefined
let manualChosen = false
let deniedMeters = new Set<string>()
let inFlight = 0
const waiting: { run: () => Promise<void>; current: number; reject: (reason: unknown) => void }[] = []
const stale = Symbol('stale query')

function schedule<T>(run: () => Promise<T>, current: number) {
  return new Promise<T>((resolve, reject) => {
    waiting.push({ run: async () => resolve(await run()), current, reject })
    dispatch()
  })
}
function dispatch() {
  while (inFlight < REQUEST_LIMIT && waiting.length) {
    const job = waiting.shift()
    if (!job) break
    if (job.current !== generation) {
      job.reject(stale)
      continue
    }
    inFlight++
    Promise.resolve().then(job.run).catch(job.reject).finally(() => {
      inFlight--
      dispatch()
    })
  }
}
function invalidateSamples() {
  generation++
  cards.value = new Map()
  manualResult.value = null
  loading.value = false
  manualFailed.value = false
  dispatch()
}
function getDefault() {
  return curveGroups.value.length ? OVERVIEW : MANUAL
}
function select(value: unknown) {
  if (typeof value !== 'string' && typeof value !== 'number') return
  manualChosen = value === MANUAL
  selectionLost.value = false
  selection.value = value
  if (!queryUnavailable.value) return load()
}
function submitQuery() {
  if (selection.value === MANUAL) manualChosen = true
  return load()
}
function retryCatalog() {
  const retryManual = selection.value === MANUAL
  if (retryManual) manualChosen = true
  return refreshCatalog(new Set(), retryManual)
}
function readMeterCatalog() {
  if (!pendingMeterCatalog) {
    const request = Promise.all([energyOptions(), energyDefinitions()]).finally(() => {
      if (pendingMeterCatalog === request) pendingMeterCatalog = undefined
    })
    pendingMeterCatalog = request
  }
  return pendingMeterCatalog
}
function refreshAfterPermissionChange(forbiddenMeters = new Set<string>()) {
  pendingMeterCatalog = undefined
  return refreshCatalog(forbiddenMeters)
}
async function refreshCatalog(forbiddenMeters = new Set<string>(), retryManual = false) {
  deniedMeters = forbiddenMeters
  invalidateSamples()
  const requestedGeneration = generation
  const current = ++catalogGeneration
  const isCurrent = () => alive && current === catalogGeneration
  optionsLoading.value = true
  curvesLoading.value = true
  catalogFailed.value = false
  curvesFailed.value = false
  const catalog = readMeterCatalog().then(([options, metrics]) => {
    if (!isCurrent()) return
    meters.value = options
    definitions.value = metrics
  }).catch(() => {
    if (!isCurrent()) return
    catalogFailed.value = true
    meters.value = []
    definitions.value = []
  }).finally(() => {
    if (!isCurrent()) return
    optionsLoading.value = false
    if (curvesLoading.value && manualChosen && selection.value === MANUAL &&
        (!draftChanged.value || retryManual && generation === requestedGeneration)) void load()
  })
  const configs = energyConsumptionCurveGroups().then(rows => {
    if (isCurrent()) curveGroups.value = rows.filter(row =>
      !row.series.some(item => forbiddenMeters.has(item.meterId)))
  }).catch(() => {
    if (!isCurrent()) return
    curvesFailed.value = true
    curveGroups.value = []
  }).finally(() => {
    if (!isCurrent()) return
    curvesLoading.value = false
    const previous = selection.value
    if (typeof previous === 'string' && !curveByKey.value.has(previous)) selectionLost.value = true
    if (!(manualChosen && previous === MANUAL) && !curveByKey.value.has(previous)) selection.value = getDefault()
  })
  await Promise.all([catalog, configs])
  const newerManualQuery = manualChosen && selection.value === MANUAL && generation !== requestedGeneration
  if (isCurrent() && !newerManualQuery && !loading.value && !manualResult.value) await load()
}
function timeParams(bounds: string[]) {
  return bounds.length ? { from: bounds[0], to: bounds[1] } : {}
}
function samplingRun(current: number, bounds: string[]) {
  const request = <T,>(run: () => Promise<T>) => schedule(run, current)
  const samples = new Map<string, Promise<D.Sample[]>>()
  const history = bounds.length > 0
  const sampleRecords = (target: Pick<D.Metric, 'meterId' | 'groupKey'>) => {
    const key = targetKey(target)
    if (!samples.has(key)) {
      samples.set(key, (async () => {
        const records = []
        const params = { meterId: target.meterId, groupKey: target.groupKey, ...timeParams(bounds) }
        let page = 1, response
        do {
          response = await request(() => energySamples({ ...params, page, pageSize: history ? 100 : 20 }))
          records.push(...response.items)
          page++
        } while (history && page <= response.totalPages)
        return records.reverse()
      })())
    }
    return samples.get(key) ?? Promise.resolve([])
  }
  const summary = (primary: D.Metric, records: D.Sample[]) => {
    const window = history ? bounds : sampleRange(records)
    if (!window.length) return singleTimeSummary(records, primary)
    const { meterId, groupKey, metricKey } = primary
    return request(() => energySummary({ meterId, groupKey, metricKey, from: window[0], to: window[1] }))
  }
  return { request, sampleRecords, summary, bounds, current }
}
function denied(error: unknown) {
  return apiFailure(error).response?.status === 403
}
function revoke(meterId: string, current: number) {
  if (current !== generation) return
  deniedMeters.add(meterId)
  curveGroups.value = curveGroups.value.filter(row => !row.series.some(item => deniedMeters.has(item.meterId)))
  selectionLost.value = true
  void refreshAfterPermissionChange(deniedMeters)
}
async function loadChart(curve: D.Curve, run: ReturnType<typeof samplingRun>, background = false) {
  const key = curve.curveGroupKey
  const catalog = curve.series.flatMap(binding => definitionsByTarget.value.get(
    targetKey({ ...binding, groupKey: curve.groupKey })) || [])
  if (curveIssue(curve.series, catalog)) {
    cards.value.set(key, { issue: 'unavailable' })
    return
  }
  if (!background || !cards.value.has(key)) cards.value.set(key, { busy: true })
  const metrics = new Map(catalog.map(item => [bindingKey(item), item]))
  const enabled = curve.series.filter(item => item.enabled)
  const meterCount = new Set(enabled.map(item => item.meterId)).size
  const read = async <T,>(meterId: string, fn: () => T | Promise<T>) => {
    try {
      return await fn()
    } catch (error) {
      if (denied(error)) revoke(meterId, run.current)
      throw error
    }
  }
  try {
    const series = await Promise.all(enabled.map(async (binding, index: number) => {
      const definition = metrics.get(bindingKey(binding))
      if (!definition) throw new Error('invalidMetrics')
      const records = await read(binding.meterId, () => run.sampleRecords(definition))
      const result = line(definition, records, binding)
      if (run.current !== generation || (meterCount === 1 && index > 0)) return result
      const summary = await read<D.Summary | null>(binding.meterId, () => run.summary(definition, records))
      return { ...result, summary }
    }))
    if (run.current !== generation) return
    cards.value.set(key, {
      series, meterCount, unit: series[0].definition.unit,
      bounds: run.bounds.length ? run.bounds : combinedRange(series), history: !!run.bounds.length
    })
  } catch (error) {
    if (run.current === generation) cards.value.set(key, {
      issue: apiFailure(error).response?.status === 404 ? 'unavailable' : 'cardLoadFailed'
    })
  }
}
async function loadManual(run: ReturnType<typeof samplingRun>) {
  const meterId = meter.value || undefined
  const groupKey = group.value || undefined
  const metricKey = metric.value || undefined
  const target = meterId && groupKey ? { meterId, groupKey }
    : await run.request(() => energyLatestTarget({ meterId, groupKey, metricKey, ...timeParams(run.bounds) }))
  if (run.current !== generation) return
  if (!target) {
    manualResult.value = { records: [] }
    return
  }
  let available = definitionsByTarget.value.get(targetKey(target)) || []
  if (!available.length) {
    available = (await run.request(() => energyDefinitions(target.meterId))).filter(item => item.groupKey === target.groupKey)
  }
  if (run.current !== generation) return
  const configured = available.find(item => item.metricKey === metricKey)
  if (!available.length || (metricKey && !configured)) {
    manualResult.value = { records: [] }
    return
  }
  const records = await run.sampleRecords(target)
  const latest = records.at(-1)
  const primary = configured || available.find(item => latest?.values.some(value => value.metricKey === item.metricKey &&
    Number.isFinite(value.value))) || available[0]
  const stats = await run.summary(primary, records)
  if (run.current === generation) {
    manualResult.value = { primary, metrics: available, records, bounds: run.bounds.length ? run.bounds : sampleRange(records),
      history: !!run.bounds.length, summary: stats }
  }
}
async function load(background = false) {
  if (!alive || queryUnavailable.value || (background && (loading.value || draftChanged.value || timeSelected.value))) return
  const bounds = historyRange.value
  if (timeSelected.value && !bounds.length) {
    rangeError.value = t('energy.observation.invalidHistoryRange')
    return
  }
  if (bounds.length && typedRange.value) {
    range.value = [...typedRange.value]
    clearDateDraft()
  }
  rangeError.value = ''
  draftChanged.value = false
  const current = ++generation
  const run = samplingRun(current, bounds)
  loading.value = true
  if (!background) {
    cards.value = new Map()
    manualResult.value = null
  }
  manualFailed.value = false
  try {
    if (selection.value === MANUAL) await loadManual(run)
    else await Promise.all(activeCurves.value.map(curve => loadChart(curve, run, background)))
  } catch (error) {
    if (current === generation) {
      manualResult.value = null
      manualFailed.value = true
      if (denied(error)) {
        if (meter.value) {
          meter.value = ''
          void refreshAfterPermissionChange()
        }
      }
    }
  } finally {
    if (current === generation) loading.value = false
  }
}
async function retryCard(key: string) {
  if (loading.value || draftChanged.value) return
  const curve = curveByKey.value.get(key)
  if (!curve || cards.value.get(key)?.busy) return
  loading.value = true
  const current = generation
  try {
    await loadChart(curve, samplingRun(current, historyRange.value))
  } finally {
    if (current === generation) loading.value = false
  }
}
function clearDateDraft() {
  typedRange.value = null
  pickingRange.value = false
}
function commitRange(value: [string, string] | [import("dayjs").Dayjs, import("dayjs").Dayjs] | null) {
  if (value && typeof value[0] !== "string") return
  range.value = value?.map(String) ?? null
  pickingRange.value = false
  if (value?.length === 2) typedRange.value = null
}
function clearPickerDraft(event: Event) {
  if (!(event.target instanceof Element)) return
  if (event.target.closest('.ant-picker-clear')) clearDateDraft()
}
function typeRange(event: Event) {
  if (!(event.currentTarget instanceof HTMLElement) || !(event.target instanceof HTMLInputElement)) return
  // 输入框可能在失焦时删除非法输入，保留用户键入的值供查询校验。
  const fields = [...event.currentTarget.querySelectorAll('.ant-picker-input input')]
  const index = fields.indexOf(event.target)
  if (index < 0) return
  const draft = [...(typedRange.value || range.value || ['', ''])]
  draft[index] = event.target.value
  typedRange.value = draft
  pickingRange.value = false
}
function pickRange(values: unknown[] | null) {
  if (typedRange.value) return
  pickingRange.value = !!values?.some(Boolean) && (!values[0] || !values[1])
}
function restore() {
  range.value = null
  clearDateDraft()
  rangeError.value = ''
  meter.value = ''
  group.value = ''
  metric.value = ''
  manualChosen = false
  selectionLost.value = false
  selection.value = getDefault()
  return catalogFailed.value ? refreshCatalog() : load()
}

watch(meter, () => {
  if (group.value && !groups.value.includes(group.value)) group.value = ''
  if (metric.value && !metricOptions.value.some(item => item.metricKey === metric.value)) metric.value = ''
}, { flush: 'sync' })
watch(group, () => {
  if (metric.value && !metricOptions.value.some(item => item.metricKey === metric.value)) metric.value = ''
}, { flush: 'sync' })
watch([selection, meter, group, metric, range, typedRange, pickingRange], () => {
  draftChanged.value = true
  rangeError.value = ''
  invalidateSamples()
}, { flush: 'sync', deep: true })
watch([timeSelected, manualBlank], ([fixed, blank], [wasFixed, wasBlank]) => {
  if (!fixed && (wasFixed || blank && !wasBlank) && !optionsLoading.value && draftChanged.value) void load()
}, { flush: 'post' })
watch([autoRefresh, timeSelected], ([enabled, fixed]) => {
  clearInterval(refreshTimer)
  if (enabled && !fixed) refreshTimer = setInterval(() => load(true), 5000)
})
onMounted(refreshCatalog)
onBeforeUnmount(() => {
  alive = false
  generation++
  catalogGeneration++
  dispatch()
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
.curve-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-md); min-width: 0; }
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
