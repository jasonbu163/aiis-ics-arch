# Linux Docker prod · 独立部署 Python + TS 或 C# + JS

Python 安装或更新前核对[公开路径与隔离](configuration.zh-CN.md#python-换版前检查)及[有效授权](permissions.zh-CN.md)。保留原镜像和配套配置供回退。

[存储、兼容性与恢复](storage.zh-CN.md)

[新机器无代理安装指南 · Mac、Win11、Linux](install.zh-CN.md)

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](dev.zh-CN.md)

[生产页面和 API 权限配置、键清单与回滚](permissions.zh-CN.md)

[Mac、Win11、Linux 国内源与官方源切换](sources.zh-CN.md)

[English](linux-prod.md) · [Windows 外置 MySQL 与 DBA 操作](../windows/external.zh-CN.md)

Python + TS 可单独作为 Linux 生产站点。也可单独部署 C# + JS。默认用 pw_ics_app 读写同一个 pw_ics 库，已有权限和业务写入范围不变。只有维护步骤使用 pw_ics_mig。脚本不创建 MySQL，不要求运行另一套业务服务。

首次安装前准备应用账号及容器实际来源授权。启动器读取[外置模板](../.env.external.example)，从 `check` 或 `attach` 取得地址和端口，交互读取密码，生成站点私有配置和对应 `app.env` 或 `runtime.json`。无需另建 `.env.external`。若需调整端口或[角色权限](permissions.zh-CN.md)，Python 的端口和 API 权限填在 `python-typescript/.env.prod`，C# 的端口填在 `csharp-javascript/.env.prod`，API 权限填在 `../backend-csharp/.env.docker.prod`。C# 还要准备 `ca.pem`。页面权限填在所选前端的 `.env.production`。

## 1. 选定数据库

使用同一运维用户，在干净提交的 platform-world/deployment 下执行。准备 Bash、Git、Docker Engine 默认本地 Unix socket、支持 !reset 和 !override 的 Compose、Node 22.19.0、pnpm 11.11.0 和构建依赖网络。配置及状态在 ~/.local/share/aiis/pw-external，目录权限 0700。模板为 [.env.external.example](../.env.external.example)。容器须能解析并访问下列示例地址对应的实际 MySQL 主机，替换地址和端口，不用容器内的 127.0.0.1。每步成功后再继续。

**已经在 Win11 或别处完成初始化**时，仅在新部署机执行下列命令，核对 DBA 提供的实例 UUID，输入应用密码，直接进入第 2 节。DBA 需为实际应用来源配置单库权限。不能用 attach 接管迁移中断的库。

```bash
bash linux-prod.sh attach db.example.internal 3306
```

**只有未初始化的全新空库**执行下面两步。依次按[DBA 检查、专用账号、临时授权及收权 SQL](../windows/external.zh-CN.md)完成检查与配合。可共用 MySQL 8 实例（完整初始化从 8.0.29 起，含 8.0.45），仅给目标库临时权限。保持上海时钟并在初始化前确认触发器策略。check 只探测数据库并准备配置。确认停写且 DBA 在场后再运行 init-db，按提示输入 INIT pw_ics 和口令。

```bash
bash linux-prod.sh check db.example.internal 3306
# 此时由 DBA 授予临时迁移权限
bash linux-prod.sh init-db
```

无论成败都立即锁定迁移账号、核清会话并收权。成功后按手册保留触发器定义者的表权限。仅管理员创建失败且已记录完整迁移时才使用 bash linux-prod.sh bootstrap。部分 DDL 或状态不明时停止，不重跑。

## 2. 二选一部署应用

**Python + TS** 只需以下两条命令。deploy 构建生产镜像和静态资源并创建容器，start 启动已部署版本。打开 [本机 18081](http://127.0.0.1:18081/login) 用 admin 登录，核对计划与实绩。

```bash
bash linux-prod.sh deploy python-ts
bash linux-prod.sh start python-ts
```

**C# + JS** 使用 Daily 和单库 CRUD。将签发 MySQL 证书的公开 CA 放在站点目录的 ca.pem，证书 SAN 要匹配连接地址。应用按 VerifyFull 校验。仅做只读验证时在 deploy 命令末尾加 --read-only，另备受限的 pw_ics_ro。打开 [本机 18082](http://127.0.0.1:18082/login)。Python 维护镜像用于初始化与部署预检，日常运行不启动 Python 服务。

```bash
bash linux-prod.sh deploy csharp-js
bash linux-prod.sh start csharp-js
```

## 3. 日常操作

运行 `bash linux-prod.sh status` 查看状态。停上游、排空写入后运行 `bash linux-prod.sh stop`。重启只用上面的 start 命令。每套仅 deploy 一次。本机分时运行，切换后重新登录，禁止双写或跨端补写。Web 默认仅回环监听，外部访问需受控反代、TLS 和来源限制。数据库备份与升级单独管理。Linux 实机部署待验证。


## 更换已部署站点的 Logo

从 platform-world/deployment 操作。将图片放在 `../frontend-typescript/src/assets/brand/logo.png`，在 `../frontend-typescript/.env.production` 中设置 `VITE_BRAND_LOGO_FILE=logo.png`。若文件不存在，先复制同目录 .env.production.example。源码 .env、Docker 开发 .env.docker.dev 和后端配置不变。完整字段与恢复方式见[统一手册第 6 节](../windows/external.zh-CN.md)。C# + JS 使用 frontend-javascript 目录和 csharp-js 参数。

先停上游并排空写入。逐条执行，失败就停止。使用当前 Git 提交和本机品牌配置构建前端，复用后端镜像。

```bash
bash linux-prod.sh stop
bash linux-prod.sh update-web python-ts
bash linux-prod.sh start python-ts
```

## 局域网访问、独立 API、更新与回滚

首次安装可在 deploy 前配置，尚无站点时跳过 status。已有外置 MySQL 站点继续使用原运维账号、仓库和站点目录，直接执行本节。不要重复 check、init-db 或 deploy。旧站点只拉代码或重启仍沿用原绑定。

| 组合 | 本机配置 | Web | 独立 API |
|---|---|---|---|
| python-ts | `python-typescript/.env.prod` | 18081 | 18108 |
| csharp-js | `csharp-javascript/.env.prod` | 18082 | 18109 |

1. 在原部署目录拉取已批准的代码，查看服务器网卡 IPv4。以下以 Python + TS 为例。C# + JS 用表中对应的目录、组合名和端口。

```bash
# platform-world/deployment
git pull --ff-only origin main
bash linux-prod.sh status
ip -4 address
f=python-typescript/.env.prod
test -f "$f" || cp "$f.example" "$f"
vi "$f"
```

2. 仅改这四项。用服务器实际网卡地址替换示例 IP。默认 127.0.0.1 仅本机可用。绑定具体网卡后用该 IP 访问。若需同时支持本机回环和局域网，可将相应 IP 设为 0.0.0.0，这会监听所有 IPv4 接口。客户端始终填写真实地址。两个端口须不同且可用。

```dotenv
FRONTEND_BIND_IP=192.168.1.100
FRONTEND_HOST_PORT=18081
BACKEND_BIND_IP=192.168.1.100
BACKEND_HOST_PORT=18108
```

脚本不改防火墙。仅允许可信来源访问这两个 TCP 端口，Web 仍代理 `/api/v1/`。不要公开 MySQL 或将明文 HTTP 暴露到公网。跨不可信网络使用 TLS。参见 [Docker 端口发布](https://docs.docker.com/engine/network/port-publishing/)。

核对 [Docker 转发规则](https://docs.docker.com/engine/network/packet-filtering-firewalls/)，不能仅依赖 UFW。

3. 已部署站点先暂停上游并排空写入。同一组合运行中无需手动 stop。另一组合运行时先停它。按需只选一条命令。首次安装仍用前文 deploy 和 start。

| 需要更新的内容 | 命令 |
|---|---|
| 仅应用端口配置，复用页面与镜像 | `bash linux-prod.sh update-ports python-ts` |
| 前端代码或 Logo | `bash linux-prod.sh update-web python-ts` |
| 后端代码 | `bash linux-prod.sh update-backend python-ts` |
| 前后端一起 | `bash linux-prod.sh update python-ts` |
| 恢复上一版前后端和端口 | `bash linux-prod.sh rollback python-ts` |

更新读取当前提交和对应的 .env.prod。品牌和页面授权用前端 .env.production，Python 的 API 授权也在 `python-typescript/.env.prod`。只改授权时保留已有端口行，省略的绑定沿用站点值。C# 仍读 `backend-csharp/.env.docker.prod`。涉及后端构建时若迁移文件变化，先单独评估数据库兼容性。所有更新都先准备新容器，再短暂停服切换并检查健康状态。原先停机的组合也会短暂启动检查，完成后保持停机，需要时执行 `bash linux-prod.sh start python-ts`。

构建失败保留旧版，切换失败尝试自动恢复。用 `bash linux-prod.sh status` 查看 api/web、地址、版本及 previous。若提示 Interrupted switch，按提示执行 rollback。若意外断电留下 external.lock，先确认没有部署进程再移走站点目录中的残留锁。每套可回滚到紧邻的上一版，首次更新前没有回滚点。回滚不改 Git、本机 env 或数据库，下次更新前核对配置。历史容器、镜像和版本目录不自动删除，保留当前和上一版依赖，勿执行全局 prune。

4. 从获准的另一台电脑打开 `http://192.168.1.100:18081/login`，检查以下两个地址均返回 HTTP 200。

```bash
curl -i http://192.168.1.100:18081/api/v1/health
curl -i http://192.168.1.100:18108/health
```

DAA、SMA 在各自的配置中填写服务根地址，核对已有上传目标及映射地址。第三方按接口合同使用 `http://192.168.1.100:18108/api/v1`。健康检查只确认连通性，仍需原有业务授权、凭据和模块配置。未确认的写入不要重发。

```dotenv
DAA_BACKEND_BASE_URL=http://192.168.1.100:18108
SMA_BACKEND_BASE_URL=http://192.168.1.100:18108
```
