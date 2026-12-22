<!--
  文件路径: /frontend-typescript/src/app/performance/components/AllocationEditor.vue
  功能描述: 分/合卷卷重分配编辑器
  主要功能:
    - split 模式编辑多个目标卷及分配卷重
    - merge 模式编辑结果卷和来源分配卷重
    - 只做输入完整性展示，不推断业务关系
-->
<template>
  <BaseCard :title="$t('performance.splitWorkbench.allocation.title')" compact>
    <div class="allocation-editor">
      <template v-if="mode === 'split'">
        <div class="allocation-editor__toolbar">
          <span class="allocation-editor__summary">
            {{ $t('performance.splitWorkbench.allocation.totalAllocated') }}:
            {{ formatWeight(splitTotalAllocated) }}
          </span>
          <ActionButton variant="primary" size="small" @click="emit('addSplitTarget')">
            {{ $t('performance.splitWorkbench.actions.addTarget') }}
          </ActionButton>
        </div>

        <a-table class="allocation-editor__table" :data-source="splitTargets" bordered :locale="{ emptyText: $t('performance.splitWorkbench.allocation.noTargets') }" :scroll="{ x: 'max-content' }" :pagination="false">
          <a-table-column :title="$t('performance.splitWorkbench.allocation.targetCoilNo')" :width="170" :min-width="170">
            <template #default="{ record: row }">
              <a-input :placeholder="$t('performance.splitWorkbench.allocation.targetCoilNoPlaceholder')" :value="row.coilNo" @update:value="updateSplitTarget(row.clientId, 'coilNo', $event)" />
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.splitWorkbench.allocation.allocatedWeight')" :width="150" :min-width="150">
            <template #default="{ record: row }">
              <a-input-number :min="0" :precision="3" :step="1" :value="row.allocatedWeight" @update:value="updateSplitTarget(row.clientId, 'allocatedWeight', $event)" />
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.grade')" :width="120" :min-width="120">
            <template #default="{ record: row }">
              <a-input :value="row.grade" @update:value="updateSplitTarget(row.clientId, 'grade', $event)" />
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.spec')" :width="140" :min-width="140">
            <template #default="{ record: row }">
              <a-input :value="row.spec" @update:value="updateSplitTarget(row.clientId, 'spec', $event)" />
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.splitWorkbench.allocation.remark')" :width="180" :min-width="180">
            <template #default="{ record: row }">
              <a-input :value="row.remark" @update:value="updateSplitTarget(row.clientId, 'remark', $event)" />
            </template>
          </a-table-column>
          <a-table-column :title="$t('common.actions')" fixed="right" align="right" class="pw-action-column" :width="actionWidth(1)">
            <template #default="{ record: row }"><div v-measure-action="1" class="pw-action-cell">
              <ActionButton variant="danger" size="small" @click="emit('removeSplitTarget', row.clientId)">
                {{ $t('common.delete') }}
              </ActionButton>
            </div></template>
          </a-table-column>
        </a-table>
      </template>

      <template v-else>
        <a-form class="allocation-editor__form" layout="vertical">
          <a-row :gutter="16">
            <a-col :xs="24" :md="8">
              <a-form-item :label="$t('performance.splitWorkbench.allocation.resultCoilNo')">
                <a-input :placeholder="$t('performance.splitWorkbench.allocation.resultCoilNoPlaceholder')" :value="mergeTarget.coilNo" @update:value="updateMergeTarget('coilNo', $event)" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="8">
              <a-form-item :label="$t('performance.grade')">
                <a-input :value="mergeTarget.grade" @update:value="updateMergeTarget('grade', $event)" />
              </a-form-item>
            </a-col>
            <a-col :xs="24" :md="8">
              <a-form-item :label="$t('performance.spec')">
                <a-input :value="mergeTarget.spec" @update:value="updateMergeTarget('spec', $event)" />
              </a-form-item>
            </a-col>
            <a-col :xs="24">
              <a-form-item :label="$t('performance.splitWorkbench.allocation.remark')">
                <a-textarea :value="mergeTarget.remark" @update:value="updateMergeTarget('remark', $event)" :auto-size="{ minRows: 2, maxRows: 4 }" />
              </a-form-item>
            </a-col>
          </a-row>
        </a-form>

        <div class="allocation-editor__toolbar">
          <span class="allocation-editor__summary">
            {{ $t('performance.splitWorkbench.allocation.totalAllocated') }}:
            {{ formatWeight(mergeTotalAllocated) }}
          </span>
        </div>

        <a-table class="allocation-editor__table" :data-source="mergeAllocations" bordered :locale="{ emptyText: $t('performance.splitWorkbench.allocation.noSources') }" :scroll="{ x: 'max-content' }" :pagination="false">
          <a-table-column :title="$t('performance.coilNo')" :width="150" :min-width="150">
            <template #default="{ record: row }">
              {{ getSource(row.performanceId)?.coilNo || row.performanceId }}
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.splitWorkbench.source.availableWeight')" :width="140" :min-width="140">
            <template #default="{ record: row }">
              {{ formatWeight(getSummary(row.performanceId)?.availableWeight) }}
            </template>
          </a-table-column>
          <a-table-column :title="$t('performance.splitWorkbench.allocation.allocatedWeight')" :width="160" :min-width="160">
            <template #default="{ record: row }">
              <a-input-number :min="0" :precision="3" :step="1" :value="row.allocatedWeight" @update:value="updateMergeAllocation(row.performanceId, $event)" />
            </template>
          </a-table-column>
        </a-table>
      </template>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import type { Target, Split, Allocation, Summaries, Source } from '../types'
import type { PropType } from 'vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { useTableActionColumn } from '@/components/common/useTableActionColumn'

const { actionWidth, vMeasureAction } = useTableActionColumn()

const props = defineProps({
  mode: {
    type: String as import('vue').PropType<'split' | 'merge'>,
    required: true,
    validator: (value) => typeof value === 'string' && ['split', 'merge'].includes(value)
  },
  splitTargets: {
    type: Array as PropType<Split[]>,
    default: () => []
  },
  mergeTarget: {
    type: Object as PropType<Target>,
    default: () => ({})
  },
  mergeAllocations: {
    type: Array as PropType<Allocation[]>,
    default: () => []
  },
  selectedSources: {
    type: Array as PropType<Source[]>,
    default: () => []
  },
  summaries: {
    type: Object as PropType<Summaries>,
    default: () => ({})
  }
})

const emit = defineEmits<{
  updateSplitTarget: [change: { clientId: string } & (
    { field: keyof Target; value: string } | { field: 'allocatedWeight'; value: number | null }
  )]
  addSplitTarget: []
  removeSplitTarget: [clientId: string]
  updateMergeTarget: [change: { field: keyof Target; value: string }]
  updateMergeAllocation: [allocation: Allocation]
}>()
const { t } = useI18n()

const numberValue = (value: unknown) => {
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue : 0
}

const splitTotalAllocated = computed(() => props.splitTargets.reduce((total, item) => total + numberValue(item.allocatedWeight), 0))
const mergeTotalAllocated = computed(() => props.mergeAllocations.reduce((total, item) => total + numberValue(item.allocatedWeight), 0))

const formatWeight = (value: unknown) => {
  if (value === null || value === undefined || value === '') return t('performance.splitWorkbench.empty')
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue.toFixed(3) : String(value)
}

const updateSplitTarget = (clientId: string, field: keyof Target | 'allocatedWeight', value: unknown) => {
  if (field === 'allocatedWeight') {
    if (value === null || typeof value === 'number') emit('updateSplitTarget', { clientId, field, value })
  } else if (typeof value === 'string') emit('updateSplitTarget', { clientId, field, value })
}

const updateMergeTarget = (field: keyof Target, value: unknown) => {
  if (typeof value === 'string') emit('updateMergeTarget', { field, value })
}

const updateMergeAllocation = (performanceId: number, allocatedWeight: unknown) => {
  if (allocatedWeight === null || typeof allocatedWeight === 'number') emit('updateMergeAllocation', { performanceId, allocatedWeight })
}

const getSource = (performanceId: number) => props.selectedSources.find((item) => item.id === performanceId)
const getSummary = (performanceId: number) => props.summaries?.[performanceId] || {}
</script>

<style scoped>
.allocation-editor {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.allocation-editor__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.allocation-editor__summary {
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.4;
}

.allocation-editor__table {
  width: 100%;
}

.allocation-editor__form {
  width: 100%;
}

:deep(.ant-input-number) {
  width: 100%;
}
</style>
