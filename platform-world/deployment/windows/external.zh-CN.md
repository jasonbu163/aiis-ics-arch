# Win11 外置 MySQL · 初始化 pw_ics，独立部署 Python + TS 或 C# + JS

Python 安装或更新前核对[公开路径与隔离](../docs/configuration.zh-CN.md#python-换版前检查)及[有效授权](../docs/permissions.zh-CN.md)。保留原镜像和配套配置供回退。

[存储、兼容性与恢复](../docs/storage.zh-CN.md)

[新机器无代理安装指南 · Mac、Win11、Linux](../docs/install.zh-CN.md)

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](../docs/dev.zh-CN.md)

[生产页面和 API 权限配置、键清单与回滚](../docs/permissions.zh-CN.md)

[English](external.md) · [自带数据库的独立方案](shared.zh-CN.md)

已有 Windows MySQL 和空库 `pw_ics` 时，只用本页的 `external.ps1`。不要执行 `pw.ps1 install`。Docker 负责 Linux 维护工具、应用和 Nginx，不创建、停止或删除 MySQL。两套均为可独立部署的生产版本，默认共用 pw_ics_app 单库 CRUD。只上 Python + TS 做完第 4 节即可，无需 C# 镜像、证书或只读账号。同机安装两套时分时运行。

两台 Win11 的现场记录覆盖 Python + TS 与 Windows 原生 MySQL。这两次部署未验证 C# + JS 或新配置路径。参见[日常命令](#win11-ops) · [新旧配置对照](../docs/configuration.zh-CN.md#env-paths) · [两台 Win11 排障记录](../docs/troubleshooting.zh-CN.md#win11-external)。

## 0. 选择起点，准备 Win11

安装器交互读取凭据，生成站点私有配置和对应 `app.env` 或 `runtime.json`，无需另建 `.env.external`。从 `platform-world/deployment/windows/` 操作，按需[覆盖设置](../docs/permissions.zh-CN.md)。按[配置归属](../docs/configuration.zh-CN.md)分别在前端和后端目录填写 `.env.prod`。C# 另需 `ca.pem`。

| 当前状态 | 从哪里继续 |
|---|---|
| 首装，确认目标为空 | 按第 0–2 节准备工具、来源受限的账号和 `.\external.ps1 check`。成功后会保存本机站点配置。第 3 节与 DBA 配合完成授权、`.\external.ps1 init-db` 和收权。 |
| 新应用主机接入已核实的完整库 | 按第 1 节用 `.\external.ps1 attach -DbHost db.example.internal`，替换为实际主机。成功后跳到第 4 或 5 节。 |
| 本机已初始化、收权，组合尚未创建 | 进入第 4 或 5 节。若第一次 `deploy` 在前端测试失败，先修复构建问题并确认未创建该组合，再从 `deploy` 继续。遇到 `Checkout changed` 先核对提交和迁移文件差异。 |
| 组合已创建 | 到[第 7 节](#win11-ops)查状态、启动或更新。Logo 见第 6 节，局域网与回滚细节见第 8 节。 |

沿用原 Windows 用户、仓库和 `%LOCALAPPDATA%\AIIS\PW-External`。不要修改 `external.json`、删除库或通过重新初始化修复应用故障。

### 代码和工具

先启动 Docker Desktop 并使用 Linux 容器。在 PowerShell 7 里按现场路径执行。已有仓库继续用原来的 origin（GitHub 或 Gitee 镜像）。新主机先用 Git 克隆获准的 main 仓库。

```powershell
Set-Location D:\ics-system\aiis-ics-arch
$changes = git status --short
if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Check local changes' }
git switch main
if ($LASTEXITCODE -ne 0) { throw 'Check main' }
git pull --ff-only origin main
if ($LASTEXITCODE -ne 0) { throw 'Check origin/main' }
git log -1 --oneline
git status --short
$PSVersionTable.PSVersion
node -v
pnpm -v
docker version
docker compose version
docker context show
Set-Location .\platform-world\deployment\windows
```

git status 应为空。有本地改动先停下保留现场。确认提交正确、Docker 同时显示 Client 和 Server、上下文为 desktop-linux。此后所有脚本命令均在该 windows 目录运行。部署读取仓库的 `deployment/.env.external.example` 和 `deployment/python-typescript/app.env.example`，自动生成本机配置。不要复制开发机的 .env 或把密码写在命令行。

### 可选：国内下载源

**Docker Hub**。仅使用组织认可的镜像。Docker Desktop → Settings → Docker Engine，先备份原 JSON。保留其他键，把下例的 registry-mirrors 合并到顶层。已有同名数组时加入地址，避免重复键。[Docker 配置](https://docs.docker.com/docker-hub/image-library/mirror/) · [DaoCloud 公共服务与限流](https://github.com/DaoCloud/public-image-mirror)。

```json
{
  "registry-mirrors": ["https://docker.m.daocloud.io"]
}
```

确认可重启 Docker 后点 Apply & Restart。等引擎重新就绪，验证镜像源并拉取当前 Dockerfile 指定的 Python 镜像。

```powershell
docker info | Select-String "Registry Mirrors" -Context 0,5
docker pull python:3.11-slim@sha256:db3ff2e1800a8581e2c48a27c3995339d47bdf046da21c7627accd3d51053a93
```

看到镜像地址、对应 Digest 和下载成功或已是最新即可。恢复时还原原 JSON 并重启。此设置只覆盖 Docker Hub（Python、Nginx），不覆盖 ghcr.io 的 uv 镜像、Python 依赖或 pnpm。

项目默认使用国内源，pnpm 无需再做全局设置。已有配置可以保留。当前 PowerShell 设置 `$env:PW_SOURCE = 'official'` 可切回官方依赖源，Docker Hub 仍遵循上面的引擎设置。详见[源码、Dev 和 Prod 切源手册](../docs/sources.zh-CN.md)。

## 1. 检查现场

在 Win11 x64 使用 PowerShell 7.4+、Docker Desktop Linux 容器（desktop-linux）、Git、Node 22.19.0 和 pnpm 11.11.0。使用含本入口的干净提交和无空格英文路径，构建需要访问软件源。Compose 支持 !reset 和 !override。所有步骤使用同一 Windows 用户。每条命令成功后再继续。

在 Win11 本机用 MySQL Workbench 或 `mysql -u root -p` 登录，在密码提示中输入口令。无需从 Mac 连接 root，不要开放远程 root。先做以下只读检查。不要重新 CREATE DATABASE、删除账号或清库。

初始化与应用可分机进行。只有已完成迁移、核验业务结构且有有效 admin 的库，才可在另一台新应用主机用 `.\external.ps1 attach -DbHost 数据库主机名`，输入独立核实的 UUID 和应用密码，直接跳到第 4 或 5 节。attach 只核对身份、迁移版本和管理员，不补表或修复半迁移。空库必须走 check 和 init-db。

尚未建库或创建账号的主机只执行下方第一条 SELECT，再跳到本节的来源地址检查和新建账号步骤。已有账号按实际 Host 查询授权。下方两条带 `%` 的 `SHOW GRANTS` 只适用于确实存在的旧通配账号。

```sql
SELECT VERSION(), @@server_uuid, @@port, @@partial_revokes,
       TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW()) AS offset_seconds,
       @@log_bin, @@log_bin_trust_function_creators;
SHOW FULL TABLES FROM pw_ics;
SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='pw_ics';
SHOW GRANTS FOR 'pw_ics_mig'@'%';
SHOW GRANTS FOR 'pw_ics_app'@'%';
```

允许同实例保留其他业务库。首装仅要求目标库 `pw_ics` 为空（无表、视图、例程、触发器或事件）。MySQL 8 运行检查从 8.0.17 起，完整初始化从 8.0.29 起，包括 8.0.45 和 8.4.x。要求偏移 28800、partial_revokes=0。DBA 确认无指向目标库的外部依赖，初始化期间禁止并发写入和涉及目标库的跨库 DDL。单库账号看不到全部跨库依赖，已有库升级仍保留原审计要求。

如果之前授过全局权限，确认迁移账号无活动会话后，立即执行第 2 节前两条 SQL 锁户并收权。check 可在触发器信任关闭时查看来源地址，init-db 前按第 3 节处理。

进入仓库目录，按实际位置改第一行。脚本首次构建 Python 镜像，输入原 pw_ics_app 的密码。默认连接 host.docker.internal:3306。如需指定证书匹配的主机名或 IP，首次就使用 `.\external.ps1 check -DbHost db.example.internal -Port 3306`，后续 check 保持同一参数。

```powershell
Set-Location D:\ics-system\aiis-ics-arch\platform-world\deployment\windows
.\external.ps1 check
```

若原账号是 %，首次输出 client 后会拒绝宽泛授权，这是预期行为。记下 MySQL 看到的 Docker 来源 IPv4。若仅显示主机名，请 DBA 确认真实来源地址。若连不上，先核对监听、受限防火墙、密码及 Docker 到宿主机连通性。不要开放所有来源。

### 确认来源 IP（新主机或 client 显示 localhost）

排除其他本地 MySQL 连接后，用同一个 PowerShell 窗口一次执行下面三行。短连接仅用于确认 Docker 的来源地址。

```powershell
docker run -d --rm python:3.11-slim@sha256:db3ff2e1800a8581e2c48a27c3995339d47bdf046da21c7627accd3d51053a93 python -c "import socket,time; s=socket.create_connection(('host.docker.internal',3306)); time.sleep(8)"
Start-Sleep -Seconds 2
Get-NetTCPConnection -LocalPort 3306 -State Established | Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort
```

仅在确认对应连接的 RemoteAddress 为 127.0.0.1 时，用它替换所有 SOURCE_IP。其他环境按实际来源填写。来源不明时先由 DBA 核实。数据库连接目标仍是 host.docker.internal。

### 新主机尚无库或账号时

已建好的对象跳过。仅由 DBA 在确认来源后按需执行缺少的语句，替换密码占位符。两账号直接限制来源后跳过第 2 节的 % 改名操作，执行第 2 节末尾的 check。

```sql
CREATE DATABASE pw_ics CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'pw_ics_mig'@'SOURCE_IP' IDENTIFIED BY '<MIGRATOR_PASSWORD>' ACCOUNT LOCK;
CREATE USER 'pw_ics_app'@'SOURCE_IP' IDENTIFIED BY '<APP_PASSWORD>';
GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\_ics`.* TO 'pw_ics_app'@'SOURCE_IP';
```

## 2. 仅针对之前手建的两个专用账号

以下 SQL 仅适用于最初的两个 % 账号，确认没有其他使用者。把所有 SOURCE_IP 换成上一步核实的来源 IPv4。先核对现有权限，已改好的账号不要重复执行。库级授权把下划线转义为字面字符。保留原密码。若已临时收权，按实际状态跳过重复撤权。

```sql
ALTER USER 'pw_ics_mig'@'%' ACCOUNT LOCK;
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'%';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_app'@'%';
RENAME USER 'pw_ics_app'@'%' TO 'pw_ics_app'@'SOURCE_IP',
            'pw_ics_mig'@'%' TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT, INSERT, UPDATE, DELETE ON `pw\_ics`.* TO 'pw_ics_app'@'SOURCE_IP';
```

**空库首装确认。** 账号就绪后在 PowerShell 运行 `.\external.ps1 check`，保留首次指定的主机和端口。已通过且目标和授权未变可直接继续。应显示正确的 UUID、pw_ics、tables 0 和 Verified application connection。脚本将身份和应用配置写入受限的 %LOCALAPPDATA%\AIIS\PW-External。不要复制 Mac 的 .env，不要提交该目录。

## 3. 首装一次

保留两个窗口。A 是 MySQL 管理终端，B 是 `deployment/windows/` 下的 PowerShell 7。下表只说明顺序，按下文逐步执行一次。

| 顺序 | 窗口 | 继续条件 |
|---|---|---|
| 1 | B → A | `check` 通过且库、UUID、来源和空库状态均核实。确认停写后，DBA 记录原值，按需处理触发器限制，仅授予目标库临时权限并解锁迁移账号。 |
| 2 | B | 执行 `init-db`，复核屏幕上的目标，再确认 `INIT pw_ics`。按提示分别输入三种密码。 |
| 3 | A | 看到 `DBA: lock migrator` 就收权，无需等管理员创建。异常或中断也要先确认迁移进程已结束，立即恢复临时全局设置、锁户、核清残留会话并撤回临时授权。 |
| 4 | A + B | 迁移完整且三个触发器的定义者正确，才在保持锁户的情况下授予下列必要表权限。确认管理员有效且站点就绪后再部署。 |

确认目标库停写。若 log_bin=1 且 log_bin_trust_function_creators=0，由 DBA 评估实例上所有库的影响。仅在获准的窗口执行 `SET GLOBAL log_bin_trust_function_creators = 1;`，记录原值。未获准时停止。脚本不会自动调整全局变量，迁移账号无需 SUPER。

仅在初始化期间授予以下单库权限。

```sql
GRANT SELECT, SHOW VIEW, TRIGGER, EVENT, CREATE, DROP, ALTER, INDEX, REFERENCES, LOCK TABLES, INSERT, UPDATE, DELETE
  ON `pw\_ics`.* TO 'pw_ics_mig'@'SOURCE_IP';
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT UNLOCK;
```

在 PowerShell 运行：

```powershell
.\external.ps1 init-db
```

核对显示的 UUID、地址和库名，输入 `INIT pw_ics`，按提示输入迁移密码、应用密码、12–20 字符的 admin 密码。脚本运行 40 条 Alembic 迁移，目标 e4122104c101，再创建一次 admin。应用密码不能含单引号、反斜杠、美元符或换行。不要把密码放在命令行。

成功提示为 `pw_ics ready. Existing admin passwords are never reset.`。若提示 `Database already initialized`，停止重复初始化，按下方查询核对现状，原 admin 密码仍有效。

**无论成功、失败或中断，DBA 都要立即锁户、清理残留会话和撤权。** 先确认维护进程已结束。

若本次临时从 0 改为 1，DBA 立即执行 `SET GLOBAL log_bin_trust_function_creators = 0;` 并核对原值。

```sql
ALTER USER 'pw_ics_mig'@'SOURCE_IP' ACCOUNT LOCK;
SELECT ID,HOST FROM information_schema.processlist WHERE USER='pw_ics_mig';
-- 如有残留，由 DBA 确认后 KILL CONNECTION 对应 ID，并复查为零。
```

结果为空后再执行以下撤权语句。

```sql
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

仅在迁移完整、确认以下 3 个触发器的 DEFINER 都是该迁移账号后，保留锁定账号并补齐触发器运行权限。表级授权使用真实库名。

```sql
SELECT version_num FROM pw_ics.alembic_version;
SELECT username, role, is_active FROM pw_ics.users WHERE username='admin';
SELECT TRIGGER_NAME, DEFINER FROM information_schema.triggers
 WHERE trigger_schema='pw_ics' AND event_object_table='acq_plc_facts_history';
```

迁移版本应仅一行 e4122104c101。三个触发器应为 acq006_history_append、acq006_history_immutable、acq006_history_expiry，定义者均为 pw_ics_mig@SOURCE_IP。核对无误后才执行以下授权。部署前另确认有一行 admin、admin、1。

```sql
GRANT SELECT, TRIGGER ON pw_ics.acq_plc_facts_history TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_activation TO 'pw_ics_mig'@'SOURCE_IP';
GRANT SELECT ON pw_ics.acq_consumption_streams TO 'pw_ics_mig'@'SOURCE_IP';
GRANT INSERT ON pw_ics.acq_consumption_events TO 'pw_ics_mig'@'SOURCE_IP';
SHOW GRANTS FOR 'pw_ics_mig'@'SOURCE_IP';
```

**中断后先判定阶段。** 预检失败时，由 DBA 核实尚未执行 DDL、目标仍空、本机无未决迁移证据，纠正原因后再安排初始化。仅管理员步骤失败，且本机已记录迁移成功、尚未就绪时，才运行 `.\external.ps1 bootstrap`，已有密码不会被重置。部分 DDL、断电或状态未知时保留 `external.json`、迁移日志和证据卷，停止写入并与 DBA 核对。禁止重跑、删库、stamp、补表或切端重试。此入口不升级已有库。

## 4. 部署 Docker prod · Python + TS（当前推荐）

这里使用生产镜像和预构建 TS 静态资源，不启动开发服务器。deploy 只创建应用容器，start 才启动服务。两步都不会运行迁移。

```powershell
.\external.ps1 deploy python-ts
if ($LASTEXITCODE -ne 0) { throw 'Deployment failed' }
.\external.ps1 start python-ts
if ($LASTEXITCODE -ne 0) { throw 'Start failed' }
.\external.ps1 status
docker ps
```

核实下方状态后，按实际绑定打开登录页（默认 [18081](http://127.0.0.1:18081/login)），用首装设置的 admin 凭据登录，检查计划、实绩。通用实绩不需要 PLC 或观测配置。外置首装不会带入 Mac 的任何现场授权。

`Created python-ts` 表示容器已创建。启动前出现 `python-ts api/web false false` 属于已停止状态。`start` 成功后再看 `status`，预期 `python-ts api/web true true`。这两个值只表示容器运行状态，仍要核实健康接口和登录。若在 `test:modules` 失败，`install` 和 `check:modules` 已通过，保留站点和数据库，先查测试错误。摘要仅显示阶段、错误代码、可识别的相对路径与行号。完整输出可在本机复现。

```powershell
Push-Location ..\..\frontend-typescript
try {
  pnpm install --frozen-lockfile
  if ($LASTEXITCODE -eq 0) { pnpm test:modules }
} finally { Pop-Location }
```

若第 1 节构建 Python 镜像失败，在 windows 目录执行 `docker build --progress=plain -t pw-python-prod ../../backend-python` 定位下载阶段。原始日志仅本机查看，分享前移除密码、令牌、连接串及私有路径。

## 5. 另一种生产选择 · C# + JS

可以直接在第 3 节后执行，或在独立应用机 attach 后执行。默认 Daily 使用 pw_ics_app 和单库 SELECT、INSERT、UPDATE、DELETE，无需第三个账号。C# 按现有服务动作名单及角色权限写入，不开放额外业务接口。数据库初始化与部署预检用 Python 维护镜像，C# 启动及日常运行无需 Python 服务。

将 MySQL 签发 CA 的公开证书放到 `%LOCALAPPDATA%\AIIS\PW-External\ca.pem`。证书 SAN 要匹配 check 或 attach 的地址，不能关闭 VerifyFull。若只部署 Python，本节可全部跳过。若本机已有运行中的应用，先停上游、核清在途请求并运行 `.\external.ps1 stop`。

```powershell
.\external.ps1 deploy csharp-js
.\external.ps1 start csharp-js
.\external.ps1 status
```

打开 [18082](http://127.0.0.1:18082/login)，重新登录。仅做只读验证时，可在首次部署改用 `.\external.ps1 deploy csharp-js -ReadOnly`，另备同来源、仅单库 SELECT、REQUIRE SSL 的 pw_ics_ro。已部署的只读站点不会自动提权。

## 6. 更换生产 Logo 或系统名称

使用现有前端环境文件。源码开发读 `.env`，Docker 开发读 `.env.dev`，外置生产部署从本机前端 `.env.prod` 读取品牌和角色页面权限。无需改后端 env、站点 base.env 或数据库。两套前端分别配置，Python + TS 用 `frontend-typescript`，C# + JS 用 `frontend-javascript`。

在第 0 节的 windows 目录执行。示例假设新的透明 PNG 已放在下载目录，文件名为 logo.png。保留原始 demo SVG，已有生产配置只编辑对应行。

```powershell
$front = '..\..\frontend-typescript'
Copy-Item "$env:USERPROFILE\Downloads\logo.png" "$front\src\assets\brand\logo.png"
if (!(Test-Path "$front\.env.prod")) {
    Copy-Item "$front\.env.prod.example" "$front\.env.prod"
}
notepad "$front\.env.prod"
```

保存以下有效行，不要保留前面的注释符号。改品牌名称时可同时填写示例中的中英文名称、副标题和光晕项。

```dotenv
VITE_BRAND_LOGO_FILE=logo.png
VITE_BRAND_LOGO_ALIGN=center
```

Logo 只填文件名，支持 PNG、JPEG、WebP 或可信 SVG。生产构建只复制选中的本机图片，图片和文字会公开到浏览器，禁止填写密钥。自定义图片及生产 env 由 Git 忽略。首次部署直接执行第 4 或 5 节。已接管的键在省略时沿用上次生效值。要恢复默认，请显式填入所需的示例默认值，核对图片后重建 Web。

已有站点先更新到包含 update-web 的脚本，保持工作区干净。确认已停上游并排空写入，检查 status，若有应用运行先执行 stop（会停止当前运行组合）。只执行下列对应组合，每条成功后继续。

```powershell
.\external.ps1 status
.\external.ps1 stop
.\external.ps1 update-web python-ts
if ($LASTEXITCODE -ne 0) { throw 'Web update failed' }
.\external.ps1 start python-ts
```

C# + JS 将上面的 python-ts 换成 csharp-js。update-web 使用当前 Git 提交和本机品牌配置重建前端，保留后端镜像，切换时会重建两端容器。构建失败时旧页面文件仍在。无需重复 deploy、check、init-db。启动后用 Ctrl+F5 刷新登录页，登录后检查展开的侧栏。浏览器标签页图标单独使用 favicon.svg。

<a id="win11-ops"></a>
## 7. 日常使用

使用原运维账号，在 `platform-world/deployment/windows/` 打开 PowerShell 7。已有站点先查 `status`，按用途选择命令。C# + JS 换用 `csharp-js`。`stop` 和 `status` 不带组合名。

| 要做什么 | 命令 |
|---|---|
| 查看运行状态、发布地址、当前和上一版 | `.\external.ps1 status` |
| 停当前应用组合，外置 MySQL 继续运行 | `.\external.ps1 stop` |
| 启动已创建的组合，沿用已部署版本 | `.\external.ps1 start python-ts` |
| 仅更新前端、Logo、标题或角色页面范围 | `.\external.ps1 update-web python-ts` |
| 仅更新后端代码或 API 动作权限 | `.\external.ps1 update-backend python-ts` |
| 仅更新发布地址或端口，复用页面与镜像 | `.\external.ps1 update-ports python-ts` |
| 两端一起更新，或内容与端口一起改 | `.\external.ps1 update python-ts` |
| 恢复紧邻的上一版应用和端口，数据库保持原状 | `.\external.ps1 rollback python-ts` |

- **正常重启**。先停上游并核清未决写入，再依次 `stop`、`start python-ts`、`status`。切换组合后重新登录。每笔业务只提交一次，结果未知时先对账，禁止跨端补写。
- **变更生效**。先核对已批准的代码和[本站配置](../docs/configuration.zh-CN.md#env-paths)。仅拉取代码或重启仍使用已部署版本。按第 8 节准备切换，只选一条更新命令。回滚前确认 `previous` 可用并复查旧授权。外置库备份与恢复由 DBA 负责。
- **更新后**。核实状态和实际绑定，按第 8 节检查可用接口。浏览器用 Ctrl+F5 复核登录页和品牌，再用对应角色核[页面与 API 权限](../docs/permissions.zh-CN.md)。写入验证仅用单独获准的测试单。Linux 见[生产手册](../docs/linux-prod.zh-CN.md)。

## 8. 局域网访问、独立 API、更新与回滚

首次安装可在 deploy 前配置，尚无站点时跳过 status。已有外置 MySQL 站点继续使用原运维账号、仓库和站点目录，直接执行本节。不要重复 check、init-db 或 deploy。旧站点只拉代码或重启仍沿用原绑定。

| 组合 | 本机配置 | Web | 独立 API |
|---|---|---|---|
| python-ts | `../../frontend-typescript/.env.prod` + `../../backend-python/.env.prod` | 18081 | 18108 |
| csharp-js | `../../frontend-javascript/.env.prod` + `../../backend-csharp/.env.prod` | 18082 | 18109 |

1. 在原部署目录拉取已批准的代码，查看服务器网卡 IPv4。以下以 Python + TS 为例。C# + JS 用表中对应的目录、组合名和端口。

```powershell
Set-Location D:\ics-system\aiis-ics-arch\platform-world\deployment\windows
git pull --ff-only origin main
.\external.ps1 status
ipconfig
$envFile = '..\..\frontend-typescript\.env.prod'
if (!(Test-Path $envFile)) { Copy-Item "$envFile.example" $envFile }
notepad $envFile
notepad ..\..\backend-python\.env.prod
```

2. 按需修改下列发布项。仅通过 Web 代理访问且原站没有独立 API 映射时，仍可省略两项 `BACKEND_*`。用服务器实际网卡地址替换示例 IP。默认 127.0.0.1 仅本机可用。绑定具体网卡后用该 IP 访问。若需同时支持本机回环和局域网，可将相应 IP 设为 0.0.0.0，这会监听所有 IPv4 接口。客户端始终填写真实地址。两个端口须不同且可用。

```dotenv
# frontend/.env.prod
FRONTEND_BIND_IP=192.168.1.100
FRONTEND_HOST_PORT=18081
# backend/.env.prod
BACKEND_BIND_IP=192.168.1.100
BACKEND_HOST_PORT=18108
```

脚本不改防火墙。仅允许可信来源访问这两个 TCP 端口，Web 仍代理 `/api/v1/`。不要公开 MySQL 或将明文 HTTP 暴露到公网。跨不可信网络使用 TLS。参见 [Docker 端口发布](https://docs.docker.com/engine/network/port-publishing/)。

若需新增规则，在管理员 PowerShell 按实际网卡、网络配置文件及批准的来源 IP 修改下例。示例同时发布 Web 和独立 API。只开放 Web 时仅保留 `-LocalPort 18081`。检查已有宽泛规则。见 [Windows 防火墙](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule)。

```powershell
New-NetFirewallRule -DisplayName 'PW Python TS LAN' -Direction Inbound -Action Allow -Protocol TCP -LocalAddress 192.168.1.100 -LocalPort 18081,18108 -RemoteAddress 192.168.1.20,192.168.1.21 -Profile Private,Domain
```

3. 已部署站点先暂停上游并排空写入。同一组合运行中无需手动 stop。另一组合运行时先停它。按[日常命令表](#win11-ops)只选一条更新命令。首次安装用前文的 deploy 和 start。

单端更新保持绑定不变。仅 update 和 update-ports 应用端口变化。涉及后端构建时若迁移文件变化，先单独评估数据库兼容性。所有更新都先准备新容器，再短暂停服切换并检查健康状态。原先停机的组合也会短暂启动检查，完成后保持停机，需要时执行 `.\external.ps1 start python-ts`。

构建失败保留旧版，切换失败尝试自动恢复。用 `.\external.ps1 status` 查看 api/web、地址、版本及 previous。若提示 Interrupted switch，按提示执行 rollback。若意外断电留下 external.lock，先确认没有部署进程再移走站点目录中的残留锁。每套可回滚到紧邻的上一版，首次更新前没有回滚点。回滚不改 Git、本机 env 或数据库，下次更新前核对配置。历史容器、镜像和版本目录不自动删除，保留当前和上一版依赖，勿执行全局 prune。

4. 从获准的另一台电脑用实际 Web 地址打开 `http://192.168.1.100:18081/login`，检查同源代理返回 HTTP 200。只有确实发布了独立 API 并允许该来源时才执行第二条，预期也为 200。超时见[局域网排障](../docs/troubleshooting.zh-CN.md#win11-external)。

```powershell
curl.exe -i http://192.168.1.100:18081/api/v1/health
# 仅限已发布的独立 API
curl.exe -i http://192.168.1.100:18108/health
```

DAA、SMA 在各自的配置中填写服务根地址，核对已有上传目标及映射地址。第三方按接口合同使用 `http://192.168.1.100:18108/api/v1`。健康检查只确认连通性，仍需原有业务授权、凭据和模块配置。未确认的写入不要重发。

```dotenv
DAA_BACKEND_BASE_URL=http://192.168.1.100:18108
SMA_BACKEND_BASE_URL=http://192.168.1.100:18108
```
