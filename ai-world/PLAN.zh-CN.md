# AI World 计划

[English](PLAN.md) · [AIW README](README.zh-CN.md) · [文档索引](docs/README.zh-CN.md) · [任务目录](plans/README.zh-CN.md)

AIW 处于规划阶段，当前目录只有文档。跨界背景见[路线的启动条件](../ROADMAP.zh-CN.md#aiw-start)。

## 首个只读分析试点

1. 明确用例、结果复核人和评价口径。识别输入的归属，使用脱敏样本或获授权用于该目的的数据。
2. 追溯输入来源，记录结果，并用可复现的案例核对失败行为，覆盖输入不可用或未经授权的情况。
3. 按用例确定 Python 模型接入、检索、分析与结果处理范围。需要 HTTP 服务时采用 FastAPI。用例和获准数据范围确定后，再选择具体模型、存储和部署形态。
4. 需要编排时，AIW 管理自身的流程定义与部署绑定，包括纯 HTTP 流程。按需选用兼容的 Field Flow 运行时，并按目标版本核对流程 JSON 和节点。

PW 负责业务数据、权限与决策，AW 负责现场事实、现场检查与执行，AIW 负责分析与建议。经批准的接口和数据访问边界归对应的[共享契约](../contracts/README.zh-CN.md)。

## 工作状态

任务范围和实际角色记录形成后，登记到 [AIW 任务目录](plans/README.zh-CN.md)。跨界工作和架构历史归[根 PLAN](../PLAN.zh-CN.md)。
