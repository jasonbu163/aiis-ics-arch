# Field Flow Studio Plan

## Editable workflows

[ARCH-AW-009 r2](../../plans/ARCH-AW-009-ca-flow-editor-json/spec.md) adds the current editor entry. Full-flow execution, a reusable S7 connection pool and FF consumption are later work. The retained console follows the historical compatibility baseline below. [ARCH-AW-011 r1](../plans/ARCH-AW-011-ffs-legacy-headless-retirement/spec.md) tracks retirement of the legacy headless collection entries, standalone runtime and scripts. DAA continues bulk acquisition and SMA continues batch HTTP mapping.

## Current baseline

The Control Agent is an optional companion runtime for AIIS ICS Architecture.
The current source baseline keeps the Tauri console, the Rust supervisor, the
read-only PLC point/policy adapters, and the backend-owned snapshot contract.

The public examples are sanitized and all external gates are disabled. No
production PLC, database, customer configuration, or build artifact belongs in
this repository.

## Boundaries

1. PLC reads belong to the resident Rust runtime.
2. Snapshot writes require explicit local database gates and a reviewed site
   contract.
3. The backend remains the Web/API boundary and owns snapshot tables.
4. Settings for database engines and YAML upload are deferred to `CA-CONFIG-001`.
5. Release packaging and deployment are separate from this source baseline.

## Verification entry points

Run `pnpm build`, `cargo fmt --manifest-path src-tauri/Cargo.toml --check`, and
`cargo test --manifest-path src-tauri/Cargo.toml` in an environment with the
declared dependencies. These checks must remain no-PLC/no-database checks.

## Frozen compatibility baseline

CA belongs to [Automation World](../README.md). ARCH-AW-001 r1 relocates this complete program without runtime source or identity changes. After migration validation, the freeze receipt in [Development tasks](../../plans/ARCH-AW-001-agent-foundation/tasks.md) fixes this source baseline. New acquisition work continues in DAA; this CA does not import DAA/SMA/shared sources. Freezing does not stop a deployed CA or authorize a site cutover. Historical task evidence stays in the root plans.
