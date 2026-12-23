# Field Flow Studio (FFS)

[简体中文](README.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [Code index](CODE_INDEX.md)

The [Field Flow User Guide](../docs/field-flow-user-guide.md) links Studio and the runtime projects.

## Workflow editor

Run `pnpm tauri dev` in this directory to open the workflow editor with the S7 driver feature. With pnpm 11, prepare a clean install with `pnpm --config.strict-dep-builds=false install --frozen-lockfile` if the Vue 3 compatibility shim's optional build step is reported. The editor starts without loading the legacy configuration and keeps its data in the application data subdirectory `flow-editor-v1`.

The workbench opens saved workflow revisions. The Vue Flow editor supports typed connections, layout edits and JSON exchange. Import DAA/DS PLC catalogs under PLC and points, then bind logical points and HTTP targets separately. A single-node test defaults to simulation. Confirm the resolved target to invoke HTTP GET/POST or an S7 INT point read. PLC writes are simulation only. Whole-flow execution belongs to a later task.

Use `pnpm tauri dev -- --ca-legacy-console` for the original desktop entry. The old headless collection commands, standalone runtime and their scripts were retired under [ARCH-AW-011 r1](../plans/ARCH-AW-011-ffs-legacy-headless-retirement/spec.md). The desktop compatibility entry keeps the application identifier `com.aiis.ics.controlagent`.

See the [candidate contract](../../contracts/demands/ca-field-flow-v1/README.md) and [ARCH-AW-009 r2](../../plans/ARCH-AW-009-ca-flow-editor-json/spec.md).

The default entry edits workflows and tests individual nodes. Legacy CA snapshot settings belong to the compatibility console. DAA handles continuous acquisition.

## Local TIA drafts

1. In **PLC and points** open **Build from TIA sources**, enter a PLC logical ID, then select a single .db if all required TYPE declarations are included. Otherwise include the .udt files that supply the missing types. Each DATA_BLOCK creates a preselected draft candidate. TYPE only supplies dependencies. Choose a source for duplicate types, deselect unwanted rows, select an explicit update target for replacements and refresh the preview. Compare dependencies, points and changes before saving the batch.
2. Open the saved draft by ID. Select each DB to edit its optional number, descriptions, offsets and reservation. Assign numbers later if needed. Each DB has its own length. Minimum size follows the furthest point end, while theoretical size includes trailing padding. Blank reservation grows automatically. Shrink requires a separate preview. The table reports theoretical, minimum and allocated bytes. Review changes and save. A draft stays separate from the previously confirmed catalog.
3. Reopen the draft with unique numbers from 1 to 65535 and preview catalog confirmation. Verify all addresses against the actual standard non-optimized layout, especially strings and nested arrays. Check affected references before confirming. Rebind the PLC and logical point aliases and revalidate flows. Real reads remain INT only and writes remain simulated.

The editor stores local versioned drafts as `flow-editor-v1/tia-*.json`, separately from `workspace.json`. Older builds leave those files alone. A confirmed local catalog stays local. The v1 JSON import continues to accept only DS and DAA files. No source assignments run. Canceling or leaving the page discards the pending preview.

## Public baseline

- `src/` provides workflow editing, resource bindings, tests and translations.
- `src-tauri/` handles IPC, catalog and graph validation, local persistence and node testing. The legacy console retains snapshot adapters.
- `config/plc_points.yaml` and `config/plc_snapshot_policy.yaml` are sanitized
  shape examples only.
- `.env.example` disables PLC, database and endpoint-probe gates by default.

The default configuration contains no customer endpoint, point table, secret,
or database URL. A site must provide a separately reviewed configuration before
enabling an external I/O gate. PostgreSQL/MSSQL selection, YAML upload and a
settings screen are future work under `CA-CONFIG-001`; they are not part of this
baseline.

## Local checks

```bash
pnpm install
pnpm build
cargo fmt --manifest-path src-tauri/Cargo.toml --check
cargo test --manifest-path src-tauri/Cargo.toml
```

The commands above are local source checks. They do not start Docker, connect to
a real PLC or database, or publish an artifact. Build output and dependency
directories stay untracked.

## Runtime boundary

The default editor leaves legacy collection settings unloaded. Independent FF runtimes execute supported flows. Legacy snapshot writes require explicit gates and site review. Web requests must never poll a PLC.

## Frozen compatibility baseline

The following describes the legacy console at migration time. The current editor uses the shared TIA import library.

CA belongs to [Automation World](../README.md). ARCH-AW-001 r1 relocates this complete program without runtime source or identity changes. After migration validation, the freeze receipt in [Development tasks](../../plans/ARCH-AW-001-agent-foundation/tasks.md) fixes this source baseline. New acquisition work continues in DAA; this CA does not import DAA/SMA/shared sources. Freezing does not stop a deployed CA or authorize a site cutover. Historical task evidence stays in the root plans.
