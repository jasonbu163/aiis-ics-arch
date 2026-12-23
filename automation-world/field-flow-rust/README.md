# Field Flow Rust

[中文](README.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [Code index](CODE_INDEX.md)

Rust is the main direction for future long-running deployment runtimes. This independent project implements HTTP GET → strict command → SQLite execution state → standard DB INT, preserving existing functionality/tests. Future production flows need not have dual implementations. Language direction does not establish target-platform, field, long-soak or production readiness.

Complete reproducible steps: [USER_GUIDE](USER_GUIDE.md), including preparation, empty-cwd help, explicit init, manual fixture, separate dry-run/execute lessons, inspect/normal stop, actual methods and teaching01 wiring.

[BUILD](BUILD.md) explains product release, test-fixture, native dependencies, three-platform limits and state lifecycle. The product starts its own hidden __driver child; there is no ff-driver binary. Windows source needs adaptation; Linux is untested in this task.

Run defaults to dry_run and does not create schema; state init --synthetic creates only a new private directory. Execute needs its own matching store; inspect is read-only. Preserve unknown state/identities without clearing history, changing IDs or blind retry. App writes use Execution.apply. The YAML v1 registered kinds are demo01, plc_guard_get_int and get_value_guard_int; basic01 reuses demo01 and teaching01 remains a tutorial-copy exercise. Unknown kinds are rejected; no automatic discovery, demo02, POST/auth or BOOL/REAL.

Copy this directory independently with its own source, manifest/lock, config, locale, fixture and state; no parent/sibling runtime is required. Parent task links below are optional governance navigation.

The exact dual-version [FF-001 r4](../plans/FF-001-dual-runtime-demo01/spec.md) handoff passed independent [QA2](../plans/FF-001-dual-runtime-demo01/checklist.md); Human Owner final acceptance, field and long-soak remain pending. Earlier failures/evidence are preserved. [FF-002](../plans/FF-002-user-guide-and-runtime-positioning/spec.md) guides have their own DEV/QA/Owner chain, without inheriting FF-001 acceptance.

[PLAN](PLAN.md) · [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)

See the [three basic examples](examples/README.md) for standalone commands and the [YAML configuration guide](config/README.md).

For Rust YAML v2 see the [catalog tutorial](USER_GUIDE.md#catalog-v2): one ff.plc JSON per PLC, registered kinds demo01/read_points, S7 standard DB int16. Modbus is structure-validation only; C# has an independent reader for manual-source `ff.plc`. Python uses YAML v1. DS/DAA export `aiis.plc_points` v1, which `plc_files` cannot load directly.

The [read-only JSON flow](USER_GUIDE.md#flow-json) extends YAML v2 with explicit files from `flows/`. It reads the demo01 HTTP command each round and reports the selected branch. The existing handwritten flows retain their original behavior.
