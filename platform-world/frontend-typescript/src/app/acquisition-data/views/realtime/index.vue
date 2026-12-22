<!-- 文件路径: /frontend-typescript/src/app/acquisition-data/views/realtime/index.vue
     功能描述: 分页浏览授权的逐点最新值，并按 PLC、DB 或点位筛选。 -->
<template>
  <div ref="pageRoot" class="page-layout" :style="{ paddingTop: `${pagePadding}px` }">
    <BaseCard class="data-card">
      <template #title>
        <h3 class="card-title">{{ $t('acquisition-data.realtime') }}</h3>
        <a-tooltip placement="bottomLeft" :open="activeHelp === 'hint-1'" @open-change="activeHelp = $event ? 'hint-1' : ''" :trigger="['hover', 'focus']">
          <template #title><div class="help-content">{{ $t('acquisition-data.timeZone') }}</div></template>
          <button class="help-trigger" type="button" :aria-label="$t('acquisition-data.help')" @click="activeHelp = 'hint-1'" @keydown.esc.stop="activeHelp = ''">
            <span class="pw-icon"><QuestionFilled /></span>
          </button>
        </a-tooltip>
      </template>
      <template #actions>
        <div class="table-actions">
          <ActionButton variant="refresh" :disabled="optionsState !== 'ready' || !options.length" :loading="state === 'loading'" @click="loadLatest">
            {{ $t('acquisition-data.refresh') }}
          </ActionButton>
        </div>
      </template>
      <div class="filter-section">
        <a-form class="filter-form pw-card-tools" layout="vertical" @submit.prevent="queryLatest">
          <a-form-item :label="$t('acquisition-data.plc')">
            <a-select :title="plcId || undefined" :aria-label="plcId ? $t('acquisition-data.selectedPlc', { plcId }) : $t('acquisition-data.plc')" :placeholder="$t('acquisition-data.selectPlc')" :disabled="optionsState !== 'ready' || !options.length" v-model:value="plcId" allow-clear>
              <a-select-option v-for="item in options" :key="item.plcId" class="plc-option" :value="item.plcId">
                <span>{{ item.plcId }}</span>
              </a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item :label="$t('acquisition-data.db')">
            <a-select :placeholder="$t('acquisition-data.selectDb')" :disabled="optionsState !== 'ready' || !options.length" :value="dbNumber ?? undefined" @update:value="value => dbNumber = typeof value === 'number' ? value : null" allow-clear>
              <a-select-option v-for="db in dbNumbers" :key="db" :value="db">{{ `DB${db}` }}</a-select-option>
            </a-select>
          </a-form-item>
          <div class="filter-tail">
            <a-form-item :label="$t('acquisition-data.searchPoint')">
              <a-input :placeholder="$t('acquisition-data.searchPoint')" :disabled="optionsState !== 'ready' || !options.length" :maxlength="128" v-model:value="search" allow-clear />
            </a-form-item>
            <div class="filter-actions table-actions">
              <ActionButton variant="primary" html-type="submit" :disabled="optionsState !== 'ready' || !options.length" :loading="state === 'loading'">{{ $t('common.search') }}</ActionButton>
              <ActionButton :disabled="optionsState !== 'ready' || !options.length" @click="resetFilters">{{ $t('common.reset') }}</ActionButton>
            </div>
          </div>
        </a-form>
      </div>
      <div class="pw-list-toolbar acquisition-table-toolbar">
        <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="$t('acquisition-data.resetWidthsHint')">
          <ActionButton size="small" @click="columns.reset">{{ $t('acquisition-data.resetWidths') }}</ActionButton>
        </a-tooltip>
      </div>
      <div v-if="optionsState !== 'ready'" class="message" role="status">
        {{ $t(optionsState.startsWith('common.') ? optionsState : `acquisition-data.${optionsState === 'empty' ? 'emptyOptions' : optionsState}`) }}
        <ActionButton v-if="optionsState.startsWith('common.')" size="small" @click="loadOptions">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="state.startsWith('common.')" class="message" role="alert">
        {{ $t(state?.startsWith('common.') ? state : `acquisition-data.${state}`) }}
        <ActionButton size="small" @click="loadLatest">{{ $t('acquisition-data.retry') }}</ActionButton>
      </div>
      <div v-else-if="!options.length && state === 'ready'" class="message" role="status">{{ $t('acquisition-data.emptyOptions') }}</div>
      <template v-else>
      <div class="table-scroll">
        <a-table :key="columns.version.value" class="vibe-table pw-table-striped" :data-source="rows" bordered :locale="{ emptyText: $t(state === 'loading' ? 'acquisition-data.loading' : (appliedFilters.pointSearch ? 'acquisition-data.noMatches' : 'acquisition-data.emptyLatest')) }" :scroll="{ x: 'max-content' }" :loading="state === 'loading'" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :width="columns.widths.plcId" :min-width="120" :title="$t('acquisition-data.plc')" data-index="plcId" :ellipsis="true" :resizable="true" />
          <a-table-column :width="columns.widths.dbNumber" :min-width="80" :title="$t('acquisition-data.db')" data-index="dbNumber" :resizable="true">
            <template #default="{ record: row }">DB{{ row.dbNumber }}</template>
          </a-table-column>
          <a-table-column :width="columns.widths.sourceType" :min-width="120" :title="$t('acquisition-data.columns.sourceType')" data-index="sourceType" :resizable="true">
            <template #default="{ record: row }">{{ $t(`acquisition-data.source.${sourceKey(row.sourceType)}`) }}</template>
          </a-table-column>
          <a-table-column :min-width="columnsDefinitions.name.minWidth" :title="$t('acquisition-data.columns.pointName')" data-index="name" :width="columns.widths.name" :resizable="true">
            <template #default="{ record: row }">{{ row.name || row.pointId }}</template>
          </a-table-column>
          <a-table-column :min-width="columnsDefinitions.pointId.minWidth" :title="$t('acquisition-data.columns.pointId')" data-index="pointId" :width="columns.widths.pointId" :resizable="true" />
          <a-table-column :width="columns.widths.dataType" :min-width="90" :title="$t('acquisition-data.columns.dataType')" data-index="dataType" :resizable="true" />
          <a-table-column :width="columns.widths.value" :min-width="100" :title="$t('acquisition-data.columns.value')" data-index="value" :resizable="true">
            <template #default="{ record: row }">{{ rawValue(row.value) }}</template>
          </a-table-column>
          <a-table-column :width="columns.widths.quality" :min-width="100" :title="$t('acquisition-data.columns.quality')" data-index="quality" :resizable="true">
            <template #default="{ record: row }"><a-tag :title="row.reason || ''" :color="qualityKey(row) === 'good' ? 'success' : 'error'">{{ $t(`acquisition-data.quality.${qualityKey(row)}`) }}</a-tag></template>
          </a-table-column>
          <a-table-column :width="columns.widths.observedAt" :min-width="170" :title="$t('acquisition-data.columns.observedAt')" data-index="observedAt" :resizable="true">
            <template #default="{ record: row }"><span :title="row.observedAt || ''">{{ formatShanghaiDateTime(row.observedAt) || $t('acquisition-data.missingTime') }}</span></template>
          </a-table-column>
        </a-table>
      </div>
      <div v-if="state === 'ready'" class="pagination-scroll">
        <PwPagination :current-page="page" :page-size="pageSize" :page-sizes="[20, 50, 100]" :total="total" class="pagination" @current-change="changePage" @size-change="changeSize" :show-size-changer="true" :show-quick-jumper="false" />
      </div>
      </template>
    </BaseCard>
  </div>
</template>

<script setup lang="ts">
import type * as D from '@/app/acquisition-data/types'
import PwPagination from '@/components/common/PwPagination.vue'
import { onBeforeUnmount, ref, watch } from 'vue'
import { QuestionCircleOutlined as QuestionFilled } from '@ant-design/icons-vue'
import ActionButton from '@/components/common/ActionButton.vue'
import BaseCard from '@/components/common/BaseCard.vue'
import { formatShanghaiDateTime } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { browseLatest } from '../../api/index'
import { useAcquisitionScope, requestStatus, rawValue, qualityKey, sourceKey } from '../../composables/useAcquisitionScope'

const { pageRoot, pagePadding, options, optionsState, plcId, dbNumber, dbNumbers, selection, loadOptions } = useAcquisitionScope()
const columnsDefinitions = {
  plcId: { width: 190, minWidth: 120 }, dbNumber: { width: 100, minWidth: 80 }, sourceType: { width: 140, minWidth: 120 },
  name: { width: 190, minWidth: 120, flexible: true }, pointId: { width: 190, minWidth: 120, flexible: true },
  dataType: { width: 120, minWidth: 90 }, value: { width: 150, minWidth: 100 },
  quality: { width: 130, minWidth: 100 }, observedAt: { width: 200, minWidth: 170 }
}
const columns = useTableColumnWidths('acquisition-data.realtime', columnsDefinitions)
const rows = ref<D.Point[]>([])
const search = ref('')
const appliedFilters = ref<{ pointSearch?: string; plcId?: string; dbNumber?: number }>({})
const state = ref('idle')
const page = ref(1)
const pageSize = ref(50)
const total = ref(0)
let sequence = 0

function queryLatest() {
  const pointSearch = search.value.trim()
  appliedFilters.value = { ...selection(), ...(pointSearch ? { pointSearch } : {}) }
  page.value = 1
  return loadLatest()
}
function resetFilters() {
  plcId.value = ''
  dbNumber.value = null
  search.value = ''
  return queryLatest()
}
async function loadLatest() {
  const current = ++sequence
  rows.value = []
  total.value = 0
  if (optionsState.value !== 'ready') { state.value = 'idle'; return }
  state.value = 'loading'
  try {
    const data = await browseLatest({ ...appliedFilters.value, page: page.value, pageSize: pageSize.value })
    if (current !== sequence) return
    rows.value = data.items
    total.value = data.total
    state.value = 'ready'
  } catch (error) {
    if (current !== sequence) return
    state.value = requestStatus(error)
  }
}
watch(optionsState, status => {
  if (status === 'ready') queryLatest()
  else loadLatest()
}, { flush: 'sync' })
function changePage(value: number) { if (page.value !== value) { page.value = value; loadLatest() } }
function changeSize(value: number) { if (pageSize.value !== value) { pageSize.value = value; page.value = 1; loadLatest() } }
onBeforeUnmount(() => { sequence++ })
const activeHelp = ref('')
</script>

<style scoped>
/* 按侧栏展开后的实际内容宽度适配页面。 */
.page-layout { container-type: inline-size; }
.data-card { --data-inset: 24px; }
.data-card :deep(.base-card__body) { padding: 0; }
.data-card :deep(.base-card__header) { flex-wrap: wrap; padding-block: 12px; }
.data-card :deep(.base-card__actions) { min-width: 0; max-width: 100%; flex: 0 1 auto; }
.data-card :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
.card-title { margin: 0; color: var(--text-primary); font-size: 16px; font-weight: 590; line-height: 1.35; overflow-wrap: anywhere; }
.help-trigger { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--text-secondary); font-size: 16px; cursor: pointer; }
.help-trigger:hover { color: var(--primary); }
.help-trigger:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.help-content { max-width: min(340px, calc(100vw - 56px)); white-space: normal; overflow-wrap: anywhere; }
.data-card :deep(.table-actions) { min-width: 0; max-width: 100%; flex-wrap: wrap; }
.plc-option { height: auto; min-height: 34px; padding-block: 6px; line-height: 1.4; white-space: normal; overflow-wrap: anywhere; }
.filter-section { padding: 16px var(--data-inset); border-bottom: 1px solid var(--border-secondary); }
.filter-form, .filter-tail { display: flex; flex-wrap: wrap; align-items: end; gap: 16px; }
.filter-tail { flex: 2 1 min(100%, 292px); min-width: 0; gap: inherit; }
.filter-form :deep(.ant-form-item) { flex: 1 1 min(100%, 140px); min-width: 0; margin: 0; }
.filter-form :deep(.ant-select), .filter-form :deep(.ant-input) { width: 100%; }
.filter-actions { margin-inline-start: auto; }
.acquisition-table-toolbar { margin: 12px var(--data-inset) var(--pw-list-gap); }
.table-scroll { width: 100%; padding: 0 var(--data-inset); min-width: 0; }
.pagination-scroll { width: 100%; padding: 0 var(--data-inset) 24px; }
.pagination { display: flex; justify-content: flex-start; flex-wrap: wrap; row-gap: 8px; }
.message { padding: 20px var(--data-inset); color: var(--text-secondary); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
@container (max-width: 640px) {
  .data-card { --data-inset: 16px; }
  .data-card :deep(.base-card__header) { padding-inline: var(--data-inset); }
}

@container (max-width: 180px) {
  .data-card :deep(.base-card__header) { padding: 12px 6px; gap: 8px; }
  .data-card :deep(.base-card__title-wrap), .data-card :deep(.base-card__actions) { width: 100%; min-width: 0; }
  .data-card :deep(.base-card__title) { white-space: normal; overflow-wrap: anywhere; }
  .data-card :deep(.table-actions) { width: 100%; }
  .data-card { --data-inset: 6px; }
  .filter-form { gap: 8px; }
  .filter-form :deep(.ant-form-item-label) { white-space: normal; height: auto; line-height: 1.4; overflow-wrap: anywhere; }
  .filter-form :deep(.ant-input-affix-wrapper) { padding-inline: 4px; }
}
</style>
