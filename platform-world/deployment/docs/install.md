# Fresh installation on Mac, Windows 11 and Linux

Already equipped? Check tool versions, then choose [host source](database-only.md), [Docker Dev](dev.md) or [the original Prod workflow](prod.md).

[Storage, compatibility and recovery](storage.md)

[中文](install.zh-CN.md) · [Deployment](../README.md) · [Mirrors and source selection](sources.md)

Chinese mirrors are the default. The first build requires network access. For a quick start, choose Docker Dev with its own automatically initialized database. Existing production sites should use their update procedure and keep their database.

## Short path on a new Fangde Linux host

Check the release, CPU architecture and trusted system APT sources on Debian-based Fangde before installing Git, Node 22.19.0, a local Docker Engine with BuildKit and Compose as below. Avoid mixing repositories from different Debian releases. Check out the complete tree from an approved Git or Gitee remote. Use default for native Engine. With Linux Docker Desktop already installed, Dev can use desktop-linux without starting a second engine.

> **Use Docker Dev only on a trusted LAN.** Vite source and the API are published on all IPv4 interfaces (`0.0.0.0`) by default. Restrict firewall sources and prevent public access. For local use only, set `DEV_BIND_IP=127.0.0.1` in `platform-world/backend-python/.env.dev` or `platform-world/backend-csharp/.env.dev` for the selected pair before startup or upgrade.

Reserve a private site directory and free ports. From `platform-world/deployment`, run `node dev.mjs create python-ts`, then `node dev.mjs status` and confirm three healthy services. Chinese sources and automatic preparation precede initialization. To test downloads and builds in advance, see [prepare](sources.md). New sites default to bind. On Mac and Windows 11 use the same command with desktop-linux.

For an existing Fangde site check [registration and recovery](storage.md), then follow the [routine update steps](../linux-dev.md#settings-and-updates). Never repeat `create`. The [Fangde reboot results](troubleshooting.md#fangde) cover desktop login recovery on an existing named-volume site. First startup with the default bind mount still needs separate on-host verification on Fangde and Windows 11.

## 1. Pick one entrypoint

Run diagnostics from `platform-world/deployment`. The external MySQL production launchers target Windows 11 and Linux. On Mac use host source, Docker Dev or the [manual Python + TS procedure for an existing database-only bind](../python-typescript/README.md#mac-with-an-existing-migrated-database-only-bind).

| Mode | Host tools | Source check |
| --- | --- | --- |
| Python-TS source | Git, Node, pnpm, Python, uv | `node sources.mjs check source python-ts` |
| C#-JS source | Git, Node, pnpm, .NET SDK | `node sources.mjs check source csharp-js` |
| Python-TS Docker Dev | Git, Node, Docker | `node sources.mjs check dev python-ts` |
| C#-JS Docker Dev | Git, Node, Docker | `node sources.mjs check dev csharp-js` |
| Python-TS Docker Prod | Git, Node, pnpm, Docker | `node sources.mjs check prod python-ts` |
| C#-JS Docker Prod | Git, Node, pnpm, Docker | `node sources.mjs check prod csharp-js` |
| C#-JS native Windows x64 | Build host with Git, Node, pnpm, .NET SDK and PowerShell 7.4+ | `node sources.mjs check native` |
| database-only | Git, Docker and Node 22.19.0 for creation and daily controls | `node sources.mjs check database-only` |

For manual Python + TS Prod on Mac Docker Desktop with a registered local database-only bind, [verify the mount and loopback publication](../python-typescript/README.md#mac-with-an-existing-migrated-database-only-bind). Source uses `127.0.0.1:3307`. Change only the private `app.env` endpoint to `host.docker.internal:3307` for manual Mac Prod. Internal deployments keep `mysql:3306`. With app-private applied, pass the dual-network read-only probe before startup and a separate login. Stop on mismatch or denial.

For new installations, source and production use separate MySQL installations. Docker installation of C#-JS also needs Python maintenance tooling inside a container. A native Windows target only needs a browser, verified application directory, private configuration and prepared MySQL. It can run on a LAN without Internet access.

## 2. System tools

Get [Node.js 22.19.0](https://nodejs.org/en/blog/release/v22.19.0) or use [npmmirror](https://npmmirror.com/mirrors/node/v22.19.0/). Match OS and CPU, then verify the publisher signature or official SHA256. If a vendor is unreachable, transfer the verified installer from a trusted connected machine. Keep TLS verification enabled.

### Mac

1. Run `xcode-select --install` for Git if needed. Install the macOS Node pkg.
2. For containers, install [Docker Desktop](https://docs.docker.com/desktop/setup/install/mac-install/) for Apple Silicon or Intel. Start it and check that `docker context show` reports desktop-linux.
3. For cross-publishing, install [PowerShell 7.4+](https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-macos) and check `pwsh -Version`.

### Windows 11 x64

1. Install [Git for Windows](https://git-scm.com/downloads/win), the Node x64 MSI and [PowerShell 7.4+](https://learn.microsoft.com/powershell/scripting/install/install-powershell-on-windows). Open a new terminal and check `$PSVersionTable.PSVersion`.
2. For containers check `wsl --version` in an elevated terminal. If missing, run `wsl --install --no-distribution` and reboot when prompted. Follow [Docker Desktop requirements](https://docs.docker.com/desktop/setup/install/windows-install/) for virtualization and WSL 2. Start Linux containers and verify the desktop-linux context.
3. Continue as the same standard user. Use a short ASCII path without spaces such as `D:\ics-system`. Dev also accepts Node commands when PowerShell script execution is restricted.

### Linux

For a clean Ubuntu 24.04 system use the steps below. Preserve existing Docker installations. For other distributions see [Tsinghua Docker CE instructions](https://mirrors.tuna.tsinghua.edu.cn/help/docker-ce/). The Docker package repository and Hub registry mirror are configured separately.

```bash
sudo apt-get update
sudo apt-get install -y git ca-certificates curl xz-utils
uname -m
```

For containers configure the signing key and repository using the [Ubuntu guide](https://docs.docker.com/engine/install/ubuntu/) or Tsinghua instructions above, then run these commands.

```bash
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

Follow the [Docker access guide](https://docs.docker.com/engine/install/linux-postinstall/) for the authorized deployment account. Docker group access grants root-level privileges. Log in again and verify `docker version` under the default context. Run project commands as the regular deployment user.

Put the verified Node archive in the current directory. Use x64 for x86_64 and arm64 for aarch64. For x64 run the following and persist the export line in your shell profile.

```bash
mkdir -p "$HOME/.local/node-22.19.0"
tar -xJf node-v22.19.0-linux-x64.tar.xz --strip-components=1 -C "$HOME/.local/node-22.19.0"
export PATH="$HOME/.local/node-22.19.0/bin:$PATH"
```

## 3. Additional tools by mode

- Install pnpm with `npm install -g pnpm@11.11.0 --registry=https://registry.npmmirror.com/` or use `https://registry.npmjs.org/`. Verify `pnpm -v`. Docker Dev includes pnpm.
- Python source uses [Python 3.13](https://www.python.org/downloads/) and [uv 0.7.8](https://docs.astral.sh/uv/getting-started/installation/). Run `python3.13 -m pip install --user uv==0.7.8 --index-url https://mirrors.aliyun.com/pypi/simple/` or replace python3.13 with `py -3.13` on Windows. If user installs are blocked, install uv in a separate tools environment and add its executable directory to PATH. Verify `uv --version`. Preinstall Python to avoid downloading an interpreter from GitHub.
- C# source and native packaging require [.NET SDK 10.0.403](https://dotnet.microsoft.com/en-us/download/dotnet/10.0). Verify `dotnet --list-sdks`.
- Docker Dev supports [direct mirror access](sources.md) without configuring registry-mirrors. Check Server, Compose 2.24.4+ or v5 and Registry Mirrors using `docker version`, `docker compose version` and `docker info`. Plan for interruptions before restarting a shared engine.

## 4. Get the code and check connectivity

Replace the URL with your organization's Gitee or GitHub URL. In an existing clean checkout keep origin and use `git pull --ff-only origin main`.

```sh
git --version
node -v
git clone --branch main "https://gitee.com/your-org/aiis-ics-arch.git" aiis-ics-arch
cd aiis-ics-arch
git log -1 --oneline
git status --short
cd platform-world/deployment
```

Run the relevant check from the table. OK means the host reached the HTTPS endpoint. Registry HTTP 401 indicates an authentication challenge. FAIL identifies a host to check for DNS, TLS or access problems. The probe does not pull images or access databases. Docker VM routing and availability of exact artifacts require a real build. The first configured HTTPS Hub mirror is checked, otherwise the upstream Hub registry is used.

Select upstream sources with `export PW_SOURCE=official` on Mac/Linux or `$env:PW_SOURCE='official'` on Windows. Repeat the check and install or rebuild in that shell. Set cn to restore defaults. Docker Hub continues to follow the engine settings. Keep PW_SOURCE out of application env files.

## 5. Launch and verify

- **Docker Dev**. No configuration files are required beforehand. On a new site run either `node dev.mjs create python-ts` or `node dev.mjs create csharp-js` once. On an initialized site use `node dev.mjs up python-ts` or `node dev.mjs up csharp-js`. Check `node dev.mjs status` for three healthy services, sign in on 5191 or 5190, then verify an authorized record. See [Dev](dev.md) for automatic credentials, optional `.env.dev` and switching.
- **database-only**. Use `node database-only.mjs create 3307` for a new site and up for its existing directory. For [existing volumes](../README.md#restart-an-existing-mysql-database), verify the original volume first and stop if missing. Prepare application schema and grants separately.
- **Python-TS source**. Run `node sources.mjs install python-ts`. Follow the [source guide](../../docs/python-typescript-development.md) for local settings and an initialized database. Run `uv run run.py` (use `uv run --no-sync run.py` after installation with `PW_SOURCE=official` to avoid resyncing from the default source) in backend-python and `pnpm dev` in frontend-typescript. Check 8000/health and 5191/login.
- **C#-JS source**. Run `node sources.mjs install csharp-js`. Prepare [C# development settings and secrets](../../backend-csharp/README.md), run `dotnet run --no-restore` under backend-csharp and follow the [JS guide](../../frontend-javascript/README.md). The existing Mac shared database workflow has separate prerequisites. For a quick functional test use Docker Dev.
- **Managed Prod**. Prepare external MySQL, application credentials and source grants. Follow [Windows](../windows/external.md) or [Linux](linux-prod.md) for `python-ts` or `csharp-js`. For an approved empty database use `check` and authorized `init-db` with the DBA. On a new host with a verified initialized database use `attach` and skip initialization. Deploy once, then use `start` and `status`. Check login, the API and an authorized record. See [optional port and role settings](permissions.md). C# requires its MySQL CA.
- **Manual Prod on Mac**. For [Python + TS with an existing database-only bind](../python-typescript/README.md#mac-with-an-existing-migrated-database-only-bind), set `PW_ENV_FILE` in the deployment parameters to the absolute path of the private `app.env`. Verify network access from the backend container. Preserve the original database.
- **Python + JS compatibility**. Use [host source or compatible Prod](../python-javascript/README.md). Preserve the original version and data for any legacy Dev site.
- **Native Windows**. At the build host repository root run `pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01` with a fresh RunId. Follow the [native guide](windows-csharp.md) to verify, configure and launch. Keep build caches and private keys out of the distribution.
