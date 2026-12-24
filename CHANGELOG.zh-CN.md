# 变更日志

English version: [CHANGELOG.md](CHANGELOG.md)

## 未发布

### 相对 1.0.0 的源码变化

- 工程入口已迁至 [Platform World](platform-world/README.zh-CN.md) 和 [Automation World](automation-world/README.zh-CN.md)。升级前更新旧脚本中的后端、前端和 Control Agent 路径。已有 Field Flow Studio 安装需保留应用标识和用户配置。
- PW 新增 TypeScript 客户端与 C# 后端，保留 JavaScript 与 Python。两个前端按模块装配路由与权限。Python 提供计划、实绩、观测、能耗和质量接口。共享 MySQL 的结构变更必须显式批准并通过 Python Alembic 执行。切换后端后重新登录，禁止失败换端补写。
- AW 将采集与语义映射分别交给 DAA 和 SMA，提供设备模拟器、共享控制台组件、Field Flow Studio 与独立运行时源码。采集默认使用 v2（512 点）。仅在目标就绪并登记来源后启用 v3（1024 点）。见[采集指南](docs/acquisition-data-guide.zh-CN.md)。
- [独立交付](platform-world/deployment/README.zh-CN.md#独立现场交付)采用 JS 或 TS 静态资源和 Python 容器。更新时保留旧资源并最后替换入口页。修改构建变量需重新构建。现场代理、证书、备份恢复与目标平台需分别核验。

### 候选与限制

- 本地候选包括 C# 容器、Windows x64 自包含 ZIP 的构建入口及统一运维脚本，尚待选入正式提交。先前验包和 Mac 演练仅覆盖对应快照。Windows 实机和 C# 统一运维两组联调待验。C# 全量 API 一致性未通过，观测接口在缺参且缺配置时存在错误次序差异。
- [多平台交付](docs/multiplatform-build-and-delivery.zh-CN.md)的 SMA 手动工作流仍是本地候选，已做合成检查，尚无托管试包或自动 Release。

## 1.0.0 — 源码基线

- 建立 AIIS ICS Architecture 公开源码基线。
- 将 Core 后端、JavaScript 前端、Control Agent、工具和公开合同与使用方项目工作分开。
- 将 Core migration 重建为覆盖十四张 Core 表的单一 `d4e6f8a0b2c4` root，表结构变化继续通过显式 Alembic 任务管理。
- 采用固定名称、MySQL `8.4.6`、源码 bind、一次性 migration 与 bootstrap 默认关闭的 Docker 开发栈。
- 在历史空 volume runtime 证明获接受后，从当前仓库活动入口移除已失效的一次性 Docker smoke 表面。
- 记录 manifest opt-in、route/locale 自动发现以及数据库/PLC/运行时边界。
- 将 `docs/` 建立为根 PLAN 管理的跨仓库长期指引索引，多项目指南使用其 canonical 路径，同时 `contracts/` 继续作为根目录 Core 合同中心。
- 将前端模块组装和 Control Agent 打包配置记录为独立后续工作流。

本条只记录 source-only 状态。`main` 继续作为开发线；大版本维护线使用字面名称，首条为
`release/1.x.x`，每个精确版本使用不可变的 annotated tag，例如 `v1.0.0`。首次发布准备必须先将
`main` 推送成功，再从同一个 release commit 创建 `release/1.x.x` 与 `v1.0.0`。本条不声称这些 refs
已经发布。1.0.0 不包含托管 GitHub Release、构建产物、部署或生产就绪声明。
