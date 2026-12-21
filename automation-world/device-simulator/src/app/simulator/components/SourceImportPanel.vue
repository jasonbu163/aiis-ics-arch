<!-- 多文件导入复用Rust依赖计划：自动关联UDT、显式解决重名，文件原字节与确认仍归真实DS服务。 -->
<template>
  <ConsoleCard title-key="simulator.importSources">
    <div class="console-stack" data-testid="source-import">
      <el-alert :title="t(useInitials?'simulator.adoptHint':'simulator.tiaInitializersIgnored')" type="warning" :closable="false" />
      <div class="ds-inline">
        <el-checkbox v-model="useInitials" :disabled="local.busy">{{ t('simulator.adopt') }}</el-checkbox>
        <ConsoleFieldHelp dismiss-on-escape :label="t('simulator.adopt')" :text="t('simulator.initialHelp')" />
      </div>
      <p class="ds-import-note">{{ t('simulator.sourceChoice') }}
        <ConsoleFieldHelp dismiss-on-escape :label="t('simulator.importSources')" :text="t('simulator.sourceHelp')" />
      </p>
      <input type="file" accept=".db,.udt" multiple data-testid="source-files" :disabled="blocked||reading||!local.selected" @change="filesChanged" />
      <p>{{ t('simulator.sourceBounds') }}</p>
      <div v-for="file in files" :key="file.inputId" class="ds-inline" data-testid="source-file-row" :data-input-id="file.inputId">
        <span data-testid="source-file-label">{{ fileLabel(file) }}</span>
        <el-select v-model="file.lineageId" :placeholder="t('simulator.newSource')" clearable :disabled="local.busy">
          <el-option :value="''" :label="t('simulator.newSource')" />
          <el-option v-for="source in lineages" :key="source.lineageId" :value="source.lineageId" :label="source.logicalName+' · '+source.lineageId.slice(0,8)" />
        </el-select>
      </div>
      <ConsoleActionButton label-key="simulator.scan" data-testid="source-scan" :disabled="blocked||!files.length||reading" @click="scan" />
      <p v-if="files.length && !dbDeclarations.length && !local.busy && !local.error">{{ t('simulator.noDb') }}</p>
      <el-alert v-if="failure" type="error" :closable="false" :title="dependencyLabel(failure)" data-testid="source-diagnostic" />
      <p v-if="declarations.length" class="ds-import-note">{{ t('simulator.importDependency.hint') }}</p>
      <ConsoleDataTable table-id="import.declarations" v-if="declarations.length" :data="dbDeclarations">
        <el-table-column column-key="selection" width="64" :resizable="false" :show-overflow-tooltip="false" fixed="left" :label="t('simulator.select')">
          <template #default="{row}">
            <el-checkbox v-model="row.selected" :disabled="local.busy" :data-testid="'import-select-'+row.name" />
          </template>
        </el-table-column>
        <el-table-column column-key="declaration" min-width="280" :label="t('simulator.declaration')">
          <template #default="{row}">{{ declarationLabel(row) }}
            <small>{{ t('simulator.'+(!row.selected?'skipDb':row.dependencyIssues.length?'blockedDb':row.dbId?'updateDb':'createDb')) }}</small>
            <small v-if="local.selected?.dbs.some(d=>d.name===row.name || row.number!=null && d.number===row.number)">{{t('simulator.matchHint')}}</small></template>
        </el-table-column>
        <el-table-column column-key="targetDb" min-width="210" :show-overflow-tooltip="false" class-name="ds-cell-wrap" :label="t('simulator.targetDb')">
          <template #default="{row}">
            <el-select v-model="row.dbId" :disabled="local.busy" clearable @change="chooseDb(row)">
              <el-option :value="''" :label="t('simulator.newDb')" />
              <el-option v-for="db in local.selected?.dbs" :key="db.id" :value="db.id" :label="db.name" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column column-key="dbNumber" min-width="180" :show-overflow-tooltip="false" class-name="ds-cell-wrap" :label="t('simulator.dbNumber')">
          <template #default="{row}">
            <el-input-number v-model="row.number" :disabled="local.busy" :min="1" :max="65535" data-testid="import-db-number" />
          </template>
        </el-table-column>
        <el-table-column column-key="udtClosure" min-width="280" :show-overflow-tooltip="false" class-name="ds-cell-wrap" :label="t('simulator.udtClosure')">
          <template #default="{row}">
            <el-select v-if="row.chooseSources" v-model="row.closure" multiple collapse-tags collapse-tags-tooltip :disabled="local.busy" :placeholder="t('simulator.importDependency.choose')" :data-testid="'import-closure-'+row.name" @change="resolveDependencies">
              <el-option v-for="udt in udtDeclarations" :key="key(udt)" :value="key(udt)" :label="declarationLabel(udt)" />
            </el-select>
            <small v-for="issue in row.dependencyIssues" :key="issue.code+issue.path+issue.typeName" class="ds-import-note ds-policy-error" data-testid="import-dependency-issue">{{ dependencyLabel(issue) }}</small>
            <template v-if="!row.chooseSources">
              <span v-for="id in row.closure" :key="id" class="ds-import-note">{{ closureLabel(id) }}</span>
              <span v-if="!row.closure.length && !row.dependencyIssues.length">{{ t('simulator.importDependency.none') }}</span>
            </template>
          </template>
        </el-table-column>
      </ConsoleDataTable>
      <ConsoleActionButton v-if="declarations.length" label-key="simulator.previewImport" data-testid="source-preview" :disabled="blocked||!dbDeclarations.some(d=>d.selected)||dbDeclarations.some(d=>d.selected&&d.dependencyIssues.length)" @click="preview" />
      <el-dialog :model-value="!!candidate" :title="t('simulator.importPreview')" :append-to-body="false" width="min(1000px, calc(100vw - 32px))" @update:model-value="!$event && cancel()">
        <div v-if="candidate" class="console-stack">
          <el-alert :title="t(useInitials?'simulator.adoptHint':'simulator.tiaInitializersIgnored')" type="warning" :closable="false" />
          <div v-for="db in candidate.workspace.instances.find(i=>i.id===local.instanceId)?.dbs" :key="db.id">
            <strong>{{ db.name }} · DB{{ db.number??'—' }} · {{t('simulator.blockSize',{count:db.points.length,size:db.length||'—'})}}</strong>
            <p v-if="changes.some(c=>c.dbId===db.id && c.minimum)">{{t('simulator.theoreticalAddresses')}}</p>
            <p v-if="changes.some(c=>c.dbId===db.id && c.review)">{{t('simulator.errors.layout_review')}}</p>
            <el-tree v-if="db.binding" :data="tree(db.binding)" :props="{label:'name',children:'children'}" />
          </div>
          <ConsoleDataTable table-id="preview.import" :data="changes" max-height="260">
            <el-table-column v-if="useInitials" column-key="initial" min-width="190" :label="t('simulator.adopt')">
              <template #default="{row}"><span v-if="row.origin">{{ JSON.stringify(row.initial) }} · {{ t('simulator.origin.'+row.origin) }}</span></template>
            </el-table-column>
            <el-table-column column-key="path" min-width="240" prop="path" :label="t('simulator.sourcePath')" />
            <el-table-column column-key="result" min-width="160" :label="t('simulator.action')">
              <template #default="{row}">{{ t('simulator.changes.'+row.result) }}</template>
            </el-table-column>
            <el-table-column column-key="dbNumberChange" min-width="160" :label="t('simulator.dbNumber')">
              <template #default="{row}">{{ row.dbNumberBefore??'—' }} → {{ row.dbNumberAfter??'—' }}</template>
            </el-table-column>
            <el-table-column column-key="dataTypeChange" min-width="180" :label="t('simulator.dataType')">
              <template #default="{row}">{{ row.typeBefore??'—' }} → {{ row.typeAfter??'—' }}</template>
            </el-table-column>
            <el-table-column column-key="addressChange" min-width="200" :label="t('simulator.address')">
              <template #default="{row}">{{ row.byteBefore??'—' }}.{{ row.bitBefore??'—' }} → {{ row.byteAfter??'—' }}.{{ row.bitAfter??'—' }}</template>
            </el-table-column>
          </ConsoleDataTable>
        </div>
        <template #footer>
          <ConsoleActionButton label-key="simulator.cancel" data-testid="import-cancel" @click="cancel" />
          <ConsoleActionButton label-key="simulator.confirmImport" data-testid="import-confirm" tone="primary" :loading="local.busy" :disabled="blocked" @click="confirm" />
        </template>
      </el-dialog>
    </div>
  </ConsoleCard>
</template>
<script setup lang="ts">
import ConsoleDataTable from '../../../components/console/ConsoleDataTable.vue';
import { computed, inject, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import * as ipc from '../../../services/deviceSimulator';
import { simulatorKey } from '../../../console/composables/useDeviceSimulator';
import ConsoleCard from '../../../components/console/ConsoleCard.vue';
import ConsoleFieldHelp from '../../../components/console/ConsoleFieldHelp.vue';
import ConsoleActionButton from '../../../components/console/ConsoleActionButton.vue';
const local = inject(simulatorKey)!, { t, te } = useI18n();
interface FileInput {
    inputId: string;
    name: string;
    bytes: number[];
    lineageId: string;
}
interface Declaration {
    inputId: string;
    declarationIndex: number;
    name: string;
    db: boolean;
    selected: boolean;
    dbId: string;
    number: number | null;
    closure: string[];
    dependencyIssues: ipc.DependencyIssue[];
    chooseSources: boolean;
}
const useInitials = ref(false);
const files = ref<FileInput[]>([]), declarations = ref<Declaration[]>([]), candidate = ref<ipc.Preview | null>(null);
const dbDeclarations = computed(() => declarations.value.filter(d => d.db)), udtDeclarations = computed(() => declarations.value.filter(d => !d.db)), changes = computed(() => Array.isArray(candidate.value?.details.changes) ? candidate.value!.details.changes as Record<string, ipc.Json>[] : []);
const lineages = computed(() => Array.from(new Map((local.draft?.sourceVersions || []).map(s => [s.lineageId, s])).values()));
function fileLabel(file: FileInput) {
    return file.name + ' · [' + (files.value.findIndex(f => f.inputId === file.inputId) + 1) + ':' + file.inputId.slice(0, 8) + ']';
}
function declarationLabel(d: Declaration) {
    const file = files.value.find(f => f.inputId === d.inputId);
    return d.name + ' · ' + (file ? fileLabel(file) : d.inputId) + ' · #' + (d.declarationIndex + 1);
}
function closureLabel(id: string) {
    const declaration = udtDeclarations.value.find(d => key(d) === id);
    return declaration ? declarationLabel(declaration) : id;
}
function dependencyLabel(issue: ipc.DependencyIssue) {
    const location = [issue.file, issue.line, issue.path].filter(Boolean).join(' · ');
    return [location, issueMessage(issue)].filter(Boolean).join(' — ');
}
function issueMessage(issue: ipc.DependencyIssue) {
    const label = { udt_missing: 'missing', udt_ambiguous: 'ambiguous', udt_cycle: 'cycle' }[issue.code as 'udt_missing' | 'udt_ambiguous' | 'udt_cycle'];
    if (label) return t('simulator.importDependency.' + label, { path: issue.path, name: issue.typeName });
    const message = 'simulator.errors.' + issue.code;
    return te(message) ? t(message) : t('simulator.operationFailedWithCode', { code: issue.code });
}
function chooseDb(row: Declaration) { const db = local.selected?.dbs.find(d => d.id === row.dbId); row.number = db?.number??null; }
function key(d: {
    inputId: string;
    declarationIndex: number;
}) { return d.inputId + ':' + d.declarationIndex; }
function tree(binding: ipc.Json) { return binding && typeof binding === 'object' && !Array.isArray(binding) && Array.isArray(binding.tree) ? binding.tree : []; }
const blocked = computed(() => local.busy || local.dirty || local.editing || local.unknown || local.closeGate);
const failure = ref<ipc.DependencyIssue>(), reading = ref(false);
let generation = 0;
function cancel() {
    generation++;
    const pending = candidate.value;
    candidate.value = null;
    if (pending) void local.releasePreview(pending, true);
}
watch([useInitials, () => files.value.map(f => f.lineageId), () => JSON.stringify(bindings()), () => local.configuration?.etag, () => local.instanceId, () => local.dirty], () => {
    failure.value = undefined;
    cancel();
}, {flush:'sync'});
onBeforeUnmount(cancel);
async function filesChanged(event: Event) {
    const input = event.target as HTMLInputElement;
    const chosen = Array.from(input.files || []);
    input.value = '';
    cancel();
    declarations.value = [];
    files.value = [];
    if (chosen.length > 128 || chosen.some(f => f.size > 1048576) || chosen.reduce((n, f) => n + f.size, 0) > 4194304) {
        local.error = 'source_limits';
        return;
    }
    const epoch = generation;
    reading.value = true;
    try {
        const batch = await Promise.all(chosen.map(async f => ({ inputId: crypto.randomUUID(), name: f.name, bytes: Array.from(new Uint8Array(await f.arrayBuffer())), lineageId: '' })));
        if (epoch !== generation) return;
        files.value = batch;
    } catch {
        if (epoch === generation) local.error = 'source_invalid';
        return;
    } finally { reading.value = false; }
    if (files.value.length) await scan();
}
function intent(bindings: unknown[]) { return { expectedEtag: local.configuration!.etag, instanceId: local.instanceId, files: files.value.map(f => ({ ...f, lineageId: f.lineageId || null })), bindings }; }
function applyAnalysis(rows: Awaited<ReturnType<typeof ipc.previewImport>>['declarations'], reset = false) {
    declarations.value = rows.map(d => {
        const previous = reset ? undefined : declarations.value.find(old => key(old) === key(d));
        return { ...d, selected: previous?.selected ?? d.db, dbId: previous?.dbId || '', number: previous?.number ?? null, closure: d.udtClosure.map(key), dependencyIssues: d.dependencyIssues, chooseSources: previous?.chooseSources || d.dependencyIssues.some(issue => issue.code === 'udt_ambiguous' || issue.code === 'duplicate_udt') };
    });
}
function bindings(rows = dbDeclarations.value.filter(d => d.selected)) {
    return rows.map(d => ({ dbId: d.dbId || null, number: d.number ?? null, useInitials: useInitials.value, declaration: { inputId: d.inputId, declarationIndex: d.declarationIndex }, udtClosure: d.closure.map(id => { const u = udtDeclarations.value.find(u => key(u) === id)!; return { inputId: u.inputId, declarationIndex: u.declarationIndex }; }) }));
}
async function request(rows: Declaration[], analyze: boolean, reset = false) {
    if (blocked.value) return;
    cancel();
    failure.value = undefined;
    const epoch = generation;
    const result = await local.action(async () => {
        try { return await ipc.previewImport(intent(bindings(rows)), analyze); }
        catch (e) {
            if (epoch === generation && e instanceof ipc.IpcFailure) failure.value = e.source;
            throw e;
        }
    });
    if (!result) return;
    if (epoch !== generation || blocked.value) {
        if (result.preview) await local.releasePreview(result.preview, true);
        return;
    }
    applyAnalysis(result.declarations, reset);
    candidate.value = result.preview;
}
function scan() { return request([], true, true); }
function resolveDependencies() { return request(dbDeclarations.value, true); }
function preview() { return request(dbDeclarations.value.filter(d => d.selected), false); }
async function confirm() {
    const pending = candidate.value;
    if (!pending || blocked.value) return;
    candidate.value = null;
    const saved = await local.commitSourceImport(pending);
    if (saved) {
        declarations.value = [];
        files.value = [];
    } else if (!local.uncertainSave) await local.releasePreview(pending, true);
}
</script>
