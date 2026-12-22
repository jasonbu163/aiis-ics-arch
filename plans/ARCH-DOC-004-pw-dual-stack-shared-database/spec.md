Task ID: ARCH-DOC-004
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-DOC-004 r1，PM 完成 R4 后交 Development 按 STD 更新文档并自检。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Capability: PW 双版本开发、共用业务库与结构维护规则
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 第 4 节及根 Development Lifecycle Workflow
Related Task: ARCH-BE-022, ARCH-BE-024, ARCH-BE-025

# PW 双版本开发与共库原则

## 1. 目标与范围

按 Human Owner 的后续决定，统一 PW 新功能开发顺序和数据库职责，解除 [BE-022 r2](../../platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) 未来联调建议中的冲突。ARCH-DOC-003 r1 验收独立保留。

正文白名单如下。双语前缀各仅指现有 `.md` 和 `.zh-CN.md`，只改相关段落。

| 写入者 | 路径 | 内容 |
|---|---|---|
| Development | `AGENTS.md` | PW 长期工程规则与授权边界 |
| Development | `README`、`ROADMAP`、`PLAN` | 总览、路线与阶段，区分默认链路和目标配对 |
| Development | `platform-world/README`、`platform-world/PLAN` | 两版本关系、验证顺序和当前进度 |
| Development | `platform-world/backend-python/README`、`platform-world/backend-python/app/README`、`platform-world/backend-csharp/README` | Alembic 归属、EF Core 映射与既有隔离限制 |
| PM | `platform-world/plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md` | 仅按 R4 增补后续决定 |

本单角色文档按 STD 分工。主会话仅机械同步根 PLAN 和 plans/README 双语任务行，与正文分开核对。

## 2. 要求

1. **R1 开发顺序。** PW 新功能先用 TS + Python 实现并验证，再由 JS + C# 按同一业务规范、API 合同和验收用例独立复现。分别记录各版本结果和差异。持久化业务只验证获准方向。双方均有相应读写权限时，以不同业务样本证明 Python 写、C# 读和 C# 写、Python 读。单方负责写入时只验允许方向，例如 BE-025 用户维护仅归 Python，C# 仅按批准范围使用认证数据。按适用范围核对业务键、字段、权限、状态、时间和错误语义。单侧通过只证明该侧。
2. **R2 数据职责。** 同一环境两后端共用同一 MySQL 业务库和表，不维护常驻第二库。共享业务库的结构变更只走显式获批的 Python Alembic 迁移链。现有 schema-maintenance 的 initialize、upgrade 按 SQLAlchemy metadata 直接补建缺失整表，不调用 Alembic，不得用于替代共享库迁移。保留其他已授权隔离场景和非 DDL 维护边界，不声称已修改或禁用工具。C# EF Core 映射既有结构，不自动建表、迁移或另建迁移链。保留目标库身份、授权和模块实际结构兼容校验，不用全库固定 revision 限制日常读写。允许按任务临时隔离验证。一次业务只经一个后端提交一次，禁止双写、失败换端补写和结果未知时自动重试。共库不推定会话互通，切换需重新登录。
3. **R3 现状。** 修正 ROADMAP 的 TS 占位及过时阶段描述，历史快照标明时点。FE-016 r1 已验收，TS 5191、JS 5190 默认仍接 Python 8000。JS + C# 是目标配对。按 PW 任务证据复核 BE-020 r2 原生配置已验收、021 r2 草案、022 r2 清单已验收、023 r2 隔离无库联调已验收、024 r1 仅 A+B 验收且 C 暂停、025 r1 仅 A+B 已批在途（两套隔离验证库）。实施和交接时复核最新记录，禁止由隔离验证推导真实 dev 接入、写入或全量兼容。保留 BE-007 旧切片隔离边界。C# README 的 BE-024 独立初始化仅限隔离验证，不适用于共享业务库。
4. **R4 历史衔接。** 本单获批后由 PM 在 BE-022 §2 开头插入带实际日期、来源链接和适用范围的取代说明。明确 §2 第 2 项独立开发库、切换段独立库身份及全面禁止共库改按 R2，改验获批目标库身份、结构兼容和 R1 允许方向的交叉读写。第 3 项 TS 不阻断仅限存量清单排期，新增功能遵守 R1。§3 后续隔离验证及旧 tasks、checklist 的独立库表述按原时点理解。保留 R02 匿名切片 `plans.coil_no` 不得直接接入 `plan_main.task_no` 的限制，以及正式认证授权、匿名绕过封堵、实绩锁查、字段历史保护、同号与无同号回查、单独批准 5190 切换、无自动回落和回退核账条件。原 r2 全文、元数据、A–L 共 240 项及审批历史可原样还原，不重开终验。

## 3. 验收与排除

- AC1 对照 R1–R3 检查中英文入口、图表、链接及状态来源一致，可分别回答当前默认去向、目标配对、谁改表、如何验证、哪些尚未授权。
- AC2 对照 R4 核验取代范围，移除新增说明后与修改前 r2 逐字节一致，旧 tasks、checklist 和证据无改动。记录修改前基线、逐文件差异、链接与空白检查命令及退出码，含新增文件。
- AC3 仅做文档静态核验。不改 ACQ-001、其他任务、公开合同、实现、测试、配置或迁移。不读取真实配置、不运行服务、Docker 或业务验证，不接库、写库、切换、部署或发布。真实接入、写入、迁移和切换分别留待明确授权。

## 4. 交接、风险与历史

按 `aiis`、`project-governance` 执行，后端职责核对使用 `backend-arch`。Human Owner 批准 r1 后，PM 先完成 R4，Development 按白名单更新正文并在 tasks.md 自检交接，fresh-context Verification 独立复核全部差异并写 checklist.md，最后交 Human Owner 终验。

BE-025 等并行工作可能改变现状。逐段保留他人改动，遇范围冲突交 PM 修订。回退仅撤本单增量，保留历史证据。临时资源限仓根 `.local/ARCH-DOC-004/`，交接列明，验收后按归属清退。

2026-12-22 Asia/Shanghai，Human Owner 原话「好的，批准 ARCH-DOC-004 r1，按 STD 实施。」获批草案 SHA-256 为 `d545f7e410a9ab52f28a67a54e0e3674d3063f5544b9c68d6c30ff241a8580bf`。批准仅限本单文档范围。
