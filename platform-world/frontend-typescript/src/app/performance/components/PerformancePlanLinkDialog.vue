<!--
  文件路径: /frontend-typescript/src/app/performance/components/PerformancePlanLinkDialog.vue
  功能描述: 实绩与计划显式回链弹窗
  主要功能:
    - 展示未计划实绩的计划候选
    - 调用后端完成同步观察、手动关联和计划回补
    - 不在前端推断或写入 Plan / Performance 关系
-->
<template>
  <a-modal :title="$t('performance.planLink.title')" width="960px" class="standard-form-dialog performance-plan-link-dialog" destroy-on-close :open="visible" mask-closable wrap-class-name="performance-dialog-mask" @cancel="visible = false" :after-close="handleClosed">
    <section class="dialog-section">
      <h3 class="dialog-section__title">{{ $t('performance.planLink.performanceSummary') }}</h3>
      <a-descriptions :column="3" bordered>
        <a-descriptions-item :label="$t('performance.coilNo')">
          {{ performance?.coilNo || '-' }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.grade')">
          {{ performance?.grade || '-' }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.planLink.planId')">
          {{ performance?.planId || '-' }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.recordSource')">
          {{ formatRecordSource(performance?.recordSource) }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.observationStatus')">
          {{ formatObservationStatus(performance?.observationStatus) }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.spec')">
          {{ performance?.spec || '-' }}
        </a-descriptions-item>
      </a-descriptions>
    </section>

    <a-alert v-if="linkResult" class="plan-link-result" :type="linkResult.linked ? 'success' : 'info'" show-icon :closable="false" :message="formatLinkResult(linkResult)" />

    <a-tabs class="plan-link-tabs" v-model:active-key="activeTab">
      <a-tab-pane key="candidates" :tab="$t('performance.planLink.candidatesTab')">
        <div class="plan-link-toolbar">
          <ActionButton variant="refresh" size="small" :loading="candidateLoading" @click="loadCandidates">
            <span class="pw-icon"><Refresh /></span>
            {{ $t('common.refresh') }}
          </ActionButton>
          <ActionButton variant="primary" size="small" :loading="actionLoading" @click="handleSyncObservation">
            <span class="pw-icon"><Connection /></span>
            {{ $t('performance.planLink.syncObservation') }}
          </ActionButton>
        </div>

        <a-table class="vibe-table plan-link-candidate-table pw-table-striped" :data-source="candidates" bordered :locale="{ emptyText: '-' }" :scroll="{ x: 'max-content' }" :loading="candidateLoading" :pagination="false" :custom-row="record => ({ onClick: () => handleCandidateRowClick(record) })">
          <a-table-column align="center" :width="56">
            <template #default="{ record: row }">
              <a-radio :checked="selectedPlanId === row.id" @update:checked="selectedPlanId = row.id">
                <span class="radio-silent-label"></span>
              </a-radio>
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.planLink.planId')" data-index="id" :width="90" />
          <a-table-column :title="$t('plan.coilNo')" data-index="coilNo" :width="150" :min-width="150" />
          <a-table-column :title="$t('plan.steelGrade')" data-index="grade" :width="120" />
          <a-table-column :title="$t('plan.spec')" data-index="spec" :width="140" :min-width="140" />
          <a-table-column align="right" :title="$t('plan.weight')" data-index="weight" :width="110">
            <template #default="{ record: row }">
              {{ formatNumber(row.weight, 4) }}
            </template>
          </a-table-column>
          <a-table-column :title="$t('plan.status')" data-index="status" :width="120">
            <template #default="{ record: row }">
              <PlanStatusTag :status="row.status" size="small" />
            </template>
          </a-table-column>
        </a-table>

        <div class="plan-link-footer-actions">
          <ActionButton
            variant="primary"
            size="small"
            :disabled="!selectedPlanId"
            :loading="actionLoading"
            @click="handleLinkSelectedPlan"
          >
            <span class="pw-icon"><Check /></span>
            {{ $t('performance.planLink.linkSelected') }}
          </ActionButton>
        </div>
      </a-tab-pane>

      <a-tab-pane key="backfill" :tab="$t('performance.planLink.backfillTab')">
        <a-form ref="backfillFormRef" :model="backfillForm" :rules="backfillRules" class="standard-dialog-form plan-backfill-form" layout="vertical">
          <section class="dialog-section">
            <h3 class="dialog-section__title">{{ $t('plan.basicInfo') }}</h3>
            <div class="dialog-form-grid">
              <a-form-item :label="$t('plan.coilNo')" name="coilNo">
                <a-input disabled v-model:value="backfillForm.coilNo" />
              </a-form-item>
              <a-form-item :label="$t('plan.steelGrade')" name="grade">
                <a-input :placeholder="$t('plan.rules.gradeRequired')" v-model:value="backfillForm.grade" />
              </a-form-item>
              <a-form-item :label="$t('plan.materialStatus')" name="materialStatus">
                <a-select :placeholder="$t('plan.rules.materialStatusRequired')" v-model:value="backfillForm.materialStatus">
                  <a-select-option v-for="(label, key) in $tm('plan.materialStatusMap')" :key="key" :value="key">{{ label }}</a-select-option>
                </a-select>
              </a-form-item>
              <a-form-item :label="$t('plan.spec')" name="spec">
                <a-input :placeholder="$t('plan.specPlaceholder')" v-model:value="backfillForm.spec" />
              </a-form-item>
              <a-form-item :label="$t('plan.weight') + ' (' + $t('common.unit.ton') + ')'" name="weight">
                <a-input-number :min="0" :precision="4" :step="0.1" :value="backfillForm.weight ?? undefined" @update:value="backfillForm.weight = normalizeNumber($event)" />
              </a-form-item>
              <a-form-item :label="$t('plan.thickness') + ' (' + $t('common.unit.mm') + ')'" name="thickness">
                <a-input-number :min="0" :precision="2" :step="0.1" :value="backfillForm.thickness ?? undefined" @update:value="backfillForm.thickness = normalizeNumber($event)" />
              </a-form-item>
              <a-form-item :label="$t('plan.width') + ' (' + $t('common.unit.mm') + ')'" name="width">
                <a-input-number :min="0" :precision="2" :step="1" :value="backfillForm.width ?? undefined" @update:value="backfillForm.width = normalizeNumber($event)" />
              </a-form-item>
              <a-form-item :label="$t('plan.priority')" name="priority">
                <a-input-number :min="1" :max="10" :precision="0" :step="1" v-model:value="backfillForm.priority" />
              </a-form-item>
              <a-form-item class="form-item-wide" :label="$t('plan.remark')" name="remark">
                <a-textarea :rows="3" :placeholder="$t('plan.remark')" :maxlength="500" v-model:value="backfillForm.remark" show-count />
              </a-form-item>
            </div>
          </section>
        </a-form>
      </a-tab-pane>
    </a-tabs>

    <template #footer>
      <div class="vibe-dialog-footer">
        <ActionButton @click="visible = false">
          <span class="pw-icon"><Close /></span>
          {{ $t('common.close') }}
        </ActionButton>
        <ActionButton
          v-if="activeTab === 'backfill'"
          variant="primary"
          :loading="actionLoading"
          @click="handleBackfill"
        >
          <span class="pw-icon"><Check /></span>
          {{ $t('performance.planLink.backfillSubmit') }}
        </ActionButton>
      </div>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import type { Source } from '../types'
type LinkSource = Partial<Source> & {planId?:number; observationStatus?:string}
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { notify } from '@/components/common/pwFeedback'
import type { PropType } from 'vue'
interface Candidate { id:number; coilNo:string; status:string }
interface LinkResult { planId?:number; action:string; linked:boolean; candidateCount:number }
interface PlanActions {
  getPlanLinkCandidates:(id:number)=>Promise<{candidates:Candidate[];candidateCount:number}>
  backfillPlanFromPerformance:(id:number,body:object)=>Promise<LinkResult>
  linkPlanToPerformance:(id:number,planId:number)=>Promise<LinkResult>
  syncPlanObservation:(id:number)=>Promise<LinkResult>
}
import PlanStatusTag from '@/app/plan/components/PlanStatusTag.vue'
import ActionButton from '@/components/common/ActionButton.vue'

const props = defineProps({
  actions: { type:Object as PropType<PlanActions>, required:true },
  modelValue: {
    type: Boolean,
    default: false
  },
  performance: {
    type: Object as import('vue').PropType<LinkSource>,
    default: null
  }
})

const emit = defineEmits<{ 'update:modelValue': [visible: boolean]; linked: [result: LinkResult] }>()
const { t } = useI18n()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const activeTab = ref('candidates')
const candidateLoading = ref(false)
const actionLoading = ref(false)
const candidates = ref<Candidate[]>([])
const selectedPlanId = ref<number|null>(null)
const linkResult = ref<LinkResult|null>(null)
const backfillFormRef = ref<import("ant-design-vue").FormInstance>()

const backfillForm = reactive({
  coilNo: '',
  grade: '',
  spec: '',
  weight: null as number|null,
  thickness: null as number|null,
  width: null as number|null,
  materialStatus: 'special',
  density: 0,
  entryLength: 0,
  uncoiler1Tension: 0,
  exitTension: 0,
  process1Tension: 0,
  entryLoopTension: 0,
  exitLoopTension: 0,
  entryUnitTension: 0,
  entryLoopUnitTension: 0,
  processUnitTension: 0,
  exitLoopUnitTension: 0,
  exitUnitTension: 0,
  priority: 5,
  remark: ''
})

const hasValue = (value: unknown) => value !== null && value !== undefined && value !== ''

const normalizeNumber = (value: unknown) => {
  if (!hasValue(value)) return null
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : null
}

const stringifyNumber = (value: unknown) => String(value ?? '')

const getErrorMessage = (error:unknown, fallback: string) => error instanceof Error ? error.message : fallback

const backfillRules = computed(() => ({
  coilNo: [{ required: true, message: t('plan.rules.coilNoRequired'), trigger: 'blur' as const }],
  grade: [{ required: true, message: t('plan.rules.gradeRequired'), trigger: 'blur' as const }],
  spec: [{ required: true, message: t('plan.rules.specRequired'), trigger: 'blur' as const }],
  weight: [{ required: true, message: t('plan.rules.weightRequired'), trigger: 'blur' as const }],
  thickness: [{ required: true, message: t('plan.rules.thicknessRequired'), trigger: 'blur' as const }],
  width: [{ required: true, message: t('plan.rules.widthRequired'), trigger: 'blur' as const }],
  materialStatus: [{ required: true, message: t('plan.rules.materialStatusRequired'), trigger: 'change' as const }]
}))

const resetBackfillForm = () => {
  const performance: LinkSource = props.performance || {}
  backfillForm.coilNo = performance.coilNo || ''
  backfillForm.grade = performance.grade || ''
  backfillForm.spec = performance.spec || ''
  backfillForm.weight = normalizeNumber(performance.weight)
  backfillForm.thickness = null
  backfillForm.width = null
  backfillForm.materialStatus = 'special'
  backfillForm.density = 0
  backfillForm.entryLength = 0
  backfillForm.uncoiler1Tension = 0
  backfillForm.exitTension = 0
  backfillForm.process1Tension = 0
  backfillForm.entryLoopTension = 0
  backfillForm.exitLoopTension = 0
  backfillForm.entryUnitTension = 0
  backfillForm.entryLoopUnitTension = 0
  backfillForm.processUnitTension = 0
  backfillForm.exitLoopUnitTension = 0
  backfillForm.exitUnitTension = 0
  backfillForm.priority = 5
  backfillForm.remark = ''
}

const loadCandidates = async () => {
  if (!props.performance?.id) return
  candidateLoading.value = true
  try {
    const result = await props.actions.getPlanLinkCandidates(props.performance.id)
    candidates.value = result?.candidates || []
    selectedPlanId.value = candidates.value.length === 1 ? candidates.value[0].id : null
    linkResult.value = {
      action: candidates.value.length ? 'candidate_loaded' : 'no_matching_plan',
      linked: false,
      candidateCount: result?.candidateCount ?? candidates.value.length
    }
  } catch (error) {
    notify.error(getErrorMessage(error, t('performance.planLink.messages.candidateLoadFailed')))
  } finally {
    candidateLoading.value = false
  }
}

const handleCandidateRowClick = (row:Candidate) => {
  selectedPlanId.value = row.id
}

const handleLinkedResult = (result:LinkResult, successKey:string) => {
  linkResult.value = result
  if (result?.linked) {
    notify.success(t(successKey))
    emit('linked', result)
    visible.value = false
  }
}

const handleSyncObservation = async () => {
  if (!props.performance?.id) return
  actionLoading.value = true
  try {
    const result = await props.actions.syncPlanObservation(props.performance.id)
    handleLinkedResult(result, 'performance.planLink.messages.syncSuccess')
  } catch (error) {
    notify.error(getErrorMessage(error, t('performance.planLink.messages.syncFailed')))
  } finally {
    actionLoading.value = false
  }
}

const handleLinkSelectedPlan = async () => {
  if (!props.performance?.id || !selectedPlanId.value) return
  actionLoading.value = true
  try {
    const result = await props.actions.linkPlanToPerformance(props.performance.id, selectedPlanId.value)
    handleLinkedResult(result, 'performance.planLink.messages.linkSuccess')
  } catch (error) {
    notify.error(getErrorMessage(error, t('performance.planLink.messages.linkFailed')))
  } finally {
    actionLoading.value = false
  }
}

const handleBackfill = async () => {
  if (!visible.value || !props.performance?.id || !backfillFormRef.value || actionLoading.value) return
  actionLoading.value = true
  try {
    const valid = await backfillFormRef.value.validate().then(() => true, () => false)
    if (!valid) return
    const payload = {
      coilNo: backfillForm.coilNo.trim(),
      grade: backfillForm.grade.trim(),
      spec: backfillForm.spec.trim(),
      weight: stringifyNumber(backfillForm.weight),
      thickness: stringifyNumber(backfillForm.thickness),
      width: stringifyNumber(backfillForm.width),
      materialStatus: backfillForm.materialStatus,
      density: stringifyNumber(backfillForm.density),
      entryLength: stringifyNumber(backfillForm.entryLength),
      uncoiler1Tension: stringifyNumber(backfillForm.uncoiler1Tension),
      exitTension: stringifyNumber(backfillForm.exitTension),
      process1Tension: stringifyNumber(backfillForm.process1Tension),
      entryLoopTension: stringifyNumber(backfillForm.entryLoopTension),
      exitLoopTension: stringifyNumber(backfillForm.exitLoopTension),
      entryUnitTension: stringifyNumber(backfillForm.entryUnitTension),
      entryLoopUnitTension: stringifyNumber(backfillForm.entryLoopUnitTension),
      processUnitTension: stringifyNumber(backfillForm.processUnitTension),
      exitLoopUnitTension: stringifyNumber(backfillForm.exitLoopUnitTension),
      exitUnitTension: stringifyNumber(backfillForm.exitUnitTension),
      priority: backfillForm.priority,
      remark: backfillForm.remark?.trim() || undefined
    }
    const result = await props.actions.backfillPlanFromPerformance(props.performance.id, payload)
    handleLinkedResult(result, 'performance.planLink.messages.backfillSuccess')
  } catch (error) {
    notify.error(getErrorMessage(error, t('performance.planLink.messages.backfillFailed')))
  } finally {
    actionLoading.value = false
  }
}

const formatNumber = (value: unknown, precision: number) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue.toFixed(precision) : '-'
}

const formatRecordSource = (recordSource?:string) => {
  if (!recordSource) return '-'
  const key = `performance.recordSources.${recordSource}`
  const translated = t(key)
  return translated === key ? recordSource : translated
}

const formatObservationStatus = (status?: string) => {
  const key = `performance.observationStatusMap.${status || 'manual_historical'}`
  const translated = t(key)
  return translated === key ? (status || '-') : translated
}

const formatLinkResult = (result:LinkResult) => {
  const action = result?.action || 'unknown'
  const key = `performance.planLink.actionMap.${action}`
  const translated = t(key)
  const actionText = translated === key ? action : translated
  const count = result?.candidateCount ?? 0
  if (result?.linked) {
    return t('performance.planLink.resultLinked', { action: actionText, planId: result.planId || '-' })
  }
  return t('performance.planLink.resultNotLinked', { action: actionText, count })
}

const handleClosed = () => {
  activeTab.value = 'candidates'
  candidateLoading.value = false
  actionLoading.value = false
  candidates.value = []
  selectedPlanId.value = null
  linkResult.value = null
  backfillFormRef.value?.resetFields()
}

watch(
  () => props.modelValue,
  (opened) => {
    if (!opened) return
    resetBackfillForm()
    loadCandidates()
  }
)
</script>

<style scoped>
.plan-link-result {
  margin-bottom: 18px;
}

.plan-link-tabs {
  margin-top: 4px;
}

.plan-link-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 14px;
}

.plan-link-candidate-table {
  width: 100%;
}

.radio-silent-label {
  display: inline-block;
  width: 0;
  overflow: hidden;
}

.plan-link-footer-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.plan-backfill-form {
  gap: 18px;
}

.plan-backfill-form :deep(.dialog-form-grid) {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px 20px;
}

.plan-backfill-form :deep(.ant-input-number),
.plan-backfill-form :deep(.ant-select) {
  width: 100%;
}

.form-item-wide {
  grid-column: 1 / -1;
}

@media (max-width: 960px) {
  .plan-backfill-form :deep(.dialog-form-grid) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .plan-link-toolbar {
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .plan-backfill-form :deep(.dialog-form-grid) {
    grid-template-columns: 1fr;
  }
}
</style>
