# C# 后端计划

English：[PLAN.md](PLAN.md)。此处链接仓库根目录和 PW 的原始任务记录。

| 任务 | 状态 | 范围与下一门槛 |
| --- | --- | --- |
| [ARCH-BE-011 r3](../../plans/ARCH-BE-011-dotnet-local-environment-loading/spec.md) | owner_accepted | 2026-12-21 已终验原生配置、开发启动与日志的隔离无库范围，临时资源已清退。 |
| [ARCH-BE-019 r1](../plans/ARCH-BE-019-csharp-swagger-ui/spec.md) | owner_accepted | 2026-12-22 已终验 Swagger UI、双入口与无库浏览器验证，临时资源已清退。 |
| [ARCH-BE-020 r2](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | owner_accepted | 2026-12-22 用户终验，QA2 通过 42 项无库测试和 105 项进程验证。任务临时资源已回收。 |
| [ARCH-BE-020 r3](../plans/ARCH-BE-020-csharp-dotenv-startup/spec.md) | draft | C# 原生配置优先与 Python .env 回退。仅提审开发环境数据库配置与独立部署边界。Docker 和 Windows EXE 另批。 |
| [ARCH-BE-021 r2](../plans/ARCH-BE-021-csharp-docker-delivery/spec.md) | draft | 原生配置，开发与生产共用镜像。020 r2 已终验，待本规格批准，Docker 操作另批。 |
| [ARCH-BE-022 r2](../plans/ARCH-BE-022-csharp-api-migration-inventory/spec.md) | owner_accepted | 2026-12-22 用户终验，确认 12 批 240 项操作及依赖。临时资源已回收。 |
| [ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) | owner_accepted | 2026-12-22 用户终验四项认证与隔离无库 JS 联调，临时资源已回收。5190 未切换。 |
| [ARCH-BE-024 r1](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md) | owner_accepted | 2026-12-22 用户终验 A+B。C 暂停，专属验证资源已回收，5190 未切换。 |
| [ARCH-BE-025 r1](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | owner_accepted | 2026-12-22 用户终验 A+B，专属资源已回收。未接入真实 dev，5190 未切换。 |
| [ARCH-BE-025 r2](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | dev_blocked | C# 真实 dev 只读认证诊断（C1）。C1.1 未确认合规专用只读账号，已停止。C1.2 未批准。 |
| [ARCH-BE-025 r3](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | implementation_in_progress | C# 核验现有 Python 应用账号与只读认证（C1）。C1.1 已恢复，待本人在本机确认目标、网络与应用账号。尚无权限结论。 |
| [ARCH-BE-025 r4](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md) | draft | C# 只读预检代填 Python 应用账号。待批准 C1.1。仅从本机 Python 配置提取四项非密码字段，网络风险由本人确认。 |
| [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md) | owner_accepted | C# 任务字段、计划管理与旧模块清退。2026-12-22 用户终验 A+B，专属资源已清退。未接真实库或切换前端，C、D 另批。 |
| [ARCH-BE-027 r1](../plans/ARCH-BE-027-python-csharp-configuration-guide/spec.md) | qa_passed | Python 与 C# 后端配置对照指南。双语指南与六处入口已通过静态验证，待用户终验。未读取真实配置或连库。 |
| [ARCH-BE-028 r5](../plans/ARCH-BE-028-csharp-full-api-parity/spec.md) | implementation_in_progress | C# 全量 API 复刻与 JS、TS 联调。首轮 QA 未通过，开发修复 F01、F03、F04。F02 暂停，待分页合同增量修订。 |
| [ARCH-BE-017 r1](../plans/ARCH-BE-017-csharp-windows-delivery/spec.md) | draft | Windows x64 自包含目录、ZIP、双语教程及原生无库启动验证。标签自动构建另批。待批准。 |
| [ARCH-BE-008 r1](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md) | qa_passed | 新 fresh QA2 独立 A11、专属 MySQL 及 291 正式 HTTP 检查通过，F-QA1-001 关闭、QA1 历史保留。待 Human Owner 最终验收；无认证，未进入生产采用。 |

在办任务汇总见 [PW PLAN](../PLAN.zh-CN.md).
