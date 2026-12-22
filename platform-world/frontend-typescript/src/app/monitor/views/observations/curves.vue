<!-- 温度、传动和清洗共用的过程历史曲线页面。 -->
<template>
  <div class="page-layout curve-page">
    <BaseCard :title="t(route.meta.titleKey ?? '')">
      <template #actions>
        <div class="table-actions">
          <label class="card-action-switch">
            <span>{{ equipmentText('autoRefresh') }}</span>
            <a-switch :aria-label="equipmentText('autoRefresh')" v-model:checked="autoRefresh" />
          </label>
          <ActionButton :disabled="loading || initializing" @click="retry">{{ equipmentText('refresh') }}</ActionButton>
        </div>
      </template>
      <a-form class="curve-toolbar pw-card-tools" @submit.prevent="submit" layout="vertical">
        <a-form-item :label="equipmentText('deviceOrSource')">
          <a-select :placeholder="tr('allHistorySources')" @change="selectSource" v-model:value="draft.equipmentId" allow-clear show-search option-filter-prop="label">
            <a-select-option value="" :label="tr('allHistorySources')">{{ tr('allHistorySources') }}</a-select-option>
            <a-select-option v-for="device in devices" :key="device.equipmentId" :value="device.equipmentId" :label="deviceName(device)">{{ deviceName(device) }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="equipmentText('taskNo')" :help="taskError">
          <a-auto-complete :options="taskOptions" :filter-option="false" @keydown.enter.prevent :placeholder="tr('chooseHistoryTask')" v-model:value="draft.taskNo" @update:value="editTask" allow-clear />
        </a-form-item>
        <div class="curve-time-actions">
          <a-form-item class="curve-time-range" :label="tr('historyTimeRange')" @input.capture="typeRange" :help="formError">
            <a-range-picker value-format="YYYY-MM-DD HH:mm:ss" format="YYYY-MM-DD HH:mm:ss" :value="draft.range ?? undefined"
              @update:value="value => { draft.range = value ? [String(value[0]), String(value[1])] : null; editRange() }" :show-time="true" :separator="'–'" @calendar-change="pickRange"
              :placeholder="[t('common.rangeStart'), t('common.rangeEnd')]" />
          </a-form-item>
          <a-form-item class="curve-filter-actions">
            <div class="table-actions">
              <ActionButton native-type="submit" variant="primary" :disabled="!devices.length">{{ equipmentText('search') }}</ActionButton>
              <ActionButton :disabled="!devices.length" @click="restore">{{ $t('common.reset') }}</ActionButton>
            </div>
          </a-form-item>
        </div>
        <div v-if="appliedSource || applied?.taskNo" class="pw-card-tool-readouts">
          <div v-if="appliedSource" class="pw-card-tool-field">
            <span class="pw-card-tool-label">{{ tr('appliedHistorySource') }}</span>
            <span class="pw-card-tool-value">{{ appliedSource }}</span>
          </div>
          <div v-if="applied?.taskNo" class="pw-card-tool-field">
            <span class="pw-card-tool-label">{{ displayedMode === 'latest' ? tr('recentHistoryTask') : equipmentText('currentTask') }}</span>
            <span class="pw-card-tool-value">{{ applied.taskNo }}</span>
          </div>
        </div>
      </a-form>
      <a-alert v-if="failed || taskOptionsFailed" type="error" show-icon :closable="false" :message="requestError ? tr(requestError) : equipmentText('loadFailed')">
        <template #action>
          <ActionButton @click="retry">{{ tr('retry') }}</ActionButton>
        </template>
      </a-alert>
      <p v-if="(loading || initializing) && !result" class="curve-message" role="status">{{ t('common.loading') }}</p>
      <p v-else-if="emptyMessage" class="curve-message" role="status">{{ emptyMessage }}</p>
      <div v-if="groups.length" class="curve-grid">
        <CurveChart v-for="group in groups" :key="group.curveGroupKey" :group="group" :range="appliedRange" />
      </div>
    </BaseCard>
  </div>
</template>

<script setup lang="ts">
import { apiFailure } from '@/types/api'
import type * as D from '@/app/monitor/types'
import type * as E from '@/app/equipment/types'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import ActionButton from '@/components/common/ActionButton.vue'
import { sourceLabel } from '@/app/equipment/components/observations/columnModel'
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime, shanghaiInputToRfc3339 } from '@/utils/date'
import CurveChart from '../../components/observations/CurveChart.vue'
import { historyCurves, historyDefaultContext, monitorOptions } from '../../api/observations'

const { t, locale } = useI18n()
const route = useRoute()
const tr = (key: string, params?: Record<string, unknown>) => t(`monitor.observation.${key}`, params ?? {})
const equipmentText = (key: string) => t(`equipment.observation.${key}`)
const category = computed(() => route.meta.observationCategory)
const devices = ref<E.Device[]>([])
const draft = reactive<{ equipmentId: string; taskNo: string; range: [string, string] | null }>({ equipmentId: '', taskNo: '', range: null })
const draftDirty = ref(false)
const formError = ref('')
const taskError = ref('')
const recentTasks = ref<E.Task[]>([])
const taskOptionsFailed = ref(false)
const applied = ref<D.Anchor | null>(null)
const appliedRange = computed(() => applied.value ? [applied.value.from, applied.value.to] : [])
const appliedSource = computed(() => {
  const id = applied.value?.equipmentId
  const device = devices.value.find(item => item.equipmentId === id)
  return device ? deviceName(device) : id
})
const appliedMode = ref('latest')
const displayedMode = ref('latest')
const result = ref<D.History | null>(null)
const hasCurves = ref<boolean | null>(null)
const loading = ref(false)
const initializing = ref(false)
const failed = ref(false)
const requestError = ref('')
const autoRefresh = ref(false)
let defaultSource = ''
let taskDiscovery: { equipmentId?: string; taskNo?: string } | null = null
let draftRawRange: string[] | null = null
let explicitRange = false
let typedRange: string[] | null = null
let rangePending = false
let generation = 0
let tasksGeneration = 0
let devicesGeneration = 0
let timer: number | undefined

function drawable(point: D.ChartPoint) { return point.present !== false && Number.isFinite(point.value) }
const groups = computed(() => result.value?.groups.filter(group =>
  group.series.some(series => series.points.some(drawable))) ?? [])
const emptyMessage = computed(() => {
  if (failed.value || loading.value || initializing.value) return ''
  if (!devices.value.length) return tr('noDevices')
  if (hasCurves.value === false) return tr('noCurves')
  if (!groups.value.length) return tr(appliedMode.value === 'task' ? 'noHistoryTaskSamples' : 'noHistorySamples')
  return ''
})

function deviceName(device: E.Device) {
  return sourceLabel(device, locale.value.startsWith('en') ? device.nameEn : device.nameZh)
}

function supersede() {
  generation++
  loading.value = false
  failed.value = false
  requestError.value = ''
}

function markRangeEdited() {
  draftRawRange = null
  draftDirty.value = true
  formError.value = ''
}

function editRange() {
  if (!draft.range?.length) typedRange = null
  explicitRange = Boolean((typedRange ?? draft.range)?.some(Boolean))
  rangePending = false
  markRangeEdited()
}

function typeRange(event: Event) {
  if (!(event.target instanceof HTMLInputElement) || !(event.currentTarget instanceof HTMLElement)) return
  // Preserve typed values before the picker restores cleared or rejected input.
  const inputs = [...event.currentTarget.querySelectorAll('input')]
  const index = inputs.indexOf(event.target)
  if (index < 0) return
  typedRange ??= inputs.map(input => input.value)
  typedRange[index] = event.target.value
  explicitRange = typedRange.some(Boolean)
  rangePending = false
  markRangeEdited()
}

function pickRange() {
  typedRange = null
  explicitRange = true
  rangePending = true
  markRangeEdited()
}

function editTask() {
  draftDirty.value = true
  taskError.value = ''
}

const taskOptions = computed(() => {
  const term = (draft.taskNo ?? '').toUpperCase().trim()
  return recentTasks.value.filter(item => item.taskNo.includes(term)).map(item => ({ value: item.taskNo }))
})

function selectSource() {
  draftDirty.value = true
  recentTasks.value = []
  formError.value = ''
  return loadTaskOptions()
}

async function loadTaskOptions() {
  const requestedSource = draft.equipmentId
  const requestedCategory = category.value
  const current = ++tasksGeneration
  taskOptionsFailed.value = false
  if (!requestedSource || !requestedCategory) return
  try {
    const context = await historyDefaultContext({ equipmentId: requestedSource, category: requestedCategory })
    if (current === tasksGeneration) recentTasks.value = context.recentTasks
  } catch {
    if (current === tasksGeneration) taskOptionsFailed.value = true
  }
}

function syncDraft(anchor: D.Anchor | null, task?: string) {
  if (draftDirty.value) return
  Object.assign(draft, {
    taskNo: anchor?.taskNo ?? task ?? '',
    range: anchor ? [formatShanghaiDateTime(anchor.from), formatShanghaiDateTime(anchor.to)] : null
  })
  draftRawRange = anchor ? [anchor.from, anchor.to] : null
  explicitRange = false
  typedRange = null
  rangePending = false
}

async function refresh() {
  if (!devices.value.length || !category.value || loading.value) return
  const requestedCategory = category.value
  const mode = appliedMode.value
  const discovery = mode === 'task' ? taskDiscovery : { equipmentId: defaultSource || undefined }
  const current = ++generation
  loading.value = true
  failed.value = false
  requestError.value = ''
  try {
    let conditions = applied.value
    let context = null
    if (mode !== 'fixed') {
      context = await historyDefaultContext({ category: requestedCategory, ...discovery })
      if (current !== generation) return
      const anchor = context.anchor
      conditions = anchor ? { equipmentId: anchor.equipmentId, taskNo: anchor.taskNo, from: anchor.from, to: anchor.to } : null
    }
    const response = conditions ? await historyCurves({ ...conditions, category: requestedCategory }, locale.value) : null
    if (current !== generation) return
    if (context) {
      hasCurves.value = context.hasCurves
      if (!draftDirty.value) recentTasks.value = context.recentTasks
      syncDraft(context.anchor, discovery?.taskNo)
    }
    applied.value = conditions
    displayedMode.value = mode === 'latest' ? 'latest' : 'fixed'
    result.value = response
    if (response) hasCurves.value = response.groups.length > 0
    failed.value = false
    if (mode === 'task' && conditions) {
      appliedMode.value = 'fixed'
      taskDiscovery = null
    }
  } catch (error) {
    if (current === generation) {
      failed.value = true
      const status = apiFailure(error).response?.status ?? apiFailure(error).code
      if (status === 403) requestError.value = 'historySourceForbidden'
      if (status === 503) requestError.value = 'historyTargetUnavailable'
      if ((apiFailure(error).response?.data?.errorCode ?? apiFailure(error).message) === 'equipment_observation.invalid_task') {
        requestError.value = 'invalidHistoryTask'
      }
    }
  } finally {
    if (current === generation) loading.value = false
  }
}

function submit() {
  formError.value = ''
  taskError.value = ''
  const input = draft.taskNo ?? ''
  const task = input.replace(/^[\x09-\x0d\x1c-\x20]+|[\x09-\x0d\x1c-\x20]+$/g, '')
  if (input && !/^[A-Za-z0-9_.-]{1,50}$/.test(task)) {
    taskError.value = tr('invalidHistoryTask')
    return
  }
  const taskNo = task.toUpperCase() || undefined
  const source = draft.equipmentId || undefined
  if (taskNo && !explicitRange) {
    if (loading.value && appliedMode.value === 'task' &&
        taskDiscovery?.taskNo === taskNo && taskDiscovery.equipmentId === source) return
    taskDiscovery = { equipmentId: source, taskNo }
    appliedMode.value = 'task'
    draftDirty.value = false
    applied.value = null
    result.value = null
    hasCurves.value = null
    supersede()
    return refresh()
  }
  const range = draftRawRange ?? (typedRange ?? draft.range)?.map(shanghaiInputToRfc3339)
  if (rangePending || !range || range.length !== 2 || !range.every(Boolean) || range[1] < range[0]) {
    formError.value = tr(explicitRange ? 'invalidHistoryRange' : 'chooseRange')
    return
  }
  const equipmentId = source ?? applied.value?.equipmentId
  if (!equipmentId) {
    formError.value = tr('chooseDevice')
    return
  }
  const conditions = { equipmentId, taskNo, from: range[0], to: range[1] }
  const changed = JSON.stringify(conditions) !== JSON.stringify(applied.value)
  if (!changed && appliedMode.value === 'fixed' && loading.value) return
  if (changed) result.value = null
  applied.value = conditions
  appliedMode.value = 'fixed'
  taskDiscovery = null
  displayedMode.value = 'fixed'
  formError.value = ''
  draft.taskNo = conditions.taskNo || ''
  draftDirty.value = false
  supersede()
  return refresh()
}

function restore() {
  const source = draft.equipmentId || ''
  const samePendingDefault = loading.value && appliedMode.value === 'latest' && defaultSource === source
  tasksGeneration++
  taskOptionsFailed.value = false
  draftDirty.value = false
  draftRawRange = null
  explicitRange = false
  typedRange = null
  rangePending = false
  formError.value = ''
  taskError.value = ''
  if (samePendingDefault) return
  defaultSource = source
  taskDiscovery = null
  appliedMode.value = 'latest'
  supersede()
  if (defaultSource && defaultSource !== applied.value?.equipmentId) {
    result.value = null
    applied.value = null
  }
  return refresh()
}

async function initialize() {
  if (initializing.value) return
  const current = ++devicesGeneration
  initializing.value = true
  failed.value = false
  try {
    const available = await monitorOptions()
    if (current !== devicesGeneration) return
    devices.value = available
    await refresh()
  } catch {
    if (current === devicesGeneration) failed.value = true
  } finally {
    if (current === devicesGeneration) initializing.value = false
  }
}

function retry() {
  if (taskOptionsFailed.value && draft.equipmentId) loadTaskOptions()
  return devices.value.length ? refresh() : initialize()
}

function scheduleRefresh() {
  window.clearInterval(timer)
  if (autoRefresh.value && category.value) timer = window.setInterval(() => {
    if (appliedMode.value !== 'task') refresh()
  }, 5000)
}

watch([autoRefresh, category], scheduleRefresh)
watch(category, () => {
  supersede()
  tasksGeneration++
  taskOptionsFailed.value = false
  applied.value = null
  appliedMode.value = 'latest'
  result.value = null
  hasCurves.value = null
  recentTasks.value = []
  defaultSource = ''
  taskDiscovery = null
  draftDirty.value = false
  draftRawRange = null
  explicitRange = false
  typedRange = null
  rangePending = false
  formError.value = ''
  taskError.value = ''
  Object.assign(draft, { equipmentId: '', taskNo: '', range: null })
  refresh()
})
watch(locale, () => { supersede(); refresh() })
onMounted(initialize)
onBeforeUnmount(() => {
  generation++
  tasksGeneration++
  devicesGeneration++
  window.clearInterval(timer)
})
</script>

<style scoped>
.curve-page { --curve-inset: var(--space-lg); min-width: 0; }
.curve-page :deep(.base-card) { height: auto; min-width: 0; }
.curve-page :deep(.base-card__header) { padding-block: 10px; flex-wrap: wrap; }
.curve-page :deep(.base-card__actions) { min-width: 0; max-width: 100%; margin-inline-start: auto; }
.curve-toolbar {
  display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px var(--space-md);
  margin: 0 calc(-1 * var(--curve-inset)) 16px;
  padding: 0 var(--curve-inset) var(--space-md); border-bottom: 1px solid var(--border-secondary);
}
.curve-toolbar :deep(.ant-form-item) { flex: 1 1 175px; min-width: 0; }
.curve-toolbar :deep(.ant-select), .curve-toolbar :deep(.ant-select-auto-complete), .curve-toolbar :deep(.ant-picker) { width: 100%; min-width: 0; }
.curve-time-actions { display: flex; flex: 2 1 490px; flex-wrap: wrap; align-items: end; gap: inherit; min-width: 0; }
.curve-toolbar .curve-time-range { flex: 1 1 330px; }
.curve-toolbar .curve-filter-actions { flex: 0 1 auto; margin-inline-start: auto; }
.curve-grid { display: grid; gap: var(--space-md); min-width: 0; }
.curve-message { color: var(--text-secondary); text-align: center; padding: var(--space-md); }
@media (max-width: 768px) { .curve-page { --curve-inset: 18px; } }
@media (max-width: 600px) {
  /* Keep the open navigation usable above the curve page at phone widths. */
  :global(.main-layout:has(.curve-page)) { flex-direction: column; }
  :global(.main-layout:has(.curve-page) > .main-container) { flex: 1; min-height: 0; height: auto; }
  :global(.main-layout:has(.curve-page):not(:has(> .main-container-sidebar-hidden)) > .sidebar) {
    width: 100% !important; max-height: min(150px, 22dvh);
    flex: none; border-right: 0; border-bottom: 1px solid var(--border-primary);
  }
  :global(.main-layout:has(.curve-page):not(:has(> .main-container-sidebar-hidden)) .sidebar-brand-footer) {
    display: none;
  }
}
</style>
