Task ID: ARCH-BE-015
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: [r2](spec.md) 已整合，交 fresh-context Verification 独立复核。
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 接口命名、角色授权与页面操作同步
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner

# 开发记录

基线为正式树 6049b814fada14acc3e31d45af643fa4b3f5f6a3 加未提交跟踪文件。D 为仓根 .local/ARCH-BE-015，start.status 和 start.diff 记录已有差异。git ls-files -z 配合 tar 复制到 D/base，再复制到 D/src。并行 ARCH-MAINT-007 未跟踪文档不纳入候选。

1. AC1 路由和合同、AC2 权限与会话、AC3 页面并行开发，共享 D/src。
2. AC4 对照维保基线，使用隔离合成数据测试。
3. AC5 预检正式树并行差异、准备补丁、整合并复核指纹。禁止触达常驻服务和真实数据。

## 实施分工和复现环境

- Development api_development 负责策略、manifest、核心依赖、任务守卫、认证会话、后端说明、AC2/4、合入复核和本记录。api_routes 负责 URL、标签、查询、合同、SMA 指南和 AC1。api_frontend 负责 PW 前端和 AC3。三者共用隔离源，主会话另管索引和通知。批准态 spec SHA-256 为 `3ebac05a33099a4ae5b0cf4cecaeec3287bb47d48572179b48651b80404fe22f`。
- 以下 R 为正式仓根，D 为 R/.local/ARCH-BE-015，B 为 D/src/platform-world/backend-python，F 为 D/src/platform-world/frontend-javascript。D/base 仅用于读取起点，跟踪文件来自 `git ls-files -z | tar -c --null -T - -f - | tar -xf - -C "$D/base"`，`cp -R "$D/base/" "$D/src/"` 创建隔离候选。生成目录、未跟踪配置、缓存均不参与合入。
- B 和基线后端使用各自公开 .env.example 副本。B 的 `uv sync --frozen --offline --no-install-project --link-mode copy` 首次读取宿主缓存被沙箱拦截，经批准重试退出 0，CPython 3.13.3。后续运行使用 B/.venv/bin/python 或 `uv run --offline --frozen --no-sync python`。测试采用 `TESTING=True MYSQL_PORT=1 TMPDIR=$D/cache`、`pytest --noconftest`，避免全局 MySQL 自动夹具。路由组另见 D/routes/run。浏览器通过 D/browser.py 的 get_db 覆盖连接内存 SQLite，保留真实密码校验、JWT 和会话黑名单。没有连接常驻库、执行部署或更改真实配置。
- 后端默认 legacy 按旧键精确授权。actions 显式选择，先展开同域读取再校验子集，最后按模块及角色过滤。用户和控制代理仍显式注册。Operator 无计划写和用户管理写。Supervisor 的用户管理目标限制、Admin 专属配置、独立凭据、数据范围保持。迁移前要审查单独配置 energy-price-manage、scheduling.write 或 scheduling.config 导致新增读取的情形。登录 data.user.capabilities 和 GET /auth/me 的 data.capabilities 不替代后端检查。
- 前端在登录、恢复会话与个人资料刷新时取能力，缺失时隐藏受控写入，退出清空。补建计划同时检查计划页面和写入权限。未改菜单、pageId、主题、布局、数据库或维保数据结构。

## DEV 自检与限制

### AC2 与 AC4

- B 下 `PYTHONPATH=. .venv/bin/python "$D/guard.py"` 和基线同命令（使用 B 解释器）生成 D/{base,src}-guards.json。比较 route.dependant 的函数与 require_permissions 闭包。253 条既有方法及路径（含隐藏项与基础入口）逐一相同，候选 283 条。此检查不替代动态拒绝测试。
- 首次扩展组 `python -m pytest --noconftest -q tests/test_{role_api*,business_module_permissions,maintenance_records,module_*,generic_task_flow,quality_results}.py` 退出 1，236 通过、9 失败、67 夹具错误。修正当前能源价格路径、停机使用 auxiliary 的旧断言，明确维保配置仅管理员，补充 manifest 字段与新快照断言。矩阵初次缺 lineCode 返回 422，补齐合成停机输入后，聚焦权限与维保组退出 0，117 通过，见 D/logs/access.log。逐个核对 39 个公开列出的维保操作、18 个隐藏别名、10 个标签、8 个编码查询、各类写入计数、匿名与越权、退役键/路径、历史缺设备编码及自定义同名键。
- 冻结夹具从 `git archive fd99922^ backend/app/module_{contract,preflight,registry}.py backend/common/exceptions.py backend/core/registrar.py backend/app/system/{manifest.py,crud/async_projection_mapping.py}` 提取到 D/historical。设 `ARCH_ACQ002_HISTORICAL_BACKEND=$D/historical/backend ARCH_BE005_REPOSITORY=$R`，`python -m pytest --noconftest -q tests/test_module_{admission,contract,structure}.py --tb=short` 退出 1，79 通过、3 失败。D/base 同跑 test_module_contract.py 的 `-k 'public_surface or temperature_env or business_time'` 同样三项失败，旧冻结系统模块引用当前已退役的 projection.policy_catalog:SnapshotPolicyCatalog，见 D/logs/{historical,baseline-history}.log。未放开导入限制。扩展 PLC 测试旧 BE010 guard 明确只允许 /private/tmp，当前 TMPDIR 在任务目录，故其正例被阻断，不更改该安全检查。

### AC3 前端

- F 下 `pnpm install --offline --frozen-lockfile` 因缓存缺 compiler-dom 3.5.29 失败，复用相同锁文件的正式 node_modules 副本。Node 22.19.0、pnpm 11.11.0、Vite 5.4.21。依次执行 `pnpm --config.verify-deps-before-run=false` 加 `check:modules`、`test:modules`、`check:access --mode development`、`build`，均退出 0，141/141 通过，存在超过 500 KB 的分块提示。D/frontend/final.log、audit.log 核对 22 个文件、样式和双语文案，两个前端 README 既有 FIELD_SETTINGS_GUIDE.zh-CN.md 链接失效，未新增失效链接。
- Vite 127.0.0.1:49795 代理至 57615，初次合成能源表缺失返回 500，在 57616 补齐空表后复验。F 下设 FE=D/frontend、TMPDIR=FE 后分别运行 `node "$FE/browser.cjs"`、`node "$FE/extra.cjs"`、`node "$FE/built.cjs"`，Chrome 实测 actions 下 Admin、Supervisor、Operator × 10 个页面。最终使用 dist 静态文件和隔离 API，见 built-final.log、extra.log。验证菜单、登录刷新退出、缺能力与缓存伪造、三角色质量按号详情、实绩补建、停机故障保养、快速新增与项目停用后历史回显。当前无独立字典页面，浏览器直接请求两种 URL，Operator 字典新增及排班版次读取返回 403。浏览器未跑 legacy 界面。

### AC1、AC2 与 AC4 最终回归

- B 下 `zsh "$D/backend.zsh"` 退出 0。执行 `uv run --offline --frozen --no-sync python -m compileall -q app core settings.py tests` 及同解释器 `-m pytest --noconftest -p no:cacheprovider -q --tb=short tests/test_{role_api_authorization,role_api_permission_startup,business_module_permissions,module_conflicts,module_dependencies,module_registry,maintenance_records,acquisition_data_browse}.py tests/test_module_contract.py::test_contract_version_symbols_and_manifest_defaults tests/test_generic_task_flow.py::test_pw_created_time_ranges tests/test_quality_results.py::test_pw_created_time_ranges`。201 通过、1 跳过（旧 ACQ003 专属 MySQL 实例），含 ARCH-BE-014 四入口同刻、含终点及默认半开语义。D/logs/final-backend.log。
- B 下 `.venv/bin/python "$D/session.py"` 退出 0。两种模式 × 三角色真实合成 JWT，登录与 /auth/me 相同，对照 14 个读入口及旧 URL、越权用户创建、签发令牌拒绝、计划写入、配置上限、登出后 401，见 D/logs/session.log。
- B 下 `sh ../../../routes/run ../../../routes/schema.py && python3 ../../../routes/audit.py && python3 ../../../routes/docs.py` 退出 0。231 个旧正式操作均保留方法、operationId、安全、参数、请求和响应，20 项迁移，另增 10 个按任务号 GET。候选 182 路径、241 操作、52 个集成，旧别名隐藏且共用同一处理函数。11 个后继 OpenAPI 快照共 72 操作，引用闭合，未改历史快照。检查 26 个合同及 SMA 文档。D/routes 下 `TMPDIR=$PWD node swagger.cjs` 退出 0，Chrome 实查 56 组、241 操作、52 个集成，见 swagger.log 和 swagger.png。
- 初轮 API 测试发现单模块与组合根 Schema 名称不同、能耗合成输入未满足服务条件及 C2 夹具缺失，经组合根比对、修正夹具和提供历史目录后复测。B 下 `zsh ../../../routes/scoped` 退出 0，258 通过、2 deselected、1 条 SQLite datetime adapter 弃用提示。另 `sh ../../../routes/run -m pytest --noconftest -p no:cacheprovider -q --tb=short tests/test_openapi_router_tags.py tests/test_quality_results.py::test_quality_field_discovery_write_and_compatibility tests/test_energy_registered_ingest.py::test_energy_task_path_reuses_registered_samples` 退出 0，9 通过。覆盖字段发现、合成上报与回查、重复 taskNo、无匹配、范围、旧入口与独立凭据。D/routes/{scoped,guards}.log。各组有重合，不相加。
- 两项排除在 D/base 同样失败，见 D/routes/baseline-failures.log。test_acquisition_consumption_contract.py::test_single_forward_successor 固定旧 Alembic head 9e0c5d41b7a2，实际 c716ab3d90ef。test_observation_retirement.py::test_old_operations_absent_from_routes_openapi_and_metadata 仍要求退役表 energy_prices 和 energy_price_hours。仅更新相关路径与标签，未调整旧表或迁移断言。

### AC5 工作树与可恢复补丁

- R 下 `python3 "$D/prepare.py"` 比较 D/base 和 D/src，逐项确认正式路径符合基线、仅包含 D/allowlist 指定差异、JSON 可解析、Markdown 无新增失效路径。初次预检发现两项测试仍在变动，核对后重新生成。正式合入前核验分工清单 73 和 22 个指纹、正反向 `git apply --check --whitespace=error` 均通过。未触碰并行 ARCH-ENERGY-012/013/014、ARCH-MAINT-007 或 ARCH-PW-003 文档与部署变更。
- 以 `python3 "$D/integrate.py" 660b3ba09a949246b8ddb568d75e8284ce4642cc920682e13c72b2b37645340f dea4f868c1a116fd01066582fa6d97e336f52a2a5717ce8cac02f900068be9a1` 核对 candidate.patch 和 sha.json 的 SHA-256 后用 git apply 合入。121 项正式指纹与候选相同，git diff --check 和 git apply --check 回退预检退出 0。D/rollback.patch 的 SHA-256 为 `e4997835332b59f32be90c6e5de27de8f16da3c1352a390f9d6b0774c4049e4c`。如获准回退，先逐项比对 sha.json 的候选摘要，存在漂移则停止并合并并行修改，完全匹配才使用该回退补丁。真实配置本次没有切换。
- `python3 "$D/post.py"` 退出 0，核对 1078 个正式输入与隔离源码一致，包括后端 run.py、main.py、app/router.py、前端 package.json、src/main.js、vite.config.js，D/post-inputs.sha256 摘要 `c079490c71fe1df3d2d0a81d56e7f1c64842333c5b85414eeb9e548b21a245f0`。以正式后端重新复制至 D/post/platform-world/backend-python 并使用示例配置，B 解释器 compileall 退出 0。pytest --noconftest 聚焦授权解析、两模式会话与拒绝、维保方法矩阵和别名、20 个兼容别名、四入口时间范围，39 通过。F 下重跑 test:modules 141/141 和 build，退出 0。见 D/logs/post.log、post-frontend.log。

### 变更清单

以下按目录归组。相对路径自仓根起算。11 个新增 openapi-pw-api-r2.json 尚未跟踪，其余 110 项为跟踪文件修改，另有本 tasks.md。未修改 spec 或 checklist。

- `automation-world/semantic-mapping-agent/` 下的 `USER_GUIDE.md`、`USER_GUIDE.zh-CN.md`。
- `contracts/published/http-api/business-integration-v1/` 下的 `README.md`、`README.zh-CN.md`。
- `contracts/published/http-api/energy-curve-groups-v1/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-curve-groups-v2/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-meters-v1/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-pricing-integration-v1/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-pricing-v1/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-public-reads-v1/` 下的 `README.md`、`README.zh-CN.md`。
- `contracts/published/http-api/energy-public-reads-v1/examples/` 下的 `reads.json`、`task-usage.json`。
- `contracts/published/http-api/energy-public-reads-v1/` 下的 `openapi-pw-api-r2.json`。
- `contracts/published/http-api/energy-registered-ingest/` 下的 `README.md`、`README.zh-CN.md`。
- `contracts/published/http-api/energy-registered-ingest/examples/` 下的 `batch.json`。
- `contracts/published/http-api/energy-registered-ingest/` 下的 `openapi-pw-api-r2.json`。
- `contracts/published/http-api/equipment-observation-v2/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/generic-task-workflow-v2/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/observation-write-sources-v1/` 下的 `README.md`、`README.zh-CN.md`、`openapi-pw-api-r2.json`。
- `contracts/published/http-api/quality-results-v1/` 下的 `README.md`、`README.zh-CN.md`。
- `contracts/published/http-api/quality-results-v1/examples/` 下的 `requests.json`。
- `contracts/published/http-api/quality-results-v1/` 下的 `openapi-pw-api-r2.json`。
- `platform-world/backend-python/` 下的 `.env.docker.dev.example`、`.env.docker.prod.example`、`.env.example`、`README.md`、`README.zh-CN.md`。
- `platform-world/backend-python/app/energy/api/` 下的 `energy_pricing.py`。
- `platform-world/backend-python/app/energy/` 下的 `manifest.py`。
- `platform-world/backend-python/app/equipment_observation/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/equipment_observation/` 下的 `manifest.py`。
- `platform-world/backend-python/app/maintenance/` 下的 `manifest.py`。
- `platform-world/backend-python/app/` 下的 `module_preflight.py`、`module_registry.py`。
- `platform-world/backend-python/app/performance/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/performance/` 下的 `manifest.py`。
- `platform-world/backend-python/app/plan/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/plan/` 下的 `manifest.py`。
- `platform-world/backend-python/app/plc_facts/api/` 下的 `consumption.py`、`source_registry.py`、`v2.py`。
- `platform-world/backend-python/app/project/` 下的 `manifest.py`。
- `platform-world/backend-python/app/quality/api/` 下的 `results.py`、`routes.py`。
- `platform-world/backend-python/app/quality/` 下的 `manifest.py`。
- `platform-world/backend-python/app/scheduling/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/scheduling/` 下的 `manifest.py`。
- `platform-world/backend-python/app/system/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/system/` 下的 `manifest.py`。
- `platform-world/backend-python/app/task/api/` 下的 `routes.py`。
- `platform-world/backend-python/app/task/` 下的 `http.py`。
- `platform-world/backend-python/app/user/api/v1/` 下的 `auth.py`、`users.py`。
- `platform-world/backend-python/core/` 下的 `deps.py`、`registrar.py`、`role_permissions.py`。
- `platform-world/backend-python/` 下的 `settings.py`。
- `platform-world/backend-python/tests/` 下的 `test_acquisition_consumption_contract.py`、`test_acquisition_source_registry.py`、`test_business_module_permissions.py`、`test_energy_curve_groups.py`、`test_energy_price_api.py`、`test_energy_public_reads.py`、`test_energy_registered_ingest.py`、`test_energy_sampling_groups.py`、`test_energy_task_usage.py`、`test_equipment_observation_r10.py`、`test_equipment_observation_r10_flow.py`、`test_generic_task_flow.py`、`test_legacy_acquisition_retirement.py`、`test_maintenance_records.py`、`test_module_conflicts.py`、`test_module_contract.py`、`test_observation_retirement.py`、`test_openapi_router_tags.py`、`test_plc_facts_v2.py`、`test_quality_results.py`、`test_role_api_authorization.py`、`test_role_api_permission_startup.py`、`test_scheduling_openapi.py`。
- `platform-world/frontend-javascript/` 下的 `README.md`、`README.zh-CN.md`。
- `platform-world/frontend-javascript/src/api/mock/` 下的 `auth.js`。
- `platform-world/frontend-javascript/src/app/energy/views/` 下的 `price.vue`。
- `platform-world/frontend-javascript/src/app/maintenance/views/` 下的 `RecordsPage.vue`。
- `platform-world/frontend-javascript/src/app/plan/components/` 下的 `TaskPage.vue`。
- `platform-world/frontend-javascript/src/app/quality/api/` 下的 `index.js`。
- `platform-world/frontend-javascript/src/app/quality/views/results/` 下的 `QualityList.vue`。
- `platform-world/frontend-javascript/src/app/scheduling/views/` 下的 `CalendarPage.vue`、`ConfigPage.vue`、`RecordsPage.vue`。
- `platform-world/frontend-javascript/src/app/system/api/` 下的 `dict.js`。
- `platform-world/frontend-javascript/src/app/system/locales/` 下的 `user.en-US.json`、`user.zh-CN.json`。
- `platform-world/frontend-javascript/src/app/system/views/user/` 下的 `index.vue`。
- `platform-world/frontend-javascript/src/layouts/` 下的 `MainLayout.vue`。
- `platform-world/frontend-javascript/src/router/` 下的 `index.js`。
- `platform-world/frontend-javascript/src/store/` 下的 `user.js`。
- `platform-world/frontend-javascript/tests/module-registry/` 下的 `generic-task.test.mjs`、`page-access.test.mjs`、`price-page.test.mjs`、`quality-results.test.mjs`。

## developer_handoff

ARCH-BE-015 r2 已整合到 R 的未提交工作树，基线 6049b814fada14acc3e31d45af643fa4b3f5f6a3，精确候选以 D/sha.json 和以上补丁为准。交 fresh-context Verification 对正式候选另建隔离环境复核。无部署、正式服务切换、真实配置或数据库迁移。未验证常驻服务、真实 MySQL、SMA 实接、客户系统、第三方环境、现场设备或线上运行。目标环境实际可用性待确认。启用 actions 须另行审查配置，尤其只写或仅配置角色新增读取风险。上述历史失败和未跑项保留，不宣称全库测试通过。

### 临时资源

已停止 Vite 49795、Uvicorn 57615 和 57616，两个 SQLite 内存库随进程退出，浏览器临时 profile 已回收。未创建 Docker 容器、网络、卷、Git worktree 或分支。保留 D 下 base、src、post、historical、patchstage、cache、frontend、routes、logs、脚本、清单和补丁供独立复验与回退核查，主会话另管 notifier。待 Human Owner 验收、证据持久化且确认无依赖后定向回收。

## developer_handoff · r2 权限示例注释增量

- 正式工作树 HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交。仅在 platform-world/backend-python 下 .env.example、.env.docker.dev.example、.env.docker.prod.example 各增加 8 行注释，另追加本记录。原英文和活动配置未动。
- 仓根执行，B=platform-world/backend-python，C=.local/ARCH-BE-015/comments。依次运行 `$B/.venv/bin/python -B $C/check.py`、`git apply --check $C/candidate.patch`、`git apply $C/candidate.patch`、`git apply --check $C/rollback.patch`、`$B/.venv/bin/python -B $C/check.py post`、`git diff --check -- $B/.env*example` 均退出 0。隔离前后像去掉新增注释后逐字一致，dotenv 无插值解析相同，默认 legacy 和两个空数组。提取三行示例，用实际角色解析器、显式动作和实绩及观测 manifest 声明合成启用模块，核对键名、同域读取、子集及用户只读。
- 请 fresh-context Verification 以原 D/sha.json 的 121 项叠加 C/sha.json 三项复核，三项起点与原终点一致，其他 118 项未变。原 QA1 证据保留，增量待独立复核。仅验证注释示例，未重跑业务套件，未接触真实配置、数据库或服务。启用示例会改变权限，须按实际角色核对，重启并重新登录。
- 未回收资源。C 下 before、after、check.py、candidate.patch、rollback.patch、sha.json 留供复核和定向回退，终验后随本任务清退。
