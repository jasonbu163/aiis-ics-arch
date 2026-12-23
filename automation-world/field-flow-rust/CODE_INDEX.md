# Field Flow Rust code index

[简体中文](CODE_INDEX.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [README](README.md)

## Startup and configuration

| Entry | Responsibility |
| --- | --- |
| [src/main.rs](src/main.rs) · [src/lib.rs](src/lib.rs) · [src/commands.rs](src/commands.rs) | CLI, private driver entry, bilingual help and composition. |
| [src/config.rs](src/config.rs) · [src/domain.rs](src/domain.rs) | YAML v1 checks, command timing, resource identity and INT bounds. |
| [src/config/runtime_v2.rs](src/config/runtime_v2.rs) · [src/config/catalog.rs](src/config/catalog.rs) | YAML v2 routing, bounded ff.plc parsing, capabilities and frozen digests. |
| [config/README.md](config/README.md) · [config/catalog-demo.yaml](config/catalog-demo.yaml) · [config/plcs/README.md](config/plcs/README.md) | YAML examples, multi-device references and catalog fields. |

## Business logic and supervision

| Entry | Responsibility |
| --- | --- |
| [src/app/mod.rs](src/app/mod.rs) · [src/app/demo01.rs](src/app/demo01.rs) | Explicit modules and GET → checked intent → execution. |
| [src/app/plc_guard_get_int.rs](src/app/plc_guard_get_int.rs) · [src/app/get_value_guard_int.rs](src/app/get_value_guard_int.rs) · [examples/README.md](examples/README.md) | Read-before-GET and range guards, runnable examples. |
| [src/app/read_points.rs](src/app/read_points.rs) · [src/services/devices.rs](src/services/devices.rs) | Ordered single-round reads via flow-scoped devices. A failure stops the round. |
| [src/runtime.rs](src/runtime.rs) · [src/runtime/catalog.rs](src/runtime/catalog.rs) | Handwritten dispatch, per-PLC FIFO supervision, v2 readers, JSON rounds and shutdown. |
| [src/services/mod.rs](src/services/mod.rs) · [src/services/execution.rs](src/services/execution.rs) | Service exports, write admission, acknowledgement checks and uncertain outcomes. |

## Transport and state

| Entry | Responsibility |
| --- | --- |
| [src/infrastructure/mod.rs](src/infrastructure/mod.rs) · [src/infrastructure/http.rs](src/infrastructure/http.rs) | Adapter exports and bounded GET without retries, proxy or redirects. |
| [src/driver_process.rs](src/driver_process.rs) · [src/infrastructure/s7_int_pdu.rs](src/infrastructure/s7_int_pdu.rs) | Private driver IPC and single-item two-byte S7 request/response codec. |
| [src/infrastructure/state.rs](src/infrastructure/state.rs) · [src/infrastructure/audit.rs](src/infrastructure/audit.rs) · [src/infrastructure/posix.rs](src/infrastructure/posix.rs) | SQLite actor, synchronous JSONL audit, locks, disk and start gate. |

## Fixtures and regression

| Entry | Responsibility |
| --- | --- |
| [src/bin/ff-fixture.rs](src/bin/ff-fixture.rs) · [src/fixture.rs](src/fixture.rs) · [src/fixture/catalog_demo.rs](src/fixture/catalog_demo.rs) | Feature-gated loopback CLI, HTTP/TPKT proxy and two-PLC trace. |
| [tests/cli_contract.rs](tests/cli_contract.rs) · [tests/basic_examples.rs](tests/basic_examples.rs) · [tests/support/mod.rs](tests/support/mod.rs) | CLI and configuration, example counts, process and state support. |
| [tests/s7_int_pdu.rs](tests/s7_int_pdu.rs) · [tests/ack_rejection_matrix.rs](tests/ack_rejection_matrix.rs) · [tests/confirmed_audit.rs](tests/confirmed_audit.rs) | Codec vectors, invalid S7 acknowledgements and audit failure after confirmation. |
| [tests/local_protocol.rs](tests/local_protocol.rs) · [tests/process_lifecycle.rs](tests/process_lifecycle.rs) · [tests/runtime_regressions.rs](tests/runtime_regressions.rs) · [tests/remaining_matrix.rs](tests/remaining_matrix.rs) | Protocol recovery, driver cleanup, FIFO deadlines, expiry and capacity limits. |
| [tests/plc_catalog.rs](tests/plc_catalog.rs) · [tests/modbus_catalog.rs](tests/modbus_catalog.rs) · [tests/catalog_compatibility.rs](tests/catalog_compatibility.rs) | Catalog preflight, unsupported transport and legacy state compatibility. |
| [tests/multi_plc.rs](tests/multi_plc.rs) · [tests/catalog_support/mod.rs](tests/catalog_support/mod.rs) | CLI multi-device evidence, identities and resource ownership. |

## FF-006 read-only JSON flows

| Entry | Responsibility |
| --- | --- |
| [src/config/flow_json.rs](src/config/flow_json.rs) · [src/app/flow_json.rs](src/app/flow_json.rs) | Four-node validation, frozen bindings and a single boolean comparison. |
| [config/flow-json.yaml](config/flow-json.yaml) · [flows/demo01.json](flows/demo01.json) | Explicitly selected HTTP-only graph. |
| [tests/flow_json.rs](tests/flow_json.rs) · [tests/flow_json_support/mod.rs](tests/flow_json_support/mod.rs) | CLI recovery, frozen revision and coexistence with handwritten flows. |
| [BUILD.md](BUILD.md) · [USER_GUIDE.md](USER_GUIDE.md) | Native prerequisites, commands and the tutorial-only teaching01 exercise. |
