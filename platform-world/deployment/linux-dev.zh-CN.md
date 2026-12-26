# Linux 用 Docker 开发 Python + TS

[English](linux-dev.md) · [部署总览](README.zh-CN.md) · [已有开发库](python-typescript/README.zh-CN.md)

**首次做 1–5，日常只看第 6 节。** 适用于全新独占开发机。Docker 管理 MySQL 8.4.6 和持久卷，[初始化助手](init-db.mjs)建表并创建管理员。你只需核对目标、输入内网 IPv4 和数据库 UUID，无需手写建表或授权 SQL。以下流程仅经静态检查，Linux 实机待验证。

## 1. 检查主机并下载源码

准备 Linux Bash、Git、Node 22.19、curl、iproute2、本机 Docker Engine 和支持 `!reset`、`!override`、`--wait` 的 Compose（2.24.4+）。Python、uv、pnpm 和 MySQL 在容器内。用同一用户和干净的 Bash，清除 DOCKER_HOST、COMPOSE_*、PW_*、MYSQL_*、DEV_*、FRONTEND_*、VITE_* 和 LAN_IP 等覆盖。**逐段执行，任一命令失败立即停止。**

```bash
git --version
node --version
docker context show
docker context inspect --format '{{.Endpoints.docker.Host}}'
docker info --format '{{.OSType}}/{{.Architecture}}'
docker compose version
ip -br -4 addr
ss -ltn '( sport = :8000 or sport = :5191 )'
docker ps --format '{{.Names}} {{.Ports}}'
```

确认本地 Unix socket、Linux 容器、8000 和 5191 空闲。记下主机可信网卡的 IPv4。仅在隔离开发网使用，HTTP 明文传输密码和令牌，Vite 会提供源码。事先通过上游 ACL 或 Docker 转发链限制 TCP 5191 仅允许获准客户端，不能仅依赖主机 INPUT 规则或绑定地址。无法限制时用 127.0.0.1，仅本机访问。禁止公网、端口转发和生产数据。

```bash
cd "$HOME"
git clone https://github.com/jasonbu163/aiis-ics-arch.git pw-dev
cd "$HOME/pw-dev/platform-world/deployment"
git rev-parse HEAD
git status --short
```

确认 HEAD 与获准提交一致，工作树干净。下文均在 `platform-world/deployment`。已有同名目录、私有配置或不明资源时停止，勿覆盖。

## 2. 一次生成配置

输入上一步的单个 IPv4，如 `192.168.10.20`，不要填网段、端口或 0.0.0.0。私有目录使用普通绝对路径，不含引号、美元符或空格。

```bash
umask 077
site="$HOME/pw-dev-site"
node init-db.mjs prepare ts "$site"
cp -n ../frontend-typescript/.env.docker.dev.example ../frontend-typescript/.env.docker.dev
read -rp 'Trusted LAN IPv4: ' lan
grep -E '^(PW_DB_NETWORK|PW_ENV_FILE)=' "$site/compose.env" > "$site/dev.env"
id=$(sed -n 's/^MYSQL_DATABASE=//p' "$site/db.env")
printf 'COMPOSE_PROJECT_NAME=%sdev\nLAN_IP=%s\n' "$id" "$lan" >> "$site/dev.env"
cat > "$site/dev.yml" <<'YAML'
services:
  backend:
    environment:
      MYSQL_HOST: mysql
      MYSQL_PORT: "3306"
    volumes:
      - type: bind
        source: ${PW_ENV_FILE:?Missing app.env}
        target: /app/.env
        read_only: true
        bind:
          create_host_path: false
  frontend:
    ports: !override
      - "${LAN_IP:?Missing LAN_IP}:5191:5191"
YAML
docker ps -a --filter "name=$id"
docker volume ls --filter "name=$id"
docker network ls --filter "name=$id"
docker image ls "$id-backend:initial"
```

最后四项应无匹配资源。保管仓库外的 `$site`，勿提交或分享配置。先取得新实例、迁移、临时授权和管理员写入许可。

| 文件 | 用途 |
| --- | --- |
| `db.env` | 独占数据库项目、随机库名及 root 密码。[数据库模板](docker-compose.database-only.yml)叠加[私网配置](docker-compose.database-only.private.yml)，取消 3307 发布。 |
| `compose.env`、`app.env` | 前者只用于准备维护镜像。后者含随机 JWT 密钥和 pwapp 口令，只读挂载到 Python，保留关闭的初始化开关。 |
| `dev.env`、`dev.yml` | [开发模板](python-typescript/docker-compose.dev.yml)叠加[私网连接](docker-compose.app-private.yml)及本机覆盖。Python 用 mysql:3306 取代宿主机地址，Vite 替换原回环映射。 |
| `../frontend-typescript/.env.docker.dev` | 只放公开值。保留 `/api/v1`、`http://backend:8000`，模拟和演示账号关闭。 |

## 3. 设置命令并检查空库

**每次打开新 Bash 都先执行这一个代码块**，恢复数据库和应用命令。

```bash
cd "$HOME/pw-dev/platform-world/deployment"
site="$HOME/pw-dev-site"
db=(docker compose --env-file "$site/db.env")
dev=(docker compose --env-file "$site/dev.env" -f python-typescript/docker-compose.dev.yml -f docker-compose.app-private.yml -f "$site/dev.yml")
id=$(sed -n 's/^MYSQL_DATABASE=//p' "$site/db.env")
lan=$(sed -n 's/^LAN_IP=//p' "$site/dev.env")
```

默认启用 binlog。下一块首行放宽此新实例的触发器创建限制，重启仍生效，**仅在 DBA 单独批准后执行**。保留同目录的私有备份。只构建维护用后端，不启动生产栈。

```bash
sed -i.bak 's/^PW_TRUST_CREATORS=OFF$/PW_TRUST_CREATORS=ON/' "$site/db.env"
"${db[@]}" config --quiet
"${dev[@]}" config --quiet
docker compose --env-file "$site/compose.env" build backend
"${db[@]}" up -d --wait mysql
"${db[@]}" ps
docker network inspect "${id}db_default" --format '{{.Internal}} {{range .Containers}}{{.Name}}{{end}}'
"${db[@]}" exec -T mysql sh -ec 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -NB' <<'SQL'
SELECT @@server_uuid, @@version, TIMESTAMPDIFF(SECOND,UTC_TIMESTAMP(),NOW()),
       @@log_bin, @@log_bin_trust_function_creators;
SHOW DATABASES;
SQL
```

预期 MySQL healthy，无宿主发布端口，网络显示 true 且仅有该 MySQL。记录首列 UUID。核对版本 8.4.6、上海偏移 28800、最后两列为 1 和 1（或 binlog 已关闭），仅四个系统库和新库。保持空库独占，暂停写入，不接入其他客户端。

## 4. 初始化一次

输入刚核对的 UUID。

```bash
read -rp 'Verified MySQL UUID: ' uuid
node init-db.mjs init ts "$site" "$uuid"
```

必须同时看到 `Temporary grants revoked` 和 `Admin created`。助手核实空卷对应的新空库，传入 `PW_EXPECTED_*`（主机、端口、库名、UUID 和账号）、`PW_WRITES_PAUSED=1` 和 `PW_OPERATION_ID`。一次性容器执行 `--maintenance schema`，核对 40 条 Alembic 迁移至 `e4122104c101`。历史迁移临时使用目标库 DDL/DML 及目标库 SELECT、SHOW VIEW、TRIGGER、EVENT。收权并锁定 migrator 后，保留三条触发器定义者所需的四张表权限。pwapp 仅获目标库增删改查。`--maintenance bootstrap-users` 仅本次开启 admin 创建。

**失败或断电**时保持隔离，不启动应用、不直接重跑、不 stamp、不删卷。保留 `identity.txt`、`migration.jsonl`（如已生成）、数据卷和 `<库名>-evidence` 卷。DBA 通过 `"${db[@]}" exec mysql mysql -uroot -p` 在提示处输入 db.env 中的口令，核对 UUID 和身份文件中的网段，停止残留迁移进程，锁定对应 migrator，断开会话，收回临时权限并复查授权、锁和会话。勿删除触发器定义者。部分 DDL 可能已提交，另行批准后以新项目和新卷恢复。

## 5. 启动热更新并从局域网登录

```bash
"${dev[@]}" up -d --build --wait
"${dev[@]}" ps
curl -fsS http://127.0.0.1:8000/health
curl -fsS -o /dev/null "http://$lan:5191/login"
printf 'http://%s:5191/login\n' "$lan"
```

确认两服务 healthy，只有指定 IPv4 发布 5191，8000 仅在 127.0.0.1，后端健康检查和前端登录页请求均成功。先在允许的另一台电脑打开打印的地址，例如 `http://192.168.10.20:5191/login`，并确认未授权来源不可达。用 `admin` 和 `$site/initial-admin.txt` 中的密码登录，立即改密并安全移除该文件。在用户管理中查到 admin，浏览器网络面板中同源 `/api/v1` 请求成功，才算读库通过。健康接口只检查进程。任务、观测、PLC 等可选接入默认关闭。

## 6. 日常启停与排障

新终端先执行第 3 节首个代码块。停机前暂停写入，先停应用再停专属库，保留卷。

```bash
"${dev[@]}" stop frontend backend
"${db[@]}" stop mysql
```

重新启动前核对原容器、网络和数据卷，缺失时先排查，禁止重新初始化。

```bash
"${db[@]}" ps -a
"${dev[@]}" ps -a
```

确认后先启库再启应用。

```bash
"${db[@]}" up -d --no-recreate --wait mysql
"${dev[@]}" up -d --no-build --wait
"${dev[@]}" logs --tail 50 backend frontend
```

- 页面打不开时先核对网卡地址、端口映射和允许来源。关闭局域网访问用 `"${dev[@]}" stop frontend`，将 dev.env 中 LAN_IP 改为 127.0.0.1，重新执行第 3 节首块和上方启动块，确认旧地址不可达。
- 页面可达但登录失败时核对 Vite 代理、后端日志、mysql 私网和 pwapp 配置。数据库日志用 `"${db[@]}" logs --tail 50 mysql`，分享前脱敏。不要开放 3306 或 8000 排障。
- 源码修改通常热更新。依赖或镜像变化时核对锁文件和已有依赖卷后按第 5 节重建。涉及库结构时另走[升级与恢复](../docs/python-typescript-operations.zh-CN.md)，禁止用 `down -v` 更新。
