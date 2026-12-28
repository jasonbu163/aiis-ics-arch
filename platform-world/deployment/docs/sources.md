# Download sources on Mac, Windows 11 and Linux

[Fresh installation without a proxy on Mac, Windows 11 and Linux](install.md)

[中文](sources.zh-CN.md) · [Deployment](../README.md) · [Windows production](../windows/external.md) · [Cross-platform development](dev.md) · [Linux production](linux-prod.md)

Python + TS and C# + JS default to Chinese dependency mirrors. Keep any working Windows Docker Hub mirror. Source selection only affects installation and builds. It leaves existing containers, data, branding and application env files alone. Use approved services. Mirrors can lag, rate-limit requests or lack artifacts.

## Optional preparation before database creation

Choose one command in the deployment directory. Check probes host HTTPS only. AUTH 401 means the registry requests authentication. Prepare verifies mysql:8.4.6 against the selected supported local engine and platform and pulls it if absent. Database-only stops there. Dev builds the Python maintenance image and selected backend and frontend using the actual Dockerfiles and locks. This creates no site, data volume or running service.

```sh
node sources.mjs prepare dev python-ts
node sources.mjs prepare dev csharp-js
node sources.mjs prepare database-only
```

By default create repeats preparation, reuses BuildKit cache for matching inputs and installs from the prepared images. Local image verified means a local hit. Pull completed may reuse layers. CACHED counts cached steps. Success does not establish cold or offline installation or connectivity at another site. Review tags and sizes with `docker image ls 'pw-prepare-*'`. Layers can be shared. Only remove an approved unused tag with docker image rm and its exact name. Never prune shared caches.

### Docker Dev image selection

All four engines share this flow. In cn mode without a daemon mirror, Dev tries `docker.m.daocloud.io/library/` first for MySQL, Python and Node. With a mirror it prefers Hub. Registry connectivity failures can trigger the alternate route with the same versions and pins. uv uses `ghcr.m.daocloud.io`. Official mode requests upstream names. Hub still follows daemon settings. Existing proxies remain intact. Either Hub or DaoCloud can satisfy the cn host check. Dependency sources are checked separately.

MySQL 8.4.6 uses the managed tag, MYSQL_VERSION and platform without a digest pin. Python, Node and uv require the Dockerfile digest, full image ID, OS and architecture. An official or designated mirror RepoDigest on that ID can prove a hit even when the short name shows DIGEST none. A tag, ID or different platform child manifest alone cannot prove the index. Missing pins are pulled by digest.

Prepare, create and daily rebuild use the same Buildx inputs. Rebuild covers only the two applications. BuildKit may request metadata for the same digest on a local hit. Metadata steps count resolution steps, not network calls. Source, Dockerfile or lock changes can trigger dependency downloads. For disconnected hosts arrange approved same-platform images and reachable package sources. Verify imported digests again. Ordinary save/load may lose RepoDigests. Offline builds are not guaranteed.

Check the stage, image, platform and package. Resolve DNS, TLS, timeout, authentication, rate limit or missing package errors before retrying preparation or the same create. In this shell use `export PW_SOURCE=official` or in PowerShell `$env:PW_SOURCE='official'`. Replace official with cn to switch back. System, Git and Docker Hub settings are separate. Once registered or partially initialized, preserve the site and follow [recovery](storage.md).

## 1. Optional Docker Hub acceleration

Python, Node, Nginx and MySQL use Docker Hub image names. For acceleration, back up the original JSON and merge this key. Keep other settings. On Mac and Windows use Docker Desktop → Settings → Docker Engine. For the standard Linux system service use `/etc/docker/daemon.json`. Apply and restart in an approved downtime window, using `sudo systemctl restart docker` on Linux. Check Registry Mirrors in `docker info`. For direct access restore the original configuration and restart. The project leaves daemon settings alone. [Docker instructions](https://docs.docker.com/docker-hub/image-library/mirror/)

```json
{ "registry-mirrors": ["https://docker.m.daocloud.io"] }
```

## 2. Docker Dev and Prod

Builds default to `cn`. [DaoCloud](https://github.com/DaoCloud/public-image-mirror) mirrors GHCR for uv and MCR for .NET SDK and ASP.NET. Python packages and development Debian packages use Aliyun, npm and pnpm use [npmmirror](https://npmmirror.com/), and NuGet uses [Huawei Cloud](https://mirrors.huaweicloud.com/repository/nuget/v3/index.json). Use BuildKit. Docker Hub is managed separately in section 1.

For official sources run the appropriate command in the build terminal. Return to mirrors by replacing official with cn or closing the shell. Keep this session variable out of .env, .env.prod and application settings.

```powershell
# Win11 PowerShell
$env:PW_SOURCE = 'official'
```

```bash
# macOS zsh / Linux Bash
export PW_SOURCE=official
```

- Windows `external.ps1` and Linux `linux-prod.sh` apply this choice to backend builds and frontend installs. When both components need rebuilding, drain writes as documented, then run `.\external.ps1 update python-ts` or `bash linux-prod.sh update python-ts`. Use `csharp-js` for C# + JS. A source change alone requires no update, initialization or cache cleanup.
- Both Docker Dev pairs pass PW_SOURCE through `node dev.mjs rebuild python-ts` or `node dev.mjs rebuild csharp-js`. Python Prod Compose forwards it on build. Pass it explicitly for manual C# Prod builds.

```bash
docker build --build-arg PW_SOURCE=official -t pw-csharp:local ./backend-csharp
docker build --build-arg PW_SOURCE=official -f frontend-typescript/Dockerfile.dev -t pw-ts:dev ./frontend-typescript
```

## 3. Running from source

From platform-world/deployment run `node sources.mjs install python-ts` or `node sources.mjs install csharp-js`. Each reads PW_SOURCE from the current shell and installs both locked projects. Native packaging honors the same switch. Manual commands follow.

Use the tool versions in each project README. Run these native commands inside each project directory. Installation scripts and deployment builds consume `PW_SOURCE`. Direct package manager commands use their own flags.

**Frontend**. In `frontend-typescript` or `frontend-javascript`, install pnpm only if missing with `npm install -g pnpm@11.11.0 --registry=https://registry.npmmirror.com/` or use `https://registry.npmjs.org/`. Check `pnpm config get registry`. Choose one command, then use `pnpm dev` or `pnpm build` as usual.

```bash
pnpm install --frozen-lockfile
pnpm install --frozen-lockfile --registry=https://registry.npmjs.org/
```

**Python**. In `backend-python` the default is `uv sync --frozen --extra dev`. The lock contains full Aliyun download URLs. Changing the index alone leaves those URLs intact. For PyPI use the project .venv, creating it with `uv venv --python 3.11` only if absent. Export locked development requirements with hashes. Stop on any failure. Start with `uv run --no-sync run.py` to avoid another sync. The export can then be removed.

```bash
uv export --frozen --extra dev --no-emit-project --output-file .venv/pw-locked.txt
uv pip install --no-config --index-url https://pypi.org/simple --require-hashes -r .venv/pw-locked.txt
uv pip install --no-config --index-url https://pypi.org/simple --no-deps -e .
```

**C#**. Choose one restore in `backend-csharp`. Substitute the test project path if needed. Add `--no-restore` to subsequent build or run commands.

```bash
dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --locked-mode
dotnet restore AIIS.Backend.Api.csproj --source https://api.nuget.org/v3/index.json --locked-mode
```

## 4. Troubleshooting

Check the failing hostname. For Docker Hub timeouts see section 1. For missing digests, architectures or packages, try the official source in section 2 or 3. pnpm metadata checks can require network access. Keep locks, versions, hashes and certificate checks. Stop and investigate integrity mismatches. Keep credentials out of URLs.

## Optional Python + TS Dev downloads

Applies to actual builds during prepare, ordinary create, missing image replacement and rebuild. If images and trusted records already exist, [Dev first creation](dev.md) can skip preparation without check or prepare. See [Fangde troubleshooting](troubleshooting.md#fangde).

| Process variable | Scope and default |
| --- | --- |
| PW_BUILD_NETWORK | default keeps normal networking. Select host only for trusted builds to pass --network=host to Buildx. Unset on failure. Compose, proxies and DNS are unchanged. |
| PW_PYTHON_SOURCE / PW_NPM_SOURCE | Choose cn or official independently. Both inherit PW_SOURCE. The former selects uv package downloads in both Python images. The latter controls npm installation of pinned pnpm and pnpm install. Base images, uv tool and Debian follow PW_SOURCE. |
| PW_UV_CONCURRENCY / PW_UV_TIMEOUT_SECONDS | uv downloads and timeout in seconds. Omit for uv defaults. |
| PW_PNPM_CONCURRENCY / PW_PNPM_TIMEOUT_MS | Only pnpm install, default concurrency 6 with original timeout and retry policy. Installation of pnpm itself is unaffected. |

Download numbers must be positive safe integers. Use a disposable shell or set the equivalent environment variables in a new PowerShell terminal. Check probes host HTTPS metadata only. Tarballs, CDN and build networking remain untested. To build afterwards run `node sources.mjs prepare dev python-ts` in the same terminal. Close the terminal to restore defaults.

```sh
export PW_SOURCE=cn PW_BUILD_NETWORK=host PW_PYTHON_SOURCE=cn PW_NPM_SOURCE=official
export PW_UV_CONCURRENCY=1 PW_UV_TIMEOUT_SECONDS=120
export PW_PNPM_CONCURRENCY=1 PW_PNPM_TIMEOUT_MS=120000
node sources.mjs check dev python-ts
```
