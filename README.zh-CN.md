# AIIS ICS Architecture

[未发布变化](CHANGELOG.zh-CN.md) · [PW 部署组合](platform-world/deployment/README.zh-CN.md#部署组合) · [多平台交付设计与 SMA 试点](docs/multiplatform-build-and-delivery.zh-CN.md)

[Windows 单机运维入口 · Python + TS / JS](platform-world/deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

Python 提供计划、实绩、登记观测、能耗与质量结果接口。Python 在 `02791c4` 的基线为 238 项操作，计入 v3 探测和上报后为 240 项。默认 v2（512 点），确认目标就绪与来源登记后可显式选择 v3（1024 点）。 [PW API](contracts/pw-api-index.zh-CN.md) · [DAA](docs/acquisition-data-guide.zh-CN.md)

English version: [README.md](README.md)

AIIS ICS Architecture 是可复用工业信息系统架构的公开源码基线。仓库只保存框架代码和脱敏示例，不是客户项目，也不提交预构建运行产物。

## 仓库结构

```text
.
├── platform-world/
│   ├── backend-python/
│   ├── backend-csharp/
│   ├── frontend-javascript/
│   ├── frontend-typescript/
│   └── deployment/
├── automation-world/
│   ├── data-acquisition-agent/
│   ├── semantic-mapping-agent/
│   ├── device-simulator/
│   ├── console-ui/
│   ├── shared/
│   ├── field-flow-studio/
│   ├── field-flow-rust/
│   ├── field-flow-python/
│   ├── field-flow-csharp/
│   └── field-flow-cpp/
├── ai-world/
├── contracts/
├── docs/
└── plans/
```

- [Platform World（PW）](platform-world/README.zh-CN.md) 的新功能先在 [TypeScript 前端](platform-world/frontend-typescript/README.zh-CN.md) 与 Python 验证，再由 JS + C# 独立复现，同环境共用 MySQL 业务表。常规 TS 5191 和 JS 5190 开发入口默认指向 Python 8000。BE-020 r5 单独验收了本机 JS 5190 连接 C# 18108 的原生只读配置，未改变通用默认值。
- [Automation World（AW）](automation-world/README.zh-CN.md)维护采集、映射、设备模拟器、共享 UI 与库、Field Flow Studio 和各运行时。Rust、Python、C# 有源码工程，C++ 只有规划文档。
- [AI World（AIW）](ai-world/README.zh-CN.md)目前只有规划文档，Python 分析与流程方向见其 [PLAN](ai-world/PLAN.zh-CN.md)。

项目仓库使用锁定的源码版本，并按同一垂直模块约定增加自己的模块。本仓库不包含项目业务页面、PLC 点表、客户数据、真实地址、凭据或构建产物。

公共模块允许包含可复用领域 Model、Schema、Service、CRUD 与业务 API；已批准的 [energy 能源单价切片](platform-world/backend-python/app/energy/README.zh-CN.md) 属于公共能力。客户专属规则、页面、真实数据与资源仍归消费项目。

## 源码版本模型

`main` 是持续演进的 Core 开发线。大版本维护线使用字面分支，例如 `release/1.x.x`（未来使用
`release/2.x.x`、`release/3.x.x` 等），只能由该大版本单独获批的发布任务继续 fast-forward。每个精确
源码版本使用不可变的 annotated tag，例如 `v1.0.0`、`v1.2.1`、`v2.1.2`；tag 不由维护分支替代。源码
不复制到实体 `release/` 目录；源码定版也不代表已经创建托管 GitHub Release、构建产物、部署或具备
生产就绪性。发布这些 Git refs 必须由单独获批的 Human Owner 手工执行。

## 运行边界

三界的职责、流程实例与交换关系见[架构总图](ROADMAP.zh-CN.md#21-三界架构总图)。

```text
frontend-typescript / frontend-javascript -> FastAPI 业务 API -> 所属业务数据库
PLC 或 DS -> DAA -> 本机 SQLite -> PW 采集 API（默认 v2，可选 v3）
HTTP GET 来源 -> SMA 语义映射 -> HTTP POST 目标 API
Field Flow Studio -> 流程 JSON -> 所选 Field Flow 运行时（整流联验待进行）
```

[Device Simulator](automation-world/device-simulator/README.zh-CN.md)提供受支持的模拟工况。它能否接替某个 DAA 联调工况，按该工况独立验证。图中上报和投递的受控范围见[根 PLAN](PLAN.zh-CN.md#三界计划)。

当前源码合同包括 [PLC 事实 v2](contracts/published/http-api/plc-facts-v2/README.zh-CN.md) · [v3](contracts/published/http-api/plc-facts-v3/README.zh-CN.md)、[登记观测](contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md) · [登记能耗](contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)。[PLC 事实 v1 合同](contracts/published/http-api/plc-facts-v1/README.zh-CN.md)记录已退役的 provider 及其历史范围。[Automation World README](automation-world/README.zh-CN.md)汇总 DAA 的 macOS 受控上报、SMA 的专用 dev GET→POST 验收及 Field Flow 的待验事项。

后端 Registry 只发现声明了启用 manifest 的模块。Registry 负责暴露路由和 metadata，不负责创建数据表；表结构变化必须走显式迁移任务。Field Flow Studio 和各 Field Flow 运行时均为 AW 的独立工程。

TS 和 JS 前端均支持 route 和 locale 自动发现。[ARCH-FE-001 r3](plans/ARCH-FE-001-frontend-module-auto-assembly/spec.md) 已终验，确立了 manifest 驱动的路由、菜单和页面访问装配基线。打包后的数据库设置和 YAML 上传由 [CA-CONFIG-001](plans/CA-CONFIG-001-packaged-configuration-management/spec.md) 单独跟踪。

## 本地验证

从 [PW 部署说明的源码验证顺序](platform-world/deployment/README.zh-CN.md#顺序)进入 Python 与 JavaScript 检查，TS 检查见[前端验证与交付](platform-world/frontend-typescript/README.zh-CN.md#验证与交付)。AW 的验证与操作命令归各 [AW 工程入口](automation-world/README.zh-CN.md#独立工程与配置)。AIW 当前只有文档。

## 宿主机源码启动

Python + TS 参见[本地开发 5191 / 8000](platform-world/deployment/README.zh-CN.md#python-与-typescript)与[生产部署及独立 MySQL](platform-world/deployment/README.zh-CN.md#生产和独立现场)。Python + JS 联调参照 [PW 宿主机源码开发](platform-world/deployment/README.zh-CN.md#宿主机源码开发与-database-only)，使用 [Python 后端](platform-world/backend-python/README.zh-CN.md)与 [JavaScript 前端](platform-world/frontend-javascript/README.zh-CN.md)的源码入口。

## Docker 表面

[Docker Dev](platform-world/deployment/linux-dev.zh-CN.md) 支持 Python + TS 和 C# + JS，两套分时共用内置 MySQL。其他 Compose 入口和环境文件见 [PW 部署说明](platform-world/deployment/README.zh-CN.md)。

## 治理入口

修改前阅读 [AGENTS.md](AGENTS.md)。[根 PLAN](PLAN.zh-CN.md)汇总跨界工作，[ROADMAP](ROADMAP.zh-CN.md)记录职责与路线，[CHANGELOG](CHANGELOG.zh-CN.md)记录源码版本。[contracts/](contracts/README.zh-CN.md)索引共享契约，[docs/](docs/README.zh-CN.md)索引长期文档。仓库保留 MIT [LICENSE](LICENSE) 及其中声明的 ownership，发布权限依独立审批。

## 单机部署

Python + TS 按环境选择[源码生产部署](platform-world/deployment/python-typescript/README.zh-CN.md#生产部署)、[独立交付](platform-world/deployment/standalone/python-typescript/README.zh-CN.md)和[运行排障](platform-world/docs/python-typescript-operations.zh-CN.md)。Python + JS 保留[生产兼容部署](platform-world/deployment/python-javascript/README.zh-CN.md)入口。具体版本须在目标主机核验。

[C# 后端](platform-world/backend-csharp/README.zh-CN.md)区分共享开发、本机原生只读和包外配置入口，缺表时不执行 DDL。隔离候选登记了 54 组、240 项公开操作，其中 51 项 Integration。[BE-028 r6 QA2](platform-world/plans/ARCH-BE-028-csharp-full-api-parity/checklist.md) 发现 PW145、PW146 缺参和配置缺失时错误返回顺序不同，全量一致性未通过。

## Automation World

运行原理与操作入口见 [AW 工程文档](automation-world/docs/README.zh-CN.md)，Studio 与各运行时见 [Field Flow 用户手册](automation-world/docs/field-flow-user-guide.zh-CN.md)，当前验证和验收见 [AW 计划](automation-world/PLAN.zh-CN.md)。
