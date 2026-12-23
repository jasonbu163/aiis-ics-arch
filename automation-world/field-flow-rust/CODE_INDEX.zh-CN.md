# Field Flow Rust 代码索引

[English](CODE_INDEX.md) · [开发指南](DEVELOPMENT_GUIDE.zh-CN.md) · [工程说明](README.zh-CN.md)

## 启动与配置

| 入口 | 职责 |
| --- | --- |
| [src/main.rs](src/main.rs) · [src/lib.rs](src/lib.rs) · [src/commands.rs](src/commands.rs) | 命令行、私有驱动入口、双语帮助与装配。 |
| [src/config.rs](src/config.rs) · [src/domain.rs](src/domain.rs) | YAML v1 校验、命令时效、资源身份和 INT 边界。 |
| [src/config/runtime_v2.rs](src/config/runtime_v2.rs) · [src/config/catalog.rs](src/config/catalog.rs) | YAML v2 路由、ff.plc 有界解析、能力判断与冻结摘要。 |
| [config/README.zh-CN.md](config/README.zh-CN.md) · [config/catalog-demo.yaml](config/catalog-demo.yaml) · [config/plcs/README.zh-CN.md](config/plcs/README.zh-CN.md) | YAML 示例、多设备引用与目录字段。 |

## 业务与监督

| 入口 | 职责 |
| --- | --- |
| [src/app/mod.rs](src/app/mod.rs) · [src/app/demo01.rs](src/app/demo01.rs) | 显式模块与 GET → 意图校验 → 执行。 |
| [src/app/plc_guard_get_int.rs](src/app/plc_guard_get_int.rs) · [src/app/get_value_guard_int.rs](src/app/get_value_guard_int.rs) · [examples/README.zh-CN.md](examples/README.zh-CN.md) | GET 前读点、值域条件与运行案例。 |
| [src/app/read_points.rs](src/app/read_points.rs) · [src/services/devices.rs](src/services/devices.rs) | 按流程设备范围顺序读取，遇错结束本轮。 |
| [src/runtime.rs](src/runtime.rs) · [src/runtime/catalog.rs](src/runtime/catalog.rs) | 手写分派、单 PLC FIFO 监督、v2 读取、JSON 轮次与停机。 |
| [src/services/mod.rs](src/services/mod.rs) · [src/services/execution.rs](src/services/execution.rs) | 服务入口、写入准入、应答核对与未知结果。 |

## 传输与状态

| 入口 | 职责 |
| --- | --- |
| [src/infrastructure/mod.rs](src/infrastructure/mod.rs) · [src/infrastructure/http.rs](src/infrastructure/http.rs) | 适配器入口与不重试、不走代理、不跟随重定向的有界 GET。 |
| [src/driver_process.rs](src/driver_process.rs) · [src/infrastructure/s7_int_pdu.rs](src/infrastructure/s7_int_pdu.rs) | 私有驱动 IPC 与单项两字节 S7 请求应答编解码。 |
| [src/infrastructure/state.rs](src/infrastructure/state.rs) · [src/infrastructure/audit.rs](src/infrastructure/audit.rs) · [src/infrastructure/posix.rs](src/infrastructure/posix.rs) | SQLite 串行处理、同步 JSONL 审计、锁、磁盘和启动门禁。 |

## 夹具与回归

| 入口 | 职责 |
| --- | --- |
| [src/bin/ff-fixture.rs](src/bin/ff-fixture.rs) · [src/fixture.rs](src/fixture.rs) · [src/fixture/catalog_demo.rs](src/fixture/catalog_demo.rs) | 测试特性下的回环 CLI、HTTP/TPKT 代理与双 PLC 追踪。 |
| [tests/cli_contract.rs](tests/cli_contract.rs) · [tests/basic_examples.rs](tests/basic_examples.rs) · [tests/support/mod.rs](tests/support/mod.rs) | CLI 和配置、案例计数、进程与状态辅助。 |
| [tests/s7_int_pdu.rs](tests/s7_int_pdu.rs) · [tests/ack_rejection_matrix.rs](tests/ack_rejection_matrix.rs) · [tests/confirmed_audit.rs](tests/confirmed_audit.rs) | 编解码向量、非法 S7 应答和确认后审计失败。 |
| [tests/local_protocol.rs](tests/local_protocol.rs) · [tests/process_lifecycle.rs](tests/process_lifecycle.rs) · [tests/runtime_regressions.rs](tests/runtime_regressions.rs) · [tests/remaining_matrix.rs](tests/remaining_matrix.rs) | 协议恢复、驱动回收、FIFO 截止时间、过期和容量限制。 |
| [tests/plc_catalog.rs](tests/plc_catalog.rs) · [tests/modbus_catalog.rs](tests/modbus_catalog.rs) · [tests/catalog_compatibility.rs](tests/catalog_compatibility.rs) | 目录预检、未支持的传输与旧状态兼容。 |
| [tests/multi_plc.rs](tests/multi_plc.rs) · [tests/catalog_support/mod.rs](tests/catalog_support/mod.rs) | 多设备 CLI 证据、身份与资源归属。 |

## FF-006 只读 JSON 流程

| 入口 | 职责 |
| --- | --- |
| [src/config/flow_json.rs](src/config/flow_json.rs) · [src/app/flow_json.rs](src/app/flow_json.rs) | 四节点校验、冻结绑定与单轮布尔比较。 |
| [config/flow-json.yaml](config/flow-json.yaml) · [flows/demo01.json](flows/demo01.json) | 显式选择的纯 HTTP 图。 |
| [tests/flow_json.rs](tests/flow_json.rs) · [tests/flow_json_support/mod.rs](tests/flow_json_support/mod.rs) | CLI 恢复、版本冻结及与手写流共存。 |
| [BUILD.zh-CN.md](BUILD.zh-CN.md) · [USER_GUIDE.zh-CN.md](USER_GUIDE.zh-CN.md) | 原生依赖、命令与仅供教学的 teaching01。 |
