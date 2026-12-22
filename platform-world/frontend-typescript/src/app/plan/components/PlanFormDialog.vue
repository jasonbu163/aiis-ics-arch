<!--
  文件路径: /frontend-typescript/src/app/plan/components/PlanFormDialog.vue
  功能描述: 生产计划表单弹窗组件
  主要功能:
    - 新增、编辑、查看生产计划
    - 表单校验与字段联动
    - 计划状态下的只读控制
-->
<template>
  <a-modal :title="title" width="900px" destroy-on-close class="standard-form-dialog plan-dialog" :open="visible" mask-closable wrap-class-name="plan-dialog-mask" @cancel="visible = false; handleClose()">
    <a-form ref="formRef" :model="form" :rules="computedRules" class="standard-dialog-form plan-form" :disabled="isReadOnly" layout="vertical" :hide-required-mark="isReadOnly">
      <section class="dialog-section">
        <h3 class="dialog-section__title">{{ $t('plan.basicInfo') }}</h3>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item :label="$t('plan.coilNo')" name="coilNo">
              <a-input :placeholder="$t('plan.rules.coilNoRequired')" v-model:value="form.coilNo">
                <template #prefix><span class="pw-icon"><Tickets /></span></template>
              </a-input>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.steelGrade')" name="grade">
              <a-input :placeholder="$t('plan.rules.gradeRequired')" v-model:value="form.grade">
                <template #prefix><span class="pw-icon"><PriceTag /></span></template>
              </a-input>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.materialStatus')" name="materialStatus">
              <a-select :placeholder="$t('plan.rules.materialStatusRequired')" style="width: 100%" v-model:value="form.materialStatus">
                <a-select-option value="degreasing">{{ $t('plan.materialStatusMap.degreasing') }}</a-select-option>
                <a-select-option value="annealing">{{ $t('plan.materialStatusMap.annealing') }}</a-select-option>
                <a-select-option value="tension">{{ $t('plan.materialStatusMap.tension') }}</a-select-option>
                <a-select-option value="special">{{ $t('plan.materialStatusMap.special') }}</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item :label="$t('plan.spec')" name="spec">
              <a-input :placeholder="$t('plan.specPlaceholder')" v-model:value="form.spec">
                <template #prefix>
                  <span class="pw-icon"><Grid /></span>
                </template>
              </a-input>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item :label="$t('plan.weight') + ' (' + $t('common.unit.ton') + ')'" name="weight">
              <a-input-number :min="0" :precision="3" :step="0.1" style="width: 100%" v-model:value="form.weight" />
            </a-form-item>
          </a-col>
        </a-row>
      </section>

      <section class="dialog-section">
        <h3 class="dialog-section__title">{{ $t('plan.sizeParams') }}</h3>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item :label="$t('plan.width') + ' (' + $t('common.unit.mm') + ')'" name="width">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.width" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.thickness') + ' (' + $t('common.unit.mm') + ')'" name="thickness">
              <a-input-number :min="0" :precision="2" :step="0.1" style="width: 100%" v-model:value="form.thickness" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.density')" name="density">
              <a-input-number :min="0" :precision="2" :step="0.1" style="width: 100%" v-model:value="form.density" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.entryLength')" name="entryLength">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.entryLength" />
            </a-form-item>
          </a-col>
        </a-row>
      </section>

      <section class="dialog-section">
        <h3 class="dialog-section__title">{{ $t('plan.planForm.tensionGiven') }}</h3>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.uncoiler1Tension')" name="uncoiler1Tension">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.uncoiler1Tension" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.exitTension')" name="exitTension">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.exitTension" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.process1Tension')" name="process1Tension">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.process1Tension" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.entryLoopTension')" name="entryLoopTension">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.entryLoopTension" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item :label="$t('plan.planForm.exitLoopTension')" name="exitLoopTension">
              <a-input-number :min="0" :precision="2" :step="1" style="width: 100%" v-model:value="form.exitLoopTension" />
            </a-form-item>
          </a-col>
        </a-row>
      </section>

      <section class="dialog-section">
        <h3 class="dialog-section__title">{{ $t('plan.planForm.unitTension') }}</h3>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item :label="$t('plan.planForm.entryUnitTension')" name="entryUnitTension">
              <a-input-number :min="0" :precision="4" :step="0.01" style="width: 100%" v-model:value="form.entryUnitTension" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item :label="$t('plan.planForm.entryLoopUnitTension')" name="entryLoopUnitTension">
              <a-input-number :min="0" :precision="4" :step="0.01" style="width: 100%" v-model:value="form.entryLoopUnitTension" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item :label="$t('plan.planForm.processUnitTension')" name="processUnitTension">
              <a-input-number :min="0" :precision="4" :step="0.01" style="width: 100%" v-model:value="form.processUnitTension" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item :label="$t('plan.planForm.exitLoopUnitTension')" name="exitLoopUnitTension">
              <a-input-number :min="0" :precision="4" :step="0.01" style="width: 100%" v-model:value="form.exitLoopUnitTension" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <a-form-item :label="$t('plan.planForm.exitUnitTension')" name="exitUnitTension">
              <a-input-number :min="0" :precision="4" :step="0.01" style="width: 100%" v-model:value="form.exitUnitTension" />
            </a-form-item>
          </a-col>
        </a-row>
      </section>

      <section class="dialog-section">
        <h3 class="dialog-section__title">{{ $t('plan.otherInfo') }}</h3>
        <a-row>
          <a-col :span="24">
            <a-form-item :label="$t('plan.remark')" name="remark">
              <a-textarea :rows="3" :placeholder="$t('plan.remark')" :maxlength="500" v-model:value="form.remark" show-count />
            </a-form-item>
          </a-col>
        </a-row>
      </section>
    </a-form>
    <template #footer>
      <div class="vibe-dialog-footer">
        <ActionButton @click="visible = false">
          <span class="pw-icon"><Close /></span>
          {{ $t('common.cancel') }}
        </ActionButton>
        <ActionButton
          v-if="showSaveButton"
          variant="primary"
          @click="handleSubmit"
          :loading="submitLoading"
        >
          <span class="pw-icon"><Check /></span>
          {{ $t('common.save') }}
        </ActionButton>
      </div>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { notify } from '@/components/common/pwFeedback'
import { ProfileOutlined as Tickets, TagOutlined as PriceTag, AppstoreOutlined as Grid, CloseOutlined as Close, CheckOutlined as Check } from '@ant-design/icons-vue'
import axios from 'axios'
const { createPlan, updatePlan } = defineProps<{ createPlan: (data:object)=>Promise<unknown>; updatePlan: (id:number,data:object)=>Promise<unknown> }>()
import ActionButton from '@/components/common/ActionButton.vue'

const { t } = useI18n()

const emit = defineEmits<{ success: [] }>()
const visible = ref(false)
const title = ref('')
const formRef = ref<import("ant-design-vue").FormInstance>()
const submitLoading = ref(false)
const mode = ref('add')
const rowStatus = ref('')

const getErrorMessage = (error: unknown, fallback: string) => {
  if (!axios.isAxiosError(error)) return error instanceof Error ? error.message : fallback
  return error?.response?.data?.detail || error?.message || fallback
}

const parsePlanNumber = (value: unknown) => Number.parseFloat(String(value || 0))

const stringifyPlanNumber = (value: unknown) => String(value ?? '')

// 只有在 add 或 edit 模式且状态为 planned 时才可编辑
const isReadOnly = computed(() => {
  if (mode.value === 'add') return false
  if (mode.value === 'view') return true
  // edit 模式下，非 planned 状态强制只读
  return rowStatus.value !== 'planned'
})

// 是否显示保存按钮
const showSaveButton = computed(() => !isReadOnly.value)

const form = reactive({
  id: null as number | null,
  coilNo: '',
  grade: '',
  spec: '',
  weight: undefined as number | undefined,
  thickness: undefined as number | undefined,
  width: undefined as number | undefined,
  materialStatus: '',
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
  remark: ''
})

const computedRules = computed(() => ({
  materialStatus: [
    { required: true, message: t('plan.rules.materialStatusRequired'), trigger: 'change' as const }
  ],
  coilNo: [
    { required: true, message: t('plan.rules.coilNoRequired'), trigger: 'blur' as const },
    { min: 1, max: 50, message: t('plan.rules.coilNoLength'), trigger: 'blur' as const }
  ],
  grade: [
    { required: true, message: t('plan.rules.gradeRequired'), trigger: 'blur' as const },
    { min: 1, max: 20, message: t('plan.rules.gradeLength'), trigger: 'blur' as const }
  ],
  spec: [
    { required: true, message: t('plan.rules.specRequired'), trigger: 'blur' as const }
  ],
  weight: [
    { required: true, message: t('plan.rules.weightRequired'), trigger: 'blur' as const },
    { type: 'number' as const, min: 0, message: t('plan.rules.weightMin'), trigger: 'blur' as const }
  ],
  thickness: [
    { required: true, message: t('plan.rules.thicknessRequired'), trigger: 'blur' as const },
    { type: 'number' as const, min: 0, message: t('plan.rules.thicknessMin'), trigger: 'blur' as const }
  ],
  width: [
    { required: true, message: t('plan.rules.widthRequired'), trigger: 'blur' as const },
    { type: 'number' as const, min: 1, message: t('plan.rules.widthMin'), trigger: 'blur' as const }
  ]
}))

const open = (type: string, row: (typeof form & {status:string}) | null = null) => {
  mode.value = type
  rowStatus.value = row?.status || ''

  if (type === 'add') {
    title.value = t('plan.add')
  } else if (type === 'edit') {
    title.value = t('plan.edit')
  } else {
    title.value = t('common.detail')
  }

  visible.value = true

  if ((type === 'edit' || type === 'view') && row) {
    form.id = row.id
    form.coilNo = row.coilNo
    form.grade = row.grade
    form.spec = row.spec || ''
    form.weight = parsePlanNumber(row.weight)
    form.thickness = parsePlanNumber(row.thickness)
    form.width = parsePlanNumber(row.width)
    form.materialStatus = row.materialStatus || ''
    form.density = parsePlanNumber(row.density)
    form.entryLength = parsePlanNumber(row.entryLength)
    form.uncoiler1Tension = parsePlanNumber(row.uncoiler1Tension)
    form.exitTension = parsePlanNumber(row.exitTension)
    form.process1Tension = parsePlanNumber(row.process1Tension)
    form.entryLoopTension = parsePlanNumber(row.entryLoopTension)
    form.exitLoopTension = parsePlanNumber(row.exitLoopTension)
    form.entryUnitTension = parsePlanNumber(row.entryUnitTension)
    form.entryLoopUnitTension = parsePlanNumber(row.entryLoopUnitTension)
    form.processUnitTension = parsePlanNumber(row.processUnitTension)
    form.exitLoopUnitTension = parsePlanNumber(row.exitLoopUnitTension)
    form.exitUnitTension = parsePlanNumber(row.exitUnitTension)
    form.remark = row.remark || ''
  } else {
    form.id = null
    form.coilNo = ''
    form.grade = ''
    form.spec = ''
    form.weight = undefined
    form.thickness = undefined
    form.width = undefined
    form.materialStatus = ''
    form.density = 0
    form.entryLength = 0
    form.uncoiler1Tension = 0
    form.exitTension = 0
    form.process1Tension = 0
    form.entryLoopTension = 0
    form.exitLoopTension = 0
    form.entryUnitTension = 0
    form.entryLoopUnitTension = 0
    form.processUnitTension = 0
    form.exitLoopUnitTension = 0
    form.exitUnitTension = 0
    form.remark = ''
  }
}

const handleClose = () => {
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!visible.value || !formRef.value || submitLoading.value) return
  submitLoading.value = true
  try {
    const valid = await formRef.value.validate().then(() => true, () => false)
    if (!valid) return
    const submitData = {
      coilNo: form.coilNo.trim(),
      grade: form.grade.trim(),
      spec: form.spec.trim(),
      weight: stringifyPlanNumber(form.weight),
      thickness: stringifyPlanNumber(form.thickness),
      width: stringifyPlanNumber(form.width),
      materialStatus: form.materialStatus,
      density: stringifyPlanNumber(form.density),
      entryLength: stringifyPlanNumber(form.entryLength),
      uncoiler1Tension: stringifyPlanNumber(form.uncoiler1Tension),
      exitTension: stringifyPlanNumber(form.exitTension),
      process1Tension: stringifyPlanNumber(form.process1Tension),
      entryLoopTension: stringifyPlanNumber(form.entryLoopTension),
      exitLoopTension: stringifyPlanNumber(form.exitLoopTension),
      entryUnitTension: stringifyPlanNumber(form.entryUnitTension),
      entryLoopUnitTension: stringifyPlanNumber(form.entryLoopUnitTension),
      processUnitTension: stringifyPlanNumber(form.processUnitTension),
      exitLoopUnitTension: stringifyPlanNumber(form.exitLoopUnitTension),
      exitUnitTension: stringifyPlanNumber(form.exitUnitTension),
      remark: form.remark?.trim() || undefined
    }

    if (form.id) {
      await updatePlan(form.id, submitData)
    } else {
      await createPlan(submitData)
    }

    notify.success(t('plan.messages.saveSuccess'))
    visible.value = false
    emit('success')
  } catch (error) {
    notify.error(getErrorMessage(error, t('plan.messages.saveError')))
  } finally {
    submitLoading.value = false
  }
}

defineExpose({
  open
})
</script>

<style scoped>
.plan-form {
  gap: 28px;
}

.plan-form :deep(.ant-row) {
  row-gap: 18px;
}

.plan-form :deep(.ant-row + .ant-row) {
  margin-top: 18px;
}

.plan-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.plan-form :deep(.ant-form-item-label) {
  height: auto;
  margin-bottom: 8px;
  padding: 0;
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 520;
  line-height: 1.35;
}

.plan-form :deep(.ant-input-prefix) {
  color: var(--text-secondary);
}

.plan-form :deep(.ant-input-affix-wrapper),
.plan-form :deep(.ant-select-selector),
.plan-form :deep(.ant-input-number .ant-input-affix-wrapper),
.plan-form :deep(.ant-input) {
  min-height: 42px;
  background: var(--table-fixed-bg);
  border-radius: 10px;
  box-shadow: 0 0 0 1px var(--border-secondary) inset;
}

.plan-form :deep(.ant-input-number) {
  width: 100%;
}

.plan-form :deep(.ant-input-number .ant-input) {
  text-align: left;
}

.plan-form :deep(.ant-input-affix-wrapper:hover),
.plan-form :deep(.ant-select-selector:hover),
.plan-form :deep(.ant-input-number .ant-input-affix-wrapper:hover),
.plan-form :deep(.ant-input:hover) {
  box-shadow: 0 0 0 1px var(--border-primary) inset;
}

.plan-form :deep(.ant-input.is-disabled .ant-input-affix-wrapper),
.plan-form :deep(.ant-input-number.is-disabled .ant-input-affix-wrapper),
.plan-form :deep(.ant-select-selector.is-disabled),
.plan-form :deep(.ant-textarea.is-disabled .ant-input) {
  background: var(--bg-primary);
  box-shadow: 0 0 0 1px var(--border-secondary) inset;
}

.plan-form :deep(.ant-input.is-disabled .ant-input),
.plan-form :deep(.ant-input-number.is-disabled .ant-input),
.plan-form :deep(.ant-select-selector.is-disabled .ant-select-placeholder),
.plan-form :deep(.ant-textarea.is-disabled .ant-input) {
  color: var(--text-secondary);
  -webkit-text-fill-color: var(--text-secondary);
}

.plan-form :deep(.ant-input-number.is-disabled .ant-input-number-decrease),
.plan-form :deep(.ant-input-number.is-disabled .ant-input-number-increase) {
  display: none;
}

:global(.plan-dialog .ant-modal-body) {
  max-height: 66vh;
  overflow-y: auto;
}

:global(.plan-dialog-mask) {
  background-color: var(--pw-mask-color);
}

@media (max-width: 960px) {
  :global(.plan-dialog) {
    width: calc(100vw - 32px) !important;
  }
}
</style>
