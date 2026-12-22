<!-- 文件路径: /frontend-typescript/src/app/acquisition-data/views/history/HistoryDetailDialog.vue
     功能描述: 展示当前历史样本的完整只读点值与采集时间。 -->
<template>
  <a-modal width="min(1100px, calc(100vw - 24px))" class="standard-form-dialog compact-form-dialog" destroy-on-close :open="visible" mask-closable :closable="false" centered @cancel="$emit('update:visible', false)">
    <template #title>
      <h2 class="pw-dialog-heading">{{ $t('acquisition-data.detail') }}</h2>
    </template>
    <div v-if="state === 'loading'" class="message" role="status">{{ $t('acquisition-data.loading') }}</div>
    <div v-else-if="state === 'unavailable'" class="message" role="alert">{{ $t('acquisition-data.unavailable') }}</div>
    <div v-else-if="state === 'invalidSample' || state?.startsWith('common.')" class="message" role="alert">
      {{ $t(state?.startsWith('common.') ? state : `acquisition-data.${state}`) }}
      <ActionButton size="small" @click="$emit('retry')">{{ $t('acquisition-data.retry') }}</ActionButton>
    </div>
    <template v-else-if="detail">
      <div class="detail-heading">
        <div><strong>{{ $t('acquisition-data.contract') }}:</strong> {{ detail.ingestContract ?? $t('acquisition-data.contractUnknown') }}</div>
        <div>{{ $t('acquisition-data.sampleHint', { count: detail.pointCount }) }}</div>
        <div><strong>{{ $t('acquisition-data.plc') }}:</strong> {{ detail.plcId }}</div>
        <div><strong>{{ $t('acquisition-data.db') }}:</strong> DB{{ detail.dbNumber }}</div>
        <div><strong>{{ $t('acquisition-data.columns.sourceType') }}:</strong> {{ $t(`acquisition-data.source.${sourceKey(detail.sourceType)}`) }}</div>
        <div><strong>{{ $t('acquisition-data.columns.instanceId') }}:</strong> {{ detail.instanceId }}</div>
        <div><strong>{{ $t('acquisition-data.columns.sampleId') }}:</strong> {{ detail.sampleId }}</div>
        <div><strong>{{ $t('acquisition-data.columns.groupId') }}:</strong> {{ detail.groupId ?? '—' }}</div>
        <div><strong>{{ $t('acquisition-data.columns.configRevision') }}:</strong> {{ detail.configRevision ?? '—' }}</div>
        <div><strong>{{ $t('acquisition-data.columns.sampledAt') }}:</strong> <span :title="detail.sampledAt || ''">{{ formatShanghaiDateTime(detail.sampledAt) || $t('acquisition-data.missingTime') }}</span></div>
      </div>
      <div class="pw-list-toolbar">
        <a-tooltip placement="top" :trigger="['hover', 'focus']" :title="$t('acquisition-data.resetWidthsHint')">
          <ActionButton size="small" @click="columns.reset">{{ $t('acquisition-data.resetWidths') }}</ActionButton>
        </a-tooltip>
      </div>
      <div class="table-scroll">
        <a-table :key="columns.version.value" class="vibe-table pw-table-striped" :data-source="detail.points.slice((page - 1) * 100, page * 100)" row-key="pointId" bordered :scroll="{ x: 'max-content', y: '38vh' }" :pagination="false" @resize-column="(width, column) => columns.onHeaderDragEnd(width, column.width, { property: column.dataIndex })">
          <a-table-column :min-width="columnsDefinitions.name.minWidth" :title="$t('acquisition-data.columns.pointName')" data-index="name" :width="columns.widths.name" :resizable="true">
            <template #default="{ record: row }">{{ row.name || row.pointId }}</template>
          </a-table-column>
          <a-table-column :min-width="columnsDefinitions.pointId.minWidth" :title="$t('acquisition-data.columns.pointId')" data-index="pointId" :width="columns.widths.pointId" :resizable="true" />
          <a-table-column :width="columns.widths.dataType" :min-width="90" :title="$t('acquisition-data.columns.dataType')" data-index="dataType" :resizable="true" />
          <a-table-column :width="columns.widths.value" :min-width="100" :title="$t('acquisition-data.columns.value')" data-index="value" :resizable="true">
            <template #default="{ record: row }">{{ rawValue(row.value) }}</template>
          </a-table-column>
          <a-table-column :width="columns.widths.quality" :min-width="100" :title="$t('acquisition-data.columns.quality')" data-index="quality" :resizable="true">
            <template #default="{ record: row }"><a-tag :color="qualityKey(row) === 'good' ? 'success' : 'error'">{{ $t(`acquisition-data.quality.${qualityKey(row)}`) }}</a-tag></template>
          </a-table-column>
          <a-table-column :width="columns.widths.reason" :min-width="100" :title="$t('acquisition-data.columns.reason')" data-index="reason" :resizable="true">
            <template #default="{ record: row }">{{ row.reason ?? '—' }}</template>
          </a-table-column>
          <a-table-column :width="columns.widths.observedAt" :min-width="170" :title="$t('acquisition-data.columns.observedAt')" data-index="observedAt" :resizable="true">
            <template #default="{ record: row }"><span :title="row.observedAt || ''">{{ formatShanghaiDateTime(row.observedAt) || $t('acquisition-data.missingTime') }}</span></template>
          </a-table-column>
        </a-table>
        <PwPagination v-if="detail.pointCount > 100" :current-page="page" :page-size="100" :total="detail.pointCount" :show-size-changer="false" :show-quick-jumper="false" @current-change="page = $event" />
      </div>
    </template>
    <template #footer>
      <div class="core-dialog-footer">
        <ActionButton @click="$emit('update:visible', false)">{{ $t('acquisition-data.close') }}</ActionButton>
      </div>
    </template>
  </a-modal>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import PwPagination from '@/components/common/PwPagination.vue'
import ActionButton from '@/components/common/ActionButton.vue'
import { formatShanghaiDateTime } from '@/utils/date'
import { useTableColumnWidths } from '@/utils/tableColumnWidths'
import { rawValue, qualityKey, sourceKey } from '../../composables/useAcquisitionScope'
const props = defineProps({ visible: Boolean, state: { type: String, required: true }, detail: Object as import('vue').PropType<import('../../types').Sample | null> })
const page = ref(1)
watch(() => props.detail, () => { page.value = 1 })
defineEmits<{ 'update:visible': [visible: boolean]; retry: [] }>()
const columnsDefinitions = {
  name: { width: 190, minWidth: 120, flexible: true }, pointId: { width: 190, minWidth: 120, flexible: true },
  dataType: { width: 120, minWidth: 90 }, value: { width: 150, minWidth: 100 },
  quality: { width: 130, minWidth: 100 }, reason: { width: 150, minWidth: 100 },
  observedAt: { width: 200, minWidth: 170 }
}
const columns = useTableColumnWidths('acquisition-data.history.detail', columnsDefinitions)
</script>

<style scoped>
.detail-heading { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; margin-bottom: 16px; color: var(--text-primary); overflow-wrap: anywhere; }
.table-scroll { width: 100%; overflow-x: auto; }
.message { color: var(--text-secondary); display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
</style>
