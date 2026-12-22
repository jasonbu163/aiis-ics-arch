/** 本地模式唯一页面owner：共享点位选择、草稿/CAS/编辑准入/激活与1Hz轮询。 */
import { computed, h, watch, onMounted, onUnmounted, reactive, ref, type InjectionKey } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useI18n } from 'vue-i18n';
import { bootstrap, localCall, LocalCommandError, type Configuration, type ConfigurationView, type Snapshot, type StartupState, type DbReview, type ImportPreview, type Source, type Offset, type Point, type PointDisplayNames, type Operation, type History, type RawSample, type LogRow, type Identification, type BlockMapping, type NameRequest, type NamePreview, type CatalogConnection, type CatalogInput, type CatalogPreview, previewPointNames, confirmPointNames } from '../../services/localAcquisition';
import * as facts from '../../services/factsDelivery';
import { addManualPoints, type ManualPointsInput } from '../../services/localAcquisition';
import { historyBoundary } from '../time';
export const localConsoleKey: InjectionKey<LocalConsole> = Symbol('daa-local-owner');
export type LocalConsole = ReturnType<typeof useLocalAcquisitionConsole>;
export const diagnosticWaitSeconds = 15;
export const diagnosticTone = { waiting: 'info', success: 'success', failed: 'error', blocked: 'warning', unavailable: 'warning', timeout: 'warning' } as const;
type DiagnosticStatus = Exclude<keyof typeof diagnosticTone, 'success'> | 'applied';
interface PlcDiagnostic {
    action: 'test' | 'diagnose';
    plcId: string;
    pointId: string | null;
    revision: string;
    target: string;
    operationId: string | null;
    status: DiagnosticStatus;
    reason: string | null;
    result: unknown;
}
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
export function useLocalAcquisitionConsole() {
    const { t, te } = useI18n();
    const available = bootstrap.localStorage && ['native', 'fixture'].includes(bootstrap.origin);
    const view = ref<ConfigurationView | null>(null), draft = ref<Configuration | null>(null), snapshot = ref<Snapshot | null>(null), busy = ref(false), error = ref(''), notice = ref(''), selectedPlc = ref(''), selectedDb = ref(''), query = ref(''), pointPage = ref(1), preview = ref<ImportPreview | null>(null), offsets = ref<Offset[]>([]), sources = ref<Source[]>([]), history = ref<History | null>(null), raw = ref<RawSample | null>(null), logs = ref<LogRow[]>([]);
    const startup = ref<StartupState | null>(null), startupBusy = ref(false), startupError = ref(''), startupSaved = ref(false);
    async function loadStartup() {
        if (startupBusy.value) return;
        startupBusy.value = true;
        try { startup.value = await localCall<StartupState>('daa_get_startup_settings'); startupError.value = ''; }
        catch (e) { startup.value = null; startupError.value = String(e instanceof Error ? e.message : e); }
        finally { startupBusy.value = false; }
    }
    async function saveStartup(field: 'autoCollect' | 'autoReport', value: boolean) {
        if (!startup.value || startupBusy.value) return;
        startupBusy.value = true; startupError.value = ''; startupSaved.value = false;
        try {
            const settings = { ...startup.value.settings, [field]: value };
            startup.value = await localCall<StartupState>('daa_save_startup_settings', settings);
            startupSaved.value = true;
        } catch (e) {
            startupError.value = String(e instanceof Error ? e.message : e);
            if (startupError.value === 'storage_pending') { startup.value = null; startupError.value = 'startup_settings_pending'; }
        }
        finally { startupBusy.value = false; }
    }
    const factsReadMode = ref('test'), factsReadFrom = ref(''), factsReadTo = ref(''), factsReadPage = ref(0), factsReadError = ref('');
    const deliveryKind = ref<'batches' | 'events'>('batches'), deliveryState = ref(''), deliverySaveError = ref(''), deliverySnapshotError = ref('');
    const delivery = ref<facts.DeliverySnapshot | null>(null), deliverySettings = ref<facts.DeliverySettings | null>(null), deliveryPage = ref<facts.DeliveryPage | null>(null), deliveryPageSize = ref(20), deliveryPageNumber = ref(1), deliveryCursors = ref<Array<number | null>>([null]), deliveryDialog = ref<'settings' | 'detail' | 'source' | 'preview' | 'read' | null>(null), deliveryDetail = ref<Record<string, unknown> | null>(null), sourceMaterial = ref<facts.SourceMaterial | null>(null);
    let deliveryEpoch = 0;
    function invalidateDelivery() {
        deliveryEpoch++;
        deliverySnapshotError.value = 'delivery_snapshot_unavailable';
        return deliveryEpoch;
    }
    function acceptDelivery(value: facts.DeliverySnapshot, epoch: number) {
        if (epoch !== deliveryEpoch) return;
        delivery.value = value;
        deliverySnapshotError.value = '';
    }
    function failDelivery(e: unknown, epoch: number) {
        if (epoch !== deliveryEpoch) return;
        deliverySnapshotError.value = String(e instanceof Error ? e.message : e) || 'delivery_snapshot_unavailable';
    }
    async function mutateDelivery(action: () => Promise<facts.DeliverySnapshot>) {
        const epoch = invalidateDelivery();
        try { acceptDelivery(await action(), epoch); }
        catch (e) { failDelivery(e, epoch); throw e; }
    }
    async function loadDeliveries(direction: 'reset' | 'next' | 'previous' = 'reset', size = deliveryPageSize.value) {
        await perform(async () => { if (!bootstrap.uploadAvailable) return; const cursors = direction === 'reset' ? [null] : [...deliveryCursors.value]; let number = direction === 'reset' ? 1 : deliveryPageNumber.value;
            if (direction === 'next') { if (!deliveryPage.value?.nextCursor) return; cursors.push(deliveryPage.value.nextCursor); number++; if (cursors.length > 64) cursors.shift(); }
            if (direction === 'previous') { if (cursors.length <= 1) return; cursors.pop(); number--; }
            deliveryPage.value = await facts.listDeliveries(cursors[cursors.length - 1], size, deliveryKind.value, deliveryKind.value === 'batches' ? deliveryState.value : undefined); deliveryCursors.value = cursors; deliveryPageNumber.value = number; deliveryPageSize.value = size; });
    }
    async function deliveryControl(action: 'start' | 'pause' | 'resume') { await perform(async () => {
        if (action === 'pause') { await mutateDelivery(() => facts.setDelivery(action)); return; }
        if (deliverySnapshotError.value || !delivery.value) throw new Error('delivery_snapshot_unavailable');
        const settings = await facts.getDeliverySettings(), material = await facts.getFactsSourceMaterial();
        if (settings.identityMode !== 'per_plc') throw new Error('delivery_profile_upgrade_required');
        if (!settings.origin) throw new Error('target_missing');
        if (!material.sources.length) throw new Error('source_adoption_required');
        if (!await confirmDelivery(action, settings.origin + settings.path, material)) return;
        if (deliverySnapshotError.value || !delivery.value) throw new Error('delivery_snapshot_unavailable');
        await mutateDelivery(() => facts.setDelivery(action, settings.settingsRevision, material.sources));
    }); }
    async function editDelivery() { await perform(async () => { deliverySaveError.value = ''; deliverySettings.value = await facts.getDeliverySettings(); if (deliverySettings.value.identityMode !== 'per_plc') throw new Error('delivery_profile_upgrade_required'); sourceMaterial.value = await facts.getFactsSourceMaterial(); deliveryDialog.value = 'settings'; }); }
    async function saveDelivery(settings: facts.DeliverySettings) { await perform(async () => {
        deliverySaveError.value = '';
        const epoch = invalidateDelivery();
        try { deliverySettings.value = await facts.saveDeliverySettings(settings, deliverySettings.value!.settingsRevision); }
        catch (e) { failDelivery(e, epoch); deliverySaveError.value = String(e instanceof Error ? e.message : e); return; }
        deliveryDialog.value = null;
        try { acceptDelivery(await facts.getDeliverySnapshot(), epoch); }
        catch (e) { failDelivery(e, epoch); throw e; }
    }); }
    async function inspectDelivery(batchId: string) { await perform(async () => { deliveryDetail.value = await facts.getDelivery(batchId); const settings = await facts.getDeliverySettings();
        deliverySettings.value = deliveryDetail.value.contractVersion === 'plc-facts/v3' ? { ...settings, path: facts.v3Path } : settings;
        deliveryDialog.value = 'detail'; }); }
    async function rebindDelivery() { await perform(async () => {
        const sampleId = String(deliveryDetail.value?.batchId ?? ''), oldUrl = String(deliveryDetail.value?.origin ?? '');
        const settings = await facts.getDeliverySettings(), material = await facts.getFactsSourceMaterial();
        if (settings.identityMode !== 'per_plc') throw new Error('delivery_profile_upgrade_required');
        if (!settings.origin || !sampleId || !oldUrl) throw new Error('invalid_target');
        // Runtime 4 requires the frozen contract. Only legacy profiles predate this field.
        const version = deliveryDetail.value?.contractVersion ?? (bootstrap.manualPointAvailable ? undefined : material.contractVersion);
        if (version !== 'plc-facts/v2' && version !== 'plc-facts/v3') throw new Error('upload_contract');
        const newUrl = settings.origin + (version === 'plc-facts/v3' ? facts.v3Path : settings.path);
        if (!await confirmDelivery('rebind', newUrl, { ...material, contractVersion: version }, oldUrl)) return;
        await mutateDelivery(() => facts.rebindDelivery(sampleId, oldUrl, settings.settingsRevision, material.sources));
        deliveryDetail.value = await facts.getDelivery(sampleId);
    }); }
    async function showSourceMaterial() { await perform(async () => { sourceMaterial.value = await facts.getFactsSourceMaterial(); deliveryDetail.value = sourceMaterial.value as unknown as Record<string, unknown>; deliveryDialog.value = 'source'; }); }
    async function previewFacts() { await perform(async () => { const cycleId = history.value?.items[0]?.cycleId; if (!cycleId) throw new Error('delivery_no_cycle'); deliveryDetail.value = await facts.previewDelivery(cycleId); deliveryDialog.value = 'preview'; }); }
    function clearFactsReadResult() {
        deliveryDetail.value = null;
        factsReadPage.value = 0;
        factsReadError.value = '';
    }
    function openFactsRead() {
        clearFactsReadResult();
        deliveryDialog.value = 'read';
    }
    watch([selectedPlc, factsReadMode, factsReadFrom, factsReadTo], () => {
        if (deliveryDialog.value === 'read') clearFactsReadResult();
    });
    async function testFacts(continued = false, newBudget = false) {
        if (deliveryDialog.value !== 'read') return;
        await perform(async () => {
            if (!continued) clearFactsReadResult();
            factsReadError.value = '';
            try {
                if (!selectedPlc.value) throw new Error('unknown_plc');
                const range = ['range', 'original'].includes(factsReadMode.value);
                const cursor = continued ? String(deliveryDetail.value?.nextCursor ?? '') : null;
                const page = continued && !newBudget ? factsReadPage.value + 1 : 1;
                if (page > 20 || continued && !cursor) throw new Error('query_limits');
                const response = await facts.testFactsEndpoint(selectedPlc.value, {
                    mode: factsReadMode.value,
                    from: range ? historyBoundary(factsReadFrom.value, false) : null,
                    to: range ? historyBoundary(factsReadTo.value, false) : null,
                    cursor,
                    page,
                });
                if (typeof response?.status !== 'number') throw new Error('invalid_read_response');
                if (deliveryDialog.value !== 'read') return;
                deliveryDetail.value = response;
                factsReadPage.value = page;
            } catch (e) {
                if (deliveryDialog.value === 'read') factsReadError.value = String(e instanceof Error ? e.message : e);
            }
        });
    }
    watch([factsReadMode, factsReadFrom, factsReadTo, selectedPlc], () => { if (deliveryDialog.value === 'read') { deliveryDetail.value = null; factsReadPage.value = 0; } });
    const conflictVersion = ref(''), snapshotError = ref('');
    const identification = ref<Identification | null>(null), mappings = ref<BlockMapping[]>([]), importPage = ref(1), importPageSize = ref(10);
    const sourcePreviewOpen = ref(false), offsetPreviewOpen = ref(false), sourceStructureOpen = ref(false);
    const typeSources = ref<Record<string, number>>({});
    const rawProofs = ref<Array<{ sha256: string; bytes: number }>>([]);
    const catalogDialogOpen = ref(false), catalogPreview = ref<CatalogPreview | null>(null), catalogTarget = ref<CatalogConnection | null>(null), catalogConfirmed = ref(false);
    const catalogAsNew = ref(false);
    let catalogBytes: number[] | null = null, catalogFile: File | null = null, catalogFilename = '', catalogInput: CatalogInput | null = null, settingCatalogTarget = false;
    function invalidateCatalogPreview() { catalogPreview.value = null; catalogInput = null; catalogConfirmed.value = false; }
    function openCatalog() {
        if (busy.value || dirty.value || editing.value || mutationUnknown.value || !view.value) return;
        catalogDialogOpen.value = true; error.value = '';
    }
    function closeCatalog() {
        if (busy.value) return;
        catalogDialogOpen.value = false; invalidateCatalogPreview(); catalogBytes = null; catalogFile = null; catalogFilename = '';
        catalogAsNew.value = false;
        settingCatalogTarget = true; catalogTarget.value = null; settingCatalogTarget = false;
        void localCall('daa_cancel_catalog').catch(() => undefined);
    }
    async function makeCatalogPreview() {
        if (!view.value || !catalogBytes || dirty.value || editing.value || mutationUnknown.value) throw new Error('unsaved_changes');
        const input: CatalogInput = { bytes: catalogBytes, filename: catalogFilename, expectedEtag: view.value.etag, target: catalogTarget.value ? clone(catalogTarget.value) : null, asNewLocalInstance: catalogAsNew.value };
        const result = await localCall<CatalogPreview>('daa_preview_catalog', input);
        settingCatalogTarget = true;
        catalogTarget.value = { host: result.target.host, port: result.target.port, rack: result.target.rack, slot: result.target.slot };
        settingCatalogTarget = false;
        catalogInput = input; catalogPreview.value = result; catalogConfirmed.value = false;
    }
    async function readCatalogFile(event: Event) {
        const picker = event.target as HTMLInputElement, file = picker.files?.[0];
        if (!file) return;
        invalidateCatalogPreview(); catalogBytes = null; catalogFile = null; catalogFilename = '';
        catalogAsNew.value = false;
        settingCatalogTarget = true; catalogTarget.value = null; settingCatalogTarget = false;
        await perform(async () => {
            if (file.size > 1048576 || file.size === 0) throw new Error('catalog_size_invalid');
            const bytes = new Uint8Array(await file.slice(0, 1048577).arrayBuffer());
            if (!bytes.length || bytes.length > 1048576 || bytes.length !== file.size) throw new Error('catalog_file_changed');
            catalogBytes = Array.from(bytes); catalogFile = file; catalogFilename = file.name;
            // 即使预览因端点冲突被拒，仍允许用户修改文件中声明的目标并重新预览；后端仍完整解析和校验原字节。
            try {
                const target = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))?.plc?.connection;
                if (target && typeof target.host === 'string' && Number.isInteger(target.port) && Number.isInteger(target.rack) && Number.isInteger(target.slot)) {
                    settingCatalogTarget = true;
                    catalogTarget.value = { host: target.host, port: target.port, rack: target.rack, slot: target.slot };
                    settingCatalogTarget = false;
                }
            } catch { /* 后端负责报告编码或格式错误。 */ }
            await makeCatalogPreview();
        });
        picker.value = '';
    }
    async function previewCatalog() {
        invalidateCatalogPreview();
        await perform(makeCatalogPreview);
    }
    async function confirmCatalog() {
        const input = catalogInput, preview = catalogPreview.value, file = catalogFile;
        if (!input || !preview || !file || !catalogConfirmed.value || mutationUnknown.value || dirty.value || editing.value) return;
        await perform(async () => {
            let current: Uint8Array | null = null;
            try { current = new Uint8Array(await file.slice(0, 1048577).arrayBuffer()); } catch { /* 文件失效与文件变化一样需要重新选择。 */ }
            if (!current || current.length !== input.bytes.length || current.some((byte, index) => byte !== input.bytes[index])) {
                invalidateCatalogPreview(); catalogBytes = null; catalogFile = null; catalogFilename = '';
                settingCatalogTarget = true; catalogTarget.value = null; settingCatalogTarget = false;
                await localCall('daa_cancel_catalog').catch(() => undefined);
                throw new Error('catalog_file_changed');
            }
            if (catalogInput !== input || catalogPreview.value?.previewToken !== preview.previewToken || !catalogConfirmed.value || mutationUnknown.value || dirty.value || editing.value) throw new Error('catalog_preview_conflict');
            try {
                const result = await localCall<ConfigurationView>('daa_confirm_catalog', { input, previewToken: preview.previewToken });
                if (!result.importedLocalPlcId || !result.draft.plcs.some(plc => plc.id === result.importedLocalPlcId)) throw new Error('catalog_result_unknown');
                accept(result); selectedPlc.value = result.importedLocalPlcId; selectedDb.value = '';
                catalogDialogOpen.value = false; invalidateCatalogPreview(); catalogBytes = null; catalogFile = null; catalogFilename = '';
                notice.value = 'saved';
            } catch (e) {
                invalidateCatalogPreview();
                const rejectedBeforeCommit = ['catalog_preview_required', 'catalog_preview_conflict', 'draft_conflict', 'catalog_identity_conflict', 'catalog_origin_conflict', 'duplicate_endpoint', 'request_limits', 'invalid_request'];
                if (!(e instanceof LocalCommandError) || e.commitUnknown || !rejectedBeforeCommit.includes(e.message)) catalogUnknown.value = true;
                throw e;
            }
        });
    }
    watch(catalogTarget, () => { if (!settingCatalogTarget) invalidateCatalogPreview(); }, { deep: true, flush: 'sync' });
    const importRows = computed(() => (identification.value?.blocks ?? []).filter(b => b.blockKey.kind === 'DATA_BLOCK').map(b => ({ block: b, mapping: mappings.value.find(m => m.sourceIndex === b.sourceIndex && m.blockKey.name === b.blockKey.name)! })));
    const pagedImportRows = computed(() => importRows.value.slice((importPage.value - 1) * importPageSize.value, importPage.value * importPageSize.value));

    const selectedNameIds = ref<string[]>([]), namePreview = ref<NamePreview | null>(null), namePreviewOpen = ref(false), namePreviewBusy = ref(false), namePage = ref(1), namePageSize = ref(10), pointPageSize = ref(20);
    const pointEditUnknown = ref(false), catalogUnknown = ref(false);
    const manualPointUnknown = ref<ManualPointsInput | null>(null);
    const manualPointDifferences = ref<number[]>([]);
    const manualPointRowError = ref<LocalCommandError | null>(null);
    const mutationUnknown = computed(() => pointEditUnknown.value || catalogUnknown.value || !!manualPointUnknown.value);
    let nameInput: NameRequest | null = null, nameEpoch = 0;
    let nameTimer: ReturnType<typeof setTimeout> | undefined;
    const pagedNames = computed(() => namePreview.value?.rows.slice((namePage.value - 1) * namePageSize.value, namePage.value * namePageSize.value) ?? []);
    function invalidateNames() { nameEpoch++; namePreview.value = null; nameInput = null; namePreviewBusy.value = false; if (nameTimer) clearTimeout(nameTimer); }
    function closeNames() { namePreviewOpen.value = false; invalidateNames(); }
    function toggleNamePoint(id: string, selected: boolean) { invalidateNames(); selectedNameIds.value = selected ? [...new Set([...selectedNameIds.value, id])] : selectedNameIds.value.filter(p => p !== id); }
    async function previewNames() {
        if (mutationUnknown.value || hiddenSelection.value || !selectedPoints.value.length) return;
        await perform(async () => {
            invalidateNames(); if (!view.value || dirty.value || editing.value) throw new Error('unsaved_changes');
            const input: NameRequest = { expectedEtag: view.value.etag, plcId: selectedPlc.value, pointIds: [...selectedNameIds.value], intent: 'generate', patch: null };
            const result = await previewPointNames(input); nameInput = input; namePreview.value = result; namePage.value = 1; namePreviewOpen.value = true;
        });
    }
    function stagePointEdit(point: Point | null, displayNames?: PointDisplayNames, uploadDecimalPlaces?: number | null) {
        invalidateNames(); if (!point || !view.value || !available || mutationUnknown.value) return;
        const epoch = nameEpoch;
        const input: NameRequest = { expectedEtag: view.value.etag, plcId: point.plcId, pointIds: [point.id], intent: 'edit', patch: { name: point.name, comment: point.comment, enabled: point.enabled, groupId: point.groupId, address: clone(point.address), uploadDecimalPlaces, ...(displayNames ? { displayNames: clone(displayNames) } : {}) } };
        namePreviewBusy.value = true;
        nameTimer = setTimeout(async () => {
            try { const result = await previewPointNames(input); if (epoch === nameEpoch) { nameInput = input; namePreview.value = result; } }
            catch (e) { if (epoch === nameEpoch) error.value = String(e instanceof Error ? e.message : e); }
            finally { if (epoch === nameEpoch) namePreviewBusy.value = false; }
        }, 180);
    }
    async function confirmNames() {
        let saved = false;
        const input = nameInput, preview = namePreview.value;
        if (mutationUnknown.value || !input || !preview?.canConfirm || namePreviewBusy.value) return false;
        await perform(async () => {
            try {
                const result = await confirmPointNames(input, preview);
                invalidateNames(); namePreviewOpen.value = false; accept(result); notice.value = 'saved'; saved = true;
            } catch (e) {
                invalidateNames();
                checkWriteError(e);
                throw e;
            }
        });
        return saved;
    }
    const editing = ref(false);
    const selectedTargets = ref<string[]>([]);
    const historyFilter = reactive({ plcId: '', groupId: '', from: '', to: '', quality: '' });
    const historyPageSize = ref(20), historyPage = ref(1), historyCursors = ref<Array<number | null>>([null]), rawSampleId = ref('');
    let appliedHistoryFilter = { ...historyFilter };
    const historyPreviousAvailable = computed(() => !!history.value && historyCursors.value.length > 1);
    const historyNextAvailable = computed(() => !!history.value && history.value.items.length === historyPageSize.value && history.value.nextCursor !== null);
    const historyPreviousBounded = computed(() => !!history.value && historyPage.value > 1 && historyCursors.value.length === 1);
    let timer: ReturnType<typeof setInterval> | undefined;
    const label = (code: string | null | undefined) => {
        if (!code)
            return '—';
        const key = 'common.local.codes.' + code.split(':')[0];
        const catalogKey = 'plc.catalog.errors.' + code.split(':')[0];
        return te(catalogKey) ? t(catalogKey) : te(key) ? t(key) : t('common.local.code', { code });
    };
    const plcs = computed(() => draft.value?.plcs ?? []), dbs = computed(() => draft.value?.dbs.filter(d => !selectedPlc.value || d.plcId === selectedPlc.value) ?? []), groups = computed(() => draft.value?.groups.filter(g => g.plcId === selectedPlc.value) ?? []);
    const plcPoints = computed(() => draft.value?.points.filter(p => p.plcId === selectedPlc.value) ?? []);
    const points = computed(() => plcPoints.value.filter(p => (!selectedDb.value || p.dbId === selectedDb.value) && [p.sourcePath, p.name, p.dataType, p.comment].some(v => v.toLowerCase().includes(query.value.toLowerCase()))) ?? []);
    // 翻页保留选择。搜索隐藏的勾选必须先显式清除或恢复可见。
    const selectedPoints = computed(() => {
        const ids = new Set(selectedNameIds.value);
        return draft.value?.points.filter(p => p.plcId === selectedPlc.value && ids.has(p.id)) ?? [];
    });
    const hiddenSelection = computed(() => {
        const visible = new Set(points.value.map(p => p.id));
        return selectedNameIds.value.filter(id => !visible.has(id)).length;
    });
    function clearSelection() { selectedNameIds.value = []; invalidateNames(); }
    function selectScope(scope: 'filtered' | 'db' | 'plc') {
        if (busy.value || editing.value || mutationUnknown.value || !selectedPlc.value) return;
        if (scope === 'db' && !dbs.value.some(db => db.id === selectedDb.value)) return;
        // 先展开目标范围，避免批量操作带上不可见的点位。
        if (scope !== 'filtered') {
            if (scope === 'plc') selectedDb.value = '';
            query.value = '';
            pointPage.value = 1;
        }
        invalidateNames();
        selectedNameIds.value = points.value.map(p => p.id);
    }
    const dirty = computed(() => !!draft.value && !!view.value && JSON.stringify(draft.value) !== JSON.stringify(view.value.draft));
    // 上报确认直接展示已读取的结构化来源，避免把合法标识拼接后再解析。
    async function confirmDelivery(action: 'start' | 'resume' | 'rebind', target: string, material: facts.SourceMaterial, oldUrl = '') {
        const field = (label: string, value: string) => h('div', { class: 'daa-confirm-field' }, [
            h('dt', t('common.delivery.' + label)), h('dd', value),
        ]);
        const targetFields = action === 'rebind'
            ? [field('oldUrl', oldUrl), field('newUrl', target)]
            : [field('confirmTarget', target)];
        targetFields.push(field('confirmContract', material.contractVersion));
        if (action !== 'rebind' && bootstrap.manualPointAvailable) {
            targetFields.push(field('v3Target', new URL(facts.v3Path, target).href));
        }
        const sourceRows = material.sources.map((source, index) => h('li', { class: 'daa-confirm-source', key: index }, [
            h('strong', { class: 'daa-confirm-source__title' }, t('common.delivery.confirmSourceNumber', { number: index + 1 })),
            h('dl', { class: 'daa-confirm-source__fields' }, [
                field('sourceInstance', source.instanceId), field('sourcePlc', source.plcId),
                field('db', `DB${source.dbNumber}`), field('sourceGeneration', source.sourceGeneration),
            ]),
        ]));
        const content = h('div', { class: 'daa-confirm-scroll', tabindex: 0 }, [
            action === 'rebind' ? h('p', { class: 'daa-confirm-note' }, t('common.delivery.confirmSameTarget')) : null,
            h('section', { class: 'daa-confirm-section' }, [
                h('h3', t('common.delivery.confirmTargetHeading')),
                h('dl', { class: 'daa-confirm-targets' }, targetFields),
            ]),
            h('section', { class: 'daa-confirm-section' }, [
                h('h3', t('common.delivery.confirmSourcesHeading', { count: material.sources.length })),
                h('p', { class: 'daa-confirm-hint' }, t('common.delivery.confirmRegistration')),
                h('ol', { class: 'daa-confirm-sources' }, sourceRows),
            ]),
            h('p', { class: 'daa-confirm-note' }, t('common.delivery.' + (action === 'rebind' ? 'confirmRetryNote' : 'confirmQueueNote'))),
        ]);
        const title = action === 'rebind' ? 'confirmRebindTitle' : action === 'resume' ? 'confirmResumeTitle' : 'confirmStartTitle';
        const button = action === 'rebind' ? 'confirmRebindAction' : action;
        try {
            await ElMessageBox.confirm(content, t('common.delivery.' + title), {
                confirmButtonText: t('common.delivery.' + button), cancelButtonText: t('common.operationDialog.cancel'),
                appendTo: document.querySelector('#daa-feedback') as HTMLElement, closeOnClickModal: false, customClass: 'daa-reporting-confirm',
            });
            return true;
        } catch { return false; }
    }
    async function confirmAction(key: string, params: Record<string, string | number> = {}) {
        try {
            await ElMessageBox.confirm(t(key, params), t('common.operationDialog.title'), { confirmButtonText: t('common.operationDialog.confirm'), cancelButtonText: t('common.operationDialog.cancel'), appendTo: document.querySelector('#daa-feedback') as HTMLElement, closeOnClickModal: false });
            return true;
        } catch { return false; }
    }
    const pagedPoints = computed(() => points.value.slice((pointPage.value - 1) * pointPageSize.value, pointPage.value * pointPageSize.value));
    async function perform(fn: () => Promise<void>) {
        if (!available) { error.value = 'desktop_preview'; return; }
        if (busy.value)
            return;
        busy.value = true;
        error.value = '';
        conflictVersion.value = '';
        notice.value = '';
        try {
            await fn();
        }
        catch (e) {
            error.value = String(e instanceof Error ? e.message : e);
            if (e instanceof LocalCommandError)
                conflictVersion.value = e.currentEtag ?? '';
        }
        finally {
            busy.value = false;
        }
    }
    function accept(v: ConfigurationView) {
        invalidateNames();
        pointEditUnknown.value = false;
        catalogUnknown.value = false;
        editing.value = false;
        view.value = v;
        draft.value = clone(v.draft);
        if (!plcs.value.some(p => p.id === selectedPlc.value))
            selectedPlc.value = plcs.value[0]?.id ?? '';
        if (selectedDb.value && !dbs.value.some(d => d.id === selectedDb.value))
            selectedDb.value = '';
        clearSelection();
    }
    let refreshing = false;
    async function refresh() {
        if (!available || busy.value || refreshing)
            return;
        refreshing = true;
        const epoch = deliveryEpoch;
        try {
            try {
                snapshot.value = await localCall<Snapshot>('daa_get_local_snapshot');
                snapshotError.value = '';
                if (!draft.value)
                    accept(snapshot.value.configuration);
            }
            catch (e) {
                snapshotError.value = String(e instanceof Error ? e.message : e);
            }
            if (bootstrap.uploadAvailable) {
                try {
                    acceptDelivery(await facts.getDeliverySnapshot(), epoch);
                }
                catch (e) {
                    failDelivery(e, epoch);
                }
            }
        }
        finally {
            refreshing = false;
        }
    }
    function compareManualPoints(config: Configuration, input: ManualPointsInput) {
        const plcId = config.dbs.find(db => db.id === input.dbId)?.plcId;
        const names = new Map(config.points.filter(point => point.plcId === plcId).map(point => [point.name, point]));
        const manualIds = new Set(config.manualPointIds);
        return input.rows.map(row => {
            const point = names.get(row.name);
            if (!point) return { status: 'absent' } as const;
            if (manualIds.has(point.id) && point.dbId === input.dbId && point.dataType === row.dataType
                && point.address?.offset === row.byteOffset && point.address?.confirmed
                && (point.address.bit ?? undefined) === row.bitOffset) return { status: 'found', point } as const;
            return { status: 'different' } as const;
        });
    }
    function revealManualPoint(id: string) {
        query.value = '';
        pointPage.value = Math.floor(Math.max(0, points.value.findIndex(p => p.id === id)) / pointPageSize.value) + 1;
    }
    async function reload() {
        invalidateNames();
        await perform(async () => {
            const current = await localCall<ConfigurationView>('daa_get_configuration');
            accept(current);
            preview.value = null;
            offsets.value = [];
            if (manualPointUnknown.value) {
                const rows = compareManualPoints(current.draft, manualPointUnknown.value);
                if (rows[0]?.status === 'found' && rows.every(row => row.status === 'found')) {
                    manualPointUnknown.value = null;
                    manualPointDifferences.value = [];
                    revealManualPoint(rows[0].point.id);
                    notice.value = 'manual_point_found';
                } else if (rows.every(row => row.status === 'absent')
                    && current.draft.dbs.some(db => db.id === manualPointUnknown.value?.dbId)) {
                    manualPointUnknown.value = null;
                    manualPointDifferences.value = [];
                    notice.value = 'manual_point_absent';
                } else {
                    manualPointDifferences.value = rows.flatMap((row, index) => row.status === 'found' ? [] : [index + 1]);
                    error.value = 'manual_point_mismatch';
                }
            }
        });
    }
    async function saveManualPoints(input: ManualPointsInput) {
        const current = view.value;
        if (!current || !input.rows.length || dirty.value || mutationUnknown.value
            || input.dbId !== selectedDb.value || !dbs.value.some(d => d.id === input.dbId && d.plcId === selectedPlc.value)) return false;
        let saved = false;
        await perform(async () => {
            manualPointRowError.value = null;
            manualPointDifferences.value = [];
            try {
                const result = await addManualPoints({ ...input, expectedEtag: current.etag });
                const rows = compareManualPoints(result.draft, input);
                const first = rows[0];
                if (first.status !== 'found' || rows.some(row => row.status !== 'found')) throw new Error('manual_point_result_unknown');
                accept(result);
                preview.value = null;
                offsets.value = [];
                revealManualPoint(first.point.id);
                notice.value = 'saved';
                saved = true;
            } catch (e) {
                const rejected = ['draft_conflict', 'invalid_request', 'request_limits', 'db_missing', 'manual_point_runtime',
                    'manual_point_empty', 'manual_point_type', 'manual_point_origin_invalid', 'manual_point_layout_unknown',
                    'manual_point_range', 'manual_point_overlap', 'address_invalid', 'point_name_invalid', 'point_name_conflict',
                    'catalog_derived_conflict', 'source_identity_conflict', 'source_hash_mismatch', 'source_derived_conflict',
                    'point_source_mismatch', 'incomplete_source', 'optimized_access_unknown',
                    'configuration_limits', 'configuration_capacity', 'configuration_busy', 'plc_limits'];
                if (e instanceof LocalCommandError && e.row) manualPointRowError.value = e;
                else if (!(e instanceof LocalCommandError) || e.commitUnknown || !rejected.includes(e.message)) manualPointUnknown.value = input;
                throw e;
            }
        });
        return saved;
    }
    // Candidate stays detached until Rust/CAS returns a committed configuration.
    function checkWriteError(e: unknown) {
        if (!(e instanceof LocalCommandError) || e.commitUnknown || ['storage_pending', 'local_operation_failed'].includes(e.message)) pointEditUnknown.value = true;
    }
    const review = ref<DbReview | null>(null);
    const reviewAction = ref<'addresses' | 'names'>('addresses');
    let reviewEpoch = 0;
    function closeReview() { reviewEpoch++; review.value = null; }
    watch([selectedPlc, selectedDb, dirty, editing, view, mutationUnknown], closeReview);
    const reviewInput = () => ({ expectedEtag: view.value?.etag, plcId: selectedPlc.value, dbId: selectedDb.value, action: reviewAction.value });
    async function reviewDb(action: 'addresses' | 'names') {
        if (!view.value || !selectedDb.value || busy.value || dirty.value || editing.value || mutationUnknown.value) return;
        closeReview();
        invalidateNames(); offsets.value = []; preview.value = null;
        reviewAction.value = action;
        const epoch = reviewEpoch;
        await perform(async () => {
            const result = await localCall<DbReview>('daa_preview_db_points', reviewInput());
            if (epoch === reviewEpoch) review.value = result;
        });
    }
    async function confirmReview(reviewed: boolean, reason: string) {
        const token = review.value?.token;
        if (busy.value || !token || dirty.value || editing.value || mutationUnknown.value
            || (reviewAction.value === 'addresses' && (!reviewed || !reason.trim()))) return;
        await perform(async () => {
            try {
                const result = await localCall<ConfigurationView>('daa_confirm_db_points', { input: reviewInput(), token, reviewed, reason });
                accept(result);
                notice.value = 'saved';
            } catch (e) {
                checkWriteError(e);
                throw e;
            } finally { closeReview(); }
        });
    }
    async function saveCandidate(candidate: Configuration) {
        invalidateNames();
        if (mutationUnknown.value) return false;
        let saved = false;
        await perform(async () => {
            if (!view.value) return;
            const result = await localCall<ConfigurationView>('daa_save_draft', { draft: clone(candidate), expectedEtag: view.value.etag })
                .catch(e => { checkWriteError(e); throw e; });
            accept(result);
            preview.value = null;
            offsets.value = [];
            notice.value = 'saved';
            saved = true;
        });
        return saved;
    }
    async function save() { if (draft.value) return saveCandidate(draft.value); return false; }
    async function preparePointEdit(id: string): Promise<Point | null> {
        if (busy.value || editing.value || mutationUnknown.value) return null;
        if (!draft.value?.points.some(p => p.id === id && p.plcId === selectedPlc.value)) return null;
        // 行按钮明确显示“保存草稿并编辑”；保留待保存组/周期，再用新ETag进行单点预览。
        if (dirty.value && !await save()) return null;
        const point = draft.value?.points.find(p => p.id === id && p.plcId === selectedPlc.value);
        if (!point) return null;
        editing.value = true;
        return clone(point);
    }
    function finishPointEdit() { editing.value = false; invalidateNames(); }
    async function activate(rollback = false) {
        if (mutationUnknown.value) return;
        await perform(async () => {
            if (!view.value)
                return;
            await localCall('daa_activate_configuration', { expectedEtag: view.value.etag, expectedActiveRevision: view.value.active, rollback });
            accept(await localCall<ConfigurationView>('daa_get_configuration'));
            notice.value = 'applied';
        });
        await refresh();
    }
    function addPlc() {
        if (!draft.value || plcs.value.length >= 4)
            return;
        const id = crypto.randomUUID();
        draft.value.plcs.push({ id, name: t('common.local.newPlc'), enabled: false, host: '', port: 102, rack: 0, slot: 1, connectTimeoutMs: 1000, ioTimeoutMs: 500, deadlineMs: 5000 });
        selectedPlc.value = id;
        selectedDb.value = '';
    }
    function removePlc(id: string) {
        if (!draft.value)
            return;
        if (draft.value.pointDisplayNames) {
            for (const point of draft.value.points.filter(p => p.plcId === id)) delete draft.value.pointDisplayNames[point.id];
            if (!Object.keys(draft.value.pointDisplayNames).length) delete draft.value.pointDisplayNames;
        }
        const dbIds = new Set(draft.value.dbs.filter(d => d.plcId === id).map(d => d.id));
        if (draft.value.pointLegacyDisplayNames) {
            for (const point of draft.value.points.filter(p => p.plcId === id)) delete draft.value.pointLegacyDisplayNames[point.id];
            if (!Object.keys(draft.value.pointLegacyDisplayNames).length) delete draft.value.pointLegacyDisplayNames;
        }
        if (draft.value.pointUploadDecimalPlaces) {
            for (const point of draft.value.points.filter(p => p.plcId === id)) delete draft.value.pointUploadDecimalPlaces[point.id];
            if (!Object.keys(draft.value.pointUploadDecimalPlaces).length) delete draft.value.pointUploadDecimalPlaces;
        }
        if (draft.value.manualPointIds) {
            const removed = new Set(draft.value.points.filter(p => p.plcId === id).map(p => p.id));
            draft.value.manualPointIds = draft.value.manualPointIds.filter(pointId => !removed.has(pointId));
            if (!draft.value.manualPointIds.length) delete draft.value.manualPointIds;
        }
        if (draft.value.catalogBindings) {
            draft.value.catalogBindings = draft.value.catalogBindings.filter(binding => !dbIds.has(binding.localDbId));
            if (!draft.value.catalogBindings.length) delete draft.value.catalogBindings;
        }
        draft.value.plcs = draft.value.plcs.filter(p => p.id !== id);
        draft.value.dbs = draft.value.dbs.filter(p => p.plcId !== id);
        draft.value.points = draft.value.points.filter(p => p.plcId !== id);
        draft.value.groups = draft.value.groups.filter(p => p.plcId !== id);
        draft.value.sources = draft.value.sources.filter(p => p.plcId !== id);
    }
    function addGroup() {
        if (!draft.value || !selectedPlc.value || groups.value.length >= 8)
            return;
        draft.value.groups.push({ id: crypto.randomUUID(), plcId: selectedPlc.value, name: t('common.local.newGroup'), enabled: false, intervalMs: 1000 });
    }
    function removeGroup(id: string) {
        if (!draft.value)
            return;
        draft.value.groups = draft.value.groups.filter(g => g.id !== id);
        for (const p of draft.value.points)
            if (p.groupId === id) {
                p.groupId = null;
                p.enabled = false;
            }
    }
    const plcDiagnostic = ref<PlcDiagnostic | null>(null);
    let diagnosticTimer: ReturnType<typeof setTimeout> | undefined;
    function closeDiagnostic() {
        clearTimeout(diagnosticTimer);
        diagnosticTimer = undefined;
        plcDiagnostic.value = null;
    }
    function finishDiagnostic(current: PlcDiagnostic, status: Exclude<DiagnosticStatus, 'waiting'>, reason: string | null = null, result: unknown = null) {
        if (plcDiagnostic.value !== current || current.status !== 'waiting') return;
        clearTimeout(diagnosticTimer);
        diagnosticTimer = undefined;
        current.reason = reason;
        current.result = result;
        current.status = status;
    }
    function applyDiagnosticOperation(current: PlcDiagnostic, operation: Operation) {
        if (operation.phase === 'pending') return;
        const status = operation.phase === 'applied' || operation.phase === 'failed' || operation.phase === 'blocked'
            ? operation.phase : 'unavailable';
        finishDiagnostic(current, status, operation.reason, operation.result);
    }
    function checkDiagnosticSnapshot() {
        const current = plcDiagnostic.value;
        if (current?.status !== 'waiting' || !current.operationId) return;
        const operation = snapshot.value?.operations.find(op =>
            op.operationId === current.operationId && op.plcId === current.plcId && op.action === current.action
        );
        if (operation) applyDiagnosticOperation(current, operation);
    }
    watch(() => snapshot.value?.operations, checkDiagnosticSnapshot);
    async function startDiagnostic(action: PlcDiagnostic['action'], plcId: string, target: string, pointId: string | null = null) {
        const revision = view.value?.active;
        if (!revision || busy.value || editing.value || plcDiagnostic.value) return;
        notice.value = '';
        plcDiagnostic.value = { action, plcId, pointId, revision, target, operationId: null, status: 'waiting', reason: null, result: null };
        const current = plcDiagnostic.value;
        diagnosticTimer = setTimeout(() => finishDiagnostic(current, 'timeout'), diagnosticWaitSeconds * 1000);
        try {
            const command = action === 'test' ? 'daa_test_connection' : 'daa_diagnose_point';
            const response = await localCall<{ items: Operation[] }>(command, { plcId, pointId, expectedActiveRevision: revision });
            if (plcDiagnostic.value !== current || current.status !== 'waiting') return;
            const operation = response?.items?.[0];
            if (!operation?.operationId || operation.plcId !== plcId || operation.action !== action) {
                finishDiagnostic(current, 'unavailable');
                return;
            }
            current.operationId = operation.operationId;
            applyDiagnosticOperation(current, operation);
            checkDiagnosticSnapshot();
        } catch (e) {
            finishDiagnostic(current, 'failed', e instanceof Error ? e.message : String(e));
        }
    }
    async function control(command: 'daa_set_connection' | 'daa_set_collection', ids: string[], desired = false) {
        await perform(async () => {
            if (!view.value?.active)
                throw new Error('active_missing');
            await localCall(command, { plcIds: ids, desired, expectedActiveRevision: view.value.active });
            notice.value = 'pending';
        });
        await refresh();
    }
    function invalidateImport() { preview.value = null; invalidateNames(); }
    function changeImportTarget(mapping: BlockMapping) {
        const db = dbs.value.find(d => d.id === mapping.targetId);
        mapping.dbNumber = db?.number ?? null;
        invalidateImport();
    }
    async function reopenSource(dbId: string) {
        const db = dbs.value.find(d => d.id === dbId), binding = db?.importBinding;
        if (!db || !binding?.v2Types || !draft.value || !view.value) return;
        const ids = new Set([db.sourceId, ...binding.udtSourceIds]);
        const input = draft.value.sources.filter(s => ids.has(s.id)).map(s => ({ ...s, lineageId: undefined }));
        const proofs = input.map(s => ({ bytes: new TextEncoder().encode(s.content).length, sha256: s.sha256 }));
        const chosen = Object.fromEntries(Object.entries(binding.v2Types).map(([name, id]) => [name, input.findIndex(s => s.id === id)]));
        const etag = view.value.etag;
        await perform(async () => {
            const identified = await localCall<Identification>('daa_import_sources', { v2TypeSources: chosen, sources: input, rawProofs: proofs, expectedEtag: etag, confirm: false, stage: 'identify', targetPlcId: db.plcId });
            typeSources.value = chosen; sources.value = input; rawProofs.value = proofs;
            identification.value = { ...identified, blocks: identified.blocks.filter(b => b.blockKey.kind === 'TYPE' || (input[b.sourceIndex]?.id === db.sourceId && b.blockKey.name === db.name)) };
            mappings.value = [{ sourceIndex: input.findIndex(s => s.id === db.sourceId), blockKey: binding.blockKey, selected: true, dbNumber: db.number, targetId: db.id }];
            importPage.value = 1; sourceStructureOpen.value = false;
        });
    }
    async function readFiles(event: Event) {
        const input = event.target as HTMLInputElement, files = Array.from(input.files ?? []);
        if (!files.length) return; // Picker cancel preserves the previous input and saved configuration.
        invalidateImport(); sources.value = []; identification.value = null; mappings.value = [];
        await perform(async () => {
            if (dirty.value || editing.value) throw new Error('unsaved_changes');
            if (!selectedPlc.value || !view.value) throw new Error('plc_missing');
            if (files.some(f => f.size > 1048576) || files.reduce((n, f) => n + f.size, 0) > 4194304) throw new Error('source_limits');
            const chosen = await Promise.all(files.map(async f => {
                const bytes = await f.arrayBuffer();
                let content: string;
                try { content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
                catch { throw new Error('source_utf8'); }
                const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
                return { source: { id: '', name: f.name, content, sha256: hash, plcId: selectedPlc.value, dbNumber: null, diagnostics: [] } as Source, proof: { sha256: hash, bytes: bytes.byteLength } };
            }));
            preview.value = null; offsets.value = [];
            const nextSources = chosen.map(v => v.source), nextProofs = chosen.map(v => v.proof);
            const identified = await localCall<Identification>('daa_import_sources', { v2TypeSources: {}, sources: nextSources, rawProofs: nextProofs, expectedEtag: view.value.etag, confirm: false, stage: 'identify', targetPlcId: selectedPlc.value });
            typeSources.value = {}; sources.value = nextSources; rawProofs.value = nextProofs; identification.value = identified;
            mappings.value = identified.blocks.filter(b => b.blockKey.kind === 'DATA_BLOCK').map(b => ({ sourceIndex: b.sourceIndex, blockKey: b.blockKey, selected: true, dbNumber: b.suggestedDbNumber, targetId: null }));
            importPage.value = 1;
        });
        input.value = '';
    }
    async function importSources(confirm = false) {
        if (mutationUnknown.value) return;
        await perform(async () => {
            if (dirty.value || editing.value) throw new Error('unsaved_changes');
            if (!view.value) return;
            if (confirm && !preview.value?.canConfirm) throw new Error('source_import_blocked');
            const result = await localCall<ImportPreview>('daa_import_sources', { v2TypeSources: typeSources.value, sources: sources.value, rawProofs: rawProofs.value, mappings: mappings.value, targetPlcId: selectedPlc.value, expectedEtag: view.value.etag, confirm, stage: confirm ? 'confirm' : 'preview', previewToken: confirm ? preview.value?.previewToken : null });
            if (confirm) {
                notice.value = result.unchanged ? 'unchanged' : 'saved';
                preview.value = null; sourcePreviewOpen.value = false;
                try { accept(await localCall<ConfigurationView>('daa_get_configuration')); }
                catch { error.value = 'import_saved_reload_failed'; }
            } else { preview.value = result; sourcePreviewOpen.value = true; }
        });
    }
    async function infer(confirm = false) {
        if (mutationUnknown.value) return;
        invalidateNames();
        await perform(async () => {
            if (dirty.value || editing.value) throw new Error('unsaved_changes');
            if (!view.value || !selectedDb.value) return;
            if (confirm) {
                accept(await localCall<ConfigurationView>('daa_confirm_offsets', { dbId: selectedDb.value, pointIds: offsets.value.filter(o => !o.protectedManual).map(o => o.pointId), expectedEtag: view.value.etag, layoutDigest: offsets.value[0]?.layoutDigest }));
                offsets.value = []; offsetPreviewOpen.value = false;
            } else { offsets.value = await localCall<Offset[]>('daa_preview_offsets', { dbId: selectedDb.value, expectedEtag: view.value.etag }); offsetPreviewOpen.value = true; }
        });
    }
    watch(pointPageSize, () => { pointPage.value = 1; });
    watch([selectedPlc, selectedDb], clearSelection, { flush: 'sync' });
    watch(selectedPlc, () => {
        selectedNameIds.value = []; invalidateNames(); identification.value = null; mappings.value = []; sources.value = [];
    });
    watch(() => view.value?.etag, invalidateNames);
    watch(dirty, () => { if (!editing.value) invalidateNames(); });
    watch([sources, mappings, selectedPlc, typeSources], invalidateImport, { deep: true });
    watch([dirty, editing, () => view.value?.etag, selectedDb], () => { preview.value = null; offsets.value = []; });
    watch([dirty, editing, () => view.value?.etag], invalidateCatalogPreview);
    function address(p: Point) {
        if (!p.address)
            p.address = { offset: 0, bit: p.dataType === 'BOOL' ? 0 : null, confirmed: false, origin: 'manual', reason: '' };
        return p.address;
    }
    function manual(p: Point) { address(p).origin = 'manual'; address(p).confirmed = false; }
    async function bulk(groupId: string | null, enabled: boolean) {
        if (busy.value || editing.value || mutationUnknown.value || hiddenSelection.value || !selectedPoints.value.length) return;
        const group = groups.value.find(g => g.id === groupId);
        if (enabled ? !group : groupId !== null) return;
        const rows = selectedPoints.value;
        const ids = new Set(rows.map(p => p.id));
        const dbIds = new Set(rows.map(p => p.dbId));
        error.value = ''; notice.value = '';
        if (group && draft.value?.points.some(p => dbIds.has(p.dbId) && p.enabled && !ids.has(p.id) && p.groupId !== groupId)) {
            error.value = 'db_group_split';
            return;
        }
        const moving = rows.filter(p => p.groupId && p.groupId !== groupId);
        if (group && moving.length) {
            const from = [...new Set(moving.map(p => groups.value.find(g => g.id === p.groupId)?.name ?? p.groupId))].join(', ');
            busy.value = true;
            try {
                if (!await confirmAction('plc.review.move', { from, to: group.name, count: moving.length })) return;
            } finally { busy.value = false; }
            if (rows !== selectedPoints.value || hiddenSelection.value || !groups.value.includes(group)) return;
        }
        for (const p of rows) {
            p.groupId = groupId;
            p.enabled = enabled;
        }
    }
    // Keep at most 64 cursor positions, never a growing cache of sample pages or a fabricated total.
    async function loadHistory(direction: boolean | 'previous' = false, pageSize = historyPageSize.value) {
        await perform(async () => {
            if (![10, 20, 50].includes(pageSize)) throw new Error('query_limits');
            if (direction === true && !historyNextAvailable.value || direction === 'previous' && !historyPreviousAvailable.value) return;
            const candidate = direction === false ? { ...historyFilter } : { ...appliedHistoryFilter };
            const from = candidate.from ? Date.parse(candidate.from) : null, to = candidate.to ? Date.parse(candidate.to) : null;
            if (from !== null && !Number.isFinite(from) || to !== null && !Number.isFinite(to)) throw new Error('query_limits');
            if (from !== null && to !== null && from > to) throw new Error('history_time_range');
            const cursors = direction === false ? [null] : [...historyCursors.value];
            let page = direction === false ? 1 : historyPage.value;
            if (direction === true) { cursors.push(history.value!.nextCursor); page++; if (cursors.length > 64) cursors.shift(); }
            if (direction === 'previous') { cursors.pop(); page--; }
            const filter = Object.fromEntries(Object.entries(candidate).map(([k, v]) => [k, v || null]));
            const result = await localCall<History>('daa_list_history', { ...filter, cursor: cursors[cursors.length - 1], limit: pageSize });
            history.value = result;
            historyPage.value = page;
            historyPageSize.value = pageSize;
            historyCursors.value = cursors;
            appliedHistoryFilter = candidate;
        });
    }
    async function inspect(sampleId: string) {
        let inspected = false;
        await perform(async () => {
            const item = await localCall<RawSample>('daa_get_sample', { sampleId });
            if (JSON.parse(item.payload).sampleId !== sampleId) throw new Error('payload_corrupt');
            let next = item.contextNextOffset;
            let chunks = 0;
            while (next !== null) {
                if (++chunks > 256)
                    throw new Error('query_limits');
                const page = await localCall<RawSample>('daa_get_sample', { sampleId, contextOffset: next });
                if (page.sha256 !== item.sha256 || page.contextSha256 !== item.contextSha256 || page.contextOffset !== next)
                    throw new Error('payload_corrupt');
                item.context += page.context;
                next = page.contextNextOffset;
            }
            item.contextNextOffset = null;
            raw.value = item;
            rawSampleId.value = sampleId;
            inspected = true;
        });
        return inspected;
    }
    async function loadLogs(reset = false) {
        await perform(async () => {
            const r = await localCall<{
                items: LogRow[];
            }>('daa_get_logs', { cursor: reset ? 0 : logs.value[logs.value.length - 1]?.cursor ?? 0, limit: 100 });
            logs.value = [...(reset ? [] : logs.value), ...r.items].slice(-200);
        });
    }
    const state = (id: string) => snapshot.value?.plcs.find(p => p.plcId === id);
    const formatBytes = (n: number | undefined) => n === undefined ? '—' : (n / 1048576).toFixed(2) + ' MiB';
    onMounted(() => {
        if (available) {
            void loadStartup();
            void reload().then(refresh);
            timer = setInterval(() => { void refresh(); }, 1000);
        }
    });
    onUnmounted(() => {
        if (timer)
            clearInterval(timer);
        if (nameTimer) clearTimeout(nameTimer);
        closeDiagnostic();
    });
    return reactive({ review, reviewAction, reviewDb, closeReview, confirmReview, selectScope, plcPoints, clearSelection, hiddenSelection, startup, startupBusy, startupError, startupSaved, loadStartup, saveStartup, factsReadMode, factsReadFrom, factsReadTo, factsReadPage, factsReadError, openFactsRead, deliveryKind, deliveryState, deliverySaveError, deliverySnapshotError, delivery, deliverySettings, deliveryPage, deliveryPageSize, deliveryPageNumber, deliveryCursors, deliveryDialog, deliveryDetail, sourceMaterial, loadDeliveries, deliveryControl, editDelivery, saveDelivery, inspectDelivery, rebindDelivery, showSourceMaterial, previewFacts, testFacts, selectedPoints, preparePointEdit, finishPointEdit, selectedNameIds, namePreview, namePreviewOpen, namePreviewBusy, pointEditUnknown, catalogUnknown, manualPointUnknown, manualPointDifferences, manualPointRowError, mutationUnknown, saveManualPoints, catalogDialogOpen, catalogPreview, catalogTarget, catalogConfirmed, catalogAsNew, openCatalog, closeCatalog, readCatalogFile, previewCatalog, confirmCatalog, namePage, namePageSize, pagedNames, pointPageSize, closeNames, invalidateNames, toggleNamePoint, previewNames, stagePointEdit, confirmNames, sourcePreviewOpen, offsetPreviewOpen, sourceStructureOpen, identification, typeSources, reopenSource, mappings, importPage, importPageSize, importRows, pagedImportRows, invalidateImport, changeImportTarget, available, editing, dirty, confirmAction, conflictVersion, snapshotError, selectedTargets, bootstrap, view, draft, snapshot, busy, error, notice, selectedPlc, selectedDb, query, pointPage, preview, offsets, sources, history, historyFilter, historyPage, historyPageSize, historyPreviousAvailable, historyNextAvailable, historyPreviousBounded, raw, rawSampleId, logs, label, plcs, dbs, groups, points, pagedPoints, perform, refresh, reload, save, saveCandidate, activate, addPlc, removePlc, addGroup, removeGroup, plcDiagnostic, startDiagnostic, closeDiagnostic, control, readFiles, importSources, infer, address, manual, bulk, loadHistory, inspect, loadLogs, state, formatBytes });
}
