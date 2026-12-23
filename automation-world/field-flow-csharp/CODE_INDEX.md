# Field Flow C# code index

[简体中文](CODE_INDEX.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [README](README.md)

## Configuration

| Entry | Responsibility |
| --- | --- |
| [src/FieldFlow/Program.cs](src/FieldFlow/Program.cs) · [src/FieldFlow/Cli/Commands.cs](src/FieldFlow/Cli/Commands.cs) | CLI and composition. |
| [config/demo01.yaml](config/demo01.yaml) · [config/plcs/s7-a.json](config/plcs/s7-a.json) | Synthetic instance, flow and target catalog. |
| [src/FieldFlow/Infrastructure/Configuration/ConfigLoader.cs](src/FieldFlow/Infrastructure/Configuration/ConfigLoader.cs) · [src/FieldFlow/Infrastructure/Configuration/StrictData.cs](src/FieldFlow/Infrastructure/Configuration/StrictData.cs) | Whole configuration preflight and strict field types. |
| [src/FieldFlow/Infrastructure/Configuration/CatalogReader.cs](src/FieldFlow/Infrastructure/Configuration/CatalogReader.cs) · [src/FieldFlow/Domain/Configuration.cs](src/FieldFlow/Domain/Configuration.cs) | Manual S7 catalog and typed configuration. |

## Runtime

| Entry | Responsibility |
| --- | --- |
| [src/FieldFlow/Runtime/FlowRuntime.cs](src/FieldFlow/Runtime/FlowRuntime.cs) · [src/FieldFlow/App/Demo01.cs](src/FieldFlow/App/Demo01.cs) | Supervision, shutdown and one business iteration. |
| [src/FieldFlow/Infrastructure/Http/CommandFeed.cs](src/FieldFlow/Infrastructure/Http/CommandFeed.cs) · [src/FieldFlow/Domain/Command.cs](src/FieldFlow/Domain/Command.cs) | HTTP input, command identity and clock. |
| [src/FieldFlow/Services/ExecutionService.cs](src/FieldFlow/Services/ExecutionService.cs) · [src/FieldFlow/Services/SendGate.cs](src/FieldFlow/Services/SendGate.cs) | Admission, dispatch and send gate. |
| [src/FieldFlow/Infrastructure/S7/PlcOwner.cs](src/FieldFlow/Infrastructure/S7/PlcOwner.cs) · [src/FieldFlow/Infrastructure/S7/S7Session.cs](src/FieldFlow/Infrastructure/S7/S7Session.cs) · [src/FieldFlow/Infrastructure/S7/S7Frames.cs](src/FieldFlow/Infrastructure/S7/S7Frames.cs) | Queue, connection and INT16 frames. |
| [src/FieldFlow/Infrastructure/State/StateStore.cs](src/FieldFlow/Infrastructure/State/StateStore.cs) · [src/FieldFlow/Infrastructure/Logging/AuditLog.cs](src/FieldFlow/Infrastructure/Logging/AuditLog.cs) | SQLite recovery and JSONL audit. |

## Verification

| Entry | Responsibility |
| --- | --- |
| [src/FieldFlow/Properties/AssemblyInfo.cs](src/FieldFlow/Properties/AssemblyInfo.cs) | Internal access granted to the test assembly. |
| [tests/FieldFlow.Tests/ConfigurationTests.cs](tests/FieldFlow.Tests/ConfigurationTests.cs) · [tests/FieldFlow.Tests/InputTests.cs](tests/FieldFlow.Tests/InputTests.cs) | Configuration and feed rejection cases. |
| [tests/FieldFlow.Tests/ProtocolTests.cs](tests/FieldFlow.Tests/ProtocolTests.cs) · [tests/FieldFlow.Tests/QueueTests.cs](tests/FieldFlow.Tests/QueueTests.cs) · [tests/FieldFlow.Tests/StateTests.cs](tests/FieldFlow.Tests/StateTests.cs) | Protocol, queue and durable state. |
| [tests/FieldFlow.Tests/LoopbackTests.cs](tests/FieldFlow.Tests/LoopbackTests.cs) · [tests/FieldFlow.Fixture/Program.cs](tests/FieldFlow.Fixture/Program.cs) | Loopback tests and independent fixture. |
