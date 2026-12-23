# Field Flow Python 开发指南

[English](DEVELOPMENT_GUIDE.md) · [工程说明](README.zh-CN.md) · [代码索引](CODE_INDEX.zh-CN.md)

## 跟踪一个轮次

这个独立 Python 工程适合验证 S7 INT 流程原型。`__main__.py` 调用 `cli.py`，`config.py` 校验 YAML v1。`Runtime._flow` 管理循环并选择异步 `once` 函数。从[三个案例](examples/README.zh-CN.md)开始。

| 配置 | 业务规则 | 观察点 |
| --- | --- | --- |
| [loopback.yaml](config/loopback.yaml) | `demo01` 依次执行 GET、`parse_input`，有意图才调用 `Execution.apply`。 | 合法空闲响应不产生执行意图。 |
| [basic02.yaml](config/basic02.yaml) | `plc_guard_get_int` 在 GET 前通过 `owner.read` 读取目标。 | 非负值跳过 GET，读取失败不能用零代替。 |
| [basic03.yaml](config/basic03.yaml) | `get_value_guard_int` 判断已解析的值。 | 1 和 100 放行，0 和 101 返回 `guard_false`。 |

## 将 DB 需求带入原型

DS/DAA 导出的点表可用于核对需求。Python 读取自己的 YAML v1，没有 `.db`、`.udt`、`aiis.plc_points`、`ff.plc` 或 `aiis.flow` 加载器。按已复核的非优化 DB 核实 `target.plc_id`、`db_number`、`db_size_bytes`、`byte_offset` 和 `type: INT`。每个目标占两字节。含 778 个叶子的 DB 不会自动生成 778 条流程。测试设计前先列明未支持的类型和所需 HTTP 响应转换。

## 实现新条件

1. 在 `src/field_flow/app/` 沿用相应 `once` 签名。业务筛选前保留 `parse_input` 的命令身份、时效和 INT 范围校验。禁止把任意 GET 响应直接传给驱动。
2. 行为确有差异时再新增 kind。同步修改 `config.py` 白名单、`runtime.py` 显式导入和派发，再配套 YAML 示例。需要 `owner` 的方法须显式传入。隔离副本接线见 [teaching01 练习](USER_GUIDE.zh-CN.md)。
3. 调度留在 `once` 外。获准意图经 `Execution.apply` 和既有单 PLC 队列执行。重启后保留命令 ID 和未知结果。S7 应答不能证明 PLC 程序已接收业务任务。

## 验证改动

在本目录使用 CPython 3.11 和锁定依赖，运行 `uv run --locked --python 3.11 --no-python-downloads python -m pytest tests/unit`。新增条件时在[案例测试](tests/test_basic_examples.py)中断言 GET、读写次数和状态变化。按案例手册使用私有合成状态和本机夹具，dry run 仍会访问夹具。将过期、重复、身份冲突与合法条件不成立分别验证。
