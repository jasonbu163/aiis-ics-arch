# Field Flow C# 代码索引

[English](CODE_INDEX.md) · [开发指南](DEVELOPMENT_GUIDE.zh-CN.md) · [工程说明](README.zh-CN.md)

## 配置

| 入口 | 职责 |
| --- | --- |
| [src/FieldFlow/Program.cs](src/FieldFlow/Program.cs) · [src/FieldFlow/Cli/Commands.cs](src/FieldFlow/Cli/Commands.cs) | 命令行与装配。 |
| [config/demo01.yaml](config/demo01.yaml) · [config/plcs/s7-a.json](config/plcs/s7-a.json) | 合成实例、流程与目标目录。 |
| [src/FieldFlow/Infrastructure/Configuration/ConfigLoader.cs](src/FieldFlow/Infrastructure/Configuration/ConfigLoader.cs) · [src/FieldFlow/Infrastructure/Configuration/StrictData.cs](src/FieldFlow/Infrastructure/Configuration/StrictData.cs) | 整份配置预检与严格字段类型。 |
| [src/FieldFlow/Infrastructure/Configuration/CatalogReader.cs](src/FieldFlow/Infrastructure/Configuration/CatalogReader.cs) · [src/FieldFlow/Domain/Configuration.cs](src/FieldFlow/Domain/Configuration.cs) | 手工 S7 目录与类型化配置。 |

## 运行

| 入口 | 职责 |
| --- | --- |
| [src/FieldFlow/Runtime/FlowRuntime.cs](src/FieldFlow/Runtime/FlowRuntime.cs) · [src/FieldFlow/App/Demo01.cs](src/FieldFlow/App/Demo01.cs) | 监督、停机与单轮业务。 |
| [src/FieldFlow/Infrastructure/Http/CommandFeed.cs](src/FieldFlow/Infrastructure/Http/CommandFeed.cs) · [src/FieldFlow/Domain/Command.cs](src/FieldFlow/Domain/Command.cs) | HTTP 输入、命令身份与时钟。 |
| [src/FieldFlow/Services/ExecutionService.cs](src/FieldFlow/Services/ExecutionService.cs) · [src/FieldFlow/Services/SendGate.cs](src/FieldFlow/Services/SendGate.cs) | 准入、派发与发送门禁。 |
| [src/FieldFlow/Infrastructure/S7/PlcOwner.cs](src/FieldFlow/Infrastructure/S7/PlcOwner.cs) · [src/FieldFlow/Infrastructure/S7/S7Session.cs](src/FieldFlow/Infrastructure/S7/S7Session.cs) · [src/FieldFlow/Infrastructure/S7/S7Frames.cs](src/FieldFlow/Infrastructure/S7/S7Frames.cs) | 队列、连接与 INT16 帧。 |
| [src/FieldFlow/Infrastructure/State/StateStore.cs](src/FieldFlow/Infrastructure/State/StateStore.cs) · [src/FieldFlow/Infrastructure/Logging/AuditLog.cs](src/FieldFlow/Infrastructure/Logging/AuditLog.cs) | SQLite 恢复与 JSONL 审计。 |

## 验证

| 入口 | 职责 |
| --- | --- |
| [src/FieldFlow/Properties/AssemblyInfo.cs](src/FieldFlow/Properties/AssemblyInfo.cs) | 向测试程序集开放内部成员。 |
| [tests/FieldFlow.Tests/ConfigurationTests.cs](tests/FieldFlow.Tests/ConfigurationTests.cs) · [tests/FieldFlow.Tests/InputTests.cs](tests/FieldFlow.Tests/InputTests.cs) | 配置与命令拒绝用例。 |
| [tests/FieldFlow.Tests/ProtocolTests.cs](tests/FieldFlow.Tests/ProtocolTests.cs) · [tests/FieldFlow.Tests/QueueTests.cs](tests/FieldFlow.Tests/QueueTests.cs) · [tests/FieldFlow.Tests/StateTests.cs](tests/FieldFlow.Tests/StateTests.cs) | 协议、队列与持久状态。 |
| [tests/FieldFlow.Tests/LoopbackTests.cs](tests/FieldFlow.Tests/LoopbackTests.cs) · [tests/FieldFlow.Fixture/Program.cs](tests/FieldFlow.Fixture/Program.cs) | 回环测试与独立夹具。 |
