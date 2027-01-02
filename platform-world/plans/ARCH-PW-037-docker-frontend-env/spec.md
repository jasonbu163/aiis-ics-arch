Task ID: ARCH-PW-037
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-037 r2，交 Development 实施和定向离线自检，完成后提交独立 QA
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 四个源码目录的分环境配置与 Docker 部署兼容
Owner: Platform World
Related Task: ARCH-PW-016, ARCH-PW-023, ARCH-PW-031, ARCH-PW-035
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# 前后端各自管理源码、Docker Dev 和托管 Prod 配置

**r2 建议每套组合只看自己的前后端两个目录。** 各目录统一用 `.env`、`.env.dev`、`.env.prod`，按需填写。deployment 保留脚本、Compose、生成模板和旧入口兼容。命令不变，旧站不要求先搬文件，不新增日常配置、迁移工具或必跑检查。r1 曾提议集中到 deployment，未获批准，现由 r2 取代。

## 1. 配置放在哪里

以下路径相对 `platform-world/`。每格表示该目录下对应文件的职责，示例文件加 `.example`。示例中的可选覆盖默认注释，不能复制示例就撤权、改端口或替换品牌。

| 源码目录 | `.env` 源码 | `.env.dev` Docker Dev | `.env.prod` 托管外置 MySQL Prod |
| --- | --- | --- | --- |
| backend-python | 原主库、JWT、权限等，沿用 [settings.py](../../backend-python/settings.py) 的进程环境覆盖 | 本组合公共项、`DEV_BACKEND_HOST_PORT`、API 权限 | API 发布地址、端口及 API 权限 |
| frontend-typescript | 原 Vite 开发配置 | `DEV_FRONTEND_HOST_PORT`、TS 前端公开项 | Web 发布地址、端口及 TS 前端公开项 |
| backend-csharp | 可选的本机业务项，SharedDev 仍用专属 User Secrets | 本组合公共项、`DEV_CSHARP_HOST_PORT`、API 权限、原 `SCHEDULING_ADOPTED` 和 `ACQUISITION_ADOPTED` | API 发布地址、端口及 API 权限 |
| frontend-javascript | 原 Vite 开发配置 | `DEV_JS_HOST_PORT`、JS 前端公开项 | Web 发布地址、端口及 JS 前端公开项 |

- **Dev 公共项**由当前组合后端提供。一个 `DEV_BIND_IP` 同时用于该组合 Web 与 API 的端口预检和实际发布。新站默认 `0.0.0.0`，仅限可信内网。只供本机时填 `127.0.0.1`。TS/Python 默认宿主端口 5191/8000，JS/C# 为 5190/18108。C# + JS 无需填写 Python 配置。
- **Dev 首装**只在 create 时从所选后端取一组 `ADMIN_BOOTSTRAP_USERNAME`、`ADMIN_BOOTSTRAP_PASSWORD`，不得跨文件拼接。保留 [bootstrap.mjs](../../deployment/lib/bootstrap.mjs) 的私有文件、特殊字符、空密码自动生成及一次性标准输入规则。两组合共享原 Dev MySQL，沿用 Python 初始化器，切换不重置账号。私有 db.env、app.env、C# 密钥、证书及卷按原站点管理。
- **Prod 发布**分别用前端的 `FRONTEND_BIND_IP`、`FRONTEND_HOST_PORT` 和后端的 `BACKEND_BIND_IP`、`BACKEND_HOST_PORT`。新站沿用 [endpoints.mjs](../../deployment/windows/endpoints.mjs) 的回环及 18081/18108、18082/18109 默认。外置库地址、账号、密码、CA 与安装凭据仍走既有 check/attach、安装及保密输入。保留站点 base.env、版本 app.env、runtime.json、settings、签名材料、数据库身份和私有卷。两种 Docker 环境均不要求复制数据库密码、JWT 或站点私有配置到源码。
- **权限和品牌**只在所属端设置。后端使用 `SUPERVISOR_API_PERMISSIONS_JSON`、`OPERATOR_API_PERMISSIONS_JSON`。前端使用 `VITE_SUPERVISOR_PAGE_ACCESS_JSON`、`VITE_OPERATOR_PAGE_ACCESS_JSON`，页面可见性不授予 API 权限。品牌限 `VITE_SYSTEM_{NAME,SUBTITLE}_{ZH_CN,EN_US}`、`VITE_BRAND_LOGO_{FILE,ALIGN}`、`VITE_BRAND_GLOW_{LEFT,CENTER,RIGHT}` 对应的具体键。Logo 仍放各前端 `src/assets/brand/`，Prod 只补入指定的合法图片，拒绝越界、链接或缺图。
- Dev 另保留原前端模板的 `VITE_REQUEST_TIMEOUT`、`VITE_FRONTEND_MOCK_ENABLED`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED`、`VITE_SCHEDULING_ADOPTED`，按各端原能力生效。固定同源 `/api/v1`，Dev 代理到 backend 的 8000 或 18108，Vite 容器端口 5191 或 5190。Prod 沿用原超时和排班规则，关闭 Mock 与演示账号，排除开发代理，站点不能改写这些强制值。

**例子。** C# + JS Dev 在 `backend-csharp/.env.dev` 填 `DEV_BIND_IP=127.0.0.1`，在 `frontend-javascript/.env.dev` 填 `DEV_JS_HOST_PORT=5290`。Win11 Python + TS Prod 在 `frontend-typescript/.env.prod` 填 `VITE_BRAND_LOGO_FILE=site.png`，只撤操作员 API 权限时在 `backend-python/.env.prod` 填 `OPERATOR_API_PERMISSIONS_JSON='[]'`。不填另一组合的设置。

## 2. 源码入口边界

- Python 的 `uv run run.py` 和两端 `pnpm dev`、`pnpm build` 沿用现状。保留 Vite 原模式及独立生产构建的 `.env.production`，不将 Docker 文件自动加载到普通源码命令。说明自定义 Vite `--mode dev/prod` 与同名文件的重合风险，不改写已有模式或把秘密放入前端目录。
- [C# 独立源码入口](../../backend-csharp/Configuration/LocalBusinessStartup.cs) 当前由 `.local-business.json` 选源。建议在[原选择器](../../backend-csharp/Configuration/LocalBusinessInput.cs)增加可选 `{"source":"env"}`，用本目录 `.env` 的七项非秘密输入替代手填业务 JSON。只读 `API_PERMISSION_MODE`、两项 API 权限、`SCHEDULING_ADOPTED`、`PLC_FACTS_V2_ENABLED`、`OBSERVATION_ENABLED`、`OBSERVATION_PROFILE_FILE`。复用既有字面量解析、文件保护、授权一致性和观测目录校验。明确选源后缺文件或非法输入按原规则拒绝，不自动换源。
- 未选择时不因存在 `.env` 切换入口。原 native 和 compatibility（读 Python 七项）照旧。受保护的 SharedDev 连接、UUID、TLS、授权基线和签名仍以专属 User Secrets 为准，普通设置继续按命令行、进程环境、专属 Secrets、开发 JSON、基础 JSON 的顺序读取。保持 `dotnet run` 默认只读、原 daily 及回环监听。联合启动、隔离验证、容器和发布版不加载新源码文件。[ARCH-PW-016](../ARCH-PW-016-csharp-source-env/spec.md) 的共用 Python 数据库配置及可选 Secrets 仍是独立未批草案。

## 3. 老站怎么继续用

| 当前有效输入 | r2 归属 |
| --- | --- |
| `deployment/.env.dev` | 公共 IP、首装项归所选后端，四个端口按表分开，原 Python API 权限只归 Python |
| 两前端 `.env.docker.dev`、`.env.production` | 对应前端 `.env.dev`、`.env.prod` 的公开项 |
| `backend-csharp/.env.docker.dev`、`.env.docker.prod` | C# 同目录 `.env.dev`、`.env.prod` 的对应项 |
| `deployment/{python-typescript,csharp-javascript}/.env.prod` | 各组合发布参数分给两端，原 Python API 权限归 Python。手工 Compose 的镜像和私有路径仍留原处 |

1. **按键取值。** 当前端、当前环境显式新键优先。该键已经通过新路径生效过，后来省略则沿用该站点、组合的上次成功值。尚未接管的键继续采用表中仍有效的原输入，再取可核实的现用值，最后才取新站默认。旧 Dev 文件无论自动生成或人工修改均不压过新键。冲突只提示键名和来源。复用已有站点状态或候选版本保存必要的非秘密选项和接管标记，成功后才生效，回滚跟随版本，不向源码写回。首装凭据不进入记录。
2. **保留实际授权与发布。** 省略角色沿用现用授权，显式 `[]` 撤权后再删新键也不从旧文件复活。不同角色单独处理，不合并数组。拒绝非法 JSON、重复项、操作员越权及不合法动作，保留原动作隐含读权限的来源检查。空副标题有效，空权限字符串无效。遵守 [ARCH-PW-023](../ARCH-PW-023-python-env-and-deployment/spec.md)，主线永不回读 Python 的 `.env.docker.dev` 或 `.env.docker.prod`。无绑定改动时沿用原 IP、端口及仅 Web 代理的无独立 API 映射，不能因新增文件或只改品牌就重置 C# 绑定。原输入与已运行站点冲突且无法判定意图时，保留现站并提示仅核实冲突项，禁止静默扩权、扩大监听或重建。
3. **可选整理。** 不搬也能沿用旧入口。需要时仅把旧文件中的有效设置按表复制到新文件，同一公共 IP 若两组合都沿用则分别填入。旧文件保留。旧站缺输入时优先复用已有版本或容器可核实的值。旧 settings 未必含品牌，无法从丢失的唯一文件或图片可靠恢复时，保留正在使用的版本，仅在重建受影响部分前提示补齐，不反推 dist 或重置权限。无输入的新站用安全示例默认，页面与动作无授权。
4. **隔离分发。** deployment 只将选定键传给对应服务。发布参数只用于编排。不得把混合文件直接交给 Vite、Compose 服务、构建上下文或镜像。禁止通过插值、宿主残留 VITE 变量、命令参数、错误、日志或静态产物泄密。保持 Git、Docker、打包与托管构建副本的私有文件排除规则，仅在隔离候选中生成构建输入。

## 4. 原命令、升级与回退

- **方德 Linux Dev。** [dev.mjs](../../deployment/dev.mjs) 目前缺前端文件时复制示例，恢复时检查存在。新站不再写源码文件。已登记的 Python + TS volume 站保留原容器、镜像、数据卷和登录恢复。recover 及自启只启动原容器，不因新旧文件缺失重建，不应用待改配置。保留身份、健康、手动停机抑制及缺容器保护。`node dev.mjs up python-ts` 才按配置收敛，未变化复用。switch 按目标组合加载，rebuild 显式重建应用镜像，缺镜像仍按原流程处理。保留 sh、ps1、预备镜像及站点归属检查。
- **国内、海外两台 Win11 Python + TS Prod。** 各自使用本机站点和配置，互不复制。原 `windows/external.ps1` 的 stop/start 只停启当前版本，源码更新本身不部署。改品牌或页面用 `update-web python-ts`，改后端用 `update-backend python-ts`，只改发布用 `update-ports python-ts`，两端一起用 `update python-ts`。按原流程排空、停机、更新、启动，更新可能重建两端容器。保留未更新侧的镜像或静态文件。构建失败保留原版本，切换失败按原保护恢复，`rollback python-ts` 用原版本配置和产物，不重新读取新文件。
- Linux `linux-prod.sh` 与 Win11 共用 [external.mjs](../../deployment/windows/external.mjs)，同样覆盖 csharp-js。保留 deploy 和后续 start 区分，不要求已有站重装、重跑接库或初始化。上述实机均为已知兼容目标，本稿未读取站点状态。

## 5. 实施边界与最小离线验收

获批后仅限四端对应示例与必要忽略规则、C# 独立入口的选源与解析、deployment 下 dev.mjs、两组合 Dev Compose、lib 内直接依赖及 windows 下 external、build、permissions、endpoints 的相关分支、相邻定向测试。同步相关中英部署、配置、权限、恢复和升级指南、四端 README 及直接受影响的示例说明。结构改变时同步 CODE_INDEX。遵循 aiis、project-governance，C#、前端、脚本分别按适用范围查 backend-arch、frontend-ui、backend-script-tooling。

不改业务逻辑、授权模型、数据库、安装认证、原生连接策略、手工 Compose、旧 Python + JS、旧单套与共享站点、database-only、独立打包或其他任务。只用合成输入和已有替身，不跑全矩阵。

| 编号 | 验收证据 |
| --- | --- |
| AC01 | 用合成文件核对四目录三环境互不污染。C# 仅做离线定向编译及选源测试，覆盖旧入口、新七项读取、冲突拒绝、Secrets 不可替代。静态复核 Python、Vite 和隔离入口不变 |
| AC02 | 用 Node 替身模拟两种 Dev 首装与 TS → JS → TS，核对管理员仅传一次、端口预检和发布一致、共享库身份不变。方德旧模板存在或缺失时恢复均不重建，手动停机仍抑制自启 |
| AC03 | 两组合共用合成 Prod 旧站样例，覆盖两台独立 Python 站点的不同绑定、无单独 API、C# 非默认端口、仅改品牌、授权继承和撤销、更新失败及版本回滚。核对缺图拒绝、停启不更新、未更新侧和敏感配置不变 |
| AC04 | 用标记值验证秘密、宿主变量及已退役输入不串用。检查命令、示例、双语链接及差异范围。明确未作实机、数据库或恢复运行证明 |

## 6. 范围批准与交接

Human Owner 已批准 **ARCH-PW-037 r2**，原话如下。

> 可以，那就批准 ARCH-PW-037 r2，按你的建议推进，保持现有启动命令不变，兼容已经部署的两台 Win11 和方德 Linux。控制好测试范围，只做离线验证，现有实例和真实配置不要动，完成后提交独立 QA。

由 Development 创建 tasks.md，按 r2 实施、离线自检并交接，fresh-context Verification 独立创建 checklist.md，最后由 Human Owner 终验。临时样例仅放仓库 `.local/ARCH-PW-037/` 并按流程收尾。未授权操作现有实例、读写真实配置、启停服务、Docker、联网、接库、迁移、现场部署或 Git 提交。
