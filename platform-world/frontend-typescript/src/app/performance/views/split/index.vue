<!--
  文件路径: /frontend-typescript/src/app/performance/views/split/index.vue
  功能描述: 实绩分卷管理表单卡片页面
  主要功能:
    - 在单张分卷管理主卡片内展示筛选区和管理表
    - 通过标准弹窗承接 B17 split / merge transform 操作
    - 使用 lineage summary 展示有效卷重、可用卷重和记录来源
-->
<template>
  <div class="performance-split-page">
    <BaseCard class="split-management-card" :title="$t('performance.splitManagement.title')">
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="primary" @click="openActionDialog">
            {{ $t('performance.splitManagement.actions.add') }}
          </ActionButton>
          <ActionButton variant="refresh" :loading="loading" @click="loadRows">
            {{ $t('common.refresh') }}
          </ActionButton>
        </div>
      </template>

      <section class="split-management-section split-management-section--filters">
        <a-form class="split-management-form" :model="filters" layout="vertical">
          <a-form-item :label="$t('performance.splitManagement.filters.keyword')">
            <a-input :placeholder="$t('performance.splitManagement.filters.keywordPlaceholder')" @keyup.enter="applyFilters" v-model:value="filters.keyword" allow-clear />
          </a-form-item>
          <a-form-item :label="$t('performance.common.status')">
            <a-select :placeholder="$t('performance.splitManagement.filters.statusPlaceholder')" v-model:value="filters.status" allow-clear>
              <a-select-option v-for="item in statusOptions" :key="item.value" :value="item.value">{{ item.label }}</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item :label="$t('performance.common.dateRange')">
            <a-range-picker class="split-management-date" value-format="YYYY-MM-DD" v-model:value="filters.dateRange" :placeholder="[$t('performance.common.startDate'), $t('performance.common.endDate')]" />
          </a-form-item>
          <a-form-item class="split-management-actions-item">
            <div class="table-actions split-management-actions">
              <ActionButton variant="primary" @click="applyFilters">
                {{ $t('common.search') }}
              </ActionButton>
              <ActionButton variant="secondary" @click="resetFilters">
                {{ $t('common.reset') }}
              </ActionButton>
            </div>
          </a-form-item>
        </a-form>
      </section>

      <section class="split-management-section split-management-section--table">
        <a-alert v-if="tableErrorCode" class="split-management-table__alert" type="warning" :closable="false" :message="formatError(tableErrorCode)" />

        <div class="table-scroll">
          <a-table :data-source="pagedRows" bordered :locale="{ emptyText: $t('performance.splitManagement.table.empty') }" :scroll="{ x: 'max-content' }" :loading="loading" :pagination="false">
            <a-table-column :title="$t('performance.coilNo')" data-index="coilNo" :width="150" :min-width="150" />
            <a-table-column :title="$t('performance.parentCoilNo')" data-index="parentCoilNo" :width="150" :min-width="150" />
            <a-table-column :title="$t('performance.grade')" data-index="grade" :width="110" :min-width="110" />
            <a-table-column :title="$t('performance.spec')" data-index="spec" :width="130" :min-width="130" />
            <a-table-column :title="$t('performance.weight')" :width="110" :min-width="110">
              <template #default="{ record: row }">
                {{ formatWeight(row.weight) }}
              </template>
            </a-table-column>
            <a-table-column :title="$t('performance.splitWorkbench.source.effectiveWeight')" :width="140" :min-width="140">
              <template #default="{ record: row }">
                {{ formatWeight(getSummary(row.id).effectiveWeight) }}
              </template>
            </a-table-column>
            <a-table-column :title="$t('performance.splitWorkbench.source.availableWeight')" :width="140" :min-width="140">
              <template #default="{ record: row }">
                {{ formatWeight(getSummary(row.id).availableWeight) }}
              </template>
            </a-table-column>
            <a-table-column :title="$t('performance.splitWorkbench.source.recordSource')" :width="150" :min-width="150">
              <template #default="{ record: row }">
                {{ formatDict('recordSources', row.recordSource) }}
              </template>
            </a-table-column>
            <a-table-column :title="$t('performance.splitManagement.table.lineageStatus')" :width="170" :min-width="170">
              <template #default="{ record: row }">
                <a-tag :color="statusTagType(resolveRowStatus(row))">
                  {{ formatRowStatus(resolveRowStatus(row)) }}
                </a-tag>
              </template>
            </a-table-column>
            <a-table-column :title="$t('performance.splitManagement.table.lineageSummary')" :width="220" :min-width="220">
              <template #default="{ record: row }">
                {{ formatLineageSummary(row) }}
              </template>
            </a-table-column>
          </a-table>
        </div>

        <PwPagination v-model:current-page="pagination.page" v-model:page-size="pagination.pageSize" class="pagination" :page-sizes="[10, 20, 50, 100]" :total="filteredRows.length" @size-change="handleSizeChange" @current-change="handleCurrentChange" :show-size-changer="true" :show-quick-jumper="true" />
      </section>
    </BaseCard>

    <SplitMergeActionDialog
      v-model="dialogVisible"
      :candidates="rows"
      :summaries="summaries"
      :loading-sources="loading"
      @refresh-sources="loadRows"
      @submitted="handleTransformSubmitted"
    />
  </div>
</template>

<script setup lang="ts">
import type {Source, SourceList, Summary, Summaries} from '../../types'
import { apiFailure } from '@/types/api'
import PwPagination from '@/components/common/PwPagination.vue'
import { computed, onMounted, reactive, ref } from 'vue'
import { notify } from '@/components/common/pwFeedback'
import { useI18n } from 'vue-i18n'
import BaseCard from '@/components/common/BaseCard.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import SplitMergeActionDialog from '@/app/performance/components/SplitMergeActionDialog.vue'
import { getPerformanceLineageSummary } from '@/app/performance/api/lineage'
import { getPerformanceList } from '@/app/performance/api/performance'

const { t, te } = useI18n()

const rows = ref<Source[]>([])
const summaries = reactive<Summaries>({})
const loading = ref(false)
const tableErrorCode = ref('')
const dialogVisible = ref(false)
const filters = reactive({
  keyword: '',
  status: '',
  dateRange: undefined as [string,string] | undefined
})
const pagination = reactive({
  page: 1,
  pageSize: 20
})

const extractRows = (response:SourceList) => {
  if (Array.isArray(response)) return response
  if (Array.isArray(response?.list)) return response.list
  if (Array.isArray(response?.data)) return response.data
  if (Array.isArray(response?.records)) return response.records
  if (Array.isArray(response?.rows)) return response.rows
  if (Array.isArray(response?.items)) return response.items
  return []
}

const statusOptions = computed(() => [
  { value: 'actionable', label: t('performance.splitManagement.status.actionable') },
  { value: 'split_generated', label: t('performance.splitWorkbench.recordSources.split_generated') },
  { value: 'merge_generated', label: t('performance.splitWorkbench.recordSources.merge_generated') },
  { value: 'backend_unavailable', label: t('performance.splitManagement.status.backend_unavailable') }
])

const filteredRows = computed(() => rows.value.filter((row) => {
  const keyword = filters.keyword.trim().toLowerCase()
  const keywordMatched = !keyword || [
    row.coilNo,
    row.parentCoilNo,
    row.splitNo,
    row.performanceCoilNo
  ].some((value) => String(value || '').toLowerCase().includes(keyword))

  const statusMatched = !filters.status || resolveRowStatus(row) === filters.status
  const dateMatched = matchDateRange(row)

  return keywordMatched && statusMatched && dateMatched
}))

const pagedRows = computed(() => {
  const start = (pagination.page - 1) * pagination.pageSize
  return filteredRows.value.slice(start, start + pagination.pageSize)
})

const resetPagination = () => {
  pagination.page = 1
}

const applyFilters = () => {
  resetPagination()
}

const resetFilters = () => {
  filters.keyword = ''
  filters.status = ''
  filters.dateRange = undefined
  resetPagination()
}

const handleSizeChange = (pageSize:number) => {
  pagination.pageSize = pageSize
  resetPagination()
}

const handleCurrentChange = (page:number) => {
  pagination.page = page
}

const openActionDialog = () => {
  dialogVisible.value = true
}

const handleTransformSubmitted = async () => {
  await loadRows()
}

const loadRows = async () => {
  loading.value = true
  tableErrorCode.value = ''

  try {
    const response = await getPerformanceList({ page: 1, pageSize: 100 })
    rows.value = extractRows(response)
    await loadLineageSummaries(rows.value)
  } catch (error) {
    rows.value = []
    tableErrorCode.value = apiFailure(error).errorCode || 'source_load_failed'
    notify.error(formatError(tableErrorCode.value))
  } finally {
    loading.value = false
    resetPagination()
  }
}

const loadLineageSummaries = async (records:Source[]) => {
  Object.keys(summaries).forEach((key) => {
    delete summaries[key]
  })

  const ids = records
    .map((item) => item.id)
    .filter((id) => id !== null && id !== undefined)

  await Promise.all(ids.map(async (id) => {
    try {
      summaries[id] = await getPerformanceLineageSummary(id)
    } catch (error) {
      const fallback:Summary = records.find((item) => item.id === id) || {}
      summaries[id] = {
        performanceId: id,
        effectiveWeight: fallback.effectiveWeight ?? fallback.weight ?? null,
        effectiveWeightSource: fallback.effectiveWeightSource || '',
        committedSourceAllocatedWeight: fallback.committedSourceAllocatedWeight ?? null,
        availableWeight: fallback.availableWeight ?? null,
        errorCode: apiFailure(error).errorCode || 'lineage_summary_unavailable'
      }
    }
  }))
}

const getSummary = (id: number) => summaries?.[id] || {}

const matchDateRange = (row:Source) => {
  if (!Array.isArray(filters.dateRange) || filters.dateRange.length !== 2) return true
  const [start, end] = filters.dateRange
  const rowDate = String(row.createdAt || row.startTime || row.endTime || '').slice(0, 10)
  if (!rowDate) return false
  return rowDate >= start && rowDate <= end
}

const resolveRowStatus = (row:Source) => {
  const summary = getSummary(row.id)
  if (summary.errorCode) return 'backend_unavailable'
  if (row.recordSource === 'split_generated') return 'split_generated'
  if (row.recordSource === 'merge_generated') return 'merge_generated'
  return 'actionable'
}

const statusTagType = (status: string) => {
  if (status === 'split_generated') return 'success'
  if (status === 'merge_generated') return 'warning'
  if (status === 'backend_unavailable') return 'info'
  return 'primary'
}

const formatRowStatus = (status: string) => {
  const key = `performance.splitManagement.status.${status}`
  return te(key) ? t(key) : status
}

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

const formatLineageSummary = (row:Source) => {
  const summary = getSummary(row.id)
  if (summary.errorCode) return formatError(summary.errorCode)
  if (summary.availableWeight !== null && summary.availableWeight !== undefined) {
    return t('performance.splitManagement.table.availableSummary', {
      value: formatWeight(summary.availableWeight)
    })
  }
  return t('performance.splitManagement.status.unavailable')
}

const formatError = (errorCode: string) => {
  const key = `performance.splitWorkbench.errors.${errorCode}`
  return te(key) ? t(key) : errorCode
}

onMounted(() => {
  loadRows()
})
</script>

<style scoped>
.performance-split-page {
  min-height: 100%;
  animation: fadeIn var(--transition-normal);
}

.split-management-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.split-management-section + .split-management-section {
  margin-top: 22px;
  padding-top: 22px;
  border-top: 1px solid var(--border-secondary);
}

.split-management-form {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(260px, 1.25fr) minmax(150px, 0.7fr) minmax(320px, 1.35fr) auto;
  gap: 16px;
  align-items: end;
}

.split-management-form :deep(.ant-form-item) {
  margin-bottom: 0;
}

.split-management-date {
  width: 100%;
}

.split-management-actions-item {
  justify-self: end;
}

.split-management-actions-item :deep(.ant-form-item-control-input-content) {
  justify-content: flex-end;
}

.split-management-actions {
  flex-wrap: nowrap;
  justify-content: flex-end;
}

.split-management-table__alert {
  margin-bottom: 0;
}

.table-scroll {
  width: 100%;
  overflow-x: auto;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

@media (max-width: 768px) {
  .split-management-form {
    grid-template-columns: 1fr;
  }

  .split-management-actions-item {
    justify-self: start;
  }

  .split-management-actions,
  .pagination {
    justify-content: flex-start;
  }
}
</style>
