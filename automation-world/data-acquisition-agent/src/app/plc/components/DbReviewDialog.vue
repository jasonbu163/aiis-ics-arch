<!-- 整 DB 核对只展示保存前的服务端差异，提交不回传点表。 -->
<template>
  <Teleport to="#daa-feedback">
    <ElDialog :model-value="true" :title="t(addresses ? 'plc.review.addresses' : 'plc.review.names')"
      :close-on-click-modal="false" :close-on-press-escape="!local.busy" :show-close="!local.busy"
      width="min(1080px, calc(100vw - 32px))" top="4vh" class="daa-name-dialog"
      @update:model-value="$event || local.closeReview()">
      <strong>{{ plc?.name }} / {{ db?.name }} · DB{{ db?.number }}</strong>
      <p>{{ t('plc.review.summary', stats) }}</p>
      <p v-if="addresses">{{ t('plc.review.length', { layout: review.dbLength, configured: db?.length, extra: (db?.length ?? 0) - review.dbLength }) }}</p>
      <ElAlert v-if="addresses" :title="t('plc.review.warning')" type="warning" :closable="false" />
      <ElAlert v-if="!review.token && !review.issues.length" :title="t('plc.review.noChange')" type="info" :closable="false" />
      <div v-if="review.issues.length" role="alert" style="max-height: 100px; overflow: auto; color: var(--el-color-danger)">
        <p v-for="(issue,i) in review.issues" :key="i">{{ points.get(issue.path)?.sourcePath || issue.path }} · {{ local.label(issue.code) }}</p>
      </div>
      <el-table :data="pageRows" row-key="pointId" size="small" max-height="36vh">
        <el-table-column :label="t('plc.naming.sourcePath')" min-width="210">
          <template #default="{row}">{{ row.point.sourcePath }}<small class="muted-cell">{{ row.point.dataType }}</small></template>
        </el-table-column>
        <el-table-column :label="t('common.local.addressSummary')" min-width="155">
          <template #default="{row}">
            {{ address(row.point.address?.offset, row.point.address?.bit) }}
            <span v-if="row.offset != null"> → {{ address(row.offset, row.bit) }}</span>
            <small class="muted-cell">{{ t(row.point.address?.confirmed ? 'plc.naming.addressConfirmed' : 'plc.naming.addressPending') }}</small>
          </template>
        </el-table-column>
        <el-table-column :label="t('plc.naming.technicalName')" min-width="205">
          <template #default="{row}">{{ row.point.name || '—' }}<span v-if="row.proposedName"> → {{ row.proposedName }}</span>
            <small class="muted-cell">{{ t('plc.naming.modes.' + (row.proposedMode ?? row.point.nameMode ?? 'legacy')) }}</small>
          </template>
        </el-table-column>
        <el-table-column :label="t('plc.naming.reason')" min-width="150">
          <template #default="{row}">{{ t(row.reason) }}<small v-if="row.point.address?.confirmed" class="muted-cell">{{ row.point.address.reason }}</small></template>
        </el-table-column>
      </el-table>
      <ElPagination v-model:current-page="page" :page-size="20" :total="review.rows.length" layout="total, prev, pager, next" />
      <template #footer>
        <div v-if="addresses && review.token" class="console-stack">
          <ElInput v-model="reason" maxlength="128" show-word-limit :placeholder="t('plc.review.reason')" :aria-label="t('plc.review.reason')" :disabled="local.busy" />
          <ElCheckbox v-model="reviewed" :disabled="local.busy">{{ t('plc.review.checked') }}</ElCheckbox>
        </div>
        <div class="console-action-group">
          <ConsoleActionButton label-key="plc.sourceImport.closePreview" :disabled="local.busy" @click="local.closeReview" />
          <ConsoleActionButton :label-key="addresses ? 'plc.review.saveAddresses' : 'plc.review.saveNames'" tone="primary"
            :disabled="local.busy || !review.token || (addresses && (!reviewed || !reason.trim()))" @click="local.confirmReview(reviewed, reason)" />
        </div>
      </template>
    </ElDialog>
  </Teleport>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElAlert, ElCheckbox, ElDialog, ElInput, ElPagination } from 'element-plus';
import { useI18n } from 'vue-i18n';
import type { LocalConsole } from '../../../console/composables/useLocalAcquisitionConsole';
import type { DbReview } from '../../../services/localAcquisition';
import ConsoleActionButton from '../../../components/console/ConsoleActionButton.vue';
const { local, review } = defineProps<{ local: LocalConsole; review: DbReview }>();
const { t } = useI18n();
const page = ref(1), reviewed = ref(false), reason = ref('');
const addresses = local.reviewAction === 'addresses';
const plc = local.plcs.find(p => p.id === local.selectedPlc);
const db = local.dbs.find(d => d.id === local.selectedDb);
const points = new Map(local.draft?.points.map(p => [p.id, p]));
const manual = new Set(local.draft?.manualPointIds);
const stats = {
    total: review.rows.length, confirm: review.rows.filter(r => r.confirmAddress).length,
    keep: review.rows.filter(r => !r.confirmAddress).length, names: review.rows.filter(r => r.proposedName).length,
    issues: review.issues.length,
};
const pageRows = computed(() => review.rows.slice((page.value - 1) * 20, page.value * 20).map(row => {
    const point = points.get(row.pointId)!;
    const reason = manual.has(row.pointId) ? 'plc.manualPoint.origin' : row.confirmAddress ? 'plc.review.confirm'
        : row.proposedName ? 'plc.review.fill' : !point.address?.confirmed ? 'plc.review.skip' : 'plc.review.keep';
    return { ...row, point, reason };
}));
function address(offset?: number | null, bit?: number | null) {
    return offset == null ? '—' : bit == null ? String(offset) : offset + '.' + bit;
}
</script>
