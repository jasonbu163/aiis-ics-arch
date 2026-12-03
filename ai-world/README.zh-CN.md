# AI World（AIW，魔界）

[English](README.md)

[AIW PLAN](PLAN.zh-CN.md) · [文档索引](docs/README.zh-CN.md) · [任务目录](plans/README.zh-CN.md)

AIW 是 AIIS ICS Architecture 中面向工业场景的智能能力域，规划承接模型接入、检索、分析、推理与建议。**当前处于规划阶段，开发待启动。** 本目录现有规划文档。

## 三界协作

- PW（Platform World）负责业务数据、规则与授权，在授权范围内提供分析数据，并按业务规则决定如何采纳 AIW 的结果。
- AW（Automation World）负责采集、现场事实与现场执行。AIW 可通过 PW 或获授权的只读接口使用现场事实。涉及现场动作时，由 AW 核对授权和设备条件后执行。
- AIW 负责分析请求及其结果。三界通过版本化契约传递输入与结果，由契约约定访问权限和数据范围。 [契约中枢](../contracts/README.zh-CN.md) · [分析与反馈设计背景](../docs/AIIS_Three_Worlds_Background_Notes_v0.1.md#bg-04)

## 规划中的工程目录

| 路径 | 规划用途 |
| --- | --- |
| `backend-python/` | 用 Python 承载模型接入、检索、分析和结果处理，需要提供 HTTP 服务时采用 FastAPI。 |
| `workflows/` | AIW 自有的数据准备、推理与结果处理流程，包括纯 HTTP 流程。 |
| `deployment/` | AIW 服务及按需启用的流程运行时部署配置。 |

有流程编排需求时，AIW 可按需部署兼容的 Field Flow（FF）运行时实例。运行时工程由 AW 维护，流程定义和部署绑定由 AIW 管理，采用前按选定的运行时版本验证流程 JSON 与所用节点。 [Field Flow 用户手册](../automation-world/docs/field-flow-user-guide.zh-CN.md)

建议从一条只读分析试点起步，使用脱敏样本或获授权的数据，核对输入来源、输出结果与失败行为。具体用例、模型、存储和部署方式在立项时确定。 [全仓发展路线](../ROADMAP.zh-CN.md#aiw-start)
