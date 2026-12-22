<!--
  文件路径: /frontend-typescript/src/app/performance/components/PerformanceSourcePicker.vue
  功能描述: 分/合卷来源实绩选择器
  主要功能:
    - 按模式选择一个或多个来源实绩
    - 展示 B17 lineage summary 中的有效卷重和可用卷重
    - 不做自动来源选择或业务关系推断
-->
<template>
  <BaseCard :title="$t('performance.splitWorkbench.source.title')" compact>
    <template #actions>
      <ActionButton variant="refresh" size="small" :loading="loading" @click="emit('refresh')">
        {{ $t('common.refresh') }}
      </ActionButton>
    </template>

    <div class="source-picker">
      <a-alert class="source-picker__notice" type="info" :closable="false" :message="$t(`performance.splitWorkbench.source.${mode}Hint`)" />

      <a-select class="source-picker__select" :placeholder="$t('performance.splitWorkbench.source.placeholder')" :value="selectValue" @update:value="handleSelectChange" allow-clear show-search option-filter-prop="label" :mode="(mode === 'merge') ? 'multiple' : undefined" :max-tag-count="2">
        <a-select-option v-for="item in candidates" :key="item.id" :value="item.id" :label="formatOptionLabel(item)">{{ formatOptionLabel(item) }}</a-select-option>
      </a-select>

      <a-table class="source-picker__table" :data-source="selectedRows" bordered :locale="{ emptyText: $t('performance.splitWorkbench.source.empty') }" :scroll="{ x: 'max-content' }" :loading="loading" :pagination="false">
        <a-table-column :title="$t('performance.coilNo')" data-index="coilNo" :width="150" :min-width="150" />
        <a-table-column :title="$t('performance.grade')" data-index="grade" :width="110" :min-width="110" />
        <a-table-column :title="$t('performance.spec')" data-index="spec" :width="130" :min-width="130" />
        <a-table-column :title="$t('performance.splitWorkbench.source.effectiveWeight')" :width="140" :min-width="140">
          <template #default="{ record: row }">
            {{ formatWeight(getSummary(row.id)?.effectiveWeight) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.effectiveWeightSource')" :width="170" :min-width="170">
          <template #default="{ record: row }">
            {{ formatDict('effectiveWeightSources', getSummary(row.id)?.effectiveWeightSource) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.availableWeight')" :width="140" :min-width="140">
          <template #default="{ record: row }">
            {{ formatWeight(getSummary(row.id)?.availableWeight) }}
          </template>
        </a-table-column>
        <a-table-column :title="$t('performance.splitWorkbench.source.recordSource')" :width="150" :min-width="150">
          <template #default="{ record: row }">
            {{ formatDict('recordSources', row.recordSource) }}
          </template>
        </a-table-column>
      </a-table>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import type { Summaries, Source } from '../types'
import type { PropType } from 'vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'

const props = defineProps({
  mode: {
    type: String as import('vue').PropType<'split' | 'merge'>,
    required: true,
    validator: (value) => typeof value === 'string' && ['split', 'merge'].includes(value)
  },
  candidates: {
    type: Array as PropType<Source[]>,
    default: () => []
  },
  selectedIds: {
    type: Array as PropType<number[]>,
    default: () => []
  },
  summaries: {
    type: Object as PropType<Summaries>,
    default: () => ({})
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{ 'update:selectedIds': [ids: number[]]; refresh: [] }>()
const { t, te } = useI18n()

const selectedRows = computed(() => props.selectedIds
  .map((id) => props.candidates.find((item) => item.id === id))
  .filter(Boolean))

const selectValue = computed(() => (props.mode === 'merge' ? props.selectedIds : props.selectedIds[0]))

const handleSelectChange = (value: unknown) => {
  const nextIds = Array.isArray(value) ? value : (value ? [value] : [])
  emit('update:selectedIds', props.mode === 'split' ? nextIds.slice(0, 1) : nextIds)
}

const getSummary = (id: number) => props.summaries?.[id] || {}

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

const formatOptionLabel = (item:Source) => {
  const summary = getSummary(item.id)
  const availableWeight = summary.availableWeight ?? item.availableWeight ?? item.weight
  return `${item.coilNo || item.id} / ${item.grade || t('performance.splitWorkbench.empty')} / ${formatWeight(availableWeight)}`
}
</script>

<style scoped>
.source-picker {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.source-picker__notice {
  margin: 0;
}

.source-picker__select {
  width: min(100%, 560px);
}

.source-picker__table {
  width: 100%;
}
</style>
