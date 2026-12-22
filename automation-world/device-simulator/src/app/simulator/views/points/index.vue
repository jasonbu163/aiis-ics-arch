<!-- 多DB完整配置/导入/地址/命名；10/20/50分页与跨页选择只影响明确点ID。 -->
<template>
  <section class="console-stack" data-testid="page-points">
    <ConfigRevisionBar />
    <el-alert v-if="local.saveOutcome && (local.previewUnknowns?.length || local.previewReleases?.length)" :title="t('simulator.closeRecovery.'+local.saveOutcome)" type="info" :closable="false" />
    <el-alert v-if="local.saveFailure && local.previewUnknowns?.length" :title="t('simulator.closeRecovery.rejected', {code:local.saveFailure})" type="error" :closable="false" />
    <ConsoleCard v-if="local.previewUnknowns?.length" title-key="simulator.previewRecovery.title">
      <el-alert :title="t('simulator.previewRecovery.hint')" type="warning" :closable="false" />
      <ul data-testid="preview-unknown-list"><li v-for="item in local.previewUnknowns" :key="item.id">{{ item.kind || '—' }} · {{ item.code }}</li></ul>
    </ConsoleCard>
    <ConsoleCard v-if="local.uncertainControls?.length" title-key="simulator.controlRecovery.title">
      <el-alert :title="t('simulator.controlRecovery.hint')" type="warning" :closable="false" />
      <ul data-testid="control-unknown-list">
        <li v-for="item in local.uncertainControls" :key="item.id">
          {{ t('simulator.'+item.command) }} · {{ item.instanceId }} · {{ item.code }} · {{ t('simulator.epoch') }}: {{ item.epoch }} · {{ t('simulator.controlRecovery.requestedRevision') }}: {{ item.loadedRevision ?? '—' }}
        </li>
      </ul>
      <div class="ds-actions">
        <ConsoleActionButton label-key="simulator.controlRecovery.inspect" data-testid="control-unknown-inspect" :disabled="local.busy || local.checkingControls" :loading="local.checkingControls" @click="local.reviewUncertainControls()" />
        <ConsoleActionButton v-if="local.controlReview" label-key="simulator.controlRecovery.accept" data-testid="control-unknown-accept" :disabled="local.busy || local.checkingControls" @click="local.acceptReviewedControls()" />
      </div>
      <el-alert v-if="local.controlReviewError" :title="t('simulator.controlRecovery.'+local.controlReviewError)" type="warning" :closable="false" />
      <template v-if="local.controlReview">
        <p>{{ t('simulator.controlRecovery.currentOnly') }}</p>
        <ul data-testid="control-unknown-current">
          <li v-for="fact in local.controlReview.facts" :key="fact.instanceId">
            {{ fact.name }} · {{ fact.instanceId }} · {{ t('simulator.states.'+fact.state) }} · {{ t('simulator.epoch') }}: {{ fact.epoch }} · {{ t('simulator.controlRecovery.loadedRevision') }}: {{ fact.loadedRevision ?? '—' }}
          </li>
        </ul>
      </template>
    </ConsoleCard>
    <ConsoleCard v-if="local.uncertainSave" title-key="simulator.saveRecovery.title">
      <el-alert :title="t(local.uncertainSave.reason === 'known_readback' ? 'simulator.saveRecovery.knownReadback' : local.uncertainSave.reason === 'known_cleanup' ? 'simulator.saveRecovery.knownCleanup' : 'simulator.saveRecovery.hint')" type="warning" :closable="false" />
      <div class="ds-actions">
        <ConsoleActionButton label-key="simulator.saveRecovery.inspect" data-testid="save-unknown-inspect" :disabled="local.busy || local.checkingSave" :loading="local.checkingSave" @click="local.reviewUncertainSave()" />
        <ConsoleActionButton v-if="local.saveReview?.matchesSubmitted && local.saveCanResolve" label-key="simulator.saveRecovery.accept" data-testid="save-unknown-accept" :disabled="local.busy || local.checkingSave || local.editing" @click="local.acceptReviewedSave()" />
      </div>
      <el-alert v-if="!local.saveCanResolve" :title="t(local.uncertainSave.cleanupUnproven ? 'simulator.saveRecovery.cleanupPending' : 'simulator.saveRecovery.unsettled')" type="warning" :closable="false" />
      <el-alert v-if="local.saveReviewError" :title="t('simulator.saveRecovery.'+local.saveReviewError)" type="warning" :closable="false" />
      <template v-if="local.saveReview">
        <p>{{ t(!local.saveCanResolve ? 'simulator.saveRecovery.inspectOnly' : local.saveReview.matchesSubmitted ? (local.uncertainSave.reason === 'known_readback' ? 'simulator.saveRecovery.knownMatches' : 'simulator.saveRecovery.matches') : 'simulator.saveRecovery.differs') }}</p>
        <p>{{ t('simulator.saveRecovery.submittedEtag') }}: {{ local.uncertainSave.expectedEtag }}</p>
        <p>{{ t('simulator.saveRecovery.savedEtag') }}: {{ local.saveReview.configuration.etag }}</p>
        <p>{{ t('simulator.saveRecovery.savedRevision') }}: {{ local.saveReview.configuration.latestRevision ?? '—' }}</p>
        <p>{{ t('simulator.saveRecovery.selectedRevision') }}: {{ reviewedSelection ?? '—' }}</p>
        <p>{{ t('simulator.saveRecovery.confirmPoints') }}: {{ local.uncertainSave.confirmPoints.join(', ') || '—' }}</p>
        <p>{{ t('simulator.saveRecovery.instanceConfirmation') }}: {{ reviewedInstance?.namesConfirmation ?? '—' }}</p>
        <p>{{ t('simulator.saveRecovery.dbConfirmation') }}: {{ JSON.stringify(reviewedDb?.addressConfirmation ?? null) }}</p>
        <p>{{ t('simulator.saveRecovery.savedPoints') }}</p>
        <ul v-if="reviewedDb" data-testid="save-unknown-saved-points">
          <li v-for="point in reviewedRows" :key="point.id">
            <strong>{{ point.name || point.sourcePath }} · {{ point.id }}</strong>
            <div>{{ t('simulator.displayNameZh') }}: <span class="ds-saved-value">{{ point.displayNames?.['zh-CN'] ?? '' }}</span></div>
            <div>{{ t('simulator.displayNameEn') }}: <span class="ds-saved-value">{{ point.displayNames?.['en-US'] ?? '' }}</span></div>
            <div>{{ t('simulator.pointDescription') }}: <span class="ds-saved-value">{{ point.description ?? '' }}</span></div>
            <div>{{ t('simulator.saveRecovery.pointConfirmation') }}: {{ JSON.stringify(point.confirmations) }}</div>
          </li>
        </ul>
        <p v-else>{{ t('simulator.saveRecovery.noSavedDb') }}</p>
        <ConsoleActionButton label-key="simulator.saveRecovery.compare" data-testid="save-unknown-compare" @click="showDifferences" />
        <template v-if="diffOpen">
          <p>{{ t('simulator.saveRecovery.differenceHint') }}</p>
          <p v-if="!differences.length">{{ t('simulator.saveRecovery.noDifferences') }}</p>
          <ul data-testid="save-unknown-differences"><li v-for="item in differencePage" :key="item.path">
            <strong>{{ item.path }}</strong> · {{ t('simulator.saveRecovery.localValue') }}: <span class="ds-saved-value">{{ item.local }}</span> · {{ t('simulator.saveRecovery.persisted') }}: <span class="ds-saved-value">{{ item.persisted }}</span>
          </li></ul>
          <el-pagination v-if="differences.length > 50" :current-page="differencePageNumber" :page-size="50" :total="differences.length" layout="prev, pager, next" @current-change="differencePageNumber=$event" />
        </template>
      </template>
    </ConsoleCard>
    <ConsoleCard title-key="simulator.dbPoints">
      <div class="ds-selection-toolbar">
        <el-select v-model="local.instanceId" data-testid="points-instance" :disabled="local.busy" :placeholder="t('simulator.instance')">
          <el-option v-for="i in local.draft?.instances" :key="i.id" :value="i.id" :label="i.name" />
        </el-select>
        <el-select :model-value="allDbs ? '__all__' : local.dbId" @change="chooseDb" data-testid="points-db" :disabled="local.busy" :placeholder="t('simulator.db')">
          <el-option :label="t('simulator.bulk.all')" value="__all__" />
          <el-option v-for="d in local.selected?.dbs" :key="d.id" :value="d.id" :label="d.name+' · DB'+(d.number??'—')" />
        </el-select>
        <ConsoleActionButton label-key="simulator.newDb" data-testid="db-add" :disabled="!local.selected || catalogBound" @click="addDb" />
      </div>
      <el-alert v-if="catalogBound" :title="t('simulator.catalogDetach.structureHint')" type="info" :closable="false" />
      <div v-if="db" class="console-stack">
        <template v-if="!allDbs">
        <el-alert v-if="hasTheory && !db.addressConfirmation" :title="t('simulator.theoreticalAddresses')" type="warning" :closable="false" />
        <el-form label-position="top" class="ds-form-grid">
          <el-form-item :label="t('simulator.name')">
            <el-input v-model="db.name" data-testid="db-name" maxlength="100" :disabled="catalogBound" />
          </el-form-item>
          <el-form-item :label="t('simulator.dbNumber')">
            <el-input-number :model-value="db.number" :key="db.id+numberEdit" @change="changeNumber" data-testid="db-number" :min="1" :max="65535" :disabled="catalogBound" />
          </el-form-item>
          <el-form-item :label="t('simulator.dbLength')">
            <el-checkbox v-model="db.autoLength" :disabled="catalogBound">{{ t('simulator.autoLength') }}</el-checkbox>
            <el-input-number :key="db.id+lengthEdit" :model-value="db.length||null" data-testid="db-length" :min="1" :max="65536" :disabled="catalogBound||db.autoLength" @change="reserve" />
            <small>{{t('simulator.minimum',{size:minimum||'—'})}}</small>
          </el-form-item>
          <el-form-item :label="t('simulator.enabled')">
            <el-switch v-model="db.enabled" />
          </el-form-item>
        </el-form>
        <p v-if="!catalogBound" class="ds-import-note">{{ t('simulator.lengthHelp') }}</p>
        <div class="ds-actions">
          <ConsoleActionButton label-key="simulator.addPoint" data-testid="point-add" :disabled="catalogBound || !db.manual" @click="addPoint" />
          <ConsoleActionButton label-key="simulator.toManual" :disabled="catalogBound || db.manual" @click="manualOpen=true" />
          <ConsoleActionButton label-key="simulator.removeDb" tone="danger" :disabled="catalogBound" @click="deleteDbOpen=true" />
        </div>
        <p v-if="db.binding && !catalogBound" class="ds-import-note">{{ t('simulator.bulk.help') }}</p>
        <div class="ds-actions">
          <ConsoleActionButton v-if="db.binding && !catalogBound" label-key="simulator.bulk.review" tone="primary" data-testid="db-review"
            :title="t('simulator.bulk.warning')" :disabled="blocked || !db.number || !db.points.length || !!db.addressConfirmation" @click="openLayout('review')" />
          <ConsoleActionButton v-if="db.binding && !catalogBound" label-key="simulator.bulk.names" data-testid="db-fill-names"
            :title="t('simulator.bulk.namesHelp')" :disabled="blocked || !db.addressConfirmation || !db.number || !missingCount" @click="previewLayout('missing_names')" />
          <ConsoleActionButton label-key="simulator.standardLayout" data-testid="standard-layout" :disabled="catalogBound || blocked || db.manual" @click="previewLayout('standard')" />
          <ConsoleActionButton label-key="simulator.manualLayout" data-testid="layout-open" :disabled="blocked" @click="openLayout('manual')" />
        </div>
        <p class="ds-import-note" v-if="!local.dirty">{{ t('simulator.bulk.status', { total:db.points.length, named:db.points.length-missingCount, state:t(db.addressConfirmation?'simulator.confirmed':'simulator.pending') }) }}</p>
        </template>
        <el-alert v-if="saved && !local.dirty" :title="t('simulator.bulk.saved')" type="success" :closable="false" />
        <el-input v-model="query" data-testid="point-search" clearable :placeholder="t('simulator.bulk.search')" :aria-label="t('simulator.bulk.search')" :disabled="local.busy" />
        <div class="ds-actions">
          <ConsoleActionButton size="small" data-testid="point-page" label-key="simulator.bulk.page" :title="t('simulator.bulk.pageHelp')" :disabled="local.busy || !rows.length" @click="selectPage(true)" />
          <ConsoleActionButton size="small" data-testid="point-filtered" label-key="simulator.bulk.filtered" :title="t('simulator.bulk.filteredHelp')" :disabled="local.busy || !filtered.length" @click="selectScope('filtered')" />
          <ConsoleActionButton size="small" data-testid="point-select-db" :title="t('simulator.bulk.selectionHelp')" :disabled="local.busy || allDbs || !db.points.length" @click="selectScope('db')">
            {{ t('simulator.bulk.select', { count:allDbs ? 0 : db.points.length }) }}
          </ConsoleActionButton>
          <ConsoleActionButton size="small" data-testid="point-plc" label-key="simulator.bulk.plc" :title="t('simulator.bulk.plcHelp',{count:plcPoints.length})" :disabled="local.busy || !plcPoints.length" @click="selectScope('plc')" />
          <ConsoleActionButton size="small" label-key="simulator.bulk.clear" :title="t('simulator.bulk.clearHelp')" data-testid="point-clear" :disabled="local.busy || !selected.size" @click="selected=new Set()" />
        </div>
        <div class="ds-actions">
          <strong data-testid="point-selection-count" aria-live="polite">{{ t('simulator.bulk.selected',{count:selected.size,total:plcPoints.length,matches:filtered.length}) }}</strong>
          <ConsoleActionButton label-key="simulator.previewNames" data-testid="names-open" :disabled="blocked || !selected.size" @click="previewNames" />
          <ConsoleActionButton label-key="simulator.confirmInitialPolicy" data-testid="points-confirm-initial" :disabled="local.busy||!selected.size" @click="local.save(Array.from(selected))" />
        </div>
        <ConsoleTableShell v-model:current-page="page" v-model:page-size="pageSize" :page-sizes="[10,20,50]" :total="filtered.length">
          <ConsoleDataTable table-id="configuration.points" :data="rows" row-key="id" data-testid="points-table">
            <el-table-column column-key="selection" width="48" :resizable="false" :show-overflow-tooltip="false" fixed="left">
              <template #header>
                <el-checkbox data-testid="point-select-page" :disabled="local.busy || !rows.length" :aria-label="t('simulator.bulk.page')" :title="t('simulator.bulk.page')"
                  :indeterminate="rows.some(p=>selected.has(p.id)) && !rows.every(p=>selected.has(p.id))" :model-value="rows.length>0&&rows.every(p=>selected.has(p.id))" @change="selectPage" />
              </template>
              <template #default="{row}">
                <el-checkbox :disabled="local.busy" :aria-label="row.sourcePath || row.name" :model-value="selected.has(row.id)" :data-testid="'point-select-'+row.id" @change="toggle(row.id)" />
              </template>
            </el-table-column>
            <el-table-column v-if="allDbs" column-key="db" min-width="180" :label="t('simulator.db')">
              <template #default="{row}">{{ dbLabels.get(row.id) }}</template>
            </el-table-column>
            <el-table-column column-key="name" min-width="200" prop="name" :label="t('simulator.name')" />
            <el-table-column column-key="displayName" min-width="200" :label="t('simulator.currentDisplayName')">
              <template #default="{row}">{{ row.displayNames?.[locale === 'zh-CN' ? 'zh-CN' : 'en-US'] ?? '' }}</template>
            </el-table-column>
            <el-table-column column-key="sourcePath" min-width="240" prop="sourcePath" :label="t('simulator.sourcePath')" />
            <el-table-column column-key="dataType" min-width="110" prop="dataType" :label="t('simulator.dataType')" />
            <el-table-column column-key="address" min-width="110" :label="t('simulator.address')">
              <template #default="{row}">{{ row.byte??'—' }}{{ row.bit===null?'':'.'+row.bit }}</template>
            </el-table-column>
            <el-table-column column-key="confirmation" min-width="120" :label="t('simulator.confirmation')">
              <template #default="{row}">{{ t(row.confirmations.initial&&row.confirmations.policy?'simulator.confirmed':'simulator.pending') }}</template>
            </el-table-column>
            <el-table-column v-if="!allDbs" column-key="actions" width="200" :resizable="false" :show-overflow-tooltip="false" fixed="right" :label="t('simulator.action')">
              <template #default="{row}">
                <div class="ds-actions">
                <ConsoleActionButton label-key="simulator.edit" size="small" data-testid="point-edit" @click="edit(row)" />
                <ConsoleActionButton label-key="simulator.remove" size="small" tone="danger" :disabled="catalogBound || !db.manual" @click="deleting=row" />
                </div>
              </template>
            </el-table-column>
          </ConsoleDataTable>
        </ConsoleTableShell>
      </div>
      <el-empty v-else :image-size="64" :description="t('simulator.selectDb')" />
    </ConsoleCard>
    <SourceImportPanel v-if="!catalogBound" />
    <PointEditor v-model="editorOpen" :point="editor" :structure-locked="catalogBound" @confirm="keep" />
    <PointNamePreviewDialog :preview="candidate" :busy="local.busy" @cancel="cancelPreview" @confirm="confirmPreview" />
    <el-dialog v-model="layoutOpen" :title="t(layoutMethod==='review'?'simulator.bulk.review':'simulator.manualLayout')" :append-to-body="false"
      :close-on-click-modal="false" :show-close="!local.busy" :close-on-press-escape="!local.busy">
      <p v-if="layoutMethod==='review'">{{ t('simulator.bulk.warning') }}</p>
      <el-alert v-if="previewError" type="error" :closable="false" :title="te('simulator.errors.'+previewError) ? t('simulator.errors.'+previewError) : t('simulator.operationFailedWithCode', {code:previewError})" />
      <el-input v-model="reason" :disabled="local.busy" data-testid="layout-reason" :placeholder="t('simulator.manualReason')" maxlength="1000" />
      <template #footer>
        <ConsoleActionButton label-key="simulator.cancel" :disabled="local.busy" @click="layoutOpen=false" />
        <ConsoleActionButton label-key="simulator.preview" data-testid="layout-preview" :disabled="blocked || !reason.trim()" @click="previewLayout(layoutMethod)" />
      </template>
    </el-dialog>
    <ConsoleOperationDialog v-model="manualOpen" title-key="simulator.toManual" message-key="simulator.toManualHint" cancel-label-key="simulator.cancel" confirm-label-key="simulator.confirm" @confirm="convertManual" />
    <ConsoleOperationDialog v-model="deleteDbOpen" title-key="simulator.removeDb" message-key="simulator.removeDbHint" cancel-label-key="simulator.cancel" confirm-label-key="simulator.confirm" confirm-tone="danger" @confirm="removeDb" />
    <ConsoleOperationDialog :model-value="!!deleting" title-key="simulator.remove" message-key="simulator.removePointHint" cancel-label-key="simulator.cancel" confirm-label-key="simulator.confirm" confirm-tone="danger" @update:model-value="deleting=null" @confirm="removePoint" />
  </section>
</template>
<script setup lang="ts">
import ConsoleDataTable from '../../../../components/console/ConsoleDataTable.vue';
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { simulatorKey } from '../../../../console/composables/useDeviceSimulator';
import * as ipc from '../../../../services/deviceSimulator';
import ConsoleCard from '../../../../components/console/ConsoleCard.vue';
import ConsoleActionButton from '../../../../components/console/ConsoleActionButton.vue';
import ConsoleTableShell from '../../../../components/console/ConsoleTableShell.vue';
import ConsoleOperationDialog from '../../../../components/console/ConsoleOperationDialog.vue';
import ConfigRevisionBar from '../../../../components/console/ConfigRevisionBar.vue';
import SourceImportPanel from '../../components/SourceImportPanel.vue';
import { ElMessageBox } from 'element-plus';
import { pointMatches, width } from '../../policyEditing';
import PointEditor from '../../components/PointEditor.vue';
import PointNamePreviewDialog from '../../components/PointNamePreviewDialog.vue';
const local = inject(simulatorKey)!, { t, te, locale } = useI18n(), db = computed(() => local.selectedDb), page = ref(1), pageSize = ref(10), selected = ref(new Set<string>()), editorOpen = ref(false), editor = ref<ipc.Point | null>(null), deleting = ref<ipc.Point | null>(null), candidate = ref<ipc.Preview | null>(null), layoutOpen = ref(false), reason = ref(''), manualOpen = ref(false), deleteDbOpen = ref(false);
const query = ref(''), allDbs = ref(false);
const plcPoints = computed(() => local.selected?.dbs.flatMap(d => d.points) ?? []);
const dbLabels = computed(() => new Map(local.selected?.dbs.flatMap(d => d.points.map(p => [p.id, d.name+' · DB'+(d.number??'—')] as const))));
const filtered = computed(() => (allDbs.value ? plcPoints.value : db.value?.points ?? []).filter(p => pointMatches(p, query.value)));
const rows = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
const catalogBound = computed(() => !!local.selected?.catalog);
const reviewedDb = computed(() => local.saveReview?.configuration.workspace.instances.find(i => i.id === local.instanceId)?.dbs.find(d => d.id === local.dbId));
const reviewedInstance = computed(() => local.saveReview?.configuration.workspace.instances.find(i => i.id === local.instanceId));
const reviewedRows = computed(() => reviewedDb.value?.points.slice((page.value - 1) * pageSize.value, page.value * pageSize.value) || []);
const reviewedSelection = computed(() => local.saveReview?.configuration.selections.find(s => s.instanceId === local.instanceId)?.revisionId);
const diffOpen = ref(false), differencePageNumber = ref(1);
type Difference = {path: string; local: string; persisted: string};
function collectDifferences(a: unknown, b: unknown, path: string, out: Difference[]) {
    if (a === b) return;
    if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.max(a.length, b.length); i++) collectDifferences(a[i], b[i], `${path}[${i}]`, out); return; }
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        const left = a as Record<string, unknown>, right = b as Record<string, unknown>;
        for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) collectDifferences(left[key], right[key], path ? `${path}.${key}` : key, out);
        return;
    }
    out.push({path, local: JSON.stringify(a) ?? '—', persisted: JSON.stringify(b) ?? '—'});
}
const differences = computed(() => { const result: Difference[] = []; if (diffOpen.value && local.saveReview) collectDifferences(local.draft, local.saveReview.configuration.workspace, '', result); return result; });
const differencePage = computed(() => differences.value.slice((differencePageNumber.value - 1) * 50, differencePageNumber.value * 50));
function showDifferences() { diffOpen.value = true; differencePageNumber.value = 1; local.noteSaveDifferences(); }
watch(() => local.saveReview?.configuration.etag, () => { diffOpen.value = false; });
const layoutMethod = ref<'manual' | 'review'>('manual');
const missingCount = computed(() => db.value?.points.filter(p => !p.name).length ?? 0);
const blocked = computed(() => local.dirty || local.busy || local.editing || local.unknown || !!local.uncertainSave);
const saved = ref(false);
const previewError = ref<string | null>(null);
let epoch = 0;
function cancelPreview() {
    const previous = candidate.value;
    candidate.value = null;
    if (previous) void local.releasePreview(previous);
}
function resetScope() {
    epoch++;
    allDbs.value = false;
    query.value = '';
    saved.value = false;
    layoutOpen.value = false;
    selected.value = new Set();
    page.value = 1;
    cancelPreview();
}
watch(() => local.instanceId, () => { local.dbId = local.selected?.dbs[0]?.id || ''; });
watch([() => local.instanceId, () => local.dbId, () => local.configuration], resetScope);
onBeforeUnmount(resetScope);
watch(query, () => { page.value = 1; selected.value.clear(); }, { flush: 'sync' });
function chooseDb(id: string) {
    resetScope();
    if (id !== '__all__') local.dbId = id;
    else allDbs.value = true;
}
function selectScope(scope: 'filtered' | 'db' | 'plc') {
    if (local.busy || !db.value || (scope === 'db' && allDbs.value)) return;
    if (scope === 'plc') chooseDb('__all__');
    if (scope !== 'filtered') query.value = '';
    selected.value = new Set(filtered.value.map(p => p.id));
}
function toggle(id: string) { const next = new Set(selected.value); next.has(id) ? next.delete(id) : next.add(id); selected.value = next; }
function selectPage(value: unknown) { const next = new Set(selected.value); rows.value.forEach(p => value ? next.add(p.id) : next.delete(p.id)); selected.value = next; }
const numberEdit=ref(0), lengthEdit=ref(0);
const hasTheory=computed(()=>Boolean((db.value?.binding as {theoreticalLength?:number}|null)?.theoreticalLength));
const minimum=computed(()=>Math.max((db.value?.binding as {theoreticalLength?:number}|null)?.theoreticalLength??0,...(db.value?.points.map(p=>p.byte==null?0:p.byte+width(p.dataType))||[]),...(db.value?.regions.map(r=>Math.ceil((r.firstBit+r.bitLength)/8))||[])));
watch(minimum, size=>{if(db.value?.autoLength && size>db.value.length) db.value.length=Math.ceil(size/2)*2;});
async function confirmEdit(message:string) {
    return ElMessageBox.confirm(message, t('simulator.db'), {confirmButtonText:t('simulator.confirm'),cancelButtonText:t('simulator.cancel'),type:'warning'}).then(()=>true,()=>false);
}
async function reserve(value:number|undefined|null){
    const d=db.value;
    if(d && value && (value>=d.length || await confirmEdit(t('simulator.shrink',{before:d.length,after:value})))) d.length=value;
    lengthEdit.value++;
}
async function changeNumber(value:number|undefined|null){
    const d=db.value;
    if(!d || value===d.number) return;
    if(d.number==null || await confirmEdit(t('simulator.renumber',{before:d.number,after:value??'—',count:d.points.length}))) d.number=value??null;
    numberEdit.value++;
}
function addDb() { if (!local.selected)
    return; const d: ipc.Db = { id: crypto.randomUUID(), name: 'DB', number:null, length:0, autoLength:true, enabled: true, manual: true, binding: null, points: [], policy: {}, regions: [], addressConfirmation: null }; local.selected.dbs.push(d); local.dbId = d.id; }
function addPoint() { if (!db.value)
    return; editor.value = { id: crypto.randomUUID(), name: '', displayName: '', dataType: 'BOOL', enabled: true, sourcePath: '', segments: [], byte: 0, bit: 0, manualReason: '', manual: true, policy: {}, confirmations: { initial: null, policy: null } }; editorOpen.value = true; }
function edit(p: ipc.Point) { editor.value = p; editorOpen.value = true; }
function keep(p: ipc.Point) { if (!db.value)
    return; const at = db.value.points.findIndex(v => v.id === p.id); if (at < 0)
    db.value.points.push(p);
else
    db.value.points[at] = p; }
function removePoint() {
    if (!db.value || !deleting.value) return;
    selected.value.delete(deleting.value.id);
    db.value.points = db.value.points.filter(p => p.id !== deleting.value!.id);
    deleting.value = null;
}
function removeDb() { if (local.selected)
    local.selected.dbs = local.selected.dbs.filter(d => d.id !== local.dbId); local.dbId = local.selected?.dbs[0]?.id || ''; deleteDbOpen.value = false; }
function convertManual() { if (db.value) {
    db.value.manual = true;
    db.value.binding = null;
    db.value.points.forEach(p => p.manual = true);
} manualOpen.value = false; }
function openLayout(method: 'manual' | 'review') {
    layoutMethod.value = method;
    previewError.value = null;
    reason.value = '';
    layoutOpen.value = true;
}
async function showPreview(request: () => Promise<ipc.Preview>) {
    if (blocked.value || candidate.value) return;
    saved.value = false;
    const context = epoch;
    const p = await local.action(request);
    if (!p) { previewError.value = local.error; return; }
    if (context !== epoch || local.dirty || p.expectedEtag !== local.configuration?.etag) {
        await local.releasePreview(p);
        return;
    }
    layoutOpen.value = false;
    candidate.value = p;
}
function previewLayout(method: string) {
    if (!db.value || !local.configuration) return;
    const input = { expectedEtag: local.configuration.etag, instanceId: local.instanceId, dbId: db.value.id, method,
        reason: method === 'manual' || method === 'review' ? reason.value.trim() : '' };
    return showPreview(() => ipc.previewLayout(input));
}
function previewNames() {
    if (!selected.value.size || !local.configuration) return;
    const input = { expectedEtag: local.configuration.etag, instanceId: local.instanceId, pointIds: Array.from(selected.value), addressOnly: false };
    return showPreview(() => ipc.previewNames(input));
}
async function confirmPreview() {
    const p = candidate.value;
    if (!p || blocked.value) return;
    candidate.value = null;
    if (await local.commitPointPreview(p)) saved.value = true;
    else if (!local.uncertainSave) await local.releasePreview(p);
}
</script>
