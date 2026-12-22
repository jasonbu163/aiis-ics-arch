<!--
  文件路径: /frontend-typescript/src/app/performance/components/LineageAuditSummary.vue
  功能描述: B17 transform 与 lineage 审计摘要展示
  主要功能:
    - 展示最近提交的 transform 元数据
    - 展示 lineage entry 快照和当前 lineage summary
    - 呈现后端 errorCode 的本地化业务错误
-->
<template>
  <BaseCard :title="$t('performance.splitWorkbench.audit.title')" compact>
    <div class="lineage-audit-summary">
      <a-alert v-if="errorCode" class="lineage-audit-summary__alert" type="error" :closable="false" :message="formatError(errorCode)" />

      <a-descriptions v-if="transform" class="lineage-audit-summary__meta" :column="3" bordered>
        <a-descriptions-item :label="$t('performance.splitWorkbench.audit.transformId')">
          {{ transform.id }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.splitWorkbench.audit.transformType')">
          {{ formatDict('transformTypes', transform.transformType) }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.splitWorkbench.audit.status')">
          {{ formatDict('transformStatuses', transform.status) }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.splitWorkbench.audit.reason')">
          {{ transform.requestedReason || $t('performance.splitWorkbench.empty') }}
        </a-descriptions-item>
        <a-descriptions-item :label="$t('performance.splitWorkbench.audit.confirmedAt')">
          {{ transform.confirmedAt || transform.createdAt || $t('performance.splitWorkbench.empty') }}
        </a-descriptions-item>
      </a-descriptions>

      <a-empty v-else class="lineage-audit-summary__empty" :description="$t('performance.splitWorkbench.audit.empty')" />

      <a-table v-if="transform" class="lineage-audit-summary__table" :data-source="transform.lineageEntries || []" bordered :locale="{ emptyText: $t('performance.splitWorkbench.audit.noLineage') }" :scroll="{ x: 'max-content' }" :pagination="false">
        <a-table-column :title="$t('performance.splitWorkbench.audit.performanceId')" data-index="performanceId" :width="130" :min-width="130" />
        <a-table-column :title="$t('performance.splitWorkbench.audit.role')" :width="110" :min-width="110">
          <template #default="{ record: row }">
            {{ formatDict('lineageRoles', row.role) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.allocation.allocatedWeight')" :width="140" :min-width="140">
          <template #default="{ record: row }">
            {{ formatWeight(row.allocatedWeight) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.effectiveWeight')" :width="140" :min-width="140">
          <template #default="{ record: row }">
            {{ formatWeight(row.effectiveWeightSnapshot) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.availableWeight')" :width="150" :min-width="150">
          <template #default="{ record: row }">
            {{ formatWeight(row.availableWeightAfterSnapshot) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.effectiveWeightSource')" :width="180" :min-width="180">
          <template #default="{ record: row }">
            {{ formatDict('effectiveWeightSources', row.effectiveWeightSourceSnapshot) }}
          </template>
        </a-table-column>
      </a-table>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import type { Transform } from '../types'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'

defineProps({
  transform: {
    type: Object as import('vue').PropType<Transform>,
    default: null
  },
  errorCode: {
    type: String,
    default: ''
  }
})

const { t, te } = useI18n()

const formatWeight = (value: unknown) => {
  if (value === null || value === undefined || value === '') return t('performance.splitWorkbench.empty')
  const numericValue = Number(value)
  return Number.isFinite(numericValue) ? numericValue.toFixed(3) : String(value)
}

const formatDict = (dictName: string, value: unknown) => {
  if (!value) return t('performance.splitWorkbench.empty')
  const key = `performance.splitWorkbench.${dictName}.${value}`
  return te(key) ? t(key) : value
}

const formatError = (errorCode: string) => {
  const key = `performance.splitWorkbench.errors.${errorCode}`
  return te(key) ? t(key) : errorCode
}
</script>

<style scoped>
.lineage-audit-summary {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.lineage-audit-summary__alert,
.lineage-audit-summary__meta,
.lineage-audit-summary__table {
  width: 100%;
}

.lineage-audit-summary__empty {
  min-height: 180px;
}
</style>
