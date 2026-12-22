<!--
  文件路径: /frontend-typescript/src/app/quality/views/spc/index.vue
  功能描述: SPC 统计过程控制分析页面
  主要功能:
    - 基于后端 SPC 测量点进行控制图、分布图和过程能力分析
    - 支持分析项目、牌号、时间范围与子组大小筛选
    - 展示异常点、分析结论、原始数据与 CSV 导出
    - 兼容日夜模式与国际化
-->
<template>
  <div class="spc-page page-layout">
    <BaseCard class="spc-workspace-card" :title="$t('quality.spc')" body-class="spc-workspace-body">
      <template #actions>
        <div class="page-actions">
          <ActionButton @click="handleExport">
            <span class="pw-icon"><Download /></span>
            {{ $t('quality.spcPage.form.exportReport') }}
          </ActionButton>
        </div>
      </template>

      <a-form :model="searchForm" class="filter-form" layout="vertical">
        <a-form-item :label="$t('quality.spcPage.form.analysisItem')">
          <a-select :placeholder="$t('quality.spcPage.form.selectAnalysisItem')" v-model:value="searchForm.item">
            <a-select-option v-for="item in analysisItems" :key="item" :value="item">{{ $t(`quality.spcPage.items.${item}`) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="$t('quality.spcPage.form.grade')">
          <a-select :placeholder="$t('quality.spcPage.form.selectGrade')" v-model:value="searchForm.grade" allow-clear>
            <a-select-option v-for="grade in gradeOptions" :key="grade" :value="grade">{{ grade }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="$t('quality.spcPage.form.dateRange')">
          <a-range-picker value-format="YYYY-MM-DD" v-model:value="searchForm.dateRange" :placeholder="[$t('quality.spcPage.form.startDate'), $t('quality.spcPage.form.endDate')]" :separator="$t('quality.spcPage.form.rangeSeparator')" />
        </a-form-item>
        <a-form-item :label="$t('quality.spcPage.form.subgroupSize')">
          <a-select :placeholder="$t('quality.spcPage.form.subgroupSize')" v-model:value="searchForm.subgroupSize">
            <a-select-option v-for="size in subgroupOptions" :key="size" :value="size">{{ String(size) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item class="filter-actions">
          <ActionButton variant="primary" :loading="loading" @click="handleAnalyze">
            <span class="pw-icon"><DataAnalysis /></span>
            {{ $t('quality.spcPage.form.analyze') }}
          </ActionButton>
          <ActionButton @click="handleReset">
            <span class="pw-icon"><Refresh /></span>
            {{ $t('common.reset') }}
          </ActionButton>
        </a-form-item>
      </a-form>

      <div class="spc-results-section spc-print-area">
        <a-row :gutter="24" class="metric-row">
          <a-col v-for="metric in metrics" :key="metric.key" :xs="24" :sm="12" :lg="6">
            <MetricCard
              :title="metric.title"
              :value="metric.value"
              :unit="metric.unit"
              :details="metric.details"
              align="start"
            >
              <template #icon>
                <span class="pw-icon"><component :is="metric.icon" /></span>
              </template>
            </MetricCard>
          </a-col>
        </a-row>

        <a-row :gutter="24" class="chart-row">
          <a-col :xs="24" :lg="16">
            <BaseCard :title="$t(getChartTitleKey(chartType))">
              <template #actions>
                <a-radio-group size="small" class="card-action-segmented" v-model:value="chartType">
                  <a-radio-button value="xbar">{{ $t('quality.spcPage.charts.xbarTab') }}</a-radio-button>
                  <a-radio-button value="r">{{ $t('quality.spcPage.charts.rTab') }}</a-radio-button>
                  <a-radio-button value="s">{{ $t('quality.spcPage.charts.sTab') }}</a-radio-button>
                </a-radio-group>
              </template>
              <div ref="controlChartRef" class="chart-canvas"></div>
            </BaseCard>
          </a-col>
          <a-col :xs="24" :lg="8">
            <BaseCard :title="$t('quality.spcPage.charts.histogram')">
              <div ref="histogramChartRef" class="chart-canvas"></div>
            </BaseCard>
          </a-col>
        </a-row>

        <a-row :gutter="24" class="chart-row">
          <a-col :xs="24" :lg="12">
            <BaseCard :title="$t('quality.spcPage.charts.capability')">
              <div ref="capabilityChartRef" class="chart-canvas chart-canvas--compact"></div>
            </BaseCard>
          </a-col>
          <a-col :xs="24" :lg="12">
            <BaseCard class="table-card" :title="$t('quality.spcPage.charts.abnormal')">
              <div class="table-scroll">
                <a-table class="vibe-table spc-table pw-table-striped" :data-source="abnormalPoints" bordered :scroll="{ x: 'max-content', y: '320' }" :pagination="false">
                  <a-table-column :title="$t('quality.spcPage.charts.subgroup')" data-index="subgroup" :width="90" />
                  <a-table-column align="right" :title="$t('quality.spcPage.charts.value')" data-index="value" :width="120">
                    <template #default="{ record: row }">{{ formatNumber(row.value, 4) }}</template>
                  </a-table-column>
                  <a-table-column :title="$t('quality.spcPage.charts.abnormalType')" data-index="type" :width="140">
                    <template #default="{ record: row }">
                      <a-tag :color="row.type === 'outOfLimit' ? 'error' : 'warning'">
                        {{ $t(`quality.spcPage.abnormal.${row.type}`) }}
                      </a-tag>
                    </template>
                  </a-table-column>
                  <a-table-column :title="$t('quality.spcPage.charts.rule')" :width="160" :min-width="160">
                    <template #default="{ record: row }">{{ $t(`quality.spcPage.abnormal.${row.rule}`) }}</template>
                  </a-table-column>
                  <a-table-column :title="$t('quality.spcPage.charts.time')" data-index="time" :width="170">
                    <template #default="{ record: row }">{{ formatDateTime(row.time) }}</template>
                  </a-table-column>
                </a-table>
              </div>
            </BaseCard>
          </a-col>
        </a-row>

        <BaseCard :title="$t('quality.spcPage.charts.conclusion')">
          <div class="conclusion-section">
            <a-alert :type="conclusion.type" :description="conclusion.description" show-icon :closable="false" :message="conclusion.title" />
            <div class="recommendations">
              <h4>{{ $t('quality.spcPage.charts.recommendations') }}</h4>
              <ul>
                <li v-for="(item, index) in recommendations" :key="index">{{ item }}</li>
              </ul>
            </div>
          </div>
        </BaseCard>

        <BaseCard class="table-card" :title="$t('quality.spcPage.charts.rawData')">
          <template #actions>
            <ActionButton size="small" @click="handleExportData">
              <span class="pw-icon"><Download /></span>
              {{ $t('quality.spcPage.charts.exportData') }}
            </ActionButton>
          </template>
          <div class="table-scroll">
            <a-table class="vibe-table spc-table pw-table-striped" :data-source="rawData" bordered :scroll="{ x: 'max-content', y: '360' }" :pagination="false">
              <a-table-column :title="$t('quality.spcPage.charts.index')" :width="70" />
              <a-table-column :title="$t('quality.spcPage.charts.coilNo')" data-index="coilNo" :width="150" :min-width="150" />
              <a-table-column :title="$t('quality.spcPage.charts.grade')" data-index="grade" :width="100" />
              <a-table-column align="right" :title="$t('quality.spcPage.charts.value')" data-index="value" :width="130">
                <template #default="{ record: row }">{{ formatNumber(row.value, 4) }}</template>
              </a-table-column>
              <a-table-column :title="$t('quality.spcPage.charts.measureTime')" data-index="time" :width="180">
                <template #default="{ record: row }">{{ formatDateTime(row.time) }}</template>
              </a-table-column>
              <a-table-column :title="$t('quality.spcPage.charts.operator')" data-index="operator" :width="130" />
              <a-table-column align="center" :title="$t('quality.spcPage.charts.status')" :width="110">
                <template #default="{ record: row }">
                  <a-tag :color="row.isNormal ? 'success' : 'error'">
                    {{ row.isNormal ? $t('quality.spcPage.status.normalPoint') : $t('quality.spcPage.status.abnormalPoint') }}
                  </a-tag>
                </template>
              </a-table-column>
            </a-table>
          </div>
        </BaseCard>
      </div>
    </BaseCard>
  </div>
</template>

<script setup lang="ts">
import { formatShanghaiDateTime } from '@/utils/date'
type Point = Awaited<ReturnType<typeof getSPCData>>[number]
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { notify } from '@/components/common/pwFeedback'
import { AimOutlined as Aim, AreaChartOutlined as DataAnalysis, LineChartOutlined as DataLine, DownloadOutlined as Download, ReloadOutlined as Refresh, LineChartOutlined as TrendCharts, WarningOutlined as Warning } from '@ant-design/icons-vue'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import MetricCard from '@/components/common/MetricCard.vue'
import { getSPCData, getSPCStats } from '@/app/quality/api'
import { useThemeStore } from '@/store/theme'
import echarts, { getEChartsTheme } from '@/utils/echarts'
import { exportRowsAsCsv } from '@/utils/exportCsv'

const themeStore = useThemeStore()
const { t, tm, locale } = useI18n()

const analysisItems = ['thickness', 'width', 'tensile', 'yield', 'hardness', 'elongation']
const gradeOptions = ['TA1', 'TA2', 'TA3', 'TC4']
const subgroupOptions = [2, 3, 4, 5]

const searchForm = reactive({
  item: 'thickness',
  grade: '',
  dateRange: undefined as [string,string] | undefined,
  subgroupSize: 5
})

const chartType = ref('xbar')
const loading = ref(false)
const rawData = ref<Point[]>([])
const abnormalPoints = ref<{subgroup:number; value:number; type:string; rule:string; time?:string|null}[]>([])
const recommendations = tm('quality.spcPage.recommendations') as string[]

const spcStats = reactive({
  cp: 0,
  cpk: 0,
  sigma: 0,
  defectRate: 0,
  mean: 0,
  ucl: 0,
  lcl: 0,
  usl: 0,
  lsl: 0
})

const conclusion = reactive({
  title: '',
  type: 'info' as 'info' | 'success' | 'warning',
  description: ''
})

const controlChartRef = ref<HTMLElement | null>(null)
const histogramChartRef = ref<HTMLElement | null>(null)
const capabilityChartRef = ref<HTMLElement | null>(null)

let controlChart: ReturnType<typeof echarts.init> | null = null
let histogramChart: ReturnType<typeof echarts.init> | null = null
let capabilityChart: ReturnType<typeof echarts.init> | null = null

const getCssVar = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const formatNumber = (value: unknown, digits = 3) => {
  const number = Number(value)
  return Number.isFinite(number) ? number.toFixed(digits) : '-'
}

const formatDateTime = (value: unknown) => {
  if (!value) return '-'
  return formatShanghaiDateTime(value) || '-'
}

const metricStatus = (value: number) => {
  if (value >= 1.33) return t('quality.spcPage.status.capable')
  if (value >= 1) return t('quality.spcPage.status.normal')
  return t('quality.spcPage.status.insufficient')
}

const metrics = computed(() => [
  {
    key: 'cp',
    title: t('quality.spcPage.stats.cp'),
    value: formatNumber(spcStats.cp, 3),
    unit: '',
    icon: TrendCharts,
    details: [{ label: t('quality.spcPage.charts.status'), value: metricStatus(spcStats.cp) }]
  },
  {
    key: 'cpk',
    title: t('quality.spcPage.stats.cpk'),
    value: formatNumber(spcStats.cpk, 3),
    unit: '',
    icon: Aim,
    details: [{ label: t('quality.spcPage.charts.status'), value: metricStatus(spcStats.cpk) }]
  },
  {
    key: 'sigma',
    title: t('quality.spcPage.stats.sigma'),
    value: formatNumber(spcStats.sigma, 4),
    unit: '',
    icon: DataLine,
    details: [{ label: 'UCL / LCL', value: `${formatNumber(spcStats.ucl, 4)} / ${formatNumber(spcStats.lcl, 4)}` }]
  },
  {
    key: 'defectRate',
    title: t('quality.spcPage.stats.defectRate'),
    value: formatNumber(spcStats.defectRate, 2),
    unit: '%',
    icon: Warning,
    details: [{ label: t('quality.spcPage.charts.abnormal'), value: String(abnormalPoints.value.length) }]
  }
])

const getChartTitleKey = (type: string) => {
  const map:Record<string,string> = {
    xbar: 'quality.spcPage.charts.xbar',
    r: 'quality.spcPage.charts.r',
    s: 'quality.spcPage.charts.s'
  }
  return map[type] || map.xbar
}

const buildParams = () => ({
  item: searchForm.item,
  grade: searchForm.grade || undefined,
  startDate: searchForm.dateRange?.[0] || undefined,
  endDate: searchForm.dateRange?.[1] || undefined,
  subgroupSize: searchForm.subgroupSize
})

const updateConclusion = () => {
  if (!rawData.value.length) {
    conclusion.title = t('common.noData')
    conclusion.type = 'info'
    conclusion.description = t('quality.spcPage.conclusion.emptyDesc')
    return
  }

  if (spcStats.cpk >= 1.33) {
    conclusion.title = t('quality.spcPage.conclusion.excellentTitle')
    conclusion.type = 'success'
    conclusion.description = t('quality.spcPage.conclusion.excellentDesc', { cpk: formatNumber(spcStats.cpk, 2) })
  } else if (spcStats.cpk >= 1) {
    conclusion.title = t('quality.spcPage.conclusion.goodTitle')
    conclusion.type = 'success'
    conclusion.description = t('quality.spcPage.conclusion.goodDesc', { cpk: formatNumber(spcStats.cpk, 2) })
  } else {
    conclusion.title = t('quality.spcPage.conclusion.improveTitle')
    conclusion.type = 'warning'
    conclusion.description = t('quality.spcPage.conclusion.improveDesc', { cpk: formatNumber(spcStats.cpk, 2) })
  }
}

const buildAbnormalPoints = () => {
  abnormalPoints.value = rawData.value
    .filter(item => !item.isNormal)
    .map(item => ({
      subgroup: Math.ceil(item.id / searchForm.subgroupSize),
      value: Number(item.value),
      type: Number(item.value) > spcStats.ucl || Number(item.value) < spcStats.lcl ? 'outOfLimit' : 'trend',
      rule: Number(item.value) > spcStats.ucl ? 'aboveUcl' : 'belowLcl',
      time: item.time
    }))
}

const getSubgroups = () => {
  const subgroupSize = searchForm.subgroupSize
  const subgroupCount = Math.floor(rawData.value.length / subgroupSize)
  const subgroups = []

  for (let index = 0; index < subgroupCount; index += 1) {
    const values = rawData.value
      .slice(index * subgroupSize, (index + 1) * subgroupSize)
      .map(item => Number(item.value))
      .filter(Number.isFinite)

    if (!values.length) continue

    const mean = values.reduce((sum, value) => sum + value, 0) / values.length
    const range = Math.max(...values) - Math.min(...values)
    const std = Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length)
    subgroups.push({ mean, range, std })
  }

  return subgroups
}

const initControlChart = () => {
  if (!controlChartRef.value) return
  controlChart?.dispose()
  controlChart = echarts.init(controlChartRef.value, getEChartsTheme(themeStore.theme))

  const subgroups = getSubgroups()
  if (!subgroups.length) {
    controlChart.setOption(emptyChartOption())
    return
  }

  const dataMap:Record<string,number[]> = {
    xbar: subgroups.map(item => item.mean),
    r: subgroups.map(item => item.range),
    s: subgroups.map(item => item.std)
  }
  const chartData = dataMap[chartType.value] || dataMap.xbar
  const xAxisData = chartData.map((_, index) => index + 1)
  const center = chartData.reduce((sum, value) => sum + value, 0) / chartData.length
  const upper = chartType.value === 'xbar' ? spcStats.ucl : Math.max(...chartData) * 1.15
  const lower = chartType.value === 'xbar' ? spcStats.lcl : Math.max(0, Math.min(...chartData) * 0.85)

  controlChart.setOption({
    legend: {
      top: 4,
      right: 24,
      data: [t('quality.spcPage.charts.value'), 'UCL', 'LCL', 'CL'],
      textStyle: { color: getCssVar('--text-secondary') }
    },
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 24, top: 56, bottom: 36 },
    xAxis: {
      type: 'category',
      data: xAxisData,
      name: t('quality.spcPage.charts.subgroupNo')
    },
    yAxis: {
      type: 'value',
      name: t('quality.spcPage.charts.value')
    },
    series: [
      {
        name: t('quality.spcPage.charts.value'),
        type: 'line',
        data: chartData,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2, color: getCssVar('--primary') },
        itemStyle: { color: getCssVar('--primary') }
      },
      buildLimitLineSeries('UCL', xAxisData, upper, getCssVar('--danger')),
      buildLimitLineSeries('LCL', xAxisData, lower, getCssVar('--danger')),
      buildLimitLineSeries('CL', xAxisData, center, getCssVar('--success'))
    ]
  })
}

const initHistogramChart = () => {
  if (!histogramChartRef.value) return
  histogramChart?.dispose()
  histogramChart = echarts.init(histogramChartRef.value, getEChartsTheme(themeStore.theme))

  const values = rawData.value.map(item => Number(item.value)).filter(Number.isFinite)
  if (!values.length) {
    histogramChart.setOption(emptyChartOption())
    return
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const binCount = 12
  const binWidth = max === min ? 1 : (max - min) / binCount
  const bins = Array(binCount).fill(0)

  values.forEach(value => {
    const binIndex = Math.min(Math.floor((value - min) / binWidth), binCount - 1)
    bins[binIndex] += 1
  })

  histogramChart.setOption({
    legend: {
      top: 4,
      right: 16,
      data: [t('quality.spcPage.charts.frequency')],
      textStyle: { color: getCssVar('--text-secondary') }
    },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 44, right: 20, top: 56, bottom: 56 },
    xAxis: {
      type: 'category',
      data: bins.map((_, index) => formatNumber(min + index * binWidth, 3)),
      axisLabel: { rotate: 35 }
    },
    yAxis: { type: 'value', name: t('quality.spcPage.charts.frequency') },
    series: [{
      name: t('quality.spcPage.charts.frequency'),
      type: 'bar',
      data: bins,
      itemStyle: { color: getCssVar('--primary'), borderRadius: [6, 6, 0, 0] }
    }]
  })
}

const initCapabilityChart = () => {
  if (!capabilityChartRef.value) return
  capabilityChart?.dispose()
  capabilityChart = echarts.init(capabilityChartRef.value, getEChartsTheme(themeStore.theme))

  if (!rawData.value.length || !spcStats.sigma) {
    capabilityChart.setOption(emptyChartOption())
    return
  }

  const start = spcStats.lsl - (spcStats.usl - spcStats.lsl) * 0.2
  const end = spcStats.usl + (spcStats.usl - spcStats.lsl) * 0.2
  const points = 80
  const xData = []
  const yData = []

  for (let index = 0; index <= points; index += 1) {
    const x = start + ((end - start) * index) / points
    const y = (1 / (spcStats.sigma * Math.sqrt(2 * Math.PI))) *
      Math.exp(-((x - spcStats.mean) ** 2) / (2 * spcStats.sigma ** 2))
    xData.push(formatNumber(x, 3))
    yData.push(Number(y.toFixed(4)))
  }

  capabilityChart.setOption({
    legend: {
      top: 4,
      right: 24,
      data: [t('quality.spcPage.charts.distribution'), 'LSL', 'USL', 'Mean'],
      textStyle: { color: getCssVar('--text-secondary') }
    },
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 24, top: 56, bottom: 42 },
    xAxis: { type: 'category', data: xData },
    yAxis: { type: 'value', name: t('quality.spcPage.charts.density') },
    series: [
      {
        name: t('quality.spcPage.charts.distribution'),
        type: 'line',
        data: yData,
        smooth: true,
        symbol: 'none',
        lineStyle: { color: getCssVar('--primary'), width: 2 },
        areaStyle: { color: getCssVar('--chart-area-weak') }
      },
      buildVerticalLineSeries('LSL', xData, spcStats.lsl, Math.max(...yData), getCssVar('--warning')),
      buildVerticalLineSeries('USL', xData, spcStats.usl, Math.max(...yData), getCssVar('--warning')),
      buildVerticalLineSeries('Mean', xData, spcStats.mean, Math.max(...yData), getCssVar('--success'))
    ]
  })
}

const buildLimitLineSeries = (name: string, xAxisData: (string | number)[], value: unknown, color: string) => ({
  name,
  type: 'line',
  data: xAxisData.map(() => value),
  symbol: 'none',
  lineStyle: { color, width: 1.5, type: 'dashed' },
  tooltip: { valueFormatter: (item:unknown) => formatNumber(item, 4) }
})

const buildVerticalLineSeries = (name: string, xData: (string|number)[], value: unknown, maxValue:number, color: string) => {
  const target = formatNumber(value, 3)
  const index = xData.findIndex(item => Number(item) >= Number(target))
  const data = Array(xData.length).fill(null)
  if (index >= 0) data[index] = maxValue
  return {
    name,
    type: 'bar',
    barWidth: 2,
    data,
    itemStyle: { color },
    tooltip: { valueFormatter: () => target }
  }
}

const emptyChartOption = () => ({
  title: {
    text: t('common.noData'),
    left: 'center',
    top: 'middle',
    textStyle: { color: getCssVar('--text-tertiary'), fontSize: 14, fontWeight: 500 }
  },
  xAxis: { show: false },
  yAxis: { show: false },
  series: []
})

const initCharts = () => {
  initControlChart()
  initHistogramChart()
  initCapabilityChart()
}

const handleAnalyze = async () => {
  loading.value = true
  try {
    const params = buildParams()
    const [dataRes, statsRes] = await Promise.all([
      getSPCData(params),
      getSPCStats(params)
    ])

    rawData.value = dataRes || []
    Object.assign(spcStats, {
      cp: Number(statsRes?.cp || 0),
      cpk: Number(statsRes?.cpk || 0),
      sigma: Number(statsRes?.sigma || 0),
      defectRate: Number(statsRes?.defectRate || 0),
      mean: Number(statsRes?.mean || 0),
      ucl: Number(statsRes?.ucl || 0),
      lcl: Number(statsRes?.lcl || 0),
      usl: Number(statsRes?.usl || 0),
      lsl: Number(statsRes?.lsl || 0)
    })
    buildAbnormalPoints()
    updateConclusion()
    await nextTick()
    initCharts()
    window.setTimeout(() => {
      handleResize()
    }, 120)
  } catch (error) {
    console.error(t('quality.spcPage.messages.analyzeFailed'), error)
    notify.error(t('quality.spcPage.messages.analyzeFailed'))
  } finally {
    loading.value = false
  }
}

const handleReset = () => {
  searchForm.item = 'thickness'
  searchForm.grade = ''
  searchForm.dateRange = undefined
  searchForm.subgroupSize = 5
  handleAnalyze()
}

const handleExport = () => {
  if (!rawData.value.length) {
    notify.warning(t('common.noData'))
    return
  }

  nextTick(() => {
    handleResize()
    document.body.classList.add('spc-printing')
    window.addEventListener('afterprint', () => {
      document.body.classList.remove('spc-printing')
    }, { once: true })
    window.print()
  })
}

const handleExportData = () => {
  const exported = exportRowsAsCsv({
    filename: `spc-raw-data-${Date.now()}.csv`,
    headers: [
      { label: t('quality.spcPage.charts.index'), value: (_:Point, index:number) => index + 1 },
      { key: 'coilNo', label: t('quality.spcPage.charts.coilNo') },
      { key: 'grade', label: t('quality.spcPage.charts.grade') },
      { label: t('quality.spcPage.charts.value'), value: (row:Point) => formatNumber(row.value, 4) },
      { label: t('quality.spcPage.charts.measureTime'), value: (row:Point) => formatDateTime(row.time) },
      { key: 'operator', label: t('quality.spcPage.charts.operator') },
      {
        label: t('quality.spcPage.charts.status'),
        value: (row:Point) => row.isNormal ? t('quality.spcPage.status.normalPoint') : t('quality.spcPage.status.abnormalPoint')
      }
    ],
    rows: rawData.value
  })

  if (!exported) {
    notify.warning(t('common.noData'))
    return
  }
  notify.success(t('quality.spcPage.messages.exportDataSuccess'))
}

const handleResize = () => {
  controlChart?.resize()
  histogramChart?.resize()
  capabilityChart?.resize()
}

onMounted(() => {
  handleAnalyze()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  controlChart?.dispose()
  histogramChart?.dispose()
  capabilityChart?.dispose()
  window.removeEventListener('resize', handleResize)
})

watch(chartType, () => nextTick(initControlChart))
watch(() => themeStore.theme, () => nextTick(initCharts))
</script>

<style scoped>
.spc-page {
  animation: fadeIn var(--transition-normal);
}

.spc-workspace-card :deep(.spc-workspace-body) {
  padding: 0;
}

.page-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}

.filter-form {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(140px, 0.8fr) minmax(280px, 1.3fr) minmax(130px, 0.6fr) auto;
  gap: 16px;
  align-items: end;
  padding: 24px;
  border-bottom: 1px solid var(--border-secondary);
}

.filter-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.filter-form :deep(.ant-form-item-label) {
  margin-bottom: 8px;
  padding: 0;
  color: var(--text-secondary);
  font-weight: 520;
  line-height: 1.2;
}

.filter-form :deep(.ant-select),
.filter-form :deep(.ant-picker) {
  width: 100%;
}

.filter-actions :deep(.ant-form-item-control-input-content) {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  flex-wrap: nowrap;
}

.spc-results-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 24px;
}

.metric-row,
.chart-row {
  margin-bottom: 0;
}

.metric-row .ant-col,
.chart-row .ant-col {
  margin-bottom: 0;
}

.chart-canvas {
  width: 100%;
  height: 360px;
}

.chart-canvas--compact {
  height: 320px;
}

.table-card :deep(.base-card__body) {
  padding: 0;
}

.table-scroll {
  width: 100%;
  padding: 24px;
  overflow: hidden;
}

.spc-table {
  width: 100%;
}

.spc-table :deep(.ant-tag) {
  min-width: 56px;
  justify-content: center;
  font-weight: 590;
}

.conclusion-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.recommendations h4 {
  margin: 0 0 10px;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 590;
}

.recommendations ul {
  display: grid;
  gap: 8px;
  margin: 0;
  padding-left: 18px;
}

.recommendations li {
  color: var(--text-secondary);
  line-height: 1.6;
}

@media (max-width: 1280px) {
  .filter-form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .filter-actions :deep(.ant-form-item-control-input-content) {
    justify-content: flex-start;
  }
}

@media print {
  :global(body.spc-printing *) {
    visibility: hidden !important;
  }

  :global(body.spc-printing .spc-print-area),
  :global(body.spc-printing .spc-print-area *) {
    visibility: visible !important;
  }

  :global(body.spc-printing .spc-print-area) {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
  }

  :global(body) {
    background: #fff !important;
  }

  :global(.app-sidebar),
  :global(.layout-sidebar),
  :global(.sidebar),
  :global(.app-header),
  :global(.layout-header),
  :global(.topbar),
  .filter-form,
  .page-actions {
    display: none !important;
  }

  .spc-page,
  .spc-print-area {
    padding: 0 !important;
    animation: none !important;
  }

  .spc-print-area {
    gap: 12px;
  }

  .metric-row,
  .chart-row {
    display: flex;
    margin-left: -5px !important;
    margin-right: -5px !important;
  }

  .metric-row :deep(.ant-col),
  .chart-row :deep(.ant-col) {
    padding-left: 5px !important;
    padding-right: 5px !important;
    margin-bottom: 12px;
  }

  :deep(.base-card) {
    break-inside: avoid;
    background: #fff !important;
    color: #111 !important;
    border: 1px solid #d8dde7 !important;
    box-shadow: none !important;
  }

  :deep(.base-card__header),
  .table-scroll {
    border-color: #d8dde7 !important;
  }

  .chart-canvas,
  .chart-canvas--compact {
    height: 260px;
  }

  .table-scroll {
    padding: 12px;
    overflow: visible;
  }

  .spc-table {
    max-height: none !important;
  }

  @page {
    size: A4 landscape;
    margin: 10mm;
  }
}

@media (max-width: 768px) {
  .page-actions {
    justify-content: flex-start;
  }

  .filter-form {
    grid-template-columns: 1fr;
  }

  .filter-actions :deep(.ant-form-item-control-input-content) {
    flex-wrap: wrap;
  }

  .chart-canvas,
  .chart-canvas--compact {
    height: 300px;
  }

  .table-scroll {
    padding: 16px;
  }

  .spc-results-section,
  .filter-form {
    padding: 18px;
  }
}
</style>
