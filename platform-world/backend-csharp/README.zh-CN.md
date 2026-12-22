# C# 认证、任务字段与计划管理

[English](README.md) · [ARCH-BE-026 r2](../plans/ARCH-BE-026-csharp-task-fields-plan/spec.md)

正式入口要求显式启用 User。Task 可在专属 SharedDev 回环环境提供 6 项字段操作，依赖它的 PlanWorkflow 增加 7 项计划操作。旧匿名 Plan 仅保留测试夹具。没有切换前端或真实库。

同一环境两端共用一个 MySQL 业务库和同一组表，不设常驻第二库。共享库结构变更只走显式获批的 Python Alembic 迁移链。C# EF Core 仅映射既有结构，不自动建表、迁移或另建迁移链。BE-024 的独立初始化仅用于隔离验证，禁止用于共享业务库。BE-007 设计、BE-008 实现的匿名 `plans.coil_no` 不得直连 `plan_main.task_no`。接入前核验目标库身份、权限与模块所需结构，日常读写不锁定全库 revision。

## 固定工具链

SDK **10.0.403** / net10.0 / runtime **10.0.14**；FastEndpoints/OpenApi8.3.0、FluentValidation12.1.1、EF Core/Relational10.0.14、Oracle MySql.EntityFrameworkCore10.0.12 / MySql.Data26.10.0、Serilog.AspNetCore10.0.0 / File7.0.0 / Compact3.0.0。测试使用 Test SDK18.11.0、MSTest4.5.2、MVC Testing10.0.14。精确直接版本归 [Directory.Packages.props](Directory.Packages.props)，三个项目分别保留锁文件；global.json 禁止 roll-forward/preview，NuGet.Config 清除继承源、仅官方 nuget.org。

## 开发启动

未配置 User 时退出 1。仅限已批准的独立 HOME，按下文选择 024 独立认证或 025 共享认证。开发 User Secrets 的工程 ID 为 `aiis-ics-arch-backend-dotnet-dev`。不要打印、提交或复用密钥。旧 `Modules:Plan:Enabled` 必须缺省或 false。修改模块设置后重启。服务不读 .env，不自动建表。

026 仅使用下文 SharedDev 模板。在空的隔离 User Secrets 中替换整组连接、实例 UUID 和密钥，保持 User 启用、Store 为 SharedDev，清空旧 Database、UserDatabase 和 Auth 签名。另设 `Modules:Task:Enabled=true`，按需设 `Modules:PlanWorkflow:Enabled=true`，两者默认关闭。单开后者或目标不符会拒启。仅在专属合成库退出用例打开 AllowLogoutInsert。

| SharedDev:Isolation | Server | Database | Account |
| --- | --- | --- | --- |
| TaskPlanDevelopment | 127.0.0.1:3327 | be026_dev | be026_dev_web |
| TaskPlanVerification | 127.0.0.1:3328 | be026_qa | be026_qa_web |

在本目录锁定还原后执行 `dotnet run`。仅 Development、HTTP 127.0.0.1。默认端口 18108。[Swagger UI](http://127.0.0.1:18108/docs) 使用 /openapi.json，与 /openapi/v1.json 相同。GET /health 仅说明进程存活。终端简洁文本，logs/backend-*.jsonl 为 JSON Lines。查看[操作与权限](../../contracts/pw-api-index.zh-CN.md)。

Development 终端为简洁单行文本，其他环境 stdout 与 `logs/backend-*.jsonl` 均为紧凑 JSON Lines，10MiB 轮转、保留5文件，host关闭处置并flush。LoggingOptions__Directory 可指定日志目录。请求记录方法、路由及状态码。提交确认后记录操作、身份及结果，不记录正文、SQL 参数、口令或连接串。

## 锁定还原与无库回归

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
dotnet restore tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --configfile NuGet.Config --locked-mode
dotnet build AIIS.Backend.Api.csproj --no-restore
dotnet build tests/AIIS.Backend.AuthHost/AIIS.Backend.AuthHost.csproj --no-restore
dotnet test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```

## 008 旧测试夹具（仅限历史隔离环境）

### 三条 API 与合同

| 方法 | 路径 | 行为 |
| --- | --- | --- |
| POST | `/api/v1/plans` | 提交确认后 HTTP200 和完整 PlanOut |
| GET | `/api/v1/plans/{id}` | 正Int32 ID；存在200、不存在404、非法422 |
| GET | `/api/v1/plans` | page默认1，pageSize默认20、范围1–100；四过滤参数 |

最小创建输入：

```json
{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}
```

21输入字段及默认/长度/精度详见[批准字段表](../../plans/ARCH-BE-008-csharp-backend-plan-slice/spec.md#6-创建-dto-的精确合同)。只收区分大小写的 camelCase 平面JSON；未知/重复属性、snake_case、错误类型和非法Unicode均422，仅 remark 可null。Decimal接受Invariant数字或字符串/指数语法，先按原始文本无损检查非零超scale位，多余尾零允许；优先级只收整数token。字符串长度按Unicode标量；卷号原样保存，Python strip仅作用于校验副本。

成功壳 code/message/data/timestamp，message固定success。PlanOut25字段；Decimal为固定4/3/2位字符串；DB DATETIME(0)按上海日历输出 `YYYY-MM-DDTHH:mm:ss+08:00`，读取不更新updatedAt；响应timestamp是Unix毫秒。列表data为items/total/page/pageSize/totalPages；固定created_at DESC,id DESC，空页保留真实总数，offset超Int32为422。coilNo参数化LIKE包含，保留%/_通配语义；grade/materialStatus/status按数据库collation等值；空串不筛选，未知query（含priority/sort）忽略。

错误壳 code/message/data=null/errorCode/timestamp，可附仅field/rule的errors：422 plan_invalid_request / plan_invalid_coil_no；409 plan_coil_already_exists；404 plan_not_found；503 plan_database_unavailable / plan_write_outcome_unknown；500 plan_internal_error。非application/json为415与plan_invalid_request；未知路径/不支持方法保持基础404/405，不实现更新/删除/XLSX/维护/鉴权入口。

### 持久化与明确差异

每请求一个scoped DbContext，只映射plans25列和四命名索引；Service唯一拥有SaveChanges/commit/rollback。创建依次做参数化canonical预查、同连接一次DB CURRENT_TIMESTAMP、显式补齐默认与相同时间、INSERT并确认commit。不执行EnsureCreated/Migrate/DDL/seed；既有schema权威仍Alembic，[plans.sql](tests/infra/plans.sql)仅专属空测试库的显式fixture。

相同原始卷号并发由ix_plans_coil_no保证一个成功/一个冲突；顺序ASCII大小写/首尾空格变体由DB lower(trim(...))预查冲突。非ASCII casefold/collation只限固定测试条件，不承诺所有Unicode等价；原始字面不同、canonical相同且原unique未覆盖的并发**不保证原子唯一**。不新增canonical列/索引、advisory lock、表或exactly-once宣称；跨请求翻页也不是快照。

与Python的明确差异：无认证；严格camelCase/extra/null/type/存储边界；HTTP语义状态与统一错误；success文案；上海offset；同秒ID稳定排序。Python鉴权、schema与旧UTC域不改；不是wire/drop-in等价替换。

真实COMMIT ACK丢失没有模拟或实证。尝试提交但无法确认时503 plan_write_outcome_unknown，不盲重试、不承诺回滚；客户端丢响应后先按卷号和内容只读核实。可靠幂等/回执属于后续任务。

### 专属可丢弃 MySQL B

以下仅记录 ARCH-BE-008 的历史专属环境，执行需要另行授权，超出本次开发配置范围。

新建私有 `/private/tmp/arch-be008-sdk-<随机后缀>/`，SDK 放 sdk/，CLI 与 NuGet 缓存分别放 cli-home/、nuget-packages/、nuget-http-cache/，不复用其他任务可写工具链、不改全局 PATH 或用户 SDK。获批 macOS arm64 [官方 SDK 归档](https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.403/dotnet-sdk-10.0.403-osx-arm64.tar.gz) 解压前先用 [官方 metadata](https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json) SHA512 核验；实际哈希/下载命令归根任务。

所有项目命令从本目录运行：

```bash
cd /path/to/aiis-ics-arch/platform-world/backend-csharp
export BE008_TOOL_ROOT='/private/tmp/arch-be008-sdk-<nonce>'
export BE008_DOTNET="$BE008_TOOL_ROOT/sdk/dotnet"
export DOTNET_CLI_HOME="$BE008_TOOL_ROOT/cli-home"
export NUGET_PACKAGES="$BE008_TOOL_ROOT/nuget-packages"
export NUGET_HTTP_CACHE_PATH="$BE008_TOOL_ROOT/nuget-http-cache"
export DOTNET_GENERATE_ASPNET_CERTIFICATE=false DOTNET_CLI_TELEMETRY_OPTOUT=1
"$BE008_DOTNET" --version
"$BE008_DOTNET" restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
"$BE008_DOTNET" restore tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --configfile NuGet.Config --locked-mode
"$BE008_DOTNET" build AIIS.Backend.Api.csproj --no-restore
"$BE008_DOTNET" test tests/AIIS.Backend.Tests/AIIS.Backend.Tests.csproj --no-restore --filter 'TestCategory!=MySQL'
```


只允许已明确批准的资源：project aiis-arch-be008、container aiis-arch-be008-mysql、network aiis-arch-be008-net、volume aiis-arch-be008-mysql-data、官方mysql:8.4.6、127.0.0.1:13388、库arch_be008_plan。三类资源均带task/runId；未知同名资源/端口占用立即停止，不换名/端口/旧库。

```bash
# 先具备明确B批准，以及上方固定私有SDK环境。
BE008_RUN_ROOT=$(mktemp -d /private/tmp/arch-be008-run-XXXXXXXX)
chmod 700 "$BE008_RUN_ROOT"
tests/scripts/run-mysql-tests.sh prepare --run-root "$BE008_RUN_ROOT"
tests/scripts/run-mysql-tests.sh test --run-root "$BE008_RUN_ROOT"
```

裸脚本仅帮助。prepare要求新空owned0700目录，生成0600随机凭据，核对固定资源、版本、空schema、时区后，仅应用plans fixture并授app INSERT/SELECT；独立fixture账号仅用于本库合成测试安排，不读根env。test再核对manifest/labels，执行真实MySQL category并保留独立SELECT；测试含明确stop/start恢复，不用全局prune/build或他项目。

证据持久化后，由主协调核对归属及API/PID/端口依赖，带 `BE008_COORDINATOR_CLEANUP_CONFIRMED=<manifest-runId>` 显式运行cleanup，验证三资源消失。Verification只核对记录，交协调回收；fresh QA另起新空实例。SDK/缓存/日志/秘密目录逐一列明用途与后续依赖，无依赖后再回收。实际失败历史、资源和handoff归根tasks；源码/构建/测试不代表QA、Owner最终验收或生产就绪。

## 独立认证验证

[ARCH-BE-023 r2](../plans/ARCH-BE-023-csharp-auth-js-integration/spec.md) 只在 [测试宿主](tests/AIIS.Backend.AuthHost/Program.cs) 启用登录、当前身份、换发、退出。正式入口不加载该夹具，不能通过修改前端 env 获得登录服务。禁止切换 5190、共库或混接 Python。宿主使用内存账号、标准 bcrypt、每次随机 HS256 密钥，access 有效 15 分钟，refresh 有效 1 天。旧 refresh 可重复使用，原版 JS 退出只撤销当前 access。重启会清空账号及撤销记录，不支持持久化、跨实例或用户库互认。

在仓根 `.local/ARCH-BE-023/` 内准备两个独立副本。C# 仅复制源码、工程、锁、NuGet.Config、global.json、默认空连接 appsettings.json 和启动 profile。原版 JS 使用 pnpm 及原锁安装，排除 .env 和用户配置。用隔离 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES 和最小 PATH，在 C# 副本执行上方还原、编译和无库测试。macOS 另需 Node 22、lsof、Playwright 和 Chrome。将 AUTH_JS 指向 JS 副本，AUTH_PLAYWRIGHT 指向已安装的 Playwright 模块目录，AUTH_CHROME 指向 Chrome 可执行文件。不要在项目中安装自动化依赖。

```sh
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
node tests/scripts/auth-check.mjs browser
```

[脚本](tests/scripts/auth-check.mjs) 分别检查 HTTP 合同、正式入口无库边界和原版浏览器。它选择空闲回环端口，以匿名管道传入四个随机口令，设置独立的 legacy 或 actions 权限，并在结束时关闭所属服务。浏览器轮只放行温度曲线页面，禁用 mock 与演示账号。设备选项未迁移时曲线无法加载。只验证认证交互，不应记录 HAR、令牌或口令。

## 独立 MySQL 8.4 持久认证

[适用范围](../plans/ARCH-BE-024-csharp-persistent-auth/spec.md)。个人日常使用须另批 C。禁止复用 Python、3307、已有实例、数据和凭据。从本工程根目录执行，使用锁定 SDK 和 Docker Desktop。B 每轮在任务临时目录使用独立源码副本及全新 HOME、DOTNET_CLI_HOME、TMPDIR，排除 .env、个人配置和历史产物，两轮串行执行。

从下表同一行选取 N、DB、P。最后一行须另行批准。

| | N | DB | P |
| --- | --- | --- | --- |
| B DEV | aiis-be024-dev | aiis_csharp_auth_check_dev | be024_dev |
| B QA | aiis-be024-qa | aiis_csharp_auth_check_qa | be024_qa |
| C | aiis-csharp-dev | aiis_csharp_dev | cs_dev |

### 1. 检查并启动专属实例

只允许本机 Unix socket 或 Windows 命名管道。使用另一个已确认本机上下文的 Docker 终端，先核对名称和监听。来源不明、远端或占用立即停止。Windows 可用 Get-NetTCPConnection。将 N 设为表中的完整资源名，ROOT_FILE 设为源码树外私有目录内尚不存在的绝对路径。B 用各自的任务目录，重启仍需该文件。各账号秘密均独立。

```sh
docker context show
docker context inspect --format '{{.Endpoints.docker.Host}}'
docker ps -a --format '{{.Names}}'
docker volume ls
docker network ls
lsof -nP -iTCP:3310 -iTCP:18108 -iTCP:5192 -sTCP:LISTEN
docker image inspect mysql:8.4.6 --format '{{.RepoDigests}}'
```

```sh
umask 077
( set -C; openssl rand -hex 32 > "${ROOT_FILE:?}" ) || exit 1
docker volume create "${N:?}-data"
docker network create "$N-net"
docker run -d --name "$N" --network "$N-net" -p 127.0.0.1:3310:3306 \
  -v "$N-data:/var/lib/mysql" -v "$ROOT_FILE:/run/secrets/root:ro" \
  -e MYSQL_ROOT_PASSWORD_FILE=/run/secrets/root mysql:8.4.6 --default-time-zone=+08:00 --skip-log-bin
docker port "$N"
docker exec -i "$N" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) mysql -N -e "SELECT VERSION(),@@server_uuid,@@global.time_zone; SHOW DATABASES"'
```

记录镜像摘要、回环映射、实例 UUID 和 +08:00。必要时等初始化结束。若 DB 已存在则停下。仅新实例初始化者可建库。用安全输入工具将以下 SQL 送入下列命令的标准输入，替换所有 DB、P。仅库级 GRANT 中的 DB_ESCAPED 要把库名每个下划线写成 \_。各秘密占位在内存独立生成随机十六进制值，保存在私有密码库。禁止秘密进入参数、历史、日志。不给全局权限，逐账号用 SHOW GRANTS 对照复查。

```sh
docker exec -i "$N" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) exec mysql --default-character-set=utf8mb4'
```

```sql
CREATE DATABASE `DB` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin;
CREATE USER 'P_schema'@'%' IDENTIFIED BY '<schema>' REQUIRE SSL;
GRANT CREATE ON `DB_ESCAPED`.* TO 'P_schema'@'%';
GRANT CREATE,SELECT,INSERT ON `DB`.auth_history TO 'P_schema'@'%';
SHOW GRANTS FOR 'P_schema'@'%';
```

### 2. 应用 001

每次命令先隐藏输入对应用途连接串，再输入独立记录的 UUID。只用下列五个字段。强制 TLS，连接和命令超时均五秒。check 应显示目标和 auth_pending 001。apply 另需分两行再次确认准确库名、UUID。复查应为 auth_current 001。错配、部分 DDL 或漂移需人工诊断，不删库、不自动修复或盲目重试。全程不得有其他 DDL 写入者。每次 check 或 apply 都必须由该新实例的初始化者在独立通道复核。apply 先确认库和实例。命令取得维护锁后会输出以 SELECT UPPER 开头、分号结尾的多行查询。保持进程等待。初始化者在另一个终端再次确认 N、DB 与目标 UUID，执行下列命令，粘贴本次完整查询并按 Ctrl+D 结束输入。只把返回的单行大写摘要交给原进程。首次 apply 在完成 DDL 后、记录历史前会再次请求，必须使用新的查询。

```sh
docker exec -i "${N:?}" sh -c 'MYSQL_PWD=$(cat /run/secrets/root) exec mysql -N -B -D "$1"' sh "${DB:?}"
```

只允许容器本机 socket 的 root@localhost 执行。查询绑定本次随机值、实际库、实例、锁持有连接、执行者和表、视图、触发器、例程、事件计数。初次建表前五类都应为零，完成后仅应有四张表。未返回、旧结果、目标错误或多余对象均停止。摘要依赖可信初始化者如实执行查询，不能证明恶意人员未伪造。不要把初始化者凭据给维护命令或 Web。

```text
Server=127.0.0.1;Port=3310;Database=DB;User ID=P_schema;Password=<schema>
```

```sh
dotnet run -- auth-schema check
dotnet run -- auth-schema apply 001
dotnet run -- auth-schema check
```

成功后，初始化者通过相同安全输入渠道执行下面的授权。最后三条仅用于 B，C 不创建夹具账号。

```sql
CREATE USER 'P_init'@'%' IDENTIFIED BY '<init>' REQUIRE SSL;
CREATE USER 'P_web'@'%' IDENTIFIED BY '<web>' REQUIRE SSL;
CREATE USER 'P_prune'@'%' IDENTIFIED BY '<prune>' REQUIRE SSL;
GRANT SELECT, INSERT (username,name,password_hash,role) ON DB.auth_users TO 'P_init'@'%';
GRANT INSERT ON DB.auth_initialization TO 'P_init'@'%';
GRANT SELECT ON DB.auth_users TO 'P_web'@'%';
GRANT SELECT,INSERT ON DB.auth_revocations TO 'P_web'@'%';
GRANT SELECT,DELETE ON DB.auth_revocations TO 'P_prune'@'%';

CREATE USER 'P_fixture'@'%' IDENTIFIED BY '<fixture>' REQUIRE SSL;
GRANT SELECT, DELETE, INSERT (username,name,password_hash,role,active,phone,email,created_at), UPDATE (role,active) ON DB.auth_users TO 'P_fixture'@'%';
GRANT SELECT,INSERT,DELETE ON DB.auth_revocations TO 'P_fixture'@'%';
```

已按旧教程授权的验证库先停 Web，核对 SHOW GRANTS。仅在原有整表授权存在时执行下列收窄，随后只重放上面两条针对 auth_users 的列级 GRANT。新库跳过 REVOKE。第二条仅限 B。复查两账号均不能指定或更新 id、identity_id，这两列只由数据库生成。不要重建 001 或修改已有行。旧令牌缺少数字身份绑定，升级后需重新登录。

```sql
REVOKE INSERT ON DB.auth_users FROM 'P_init'@'%';
REVOKE INSERT,UPDATE ON DB.auth_users FROM 'P_fixture'@'%';
```

### 3. 初始化并启动

执行 `dotnet run -- auth-admin init`。输入 P_init 连接和 UUID，随后输入用户名、姓名和两次相同的隐藏口令。用户名首尾不得有空白。随机口令不超过 72 个 UTF-8 字节。原版 JS 要求用户名 3–20 字符，口令 6–20 字符。仅首次应得到 auth_maintenance_success init。初始化者只查计数，确认 auth_initialization 一条、auth_users 一名启用管理员。删号不重新开放初始化。

仅使用全新隔离 HOME 或个人批准后的环境。用本机安全工具生成下列 JSON 并通过标准输入交给 `dotnet user-secrets set --project AIIS.Backend.Api.csproj`。发送前替换占位，每库独立随机生成 32 字节后 Base64 编码。同库各实例使用相同密钥和权限配置。先私下核对键名，发现已有同名键立即中止。禁止 list、命令行明文、截图、提交。存储未加密。不得放入维护凭据或覆盖原 Plan 连接。

```json
{
  "Modules:User:Enabled": "true",
  "Modules:Plan:Enabled": "false",
  "UserDatabase:InstanceId": "<server_uuid>",
  "UserDatabase:ConnectionString": "Server=127.0.0.1;Port=3310;Database=DB;User ID=P_web;Password=<web>",
  "Auth:SigningKeyBase64": "<base64>"
}
```

```sh
dotnet run
```

仅 Development。打开 http://127.0.0.1:18108/docs，应见四个 User 操作与 health。登录、用 access 授权、调用 me、空正文退出、再次 me 应为 401，然后清空授权。health 只表示进程存活。数据库故障返回 503。access 有效 900 秒，refresh 有效 86400 秒。无正文退出仍可使用原 refresh。携带 refreshToken 退出才能同时撤销两者。默认 actions 下 supervisor 有 user.read，operator 无权限。权限数组使用 JSON 字符串，legacy 使用 system，更改后须重启全部实例。两模块同开退出 1。关闭 User 后拒启。

定期手动执行 `dotnet run -- auth-revocations prune`，输入 P_prune 连接与 UUID。应见 auth_pruned 和过期清理总数，每批至多 500。Ctrl+C 停 Web。仅针对本次实例执行 `docker stop "$N"`，保留卷和秘密至获准清退。移除临时覆盖以回到原设置，不自动开启 Plan。

仅 B 的[浏览器验证](tests/scripts/persistent-auth-check.mjs)需名为 operator 的合成操作员，原版 JS 隔离副本按锁安装且无 .env，AUTH_CHECK_ROUND 为 dev 或 qa，按上文设置 AUTH_PLAYWRIGHT 和 AUTH_CHROME。在 JS 目录执行下列命令，再从 C# 根目录通过私有标准输入把合成口令送给 `node tests/scripts/persistent-auth-check.mjs`，应见 browser OK。Ctrl+C 停 Vite。未迁移的 observation-options 请求可能返回 404。

```sh
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["monitor.temperature"]' VITE_OPERATOR_PAGE_ACCESS_JSON='["monitor.temperature"]' \
VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false \
VITE_APP_PORT=5192 VITE_PROXY_TARGET=http://127.0.0.1:18108 VITE_API_BASE_URL=/api/v1 \
pnpm dev --host 127.0.0.1 --strictPort
```

## 共享认证 SharedDev（仅开发隔离验证）

[适用范围](../plans/ARCH-BE-025-csharp-shared-dev-auth/spec.md)。025 模式下，关闭 Task 与 PlanWorkflow 时只注册上述四个认证操作和 health。Python 独占用户维护和 Alembic 结构，此模式没有共享维护、初始化、迁移、清理或 Plan 路径。两端会话和权限配置独立，分别登录，接入前按角色比对 legacy/actions。健康检查只证明进程存活。严禁带着共享设置直接切回旧模式。

只在获批轮次的独立 HOME，用私有生成器将以下结构替换完整后经标准输入交给 `dotnet user-secrets set --project AIIS.Backend.Api.csproj`。不复制既有配置，不传命令行秘密。User Secrets 未加密，限制文件权限。禁用旧 UserDatabase 和 Auth 签名设置，禁止 SharedDev 节的环境变量、命令行和 appsettings 覆盖。两把密钥分别随机生成至少 32 字节后 Base64 编码，按实例组及数据库独立，禁止跨模式复用。退出写入默认为 false，只读下有效退出返回 503。仅在本轮合成库追加账号验证时，才在同一节显式设置 AllowLogoutInsert 为 true。

```json
{
  "Modules": {"User":{"Enabled":true,"Store":"SharedDev"},"Plan":{"Enabled":false}},
  "SharedDev": {
    "Isolation":"Development",
    "ConnectionString":"Server=127.0.0.1;Port=3325;Database=be025_dev;User ID=be025_dev_ro;Password=<随机十六进制>",
    "Database":"be025_dev","Account":"be025_dev_ro","ServerUuid":"<实例 UUID>",
    "SigningKeyBase64":"<签名>","BindingKeyBase64":"<绑定>"
  }
}
```

Verification 用 Verification、3326、be025_qa 和 be025_qa_ro。追加账号后缀换为 _web。连接串仅允许示例五个规范字段各一次，密码不含分号。使用 Development profile 执行 `dotnet run`，仅监听 127.0.0.1:18108。借出连接后检查加密、实例、库及登录和授权账号名、严格模式、上海会话偏移与两表结构。TLS Required 不验证证书与主机身份，仅限可信回环。DBA 另核对授权主机、实际授权及触发器，仅 users 和 token_blacklist 的 SELECT，启写只增加后者 INSERT。省略 Isolation 时只允许 3307，真实读取与写入均待另批。

登录按列排序规则等值匹配，凭据使用库内原名。Python UTF-8 bcrypt $2b$（本实现接受成本 04–16）上限 72 字节，原 JS 另限制 6–20 字符。HS256 access 900 秒，refresh 86400 秒。退出先独立提交 access，空正文不撤销 refresh。带同身份有效 refresh 才追加第二条。第二步失败不回滚第一条。只保存 pw-cs- 前缀的 jti 和上海秒值。遇到提交结果未知须复核，禁止假定撤销已完成。

删除后完整复刻原行、恢复备份或重新启用账号可能恢复旧票。恢复、重置自增或重导前停所有共享实例、轮换两把密钥并要求重登，无法保证则禁止接入。真实启写前核实 Python 与外部清理均按上海时间且不会提前删撤销，否则维持只读。保留有效撤销，增长另行治理。回退时停止进程并撤回共享启用配置，按需由 Owner 轮换密钥、撤回权限，不自动切换模式。
