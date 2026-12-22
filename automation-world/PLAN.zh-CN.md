# Automation World 计划

ARCH-PLC-003 r1 仅验收 A/B 导入识别，保留 QA1、QA3 失败与全范围 QA4 阻塞。ARCH-PLC-004 r1 C0 已验收，r2 C1–C3 独立 QA 通过，待终验，真实迁移另审，D 未纳入。 DAA-022 r1 仍为草案，另行 DIRECT 的改动无 STD 结论。

[English](PLAN.md) · [AW 工程文档](docs/README.zh-CN.md)

| Task ID | 状态 | 规格 | 最新事实 / 下一 gate |
| --- | --- | --- | --- |
| ARCH-PLC-004 | `qa_passed`（r2） | [C1–C3 批准规格](../plans/ARCH-PLC-004-full-db-acquisition/spec.md) | C1–C3 的 AC03–07 独立验证通过，待 Human Owner 终验。真实迁移与启用另审，D 不动。 |
| ARCH-PLC-003 | `owner_accepted`（r1，仅 A、B 导入识别） | [TIA 多 DB 导入与点表交接](plans/ARCH-PLC-003-unified-db-import/spec.md) | [限定验收](plans/ARCH-PLC-003-unified-db-import/checklist.md#owner-acceptance-r1)覆盖 DS、DAA、FFS 的导入识别及 SMA 只读点表辅助。原全范围 QA4 仍为 `qa_blocked`。C、D 另审。 |
| ARCH-AW-012 | `qa_blocked` (r1, QA3) | [FFS 版本、导入与单节点测试界面](plans/ARCH-AW-012-ffs-cu-workflow-review/spec.md) | [QA3](plans/ARCH-AW-012-ffs-cu-workflow-review/checklist.md#qa3--最新候选定向复验)通过正式候选的 ID 冲突定向检查，独立原生交互证据待补。 |
| ARCH-AW-011 | `developer_handoff` | [r1 退役规格](plans/ARCH-AW-011-ffs-legacy-headless-retirement/spec.md) | Development 已交接。独立验证角色路由异常，尚未出具结论。 |
| ARCH-AW-010 | r3 `owner_accepted` · r2 `qa_blocked`（历史） | [r3 验证方法修订](plans/ARCH-AW-010-ds-daa-test-entrypoint-docs/spec.md) | 正式候选通过独立锁定离线编译、测试枚举和 AC01–AC04 核对，Human Owner 于 2026-12-03 最终验收。 [最终验收](plans/ARCH-AW-010-ds-daa-test-entrypoint-docs/checklist.md#owner-acceptance-r3) |
| ARCH-PLC-002 | owner_accepted | [r1 导出命名与反馈](plans/ARCH-PLC-002-plc-json-export-feedback/spec.md) | QA2 通过回执返修复验，Human Owner 已验收 r1，见 [checklist](plans/ARCH-PLC-002-plc-json-export-feedback/checklist.md)。 |
| ARCH-PLC-001 | `qa_passed`（r8 文档）；r7 `owner_approved` | [r8 双向设计（收尾）](plans/ARCH-PLC-001-shared-plc-point-json/spec.md) | Human Owner 已批准保留旧版本的测试路径；已批准的 r6 保留。本次文档复核通过，待 Human Owner 最终验收。 |
| DS-005 | `qa_passed`（r3 文档）；r2 `qa_blocked` | [r3 双向 JSON（收尾）](device-simulator/plans/DS-005-plc-json-bidirectional/spec.md) | QA2：父设计的往返证据未闭合，见 [checklist](device-simulator/plans/DS-005-plc-json-bidirectional/checklist.md)。本次文档复核通过，待 Human Owner 最终验收。 |
| DAA-019 | `qa_passed`（r3 文档）；r2 `qa_blocked` | [r3 双向 JSON（收尾）](data-acquisition-agent/plans/DAA-019-plc-json-bidirectional/spec.md) | QA2：历史与同次导入证据未闭合，见 [checklist](data-acquisition-agent/plans/DAA-019-plc-json-bidirectional/checklist.md)。本次文档复核通过，待 Human Owner 最终验收。 |
| DS-004 | `qa_passed`（r3 文档）；r2 `qa_blocked` | [r3 双语显示名（收尾）](device-simulator/plans/DS-004-bilingual-point-display-names/spec.md) | QA4 的合成检查未发现新的确定性失败；必需的原生检查因隔离事件仍暂停。本次文档复核通过，待 Human Owner 最终验收。 |
| DAA-018 | `qa_passed`（r4 文档）；r3 `qa_blocked` | [r4 双语显示名（收尾）](data-acquisition-agent/plans/DAA-018-bilingual-point-display-names/spec.md) | QA2 已复核预览绕过修复；必需的原生检查因隔离事件仍暂停。本次文档复核通过，待 Human Owner 最终验收。 |
| DS-003 | qa_passed | [r5 导出规格](device-simulator/plans/DS-003-plc-json-export/spec.md) | 返修后的 DS→DAA 原生联测完成，QA2 已通过；待 Human Owner 验收。 |
| DAA-017 | qa_passed | [r5 导入规格](data-acquisition-agent/plans/DAA-017-plc-json-import/spec.md) | 返修后的 DS→DAA 原生联测完成，QA2 已通过；待 Human Owner 验收。 |
| SMA-001 | owner_accepted | [r3 整体实施规格](semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/spec.md) | [Owner 验收](semantic-mapping-agent/plans/SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) · 2026-11-30 验收。真实 dev 单次上报、同号计划回写和采集／上报双开通过。 |
| ARCH-AW-009 | `qa_blocked` | [r2 spec](../plans/ARCH-AW-009-ca-flow-editor-json/spec.md) | 已验证 CU 公共壳及部分 FFS 原生交互。剩余原生复验受阻，FFS 与 FF 的整流联验待进行。 |
| ARCH-AW-007 | owner_accepted | [r2](../plans/ARCH-AW-007-general-agent-fleet-roadmap/spec.md) | Human Owner 于 2026-10-21 最终验收精确 r2 文档，原独立 AC01–AC14 QA 保留。DAA、SMA 表格、CA 通用编排/内部连接器及未来全类型健康分工明确，首版无登录；完整 r1 历史/QA 保留，证据已归档，两处自有临时目录共 49 文件已清理，未改代码、未追加测试。 |
| ARCH-AW-006 | owner_approved | [r2](../plans/ARCH-AW-006-unified-flow-agent-design/spec.md) | 精确 r2 设计已批准：DAA 大量采集、SMA 表格/工作台、CA 节点编排/版本/上下文/扩展；首版无登录。完整 r1 保留，文档实施统一归 007 r2，软件工作另立范围。 |
| ARCH-AW-001 | owner_accepted | [r1](../plans/ARCH-AW-001-agent-foundation/spec.md) | CA已迁入并冻结，DAA/SMA可构建并独立启动；定向复核通过，Human Owner于2026-10-14接受r1；本轮未追加测试。UI与SQLite后续处理。 |

FFS 提供流程编辑器及旧 CA 兼容入口。DAA 负责本机采集与按配置上报 v2 样本，[DAA-010 r8](data-acquisition-agent/plans/DAA-010-sample-facts-upload/checklist.md#daa-010-r8-human-owner-最终验收mac-受控范围)的验收覆盖 macOS 受控使用。SMA-001 r3 验收覆盖上表所列专用 dev GET→POST 场景。完整索引见[任务目录](plans/README.zh-CN.md)。

## 子工程计划

AW 管理整体阶段和跨工程依赖。各子工程 PLAN 管理自身实施任务，并链接唯一的本地 bundle；根目录历史任务保持原位。

[DAA-007 r2](data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2) — Human Owner于2026-10-30验收r2，并确认阶段B在本次受控DS联调范围内完成；AC01–AC22核验及8590份样本/4295轮完整重开比较通过。历史checkpoint缺失和15:27来源未明事项继续跟踪。配置/历史及原联调profile保留；阶段C、自动启动策略和现场验证另项。

[DAA-006 r3](data-acquisition-agent/plans/DAA-006-point-naming-and-import-reuse/checklist.md#owner-acceptance-r3) 于2026-10-20获Human Owner最终验收。独立AC01–AC20核验及另行DIRECT界面确认层次分开记录，原blocked历史及原生观察限度保留。验收源码清单已固定，任务临时资源已归档/清理；本次仅验收收尾，未追加测试。后续阶段B已按DAA-007在本次受控DS联调范围验收，DS旧接受保持独立，阶段C另项。

| 工程 | 所属计划 | 当前阶段 |
| --- | --- | --- |
| Semantic Mapping Agent | [SMA PLAN](semantic-mapping-agent/PLAN.zh-CN.md) | SMA-001 r3 已验收，含 GET 和 POST 独立控制及专用 dev 环境验证的同号计划回写。后续配置与自启变更见 SMA 计划。 |
| Console UI | [CU PLAN](console-ui/PLAN.zh-CN.md) | CU-001至CU-008均已最终验收，包含分组/二级导航；DAA和SMA各按自身已接受任务接入，FFS 已接入 CU，原生复验见 ARCH-AW-009。 |
| Device Simulator | [DS PLAN](device-simulator/PLAN.zh-CN.md) | DS-001 r1及ARCH-AW-005 r5已于2026-10-27获owner_accepted，10月27日DS/手册/整改已接受；10月29日草稿/版本DIRECT增量为DEV自检、人工确认待定；历史QA4及全部失败保留，独立QA仅DS-001例外未执行。验收/资源收尾已记录，未追加功能或整套QA；受控DAA–DS SQLite联调已按DAA-007独立验收，阶段C另项。 |
| Data Acquisition Agent | [DAA PLAN](data-acquisition-agent/PLAN.zh-CN.md) | [DAA-002 r2](data-acquisition-agent/plans/DAA-002-local-acquisition-loop/checklist.md#owner-acceptance-r2); [DAA-003 r1](data-acquisition-agent/plans/DAA-003-sqlite-only-startup/checklist.md#owner-acceptance-r1); [DAA-004 r1](data-acquisition-agent/plans/DAA-004-migration-notice-and-source-import-validation/checklist.md#owner-acceptance-r1); [DAA-007 r2](data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2)已于2026-10-30验收；DAA-001/005/006原接受保持。阶段B仅在本次受控DS联调范围完成，失败历史、证据可用性限制和来源未明事项保留。当前SQLite入口不再迁入YAML，配置/历史及原联调profile保留，阶段C、自动启动策略与真实现场另项。 |

[共享契约](../contracts/README.zh-CN.md)索引当前平台采集与业务接口。[BE-009](../plans/ARCH-BE-009-backend-facts-integration/spec.md)和 [BE-010](../plans/ARCH-BE-010-anonymous-business-integration/spec.md)保留原 provider 隔离验证。环境采用与现场验证见所属任务。

## Field Flow 任务

[用户手册](docs/field-flow-user-guide.zh-CN.md) · [任务目录](plans/README.zh-CN.md#field-flow-任务)

| Task ID | 聚合状态 | 范围 | 最新事实 / 下一 gate |
| --- | --- | --- | --- |
| FF-007 | `draft` (r1) | [FFS 导出、Rust S7 执行与回导](plans/FF-007-ffs-s7-flow-roundtrip/spec.md) | 优先用 FFS 实际导出、现有 S7 模拟器和本地 HTTP 夹具完成联验。待批准精确实施范围。 |
| FF-006 | `qa_passed` (r1) | [Rust 流程 JSON 接入](plans/FF-006-rust-flow-json/spec.md) | 独立 QA2 通过 AC01–AC08，关闭边定位问题。待 Human Owner 最终验收及 FFS 实际导出往返验证。 |
| FF-005 | `owner_accepted` (r1) | [基础与进阶案例库](plans/FF-005-basic-and-advanced-examples/spec.md) | Human Owner已于2026-11-04终验精确r1 A，QA2通过AC01–AC12；QA1历史及旧hold_ack限制保留，自有构建环境已收尾、原始证据保留。后续能力与现场gate仍独立。 [Development](plans/FF-005-basic-and-advanced-examples/tasks.md); [Verification](plans/FF-005-basic-and-advanced-examples/checklist.md). 此处保持FF-005的接受范围；FF-004随后已独立推进至下行r2 A。 |
| FF-004 | `owner_accepted` (r2 A) | [每PLC一个JSON与多PLC调用](plans/FF-004-plc-json-catalog-and-multi-plc/spec.md) | QA3 在 macOS arm64 回环环境通过 AC01–AC14，Human Owner 于 2026-11-10 最终验收精确 r2 A。旧驱动限制与失败历史保留，现场验证仍属后续。 [Development](plans/FF-004-plc-json-catalog-and-multi-plc/tasks.md); [Verification](plans/FF-004-plc-json-catalog-and-multi-plc/checklist.md). |
| FF-003 | `dev_blocked` (r2) | [C# 运行时与 demo01](plans/FF-003-csharp-runtime-demo01/spec.md) | C# 源码和 macOS arm64 开发自检已完成。正式树与独立副本各通过 21 项测试，5 组回环进程场景通过。Win10 x64 原生验证待实验宿主。 [开发记录](plans/FF-003-csharp-runtime-demo01/tasks.md). |
| FF-002 | `qa_passed`（r1） | [使用手册、案例教程与运行时定位](plans/FF-002-user-guide-and-runtime-positioning/spec.md) | 新的独立 Verification 已通过修正手册及有限本地教程验收，QA1 失败保留；Human Owner 最终验收待定。Windows 适配、Linux 验证、现场托管与长稳仍分别推进。 |
| FF-001 | `qa_passed`（r4） | [r4 Python 应答校验及双语言运行时](plans/FF-001-dual-runtime-demo01/spec.md) | 实际 fresh QA2 已通过双版本本地 AC01–AC15，独立关闭三项 Rust QA1 缺陷；正式/隔离 Rust 全18项通过。未变的 Python48 原 QA1 全量证据已核准，另完成新环境构建/单元/gate/CLI 复验。QA1 qa_failed/历史保留；Human Owner 最终验收、现场及长期运行验证待定。 |
| ARCH-TOOL-001 | `draft` | [r2 讨论基线](plans/ARCH-TOOL-001-field-flow-runner/spec.md) | PM 固化独立实现、长期运行要求及 CA 关系，完整保留 r1；基线保持不变，实施状态归 [FF-001 bundle](plans/FF-001-dual-runtime-demo01/spec.md)。 |
