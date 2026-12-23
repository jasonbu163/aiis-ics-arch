# Field Flow C# development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

This is an independent .NET console project. Follow [BUILD](BUILD.md) for SDK 10.0.403, locked restore, target-specific output and the isolated fixture. The macOS development checks do not establish Windows 10 Enterprise LTSC 2021 x64 readiness.

## Trace a target from YAML to S7

1. In [demo01.yaml](config/demo01.yaml), follow `plc_files` to [s7-a.json](config/plcs/s7-a.json). `ConfigLoader.Load` reads YAML v2 and `CatalogReader.Read` validates `ff.plc` v1. Match `plc_runtime.device_id`, the flow's `device_ids` and `target.device_id` to `s7_a`. Resolve `target.point_id` to `value`.
2. The reader requires `source.kind=manual`, S7 and `int16`. DS/DAA `aiis.plc_points`, TIA files, Rust's device-simulator provenance, `read_points` and FFS graphs are outside this contract. For a mixed DB, first reconcile the standard DB number, size and INT byte offset with the reviewed layout. Record unsupported leaves. Never relabel a foreign file as manual to bypass validation.
3. `FlowRuntime` calls `Demo01.OnceAsync`. `CommandFeed.GetAsync` validates `schema_version`, `source_id`, `ready`, `command_id`, `value`, `issued_at_ms` and `expires_at_ms`. A valid idle response returns null. For a new business guard, check the parsed command after the idle branch and before `ExecutionService.ApplyAsync`.
4. The service checks the clock and gate, admits the identity through `StateStore` and enters the PLC owner's queue. Dry run performs a read. Execution requires a durable dispatch transition before sending. On restart an unresolved `in_flight` becomes `unknown`. Reconcile before any conflicting write.

## Extend and verify

Only `demo01` is accepted and dispatched directly. A second kind needs changes to configuration validation, domain representation and runtime dispatch as well as its app method. Keep session handling, SQL and retries out of `OnceAsync`. General POST, multi-field writes and additional PLC types require separate support.

Run the restore, build and `dotnet test` steps in BUILD with identical target properties. From the copied output, run `config validate --config` with the sample path. For the isolated loopback case compare `state inspect`, audit and the fixture report. Test bad source, idle, expired, duplicate, missing acknowledgement and restart separately. Runtime protocol success alone does not establish business acceptance.
