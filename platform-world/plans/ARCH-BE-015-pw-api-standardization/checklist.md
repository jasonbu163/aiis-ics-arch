Task ID: ARCH-BE-015
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-21 验收 ARCH-BE-015 r2，交协调者同步索引并核对任务资源。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 接口命名、角色授权与页面操作同步
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Updated: 2026-12-21 Asia/Shanghai

# ARCH-BE-015 r2 独立验证

**QA1 结论为 `qa_passed`。** 批准范围内没有发现需要返工的回归或未解除的阻塞。范围限正式未提交源码与隔离合成验证，扩展测试中两个基线失败、一个专用库跳过和既有文档问题见下。Human Owner 最终验收待定。

## 验证基准与环境

- 在 Development 交接后以独立 fresh context 核对根契约、工作流、PW 和相邻工程说明、[批准规格](spec.md)、[交接记录](tasks.md)、正式工作树与差异、测试、合同、开发日志及隔离夹具。未发现更近的 AGENTS.md。采用 project-governance、backend-arch、frontend-ui、i18n-workflow。本轮只在正式树创建本清单。
- `git rev-parse HEAD` 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`。用 `shasum -a 256` 核对 spec、tasks、sha.json、candidate.patch，依次为 `3ebac05a33099a4ae5b0cf4cecaeec3287bb47d48572179b48651b80404fe22f`、`a9dca114d46aae7396db71df99b299d85ba1e224374735b6d45389924b9dbb7c`、`dea4f868c1a116fd01066582fa6d97e336f52a2a5717ce8cac02f900068be9a1`、`660b3ba09a949246b8ddb568d75e8284ce4642cc920682e13c72b2b37645340f`，均与交接匹配。
- 以下 R 为仓根，D 为 R/.local/ARCH-BE-015，Q 为 D/qa1，B、F 分别为 Q/platform-world/backend-python 和 frontend-javascript。Darwin arm64，uv 0.7.8、CPython 3.13.3、Node 22.19.0、pnpm 11.11.0、本机无头 Chrome。以 `git ls-files -z` 的后端、前端、HTTP 合同文件并入候选清单，从正式树复制 1,078 项到 Q。另用 `git archive HEAD platform-world/backend-python contracts/published/http-api` 提取 Q/baseline。隔离副本使用公开 .env.example，复制已与该锁文件配套的开发 .venv 和正式 node_modules，确认 Python 前缀指向 B。
- `TESTING=True MYSQL_PORT=1 TMPDIR=$Q/cache UV_CACHE_DIR=$Q/cache/uv ARCH_ACQ002_HISTORICAL_BACKEND=$Q/historical/backend ARCH_BE005_REPOSITORY=$R`。pytest 禁用全局 conftest，使用合成夹具。浏览器走单独进程的内存 SQLite、真实密码校验、JWT、黑名单和应用路由，覆盖 get_db。前端关闭 Mock，显式启用测试排班，普通两角色各授权 11 个页面。未使用真实 .env、常驻库、维保任务环境、Docker、8000、5190 或 55408。

## 验收结果

| 规格 | 独立结果 |
| --- | --- |
| AC1 路由与兼容 | 通过。两树以 `create_app(testing=True)` 生成 OpenAPI，按 operationId 对照 231 个原操作，除标签与 20 项指定路径外，方法、参数、请求、响应、安全及摘要相同。172 路径增至 182，241 个正式操作中有 52 个集成操作。按方法与路径递归核对 253 个原入口的依赖函数及权限闭包，候选 283 个，原入口无丢失。20 项旧地址隐藏且共用处理器和守卫。10 项新增均为指定的 GET，taskNo 是必填路径参数。Chrome 实查 /docs 的 56 组、241 项、52 个集成项，分组相邻且每项单标签。 |
| AC1 查询与时间 | 通过。计划、实绩按号查与原 ID、集成查询相符，非法编码或重复传 taskNo 为 422，无匹配 404。观测最新、能耗任务用量和设备与监控六路按号查询复用既有筛选，覆盖来源、设备范围、管理员限制、必填参数、无匹配、多记录、分页和重复参数。四路时间回归覆盖含首尾、精确到微秒、同刻与倒序、偏移、默认半开和相邻区间，采集七天及最近样本流程保留。 |
| AC2 权限 | 通过。两模式空数组均无普通授权。legacy 先校验原始子集，保留单写或仅配置无读取。actions 先展开同域 read，write 和 config 不互含，校验子集后过滤禁用项。非法模式、未知或混用动作、大小写、通配符、角色越界与禁用键负例符合预期。两模式三角色登录和 /auth/me 的能力一致，退出后 401。计划写入、用户目标、配置上限、控制代理签发与机器凭据保持独立。新旧字典与字典项分别完成增查改删，新增后总数为 1，删除后为 0，越权写 403。字段发现、合成上报与回读覆盖任务及质量，启用、可编辑、类型、归属和同步规则分开处理。 |
| AC3 页面与合同 | 通过。Chrome 以 actions 三角色检查计划、实绩、质量、用户、停机、故障、保养、排班记录、排班配置、单价共 10 页，验证菜单、按钮、刷新、退出、缓存伪造、能力缺失、质量详情新路径及实绩补建门禁。Supervisor 仅有排班配置时无新增记录按钮，Operator 直接请求版次和写字典为 403。系统无独立字典页面，实际浏览器直接请求新旧 URL。中英文缺权限提示在 1440×900 和 1024×768 的明暗模式均可见，31 个用户文案键对称。11 份后继快照的 72 个操作及关联组件与运行时相同，引用闭合。旧快照未改。 |
| AC4 维保 | 通过。两模式的 5+5 组、20 私有及 19 公共操作、8 个编码 GET、18 个在用隐藏别名均已核对。覆盖逐方法匿名及越权、别名和正式路径各写一次、公共字段与分页回查、快速登记、启停项目及停用后的历史回显。退役两集合共十组请求均 404，未进入数据库依赖。顶层旧写入键含 null、有效设备码组合及蛇形写法，列表与专用查询旧筛选键均 422。保留合法自定义同名键、ID、缺设备编码历史记录的读改行为。未发现旧维保项菜单、模型或正式路由恢复。 |
| AC5 整合与回退 | 通过。按 sha.json 逐项核对 D/base、D/src 和正式文件的前后摘要，110 项修改、11 项未跟踪新快照全部相符。再次执行 `shasum -a 256 -c "$D/post-inputs.sha256"` 共 1,078 项 OK，含 run.py、main.py、app/router.py、package.json、src/main.js 与 vite.config.js。核查起点及当前状态，并行任务未纳入本候选。正式树 `git diff --check`、`git apply --check --reverse "$D/candidate.patch"` 和 `git apply --check "$D/rollback.patch"` 均退出 0。回退补丁 SHA-256 为 `e4997835332b59f32be90c6e5de27de8f16da3c1352a390f9d6b0774c4049e4c`。未执行回退，后续如获批准仍须先核对漂移、保护并行改动和原权限配置。 |

## 命令、结果及限制

1. 在 B 执行 `uv run --offline --frozen --no-sync python -m compileall -q app core settings.py tests`，退出 0。以下两组使用同一前缀的 `python -m pytest --noconftest -p no:cacheprovider -q --tb=short --show-capture=no`。
   - `tests/test_{role_api_authorization,role_api_permission_startup,business_module_permissions,module_conflicts,module_dependencies,module_registry,maintenance_records,acquisition_data_browse,openapi_router_tags}.py tests/test_module_contract.py::test_contract_version_symbols_and_manifest_defaults` 退出 0，205 通过、1 跳过。跳过项要求 ARCH_ACQ003_LIVE_READ_WRITE 专用 MySQL 实例，本次无该实例。
   - `tests/test_{equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,energy_registered_ingest,energy_task_usage,generic_task_flow,quality_results,scheduling_openapi,acquisition_source_registry,acquisition_consumption_contract,observation_write_sources,energy_curve_groups,energy_sampling_groups}.py tests/test_plc_facts_v2.py::test_published_contract_matches_runtime_models tests/test_legacy_acquisition_retirement.py::test_legacy_routes_absent_and_v2_business_routes_present tests/test_observation_retirement.py::test_old_operations_absent_from_routes_openapi_and_metadata tests/test_energy_price_api.py::test_published_pricing_openapi_matches_live_routes_and_bearer` 退出 1，258 通过、2 失败，另有 SQLite datetime 适配器弃用告警。在 Q/baseline 后端使用 B 解释器单独复跑两个失败节点，同样退出 1。`test_single_forward_successor` 固定旧 head 9e0c5d41b7a2，实际 c716ab3d90ef。`test_old_operations_absent_from_routes_openapi_and_metadata` 要求已退役的 energy_prices、energy_price_hours。两项均非候选引入，未修改断言或数据库。
2. 在 B 复制并复核开发合成夹具后以 `PYTHONPATH="$B:$Q" uv run --offline --frozen --no-sync python "$Q/session.py"` 独立复跑，退出 0。另以同一解释器 `python -` 和 TestClient 执行两模式空配置、受限身份、新旧字典 CRUD、任务查询与 403/404/422 对照，退出 0。探针初次误用 Headers.update 关键字参数，随后把请求生成的 timestamp 当固定值比较，分别修正为设置请求头、验证时间戳类型并比对其余完整信封后通过。未改项目代码。
3. 在 F 使用 `pnpm --config.verify-deps-before-run=false` 分别运行 `check:modules`、`test:modules`、`check:access --mode development`、`build`。模块检查、141/141 测试和构建退出 0，存在超过 500 KB 的分块提示。权限检查首次无环境数组退出 1，使用示例配置及隔离的 11 项页面数组后退出 0。Python 标准库解析变更 JSON 和 Markdown，在 30 份文档中核对 374 处本地路径，前端双语 README 各有一处既有 FIELD_SETTINGS_GUIDE.zh-CN.md 失效引用，无新增失效路径。
4. 在 B 启动 `uv run --offline --frozen --no-sync python "$Q/browser.py" 46491`，沙箱初次拒绝绑定，获准重试后仅监听 127.0.0.1。F 下分别运行 `node "$Q/extra.cjs"`、`node "$Q/check.cjs"`、`node "$Q/locale.cjs"`，Q 下运行 `node swagger.cjs`，均退出 0。以 Playwright 向 Chrome 提供实际 dist 静态文件，API 请求到隔离后端，仅缺失能力反例移除 /auth/me 的 capabilities。浏览器未另跑 legacy，legacy 由 TestClient、权限测试与基线对照验证。
5. 已阅读开发历史夹具失败记录。冻结 projection.policy_catalog 导入限制的三项和旧 BE010 临时路径保护未在本轮复跑，不声明全库通过。未验证常驻服务、真实 MySQL、SMA 实接、第三方客户系统、设备、部署及生产可用性。

## Human Owner 最终验收

**2026-12-21（Asia/Shanghai），Human Owner 明确验收 ARCH-BE-015 r2，状态为 `owner_accepted`。** 协调者转达原文「这三项都正常，验收通过 ARCH-BE-015 r2。继续整合 016，然后告诉我怎么手测。」此决定只覆盖 015 r2。QA1、QA2 的独立结论、当时的交接状态与限制保留。

- Human Owner 在本机 PW 5190 与后端 8000 手测。此前已确认管理员计划、实绩字段页面和质量详情正常，操作员不能直达用户管理。本次确认 actions 模式下班组长能耗曲线正常、用户管理只读，操作员实绩仅可查看详情。反馈附图另显示操作员能耗正常。
- 终验登记时在正式仓根执行 `shasum -a 256` 核对规格、开发记录和两份清单，摘要与 QA2 一致。`platform-world/backend-python/.venv/bin/python -B -` 叠加 D/sha.json 与 D/comments/sha.json 后核对正式源码，退出 0。121 项中 119 项一致，仅 SMA 双语 USER_GUIDE 各有后续并行增补，保留原样。正式源码已整合。
- 本轮只登记 Owner 决定，未重跑业务测试或操作真实配置、服务及数据库。手测未报告实际保存，未据此确认第三方或 SMA 实接、现场或生产可用性。示例默认 legacy，其他环境切换 actions 前仍须核对仅有 energy-price-manage、scheduling.write、scheduling.config 的角色会增加同域读取。
- 本轮无临时资源。下述 D 目录内的开发及验证资源由协调者在确认必要证据持久化、无依赖后定向清退。

## 临时资源

独立测试进程已结束，Chrome 已关闭，Uvicorn 43296 已正常关闭，复核 46491 无监听，SQLite 内存库随进程释放。未创建 Docker、分支或 worktree。保留 D/qa1 下的隔离副本、基线、配置、缓存、脚本、构建产物、日志与 Swagger 截图，以及 D 下 Development 的候选、补丁和交接证据供复核。无永久保留需求。待 Human Owner 验收且确认无依赖、正式整合与证据持久化后由协调者定向清退。

## QA2 · r2 权限示例注释增量 · 2026-12-20 Asia/Shanghai

**增量结论为 `qa_passed`，无新增 blocker。** 独立 fresh-context Verification 在追加交接后复核 AC2、AC5，正式工作树已整合。QA1 历史、限制与其他验收项沿用，未重跑全量业务套件。交 Human Owner 最终验收。

- 仓根执行 `git rev-parse HEAD`、`shasum -a 256` 核对交接。HEAD、spec 和 D/sha.json 与 QA1 相同。tasks.md 的 QA1 前缀匹配原摘要，追加后为 `bcee5025b206eddea3cb27c7741bd4c1e0c4bafa695697a47f5a3f956ee9a038`。C 为 D/comments，C/sha.json 为 `0b6cff6659c8ce7328e6ebef720c6e9214e35bcef4844f6c7aab56607ae15a50`。
- Darwin arm64、CPython 3.13.3，仓根运行 `platform-world/backend-python/.venv/bin/python -B -` 内存断言，退出 0。用 hashlib、difflib 比较 D/src、C/before、C/after 和正式文件。三项起点等于 QA1 终点，终点与正式文件逐字节相同，其余 118 项正式摘要均未变。.env.example 与 .env.docker.prod.example 第 63–70 行、.env.docker.dev.example 第 62–69 行各插入相同 8 行注释，无删除或替换。dotenv_values 关闭插值后每份 74 项完全一致，默认仍为 legacy 和两个空数组，普通角色无授权。
- 仅在内存中按注释替换三项，读取实绩与观测 manifest 的启用状态和权限声明，调用正式 core/role_permissions.py 的 build_role_api_permissions、build_capabilities。三份均无警告，Supervisor 有实绩读写、能耗读取、用户读取和控制代理范围读取，Operator 仅有实绩与能耗读取，展开后为子集。另验 actions 拒绝未知键、大小写错误、通配符和越级子集，write 与 config 分别展开同域 read 且不互含，legacy 未知键告警后忽略。
- `git diff --check -- platform-world/backend-python/.env*example`、`git apply --check --reverse "$C/candidate.patch"`、`git apply --check "$C/rollback.patch"` 均退出 0。只预检增量回退。未读取真实配置、连接数据库或操作服务，未切换目标环境。若采用示例须复核实际授权、重启后端并重新登录。
- 临时资源方面，本轮无临时资源。保留既有 D/qa1 和 Development 资源，含 C 下前后像、脚本、清单及补丁，供复核及回退，终验后确认无依赖且证据已持久化再由协调者定向清退。
