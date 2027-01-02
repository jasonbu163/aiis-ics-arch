# JS 与 C# 同源站点

[存储、兼容性与恢复](../docs/storage.zh-CN.md)

> **Docker Dev 仅限可信内网。** 默认向全部 IPv4 网卡（`0.0.0.0`）发布 Vite 源码和 API。请限制防火墙来源，禁止公网访问。仅本机使用时，启动或升级前在 `platform-world/backend-csharp/.env.dev` 设置 `DEV_BIND_IP=127.0.0.1`。

[Docker Dev](../docs/dev.zh-CN.md) 与 Python + TS 分时共用内置库。从 `platform-world/deployment` 操作。新站只执行一次 `node dev.mjs create csharp-js`，已有站用 `node dev.mjs up csharp-js`，切换用 `node dev.mjs switch csharp-js`。执行 `node dev.mjs status` 后在 `http://127.0.0.1:5190/login` 登录。

## 手动生产部署

[Mac、Win11、Linux 国内源与官方源切换](../docs/sources.zh-CN.md)

生产部署（外置 MySQL，任选一套，默认读写） · [Win11](../windows/external.zh-CN.md) · [Linux](../docs/linux-prod.zh-CN.md)

从仓根使用 POSIX shell，准备 Docker Engine Linux、Compose v2、Node 22、pnpm 11.11.0、curl 和已获准的现有 MySQL 私网。仅面向回环，外部访问、证书终止和现场切换另行审批。

[部署目录](../README.zh-CN.md) · [C#](../../backend-csharp/README.zh-CN.md) · [授权的空库初始化流程](../python-typescript/README.zh-CN.md)

## 1. 独立准备前端

每次换一个新版本标识。只复制审核过的源码与公开资源。按站点修改下面的公开值，角色页面键取自 JS manifest，操作员为主管子集，排班采用与后端一致。页面选项不授予 API 权限。

```sh
set -eu
VERSION=r3-local1
D=platform-world/deployment/csharp-javascript
OUT="$PWD/.local/ARCH-BE-021/$VERSION"
mkdir -p "$OUT"
mkdir "$OUT/client"
(cd platform-world/frontend-javascript && cp -R index.html vite.config.js package.json pnpm-lock.yaml pnpm-workspace.yaml public scripts src "$OUT/client/")
(
cd "$OUT/client"
env -i PATH="$PATH" HOME="$HOME" sh -eu <<'BUILD'
export VITE_API_BASE_URL=/api/v1 VITE_REQUEST_TIMEOUT=10000 VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false VITE_SCHEDULING_ADOPTED=false
export VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]' VITE_OPERATOR_PAGE_ACCESS_JSON='[]'
export VITE_SYSTEM_NAME_ZH_CN=AIIS VITE_SYSTEM_NAME_EN_US=AIIS VITE_SYSTEM_SUBTITLE_ZH_CN='' VITE_SYSTEM_SUBTITLE_EN_US=''
export VITE_BRAND_LOGO_FILE=demo-organization-logo.svg VITE_BRAND_LOGO_ALIGN=center VITE_BRAND_GLOW_LEFT=light VITE_BRAND_GLOW_CENTER=accent VITE_BRAND_GLOW_RIGHT=accent
pnpm install --frozen-lockfile
pnpm check:modules
pnpm check:access --mode production
pnpm build
BUILD
)
export PW_DIST_DIR="$OUT/client/dist"
```

## 2. 站点管理员配置

在受控主机准备三个绝对目录与已登记网络。以下仅为示例，先改路径、网络、项目及镜像标识。准备与审核所列镜像，生产使用审核过的镜像。禁止使用其他组合的环境文件或挂载数据库管理凭据。

```sh
unset COMPOSE_ENV_FILES COMPOSE_FILE COMPOSE_PROFILES
export COMPOSE_DISABLE_ENV_FILE=1
export PW_RUNTIME_DIR=/srv/pw/private PW_LOG_DIR=/srv/pw/logs PW_DB_NETWORK=pw-db
export PW_BACKEND_IMAGE="pw-api:$VERSION"
PROD_PROJECT=pw-csharp-prod
prod() { docker compose -p "$PROD_PROJECT" -f "$D/docker-compose.prod.yml" "$@"; }
prod config --quiet
docker pull nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10
docker build --build-arg PW_SOURCE="${PW_SOURCE:-cn}" -t "$PW_BACKEND_IMAGE" platform-world/backend-csharp
docker image inspect --format '{{.Id}} {{.Config.User}}' "$PW_BACKEND_IMAGE"
```

仅从 [示例](runtime.example.json) 在包外新建 runtime.json。通过受限编辑器填写，禁止在命令行、前端、环境变量或日志中携带秘密。私有目录和日志目录归容器 app 用户（以镜像 id -u 为准），0700，前者只读挂载，后者可写。拒绝符号链接。私有文件同属主 0400，先在宿主核对 UID 映射。

- DBA 在维护侧核对实例、端口、库名和 CURRENT_USER()。ConnectionString 仅填证书匹配的 Server、Port、Database、User ID、Password。Database、ServerUuid 和带来源限制的 Account 独立登记，同目录 ca.pem 只放数据库的可信 CA。镜像固定 VerifyFull、SSL_CERT_FILE=/run/pw/ca.pem 和 SSL_CERT_DIR=/etc/aiis-empty-certs（root 所有空目录），禁止替换信任来源。核实上海时间和已迁移结构。只读账号仅目标库 SELECT，显式 Daily 仅该库 SELECT、INSERT、UPDATE、DELETE。禁 root、全局权、DDL、转授或其他库。保留原账号，缺管理员先走独立授权的 Python bootstrap-users，不重置。
- 密钥管理器独立生成两个至少 32 随机字节的 Base64 值分别填 SigningKeyBase64、BindingKeyBase64。保持 Asia/Shanghai。按授权配置 Modules 和采用开关。Auth 使用 actions，两个权限字符串是 JSON 数组，默认不授权。写入和退出还要求 Daily，服务端仅允许日常名单，拒绝机器写入、控制和维护结构。
- Profiles 可留空，缺少站点目录时无法查询对应站点观测配置，不提供模拟值。获批后把审核过的 observation.json 放同目录并填 `"Profiles":{"Observation":"observation.json"}`。

本次 macOS Docker Desktop 校验发现，直接挂载的主机目录可能显示为 Linux UID 0。不能放宽权限。普通 Linux 直接使用以上由 app 所有的受限目录。仅本机 Desktop 且已获准使用全新专属卷时，可用下列方式准备目录。先确认名称未占用，在专属卷内通过受控的本地管理容器以标准输入安全写入私有文件并设置上列属主和权限。仅由 Docker daemon 解释这两个绝对路径，不从宿主进入虚拟机目录。若平台不支持或属主不符，停止。

```sh
private="$PROJECT-private"
logs="$PROJECT-logs"
for name in "$private" "$logs"; do
  if docker volume inspect "$name" >/dev/null 2>&1; then exit 1; fi
  docker volume create --label "owner=$PROJECT" "$name"
  test "$(docker volume inspect -f '{{.Labels.owner}}' "$name")" = "$PROJECT"
done
docker run --pull=never --rm --network none --user 0 -v "$private:/run/pw" -v "$logs:/app/logs" --entrypoint sh "$PW_BACKEND_IMAGE" -ec 'chmod 700 /run/pw /app/logs && chown app:app /run/pw /app/logs'
export PW_RUNTIME_DIR="$(docker volume inspect -f '{{.Mountpoint}}' "$private")"
export PW_LOG_DIR="$(docker volume inspect -f '{{.Mountpoint}}' "$logs")"
```

## 3. 分时启动与恢复


```sh
prod up -d --no-build --wait
prod ps
curl -fsS http://127.0.0.1:18082/api/v1/health
curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18082/api/v1/auth/me
```

浏览器打开 http://127.0.0.1:18082 ，匿名 me 为 401，登录后检查计划页、刷新及角色拒绝。Web 不公开文档与就绪接口。/health 只证存活，就绪由容器检查。异常先用 prod ps 和受限日志核对挂载、UID、CA、证书名、实例及权限，禁止打印展开配置。

换版前记录镜像 ID、配置版本、dist 与 nginx.conf 摘要，确认结构兼容，排空请求。后端源码变更重新构建新标签，前端变更重新生成独立目录。轮换秘密或切换版本时更新上述路径与镜像后执行 `prod up -d --no-build --force-recreate --wait`，重新登录。失败用 `prod down` 停掉本项目，恢复上一兼容镜像、代理、dist 与配置，再执行生产段并复查。禁止自动退库、切端补写或重试结果未知的写入。停用用 `prod down`，不删除外部网络或数据。
