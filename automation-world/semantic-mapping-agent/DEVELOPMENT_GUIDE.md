# SMA development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

SMA polls HTTP sources and maps their latest committed values to POST requests. Start with the [operator example](USER_GUIDE.md) for a configuration change. To change behavior, follow one source and one target through the paths below.

## Trace a single measurement

1. In `FactSourcesPage.vue`, choose a GET source. `sourceKey` names it within SMA. `pointKey` identifies one local definition under that source. The HTTP `pointId` selects the upstream record. Keep these keys distinct when editing a definition.
2. Follow `src/app/http-mapping/api/` through Tauri commands to `services/http_mapping.rs`. Test GET returns a preview. Scheduled collection publishes the source snapshot through `config_store`. Inspect `domain/http_mapping/mod.rs` for selector, quality and history checks.
3. In `MappingsPage.vue`, bind the point to a target parameter. `evaluate.rs` resolves constants, rules, required values and age limits. A failing required value blocks the request. Compare the frozen preview with the expected URL and body. A changed revision or source snapshot requires a fresh preview.
4. GET and POST have separate scheduling controls. A preview does not send. Explicit confirmation or enabled periodic reporting can send. Check HTTP outcome and configured business receipt separately. Reconcile an unknown outcome before retrying.

If GET testing shows a value but preview does not, check whether `publish_http_snapshot` committed it, then inspect the version and age seen by `with_http_snapshots`. Stop at `preview_mapping` when diagnosing a request. Calling `confirm_post` can send real HTTP traffic.

## Choose the input after DB import

DS and DAA export a complete single-PLC `aiis.plc_points` v1 catalog. SMA reads it optionally after a successful Core GET rooted at `/data`. It does not parse TIA files or poll S7. Ordinary HTTP sources need no catalog.

| Use | Selection relative to `/data` | Check |
| --- | --- | --- |
| Latest by PLC and DB | `/items` → `/pointId` → `/value` | Values can span samples. Compare `sampleId` and `observedAt` before combining them. |
| One historical sample | `/points` → `/pointId` → `/value` | Select the history ID. For v3 enable `fullSample=true` and inspect `ingestContract` and count. |

For a 778-point DB, v2's 512-point sample limit cannot cover one round. v3 allows up to 1024 subject to source and byte limits. A complete catalog includes disabled points. Check the actual response, including the last ID. The 4 MiB SMA response limit still applies.

Match DB number, technical name, exact type and `good` quality. Verify differing external and HTTP IDs manually. A new DB number or generation requires retesting and rebinding. Test a missing point or changed generation and verify that the affected mapping cannot use stale values.

## Extend a mapping or change its contract

For example, to post a numeric speed, select its actual ID, read `/value` and bind it to `items.speed` only if the target accepts that field. Bind the original `/observedAt` separately when needed. Test a zero value and a missing value. Existing selectors, constants and value rules usually cover this change.

For a new selector or rule, trace the TypeScript draft and IPC types, Rust contracts, validation, evaluation and preview. Check both languages, local persistence and file exchange. A successful save alone does not establish portability.

**Portable package limitation.** `aiis.sma.configuration` v2 JSON/XLSX keeps the selector but omits point `catalog` and source `acquisitionHistoryId`. Adding them manually fails the field allowlist. The URL and `fullSample` query alone do not restore history validation. Merge replaces a matching `pointKey`. Review before confirming, then re-establish the history source and catalog binding and collect a new snapshot before reporting. This finding concerns selected exports, not the separate full backup.

## Verify from this directory

Use the locked dependencies in the README. Start with `pnpm check` and `pnpm test`. For native changes run `cargo test --manifest-path src-tauri/Cargo.toml --locked --lib`. Inspect skipped tests. The catalog exchange case needs synthetic exports. Keep live profiles and POST targets out of fixture tests.
