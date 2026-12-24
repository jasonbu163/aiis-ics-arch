# AIIS ICS Architecture 发展路线

<a id="快照后的变化--2026-12-22"></a>

## 快照后的变化 · 2026-12-24

Python 提供计划、实绩、登记观测、能耗与质量结果接口。Python 在 `02791c4` 的基线为 238 项操作，计入 v3 探测和上报后为 240 项。默认 v2（512 点），确认目标就绪与来源登记后可显式选择 v3（1024 点）。 已验收结构化质量结果、手工新增与旧检验退役（ARCH-QUALITY-001/002），以及动态单价、按任务汇总用量和沿用原路径的分组优先表计上报（ARCH-ENERGY-001–010）。后续已验收外部单价接口、同类能源多表同图、前端回归测试及字段提示与操作手册（ARCH-ENERGY-011–014）。

**PW 开发。** TS 5191 和 JS 5190 默认接 Python 8000。BE-020 r5 验收的是早期本机只读配置。BE-025 r8 已验收本机换版及 JS 5190 → C# 18108 → dev MySQL 3307 的 API 接通。日常模式按原权限读写，本次未在 dev 试写或核验持久化。BE-028 r6 QA2 因 PW145、PW146 差异失败，仍暂停。全量一致性和生产切换均未验证。[PW 进度](platform-world/PLAN.zh-CN.md)

ARCH-PLC-003 r1 仅验收 A/B 导入识别，保留 QA1、QA3 失败与全范围 QA4 阻塞。ARCH-PLC-004 r1 C0 已验收，r2 C1–C3 独立 QA 通过，待终验，真实迁移另审，D 未纳入。

**AW。** FFS 编辑流程，FF 执行流程，旧 CA 直库入口仅供兼容参考。FF-006 r1 的 Rust 流程 JSON 接入通过 QA2，待终验。FF-007 的 FFS 导出、Rust S7 执行和回导联验仍是草案。DAA-010 r8 已验收 Mac 受控上报到 dev，SMA-012 r1 已验收隔离 macOS 回环环境的自启。[SMA-001 r3](automation-world/semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) 在专用 dev 通过 GET 读取数据，再 POST 实绩（upsert），后端通过 `planSync` 同步同号计划。另有专用 dev 手测，抽查了同一样本从 DS 经 DAA、SMA 到后端回读的链路。长稳运行、Windows 原生、真实设备及现场运行仍待验证。[AW 进度](automation-world/PLAN.zh-CN.md)

**[部署](platform-world/deployment/README.zh-CN.md)。** BE-017 r2 A 已验收 Windows x64 交叉发布与验包，BE-021 r3 A+B 已验收 Linux ARM64 容器隔离演练。PW-003 r2 仅终验 AC01 文档、模板和静态检查。Mac 隔离演练覆盖 Python + TS 源码部署（PW-005 r3 A+B）及 Python + TS、Python + JS 统一运维（PW-006 r2 A+B）。PW-006 r3 C 的两组 C# 实测仍缺便携 PowerShell、应用镜像、Python 维护镜像及同批清单。Windows 实机和现场另验。旧镜像须按入口逐项核验加载器的绝对路径限制，Python + TS 源码部署按已验证流程只读挂载 Linux 卷。

**[交付](docs/multiplatform-build-and-delivery.zh-CN.md)。** REL-002 已验收设计，REL-003 仅验收 A 段 SMA 本地手动触发工作流。截至 2026-12-24，PW/AW 统一打包与推送 tag 生成 Release 草稿归 REL-006 r1，仅 A 段本地实现及离线检查获批。托管自动化未启用，托管执行、公开发布和目标部署分别需要独立批准与证据。

English version: [ROADMAP.md](ROADMAP.md)

## 1. 定位与当前基线

本路线描述 Platform World（PW）、Automation World（AW）和 AI World（AIW）的职责与能力阶段。

| 目录 | 源码与规划状态 |
| --- | --- |
| [platform-world/](platform-world/README.zh-CN.md) | Vue 双前端（TS、JS）、Python 与 C# 后端、部署配置。|
| [automation-world/](automation-world/README.zh-CN.md) | DAA、SMA、Device Simulator、共享 Console UI、Field Flow Studio 和 Rust、Python、C# Field Flow 运行时工程。C++ 有规划文档。 |
| [ai-world/](ai-world/README.zh-CN.md) | AIW 规划文档。规划中的 Python 分析服务和流程待启动开发。 |
| [contracts/](contracts/README.zh-CN.md) | 三界及独立应用之间共享的版本化契约入口。 |

第 2.2 节记录 2026-11-05 的能力快照。后续实现、开发环境采用和现场验证进度以各自的计划和任务记录为准。 [全仓 PLAN](PLAN.zh-CN.md) · [PW PLAN](platform-world/PLAN.zh-CN.md) · [AW PLAN](automation-world/PLAN.zh-CN.md) · [AIW PLAN](ai-world/PLAN.zh-CN.md)

| 文档 | 职责 |
| --- | --- |
| [README.zh-CN.md](README.zh-CN.md) | 当前项目身份、源码结构与运行入口 |
| 本 ROADMAP pair | 长期职责、阶段、依赖与完成门槛 |
| [PLAN.zh-CN.md](PLAN.zh-CN.md) | 当前任务状态、证据摘要与下一 gate |
| [ARCH-MULTI-001 r2](plans/ARCH-MULTI-001-versioned-stack-roadmap/spec.md) | 原路线文档批准范围；保留 r1 历史 |
| [AW 白皮书](docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md) / [详细原理](docs/AIIS_AW_Runtime_Design.md) | ARCH-AW-002 r2 修订的角色、近期 SQLite/API 与共享可视化流程设计；不代表实现 |
| [ARCH-AW-007 r2](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) | r2 三应用、CA 内部连接器与全类型健康方向；保留 r1 历史；精确批准、交付、独立 Verification 与 Human Owner 最终验收状态由其任务 bundle 记录 |
| [ARCH-MULTI-002 r1](plans/ARCH-MULTI-002-three-worlds-diagram-sync/spec.md) | 2026-10-21 总图与状态快照的范围和证据 |
| 各实施任务 bundle | 精确获批范围、Development 证据与独立 Verification |

未来方向由 r1 的可互换后端/默认技术栈路线调整为按职责演进。旧版本默认值、数据库矩阵、目录建议及 Ant Design Vue 迁移不再作为本路线承诺；仍有实际需求时另立任务。

## 2. 三界职责

| 领域 | 拥有的职责 | 当前过渡与目标 |
| --- | --- | --- |
| PW | 业务模型、用户与权限、业务规则、事务和业务 API | 先验证 TS + Python，再独立复现 JS + C#。同环境共用 MySQL 表，结构仅由获批的 Python Alembic 迁移变更，EF Core 映射既有表。每笔只经一个后端提交。 |
| AW | 采集、现场事实、语义映射和受控现场执行，按需归档 | DAA 和 SMA 各自使用本地 SQLite 配置。Field Flow Studio 和运行时源码归 AW。AW 事实 API 的当前实现位于 PW 的 FastAPI 后端。AWB/Axum 与 AWC 属后续规划。 |
| AIW | 模型接入、检索、分析、推理与建议 | 开发待启动。规划采用 Python，有 HTTP 服务需求时采用 FastAPI。AIW 的输出由 PW 校验并授权采纳。 |

三界目录对应本仓库的源码归属，各界按自身需求推进和部署。获授权的现场工作由 AW 核对现场条件后执行。

保留当前稳定基线，每项实施独立批准。现场控制、数据库更换、PW 迁移与 AWB 均另行推进；本方向不恢复 Celery、Redis 或退役工业命令合同。

### 2.1 三界架构总图

Field Flow Studio（FFS）负责编辑与保存流程版本、单节点测试及候选 JSON 导出。Field Flow（FF）执行目标版本和节点支持的流程。FFS 到 FF 的导出往返仍待联验。AW 维护 Rust、Python、C# 的 FF 源码，C++ 仍是规划。PW、AW、AIW 各自负责流程定义、实例和部署绑定，按需选择兼容版本，包括纯 HTTP 流程。[Field Flow 用户手册](automation-world/docs/field-flow-user-guide.zh-CN.md) · [候选流程 JSON 契约](contracts/demands/ca-field-flow-v1/README.zh-CN.md)

实线表示源码已有的关系。虚线及边上文字区分受控验证、可选实例和目标集成。绿色表示已有底座，琥珀色表示已有源码而验证范围仍有限，紫色虚线框表示规划或按需能力。实际验收边界见[三界计划](PLAN.zh-CN.md#三界计划)。

```mermaid
flowchart TB
    subgraph PW["人界 · PW / Platform World"]
        WEB["Vue · TS 5191 / JS 5190"] -->|默认| BIZ["业务 API / Service · FastAPI 8000<br/>规则 / 事务 / 业务状态 / 授权"] --> BDB[("共用 MySQL 表 · Python Alembic")]
        WEB -. "JS 本机 API 已接通" .-> CS["C# 18108 · EF Core"] -->|映射既有表| BDB
        FACT["AW 现场事实 API · 由 PW FastAPI 提供"]
        PWFF["PW FF 实例 · 可选"] -. "平台流程" .-> BIZ
    end
    subgraph AIW["魔界 · AIW / AI World"]
        AI["规划 · 模型 / 检索 / 分析 / 推理 / 建议"]
        AIFF["AIW FF 实例 · 可选"] -. "分析流程" .-> AI
    end
    subgraph AW["天界 · AW / Automation World"]
        subgraph APPS["三项独立桌面工程 · Tauri / Vue + Rust"]
            DAA["DAA · 持续采集<br/>SQLite / 读取 / 质量 / 样本"]
            SMA["SMA · 语义映射<br/>HTTP GET → 映射 → POST"]
            FFS["FFS · 流程编辑 / 版本<br/>单节点测试 / 导出候选 JSON"]
        end
        CU["CU · 共享 UI 源码"]
        FFSRC["FF 源码归 AW · Rust / Python / C#"]
        CPP["C++ 运行时 · 规划"]
        FF["AW 现场 FF 实例<br/>按版本运行受支持流程"]
        MGMT["规划 · AWB / Axum API + AWC 控制台<br/>登记 / 健康 / 配置发布"]
        CU -->|构建时复用 UI| DAA
        CU -->|构建时复用 UI| SMA
        CU -->|构建时复用 UI| FFS
        FFSRC -. "所选运行时版本" .-> FF
        FFS -. "候选 JSON · 往返待联验" .-> FF
        DAA -. "登记 / 健康" .-> MGMT
        SMA -. "登记 / 健康" .-> MGMT
        FF -. "登记 / 健康" .-> MGMT
    end
    PLC["PLC / 现场设备"] -->|持续采集| DAA
    FFSRC -. "按需选用兼容版本" .-> PWFF
    FFSRC -. "按需选用兼容版本" .-> AIFF
    DAA -. "Mac 受控上报" .-> FACT
    FACT -. "按授权读取 HTTP 事实" .-> SMA
    SMA -. "专用 dev GET→POST 验收" .-> BIZ
    BIZ -. "已授权的持久业务任务" .-> FF
    FF -. "执行回执 / 未知结果" .-> BIZ
    FF -. "现场检查 / 受控读写" .-> PLC
    BIZ -. "分析请求 / 授权数据" .-> AI
    AI -. "分析 / 建议" .-> BIZ
    classDef existing fill:#eaf7ef,stroke:#5b9670,color:#204b30;
    classDef developing fill:#fff4df,stroke:#ba862e,color:#624617;
    classDef planned fill:#f5f0fa,stroke:#9875b4,color:#52376a,stroke-dasharray:5 4;
    class WEB,BIZ,BDB,FACT,CU existing;
    class DAA,SMA,FFS,FFSRC,FF,CS developing;
    class AI,AIFF,PWFF,MGMT,CPP planned;
```

### 2.2 能力快照（2026-11-05）

最新进展见[根 PLAN 的三界摘要](PLAN.zh-CN.md#三界计划)。以下列表保留 2026-11-05 时点。

| 部分 | 状态 | 当时的范围与后续门槛 | 来源 |
| --- | --- | --- | --- |
| PW | 已实现底座；独立C#学习切片 | FastAPI+Vue继续承载业务。BE-008计划创建/详情/列表在无登录范围通过QA2；Owner终验及迁移/采用另项 | [根README](README.zh-CN.md)、[当前PLAN](PLAN.zh-CN.md) |
| DAA | 受控本地阶段B已获Owner接受 | DAA-001至007已接受；10月30日范围仅受控DS S7→SQLite。上传/ACK/补传未接通，后端优先、DAA后续是已选择顺序 | [DAA README](automation-world/data-acquisition-agent/README.zh-CN.md)、[DAA PLAN](automation-world/data-acquisition-agent/PLAN.zh-CN.md) |
| SMA | 清理/CU已接受；本地配置通过QA2 | 已有SQLite单文档/revision及纯预览；004待Owner终验。正常manual/start/resume/auto-start拒绝；GET→POST及可靠runtime仍为后续阶段 | [SMA README](automation-world/semantic-mapping-agent/README.zh-CN.md)、[SMA PLAN](automation-world/semantic-mapping-agent/PLAN.zh-CN.md) |
| CU | 公共源码和分组导航已接受 | CU-001至008已接受；DAA、SMA 和 FFS 消费 UI 源码，构建产物无需 CU 进程在线 | [CU PLAN](automation-world/console-ui/PLAN.zh-CN.md) |
| DS | S7产品基线已接受 | 10月27日接受保持；10月29日DIRECT草稿/版本增量为DEV自检、人工确认待定。DAA联调接受独立；Modbus/设备调试仍为草案 | [DS README](automation-world/device-simulator/README.zh-CN.md)、[DS PLAN](automation-world/device-simulator/PLAN.zh-CN.md) |
| Field Flow | 独立runtime源码及有限本地QA | FF-005基础案例已接受；FF-001/002及FF-004 r2 A通过本地QA、待Owner终验。Rust每PLC JSON/YAML v2及多PLC S7 int16已实现；Modbus仅结构校验，无通信。原hold_ack/旧UTC限制保留 | [FF PLAN](automation-world/PLAN.zh-CN.md) |
| 事实/业务provider | 已实现并通过隔离MySQL QA | BE-009独立七表事实owner及BE-010八类typed业务/四新表通过A+B；默认关闭/未采用。Owner终验、实际目标采用及全链仍待定 | [事实provider](contracts/published/http-api/plc-facts-v1/README.zh-CN.md)、[业务provider](contracts/published/http-api/business-integration-v1/README.zh-CN.md) |
| FFS | 流程编辑器已有源码，独立复验受阻 | 配置流程、测试单节点及交换 JSON。与 FF 的整流联验待完成 | [FFS README](automation-world/field-flow-studio/README.zh-CN.md) |
| AW 事实上传链 | 后续规划 / 待接通 | 新 DAA 上传、接收确认、幂等补传及事实到业务闭环按各自 API/运行合同实施 | [DAA README](automation-world/data-acquisition-agent/README.zh-CN.md)、[三应用路线](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) |
| AWB / AWC | 后续规划 | 先登记/心跳与只读健康，再配置发布及远程操作；心跳不代表业务完成或设备写租约 | [三应用路线](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) |
| AIW | 规划，开发待启动 | 规划分析获授权的数据并返回结果供 PW 评估。启动方向见第 8 节。 | [AIW README](ai-world/README.zh-CN.md) |
| CAF / 旧 CA | 已有冻结兼容基线 | 原 raw/latest 和 Projection 属历史兼容链路。当前 FFS 与 FF 职责见第 2.1 节。 | [兼容入口](automation-world/field-flow-studio/README.zh-CN.md) · [ARCH-AW-001](plans/ARCH-AW-001-agent-foundation/spec.md) |

三界的两条目标主链路如下。

- 数据上行经 `PLC → DAA → AW 事实 API → SMA → PW 业务 API → 业务库 / 界面`。
- 业务动作下行经 `人员请求或 AIW 建议 → PW 校验与授权 → AW 检查现场条件并执行 → 回执`。

FF 可按第 3、5 节的资源与副作用边界组合已支持的连接器，执行点值交换。第 7 节中的 `aw_` 表名用于说明归属，事实提供方的数据结构和接口以各自契约为准。

## 3. 数据流与配置流

### 冻结 CAF 兼容源码链路

```text
PLC -> 原 CA / CAF 采集/解码 -> 后端 raw/latest 快照数据库
    -> 后端 Projection 输入解析 -> 模块业务 Handler
    -> 业务状态/记录 -> 业务 API/UI
```

FFS 保留 CAF 的历史采集和快照写入源码。PW 的 Projection Runner 清退由 ARCH-ACQ-002 记录。 [CAF 历史采集](automation-world/field-flow-studio/src-tauri/src/services/plc_collection.rs) · [快照写入](automation-world/field-flow-studio/src-tauri/src/infrastructure/database/repositories/mod.rs) · [Projection 清退记录](plans/ARCH-ACQ-002-legacy-projection-retirement/checklist.md)

DAA 使用本地 SQLite 保存配置与采集数据。事实上传与验证范围见其计划。 [DAA PLAN](automation-world/data-acquisition-agent/PLAN.zh-CN.md)

### 近期目标链路

```text
PLC -> DAA 采集/解码 -> FastAPI plc_facts API / owner所属最新事实
    -> SMA 绑定/校验/请求组装 -> PW 业务 API
    -> 业务 Service / 业务表 -> UI；后续 AIW 按授权消费

DAA UI -> 本机 Rust 配置服务 -> 自身 SQLite -> 校验/显式启用
SMA UI -> 本机 Rust 服务 -> 自身 SQLite 配置 / 预览
FFS -> 版本化流程 JSON -> 使用本地绑定的兼容 FF 运行时
第三方 -> PW API 校验/持久化 -> 现场运行时原子领取 -> 设备下发/确认
                                  现场运行时 -> 执行回执
长期按需：中央配置发布 -> Agent 下载/校验/应用/状态回报
```

业务 API 接收设备和业务标识、测量值、时间与事件。PLC DB 编号、offset、bit 和原始点名可作为来源信息保留，用于追踪。SMA 负责 HTTP 字段转换和请求组装。FF 执行支持的通用流程，包括在适用资源与副作用契约下的 HTTP→HTTP 或 PLC→PLC 点值交换。订单、配方、质量判定及其他 PW 业务状态经所属 Service 和 API 处理。

BE-009 与 BE-010 记录早期提供方契约和隔离 QA。事实接口默认 v2，确认目标就绪与来源登记后可显式选 v3。DAA 上报和 SMA GET→POST 分别验证。目标链路的采用与联合验证由各自计划跟踪。 [PLC 事实 v2](contracts/published/http-api/plc-facts-v2/README.zh-CN.md) · [AW PLAN](automation-world/PLAN.zh-CN.md)

## 4. DAA、SMA、CA 与 CU

**历史范围。** 第 4 至 9 节沿用 2026-11-05 的旧 CA 提案，其中上传未接通、仅预览及执行关闭均限当时快照。后续 DAA、SMA 分项验证见开头，FFS 编辑与 FF 执行见第 2.1 节。[AW PLAN](automation-world/PLAN.zh-CN.md)

**DAA、SMA、CA 保留为三个应用。** DAA 承担大量持续 PLC 采集、解码/质量、样本身份、本地缓冲/历史与未来确认补传；当前 SQLite 采集基线尚未接入新上传链。SMA 沿已过滤 TSS 基线收敛为专用应用，以表格/批量管理和首页工作台承载大量同构 HTTP 读取→字段映射→HTTP 投递；SMA 独立存在，不作为 CA 场景。

CA 承担通用 Tauri/Rust 节点编排设计，包括本机工作台、流程表格、弹窗画布、保存版本、上下文与扩展；CA 也可执行简单 HTTP 映射，SMA 优化同构映射的批量配置与诊断。分工依据工作形态与易用性，不靠未验证吞吐或固定映射数量阈值。各应用/实例独立拥有配置、可写状态、队列、凭据与生命周期；按真实重复复用基础，不要求先建完共享 Core 或依赖另一应用进程。CAF 保持冻结；CU 是复用 UI 源码，AWC 是未来中央控制台，与本机工作台区分。

下图是 2026-11-05 快照中的 CA 提案及当时状态。现行架构见第 2.1 节。

```mermaid
flowchart LR
    PLC[PLC] --> DAA[独立 DAA：大量持续采集]
    DAA -. "上传与ACK未接通" .-> FACT[Backend事实API：隔离QA已通过]
    HTTP[公开HTTP事实 / API] -. "未来执行输入" .-> SMA[独立SMA：本地配置 / 纯预览]
    SMA -. "投递关闭；未来GET到POST" .-> PW[PW / Backend Service]
    IO[HTTP / PLC / 后续WS / 外部集成DB] -.-> CA[旧方案 CA（2026-11-05）：规划内部连接器 / 通用流程]
    CA -.-> IO
    CA -.-> PW
    PW -.-> CA
    DAA -.未来登记 / 心跳.-> AWB[AWB 注册 / 健康]
    SMA -.未来登记 / 心跳.-> AWB
    CA -.未来登记 / 心跳.-> AWB
    AWB -. "未来API / 事件" .-> AWC[AWC规划中央健康视图]
```

| 组件 | 职责 | 边界 |
| --- | --- | --- |
| DAA | 持续采样、解码/质量、原时间/身份、历史/容量与未来补传 | 当前上传未接通；不负责一般业务流程或设备任务下发 |
| SMA | 大量同构 HTTP 映射的表格/批量管理、工作台与投递诊断 | 本地SQLite配置/纯预览；正常执行关闭，不拥有通用PLC/DB连接器 |
| CA | 有类型节点/条件/子流程、内部连接器、固定版本与执行/核实 | 不代行 PW 规则，不把协议成功当设备/业务完成 |
| PW / Backend | 规则、数据 owner、事务、Service/API 和 schema | 请求线程不轮询 PLC；连接器不绕过所属业务写入 |
| CU / 本机 UI | CU 源码复用，各 App 工作台管理本机对象 | 共享源码不成为在线依赖；本机工作台与中央 AWC 分开 |
| AWB / AWC | 未来登记/控制面、分层健康与中央读取 | 不代替 App 执行/现场事实，不逐台直连 PLC/DB |

DAA 完整目标仍为 `PLC read → 解码/质量 → 本地样本缓冲 → HTTP POST → 确认/补传`。其实例锁、SQLite、导入及诊断可供复用参考，不证明共享 Core、连接器或心跳已交付。窗口关闭、后台继续、退出与 OS 托管按各 App 实施合同确定。

SMA保留[映射表格](automation-world/semantic-mapping-agent/src/app/twin-facts/components/MappingConfigurationsPanel.vue)与[JSON/XLSX批量预览/导入](automation-world/semantic-mapping-agent/src/app/twin-facts/components/MappingBatchOperationsDialog.vue)，现由Rust管理的SQLite配置快照支撑，已保存行预览复用纯映射规则。正常manual/start/resume/auto-start在HTTP client构造或spawn前拒绝。[旧TSS调度器](automation-world/semantic-mapping-agent/src-tauri/src/services/mapping_runtime/mod.rs)只为显式兼容fixture保留，不是正常fallback，也不证明当前投递可用。

SMA-004明确选择单配置快照及revision/CAS。完整关系配置/版本发布、runtime checkpoint/outbox、可配置GET源、逐行常驻和吞吐仍另立范围。现存sourceKey/factName绑定不天然适配新provider点身份，转换属于后续执行合同。[SMA PLAN](automation-world/semantic-mapping-agent/PLAN.zh-CN.md)管理顺序；[006 r2](plans/ARCH-AW-006-unified-flow-agent-design/spec.md#r2-design)继续作为未来CA及映射能力的设计历史/参考。

## 5. CA 内部连接器与源码复用

**类型化连接器归 CA 内部。** CA 首版仍以 006 r2 提议的 HTTP GET/POST 和明确受支持 S7 为范围，首版无登录认证。后续 CA 节点/adapter 可增加选定 PLC 驱动、WS 订阅/发送和获准外部/集成数据库读取/受控写入。已支持输入输出可自由组合，不形成独立连接器 Agent，也不成为 SMA 表格/工作台交付前置。按协议/CPU/访问方式/驱动/版本/OS/类型/读写矩阵分别验收，不承诺所有 PLC 或数据库。

WS 合同定义消息身份、快照/增量衔接、重连、缺口、背压与有界存储。DB adapter 管理凭据、参数化查询和事务，分别声明只读/写入能力，以及数据 owner、表/操作、幂等和未知结果合同。PW/Backend 的业务规则、schema 与状态仍经所属 Service/API；任意 SQL/DDL 和跨系统原子性不在首版，投递重试不能代替设备不确定动作核实。

连接器可在已支持能力内组合 DB→HTTP、WS→PLC、PLC→DB、HTTP→WS。类型化 I/O 保留身份、时间、质量、取消、副作用与恢复。每个组合区分 planned / implemented / verified；HTTP 轮询不证明流式可靠性。DB adapter 还须定义连接池、游标/分页、重入/取消与有界资源；不承诺 PLC、HTTP 与跨数据库分布式事务或物理动作恰好一次。

CU 提供 UI 复用源码，不执行 PLC/DB 操作。各 App 组合自身 UI 与 runtime；真实重复出现后才抽取版本化 HTTP/日志/驱动/纯类型/恢复基础，不以完整共享 Flow Core 为前置。CA 工作台、流程表格和弹窗画布固定已保存流程/节点版本；Vue 画布解释定义，Vue Flow 为候选，Node-RED + Rust 服务为备选，不承诺任意 JSON/Function 兼容。实际 SDK/crate 落点、依赖版本、Vite/TypeScript 解析、frontendDist、端口、打包及目标 OS 证据归后续实施；共享源码需重建，不依赖工作台在线。

## 6. CAF、TSS 与通用后端复用

| 来源 | 复用内容 | 必要适配 |
| --- | --- | --- |
| 冻结参考 [CAF](automation-world/field-flow-studio/README.zh-CN.md) | PLC 读取、解码、采集循环、诊断与日志 | 配置显式导入本地 SQLite，事实经 API 上报；长期中央发布另行设计 |
| DTB `twin-state-studio/` | 纯 Rust 映射 Domain、调度器、事实/目标 API 绑定、值规则、编辑与诊断 | 适配生命周期、网络和后端依赖；保留功能逻辑，复用 CAF 视觉素材 |
| DTB 通用后端 | 事实/配置 API、执行租约与回执 | 适配本仓库 MySQL、Registry/manifest、认证权限、响应合同与显式 Alembic 迁移 |

DTB 外部来源路径为 `twin-state-studio/README.zh-CN.md`、`twin-state-studio/src-tauri/src/domain/mapping_runtime/mod.rs`、`twin-state-studio/src-tauri/src/services/mapping_runtime/mod.rs` 和 `backend/app/tss/`。它们固定 SMA 的来源归属；SMA当前拥有本地SQLite配置和纯预览；适用HTTP/纯映射算法保留为来源及显式兼容fixture，事实生产、Simulation、内置帮助、客户/SQL/legacy IPC和跨DTB帮助生成均已退役。BE-009/010 记录早期 Backend 事实与业务 provider。2026-11-05 快照保留当时 DAA/SMA 的接线状态。现行 SMA 验收范围与旧 SMA-008 回环的归档入口分别见[根 PLAN](PLAN.zh-CN.md#三界计划)与[SMA-008 历史记录](automation-world/semantic-mapping-agent/plans/SMA-008-acquisition-data-get/spec.md)。

MSSQL 的 `ROWVERSION` 等专有机制需要 MySQL 兼容合同。DTB 旧迁移文件属于来源历史，不能作为本仓库现成迁移。保留来源归属与适用许可，仅接纳可复用公共能力与脱敏示例；客户页面、真实配置、数据/资源及 legacy 直接写业务表路径不进入新 AW 边界。

原 CAF 数据库快照与 Backend Projection 链路保持历史兼容/回退参考，实际切换另行批准。现行 DAA README 描述 SQLite 权威的本地采集，继承的直库/headless 路径已退役；当前 Mac 受控上报见 [DAA-010 r8](automation-world/data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md)，完整阶段 C 仍由所属计划推进。未来 CA 数据库连接器可按数据 owner 合同读取并受控写入获准外部/集成数据库；PW/Backend 拥有的业务状态仍经其 Service/API。该方向不恢复 legacy 业务表直写，也不授权切换现行链路。


## 7. 配置、事实、实例与集中健康

配置权威按 App 区分：DAA 已有本地 SQLite；SMA拥有Rust管理的本地SQLite快照/revision，技术启动与UI偏好各自独立；CA 自身版本化 SQLite/进度仍为目标设计。§2 的 SQLite 总述表达方向，不要求三 App 立即迁移。FastAPI 的事实、持久意图、领取与回执各依合同；下列 `aw_` 名称仅说明 Backend AW 归属，不在每个对象选定写方之外增设可编辑权威。

| 表名示例 | AW 职责 |
| --- | --- |
| `aw_collection_configs` | 版本化采集配置 |
| `aw_collection_facts` | 事实定义与最新值 |
| `aw_target_apis` | 目标 API 参数合同 |
| `aw_mapping_configs` | 事实/固定值绑定与映射配置 |
| `aw_mapping_runtime_states` | 映射运行状态、租约和回执 |
| `aw_agent_states` | Agent 状态与已应用配置版本 |

这些名称是历史归属示例，不是现行provider schema；实际独立`plc_facts_*`表以正式provider为准。订单、设备业务状态与业务采样记录保留各业务 Owner 和表名；被 Mapping 引用不代表改归 AW。前缀不等于数据库隔离、权限隔离或已经完成 AW 拆分。

DAA 经 UI 和 Rust 服务编辑配置，并保存到自身 SQLite。DB/UDT 导入、校验与激活遵循 DAA 契约。中央发布处于规划阶段。兼容来源见 [PLC YAML](automation-world/field-flow-studio/config/plc_points.yaml) 和 [快照策略](platform-world/backend-python/config/plc_snapshot_policy.yaml)。

已实现[事实provider](contracts/published/http-api/plc-facts-v1/README.zh-CN.md)已固定样本/点/来源身份、顺序、质量、时间、摘要及回执/游标语义。SMA保存的legacy sourceKey/factName仍需显式适配，不能成为第二份provider身份合同。

latest 表示当前状态，不能证明期间每次变化都已消费。事件、追加型业务记录和历史归档需要分别明确合同；缺失、坏质量、过期和乱序数据需要处理策略，避免来源停止后最后一个值长期被视为有效。

**配置与集中管理覆盖三个应用类型。** DAA 当前本地 SQLite 权威；SMA本地配置已实现，可靠runtime/outbox和active/previous发布仍另立范围；CA 的版本化本地配置/进度仍为设计目标。本路线和 AWB 管理不强制同步迁移三者存储。未来发布须保证每个对象单一可写权威，区分期望/缓存/已生效版本与接收、校验、应用确认；回退保留待补传样本/任务、unknown、outbox、游标与审计。

未来登记 DAA、SMA、CA 实例采用统一身份/心跳合同：稳定 agentId 与部署/现场/项目、作为应用类型的 agentKind 与独立职责 profile、实际软件/能力及采集/映射/流程版本、进程 instance/boot/seq、期望/生效配置及 observedAt。AWB 补 receivedAt/lastSeen，冲突身份和旧代次/回放不刷新 TTL，阈值可配置，心跳按有界 latest 保留。各类型报告自身工作：DAA 采样/磁盘/补传，SMA 映射结果/投递延迟/积压，CA 流程/节点/unknown；尚不支持的指标明确说明，不伪造零值。

AWC 经 AWB API/事件查看所有类型；存活、工作结果、外部连接和数据新鲜度/积压分层，显示 unknown/online/stale/offline/conflict 及独立 degraded 标记。心跳不等于业务完成或 HA/写租约授权。AWB 失联时本地已激活任务通常按自身合同继续，租约/fencing 例外与重启恢复按各 App 合同；先只读健康，再中央配置和远程操作。未来登记可信度/通信保护归平台专项，不增加首版登录前置，也不承诺永久匿名。

收到心跳不证明采样完整、映射成功、PLC 在线/安全或业务完成。首版无登录路径所需现有 Backend 认证/actor 依赖改造另立范围，本方向不静默关闭全仓认证。Agent 不取得 Backend/Redis 内部存储凭据；获准外部 DB 连接器凭据仍另定范围。

### 7.1 实例、配置与版本的最小概念字段

以下 camelCase 字段是路线信息需求，不创建正式 API/schema：

| 字段组 | 最小字段 | 生命周期与约束 |
| --- | --- | --- |
| 稳定身份 | `agentId`、`displayName` | agentId 跨重启稳定；显示名/职责名不是主键或凭据 |
| 部署归属 | `deploymentId`、`siteId`、`projectId`、显示标签 | 归属不授予资源写权限 |
| 进程代次 | `instanceId`、`bootId` | 标识驻留进程/启动代次；新启动不用旧心跳序号 |
| 应用类型 / 职责 | `agentKind`、`dutyProfileId`、`dutyProfileRevision` | agentKind 为 DAA/SMA/CA，职责表达该类型内任务/资源；两者均非登录角色或 ACL，改标签不改变实际 App/能力 |
| 实际能力 | `softwareVersion`、`capabilityManifest`、manifest 版本/摘要 | 实际编译/注册的节点、驱动版本和读写能力，不由标签伪造 |
| 已分配工作 | `assignmentId`、`flowId/flowRevision`、`resourceRefs` | DAA 用采集/点定义版本，SMA 用映射版本；`flowId/flowRevision` 仅用于 CA 流程/节点工作。固定适用工作/绑定，缺能力或超出资源时不可激活 |
| 配置状态 | `configSource`、`desiredConfigRevision`、`appliedConfigRevision`、摘要/应用结果 | 来源、中央期望、已下载缓存、本机实际生效分别报告 |

克隆 profile/主机镜像须显式选择恢复原部署或创建新 agentId；AWB 保留冲突 instance/boot/kind，不能 last-write-wins 合并成“更健康”记录。注册合同另定替换/注销。分配分别报告 received / validated / applied / failed，ACK 不是执行或业务完成。激活校验完整固定版本/依赖摘要并在明确边界切换；回退保留旧任务/unknown/outbox/游标/审计，不按新配置重渲染旧请求；软件降级还须验证旧节点/状态 schema 可读，不能清库解决。

### 7.2 AWB 提议接口与心跳信息

以下 URL 均未实现、未冻结；登记健康不成为本地首版启动依赖。DAA、SMA、CA 均须按统一合同完成各自适配验收，管理状态与业务执行事实分开存取。

| 提议接口 | 职责 |
| --- | --- |
| `POST /api/aw/v1/agents/register` | 登记稳定身份、agentKind、归属、代次、职责/软件/能力/配置摘要，返回结果与冲突 |
| `POST /api/aw/v1/agents/{agentId}/heartbeats` | 指定 instance/boot 的有序健康快照与接收结果，不是执行指令 |
| `GET /api/aw/v1/agents`、`GET /api/aw/v1/agents/{agentId}` | 查询实例/代次、健康分层、lastSeen、陈旧原因与期望/实际版本 |
| `POST /api/aw/v1/assignments/{assignmentId}/acknowledgements` | 后续分配的接收/校验/应用/失败确认，不授予自动改任务权 |

| 心跳组 | 最小信息与时序边界 |
| --- | --- |
| 身份/顺序 | `agentId`、`agentKind`、`instanceId`、`bootId`、`seq`；seq 在启动代次内递增，旧代次/重复/倒序/冲突分别处理 |
| 版本/职责 | duty profile、软件、config 期望/实际版本、capability manifest 版本/摘要；摘要关联登记全量，不每次传全定义 |
| 类型化工作摘要 | DAA 采样/磁盘/补传；SMA 映射/读取/投递结果、延迟及可观测积压；CA 流程/节点/unknown。定义统计窗口/重启含义；不可用指标明确说明，不伪造零值 |
| 依赖/积压/资源 | 连接健康、pending 数/字节/最老年龄、资源/磁盘摘要；不传凭据、完整请求或 PLC 载荷 |
| 时间 | Agent `observedAt` 与 AWB `receivedAt`、`lastSeen`；原观察时间用于诊断，接收时间判断在线 TTL |

| App | 最小类型化健康/积压摘要 |
| --- | --- |
| DAA | 采集连接、最近成功样本/质量、进度、磁盘/容量、待补传量/字节/最老年龄；上传未接入报告 unavailable/未配置 |
| SMA | 启用/运行/成功失败映射、最近成功读取/投递、目标错误、延迟与可观测积压；尚无持久 outbox 时不能将可靠 backlog 报为零 |
| CA | 流程/节点状态与版本、等待/失败、unknown/待核实、输出积压及资源摘要 |

`heartbeatInterval`、抖动、`staleAfter`、`offlineAfter`、有限重试/存储量须参数化、正值且阈值有序。仅当前有效代次的合格新心跳刷新 lastSeen；旧 boot、重复/倒序、历史补传及回放不能恢复在线。重连发当期快照；离线 latest 合并或有限保留，不挤占可靠任务/样本空间。

### 7.3 分层健康与管理失联

| 层次 | 独立展示的结果 |
| --- | --- |
| Agent / 管理链路 | 登记、当前 instance/boot、接收时刻、TTL、重复身份冲突 |
| App 工作 | DAA 采集质量/进度、SMA 映射/投递结果或 CA 流程/节点/核实状态、版本与失败摘要 |
| 外部连接 | HTTP/WS、PLC、DB 各自连接和最近请求结果；正常不证明数据新鲜 |
| 数据/进度 | 原时间/质量、最近成功处理/确认、缺口、陈旧、pending 容量与最老年龄 |

`unknown`＝无有效当前证据；`online`＝合格心跳在 staleAfter 内；`stale`＝超过 staleAfter 尚未到 offlineAfter；`offline`＝达到 offlineAfter；`conflict`＝同 agentId 有不能安全合并的活跃实例/代次。`degraded` 是独立流程/依赖/数据/容量异常标记，可与 online 同时存在；offline 只表示管理不可达，不证明进程死亡。

AWB 不可用时，仅继续本机已生效且不依赖在线资格的任务，按连接器容量/恢复合同运行；AWC 显示最后接收和陈旧原因。重启遵循各 App 生命周期/恢复合同；CA 首版设计仍为 stopped/recovery_required，不自动新写。独立设备租约任务遵循自身 fencing/续租/失联合同，不能一概失联继续写或全部停机；备用实例不凭心跳超时接管。已提交 unknown 仍按原身份核实，不因离线删除事实。

## 8. 能力阶段与切换门槛

S0–S4 是能力里程碑，不对应版本号、日期或实施授权。每项实施需要独立范围与验收证据。

| 阶段 | 目标 | 依赖 / 准入条件 | 可检查的完成条件 |
| --- | --- | --- | --- |
| S0 — 文档基线 | 双语三应用/CA/fleet 方向与历史提示 | 精确 r2 文档范围批准 | 五正文 Development handoff、双语/链接/历史检查、fresh 文档 QA 与 Human Owner 最终验收；保留 r1 |
| S1 — 合同与单业务试点 | 窄 API 与全类型身份/能力/心跳合同 | 明确数据/资源 owner | 固定样本身份、质量/时间/版本、权限/幂等、注册冲突/TTL；API/迁移另批验证 |
| S2 前置 — Agent 工程初始化 | 原 CA/CAF 迁入冻结、独立 DAA 与 TSS 过滤为 SMA | 可先于 S1 实现，适用 S1 合同保持 | 保留 ARCH-AW-001 证据，不暗示新 CA/fleet/共享 UI/业务闭环完成 |
| S2 — 独立本地交付 | DAA 持续采集、沿 TSS 的 SMA 精简/表格/工作台、CA 设计/原型 | 窄链路合同；无 AWB、统一存储、完整共享 Core 或另一 App 进程前置 | 按独立实施范围验证各 App 构建/运行、配置/生命周期/恢复及有限链；不强制 SMA 迁库 |
| S3 — 可靠性与选定连接器 | 采样/投递/流程恢复、隔离/容量；选定 CA PLC/WS/外部 DB 读写矩阵 | 明确对应需求及支持边界 | 实测断线/重启、重复/顺序/缺口、背压/容量、unknown/回退/日志；现场/长期/部署另批 |
| S4 — 按需中央管理与后续迁移 | 全类型 AWB/Axum 登记与心跳 → AWC 只读健康 → 职责与配置发布 → 远程操作与 HA。另有 PG/Redis、HA/SA、独立 Rust Runtime 和 PW .NET/FastEndpoints 方向。 | 项目需求与稳定契约，各线独立立项 | 验证代次冲突及 TTL/失联行为。发布前验证单一权威、ACK、应用与回退。分别验证远程操作、租约和 HA 的 fencing。各方向分别验证唯一归属、等价性和迁移条件。 |

三 App、CA 连接器扩展与 AWB 管理合同可分别推进；阶段不要求整齐串行，也不绑定日期。PG/Redis、HA/SA、OS 托管及 PW/AIW 方向不是心跳系统的强制一揽子依赖。Tauri/sidecar 名称不证明窗口关闭、注销或主机重启后的常驻能力，目标 OS 托管仍需单独验收。

保留的TSS兼容算法每周期重新读取绑定事实，相同值也发送；失败或结果不确定的目标请求不自动重放。这不等于可靠离线投递。追加型 API 需要稳定幂等键、事务内业务写入与回执、成功确认，以及明确的重试/人工恢复边界。单个 Mapping 的租约不负责不同 Mapping 对同一业务目标的冲突仲裁。

先比较新旧结果，再按来源/目标切换。停用对应旧 Projection 后才能启用 SMA 生产写入，保证每个业务目标只有一个有效写入方；明确游标/采样身份、回退和重复消费边界。这些是未来切换门槛，不授权现在改变现场系统。短时 smoke 不替代长期或现场验证。

<a id="aiw-start"></a>
### AIW 启动条件

明确首个用例、获授权的输入范围与结果验收口径后，AIW 可独立立项。建议从只读分析试点起步，使用脱敏样本或获授权的数据，验证输入来源、输出结果和失败行为是否可复核。HTTP 服务和兼容的 FF 实例按试点需要选用。 [AIW PLAN](ai-world/PLAN.zh-CN.md) · [AIW README](ai-world/README.zh-CN.md) · [分析与反馈设计背景](docs/AIIS_Three_Worlds_Background_Notes_v0.1.md#bg-04)

## 9. 延后决策与任务衔接

- [ARCH-BE-003](plans/ARCH-BE-003-mapping-service-api-pilot/spec.md)保留自身QA/接受历史。[BE-009](plans/ARCH-BE-009-backend-facts-integration/spec.md)与[BE-010](plans/ARCH-BE-010-anonymous-business-integration/spec.md)现已拥有事实与typed业务实现合同；DAA/SMA联调及真实采用仍独立。
- [CA-CONFIG-001](plans/CA-CONFIG-001-packaged-configuration-management/spec.md) 按本地 SQLite 权威及长期中央发布的阶段独立重审；本路线不修改或批准其实施。
- [ARCH-BE-002](plans/ARCH-BE-002-energy-price-api/spec.md) 是独立公共能力，不是采样试点的前置依赖。
- [ARCH-AW-006 r2](plans/ARCH-AW-006-unified-flow-agent-design/spec.md#r2-design) 提供三应用、SMA 表格/工作台、CA 流程设计及产线/实验室脱敏案例；精确批准与阶段归其 bundle，软件实施另立范围。CA 首版 HTTP GET/POST、受支持 S7、无登录范围保持。
- FFS 的目录、标识和系统支持，SMA 运行时、存储和容量，连接器矩阵，正式身份、接口、结构、阈值和信任，以及中央权威迁移、远程操作与 fencing，均按各自规格和依赖推进。已接受的三应用方向和早期项目状态同步分别见 [ARCH-AW-007 r2](plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md#r2-design) 和 [ARCH-DOC-001 r1](plans/ARCH-DOC-001-project-state-and-decision-sync/spec.md)。
- AWB、无界面 Runtime 提取、统一 AWC、数据库更换和 PW 技术栈迁移按需推进；登记/只读健康先于中央发布与远程运维。PW/AW/AIW 能力可分别推进，无需一次性全迁。
- 精确组件版本/驱动、数据库支持组合、部署形态、本目标以外的目录决策与工期归实施任务。自动 OpenAPI 导入、完整导入导出与模拟器按需要再确定范围。

文档回退只撤销所属获批文档任务的确切正文/索引增量，不 reset 或覆盖既有 dirty；历史来源、QA、验收仍由原 bundle 证明，不追认为 007 或 006 的批准。已发生外部动作不由配置回退撤销。

本轮文档不创建 Agent 目录、代码、API、表结构或部署产物；后续阶段均为规划。构建、运行、现场证据及最终验收记录在所属任务 bundle 中，不从本路线推断。
