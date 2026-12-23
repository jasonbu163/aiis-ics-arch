# Field Flow C# 开发指南

[English](DEVELOPMENT_GUIDE.md) · [工程说明](README.zh-CN.md) · [代码索引](CODE_INDEX.zh-CN.md)

本工程是独立 .NET 控制台程序。SDK 10.0.403、锁定还原、目标平台产物和隔离夹具见[构建说明](BUILD.zh-CN.md)。macOS 开发自检无法证明 Windows 10 Enterprise LTSC 2021 x64 已验证。

## 从 YAML 跟踪到 S7 目标

1. 从 [demo01.yaml](config/demo01.yaml) 的 `plc_files` 找到 [s7-a.json](config/plcs/s7-a.json)。`ConfigLoader.Load` 读取 YAML v2，`CatalogReader.Read` 校验 `ff.plc` v1。核实 `plc_runtime.device_id`、流程 `device_ids` 与 `target.device_id` 对应 `s7_a`，`target.point_id` 指向 `value`。
2. 读取器要求 `source.kind=manual`、S7 和 `int16`。DS/DAA 的 `aiis.plc_points`、TIA 文件、Rust 模拟器来源声明、`read_points` 及 FFS 流程图均不在当前合同中。混合 DB 先对照已复核布局确认标准 DB 号、大小与 INT 字节偏移，列出未支持的叶子。不得把外部文件改标为手工来源来绕过校验。
3. `FlowRuntime` 调用 `Demo01.OnceAsync`。`CommandFeed.GetAsync` 校验 `schema_version`、`source_id`、`ready`、`command_id`、`value`、`issued_at_ms` 和 `expires_at_ms`。合法空闲响应返回 null。新增业务条件时在空闲分支之后、`ExecutionService.ApplyAsync` 之前检查已解析命令。
4. 服务检查时钟和发送门禁，经 `StateStore` 登记身份后进入 PLC 队列。dry run 会读点。执行模式须先持久化派发状态才可发送。重启时未决 `in_flight` 转为 `unknown`，冲突写入前先核对原结果。

## 扩展与验证

仅 `demo01` 通过校验且由运行时直接调用。新增 kind 除业务方法外，还需核对配置校验、领域表示和运行时分派。会话、SQL 和重试留在 `OnceAsync` 之外。通用 POST、多字段写入及其他 PLC 类型需另行实现。

按 BUILD 使用同一套目标参数执行还原、构建和 `dotnet test`。在复制后的产物中用 `config validate --config` 加示例路径校验。隔离回环时对照 `state inspect`、审计和夹具报告。分测错误来源、空闲、过期、重复、应答丢失和重启。协议成功本身无法证明业务验收。
