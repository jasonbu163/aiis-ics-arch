# Python + TS 的 Docker 开发与生产部署

新建手工单站应用在私有参数文件填 `COMPOSE_PROJECT_NAME=aiis-ics-arch-prod`，隔离任务示例为 `aiis-ics-arch-prod-pw026-01`。按[手工冲突检查](../docs/storage.zh-CN.md#手工-compose-首次构建与启动)确认最终项目名与资源。复用外置或已登记独立库只建应用组，沿用原库及网络。已有站点和自定义 DBA 栈沿用原参数。

## Mac 接入已迁移的 database-only bind

从 `platform-world/deployment/` 开始。按 [Python 换版要求](../docs/configuration.zh-CN.md#python-换版前检查)核对隔离。执行 `node database-only.mjs status`，结合已有站点登记核对项目、挂载、UUID、网络和发布端口。保留原实例。接入应用禁止 create、rebuild、prepare、init、迁移或 bootstrap。

只读对照前，两端均须关闭 mock 和演示登录，排除 bootstrap、后台写入、定时清理及令牌黑名单变更。每端由用户在独立会话手动登录一次，仅允许必要会话副作用。登录后只发同源只读请求，以相同筛选、上海时间窗和样本核对业务响应与页面值。缺证或无法限定副作用立即停止。

如需对照[宿主机源码](../../docs/python-typescript-development.zh-CN.md)，使用 [18 项示例](../../backend-python/.env.example)和获准凭据经 `127.0.0.1:3307` 连接。在 `backend-python` 执行 `uv run run.py`，在 `frontend-typescript` 执行 `pnpm dev`。读取已知样本，停止两个应用，保留 MySQL。

1. 仅当 Mac Docker Desktop 的原登记 bind 库确认发布在宿主回环 3307 时使用下面的参数。其他已获内网授权的部署仍用 `mysql:3306`。两种路径不得自动切换。
2. 参考[应用示例](app.env.example)准备私有 `app.env`，保留原库名、应用凭据、私有 JWT 密钥及两组角色权限。仅替换 `MYSQL_HOST=host.docker.internal` 和 `MYSQL_PORT=3307`，勿追加重复键。连接与秘密只放在该文件中。
3. 新应用项目将[部署示例](.env.prod.example)复制为 `python-typescript/.env.prod`，把 Windows 示例路径换成 Mac 绝对路径。设置独立项目名、`PW_BACKEND_IMAGE`、`PW_ENV_FILE`（私有应用文件）、`PW_LOG_DIR`、`PW_DB_NETWORK`（现有网络）、`PW_PRIVATE_VOLUME`（已有私有配置卷，不存放 MySQL 数据）。`PW_DIST_DIR` 指向构建后的 TS dist，使用默认路径时可省略。仅发布回环 Web 端口。已有站点沿用原部署参数文件，包括首装时已生成的 `compose.env`。
4. 同版构建 Python 镜像与 TS dist（`pnpm --dir ../frontend-typescript build`）。用以下命令核对叠加结果，避免输出秘密。

```sh
docker compose --env-file python-typescript/.env.prod -f python-typescript/docker-compose.prod.yml -f docker-compose.app-private.yml config --quiet
```

叠加会清除 `extra_hosts`。`config --quiet` 仅检查配置。启动前用实际后端镜像和私有配置，在 default 与原库网络同时连接的临时后端容器中做一次只读探测。核对宿主名解析、实例 UUID、业务库、应用账号及精确来源、库级授权和上海时区。缺证、不符或遇 MySQL 1130 等拒绝立即停止并清退临时资源，不换路、不扩权。仅 Nginx 发布回环 Web 端口。

获准部署后，新应用项目沿用相同参数，将 `config --quiet` 换为 `up -d --wait`。已停止的现有项目用原文件和 `start`。登录 Web，核对获准的记录。[外置 MySQL 托管安装器](../docs/permissions.zh-CN.md)从 `.env.prod` 读取 Python API 授权并自动生成应用文件。下方新装另行批准。

[存储、兼容性与恢复](../docs/storage.zh-CN.md)

[Mac、Win11、Linux 国内源与官方源切换](../docs/sources.zh-CN.md)

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](../windows/external.zh-CN.md) · [Linux](../docs/linux-prod.zh-CN.md)

[Windows 单机运维入口 · Python + TS / JS](../windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

[English](README.md) · [部署总览](../README.zh-CN.md) · [宿主机开发](../../docs/python-typescript-development.zh-CN.md) · [运维排障](../../docs/python-typescript-operations.zh-CN.md)

所有命令从仓库的 `platform-world/deployment/` 执行。先确认 Docker context、项目名、端口、数据卷和获准操作的目标。开发示例使用 Bash，每步成功后再继续。只拿到交付包的主机请用[独立现场手册](../standalone/python-typescript/README.zh-CN.md)。

## Docker 开发

> **Docker Dev 仅限可信内网。** 默认向全部 IPv4 网卡（`0.0.0.0`）发布 Vite 源码和 API。请限制防火墙来源，禁止公网访问。仅本机使用时，启动或升级前在 `platform-world/backend-python/.env.dev` 设置 `DEV_BIND_IP=127.0.0.1`。

[Docker Dev](../docs/dev.zh-CN.md) 与 C# + JS 分时共用内置库。从 `platform-world/deployment` 操作。新站只执行一次 `node dev.mjs create python-ts`，已有站用 `node dev.mjs up python-ts`，切换用 `node dev.mjs switch python-ts`。执行 `node dev.mjs status` 后在 `http://127.0.0.1:5191/login` 登录。

## 生产部署

**新项目优先使用 [Windows 简版手册](../docs/windows.zh-CN.md)**，选择 `ts`。以下为 DBA 手工部署参考，使用另一套参数。已按简版初始化的环境请跳过下文。

首次 Windows x64 源码部署使用全新目录、项目、凭据和空库。每步单独获准后执行，失败或身份不明立即停。此流程不证明现场已采用。旧库与旧栈不盘点、不连接、不迁移、不参与恢复。以下命令在同一 PowerShell 7.4+ 会话逐段运行。

### 1. 核对交付版本

Mac 开发与独立验证均通过后，Owner 审核已验文件清单、摘要及工作树差异，自行提交并通过 GitHub 同步，交付完整 SHA 和摘要清单。排除 env、私有文件、库、日志、dist 和镜像。Windows 无需从 Mac 搬运任何配置或镜像。使用新终端，清除同名 Compose、PW、MYSQL、FRONTEND 和 VITE 环境覆盖。

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$sha = Read-Host 'Approved 40-character commit SHA'
$url = Read-Host 'Approved GitHub clone URL'
if ($sha -notmatch '^[a-fA-F0-9]{40}$') { throw 'Invalid SHA' }
$p = 'pw' + [guid]::NewGuid().ToString('N').Substring(0,12)
$root = Join-Path $HOME $p
New-Item -ItemType Directory $root | Out-Null
icacls $root /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
Set-Location $root
git clone -c core.autocrlf=false --no-checkout $url source
Set-Location source
git checkout --detach $sha
if ((git rev-parse HEAD) -ne $sha -or (git status --porcelain)) { throw 'Wrong source' }
Set-Location platform-world/deployment
docker context show
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
docker compose run --help | Select-String 'env-from-file'
node -v
pnpm -v
```

对照清单逐项执行 `Get-FileHash -Algorithm SHA256 <文件路径>`。确认 Docker Desktop / WSL2 本机 Linux x86_64、Compose 支持 `--env-from-file` 和 `!reset/!override`、Node 22.19.0、pnpm 11.11.0。记录项目名 `$p`，核对新项目的容器、卷、网络、镜像标签和回环 18081 端口均未占用。冲突时另选新资源。

### 2. 新建独占实例

已有 MySQL 可与其他库共存，改用 [Win11 外置库](../windows/external.zh-CN.md)或 [Linux 生产部署](../docs/linux-prod.zh-CN.md)。**本节仅适用于新建的 MySQL 8.4.6 容器和新空卷。**以下仅用本机 database-only，禁发布数据库端口，禁连接旧端。

DBA 在受限 `$root/db.env` 中逐行设置 `MYSQL_DATABASE`（此处以 pwexample 代替随机新库名）、`MYSQL_ROOT_PASSWORD`（强随机）、`TZ=Asia/Shanghai`。为满足基础模板插值，填 `MYSQL_PORT=3306`、`MYSQL_USER=unused`、`MYSQL_PASSWORD=unused`，覆盖必须移除自动建用户的两个变量及全部端口。确认下例子网无冲突，若替换须同步改授权来源。先批准建库时触发器信任条件，不改变现有实例策略。

**Windows 现场须另批触发器信任策略。** 本任务仅允许在 Mac 隔离验证时，首次创建全新独占 MySQL 8.4.6 实例和同条件恢复实例时添加 `--log-bin-trust-function-creators=ON`。它放宽函数和触发器创建限制，撤权后仍有效，沿用配置重启后仍为 ON，随实例清退而结束。不得在既有实例动态或持久设置。首次启动与重启后均记录下方身份查询的两个实际变量值。下方 Windows 覆盖不含此参数。若二进制日志开启且信任关闭，停止并单独申请现场方案，禁止授权或迁移。

```powershell
$net = "${p}-dbnet"
@"
services:
  mysql:
    environment:
      MYSQL_USER: !reset null
      MYSQL_PASSWORD: !reset null
      MYSQL_ROOT_HOST: localhost
    ports: !reset []
networks:
  default:
    name: $net
    internal: true
    ipam:
      config:
        - subnet: 172.30.248.0/28
"@ | Set-Content -Encoding utf8NoBOM "$root/db-only.yml"
$db = @('-p',"${p}db",'--env-file',"$root/db.env",'-f','docker-compose.database-only.yml','-f','docker-compose.database-only.prod.yml','-f',"$root/db-only.yml")
$m = (docker compose @db config --format json | ConvertFrom-Json).services.mysql
if ($m.ports -or $m.environment.MYSQL_USER -or $m.environment.MYSQL_PASSWORD) { throw 'Unsafe database settings' }
Remove-Variable m
docker compose @db up -d --wait mysql
docker network inspect $net --format '{{.Internal}} {{json .Containers}}'
docker inspect "${p}db-mysql" --format '{{json .HostConfig.PortBindings}} {{json .Mounts}}'
docker compose @db exec mysql mysql --protocol=socket -uroot -p
```

确认仅 mysql、internal 为 true、无发布、`/var/lib/mysql` 为新专属卷。DBA 仅在独立管理连接核对身份、权限、结构和会话，创建或管理用户。管理员密码不得进入业务和迁移容器。

```sql
SELECT VERSION(), @@hostname, @@port, @@server_uuid,
       TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()), @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
SELECT User,Host,account_locked FROM mysql.user;
SELECT ID,USER,HOST,DB,COMMAND FROM information_schema.PROCESSLIST;
SELECT TABLE_NAME FROM information_schema.tables WHERE table_schema='pwexample';
SELECT TRIGGER_NAME FROM information_schema.triggers WHERE trigger_schema='pwexample';
SELECT ROUTINE_NAME FROM information_schema.routines WHERE routine_schema='pwexample';
SELECT EVENT_NAME FROM information_schema.events WHERE event_schema='pwexample';
```

独立登记 mysql:3306、UUID、库名、账号及网络。要求版本横线前为 8.4.6、上海偏移 28800、允许创建触发器、仅四个系统库和唯一空目标。发现额外库、未知账号或会话、任何对象或身份证据不足，禁止授权和迁移。停写持续至收权完毕。先建无权迁移账号和锁定的日常账号，随机密码只存私密保管库。

```sql
CREATE USER 'pwmigrate'@'172.30.248.0/255.255.255.240' IDENTIFIED BY RANDOM PASSWORD;
CREATE USER 'pwapp'@'172.30.248.0/255.255.255.240' IDENTIFIED BY RANDOM PASSWORD ACCOUNT LOCK;
SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';
```

输入 `exit` 回到 PowerShell。授权前在独立 DBA 终端沿用同一项目变量重开上述 socket 客户端。env 引号须保留密码原值，解析不符立即停止。

```powershell
@"
services:
  backend:
    extra_hosts: !reset []
    networks: [dbnet]
  frontend:
    networks: [default, dbnet]
networks:
  dbnet:
    external: true
    name: $net
"@ | Set-Content -Encoding utf8NoBOM "$root/app-network.yml"
```

### 3. 配置后在 Windows 构建

```powershell
$site = "$root/site"
$vol = "${p}-private"
$ev = "${p}-evidence"
$image = "${p}-backend:$sha"
New-Item -ItemType Directory -Path $site,"$site/logs","$site/profiles" | Out-Null
icacls $site /inheritance:r /grant:r "$([Security.Principal.WindowsIdentity]::GetCurrent().Name):(OI)(CI)F"
Copy-Item python-typescript/app.env.example "$site/app.env"
Copy-Item ../frontend-typescript/.env.example ../frontend-typescript/.env
Copy-Item ../frontend-typescript/.env.production.example ../frontend-typescript/.env.production
@"
PW_ENV_FILE=$($site.Replace('\','/'))/app.env
PW_LOG_DIR=$($site.Replace('\','/'))/logs
PW_BACKEND_IMAGE=$image
PW_PRIVATE_VOLUME=$vol
FRONTEND_BIND_IP=127.0.0.1
FRONTEND_HOST_PORT=18081
"@ | Set-Content -Encoding utf8NoBOM "$site/compose.env"
$c = @('-p',$p,'--env-file',"$site/compose.env",'-f','python-typescript/docker-compose.prod.yml','-f',"$root/app-network.yml")
```

在 `$site/app.env` 设置 `MYSQL_HOST=mysql, MYSQL_PORT=3306, MYSQL_DATABASE=pwexample, MYSQL_USER=pwapp, MYSQL_PASSWORD` 各项为上述应用连接值，不填 root 和维护密码。用密码管理器新建至少 32 字节随机 `JWT_SECRET_KEY`。保持 `BACKEND_HOST=0.0.0.0`、`BACKEND_PORT=8000`、`LOG_DIR=logs`，关闭 DEBUG、TESTING、Mock 和所有 bootstrap。下例只开计划读取，更多页面与动作按授权清单逐项增补。只用动作键，空数组不给相应授权，操作员须为主管子集，管理员专页不可授予。

```dotenv
# site/app.env
SUPERVISOR_API_PERMISSIONS_JSON='["plan.read"]'
OPERATOR_API_PERMISSIONS_JSON='["plan.read"]'
# ../frontend-typescript/.env
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]'
VITE_SCHEDULING_ADOPTED=true
```

替换已有行。排班菜单与 Python 独立。Vite 后者优先，`.env → .env.local → .env.production → .env.production.local → 进程`。仅用两份样例，确保生产 `VITE_API_BASE_URL=/api/v1`、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`，公开值无密钥。此组合挂载 dist，Vite 开发代理与独立 Web Dockerfile 参数均不参与。

生产构建只向浏览器公开 API、超时、品牌、角色页面、排班及 Mock 开关。开发代理 `VITE_PROXY_TARGET` 只用于 Vite 开发服务。检查 dist 无该键或开发地址后再启动。

```powershell
$env:DOCKER_DEFAULT_PLATFORM = 'linux/amd64'
pnpm --dir ../frontend-typescript install --frozen-lockfile
pnpm --dir ../frontend-typescript check:modules
pnpm --dir ../frontend-typescript check:access --mode production
pnpm --dir ../frontend-typescript test:modules
pnpm --dir ../frontend-typescript build
Get-FileHash ../frontend-typescript/dist/index.html
docker volume create $vol
docker volume create $ev
docker compose @c config --quiet
docker compose @c config --format json | ConvertFrom-Json | Select-Object -ExpandProperty services | ForEach-Object { $_.backend.volumes; $_.frontend.volumes; $_.frontend.ports }
docker compose @c build backend
docker compose @c pull frontend
docker compose @c config --images
docker compose @c config --images | ForEach-Object { docker image inspect $_ --format '{{.Os}}/{{.Architecture}} {{.Id}}' }
```

确认两镜像均为 linux/amd64，Nginx 摘要与[模板](docker-compose.prod.yml)相同。按[运维手册](../../docs/python-typescript-operations.zh-CN.md)准备私有卷并核验权限。未采用的配置留空关闭。

### 4. 初始化、启动和验收

在 `$site/maintenance.env` 中逐行填写以下键，值来自 DBA 独立登记和批准的操作单。连接值使用迁移账号，`PW_EXPECTED_ACCOUNT` 为 MySQL 完整 `CURRENT_USER()`，不是客户端地址。不要用刚连到的结果自动设置预期值。仅在确认所有写入者停用后填 `PW_WRITES_PAUSED=1`。每次使用唯一操作号及新证据路径。

`PW_EXPECTED_PORT` 为客户端连接端口，`PW_EXPECTED_SERVER_PORT` 为 `@@port`（本例 3306）。库名限 1–48 位英数字，操作号格式为 `[A-Za-z0-9][A-Za-z0-9._-]{0,63}`。

```dotenv
MYSQL_HOST=mysql
MYSQL_PORT=3306
MYSQL_DATABASE=pwexample
MYSQL_USER=pwmigrate
MYSQL_PASSWORD=REPLACE
PW_EXPECTED_HOST=mysql
PW_EXPECTED_PORT=3306
PW_EXPECTED_SERVER_PORT=3306
PW_EXPECTED_DATABASE=pwexample
PW_EXPECTED_ACCOUNT=pwmigrate@172.30.248.0/255.255.255.240
PW_EXPECTED_SERVER_UUID=REPLACE
PW_OPERATION_ID=PW001
PW_WRITES_PAUSED=1
ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE=/evidence/PW001.json
```

先核对 40 条单链，从 `d4e6f8a0b2c4` 至 `e4122104c101`。逐项核对[历史条件](../../docs/python-typescript-operations.zh-CN.md)，任何不符均停止。证据卷仅挂给一次性维护容器。

```powershell
docker compose @c run --rm --no-deps backend alembic history
docker run --rm --network none -v "${ev}:/evidence" $image chmod 700 /evidence
```

授权前在独立 DBA 终端重做第 2 步所有核验，确认只多出上述两个已登记账号，所有写入者关闭，迁移账号仅 USAGE。留存授权前后和收回后的脱敏差异。临时权限仅限目标库。禁止授予 ALL、转授权、角色或其他权限。DBA 必须全程在线，约定截止时间，超时立即终止迁移并收权。

```powershell
function Invoke-PwAdmin([string]$Sql) {
    $Sql | docker compose @db exec -T mysql sh -ec 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql --protocol=socket -uroot -N -B'
    if ($LASTEXITCODE) { throw 'DBA command failed' }
}
function Close-PwMigration {
    Invoke-PwAdmin "ALTER USER 'pwmigrate'@'172.30.248.0/255.255.255.240' ACCOUNT LOCK;"
    try {
        $ids = Invoke-PwAdmin "SELECT ID FROM information_schema.PROCESSLIST WHERE USER='pwmigrate';"
        foreach ($id in $ids) { Invoke-PwAdmin "KILL CONNECTION $([long]$id);" }
    } finally {
        Invoke-PwAdmin "REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'pwmigrate'@'172.30.248.0/255.255.255.240';"
        Invoke-PwAdmin "SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240'; SELECT account_locked FROM mysql.user WHERE User='pwmigrate'; SELECT COUNT(*) FROM information_schema.PROCESSLIST WHERE USER='pwmigrate'; SELECT TRIGGER_NAME,EVENT_OBJECT_TABLE,DEFINER FROM information_schema.triggers WHERE trigger_schema='pwexample';"
    }
}
try {
    Invoke-PwAdmin "GRANT CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE ON pwexample.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; GRANT SELECT,SHOW VIEW,TRIGGER,EVENT ON pwexample.* TO 'pwmigrate'@'172.30.248.0/255.255.255.240'; SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';"
    if ((Read-Host 'DBA verified identity, isolation and exact grants? Type YES') -cne 'YES') { throw 'Stop' }
    docker compose @c run --name "${p}-migrate" --rm --no-deps --env-from-file "$site/maintenance.env" -v "${ev}:/evidence" backend python main.py --maintenance schema
    if ($LASTEXITCODE) { throw 'Migration failed' }
} finally {
    Close-PwMigration
}
```

若终端丢失或超时，独立 DBA 先停专属迁移容器 `docker stop "${p}-migrate"`（仍在运行时），在管理端单独执行上述锁定、终止残留连接、撤权及核验 SQL。不要重放授权块。实例失联保持隔离，恢复后先清权。必须看到仅 USAGE、锁定 Y、零会话。失败或中断也要核对实际 DEFINER，保留锁定身份及已存在的触发器必要对象权限，按实际表名处理改名前的 `plc_facts_history`。封存失败卷、日志和证据，不续迁。无收权证据禁止启动。

仅成功到 head 且确认三个 acq006 触发器的定义者均为上述迁移账号后，在独立 DBA 连接执行下列最小授权。不得删除定义者。

```sql
GRANT SELECT,TRIGGER ON pwexample.acq_plc_facts_history TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT SELECT ON pwexample.acq_consumption_streams TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT SELECT ON pwexample.acq_consumption_activation TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
GRANT INSERT ON pwexample.acq_consumption_events TO 'pwmigrate'@'172.30.248.0/255.255.255.240';
SHOW GRANTS FOR 'pwmigrate'@'172.30.248.0/255.255.255.240';
```

确认无有效全局权、无库级 DDL、无角色或会话。使用原迁移凭据从同一来源验证登录明确因账号锁定被拒。网络错误不能代替锁定证明。记录后才可为日常账号授权。

```powershell
docker compose @c run --rm --no-deps --env-from-file "$site/maintenance.env" backend python -c "from database import sync_engine; from sqlalchemy.exc import OperationalError; exec('try: sync_engine.connect()\nexcept OperationalError as e: assert e.orig.args[0] == 3118, e.orig.args[0]\nelse: raise SystemExit(1)'); print('locked')"
```

```sql
GRANT SELECT,INSERT,UPDATE,DELETE ON pwexample.* TO 'pwapp'@'172.30.248.0/255.255.255.240';
ALTER USER 'pwapp'@'172.30.248.0/255.255.255.240' ACCOUNT UNLOCK;
SHOW GRANTS FOR 'pwapp'@'172.30.248.0/255.255.255.240';
```

```powershell
docker run --rm --network none -v "${ev}:/evidence:ro" $image sha256sum /evidence/PW001.json
```

必须退出 0 并有证据。DBA 核对 `SELECT version_num FROM alembic_version` 仅一行目标 head，对照模型和迁移逐模块核对表列、索引、约束、默认值、时间及 `ingest_contract`。保留证据与摘要。锁定迁移账号并轮换密码，保留触发器定义者权限，移除一次性维护文件。若失败，DDL 可能部分提交，封存现场，另建独占实例和空卷重演。禁止在原库续跑、清库、stamp、补表或修改版本。

用日常账号独立核对下列结果与 DBA 记录。再临时编辑 `$site/app.env`，设 `ADMIN_BOOTSTRAP_ENABLED=True`、自定 `ADMIN_BOOTSTRAP_USERNAME` 和强随机 `ADMIN_BOOTSTRAP_PASSWORD`，保持 `ADMIN_BOOTSTRAP_RESET_PASSWORD=False`，其他初始化关闭。

```powershell
docker compose @c run --rm --no-deps backend python -c "from database import sync_engine; c=sync_engine.connect(); print(c.exec_driver_sql('SELECT DATABASE(),@@server_uuid,CURRENT_USER(),VERSION()').one()); print(c.exec_driver_sql('SHOW GRANTS').all()); c.close()"
```

```powershell
docker compose @c run --rm --no-deps backend python main.py --maintenance bootstrap-users
docker compose @c run --rm --no-deps backend python main.py --maintenance bootstrap-users
```

预期先 `created` 再 `exists`，不重设密码或提权。立即关闭开关、清空初始化密码并保存。确认日常配置无维护凭据，入口只允许已审批来源。

```powershell
docker compose @c up -d --no-build --force-recreate --wait backend frontend
docker compose @c ps
docker inspect "${p}-backend-python" "${p}-frontend-typescript" --format '{{json .Mounts}}'
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
Start-Process http://127.0.0.1:18081/login
```

两服务 healthy，只有回环 Web 发布，确认 dist、nginx.conf、应用 env 和私有卷只读，日志可写。健康检查不查库。管理员登录后在用户管理创建主管和操作员，逐个验证菜单、直接 URL、API 拒绝及已授权读写，刷新深链并按业务键对账。保卷重启后复查原密码、权限、记录及上海时间。首次无前版时故障即 `docker compose @c stop frontend backend`，保留并核对新写入，按[恢复流程](../../docs/python-typescript-operations.zh-CN.md)排查，不转旧端、不双写。

核对日常账号的采集写入、消费和受保护写入拒绝。保卷重启或恢复至新独占实例后，复验定义者、最小权限和同一组操作，禁止恢复临时全局授权。
