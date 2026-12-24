# C# 后端计划

English：[PLAN.md](PLAN.md)。此处链接仓库根目录和 PW 的原始任务记录。

| 任务 | 状态 | 范围与下一门槛 |
| --- | --- | --- |
| [ARCH-BE-011 r3](../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) | owner_accepted | 2026-12-21 已终验原生配置、开发启动与日志的隔离无库范围，临时资源已清退。 |
| [ARCH-BE-019 r1](../plans/ARCH-BE-019-csharp-swagger-ui/spec.md) | owner_accepted | 2026-12-22 已终验 Swagger UI、双入口与无库浏览器验证，临时资源已清退。 |
| [ARCH-BE-020 r2](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | 2026-12-22 用户终验，QA2 通过 42 项无库测试和 105 项进程验证。任务临时资源已回收。 |
| [ARCH-BE-020 r4](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | JS 与 C# 原生独立开发启动。r4 隔离验证已终验，临时环境已回收。未启用或切换。 |
| [ARCH-BE-020 r5](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | JS 与 C# 本机原生启动换版。本人已终验，保留现用原生只读服务、配置及回退入口。终端仍占用的状态文件待释放后回收。 |
| [ARCH-BE-021 r3](../plans/ARCH-BE-021-csharp-docker-delivery/spec.md) | owner_accepted | JS 与 C# Docker 部署。A+B 已终验，隔离测试库及专属资源已清退。未现场部署。 |
| [ARCH-BE-022 r2](../plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) | owner_accepted | 2026-12-22 用户终验，确认 12 批 240 项操作及依赖。临时资源已回收。 |
| [ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) | owner_accepted | 2026-12-22 用户终验四项认证与隔离无库 JS 联调，临时资源已回收。5190 未切换。 |
| [ARCH-BE-024 r1](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md) | owner_accepted | 2026-12-22 用户终验 A+B。C 暂停，专属验证资源已回收，5190 未切换。 |
| [ARCH-BE-025 r1](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | 2026-12-22 用户终验 A+B，专属资源已回收。未接入真实 dev，5190 未切换。 |
| [ARCH-BE-025 r2](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | dev_blocked | C# 真实 dev 只读认证诊断（C1）。C1.1 未确认合规专用只读账号，已停止。C1.2 未批准。 |
| [ARCH-BE-025 r3](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# 核验现有 Python 应用账号与只读认证（C1）。C1.1 已恢复，待本人在本机确认目标、网络与应用账号。尚无权限结论。 |
| [ARCH-BE-025 r4](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | draft | C# 只读预检代填 Python 应用账号。待批准 C1.1。仅从本机 Python 配置提取四项非密码字段，网络风险由本人确认。 |
| [ARCH-BE-025 r5](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# 共用现有开发库与 JS 5190 接入。本人已在独立副本验证 5190 只读登录、本人信息、计划及实绩列表，使用现有 3307。待正式整合和独立核验。 |
| [ARCH-BE-025 r6](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | qa_passed | JS 5190 设备、监控、能源和采集查询。本机只读副本通过定向核验。用户确认设备、监控、能源和采集可查。正式合入待 028 解冻，未终验。 |
| [ARCH-BE-025 r7](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | qa_passed | JS 5190 日常业务增改删。本机 5190 已按原权限接通 74 个写入操作。定向无库复核通过，未在 dev 试写。正式合入待 028 解冻。 |
| [ARCH-BE-025 r8](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | JS 5190 与 C# 正式源码整合。本人已终验正式整合与本机 API 接通。5190 → 18108 → 3307 保持日常模式，已清退 025 临时副本，保留现用配置。未试写，028 继续暂停。 |
| [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md) | owner_accepted | C# 任务字段、计划管理与旧模块清退。2026-12-22 用户终验 A+B，专属资源已清退。未接真实库或切换前端，C、D 另批。 |
| [ARCH-BE-027 r1](../plans/ARCH-BE-027-python-csharp-configuration-guide/spec.md) | qa_passed | Python 与 C# 后端配置对照指南。双语指南与六处入口已通过静态验证，待用户终验。未读取真实配置或连库。 |
| [ARCH-BE-028 r6](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md) | qa_failed | C# 全量 API 复刻与 JS、TS 联调。QA2 发现 PW145、146 错误次序差异，未终验。本人决定不再继续全量 QA。专属环境和测试数据已清退，保留正式源码和历史证据。 |
| [ARCH-BE-017 r2](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | owner_accepted | JS 与 C# Windows x64 交付。A 已终验，保留 delivery04 交付包，已回收测试资源。B 实机未批。 |
| [ARCH-BE-017 r3](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | draft | Windows x64 实机验证 B。只用已终验的 delivery04。待指定实机、独立合成库、只读权限和时间。 |
| [ARCH-BE-008 r1](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md) | qa_passed | 新 fresh QA2 独立 A11、专属 MySQL 及 291 正式 HTTP 检查通过，F-QA1-001 关闭、QA1 历史保留。待 Human Owner 最终验收；无认证，未进入生产采用。 |

在办任务汇总见 [PW PLAN](../PLAN.zh-CN.md).
