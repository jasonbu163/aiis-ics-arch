# Field Flow Rust development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

## Choose the execution path

Start in `src/commands.rs`. Match the input to one row before extending it. The same name `demo01` appears in a handwritten command handler and in a read-only graph example. They produce different effects.

| Input | Selection and execution | Observable result |
| --- | --- | --- |
| [YAML v1](config/loopback.yaml) | `config.rs` → `Runtime::launch_handwritten` → one `app/*::iteration` | `demo01` checks a GET command. `plc_guard_get_int` reads the target first. `get_value_guard_int` limits values to 1–100. All admitted writes use `Execution::apply`. |
| [YAML v2 with catalogs](config/catalog-demo.yaml) | `config/runtime_v2.rs` resolves `plc_files` relative to the YAML and validates each [ff.plc](config/plcs/README.md). | `read_points` reads ordered device/point pairs. `demo01` resolves a target by ID and enters the existing execution path. |
| [YAML v2 with flow_files](config/flow-json.yaml) | `config/flow_json.rs` checks [the graph](flows/demo01.json) and HTTP binding. `--flows-dir` resolves from the working directory. | One GET, comparison of `ready` with a boolean, two ends. Inspect `flow_json_round`. The graph never issues PLC commands. |

## Translate a point requirement

DS/DAA `aiis.plc_points` v1 and FFS `ffs.local_tia` are outside the loader contract. Use the verified standard non-optimized DB number, allocated bytes and INT byte offset to review a manual `ff.plc` entry. Resolve the logical `device_id` and `point_id` against that file. Never infer an offset from array position or copy a simulator's listener as a client destination.

For a mixed DB, the S7 catalog accepts `int16` only, including disabled entries. List unsupported BOOL, REAL and STRING fields explicitly. If business logic needs any of them, stop at the missing type and plan codec, validation and test work. Modbus has structural validation only. A PLC-triggered POST or extraction of arbitrary HTTP fields requires additional implementation.

## Add a handwritten guard

To change a business range, trace [basic03](config/basic03.yaml) to [its iteration](src/app/get_value_guard_int.rs). Parse with `Input::intent` before range checks so malformed or expired commands remain errors. A false condition ends this round. Keep polling, shutdown and queue ownership in the runtime. For a new v1 kind, register the module in `app/mod.rs`, allow the kind in `config.rs` and dispatch in `runtime.rs`. v2 validates its own kinds. The [tutorial](USER_GUIDE.md) uses `teaching01` only in a copy.

Keep the same source and command identity across retries. Only the execution service can admit and dispatch a write through the PLC owner. A missing acknowledgement can leave an unknown outcome. Preserve the state for reconciliation. A protocol acknowledgement alone cannot establish business completion.

## Verification

From this directory, use the [locked build](BUILD.md) and its `field-flow` binary on PATH. These checks validate the supplied examples without starting a workflow.

```sh
field-flow config validate --config config/catalog-demo.yaml
field-flow config validate --config config/flow-json.yaml --flows-dir flows
```

For the graph, run `cargo test --locked --offline --features test-fixture --test flow_json -- --test-threads=1` with cached dependencies. For handwritten flows follow the [example matrix](examples/README.md). Check 0/1/100/101, idle, expired and duplicate commands, lost acknowledgements and restart. Use only isolated loopback targets. Dry runs can still perform GET and S7 reads.
