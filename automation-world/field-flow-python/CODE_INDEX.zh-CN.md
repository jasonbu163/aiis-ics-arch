# Field Flow Python 代码索引

[English](CODE_INDEX.md) · [开发指南](DEVELOPMENT_GUIDE.zh-CN.md) · [工程说明](README.zh-CN.md)

## 入口与配置

| 入口 | 职责 |
| --- | --- |
| [src/field_flow/__init__.py](src/field_flow/__init__.py) · [src/field_flow/__main__.py](src/field_flow/__main__.py) · [src/field_flow/cli.py](src/field_flow/cli.py) | 导入边界、模块入口、命令行与装配。 |
| [src/field_flow/config.py](src/field_flow/config.py) · [src/field_flow/domain.py](src/field_flow/domain.py) | YAML v1 白名单、严格命令解析、时效与物理身份。 |
| [config/README.zh-CN.md](config/README.zh-CN.md) · [config/loopback.yaml](config/loopback.yaml) · [config/basic02.yaml](config/basic02.yaml) · [config/basic03.yaml](config/basic03.yaml) | 目标结构与三个独立示例。 |

## 业务与监督

| 入口 | 职责 |
| --- | --- |
| [src/field_flow/app/__init__.py](src/field_flow/app/__init__.py) · [src/field_flow/app/demo01.py](src/field_flow/app/demo01.py) | 业务命名空间与单轮 GET 类型校验。 |
| [src/field_flow/app/plc_guard_get_int.py](src/field_flow/app/plc_guard_get_int.py) · [src/field_flow/app/get_value_guard_int.py](src/field_flow/app/get_value_guard_int.py) | GET 前读点和取值范围条件。 |
| [src/field_flow/runtime.py](src/field_flow/runtime.py) · [src/field_flow/owner.py](src/field_flow/owner.py) | 显式分派、单 PLC owner、FIFO 队列与停机截止时间。 |
| [src/field_flow/services/__init__.py](src/field_flow/services/__init__.py) · [src/field_flow/services/execution.py](src/field_flow/services/execution.py) | 命令准入、应答确认与保守失败处理。 |

## 传输与状态

| 入口 | 职责 |
| --- | --- |
| [src/field_flow/infrastructure/__init__.py](src/field_flow/infrastructure/__init__.py) · [src/field_flow/infrastructure/http.py](src/field_flow/infrastructure/http.py) | 适配器边界与禁用重定向和环境代理的有界客户端。 |
| [src/field_flow/driver_process.py](src/field_flow/driver_process.py) · [src/field_flow/infrastructure/s7_int_pdu.py](src/field_flow/infrastructure/s7_int_pdu.py) | 驱动子进程、私有 IPC 与 S7 INT 应答匹配。 |
| [src/field_flow/infrastructure/state.py](src/field_flow/infrastructure/state.py) · [src/field_flow/infrastructure/audit.py](src/field_flow/infrastructure/audit.py) | 实例锁、SQLite 归属、JSONL 轮转、同步与失败反馈。 |

## 夹具与回归

| 入口 | 职责 |
| --- | --- |
| [tests/__init__.py](tests/__init__.py) · [tests/unit/__init__.py](tests/unit/__init__.py) · [tests/unit/test_cli_config.py](tests/unit/test_cli_config.py) · [tests/unit/test_s7_int_pdu.py](tests/unit/test_s7_int_pdu.py) | 本地测试包、CLI 副作用、配置和报文向量。 |
| [tests/fixtures/__init__.py](tests/fixtures/__init__.py) · [tests/fixtures/__main__.py](tests/fixtures/__main__.py) · [tests/fixtures/runtime.py](tests/fixtures/runtime.py) · [tests/fixtures/support.py](tests/fixtures/support.py) | 回环夹具命令、HTTP/S7 故障注入、状态与报告。 |
| [tests/fixtures/cli_smoke.py](tests/fixtures/cli_smoke.py) · [tests/fixtures/processes.py](tests/fixtures/processes.py) | 命令生命周期、崩溃恢复与子进程清理。 |
| [tests/fixtures/public_api.py](tests/fixtures/public_api.py) · [tests/python_api_preflight.py](tests/python_api_preflight.py) | 历史公开 API 预检，独立于单元测试。 |
| [tests/test_local_protocol.py](tests/test_local_protocol.py) · [tests/test_matched_ack_gate.py](tests/test_matched_ack_gate.py) · [tests/test_basic_examples.py](tests/test_basic_examples.py) | 协议矩阵、匹配应答和业务条件效果。 |
| [examples/README.zh-CN.md](examples/README.zh-CN.md) · [USER_GUIDE.zh-CN.md](USER_GUIDE.zh-CN.md) | 本机命令与仅供教学的 teaching01 接线。 |
