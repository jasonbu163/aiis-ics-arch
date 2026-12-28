# Mac、Win11、Linux 下载源切换

[新机器无代理安装指南 · Mac、Win11、Linux](install.zh-CN.md)

[English](sources.md) · [部署总览](../README.zh-CN.md) · [Win11 生产](../windows/external.zh-CN.md) · [跨平台开发](dev.zh-CN.md) · [Linux 生产](linux-prod.zh-CN.md)

Python + TS 与 C# + JS 默认使用国内依赖源。已在 Win11 配好 Docker Hub 镜像的机器无需重复设置。下载源只影响安装和构建。现有容器、数据库、品牌与业务 env 保持原样。国内服务可能限流、缺包或同步延迟，只使用现场认可的源。

## 可选的建库前准备

在部署目录仅选一条。check 仅测宿主 HTTPS，AUTH 401 表示仓库要求认证。prepare 在当前受支持的本机引擎核对平台与 mysql:8.4.6，缺镜像时拉取。独立库到此结束，Dev 再用真实 Dockerfile 和项目锁构建 Python 维护镜像、所选后端与前端。无需先建站、建卷或启动服务。

```sh
node sources.mjs prepare dev python-ts
node sources.mjs prepare dev csharp-js
node sources.mjs prepare database-only
```

默认 create 自动重复此检查，按实际输入复用 BuildKit 缓存并用已准备镜像首装。local image verified 表示本地命中，pull completed 仍可能复用层，CACHED 计数仅表示缓存步骤。普通成功无法证明无缓存冷装、离线重装或目标网络可用。用 `docker image ls 'pw-prepare-*'` 查看标签和大小，层可共享。结束后仅在确认无依赖且获批时用 docker image rm 加准确标签移除，禁止全局清缓存。

### Docker Dev 的镜像选择

四种引擎共用流程。Dev 的 cn 模式在没有 daemon mirror 时优先直接使用 `docker.m.daocloud.io/library/` 的 MySQL、Python 和 Node。有加速时优先保留 Hub 路径。基础仓库连接失败时可再试另一条路径，保留版本和固定摘要。uv 使用 `ghcr.m.daocloud.io`。official 只向原上游请求，Hub 仍遵循引擎设置。保留现有代理。check 的 Hub 或 DaoCloud 单路失败不阻断另一条，其他依赖源仍须可达。

MySQL 8.4.6 按受管标签、MYSQL_VERSION 和平台核对，未固定摘要。Python、Node、uv 按 Dockerfile 清单摘要、完整镜像 ID 和系统架构核对。同 ID 的官方或指定镜像仓库 RepoDigest 可复用。短名 DIGEST 为 none 时仍可通过另一仓库证明。仅标签、ID 或不同的平台子清单不足以证明索引，缺失时按摘要补拉。

prepare、create 和日常重建共用 Buildx 输入，重建只处理两个应用。即使基础镜像命中，BuildKit 仍可向所选仓库请求相同摘要的元数据。metadata steps 只表示解析步骤，无法推断网络次数。源码、Dockerfile 或锁变更可能触发依赖下载。无法联网时请先准备获准的同架构镜像与可达依赖源，导入后重新核验摘要。普通 save/load 可能丢失 RepoDigest，不能保证离线构建。

准备失败先核对阶段、镜像、平台与包名，按 DNS、证书、超时、认证、限流或缺包提示修复。当前 shell 用 `export PW_SOURCE=official`，PowerShell 用 `$env:PW_SOURCE='official'`，恢复时替换为 cn。切源不更改系统、Git 或 Docker Hub。准备阶段失败可重试相同命令。若已有站点登记或初始化已开始，保留现场，按[恢复步骤](storage.zh-CN.md)处理。

## 1. 可选的 Docker Hub 加速

Python、Node、Nginx、MySQL 使用 Docker Hub 镜像名。需要加速时，备份并合并下列键，保留其他设置。Mac 和 Win11 打开 Docker Desktop → Settings → Docker Engine。Linux 常规系统服务使用 `/etc/docker/daemon.json`。在允许中断 Docker 服务的窗口应用并重启，Linux 可用 `sudo systemctl restart docker`。用 `docker info` 检查 Registry Mirrors。切回直连时还原原配置并重启。项目不会替你改全局设置。[Docker 说明](https://docs.docker.com/docker-hub/image-library/mirror/)

```json
{ "registry-mirrors": ["https://docker.m.daocloud.io"] }
```

## 2. Docker Dev 和 Prod

项目构建默认 `cn`。uv 工具镜像和 .NET SDK、ASP.NET 镜像经 [DaoCloud](https://github.com/DaoCloud/public-image-mirror) 的 GHCR、MCR 镜像站下载。Python 包和开发镜像 Debian 包用阿里云，npm 和 pnpm 用 [npmmirror](https://npmmirror.com/)，NuGet 用[华为云](https://mirrors.huaweicloud.com/repository/nuget/v3/index.json)。使用 BuildKit。Docker Hub 独立按第 1 节配置。

需切回官方源时，在运行构建的同一个终端执行对应命令。要恢复国内源，将 official 换成 cn，或关闭该终端。只设置当前会话，不写入 .env、.env.prod 或应用配置。

```powershell
# Win11 PowerShell
$env:PW_SOURCE = 'official'
```

```bash
# macOS zsh / Linux Bash
export PW_SOURCE=official
```

- Win11 的 `external.ps1` 与 Linux 的 `linux-prod.sh` 在构建后端和安装前端依赖时自动使用该选择。已有站点若确需重建两端，按原手册排空写入后执行 `.\external.ps1 update python-ts` 或 `bash linux-prod.sh update python-ts`。C# + JS 用 `csharp-js`。仅换源无需立即更新、初始化或清理缓存。
- 两套 Docker Dev 通过 `node dev.mjs rebuild python-ts` 或 `node dev.mjs rebuild csharp-js` 传递 PW_SOURCE。Python Prod Compose 在构建时传递，C# Prod 手工构建时需显式指定。

```bash
docker build --build-arg PW_SOURCE=official -t pw-csharp:local ./backend-csharp
docker build --build-arg PW_SOURCE=official -f frontend-typescript/Dockerfile.dev -t pw-ts:dev ./frontend-typescript
```

## 3. 本机源码运行

推荐在 platform-world/deployment 运行 `node sources.mjs install python-ts` 或 `node sources.mjs install csharp-js`。两者读取当前终端的 PW_SOURCE，一次安装前后端锁定依赖。原生打包也使用该开关。以下是直接调用工具时的等价操作。

按项目 README 准备对应工具。以下为原生命令，在各工程目录执行。`PW_SOURCE` 由安装脚本、部署工具和构建步骤读取，直接运行包管理器时用本节参数。

**前端**。进入 `frontend-typescript` 或 `frontend-javascript`。如尚未安装 pnpm，可用 `npm install -g pnpm@11.11.0 --registry=https://registry.npmmirror.com/`，官方地址为 `https://registry.npmjs.org/`。已有指定版本时跳过。先执行 `pnpm config get registry` 检查项目设置。下面两条选一条，完成后按原手册运行 `pnpm dev` 或 `pnpm build`。

```bash
pnpm install --frozen-lockfile
pnpm install --frozen-lockfile --registry=https://registry.npmjs.org/
```

**Python**。在 `backend-python` 默认执行 `uv sync --frozen --extra dev`。锁文件含阿里云完整下载地址，仅改索引不能替换这些地址。若需直连 PyPI，在已有项目 .venv 中执行下列命令。首次可先 `uv venv --python 3.11`。从锁文件导出带哈希的开发依赖，分步执行，失败即停。安装后使用 `uv run --no-sync run.py`，避免自动重新同步。导出文件可删除。

```bash
uv export --frozen --extra dev --no-emit-project --output-file .venv/pw-locked.txt
uv pip install --no-config --index-url https://pypi.org/simple --require-hashes -r .venv/pw-locked.txt
uv pip install --no-config --index-url https://pypi.org/simple --no-deps -e .
```

**C#**。在 `backend-csharp` 选择一条。测试项目按需替换项目路径。随后使用原 build 或 run 命令并加 `--no-restore`。

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore AIIS.Backend.Api.csproj --source https://api.nuget.org/v3/index.json --locked-mode
```

## 4. 排查

先看失败域名。Docker Hub 超时查第 1 节。镜像站缺少指定摘要、平台或包时，按第 2 或 3 节切换官方源。pnpm 校验元数据也可能需要联网。保留锁文件、版本、哈希与证书校验。若出现哈希不一致，停止并核对来源。不要在地址中填写密钥。

## Python + TS Dev 的可选下载参数

仅用于实际构建，包括 prepare、普通 create、缺镜像时补建和 rebuild。已有镜像且有可信回执时，可改按 [Dev 首建复用](dev.zh-CN.md) 跳过准备，不必先 check 或 prepare。见[方德排障](troubleshooting.zh-CN.md#fangde)。

| 进程变量 | 作用域和默认值 |
| --- | --- |
| PW_BUILD_NETWORK | default 保持原网络。仅在可信构建环境显式选 host，向 Buildx 传 --network=host。失败时清除此变量，不改变 Compose、代理或 DNS。 |
| PW_PYTHON_SOURCE / PW_NPM_SOURCE | 各自选 cn 或 official，默认继承 PW_SOURCE。前者仅影响两份 Python 镜像的 uv 包下载。后者同时控制 npm 安装固定 pnpm 和 pnpm install。基础镜像、uv 工具及 Debian 仍按 PW_SOURCE。 |
| PW_UV_CONCURRENCY / PW_UV_TIMEOUT_SECONDS | uv 并发与秒超时，省略沿用 uv 默认。 |
| PW_PNPM_CONCURRENCY / PW_PNPM_TIMEOUT_MS | 仅 pnpm install，默认并发 6、原超时和重试策略，不影响安装 pnpm 本身。 |

下载数值只接受正安全整数。示例使用一次性 shell 设置，PowerShell 可在新终端逐项设置同名环境变量。check 只测宿主 HTTPS 元数据，未验证压缩包、CDN 或构建网络。检查后如需构建，在同一终端执行 `node sources.mjs prepare dev python-ts`。关闭终端恢复默认。

```sh
export PW_SOURCE=cn PW_BUILD_NETWORK=host PW_PYTHON_SOURCE=cn PW_NPM_SOURCE=official
export PW_UV_CONCURRENCY=1 PW_UV_TIMEOUT_SECONDS=120
export PW_PNPM_CONCURRENCY=1 PW_PNPM_TIMEOUT_MS=120000
node sources.mjs check dev python-ts
```
