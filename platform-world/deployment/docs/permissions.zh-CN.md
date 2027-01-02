# Win11 和 Linux 外置 MySQL 部署权限

## Python 升级

新输入只填两个动作数组。旧版默认 legacy，逐角色比对旧有效操作与新授权，检查原先被忽略的键。显式 legacy、退役键、混用或未知动作均须人工迁移，禁止自动映射。旧显式 actions 可读，删行前显式补齐所有已隐含的读权。省略模式时，同一角色的 `scheduling.write` 或 `scheduling.config` 必须同时列出 `scheduling.read`。原先未批准读取时停止并审核。重启、重新登录后同时核会话能力和受保护请求。禁止搭配缺省 legacy 的旧镜像。

[English](permissions.md) · [Win11 操作手册](../windows/external.zh-CN.md) · [Linux 操作手册](linux-prod.zh-CN.md)

### 仅核对历史 Python + TS 权限覆盖

当前部署直接看第 1 节和[新旧路径对照](configuration.zh-CN.md#env-paths)。只有曾从 Python 的 `.env.docker.*` 转移过授权、且下表两份文件仍在的站点，才需要从 `platform-world/deployment/` 运行对应命令。它只比较表中两列，**不会检查当前的 `backend-python/.env.dev` 或 `backend-python/.env.prod`**。新装、日常更新均无需补建旧文件。

| 场景 | 最早的覆盖文件 | 命令对照的过渡文件 | 历史权限只读核对 |
| --- | --- | --- | --- |
| Docker Dev | `../backend-python/.env.docker.dev` | `.env.dev` | `node windows/permissions.mjs check-migration dev` |
| 外置 MySQL 托管 Prod | `../backend-python/.env.docker.prod` | `python-typescript/.env.prod` | `node windows/permissions.mjs check-migration prod` |

先私下保留原输入和获准版本。命令仅比较原文件中显式设置的角色。若缺键、冲突或授权含义不清，停下核对。向现行路径整理时，逐角色核对本站实际授权，只转移已批准的有效数组，按上方规则补齐隐含的读取权限。勿搬入旧模式行、密码、JWT、数据库连接或闲置的 Python + JS 设置。切换后按角色复核，确认可回退后再归档无人引用的文件。手工 Compose Prod 仍只在 `PW_ENV_FILE` 指向的私有 `app.env` 中维护 API 授权。

## 1. 编辑部署机上的两个文件

以下路径相对 `platform-world`。`external.ps1` 和 `linux-prod.sh` 共用这套规则。仅配置当前组合，保留已有 Logo。缺文件时只写需要的键。仅改权限时不要照抄端口示例，以免改变现有绑定。已有同名键就原位修改，不要重复添加。所有本机文件均由 Git 忽略。

| 组合 | 页面权限 | API 动作权限 |
|---|---|---|
| python-ts | `frontend-typescript/.env.prod` | `backend-python/.env.prod` |
| csharp-js | `frontend-javascript/.env.prod` | `backend-csharp/.env.prod` |

Win11 在 `platform-world/deployment/windows` 打开 Python + TS 的配置。记事本询问时创建文件，保存时不要追加 .txt。Linux 从 `platform-world/deployment` 使用编辑器打开上表文件。

```powershell
notepad ..\..\frontend-typescript\.env.prod
notepad ..\..\backend-python\.env.prod
```

**前端示例**。主管可进入计划和实绩列表，操作员只能进入实绩列表。

```dotenv
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["performance.list"]'
```

**后端示例**。主管获得计划和实绩的读写动作，操作员获得实绩读取动作。Python + TS 的外置安装器将下方两个数组写入版本 `app.env`。配置文件可只写要改的角色，保留已有地址和端口。C# 由脚本生成私有 runtime.json 的 Auth 配置。无需填写数据库凭据、签名密钥或修改模块开关。

```dotenv
SUPERVISOR_API_PERMISSIONS_JSON='["plan.write","performance.write"]'
OPERATOR_API_PERMISSIONS_JSON='["performance.read"]'
```

使用单行 JSON 字符串数组，键区分大小写。首次部署默认两个角色都为空。更新时缺少文件或某个键，沿用该版本对应的授权。要明确撤销，写 `[]`。例如同时将操作员两行改为 `'[]'` 可清空其页面和动作。旧站点首次升级前，检查本机遗留同名文件中有无历史授权。不要直接编辑站点生成的版本文件、base.env 或 Docker 卷。

## 2. 应用或回滚

首次安装直接按手册 deploy 和 start。已有站点先暂停上游并排空写入，再按需选一行。两端一起改时执行一次 update，确保一次 rollback 能同时还原。C# + JS 把 python-ts 替换为 csharp-js。

| 目的 | Win11 PowerShell | Linux Bash |
|---|---|---|
| 仅页面 | `.\external.ps1 update-web python-ts` | `bash linux-prod.sh update-web python-ts` |
| 仅 API | `.\external.ps1 update-backend python-ts` | `bash linux-prod.sh update-backend python-ts` |
| 两端一起 | `.\external.ps1 update python-ts` | `bash linux-prod.sh update python-ts` |
| 回到上一版 | `.\external.ps1 rollback python-ts` | `bash linux-prod.sh rollback python-ts` |

更新会从当前提交重新构建所选组件，仅 update 和 update-ports 应用端口变化。只改端口用 update-ports，它不重读授权。单独 start 也不重读。原本停机的组合更新后仍停机，需要时执行 start。运行 status 后强制刷新并重新登录，用已有主管和操作员账号核对菜单和允许的只读请求。不要用 admin 验证角色限制。遇到 403 时核对动作、模块、角色上限和业务条件。没有账号时请由管理员按现有用户管理流程处理。

回滚切换到上一版页面、后端运行配置和端口，可能恢复已撤销的权限。先确认允许恢复。不会改写本机 env、Git 或数据库。下次更新前同步修正 env。C# 更改动作时需要保留站点 ca.pem，脚本会另建版本配置卷并复用日志卷。不要清理上一版依赖。

## 3. 两套版本的页面 ID 与动作键

下表按业务域列出可配置键，横线表示没有独立对应项。页面权限控制菜单与路由，接口仍按实际请求授权，跨域请求可能需要额外动作。采集写入、DAA、SMA、第三方凭据及管理员专用接口不由页面数组授权。

| 业务域 | 可授权页面 ID | API 动作键 |
|---|---|---|
| 计划 | `plan.list` | `plan.read` · `plan.write` |
| 实绩 | `performance.list` | `performance.read` · `performance.write` |
| 监控 | `monitor.temperature` · `monitor.drive` · `monitor.cleaning` | `monitor.read` |
| 设备 | `equipment.production-parameters` · `equipment.drive` · `equipment.temperature` · `equipment.cleaning` | `equipment.read` |
| 能耗 | `monitor.energy` | `energy.consumption.read` |
| 能源单价 | `auxiliary.price` | `energy.pricing.read` · `energy.pricing.write` |
| 班次 | `auxiliary.shift` | — |
| 排程（菜单需启用） | `scheduling.calendar` · `scheduling.records` · `scheduling.config` | `scheduling.read` · `scheduling.write` · `scheduling.config` |
| 质量 | `quality.list` · `quality.spc` · `quality.control` | `quality.read` · `quality.write` |
| 停机记录 | `auxiliary.stop` | `maintenance.stop_records.read` · `maintenance.stop_records.write` |
| 维修记录 | `maintenance.fault` · `maintenance.log` | `maintenance.records.read` · `maintenance.records.write` |
| 采集数据 | `acquisition-data.realtime` · `acquisition-data.history` | — |
| 用户 | `system.user` | `user.read` · `user.write` |
| 项目 | — | `project.read` · `project.write` |
| 系统字典 | — | `system.dictionary.read` · `system.dictionary.write` |
| 控制范围（仅 Python） | — | `control_agent.scopes.read` |

**仅管理员页面**，不得加入角色数组。

`plan.shared-fields` · `plan.local-fields` · `performance.shared-fields` · `performance.local-fields` · `quality.local-fields` · `maintenance.fields` · `maintenance.types` · `acquisition-data.sources` · `monitor.observations.admin` · `monitor.observations.data` · `equipment.observations.admin` · `equipment.observations.data` · `energy.observations.admin` · `energy.observations.data`

- `admin` 可进入已启用页面。操作员页面必须是主管页面的子集。排程页面仅在已启用排程的版本可用，写入权限不会自动启用模块。
- `.write` 和 `.config` 分别包含同域 `.read`，彼此不互含。展开后操作员动作须为主管子集。操作员最终不能获得 `plan.write` 或 `user.write`。
- C# 外置运行不启用 ControlAgent。原有只读模式、Daily 写入名单及管理员专属限制继续生效。例如 user.write 不会使 C# 生产版开放用户管理写入。
