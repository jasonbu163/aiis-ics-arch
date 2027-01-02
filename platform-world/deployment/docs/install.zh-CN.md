# 新机器安装与部署：Mac、Win11、Linux

已有工具的机器先核对版本，再选[宿主机源码](database-only.zh-CN.md)、[Docker Dev](dev.zh-CN.md)或[原生产入口](prod.zh-CN.md)。

[存储、兼容性与恢复](storage.zh-CN.md)

[English](install.md) · [部署总览](../README.zh-CN.md) · [镜像地址与切源](sources.zh-CN.md)

没有代理、可以访问国内镜像站的机器默认走国内源。首次构建仍需联网。选择一种方式，按需安装工具即可。如果只想在新机器跑起来，推荐 **Docker Dev**，它会自动建独立开发库。已有生产站点直接看[更新手册](prod.zh-CN.md)，不要重做初始化。

## 方德 Linux 新机最短路径

在方德 Debian 系统的受信 APT 配置中确认系统工具和引擎来源，先核对发行版与架构，勿直接套用其他 Debian 版本的仓库。按下文准备 Git、Node 22.19.0、支持 BuildKit 的本机 Docker Engine 与 Compose。用获准的 Git 或 Gitee 地址检出完整源码。原生引擎使用 default。已有 Linux Docker Desktop 时，Dev 可直接使用 desktop-linux，无须启动另一个引擎。

> **Docker Dev 仅限可信内网。** 默认向全部 IPv4 网卡（`0.0.0.0`）发布 Vite 源码和 API。请限制防火墙来源，禁止公网访问。仅本机使用时，启动或升级前在 当前组合的 `platform-world/backend-python/.env.dev` 或 `platform-world/backend-csharp/.env.dev` 设置 `DEV_BIND_IP=127.0.0.1`。

确认新站点目录专用、端口空闲，从 `platform-world/deployment` 执行 `node dev.mjs create python-ts`，再用 `node dev.mjs status` 确认三项 healthy。默认国内源，自动先准备再建库。只想事先检查下载和构建时可用 [prepare](sources.zh-CN.md)。新站点默认 bind，Mac、Win11 同样使用该命令和各自的 desktop-linux 上下文。

方德已有站点先核对[登记与恢复](storage.zh-CN.md)，按[日常更新步骤](../linux-dev.zh-CN.md#配置与更新)操作，勿重复 `create`。[方德重启实测](troubleshooting.zh-CN.md#fangde)覆盖已有命名卷站点的桌面登录恢复。方德与 Win11 新建默认 bind 站点的首次启动仍需分别实机核验。

## 1. 先选运行方式

下表命令在 `platform-world/deployment` 执行。外置 MySQL 托管生产入口支持 Win11、Linux。Mac 可使用源码、Docker Dev 或[手工部署 Python + TS 接入现有 database-only bind](../python-typescript/README.zh-CN.md#mac-接入已迁移的-database-only-bind)。

| 方式 | 主机工具 | 下载源检查 |
| --- | --- | --- |
| Python-TS 源码 | Git、Node、pnpm、Python、uv | `node sources.mjs check source python-ts` |
| C#-JS 源码 | Git、Node、pnpm、.NET SDK | `node sources.mjs check source csharp-js` |
| Python-TS Docker Dev | Git、Node、Docker | `node sources.mjs check dev python-ts` |
| C#-JS Docker Dev | Git、Node、Docker | `node sources.mjs check dev csharp-js` |
| Python-TS Docker Prod | Git、Node、pnpm、Docker | `node sources.mjs check prod python-ts` |
| C#-JS Docker Prod | Git、Node、pnpm、Docker | `node sources.mjs check prod csharp-js` |
| C#-JS Windows x64 原生包 | 构建机装 Git、Node、pnpm、.NET SDK、PowerShell 7.4+ | `node sources.mjs check native` |
| database-only | Git、Docker、Node 22.19.0（新建和日常控制必需） | `node sources.mjs check database-only` |

Mac Docker Desktop 手工 Python + TS Prod 复用本机已登记的 database-only bind 时，先按[接入步骤](../python-typescript/README.zh-CN.md#mac-接入已迁移的-database-only-bind)核对原挂载与回环发布。源码用 `127.0.0.1:3307`，手工 Prod 仅在私有 `app.env` 改用 `host.docker.internal:3307`，原内网部署保留 `mysql:3306`。叠加 app-private 后先做双网只读探测，核验通过再启动并独立登录。目标不符或拒绝即停。

新装时源码和生产接独立 MySQL。C#-JS 的 Docker 首装也需要 Python 维护镜像。Windows 原生包的使用机只需浏览器、已校验的完整交付目录、私有配置和已初始化的 MySQL。应用可在无互联网的内网运行。

## 2. 安装系统工具

下载[Node.js 22.19.0](https://nodejs.org/en/blog/release/v22.19.0)，国内可用 [npmmirror](https://npmmirror.com/mirrors/node/v22.19.0/)。按系统和架构选择文件，核对发布者签名或官方 SHA256。若厂商下载入口不可达，可从可信联网机转移已验证的同版本安装包。不要关闭 TLS 验证。

### Mac

1. 终端运行 `xcode-select --install` 安装 Git，已有 Git 时跳过。安装 Node 的 macOS pkg。
2. 容器方式安装 [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/)，选 Apple Silicon 或 Intel。启动后确认 `docker context show` 输出 `desktop-linux`。
3. 原生交叉打包另装 [PowerShell 7.4+](https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-macos)，用 `pwsh -Version` 核对。

### Win11 x64

1. 安装 [Git for Windows](https://git-scm.com/downloads/win)、Node 的 x64 MSI 和 [PowerShell 7.4+](https://learn.microsoft.com/powershell/scripting/install/install-powershell-on-windows)。打开新 PowerShell 7，确认 `$PSVersionTable.PSVersion`。
2. 容器方式在管理员终端用 `wsl --version` 检查 WSL。尚未安装时运行 `wsl --install --no-distribution`，按提示重启。按 [Docker Desktop 要求](https://docs.docker.com/desktop/setup/install/windows-install/) 启用虚拟化和 WSL 2，安装并启动 Linux 容器，确认上下文是 `desktop-linux`。
3. 后续用同一普通用户运行。建议放在 `D:\ics-system` 下的短英文路径。若脚本执行策略阻止 Dev 的 ps1，可直接用 Node 命令。

### Linux

以下以全新 Ubuntu 24.04 为例。已有 Docker 时先检查版本和上下文，避免替换现有引擎。其他发行版按[清华 Docker CE 镜像说明](https://mirrors.tuna.tsinghua.edu.cn/help/docker-ce/)选择对应包源，安装 Docker Engine、Buildx、Compose 插件。Docker CE 软件包源与 Docker Hub 镜像加速分开配置。

```bash
sudo apt-get update
sudo apt-get install -y git ca-certificates curl xz-utils
uname -m
```

容器方式按 [Ubuntu 安装指南](https://docs.docker.com/engine/install/ubuntu/) 或上面的清华镜像说明配置签名密钥和软件仓库，完成后执行：

```bash
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

按[官方权限说明](https://docs.docker.com/engine/install/linux-postinstall/)给获准的部署用户 Docker 访问权限。docker 组等同主机管理员权限。重新登录，确认普通用户能执行 `docker version` 且上下文为 `default`。不要用 sudo 运行项目脚本。

将已校验的 Node Linux 压缩包放在当前目录。x86_64 用 x64，aarch64 用 arm64。下面以 x64 为例。将 export 行也加入用户的 shell 配置以便新终端使用。

```bash
mkdir -p "$HOME/.local/node-22.19.0"
tar -xJf node-v22.19.0-linux-x64.tar.xz --strip-components=1 -C "$HOME/.local/node-22.19.0"
export PATH="$HOME/.local/node-22.19.0/bin:$PATH"
```

## 3. 按需补齐工具

- 需要 pnpm 的机器运行 `npm install -g pnpm@11.11.0 --registry=https://registry.npmmirror.com/`。官方源使用 `https://registry.npmjs.org/`。确认 `pnpm -v` 为 11.11.0。Docker Dev 内置 pnpm。
- Python 源码安装 [Python 3.13](https://www.python.org/downloads/) 和 [uv 0.7.8](https://docs.astral.sh/uv/getting-started/installation/)。可用 `python3.13 -m pip install --user uv==0.7.8 --index-url https://mirrors.aliyun.com/pypi/simple/`，Windows 将 `python3.13` 换为 `py -3.13`。系统禁止用户安装时，在项目外为 uv 建独立工具环境，将其可执行目录加入 PATH。确认 `uv --version`。预装解释器可避免 uv 另从 GitHub 下载 Python。
- C# 源码和原生打包装 [.NET SDK 10.0.403](https://dotnet.microsoft.com/en-us/download/dotnet/10.0)，核对 `dotnet --list-sdks`。仅安装运行时不够。
- Docker Dev 可直接使用[国内镜像](sources.zh-CN.md)，registry-mirrors 可选。用 `docker version`、`docker compose version`、`docker info` 核对 Server、Compose 2.24.4+ 或 v5、Registry Mirrors。应用配置前留意引擎重启对其他服务的影响。

## 4. 获取代码与检查网络

在目标父目录用组织的 Gitee 镜像或 GitHub 地址替换下方 URL。已有仓库使用原来的 origin，在确认工作树干净后执行 `git pull --ff-only origin main`。

```sh
git --version
node -v
git clone --branch main "https://gitee.com/你的组织/aiis-ics-arch.git" aiis-ics-arch
cd aiis-ics-arch
git log -1 --oneline
git status --short
cd platform-world/deployment
```

执行表中对应的 check。OK 表示宿主机可以访问该 HTTPS 入口，镜像仓库返回 401 代表已到达认证入口。FAIL 会指出域名和错误，先处理 DNS、证书、访问限制或源缺包。诊断不拉镜像、不写数据库，也无法证明 Docker 虚拟机或全部锁定文件可用。Docker Hub 检查首个已配置的 HTTPS 镜像，未配置时检查官方仓库。

切换官方源在当前终端执行 `export PW_SOURCE=official`（Mac/Linux）或 `$env:PW_SOURCE='official'`（Win11），再执行 check 和安装或重建。改回 cn 即可恢复。Docker Hub 单独遵循引擎设置，直连需恢复原镜像配置。不要把 PW_SOURCE 写进业务 env。

## 5. 启动与验收

- **Docker Dev**。默认无需提前准备配置文件。新站任选 `node dev.mjs create python-ts` 或 `node dev.mjs create csharp-js` 执行一次。已初始化站点用 `node dev.mjs up python-ts` 或 `node dev.mjs up csharp-js`。用 `node dev.mjs status` 确认三个服务 healthy，在 5191 或 5190 登录并核对获准的记录。自动凭据、可选 `.env.dev` 和切换见 [Dev 手册](dev.zh-CN.md)。
- **database-only**。新建执行 `node database-only.mjs create 3307`。已有绑定目录用 up。旧命名卷按[已有 MySQL 的停启](../README.zh-CN.md#已有-mysql-的停启)先验原卷，缺失即停。业务表和应用账号须另行初始化。
- **Python-TS 源码**。执行 `node sources.mjs install python-ts`。按[源码手册](../../docs/python-typescript-development.zh-CN.md)准备本机配置和已初始化库。后端在 backend-python 执行 `uv run run.py`。若使用 `PW_SOURCE=official` 安装，改用 `uv run --no-sync run.py` 避免按默认源重新同步。前端在 frontend-typescript 执行 `pnpm dev`。检查 8000/health、5191/login。
- **C#-JS 源码**。执行 `node sources.mjs install csharp-js`。按[C# 开发说明](../../backend-csharp/README.zh-CN.md)准备适用的开发配置及独立密钥，再用 `dotnet run --no-restore`，按照[JS 说明](../../frontend-javascript/README.zh-CN.md)启动对应前端。已有 macOS 专用共库入口有单独的准入要求。新机器只需验证功能时可直接选 Docker Dev。
- **托管 Prod**。准备外置 MySQL、应用凭据和来源授权。选择 `python-ts` 或 `csharp-js`，按 [Win11](../windows/external.zh-CN.md) 或 [Linux](linux-prod.zh-CN.md) 手册操作。获批空库用 `check`，再与 DBA 配合执行获批的 `init-db`。新主机接入经核实的已初始化库用 `attach`，跳过初始化。部署一次，日常用 `start`、`status`。核对登录、API 和获准的记录。参看[可选端口和权限](permissions.zh-CN.md)。C# 还需要 MySQL CA 证书。
- **Mac 手工 Prod**。用 [Python + TS 接入现有 database-only bind](../python-typescript/README.zh-CN.md#mac-接入已迁移的-database-only-bind)，在部署参数中把 `PW_ENV_FILE` 设为私有 `app.env` 的绝对路径，核对后端容器来源授权，保留原库。
- **Python + JS 兼容**。使用[宿主机源码或兼容 Prod](../python-javascript/README.zh-CN.md)。旧 Dev 站点保留原版本和数据。
- **Windows 原生包**。在构建机仓库根目录执行 `pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01`。每次换一个新 RunId。按[原生包手册](windows-csharp.zh-CN.md)验 ZIP、准备外置配置并运行。不要向现场分发构建缓存或私有密钥。
