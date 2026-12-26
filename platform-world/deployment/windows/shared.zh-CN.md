# Win11 首装与切换 · Python + TS 和 C# + JS 共用一个库

[English](shared.md) · [单套安装及故障恢复](README.zh-CN.md)

用于 Windows 11 x64 上的全新 Docker 环境。只执行一次安装，生成一个 MySQL 8.4.6 实例、一个随机命名的业务库和一个 admin。先验证 C#，再停掉它，最终运行 Python。Windows 实机联调尚待验证，首次使用请先在隔离机演练。

| 组合 | 本机入口 | 数据库账号及范围 |
| --- | --- | --- |
| Python + TS | http://127.0.0.1:18081 | pwpython，仅业务库增删改查 |
| C# + JS | http://127.0.0.1:18082 | pwapp，默认单库增删改查，TLS VerifyFull |

无需编辑 .env、填写 UUID、准备 PW-images.json、执行 SQL 或在 Windows 安装 Python、.NET 和 MySQL。已有 Windows MySQL 和手建的 pw_ics 不会被接管。原先手授的高权限迁移账号不会自动收权，请 DBA 单独核实并收回不用的临时权限。

## 1. 准备主机

用同一 Windows 用户运行 Docker Desktop 的 Linux 容器和 PowerShell 7.4+。准备 Git、Node 22.19.0、pnpm 11.11.0。Compose 需支持 !reset 和 !override。系统盘留出至少 3 GiB，另计镜像、依赖、业务数据及备份。需要访问 Docker、GHCR、MCR、NuGet、Python 和 pnpm 依赖源。使用无空格的英文路径，保持 18081、18082 空闲。

在含本次改动的干净提交上打开 PowerShell。按实际源码位置更改第一行。以下命令只核对环境。

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
git rev-parse HEAD
git status --short
.\pw.ps1 help
node -v
pnpm -v
docker --context desktop-linux info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
```

预期 Git 无改动，帮助中有 `install -Backend shared`，Docker 为 Linux x86_64/amd64。若帮助缺少 shared，当前检出版本尚未包含新入口。若已有 `%LOCALAPPDATA%\AIIS\PW`，先核实所属安装，不要删除或覆盖。

## 2. 只安装一次

```powershell
.\pw.ps1 install -Backend shared
```

1. 核对提交，默认 Daily 时输入 DAILY 确认读写，也可选择 ReadOnly。只有已获准新建独占实例、持续开启触发器创建参数、临时迁移授权、建表及创建管理员时才输入 `APPROVED`。迁移期间的目标库 SELECT、SHOW VIEW、TRIGGER、EVENT 只授给新实例内的受限来源。
2. 等待脚本下载 MySQL 和 Nginx 镜像。在遮蔽提示中输入 12–20 字符的 admin 密码，妥善保管。脚本生成两个应用账号、密钥和证书，构建两套应用。Python 在 Linux 容器内执行一次 Alembic 迁移并初始化管理员。迁移及初始化账号收权并锁定，触发器定义者保留必要表权限。
3. 等待退出码 0 和最后的 `running`。中途看到 18082 是 C# 登录和计划查询探测。最终打开 [Python 登录页](http://127.0.0.1:18081/login)，用 admin 登录，打开计划和实绩列表。首次空列表正常。健康接口只证明服务存活。
4. 将 `%LOCALAPPDATA%\AIIS\PW\recovery.key` 单独离线保管，确认可读后移走本机副本。保留 key.protected、state.json、迁移记录、证书、镜像和卷。数据库证书有效期一年，提前安排轮换。

当前通用实绩上报不需要 PERFORMANCE_INTEGRATION_* 或 PLC 文件。采集、观测、消费者等独立接入默认关闭。共库首装只启用基础能力。仅限本机，禁止将数据库或未限制来源的上报接口直接对外开放。

## 3. 切换与验收

先停上游写入并核清在途请求。按顺序执行，每一步都要退出码 0。切换后重新登录，不复用令牌，不重放结果未知的请求。

```powershell
.\pw.ps1 stop
if ($LASTEXITCODE -eq 0) { .\pw.ps1 start-csharp }
```

打开 [C# 登录页](http://127.0.0.1:18082/login)，用同一个 admin 登录。核对计划和实绩列表。获准写测试数据后，可先在 Python 录入一条测试计划，记下单号，再到 C# 核对同号记录、状态和时间。不要在 C# 重复提交。两个空列表或健康检查不足以证明业务数据一致。

切回 Python：

```powershell
.\pw.ps1 stop
if ($LASTEXITCODE -eq 0) { .\pw.ps1 start-python }
```

重启 Windows 后在相同目录运行 `.\pw.ps1 start`，恢复上次选中的组合。两组不同时运行。切换不会重新迁移或重置管理员。

## 4. 备份与故障处理

- 停写后运行 `.\pw.ps1 stop`，成功后运行 `.\pw.ps1 backup`。备份完成后仍为停止状态。把 backups 下的 .pw 包、输出摘要和离线密钥分开保管，再运行 `.\pw.ps1 start`。备份按 C# JS 记录共库数据和 C# 配置，另保留 Python 部署配置和同版源码。现有恢复演练只验证独立恢复库，不重建整套双应用。
- 共库模式不支持单套 update。已有库升级须单独核对两端兼容性并走 Python Alembic 升级流程，禁止用 install 升级。
- 失败时保留最后阶段、脱敏错误和退出码，不发密码、完整配置或原始转储。若在 migration、bootstrap-csharp 或 backup 中断，先确认原进程退出，再按[中断处理](README.zh-CN.md#恢复及中断)隔离并确认收权。不要直接重跑首装、删卷、改版本号或手工补表。
