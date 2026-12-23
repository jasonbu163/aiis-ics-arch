# Field Flow Python code index

[简体中文](CODE_INDEX.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [README](README.md)

## Entry and configuration

| Entry | Responsibility |
| --- | --- |
| [src/field_flow/__init__.py](src/field_flow/__init__.py) · [src/field_flow/__main__.py](src/field_flow/__main__.py) · [src/field_flow/cli.py](src/field_flow/cli.py) | Import boundaries, module entry, CLI and composition. |
| [src/field_flow/config.py](src/field_flow/config.py) · [src/field_flow/domain.py](src/field_flow/domain.py) | YAML v1 allowlist, strict command parsing, time and physical identity. |
| [config/README.md](config/README.md) · [config/loopback.yaml](config/loopback.yaml) · [config/basic02.yaml](config/basic02.yaml) · [config/basic03.yaml](config/basic03.yaml) | Target structure and the three independent examples. |

## Business logic and supervision

| Entry | Responsibility |
| --- | --- |
| [src/field_flow/app/__init__.py](src/field_flow/app/__init__.py) · [src/field_flow/app/demo01.py](src/field_flow/app/demo01.py) | App namespace and single GET round with typed admission. |
| [src/field_flow/app/plc_guard_get_int.py](src/field_flow/app/plc_guard_get_int.py) · [src/field_flow/app/get_value_guard_int.py](src/field_flow/app/get_value_guard_int.py) | Read-before-GET and value-range guards. |
| [src/field_flow/runtime.py](src/field_flow/runtime.py) · [src/field_flow/owner.py](src/field_flow/owner.py) | Explicit dispatch, one owner per PLC, FIFO queue and shutdown deadlines. |
| [src/field_flow/services/__init__.py](src/field_flow/services/__init__.py) · [src/field_flow/services/execution.py](src/field_flow/services/execution.py) | Command admission, confirmed response and conservative failure handling. |

## Transport and state

| Entry | Responsibility |
| --- | --- |
| [src/field_flow/infrastructure/__init__.py](src/field_flow/infrastructure/__init__.py) · [src/field_flow/infrastructure/http.py](src/field_flow/infrastructure/http.py) | Adapter boundary and bounded client without redirects or environment proxies. |
| [src/field_flow/driver_process.py](src/field_flow/driver_process.py) · [src/field_flow/infrastructure/s7_int_pdu.py](src/field_flow/infrastructure/s7_int_pdu.py) | Driver subprocess, private IPC and matched S7 INT acknowledgements. |
| [src/field_flow/infrastructure/state.py](src/field_flow/infrastructure/state.py) · [src/field_flow/infrastructure/audit.py](src/field_flow/infrastructure/audit.py) | Instance locks, SQLite ownership, JSONL rotation, sync and failure reporting. |

## Fixtures and regression

| Entry | Responsibility |
| --- | --- |
| [tests/__init__.py](tests/__init__.py) · [tests/unit/__init__.py](tests/unit/__init__.py) · [tests/unit/test_cli_config.py](tests/unit/test_cli_config.py) · [tests/unit/test_s7_int_pdu.py](tests/unit/test_s7_int_pdu.py) | Local test packages, CLI side effects, configuration and payload vectors. |
| [tests/fixtures/__init__.py](tests/fixtures/__init__.py) · [tests/fixtures/__main__.py](tests/fixtures/__main__.py) · [tests/fixtures/runtime.py](tests/fixtures/runtime.py) · [tests/fixtures/support.py](tests/fixtures/support.py) | Loopback fixture CLI, HTTP/S7 fault injection, state and reporting. |
| [tests/fixtures/cli_smoke.py](tests/fixtures/cli_smoke.py) · [tests/fixtures/processes.py](tests/fixtures/processes.py) | CLI lifecycle, crash recovery and child cleanup. |
| [tests/fixtures/public_api.py](tests/fixtures/public_api.py) · [tests/python_api_preflight.py](tests/python_api_preflight.py) | Historical public API preflight, separate from unit tests. |
| [tests/test_local_protocol.py](tests/test_local_protocol.py) · [tests/test_matched_ack_gate.py](tests/test_matched_ack_gate.py) · [tests/test_basic_examples.py](tests/test_basic_examples.py) | Protocol matrix, matched acknowledgements and guard effects. |
| [examples/README.md](examples/README.md) · [USER_GUIDE.md](USER_GUIDE.md) | Local commands and tutorial-only teaching01 wiring. |
