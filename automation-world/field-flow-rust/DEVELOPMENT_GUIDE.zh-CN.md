# Field Flow Rust 开发指南

[English](DEVELOPMENT_GUIDE.md) · [工程说明](README.zh-CN.md) · [代码索引](CODE_INDEX.zh-CN.md)

## 选择执行路径

先读 `src/commands.rs`。扩展前按输入选择下列路径。手写命令处理器和只读图示例都使用 `demo01` 这个名称，执行效果不同。

| 输入 | 选择与执行 | 可观察结果 |
| --- | --- | --- |
| [YAML v1](config/loopback.yaml) | `config.rs` → `Runtime::launch_handwritten` → 一次 `app/*::iteration` | `demo01` 校验 GET 命令。`plc_guard_get_int` 先读目标。`get_value_guard_int` 只放行 1–100。获准写入均走 `Execution::apply`。 |
| [含目录的 YAML v2](config/catalog-demo.yaml) | `config/runtime_v2.rs` 相对 YAML 解析 `plc_files`，逐份校验 [ff.plc](config/plcs/README.zh-CN.md)。 | `read_points` 依序读取设备与点位组合。`demo01` 按 ID 解析目标，再进入既有执行路径。 |
| [含 flow_files 的 YAML v2](config/flow-json.yaml) | `config/flow_json.rs` 校验[流程图](flows/demo01.json)与 HTTP 绑定。`--flows-dir` 相对工作目录解析。 | 一次 GET、一次 `ready` 布尔比较、两个结束分支。检查 `flow_json_round`。图本身不发 PLC 命令。 |

## 从点表定位运行目标

加载器不接收 DS/DAA 的 `aiis.plc_points` v1 或 FFS 的 `ffs.local_tia`。用已核对的标准非优化 DB 号、分配字节数和 INT 字节偏移复核手工 `ff.plc` 条目，再在该文件中解析 `device_id` 和 `point_id`。不能按数组序号推算偏移，也不能直接照搬模拟器监听地址作为客户端目标。

混合 DB 的 S7 目录只接收 `int16`，停用条目也参与校验。明确列出未支持的 BOOL、REAL、STRING。业务依赖其中任一类型时，先列出编解码、校验和测试缺口。Modbus 仅做结构校验。PLC 触发 POST、任意 HTTP 字段提取均需额外实现。

## 扩展手写条件

修改业务范围时，从 [basic03](config/basic03.yaml) 跟到[单轮实现](src/app/get_value_guard_int.rs)。先经 `Input::intent` 解析，再判断范围，这样格式错误或过期命令仍然报错。条件不成立只结束本轮。轮询、停机与队列归运行时。新增 v1 kind 要在 `app/mod.rs` 注册模块、`config.rs` 允许该类型、`runtime.rs` 增加分派。v2 单独校验 kind。[教程](USER_GUIDE.zh-CN.md)中的 `teaching01` 只在副本接线。

重试核对时保留原来源和命令身份。写入只经执行服务准入并交给 PLC owner。缺少应答可能导致结果未知，保留状态供核查。协议应答本身无法证明业务完成。

## 验证

在本目录按[锁定构建说明](BUILD.zh-CN.md)准备 PATH 中的 `field-flow`。以下命令仅校验示例，不启动流程。

```sh
field-flow config validate --config config/catalog-demo.yaml
field-flow config validate --config config/flow-json.yaml --flows-dir flows
```

图测试在依赖已缓存时运行 `cargo test --locked --offline --features test-fixture --test flow_json -- --test-threads=1`。手写流程按[案例矩阵](examples/README.zh-CN.md)验证。检查 0/1/100/101、空闲、过期、重复命令、应答丢失及重启。只用隔离回环目标。dry run 仍可能发送 GET 和读取 S7。
