# Field Flow Studio development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

Open the editor via `pnpm tauri dev` from this directory. The old `ca_*` module names still serve the editor. Trace the default branch in `App.vue` and `lib.rs` before changing a similarly named legacy console component.

## Follow a PLC reference

| Input | Path through the editor | Durable result |
| --- | --- | --- |
| DS or DAA `aiis.plc_points` v1 | `PlcResources.vue` → `caResources.ts` → `ca_catalog.rs` → workspace preview and confirmation | Original single-PLC catalog with its own identity. Bind the local endpoint and aliases separately. |
| TIA `.db` with embedded TYPE or accompanying `.udt` | `TiaDraft.vue` → `ca_workspace/tia.rs` → [shared parser](../shared/tia-import-core/src/lib.rs) | Versioned `flow-editor-v1/tia-*.json` drafts. Confirmation publishes `ffs.local_tia` locally. |
| `aiis.flow` v1 | `ImportPreview.vue` → graph validation → resolve resources → confirm revision | Logical graph. Host addresses, credentials and current values stay outside the file. |

Trace `scan_sources` (`TiaSubsetV2`) → `expand_db` → `layout_standard` → `plan_names` in `tia.rs`. Syntax or layout changes affect DS, DAA and FFS. Check all three callers. For editor-only draft persistence or binding failures, start with the local workspace.

One `DATA_BLOCK` creates one candidate. TYPE supplies dependencies. A draft can lack a number. Confirm only after checking unique DB numbers, byte/bit offsets, STRING capacity, array bounds and allocated length against the standard non-optimized layout. Draft saves leave the current catalog intact. Confirming a replacement TIA catalog clears the PLC binding and point aliases. Rebind and recheck every affected revision. The local catalog cannot be passed to the DS/DAA importer or the FF runtime as a portable file.

## Trace the status example

Read the [native export](tests/arch-aw-009/status-gate-native-export.json) alongside the [graph contract](../../contracts/demands/ca-field-flow-v1/README.md). Resolve `plc_line_a/task_status` to an INT. When `read_status.value` equals 1, the true branch passes that value as the `status` query to `backend_api` at `/status`. Other valid values follow the false edge. Missing inputs are errors.

The editor supports `plc.read`, `condition.compare`, `http.request`, `plc.write` and `end`. The available upstream fields are `value`, `matched` and HTTP `status` respectively for read, compare and HTTP nodes. HTTP response body fields cannot drive a write. Single-node tests default to simulation. Confirmed external tests allow HTTP GET/POST and S7 INT reads with default TSAP. PLC writes are simulated only. Rust's current JSON runner rejects this graph's PLC node.

## Extend and verify

1. For a new output, update `model.ts`, parameters, port choices and both locales together with `NodeBody::output` and operand validation in `ca_flow.rs`. Check types and availability on every incoming path. Keep a single reachable, acyclic graph with explicit branch ports.
2. Check preview, import, persistence, simulation and export together. Reject unsupported real operations before I/O. If the file shape changes, review the schema, fixtures and consuming runtime separately.
3. Run `pnpm build`, `node --test tests/arch-aw-009/*.test.mjs` and `cargo test --manifest-path src-tauri/Cargo.toml --locked`. Cover cancellation, missing TYPE, duplicate DB numbers, cleared aliases, a missing branch value and a simulated write. Check skipped exchange tests separately.

Record editor round trips, single-node simulation and whole-flow execution separately. The [AW plan](../PLAN.md) tracks the pending FFS → Rust S7 → FFS exercise.
