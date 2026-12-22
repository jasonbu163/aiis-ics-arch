<!--
  文件路径: /frontend-typescript/src/app/performance/components/SplitMergeActionDialog.vue
  功能描述: 分卷管理页的分/合卷标准弹窗
  主要功能:
    - 在弹窗内切换 split / merge 模式
    - 复用来源选择、卷重分配和 lineage 审计摘要组件
    - 通过模块 API facade 提交 B17 transform 请求
-->
<template>
  <a-modal class="standard-form-dialog split-merge-action-dialog" :title="$t('performance.splitManagement.dialog.title')" width="min(1040px, 94vw)" destroy-on-close :open="visible" mask-closable @cancel="handleBeforeClose(() => { visible = false })">
    <div class="split-merge-action-dialog__content">
      <div class="split-merge-action-dialog__toolbar">
        <TransformModeTabs :model-value="mode" @update:model-value="handleModeChange" />
        <ActionButton variant="refresh" size="small" :loading="loadingSources" @click="emit('refreshSources')">
          {{ $t('common.refresh') }}
        </ActionButton>
      </div>

      <PerformanceSourcePicker
        :mode="mode"
        :candidates="candidates"
        :selected-ids="selectedSourceIds"
        :summaries="dialogSummaries"
        :loading="loadingSources"
        @update:selected-ids="handleSourceChange"
        @refresh="emit('refreshSources')"
      />

      <AllocationEditor
        :mode="mode"
        :split-targets="splitTargets"
        :merge-target="mergeTarget"
        :merge-allocations="mergeAllocations"
        :selected-sources="selectedSources"
        :summaries="dialogSummaries"
        @add-split-target="addSplitTarget"
        @remove-split-target="removeSplitTarget"
        @update-split-target="updateSplitTarget"
        @update-merge-target="updateMergeTarget"
        @update-merge-allocation="updateMergeAllocation"
      />

      <a-form layout="vertical">
        <a-form-item :label="$t('performance.splitWorkbench.submit.reason')">
          <a-textarea :placeholder="$t('performance.splitWorkbench.submit.reasonPlaceholder')" v-model:value="reason" :auto-size="{ minRows: 2, maxRows: 4 }" />
        </a-form-item>
      </a-form>

      <LineageAuditSummary
        :transform="latestTransform ?? undefined"
        :error-code="businessErrorCode"
      />
    </div>

    <template #footer>
      <div class="split-merge-action-dialog__footer">
        <ActionButton variant="secondary" @click="requestClose">
          {{ $t('common.cancel') }}
        </ActionButton>
        <ActionButton variant="primary" :loading="submitting" @click="handleSubmit">
          {{ $t(`performance.splitWorkbench.actions.submit.${mode}`) }}
        </ActionButton>
      </div>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import type { Source, Summaries, Allocation, Split, Transform, Summary } from '../types'
import { apiFailure } from '@/types/api'
import type { PropType } from 'vue'
import { computed, reactive, ref, watch } from 'vue'
import { notify, confirmAction } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import ActionButton from '@/components/common/ActionButton.vue'
import TransformModeTabs from './TransformModeTabs.vue'
import PerformanceSourcePicker from './PerformanceSourcePicker.vue'
import AllocationEditor from './AllocationEditor.vue'
import LineageAuditSummary from './LineageAuditSummary.vue'
import { createMergeTransform } from '@/app/performance/api/transform'
import { createSplitTransform } from '@/app/performance/api/transform'
import { getPerformanceLineageSummary } from '@/app/performance/api/lineage'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  candidates: {
    type: Array as PropType<Source[]>,
    default: () => []
  },
  summaries: {
    type: Object as PropType<Summaries>,
    default: () => ({})
  },
  loadingSources: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{ 'update:modelValue': [visible: boolean]; submitted: [result: import('../types').Transform]; refreshSources: [] }>()
const { t, te } = useI18n()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const mode = ref<'split' | 'merge'>('split')
const selectedSourceIds = ref<number[]>([])
const dialogSummaries = reactive<Summaries>({})
const splitTargets = ref<Split[]>([])
const mergeTarget = ref(createMergeTarget())
const mergeAllocations = ref<Allocation[]>([])
const reason = ref('')
const submitting = ref(false)
const latestTransform = ref<Transform|null>(null)
const businessErrorCode = ref('')

const selectedSources = computed(() => selectedSourceIds.value
  .map((id) => props.candidates.find((item) => item.id === id))
  .filter((item): item is Source => !!item))

const createSplitTarget = () => ({
  clientId: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  coilNo: '',
  allocatedWeight: null,
  grade: '',
  spec: '',
  remark: ''
})

function createMergeTarget() {
  return {
    coilNo: '',
    grade: '',
    spec: '',
    remark: ''
  }
}

watch(() => props.summaries, (summaries) => {
  Object.keys(dialogSummaries).forEach((key) => {
    delete dialogSummaries[key]
  })
  Object.entries(summaries || {}).forEach(([key, value]) => {
    dialogSummaries[key] = value
  })
}, { deep: true, immediate: true })

watch(() => props.modelValue, (opened) => {
  if (opened && splitTargets.value.length === 0) {
    splitTargets.value = [createSplitTarget()]
  }
})

const loadSummaries = async (ids:number[]) => {
  const uniqueIds = [...new Set(ids.filter((id) => id !== null && id !== undefined))]
  await Promise.all(uniqueIds.map(async (id) => {
    try {
      dialogSummaries[id] = await getPerformanceLineageSummary(id)
    } catch (error) {
      const fallback: Summary = props.candidates.find((item) => item.id === id) || {}
      dialogSummaries[id] = {
        performanceId: id,
        effectiveWeight: fallback.effectiveWeight ?? fallback.weight ?? null,
        effectiveWeightSource: fallback.effectiveWeightSource || '',
        committedSourceAllocatedWeight: fallback.committedSourceAllocatedWeight ?? null,
        availableWeight: fallback.availableWeight ?? null,
        errorCode: apiFailure(error).errorCode || 'lineage_summary_unavailable'
      }
      businessErrorCode.value = dialogSummaries[id].errorCode ?? ''
    }
  }))
}

const handleSourceChange = async (ids:number[]) => {
  selectedSourceIds.value = ids
  await loadSummaries(ids)
  syncMergeAllocations()
}

const syncMergeAllocations = () => {
  mergeAllocations.value = selectedSourceIds.value.map((performanceId) => {
    const existing = mergeAllocations.value.find((item) => item.performanceId === performanceId)
    return existing || {
      performanceId,
      allocatedWeight: null
    }
  })
}

const addSplitTarget = () => {
  splitTargets.value = [...splitTargets.value, createSplitTarget()]
}

const removeSplitTarget = (clientId:string) => {
  splitTargets.value = splitTargets.value.filter((item) => item.clientId !== clientId)
}

const updateSplitTarget = ({ clientId, field, value }: {clientId:string; field:string; value:string|number|null}) => {
  splitTargets.value = splitTargets.value.map((item) => (
    item.clientId === clientId ? { ...item, [field]: value } : item
  ))
}

const updateMergeTarget = ({ field, value }: {field:string; value:string}) => {
  mergeTarget.value = {
    ...mergeTarget.value,
    [field]: value
  }
}

const updateMergeAllocation = ({ performanceId, allocatedWeight }:Allocation) => {
  mergeAllocations.value = mergeAllocations.value.map((item) => (
    item.performanceId === performanceId ? { ...item, allocatedWeight } : item
  ))
}

const isBlank = (value: unknown) => value === null || value === undefined || String(value).trim() === ''

const parseRequiredWeight = (value: unknown) => {
  if (isBlank(value)) return null
  const numericValue = Number(value)
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : null
}

const cleanOptionalString = (value: unknown) => (isBlank(value) ? null : String(value).trim())

const hasValue = (value: unknown) => !isBlank(value)

const hasDirtySplitDraft = () => (
  selectedSourceIds.value.length > 0 ||
  splitTargets.value.length > 1 ||
  splitTargets.value.some((target) => (
    hasValue(target.coilNo) ||
    hasValue(target.allocatedWeight) ||
    hasValue(target.grade) ||
    hasValue(target.spec) ||
    hasValue(target.remark)
  ))
)

const hasDirtyMergeDraft = () => (
  selectedSourceIds.value.length > 0 ||
  mergeAllocations.value.some((source) => hasValue(source.allocatedWeight)) ||
  Object.values(mergeTarget.value).some((value) => hasValue(value))
)

const hasDirtyDraft = () => (
  hasValue(reason.value) ||
  (mode.value === 'split' ? hasDirtySplitDraft() : hasDirtyMergeDraft())
)

const resetDraft = (nextMode = mode.value) => {
  mode.value = nextMode
  selectedSourceIds.value = []
  mergeAllocations.value = []
  mergeTarget.value = createMergeTarget()
  splitTargets.value = [createSplitTarget()]
  reason.value = ''
  businessErrorCode.value = ''
}

const handleModeChange = async (nextMode: 'split' | 'merge') => {
  if (nextMode === mode.value) return

  if (!hasDirtyDraft()) {
    resetDraft(nextMode)
    latestTransform.value = null
    return
  }

  try {
    await confirmDraftLoss()
    resetDraft(nextMode)
    latestTransform.value = null
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      throw error
    }
  }
}

const confirmDraftLoss = () => confirmAction(
  t('performance.splitWorkbench.confirmModeSwitch.message'),
  t('performance.splitWorkbench.confirmModeSwitch.title'),
  {
    confirmButtonText: t('performance.splitWorkbench.confirmModeSwitch.confirm'),
    cancelButtonText: t('common.cancel'),
    type: 'warning'
  }
)

const requestClose = async () => {
  if (!hasDirtyDraft()) {
    visible.value = false
    return
  }

  try {
    await confirmDraftLoss()
    visible.value = false
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      throw error
    }
  }
}

const handleBeforeClose = async (done:()=>void) => {
  if (!hasDirtyDraft()) {
    done()
    return
  }

  try {
    await confirmDraftLoss()
    done()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      throw error
    }
  }
}

const validateSplit = () => {
  if (selectedSourceIds.value.length !== 1) return 'splitSourceRequired'
  const validTargetCount = splitTargets.value.filter((target) => (
    !isBlank(target.coilNo) && parseRequiredWeight(target.allocatedWeight) !== null
  )).length
  if (validTargetCount < 2) return 'splitTargetsRequired'

  const invalidTarget = splitTargets.value.some((target) => {
    const allocatedWeight = parseRequiredWeight(target.allocatedWeight)
    return isBlank(target.coilNo) || allocatedWeight === null
  })

  return invalidTarget ? 'splitTargetInvalid' : ''
}

const validateMerge = () => {
  if (selectedSourceIds.value.length < 2) return 'mergeSourcesRequired'
  if (isBlank(mergeTarget.value.coilNo)) return 'mergeTargetRequired'

  const invalidSource = mergeAllocations.value.length !== selectedSourceIds.value.length ||
    mergeAllocations.value.some((source) => parseRequiredWeight(source.allocatedWeight) === null)

  return invalidSource ? 'mergeAllocationInvalid' : ''
}

function requiredWeight(value: number | null) {
  const weight = parseRequiredWeight(value)
  if (weight === null) throw new Error('Invalid allocation')
  return weight
}

const buildSplitPayload = () => ({
  sourcePerformanceId: selectedSourceIds.value[0],
  targets: splitTargets.value.map((target) => ({
    coilNo: String(target.coilNo).trim(),
    allocatedWeight: requiredWeight(target.allocatedWeight),
    grade: cleanOptionalString(target.grade),
    spec: cleanOptionalString(target.spec),
    remark: cleanOptionalString(target.remark)
  })),
  reason: cleanOptionalString(reason.value)
})

const buildMergePayload = () => ({
  sources: mergeAllocations.value.map((source) => ({
    performanceId: source.performanceId,
    allocatedWeight: requiredWeight(source.allocatedWeight)
  })),
  target: {
    coilNo: String(mergeTarget.value.coilNo).trim(),
    grade: cleanOptionalString(mergeTarget.value.grade),
    spec: cleanOptionalString(mergeTarget.value.spec),
    remark: cleanOptionalString(mergeTarget.value.remark)
  },
  reason: cleanOptionalString(reason.value)
})

const refreshAfterTransform = async (transform:Transform) => {
  const lineageIds = (transform?.lineageEntries || [])
    .map((entry) => entry.performanceId)
    .filter((id) => id !== null && id !== undefined)
  await loadSummaries([...selectedSourceIds.value, ...lineageIds])
}

const handleSubmit = async () => {
  const validationKey = mode.value === 'split' ? validateSplit() : validateMerge()
  if (validationKey) {
    notify.warning(t(`performance.splitWorkbench.validation.${validationKey}`))
    return
  }

  submitting.value = true
  businessErrorCode.value = ''

  try {
    const transform = mode.value === 'split'
      ? await createSplitTransform(buildSplitPayload())
      : await createMergeTransform(buildMergePayload())

    latestTransform.value = transform
    await refreshAfterTransform(transform)
    resetDraft()
    emit('submitted', transform)
    notify.success(t('performance.splitWorkbench.messages.submitSuccess'))
  } catch (error) {
    businessErrorCode.value = apiFailure(error).errorCode || 'transform_submit_failed'
    notify.error(formatError(businessErrorCode.value))
  } finally {
    submitting.value = false
  }
}

const formatError = (errorCode: string) => {
  const key = `performance.splitWorkbench.errors.${errorCode}`
  return te(key) ? t(key) : errorCode
}
</script>

<style scoped>
.split-merge-action-dialog__content {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.split-merge-action-dialog__toolbar,
.split-merge-action-dialog__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.split-merge-action-dialog__footer {
  justify-content: flex-end;
}
</style>
