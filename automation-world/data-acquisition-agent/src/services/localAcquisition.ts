/** 本地IPC v1合同与bootstrap；浏览器无桥仅桌面预览，不创建假本地保存桥。 */
import { invoke, isTauri } from '@tauri-apps/api/core';
export interface Bootstrap {
    schemaVersion: number;
    mode: 'local_sqlite';
    version?: string;
    identity?: string;
    ignoredKeys: string[];
    origin: string;
    localStorage: boolean;
    readAllowed: boolean;
    uploadAvailable: boolean;
    manualPointAvailable?: boolean;
}
export interface StartupSettings { schemaVersion: 1; autoCollect: boolean; autoReport: boolean; }
export interface StartupState { settings: StartupSettings; errors: Record<string, string>; }
export let bootstrap: Bootstrap = { schemaVersion: 1, mode: 'local_sqlite', origin: 'browser', localStorage: false, readAllowed: false, uploadAvailable: false, ignoredKeys: [] };
export let bootstrapError = '';
export async function initializeBootstrap() {
    if (!isTauri()) return;
    try { bootstrap = await invoke<Bootstrap>('daa_get_bootstrap'); }
    catch (reason) { bootstrapError = typeof reason === 'string' ? reason : 'bootstrap_failed'; bootstrap.origin = 'bootstrap_error'; }
}
export interface MigrationSummary {
    status: string; statusPersistence: string; attemptId: string | null; committedEtag: string | null;
    committedAt: string | null; counts: { plcs: number; dbs: number; groups: number; points: number; policyPlcs: number; policyGroups: number; policyPoints: number };
    sources: Array<{ kind: string; path: string; origin: string; bytes: number | null; sha256: string | null; hashUnavailable: string | null }>;
    diagnostics: Issue[]; diagnosticTotal: number; diagnosticOmitted: number; errorCode: string | null; retryAllowed: boolean;
}
export interface Plc {
    id: string;
    name: string;
    enabled: boolean;
    host: string;
    port: number;
    rack: number;
    slot: number;
    connectTimeoutMs: number;
    ioTimeoutMs: number;
    deadlineMs: number;
}
export interface Address {
    offset: number;
    bit: number | null;
    confirmed: boolean;
    origin: string;
    reason: string;
}
export interface Point {
    id: string;
    plcId: string;
    dbId: string;
    sourcePath: string;
    name: string;
    nameMode?: NameMode | null;
    dataType: string;
    comment: string;
    enabled: boolean;
    groupId: string | null;
    address: Address | null;
}
export interface Group {
    uploadContract?: string;
    id: string;
    plcId: string;
    name: string;
    enabled: boolean;
    intervalMs: number;
}
export interface Field {
    name: string;
    path: string;
    dataType: string;
    line: number;
    comment: string;
    lower: number | null;
    upper: number | null;
    children: Field[];
}
export interface Db {
    id: string;
    plcId: string;
    sourceId: string;
    name: string;
    number: number | null;
    length: number;
    complete: boolean;
    flat: boolean;
    tree: Field[];
    importBinding?: { blockKey: BlockKey; lineageId: string; udtSourceIds: string[]; v2Types?: Record<string, string>; reservedLength?: number };
}
export interface Issue {
    code: string;
    file: string;
    line: number;
    path: string;
}
export interface Source {
    id: string;
    name: string;
    content: string;
    sha256: string;
    plcId: string;
    dbNumber: number | null;
    lineageId?: string;
    diagnostics: Issue[];
}
export interface Configuration {
    schemaVersion: 1;
    plcs: Plc[];
    dbs: Db[];
    points: Point[];
    manualPointIds?: string[];
    pointDisplayNames?: Record<string, PointDisplayNames>;
    pointLegacyDisplayNames?: Record<string, string>;
    pointUploadDecimalPlaces?: Record<string, number>;
    catalogBindings?: Array<{ localDbId: string; sourceId: string; sourceSha256: string; sourceKind: 'exchange_json'; originDbId: string; pointMappings: Array<{ localPointId: string; catalogPointId: string }> }>;
    groups: Group[];
    sources: Source[];
    storage: {
        quotaBytes: number;
        retentionDays: number;
    };
}
export interface PointDisplayNames { 'zh-CN': string; 'en-US': string; }
export interface CatalogConnection { host: string; port: number; rack: number; slot: number; local_tsap?: number; remote_tsap?: number; }
export interface CatalogPoint {
    id: string; name: string; display_name?: string; display_names?: PointDisplayNames; description?: string;
    source_path?: string; data_type: string; byte_offset: number; bit?: number; source_enabled: boolean;
}
export interface Catalog {
    format: string; schema_version: number;
    origin: { kind: string; profile_id: string; plc_id: string };
    export: { producer: string; profile_id: string; config_state: string; revision_id: string; payload_sha256: string; exported_at: string };
    plc: { name: string; protocol: string; connection: CatalogConnection };
    dbs: Array<{ id: string; name: string; number: number; size_bytes: number; source_enabled?: boolean; points: CatalogPoint[] }>;
}
export interface CatalogInput { bytes: number[]; filename: string; expectedEtag: string; target: CatalogConnection | null; asNewLocalInstance: boolean; }
export interface CatalogPreview { catalog: Catalog; sha256: string; target: CatalogConnection; previewToken: string; etag: string; historyConflict: boolean; localPlcId: string; localDbIds: Record<string, string>; localPointIds: Record<string, string>; }
export interface ConfigurationView {
    schemaVersion: 1;
    draft: Configuration;
    etag: string;
    active: string | null;
    previous: string | null;
    loaded: string | null;
    used: string | null;
    phase: string;
    issues: Issue[];
    importedLocalPlcId?: string;
}
export interface Operation {
    operationId: string;
    plcId: string;
    action: string;
    phase: string;
    reason: string | null;
    result: unknown;
}
export interface PlcState {
    plcId: string;
    desiredConnection: boolean;
    desiredCollection: boolean;
    connected: boolean;
    phase: string;
    admission: string;
    error: string | null;
    savedCycles: number;
    usedRevision: string | null;
    groups: {
        groupId: string;
        uploadContract: string;
        intervalMs: number;
        durationMs: number;
        missedTicks: number;
    }[];
}
export interface Capacity {
    mainBytes: number;
    journalBytes: number;
    configBytes: number;
    configJournalBytes: number;
    logBytes: number;
    freeBytes: number;
    quotaBytes: number;
    reservedBytes: number;
    pageCount: number;
    freelistCount: number;
    pendingCount: number;
    pendingBytes: number;
    oldestPending: string | null;
    state: string;
    admission: boolean;
    busyCount: number;
}
export interface Snapshot {
    schemaVersion: 1;
    mode: string;
    origin: string;
    generatedAt: string;
    configuration: ConfigurationView;
    activeStorage?: { revision: string; quotaBytes: number; retentionDays: number } | null;
    plcs: PlcState[];
    operations: Operation[];
    capacity: Capacity;
}
export interface HistoryRow {
    order: number;
    sampleId: string;
    cycleId: string;
    plcId: string;
    groupId: string;
    sourceSeq: string;
    revision: string;
    quality: string;
    savedAt: string;
    dbNumber: number;
    sha256: string;
}
export interface History {
    schemaVersion: 1;
    items: HistoryRow[];
    nextCursor: number | null;
}
/** IPC envelope remains v1; original payload/manifest JSON carry schemaVersion 2, configuration context remains 1. */
export interface RawSample {
    payload: string;
    sha256: string;
    manifest: string;
    manifestSha256: string;
    context: string;
    contextOffset: number;
    contextNextOffset: number | null;
    contextBytes: number;
    contextSha256: string;
    realDisplayValues?: Record<string, string>;
    deliveryState: string;
    sampleUpload?: { protocol: string; state: string; attempt: number; lastError: string | null; bodySha256: string | null; origin: string | null; dispatchedAt: string | null; acknowledgedAt: string | null; receiptSha256: string | null; instanceId: string; plcId: string; sourceGeneration: string } | null;
    deliveries?: Array<{ part: number; parts: number; state: string; batchId: string | null; receiptId: string | null; lastError: string | null }>;
}
export interface LogRow {
    cursor: number;
    event: string;
    resource: string;
    result: string;
    createdAt: string;
}
export interface BlockKey { kind: 'DATA_BLOCK' | 'TYPE'; name: string; }
export interface BlockMapping { sourceIndex: number; blockKey: BlockKey; selected: boolean; dbNumber: number | null; targetId: string | null; }
export interface IdentifiedBlock { sourceIndex: number; blockKey: BlockKey; file: string; line: number; leafCount: number; issues: Issue[]; suggestedDbNumber: number | null; targetId: string | null; }
export interface Identification { blocks: IdentifiedBlock[]; fileCount: number; dbCount: number; udtCount: number; }
export interface DbDelta { dbId: string; blockName: string; number: number | null; status: string; addedPaths: string[]; typeChangedPaths: string[]; removedPaths: string[]; layoutChanged: boolean; commentsChanged: boolean; preservedPoints: number; preservedManual: number; invalidatedConfirmations: number; isolatedUdtVersions: boolean; }
export interface ImportPreview {
    configuration: Configuration;
    changes: string[];
    nameChanges: NameChange[];
    readiness: Issue[]; deltas: DbDelta[]; canConfirm: boolean; unchanged: boolean; previewToken: string | null; inputDigest: string; etag: string;
    issues: Issue[];
}
export interface DbReview {
    token: string | null;
    dbLength: number;
    issues: Issue[];
    rows: Array<{ pointId: string; offset: number | null; bit: number | null; confirmAddress: boolean;
        proposedName: string | null; proposedMode: NameMode | null }>;
}
export interface Offset {
    pointId: string;
    old: Address | null;
    proposed: Address;
    protectedManual: boolean;
    manualConflict: boolean; profile: string; layoutDigest: string;
    dbLength: number;
    proposedName: string | null;
    proposedNameMode: NameMode | null;
}
export class LocalCommandError extends Error {
    currentEtag?: string;
    currentActiveRevision?: string | null;
    commitUnknown?: boolean;
    row?: number;
    requiredLength?: number;
    conflictRow?: number;
    conflictName?: string;
    conflictFirstByte?: number;
    conflictLastByte?: number;
    conflictBit?: number;
}
export function localCall<T>(command: string, request: unknown = {}): Promise<T> {
    if (!isTauri() || !bootstrap.localStorage)
        return Promise.reject(new Error('desktop_preview'));
    return invoke<T>(command, { request }).catch((reason: unknown) => {
        const body = typeof reason === 'object' && reason !== null
            ? reason as Partial<LocalCommandError> & { errorCode?: string }
            : null;
        const error = new LocalCommandError(body?.errorCode ?? String(reason));
        error.currentEtag = body?.currentEtag;
        error.currentActiveRevision = body?.currentActiveRevision;
        error.commitUnknown = !body?.errorCode || body.errorCode === 'draft_readback_unknown';
        error.row = body?.row;
        error.requiredLength = body?.requiredLength;
        error.conflictRow = body?.conflictRow;
        error.conflictName = body?.conflictName;
        error.conflictFirstByte = body?.conflictFirstByte;
        error.conflictLastByte = body?.conflictLastByte;
        error.conflictBit = body?.conflictBit;
        throw error;
    });
}

export type NameMode = 'pending' | 'auto_path' | 'auto_address' | 'manual';
export interface NamePatch { name?: string; comment?: string; enabled?: boolean; groupId?: string | null; address?: Address | null; displayNames?: PointDisplayNames; uploadDecimalPlaces?: number | null; }
export interface NameRequest { expectedEtag: string; plcId: string; pointIds: string[]; intent: 'generate' | 'edit'; patch: NamePatch | null; }
export interface NameChange { pointId: string; sourcePath: string; oldName: string; oldMode: NameMode | null; proposedName: string; proposedMode: NameMode | null; addressConfirmed: boolean; reason: string; }
export interface NamePreview { rows: NameChange[]; readiness: Issue[]; canConfirm: boolean; unchanged: boolean; inputDigest: string; previewToken: string; etag: string; }
export const previewPointNames = (request: NameRequest) => localCall<NamePreview>('daa_preview_point_names', request);
export const confirmPointNames = (input: NameRequest, preview: NamePreview) => localCall<ConfigurationView>('daa_confirm_point_names', { input, inputDigest: preview.inputDigest, previewToken: preview.previewToken });
export interface ManualPointRow {
    name: string;
    dataType: string;
    byteOffset: number;
    bitOffset?: number;
}
export interface ManualPointsInput { dbId: string; rows: ManualPointRow[]; }
export const addManualPoints = (request: ManualPointsInput & { expectedEtag: string }) => localCall<ConfigurationView>('daa_add_manual_points', request);

// 草稿预估与 Rust segments 同口径。正式准入由保存后的配置校验决定。
export function draftReads(points: Point[], group: Group) {
    const widths: Record<string, number> = { BOOL: 1, BYTE: 1, USINT: 1, CHAR: 1, INT: 2, UINT: 2, WORD: 2, DINT: 4, UDINT: 4, DWORD: 4, REAL: 4, LREAL: 8 };
    const ranges = new Map<string, [number, number][]>();
    for (const point of points) {
        if (!point.enabled || point.groupId !== group.id) continue;
        const capacity = Number(/^STRING\[(\d+)\]$/.exec(point.dataType)?.[1]);
        const width = capacity >= 1 && capacity <= 254 ? capacity + 2 : widths[point.dataType];
        if (!point.address || !Number.isInteger(width)) return null;
        const start = point.address.offset;
        if (start < 0 || start + width > 65536) return null;
        const db = ranges.get(point.dbId) ?? [];
        db.push([start, start + width]);
        ranges.set(point.dbId, db);
    }
    let bytes = 0, segments = 0;
    for (const db of ranges.values()) {
        let start = 0, end = 0;
        for (const [left, right] of db.sort((a, b) => a[0] - b[0])) {
            if (left > end) {
                bytes += end - start;
                segments += Math.ceil((end - start) / 200);
                start = left;
            }
            end = Math.max(end, right);
        }
        bytes += end - start;
        segments += Math.ceil((end - start) / 200);
    }
    const limit = group.uploadContract === 'plc-facts/v3' ? 40 : 32;
    return { bytes, segments, limit, exceeded: segments > limit || bytes > 6400 };
}
