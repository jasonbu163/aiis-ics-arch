<!-- DAA 点位：手工新增、技术名和采集组编辑、浮点上报设置与只读诊断。 -->
<template>
  <template v-if="local">

    <ConsoleCard title-key="common.local.pointsGroups" body-class="console-card__body--table">
      <template #actions>
        <ConsoleActionButton v-if="manualDb" label-key="plc.manualPoint.add" tone="primary" :disabled="local.busy || local.dirty || local.editing || local.mutationUnknown || !!local.conflictVersion" @click="openManualPoint" />
        <ConsoleActionButton label-key="plc.naming.resetPointWidths" @click="resetPointWidths" />
      </template>
      <template #tools>
        <ElForm label-position="top" class="daa-local-filters" @submit.prevent>
          <ElFormItem :label="t('common.local.plc')"><ElSelect v-model="local.selectedPlc" :disabled="!!pointEditor || local.busy" append-to="#daa-feedback" @change="changePointScope"><ElOption v-for="p in local.plcs" :key="p.id" :label="p.name" :value="p.id" /></ElSelect></ElFormItem>
          <ElFormItem :label="t('common.local.db')"><ElSelect v-model="local.selectedDb" :disabled="!!pointEditor || local.busy" append-to="#daa-feedback" @change="local.pointPage = 1; local.offsets = []"><ElOption :label="t('common.local.all')" value="" /><ElOption v-for="d in local.dbs" :key="d.id" :label="d.name + ' · DB' + (d.number ?? t('plc.sourceImport.pending'))" :value="d.id" /></ElSelect></ElFormItem>
          <ElFormItem :label="t('common.local.filter')"><ElInput v-model="local.query" clearable @input="local.pointPage = 1" /></ElFormItem>
        </ElForm>
      </template>
      <p v-for="db in local.dbs.filter(d => !local?.selectedDb || local?.selectedDb === d.id)" :key="db.id" class="daa-capability-note">
        {{ db.name }} · {{ db.length }} B · {{ budget(db.id) }}
      </p>
      <el-alert v-if="local.pointEditUnknown" :title="t('plc.naming.editResultUnknown')" type="warning" :closable="false" show-icon><ConsoleActionButton label-key="plc.naming.reloadAfterUnknown" :disabled="local.busy" @click="local.reload" /></el-alert>
      <el-alert v-if="local.catalogUnknown" :title="t('plc.catalog.unknown')" type="warning" :closable="false" show-icon><ConsoleActionButton label-key="plc.naming.reloadAfterUnknown" :disabled="local.busy" @click="local.reload" /></el-alert>
      <el-alert v-if="local.manualPointUnknown && !manualEditor" :title="t('plc.manualPoint.unknown')" type="warning" :closable="false" show-icon><p v-if="local.manualPointDifferences.length">{{ t('plc.manualPoint.differences', { rows: local.manualPointDifferences.join(', ') }) }}</p><ConsoleActionButton label-key="plc.naming.reloadAfterUnknown" :disabled="local.busy" @click="local.reload" /></el-alert>
      <ElAlert v-if="local.error && !pointEditor" :title="local.label(local.error)" type="error" :closable="false" />
      <ElAlert v-if="local.notice === 'saved' && !local.dirty" :title="local.label('saved')" type="success" :closable="false" />
      <div class="console-action-group daa-name-tools">
        <ConsoleActionButton size="small" label-key="plc.review.page" :title="t('plc.review.pageHelp')" :disabled="selectionBlocked || !local.pagedPoints.length" @click="selectPageNames(true)" />
        <ConsoleActionButton size="small" label-key="plc.review.filtered" :title="t('plc.review.filteredHelp')" :disabled="selectionBlocked || !local.points.length" @click="local.selectScope('filtered')" />
        <ConsoleActionButton size="small" :title="t('plc.review.selectHelp')" :disabled="selectionBlocked || !dbPoints.length" @click="local.selectScope('db')">
          {{ t('plc.review.select', { count: dbPoints.length }) }}
        </ConsoleActionButton>
        <ConsoleActionButton size="small" label-key="plc.review.plc" :title="t('plc.review.plcHelp', { count:local.plcPoints.length })" :disabled="selectionBlocked || !local.plcPoints.length" @click="local.selectScope('plc')" />
        <ConsoleActionButton size="small" label-key="plc.review.clear" :title="t('plc.review.clearHelp')" :disabled="local.busy || !local.selectedNameIds.length" @click="local.clearSelection" />
      </div>
      <div class="console-action-group daa-selection-status">
        <strong aria-live="polite">{{ t('plc.naming.selected', { count: local.selectedPoints.length, total: local.plcPoints.length, matches: local.points.length }) }}</strong>
        <ConsoleActionButton label-key="plc.naming.preview" :disabled="local.busy || local.dirty || local.editing || local.mutationUnknown || !!local.hiddenSelection || !local.selectedPoints.length" @click="local.previewNames" />
      </div>
      <ElAlert v-if="local.hiddenSelection" :title="t('plc.review.hidden', { count: local.hiddenSelection })" type="warning" :closable="false" />
      <DbReviewDialog v-if="local.review" :local="local" :review="local.review" />
      <PointNamePreviewDialog :local="local" />
      <ConsoleTableShell v-model:current-page="local.pointPage" v-model:page-size="local.pointPageSize" :page-sizes="[10,20,50]" :total="local.points.length" layout="total, sizes, prev, pager, next">
        <el-table :key="tableVersion" border :data="local.pagedPoints" row-key="id" :empty-text="t(local.draft ? 'common.local.emptyPoints' : 'common.feedback.notLoaded')" :tooltip-options="{ appendTo: '#daa-feedback' }" @header-dragend="resizePointColumn">
          <el-table-column :label="t('plc.naming.select')" width="92" :resizable="false">
            <template #header><ElCheckbox :model-value="pageSelection.checked" :indeterminate="pageSelection.indeterminate" :disabled="selectionBlocked || !local.pagedPoints.length" :aria-label="t('plc.naming.selectPage')" :title="t('plc.naming.selectPage')" @change="selectPageNames(!!$event)" /></template>
            <template #default="{ row }"><ElCheckbox :model-value="local.selectedNameIds.includes(row.id)" :disabled="local.busy || local.editing" :aria-label="t('plc.naming.selectPoint', { path: row.sourcePath })" @change="local.toggleNamePoint(row.id, !!$event)" /></template>
          </el-table-column>
          <el-table-column column-key="name" :label="t('plc.naming.technicalName')" :width="widths.name" :min-width="160">
            <template #default="{ row }">
              <strong>{{ row.name || t('plc.naming.modes.pending') }}</strong>
              <small v-if="!local.draft?.manualPointIds?.includes(row.id)" class="muted-cell">{{ row.sourcePath }}</small>
              <el-tag size="small" effect="plain" :type="row.nameMode === 'pending' ? 'warning' : 'info'">{{ t(local.draft?.manualPointIds?.includes(row.id) ? 'plc.manualPoint.origin' : row.address?.origin === 'catalog' ? 'plc.catalog.catalogOrigin' : 'plc.naming.modes.' + (row.nameMode ?? 'legacy')) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column column-key="displayName" :label="t('plc.naming.displayName')" :width="widths.displayName" :min-width="140"><template #default="{ row }">{{ local.draft?.pointDisplayNames?.[row.id]?.[locale === 'zh-CN' ? 'zh-CN' : 'en-US'] ?? '' }}</template></el-table-column>
          <el-table-column column-key="dataType" prop="dataType" :label="t('common.local.type')" :width="widths.dataType" :min-width="80" />
          <el-table-column column-key="address" :label="t('common.local.addressSummary')" :width="widths.address" :min-width="120"><template #default="{ row }"><span v-if="row.address">DB{{ local.draft?.dbs.find(d => d.id === row.dbId)?.number ?? '—' }} / {{ row.address.offset }}<template v-if="row.address.bit !== null">.{{ row.address.bit }}</template></span><el-tag v-if="!row.address?.confirmed" type="warning" effect="plain">{{ t('common.local.addressUnconfirmed') }}</el-tag><small v-if="row.address?.origin === 'manual'" class="muted-cell">{{ t('common.local.protected') }}</small></template></el-table-column>
          <el-table-column column-key="group" :label="t('common.local.group')" :width="widths.group" :min-width="110"><template #default="{ row }">{{ local.draft?.groups.find(g => g.id === row.groupId)?.name ?? t('common.local.unassigned') }}</template></el-table-column>
          <el-table-column column-key="enabled" :label="t('common.local.enabled')" :width="widths.enabled" :min-width="80"><template #default="{ row }"><el-tag :type="row.enabled ? 'success' : 'info'" effect="plain">{{ local.label(String(row.enabled)) }}</el-tag></template></el-table-column>
          <el-table-column :label="t('common.local.actions')" width="260" :resizable="false">
            <template #default="{ row }">
              <div class="row-actions">
                <ConsoleActionButton size="small" :label-key="local.dirty ? 'common.local.saveAndEdit' : 'common.local.edit'" :disabled="local.busy || local.editing || local.mutationUnknown || !!pointEditor" @click="editLocalPoint(row)" />
                <ConsoleActionButton size="small" label-key="common.local.diagnose" :disabled="local.busy || local.editing || !!pointDiagnosis || !local.view?.active" @click="startPointDiagnosis(row)" />
              </div>
            </template>
          </el-table-column>
        </el-table>
      </ConsoleTableShell>
      <Teleport to="#daa-feedback">
        <ManualPointDialog v-if="manualEditor && manualScope" :local="local" :scope="manualScope" @close="cancelManualPoint" />
        <ElDialog :model-value="!!pointDiagnosis" :title="t('common.local.diagnose')" :append-to-body="false" :close-on-click-modal="false" width="min(520px, calc(100vw - 32px))" class="daa-name-dialog" @update:model-value="$event || closePointDiagnosis()">
          <div v-if="pointDiagnosis" class="console-stack">
            <strong class="daa-confirm-message">{{ pointDiagnosis.target }}</strong>
            <p class="daa-capability-note">{{ t('plc.diagnosis.hint') }}</p>
            <ElAlert
              :title="t('plc.diagnosis.' + pointDiagnosis.status, { seconds: diagnosticWaitSeconds })"
              :type="diagnosticTone[pointDiagnosis.status]"
              :description="pointDiagnosis.reason ? local.label(pointDiagnosis.reason) : undefined"
              :closable="false"
              show-icon
            />
            <dl v-if="pointDiagnosis.reading" class="daa-local-facts">
              <dt>{{ t('plc.value') }}</dt><dd><code>{{ pointDiagnosis.reading.value }}</code></dd>
              <dt>{{ t('common.local.addressSummary') }}</dt><dd>{{ pointDiagnosis.reading.address }}</dd>
              <dt>{{ t('common.local.type') }}</dt><dd>{{ pointDiagnosis.reading.dataType }}</dd>
              <dt>{{ t('common.local.quality') }}</dt><dd>{{ local.label(pointDiagnosis.reading.quality) }}</dd>
              <dt>{{ t('plc.diagnosis.observedAt') }}</dt><dd>{{ formatBusinessTime(pointDiagnosis.reading.observedAt) }}</dd>
            </dl>
          </div>
          <template #footer><div class="console-action-group"><ConsoleActionButton label-key="plc.diagnosis.close" @click="closePointDiagnosis" /></div></template>
        </ElDialog>
        <ElDialog :model-value="!!pointEditor" :title="t('common.local.editPoint') + ' · ' + (pointEditor?.sourcePath ?? '')" :append-to-body="false" :close-on-click-modal="!local.busy" :close-on-press-escape="!local.busy" :show-close="!local.busy" width="min(780px, calc(100vw - 32px))" class="daa-name-dialog" @update:model-value="$event || cancelLocalPoint()">
          <div v-if="pointEditor && pointEditor.address" class="console-stack">
            <el-alert v-if="local.error" :title="local.label(local.error)" type="error" :closable="false" show-icon />
            <el-alert v-if="local.pointEditUnknown" :title="t('plc.naming.editResultUnknown')" type="warning" :closable="false" show-icon><ConsoleActionButton label-key="plc.naming.reloadAfterUnknown" :disabled="local.busy" @click="local.reload" /></el-alert>
            <p class="daa-capability-note">{{ t('common.local.editHint') }}</p>
        <ElForm :disabled="local.busy" label-position="top" class="daa-local-form-grid" @submit.prevent>
          <ElFormItem :label="t('plc.naming.technicalName')"><ElInput v-model="pointEditor.name" :disabled="catalogPoint" /></ElFormItem>
          <ElFormItem :label="t('plc.naming.displayNameZh')"><ElInput v-model="pointEditorNames['zh-CN']" /></ElFormItem>
          <ElFormItem :label="t('plc.naming.displayNameEn')"><ElInput v-model="pointEditorNames['en-US']" /></ElFormItem>
          <ElFormItem :label="t('common.local.group')"><ElSelect :model-value="pointEditor.groupId ?? ''" @update:model-value="pointEditor.groupId = String($event) || null" append-to="#daa-feedback"><ElOption :label="t('common.local.unassigned')" value="" /><ElOption v-for="g in local.groups" :key="g.id" :label="g.name" :value="g.id" /></ElSelect></ElFormItem>
          <ElFormItem :label="t('common.local.enabled')"><ElSwitch v-model="pointEditor.enabled" /></ElFormItem>
          <ElFormItem v-if="isFloatingPoint(pointEditor.dataType)" :label="t('plc.reporting.decimalPlaces')">
            <ElSelect v-model="pointEditorUploadPlaces" append-to="#daa-feedback">
              <ElOption :label="t('plc.reporting.unrestricted')" value="unrestricted" />
              <ElOption v-for="places in 6" :key="places" :label="t('plc.reporting.placeCount', { count: places })" :value="places" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem :label="t('common.local.offset')"><ElInputNumber v-model="pointEditor.address.offset" :disabled="catalogPoint" :min="0" :max="65535" :precision="0" controls-position="right" @change="manualPointAddress" /></ElFormItem>
          <ElFormItem v-if="pointEditor.dataType === 'BOOL'" :label="t('common.local.bit')"><ElInputNumber :model-value="pointEditor.address.bit ?? 0" :disabled="catalogPoint" @update:model-value="pointEditor.address.bit = Number($event)" :min="0" :max="7" :precision="0" controls-position="right" @change="manualPointAddress" /></ElFormItem>
          <ElFormItem :label="t('common.local.reason')"><ElInput v-model="pointEditor.address.reason" :disabled="catalogPoint" @input="manualPointAddress" /></ElFormItem>
          <ElFormItem :label="t('common.local.confirmed')"><ElSwitch v-model="pointEditor.address.confirmed" :disabled="catalogPoint" @change="addressTouched = true" /></ElFormItem>
          <ElFormItem :label="t('common.local.comment')" class="daa-local-form-wide"><ElInput v-model="pointEditor.comment" type="textarea" :rows="2" /></ElFormItem>
        </ElForm>
        <p v-if="isFloatingPoint(pointEditor.dataType)" class="daa-capability-note">{{ t('plc.reporting.decimalPlacesHint') }}</p>
        <p v-if="!displayNamesValid" class="daa-capability-note">{{ t('plc.naming.displayNameLimit') }}</p>
        <p v-if="catalogPoint" class="daa-capability-note">{{ t('plc.catalog.lockedFields') }}</p>
        <p v-if="pointEditor.id in (local.draft?.pointLegacyDisplayNames ?? {})" class="daa-capability-note">{{ t('plc.catalog.legacy') }}: {{ local.draft?.pointLegacyDisplayNames?.[pointEditor.id] }}</p>
        <p class="daa-capability-note">{{ t('plc.naming.editHint') }}</p>
        <p v-if="local.namePreviewBusy">{{ t('plc.naming.previewing') }}</p>
        <p v-for="row in local.namePreview?.rows ?? []" :key="row.pointId" class="daa-name-diff">{{ row.oldName || '—' }} → <strong>{{ row.proposedName || t('plc.naming.modes.pending') }}</strong> · {{ t(catalogPoint ? 'plc.catalog.catalogOrigin' : 'plc.naming.modes.' + (row.proposedMode ?? 'legacy')) }}</p>
        <p v-for="(issue, i) in local.namePreview?.readiness ?? []" :key="i">{{ local.label(issue.code) }} · {{ issue.path }}</p>
        <details class="daa-details"><summary>{{ t('common.local.identityDetails') }}</summary><code>{{ pointEditor.id }}</code><p>{{ pointEditor.dataType }} · {{ t(catalogPoint ? 'plc.catalog.catalogOrigin' : pointEditor.address.origin === 'manual' ? 'common.local.manualOrigin' : 'common.local.inferredOrigin') }}</p></details>
          </div>
          <template #footer><div class="console-action-group"><ConsoleActionButton label-key="common.local.cancelEdit" :disabled="local.busy" @click="cancelLocalPoint" /><ConsoleActionButton label-key="common.local.save" :disabled="local.busy || local.mutationUnknown || !displayNamesValid || local.namePreviewBusy || !local.namePreview?.canConfirm" tone="primary" @click="applyLocalPoint" /></div></template>
        </ElDialog>
      </Teleport>
      <ElCollapse>
        <ElCollapseItem name="sources" :title="t('common.local.sourceTools')">
          <SourceImportPanel :local="local" />
        </ElCollapseItem>
        <ElCollapseItem name="offsets" :title="t('common.local.offsetTools')">
          <div class="console-stack">
          <p class="daa-capability-note">{{ t('common.local.pointLimits') }}</p><p v-if="local.offsets.length" class="daa-capability-note">{{ t('plc.sourceImport.layoutProfile', { profile: local.offsets[0]?.profile }) }}</p><el-alert v-if="local.dirty || local.editing" :title="t('common.local.saveBeforeTools')" type="warning" :closable="false" />
          <p class="daa-capability-note">{{ t('plc.review.help') }}</p>
          <div class="console-action-group">
            <ConsoleActionButton label-key="plc.review.addresses" tone="primary" :title="t('plc.review.warning')" :disabled="reviewDisabled" @click="local.reviewDb('addresses')" />
            <ConsoleActionButton label-key="plc.review.names" :title="t('plc.review.nameHelp')" :disabled="reviewDisabled" @click="local.reviewDb('names')" />
            <ConsoleActionButton label-key="common.local.previewOffsets" :disabled="reviewDisabled" @click="local.infer(false)" />
          </div>
          <p v-if="local.error" role="alert">{{ local.label(local.error) }}</p>
          </div>
          <Teleport to="#daa-feedback"><ElDialog v-model="local.offsetPreviewOpen" :title="t('common.local.previewOffsets')" :append-to-body="false" :close-on-click-modal="false" :show-close="!local.busy" :close-on-press-escape="!local.busy" width="min(1000px, calc(100vw - 32px))" class="daa-import-dialog">
            <p class="daa-capability-note">{{ t('plc.sourceImport.layoutProfile', { profile: local.offsets[0]?.profile ?? '' }) }}</p>
            <p>{{ t('plc.sourceImport.lengths', { current: local.dbs.find(d => d.id === local?.selectedDb)?.length ?? 0, calculated: local.offsets[0]?.dbLength ?? 0 }) }}</p>
            <el-table :data="local.offsets" row-key="pointId" size="small"><el-table-column :label="t('common.local.point')" min-width="140"><template #default="{ row }">{{ local.draft?.points.find(p => p.id === row.pointId)?.sourcePath }}</template></el-table-column><el-table-column :label="t('common.local.addressSummary')" min-width="160"><template #default="{ row }">{{ row.old?.offset ?? '—' }}.{{ row.old?.bit ?? '—' }} → {{ row.proposed.offset }}.{{ row.proposed.bit ?? '—' }}</template></el-table-column><el-table-column :label="t('plc.naming.newName')" min-width="210"><template #default="{ row }">{{ row.proposedName ?? local.draft?.points.find(p => p.id === row.pointId)?.name ?? '—' }}<small v-if="row.proposedNameMode" class="muted-cell">{{ t('plc.naming.modes.' + row.proposedNameMode) }}</small></template></el-table-column><el-table-column :label="t('common.local.dbLength')" prop="dbLength" /><el-table-column :label="t('common.local.confirmState')"><template #default="{ row }">{{ row.protectedManual ? t('common.local.protected') : '—' }}<small v-if="row.manualConflict" class="muted-cell">{{ t('plc.sourceImport.manualConflict') }}</small></template></el-table-column></el-table>
            <template #footer><div class="console-action-group"><ConsoleActionButton label-key="plc.sourceImport.closePreview" :disabled="local.busy" @click="local.offsetPreviewOpen = false" /><ConsoleActionButton label-key="common.local.confirmOffsets" tone="primary" :disabled="local.busy || local.dirty || local.editing || !local.offsets.some(o => !o.protectedManual)" @click="local.infer(true)" /></div></template>
          </ElDialog></Teleport>
        </ElCollapseItem>
        <ElCollapseItem name="groups" :title="t('common.local.groupTools')">
          <div class="console-action-group"><ConsoleActionButton label-key="common.local.disableSelected" :disabled="local.busy || local.editing || local.mutationUnknown || !!local.hiddenSelection || !local.selectedPoints.length" @click="local.bulk(null, false)" /><ConsoleActionButton label-key="common.local.addGroup" :disabled="local.busy || local.editing || !local.selectedPlc || local.groups.length >= 8" @click="local.addGroup" /></div>
          <p class="daa-capability-note">{{ t('common.local.selectedGroupHint', { count: local.selectedPoints.length }) }}</p>
          <p v-if="local.hiddenSelection">{{ t('plc.review.hidden', { count: local.hiddenSelection }) }}</p>
          <p v-if="local.dirty">{{ t('plc.review.unsaved') }}</p>
          <p v-if="local.error" role="alert">{{ local.label(local.error) }}</p>
          <section v-for="g in local.groups" :key="g.id" class="daa-local-edit-section"><ElForm inline label-position="top" :disabled="local.busy || local.editing" @submit.prevent><ElFormItem :label="t('common.local.name')"><ElInput v-model="g.name" /></ElFormItem>
              <ElFormItem v-if="local.bootstrap.manualPointAvailable" :label="t('plc.upload.mode')">
                <template #label="{ label }">
                  {{ label }}
                  <ElTooltip :content="t('plc.upload.help')" :trigger="['hover', 'focus']" append-to="#daa-feedback" popper-class="console-card-help-popper">
                    <button type="button" class="console-card__help" :aria-label="t('plc.upload.mode')">?</button>
                  </ElTooltip>
                </template>
                <ElSelect :model-value="g.uploadContract ?? 'plc-facts/v2'" append-to="#daa-feedback" style="width: 200px" @update:model-value="setContract(g, $event)">
                  <ElOption value="plc-facts/v2" :label="t('plc.upload.legacy')" />
                  <ElOption value="plc-facts/v3" :label="t('plc.upload.full')" />
                </ElSelect>
              </ElFormItem>
              <ElFormItem :label="t('common.local.period')">
                <template #label="{ label }">
                  {{ label }}
                  <ElTooltip :content="t('common.local.periodAdvice')" :trigger="['hover', 'focus']" placement="top" append-to="#daa-feedback" popper-class="console-card-help-popper">
                    <button type="button" class="console-card__help" :aria-label="t('common.local.periodHelp')">?</button>
                  </ElTooltip>
                </template>
                <ElInputNumber v-model="g.intervalMs" :min="100" :max="3600000" :precision="0" controls-position="right" />
              </ElFormItem>
              <ElFormItem :label="t('common.local.enabled')"><ElSwitch v-model="g.enabled" /></ElFormItem></ElForm>
            <p class="daa-capability-note">{{ groupBudget(g) }}</p>
            <div class="console-action-group"><ConsoleActionButton size="small" label-key="common.local.assignSelected" :disabled="local.busy || local.editing || local.mutationUnknown || !!local.hiddenSelection || !local.selectedPoints.length" @click="local.bulk(g.id, true)" /><ConsoleActionButton size="small" label-key="common.local.remove" tone="danger" :disabled="local.busy || local.editing" @click="removeLocalGroup(g.id)" /></div></section>
        </ElCollapseItem>
      </ElCollapse>
    </ConsoleCard>
  </template>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted, nextTick } from 'vue';
import { ElAlert, ElCheckbox, ElDialog, ElForm, ElFormItem, ElInput, ElInputNumber, ElSelect, ElOption, ElSwitch, ElCollapse, ElCollapseItem, ElTree, ElTooltip } from 'element-plus';
import SourceImportPanel from '../../components/SourceImportPanel.vue';
import DbReviewDialog from '../../components/DbReviewDialog.vue';
import PointNamePreviewDialog from '../../components/PointNamePreviewDialog.vue';
import { draftReads, type Group, type Point, type PointDisplayNames } from '../../../../services/localAcquisition';
import { loadWidths, saveWidth, resetWidths, widthKey } from '../../../../console/tableWidths';
import { sampleValue } from '../../../../console/sampleDetails';
import { formatBusinessTime } from '../../../../console/time';

import { inject } from 'vue';
import { diagnosticTone, diagnosticWaitSeconds, localConsoleKey } from '../../../../console/composables/useLocalAcquisitionConsole';
const local = inject(localConsoleKey);
import { computed } from 'vue';
import { Refresh } from '@element-plus/icons-vue';
import { useI18n } from 'vue-i18n';
import ConsoleActionButton from '../../../../components/console/ConsoleActionButton.vue';
import ManualPointDialog from '../../components/ManualPointDialog.vue';
import ConsoleCard from '../../../../components/console/ConsoleCard.vue';
import ConsoleTableShell from '../../../../components/console/ConsoleTableShell.vue';
const { t, locale } = useI18n();
const columns = [{ id: 'name', width: 210, min: 160 }, { id: 'displayName', width: 180, min: 140 }, { id: 'dataType', width: 90, min: 80 }, { id: 'address', width: 145, min: 120 }, { id: 'group', width: 135, min: 110 }, { id: 'enabled', width: 90, min: 80 }];
let storage: Storage | undefined;
try { storage = window.localStorage; } catch { /* 无存储时使用默认列宽。 */ }
const widthsKey = widthKey('com.aiis.aw.dataacquisitionagent', 'plc.points');
const widths = ref(loadWidths(storage, widthsKey, columns)), tableVersion = ref(0);
function setContract(group: Group, value: string) {
    if (value === 'plc-facts/v2') delete group.uploadContract;
    else group.uploadContract = value;
}
function groupBudget(group: Group) {
    const reads = draftReads(local?.draft?.points ?? [], group);
    const parts = [reads ? t('plc.upload.reads', reads) : t('plc.upload.incomplete')];
    const members = local?.draft?.points.filter(p => p.enabled && p.groupId === group.id) ?? [];
    parts.unshift(t('plc.review.members', { count: members.length }));
    if (!group.enabled || !local?.plcs.find(p => p.id === group.plcId)?.enabled) parts.push(t('plc.review.disabled'));
    const counts = new Map<string, number>();
    for (const p of members) counts.set(p.dbId, (counts.get(p.dbId) ?? 0) + 1);
    if (Math.max(0, ...counts.values()) > (group.uploadContract === 'plc-facts/v3' ? 1024 : 512)) parts.push(local!.label('db_point_limits'));
    if (reads?.exceeded) parts.push(local!.label('read_budget'));
    const current = local?.state(group.plcId)?.groups.find(row => row.groupId === group.id);
    parts.push(t('plc.upload.running', { mode: current?.uploadContract ?? '—' }));
    return parts.join(' · ');
}
function budget(id: string) {
    const rows = local?.draft?.points.filter(p => p.dbId === id) ?? [];
    const enabled = rows.filter(p => p.enabled);
    const groups = new Set(enabled.map(p => p.groupId).filter(Boolean));
    const group = groups.size === 1 ? local?.groups.find(g => groups.has(g.id)) : undefined;
    const limit = group?.uploadContract === 'plc-facts/v3' ? 1024 : 512;
    const errors = local?.dirty ? [t('plc.upload.unsaved')] : local?.view?.issues.filter(i => i.path === id || groups.has(i.path)).map(i => local.label(i.code)) ?? [];
    if (group && enabled.length > limit) errors.push(local!.label('db_point_limits'));
    const progress = t('plc.review.progress', { confirmed: rows.filter(p => p.address?.confirmed).length, named: rows.filter(p => p.name).length });
    return [t('plc.sourceImport.budget', { count: rows.length, enabled: enabled.length, groups: groups.size, mode: group ? group.uploadContract ?? 'plc-facts/v2' : '—' }), progress, ...new Set(errors)].join(' · ');
}
function resizePointColumn(width: number, _old: number, column: { columnKey?: string }) { widths.value = saveWidth(storage, widthsKey, columns, widths.value, column.columnKey ?? '', width); tableVersion.value++; }
function resetPointWidths() { widths.value = resetWidths(storage, widthsKey, columns); tableVersion.value++; }
const selectionBlocked = computed(() => !local?.selectedPlc || local.busy || local.editing || local.mutationUnknown);
const pageSelection = computed(() => {
    const points = local?.pagedPoints ?? [];
    const count = points.filter(p => local?.selectedNameIds.includes(p.id)).length;
    return { checked: points.length > 0 && count === points.length, indeterminate: count > 0 && count < points.length };
});
function selectPageNames(selected: boolean) {
    if (!local || selectionBlocked.value) return;
    for (const point of local.pagedPoints) local.toggleNamePoint(point.id, selected);
}
async function removeLocalGroup(id: string) {
    if (await local?.confirmAction('common.local.removeConfirm')) local?.removeGroup(id);
}

const pointEditor = ref<Point | null>(null);
const catalogPoint = computed(() => pointEditor.value?.address?.origin === 'catalog');
const dbPoints = computed(() => local?.draft?.points.filter(p => p.dbId === local.selectedDb) ?? []);
const reviewDisabled = computed(() => !local || local.busy || local.dirty || local.editing || local.mutationUnknown
    || !local.dbs.find(d => d.id === local.selectedDb)?.number || selectedDbIsCatalog.value);
const selectedDbIsCatalog = computed(() => !!local?.draft?.catalogBindings?.some(binding => binding.localDbId === local.selectedDb));
const manualDb = computed(() => {
    if (!local?.bootstrap.manualPointAvailable || !local.selectedPlc || selectedDbIsCatalog.value) return undefined;
    const db = local.dbs.find(d => d.id === local.selectedDb && d.plcId === local.selectedPlc && d.complete);
    return db && local.draft?.sources.some(s => s.id === db.sourceId && /\.db$/i.test(s.name)) ? db : undefined;
});
const manualEditor = ref(false);
const manualScope = computed(() => {
    const db = manualDb.value;
    if (!local || !db) return undefined;
    return { dbId: db.id, db: db.name + ' · DB' + (db.number ?? t('plc.sourceImport.pending')), plc: local.plcs.find(p => p.id === db.plcId)?.name ?? '', length: db.length, auto: !!db.importBinding?.v2Types && !db.importBinding.reservedLength };
});
function openManualPoint() {
    const db = manualDb.value;
    if (!local || !db || local.busy || local.dirty || local.editing || local.mutationUnknown || local.conflictVersion) return;
    local.error = '';
    local.editing = true;
    local.manualPointRowError = null;
    manualEditor.value = true;
}
function cancelManualPoint() {
    if (!local || !manualEditor.value) return;
    manualEditor.value = false;
    local.editing = false;
}
const pointEditorNames = ref<PointDisplayNames>({ 'zh-CN': '', 'en-US': '' });
const pointEditorUploadPlaces = ref<number | 'unrestricted'>('unrestricted');
const addressWasMissing = ref(false), addressTouched = ref(false);
const displayNamesValid = computed(() => Object.values(pointEditorNames.value).every(value => new TextEncoder().encode(value).length <= 256));
interface DiagnosisFact {
    definition: Pick<Point, 'id' | 'plcId' | 'address' | 'dataType'>;
    value: unknown;
    quality: string;
    reason: string | null;
    observedAt: string;
}
interface PointDiagnosis {
    target: string;
    operationId: string | null;
    status: keyof typeof diagnosticTone;
    reason: string | null;
    reading: { value: string; address: string; dataType: string; quality: string; observedAt: string } | null;
}
const pointDiagnosis = computed<PointDiagnosis | null>(() => {
    const current = local?.plcDiagnostic;
    if (current?.action !== 'diagnose') return null;
    const view = { target: current.target, operationId: current.operationId, reason: current.reason, reading: null };
    if (current.status !== 'applied') return { ...view, status: current.status };
    // applied 只表示操作完成，实际读数是否成功由点位质量决定。
    const result = current.result as { diagnosticId: string; revision: string; points: Record<string, Record<string, DiagnosisFact>>; realDisplayValue?: string | null } | null;
    if (current.pointId && result?.diagnosticId === current.operationId && result.revision === current.revision) {
        for (const [dbNumber, points] of Object.entries(result.points ?? {})) {
            const fact: DiagnosisFact | undefined = points?.[current.pointId];
            if (fact?.definition?.id !== current.pointId || fact.definition.plcId !== current.plcId || !fact.quality) continue;
            const address = fact.definition.address;
            const good = fact.quality === 'good';
            return {
                ...view,
                status: good ? (fact.value == null ? 'unavailable' : 'success') : 'failed',
                reason: good ? null : fact.reason ?? fact.quality,
                reading: {
                    value: good ? sampleValue(fact.value, isFloatingPoint(fact.definition.dataType) ? result.realDisplayValue : undefined) : '—',
                    address: address?.confirmed ? `DB${dbNumber} / ${address.offset}${address.bit == null ? '' : '.' + address.bit}` : '—',
                    dataType: fact.definition.dataType,
                    quality: fact.quality,
                    observedAt: fact.observedAt,
                },
            };
        }
    }
    return { ...view, status: 'unavailable' };
});
function closePointDiagnosis() {
    if (pointDiagnosis.value) local?.closeDiagnostic();
}
function startPointDiagnosis(point: Point) {
    if (!local) return;
    const plcName = local.plcs.find(plc => plc.id === point.plcId)?.name ?? point.plcId;
    return local.startDiagnostic('diagnose', point.plcId, `${plcName} · ${point.name || point.sourcePath || point.id}`, point.id);
}

function isFloatingPoint(type?: string) { return type === 'REAL' || type === 'LREAL'; }

function changePointScope() { if (local) { local.selectedDb = ''; local.pointPage = 1; local.sources = []; local.identification = null; local.mappings = []; local.preview = null; local.offsets = []; } pointEditor.value = null; }
async function editLocalPoint(p: Point) {
    const copy = await local?.preparePointEdit(p.id);
    if (!copy) return;
    // 新保存回执的scope watcher先完成，避免其关闭随后打开的弹窗。
    await nextTick();
    addressWasMissing.value = !copy.address;
    addressTouched.value = false;
    if (!copy.address) copy.address = { offset: 0, bit: copy.dataType === 'BOOL' ? 0 : null, confirmed: false, origin: 'manual', reason: '' };
    pointEditorNames.value = { ...(local?.draft?.pointDisplayNames?.[copy.id] ?? { 'zh-CN': '', 'en-US': '' }) };
    pointEditorUploadPlaces.value = local?.draft?.pointUploadDecimalPlaces?.[copy.id] ?? 'unrestricted';
    pointEditor.value = copy;
}
function manualPointAddress() { if (pointEditor.value?.address) { addressTouched.value = true; pointEditor.value.address.origin = 'manual'; pointEditor.value.address.confirmed = false; } }
function cancelLocalPoint() { pointEditor.value = null; local?.finishPointEdit(); }
async function applyLocalPoint() {
    if (await local?.confirmNames()) pointEditor.value = null;
}

watch(() => [local?.view, local?.selectedPlc, local?.selectedDb], () => {
    cancelLocalPoint();
}, { flush: 'sync' });
watch(() => [local?.selectedPlc, local?.selectedDb], cancelManualPoint, { flush: 'sync' });
watch(manualScope, scope => { if (!scope) cancelManualPoint(); });

watch([pointEditor, pointEditorNames, pointEditorUploadPlaces, addressTouched], ([v, names, places]) => {
    if (!local) return;
    local.editing = !!v;
    const candidate = v && addressWasMissing.value && !addressTouched.value ? { ...v, address: null } : v;
    const uploadPlaces = isFloatingPoint(v?.dataType) ? places : undefined;
    local.stagePointEdit(displayNamesValid.value ? candidate : null, names, uploadPlaces === 'unrestricted' ? null : uploadPlaces);
}, { deep: true, flush: 'sync' });
onUnmounted(() => {
    local?.closeReview();
    local?.clearSelection();
    closePointDiagnosis();
    cancelLocalPoint();
    cancelManualPoint();
});
</script>
