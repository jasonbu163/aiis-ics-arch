Task ID: ARCH-PW-022
Revision: r5
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-022 r5 developer_handoff → fresh-context Verification，仅复核既有证据
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端统一业务库配置与运行校验
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-020, ARCH-PW-021, ARCH-BE-015

# r5 开发交接 · 2026-12-28（上海时间）

[已批准 r5](spec.md#r5-review) 仅替换 AC07 C 的验收路径。正式工作树 HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，既有交付已整合。本轮 Development 仅更新本目录 `tasks.md`，未提交。r4 第二次交接及 [QA1–QA3](checklist.md) 保留，r4 仍为 `qa_blocked`。

## DEV01 · AC01–06 复核 QA1 审计表及 QA2、QA3 差异记录

- AC01 主连接、双入口与 manifest 装配。AC02 三模块读写、提交与回滚。AC03 业务约束、时钟与显式维护。AC04 动作子集、拒绝与档案范围。沿用离线及原演练边界。
- AC05 QA2 以双驱动 16 轮及 HTTP 7 轮关闭 F-R4-QA1-001。1130 日志归类已修正，数据库来源授权未改变。
- AC06 沿用模板、权限迁移、备份回退的静态与合成证据，未验证 Windows/Linux 实机升级。保留扩大回归 512 通过、6 项与基线同因失败、2 跳过及部署模拟 1 跳过。

## DEV02 · AC07 分候选交接

- 原 A（QA1–QA3）在日志返工前完成 Dev 四页、上报、匿名 401 与重启读回，时间指纹一致。未覆盖 PW-023 后的生成流程。原 B 四页单独不足以还原同窗样本。原 C 镜像 `58d6ee08c254…` 经 `mysql:3306` 预检遇 1130，未启动应用。B-R4-QA1-001 的直连路径已移出 r5 条件，仍未证实可用。
- [PW-026 r1 终验记录](../ARCH-PW-026-mac-prod-database-only/checklist.md) 与 022 QA3 对应另一候选，QA3 当时核对 1,059 项公开输入，C 镜像 `33bbfba64120…`。源码 B 经 `127.0.0.1:3307`，Mac Docker Desktop 手工 Python + TS Prod C 沿用两层 Compose 经 `host.docker.internal:3307`，访问同一登记 bind 库。串行独立登录，只读同筛选、同上海时间窗，每端 25 次必要 GET。过程监控 56、设备状态 11、能耗统计 47、采集数据 13，共 127 份匹配。
- 页面只核代表值，能耗按集合比对，未逐项证明显示映射，未做全库写审计。原始样本摘要无法复算，各轮分列。026 恢复停机仅为当时记录，未永久部署，本轮未核实时可用性。

## DEV self-check 与资源

按 project-governance、docker-project-ops 核对交接与归属。仓根 `git rev-parse HEAD`、`shasum -a 256` 核两份 bundle、`python3 -IB -` 检查批准摘要、历史正文、元数据、新增本地链接及行尾空白，均退出 0。批准后 spec SHA-256 为 `89b96fbafe6f0765e5223aabff78d8ee69ddceeb8be46ce4043a025d68e50549`。未补测、启动服务、调用 Docker、访问私有配置或数据库。交独立 Verification 复核后待 Owner 终验。

无新增或回收资源。保留原 A 项目 `pw32a0f8d0d457db`、专属 bind、旧 C 标签 `pw022mac40f45cbd-backend:r4` 与 `.local/ARCH-PW-022/` 专属材料供验收。终验后协调者确认整合、留证、独占且无依赖，再依原 context、Compose 与 A-stopped 清单定向清退，复核容器、卷、网络、镜像与端口后清理专属文件。保护其他 Dev、B/C 原库、原挂载、历史卷、外部网络与共享资源。

---

# 开发记录

已核对 [r4 批准版本](spec.md#r4-review) SHA256 `b9b2ee4baeaa0bfea3ef058d6af7932b65f9662edae3b780a9276c570cef3ec2`。正式工作树直接开发，不改真实配置。

1. DEV01（AC01–05）统一 Python 业务主连接、模块装配与动作授权，保留显式维护和业务约束。用锁定环境、进程内请求和合成会话核对。
2. DEV02（AC06）部署侧同步示例、模板、权限迁移和配对操作说明，先核模拟命令及生成值。
3. DEV03（AC07）完成实施后由主会话组织 Mac A → B → C。仅 A 新库可写测试数据，B/C 共用登记库只读，登录等待 Owner。汇总实测、限制和资源后交接。

## DEV01 · 业务实现和离线自检

基线 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，已在正式工作树整合，未提交。按 project-governance、backend-arch、backend-packaging 和文件结构对应的 code-document-indexer 执行。以下路径相对 `platform-world/backend-python/`，双语表示 `.md` 和 `.zh-CN.md`。

- 入口 `settings.py`、`run.py`、`database/engine.py`、`core/{registrar,role_permissions,deps}.py`。开发与生产共用 `main:app`。root 属性缺省为空，导出的 root 引擎为 None。入口继续遵循测试库及冻结配置路径。仅接受兼容 actions 或省略模式，角色动作展开后核子集和禁授，拒绝歧义排班读权。启动按实际路由发出警告，SQLAlchemy 的 handle_error 在转换业务错误前按驱动码分类，不追加数据库请求。
- 排班 `app/scheduling/api/routes.py` 去除采用依赖，删除只承载该开关的 `app/scheduling/{config.py,api/security.py}`，保留已发布的 OpenAPI 形状。三模块均由 manifest 装配。
- 观测 `app/equipment_observation/{profile.py,api/routes.py}`、`services/{async_energy_task_usage,async_metric_definitions,energy_meters,energy_public_reads,energy_registered_ingest,guard,registered_ingest}.py`。档案优先，空范围不引入旧授权，显式冲突、坏档案继续拒绝。保留登记、槽位、时钟、设备及表计范围。
- 采集 `app/plc_facts/v2_config.py`、`api/{consumption,source_registry,v2}.py`、`crud/{async_source_registry,async_v2,sync_v2_maintenance}.py`、`services/{async_consumption,async_source_registry,async_v2,observation_evidence}.py`。业务 API 不读维护身份，日常浏览和任务证据不扫描元数据。保留写入、能力及消费所依赖的激活锁、结构和唯一约束，维护和导入仍检查目标及精确版本。任务证据的 manifest 导出 probe_target 保留兼容参数，只读取业务时钟。
- 双语 README 包括后端根、`app/{equipment_observation,plc_facts,scheduling}/`。根 `CODE_INDEX.md` 同步排班与 PLC 入口。三份 env 示例由 DEV02 同步。
- `tests/test_{acquisition_data_browse,acquisition_schema_compatibility,acquisition_source_registry,energy_public_reads,energy_registered_ingest,equipment_observation_domain,equipment_observation_r10_flow,generic_task_flow,generic_task_revision_guards,machine_api_retirement,maintenance_records,observation_receipt_separation,plc_facts_v2,pw_path_migration,quality_results,quality_revision_guards,role_api_authorization,role_api_permission_startup,scheduling_openapi}.py`。定向同步 `tests_mysql/test_{acquisition_consumption,acquisition_source_registry,energy_public_reads_mysql,energy_task_usage_mysql,plc_facts_v2,scheduling_mysql}.py` 的已变调用和预期，仅编译，未运行实库测试。

### 命令和结果

在 `.local/ARCH-PW-022/backend/` 下按 `git ls-files` 复制当前受版本控制的后端文件、合同和示例，排除真实配置和已删除文件。使用项目现有 `.venv` Python 3.13.3，`UV_PROJECT_ENVIRONMENT` 指向该环境，`UV_CACHE_DIR`、`TMPDIR`、日志均在任务目录。隔离目录内 `cp .env.example .env`。测试仅 `no_db`，使用进程内 ASGI、合成替身及内存 SQLite，未访问常驻服务、MySQL 或设备。运行目录为隔离树内的 `platform-world/backend-python/`。

- 首次 uv 默认缓存访问受限，改用任务目录。初轮 492 通过、22 失败、2 跳过，退出 1。修订旧测试替身及授权预期，私有档案用隔离副本之外的同任务临时目录。模块预检另一次报私有符号导入，退出 4，改为在引擎错误事件分类，未放宽预检。
- AC01–05 使用 `uv run --offline --locked --no-sync python -m pytest -m no_db --tb=short -q` 加下列选择器。各轮有交集，不累计。最终聚焦 80 通过，退出 0，覆盖 28 个警示路径和双语清单精确比对、显式范围、禁用 manifest、授权、管理提交与回滚、任务证据、租约、重复投递、无绑定浏览及 v2/v3 上报，另模拟断连、缺表列、无记录、空结果、权限失败与未知异常。选择器为 `tests/test_plc_facts_v2.py::test_unbound_anonymous_browse_capabilities_and_both_sample_versions tests/test_maintenance_records.py::test_ledger_method_matrix_and_aliases tests/test_maintenance_records.py::test_retired_items_and_manifest tests/test_pw_path_migration.py tests/test_role_api_authorization.py tests/test_role_api_permission_startup.py::test_capabilities_and_denied_requests tests/test_acquisition_schema_compatibility.py tests/test_equipment_observation_r10_flow.py::test_registered_observation_ignores_revision_and_keeps_business_contract`。后续含消费、任务证据及计划、实绩、质量、维保的 14 项通过，退出 0。
- 扩展回归命令选择器为 `tests/test_{acquisition*,plc_facts_v2,energy*,equipment_observation*,generic_task_revision_guards,quality_revision_guards,observation*,role_api*,scheduling*,delivery_runtime,machine_api_retirement,business_module_permissions}.py tests/test_generic_task_flow.py::test_partial_writes_current_configuration_and_independent_times tests/test_quality_results.py::test_upsert_partial_filters_projection_and_role_permissions tests/test_maintenance_records.py::test_three_types_and_field_contract`。512 通过、6 失败、2 跳过、1 个 SQLite datetime 弃用警告，退出 1。跳过项是要求独立 MySQL fixture 的 ACQ003 用例和历史 BE012 B runner。额外 14 项为后三个方法加 `tests/test_pw_path_migration.py`。
- 用 `git archive HEAD platform-world/backend-python contracts` 在独立 head 副本以相同命令逐名复跑下列 6 项，退出 1，六项同因复现。未更改迁移链、业务断言或绕开历史 runner 的路径限制。
  - `test_acquisition_facts_migration.py::test_target_requires_exact_identity_timezone_and_operation` 期望拒绝 8.0.41，既有兼容判断已接受该版本。
  - `test_plc_facts_v2.py::test_business_runner_accepts_only_guarded_previous_and_successor` 的历史 runner 要求 `/private/tmp`，当前仓任务资源统一放 `.local/`。
  - `test_energy_price_migration.py::test_pricing_revision_layout_matches_runtime_models`、`test_observation_receipt_separation.py::test_single_linear_observation_migration_and_guard`、`test_observation_retirement.py::test_single_forward_only_revision_with_precise_retirement_allowlist` 断言旧固定 head，实际为 `e4122104c101`。
  - `test_observation_retirement.py::test_old_operations_absent_from_routes_openapi_and_metadata` 仍期待已退出的 `energy_prices` 和 `energy_price_hours`。
- 正式树 `.venv/bin/python -B` 内联 `compile()` 核对变更的 52 个现存 Python 文件，核验 8 份 README 的 153 个本地链接及锚点。仓根 `git diff --check -- CODE_INDEX.md platform-world/backend-python` 通过。candidate 和 target 两份测试副本分别与交付树逐字节核对 32 个应用和模板差异项（含两项删除），无差异。

## DEV02 · 部署 Development 回传

已在同一正式工作树完成后端三份 `.env*.example`、`platform-world/deployment/` 下 `{dev,dev.test,init-db}.mjs`、`docker-compose.database-only{,.prod}.yml`、`python-typescript/{docker-compose.dev.yml,validate_settings.py,verify_empty_mysql.py,test_rehearse_storage.py}`、`windows/{operations,external,build,recover,permissions,checks.test}.mjs`。双语说明覆盖 deployment 的 README、linux-dev、linux-prod、permissions、storage、windows、windows/{README,external}、python-typescript/README、standalone/python-typescript/README，以及 `platform-world/docs/{backend-configuration-guide,initial-setup-and-user-guide,python-typescript-development,python-typescript-operations,scheduling-management-guide}` 和 `docs/acquisition-data-guide`。

保留已有授权及机密，区分省略和显式空数组，旧 actions 去行前展开已有读权，C# 保留原开关，旧镜像恢复继续用原备份输入。以下 DEV02 自检均退出 0。

- deployment 下对 9 个 mjs 运行 `node --check`。执行 `PW006_TEST_DIR=<repo>/.local/ARCH-PW-022/deployment node --test windows/checks.test.mjs`，31 通过、1 跳过（无 pwsh）。`node --test --test-name-pattern='Python templates|Python Dev keeps|Dev rejects|managed versions|database-only checks|ARCH-PW-012|mounted local|new volumes|registered paths' dev.test.mjs` 10 通过。
- python-typescript 下 `../../backend-python/.venv/bin/python -B -m unittest test_rehearse_storage.py` 19 通过。3 个 Python 脚本内联 compile()、`git diff --check`、570 个本地链接与锚点通过。旧裸模板及叠加为静态检查，未做 Windows/Linux 实机或真实站点升级。

## DEV03 · Mac 验证准备

协调者核 18 项配置装配，OpenAPI 182 paths。TS `pnpm check:access --mode production`、`pnpm build` 成功（含大产物警告），三组 Compose 在合成路径用 `config --no-env-resolution` 解析通过。样本 Development 在 `.local/ARCH-PW-022/samples/` 对 `run.mjs` 执行 node --check 与裸入口，`a.py` 用后端解释器 compile 及 mock call 模拟 23 个 POST，其中 16 个通过项目管理模型或 PLC 解析器，均退出 0。以上不代表已执行实测。

## DEV03 · Mac 实测结果（AC07）

2026-12-27，协调者按 A → B → C 串行执行，Mac arm64、Docker Desktop `desktop-linux`。**8/12 项有通过证据，C 的 4 项因 MySQL 1130 阻塞，未执行。** Development 复核协调者回传及 `.local/ARCH-PW-022/proof/` 下的脱敏材料，未重复操作服务。除原库管理器外，应用、部署和测试均在任务隔离快照执行。以下 proof 文件路径均相对该目录。

每组按正式树核对 1065 个输入文件。两份清单经 `shasum -a 256 A-inputs.json inputs.json` 复核，A 为 `2883c1822b8b7de2897f25da4f21157ea637d04396a3d322e41a4180ddaa1aca`，B/C 为 `497a67fba5af41e29ce849e3b7945b306cff2ef6414cf3fb9a03b3d0946148d7`。JSON 差集仅 `platform-world/backend-python/tests/test_plc_facts_v2.py`，期间同步了该离线测试，运行和镜像构建均不消费它。前端首次 frozen offline 安装缺包，保留锁文件改用 frozen 安装成功。A/B 分别用独立 Chrome 隐私上下文真实登录 admin，关闭 mock 和演示登录。认证后页面请求限同源 GET、HEAD、OPTIONS，`A-browser.json` 和 `B-browser.json` 均记录 adminLogin=true、errorCount=0、blockedWrites=0。每页必要请求均返回 200 且业务校验、可见内容、非空样本均成立。下表数字为脱敏的界面检测计数。

| 页面与必要请求 | A · Dev | B · 源码 | C · Prod |
| --- | --- | --- | --- |
| 过程监控，observation-options、history-default-context、history-curves | 通过，1 个可见图形、1 项图例，3 个温度历史点 | 通过，6 个可见图形、14 项图例 | 阻塞 |
| 设备状态，observation-options、sampled-tasks、latest-cards | 通过，1 项可见，任务、卡片、值和时间匹配 | 通过，11 项可见 | 阻塞 |
| 能耗统计，options、definitions、curve-configs-v2、samples、summary | 通过，表计、曲线、3 个样本与服务端汇总匹配，图形可见 | 通过，samples 与 summary 各 7 次成功，5 项可见、7 项图例 | 阻塞 |
| 采集数据，options、latest/browse | 通过，1 项可见，点值和时间匹配 | 通过，13 项可见 | 阻塞 |

### A · 独立 Dev bind

- `node dev.mjs create python-ts --storage bind` 退出 0，40 步完成，初始化后回收临时权限。Dev 后端、前端分别仅发布到回环 8000、5191，MySQL 无发布端口。核对独立 bind 和关闭 binlog。三容器首启健康。
- `node samples/run.mjs seed` 退出 0，仅本组新库执行一次 23 个配置与合成样本 POST，包含真实上报，未重放。`ops/pages.cjs A` 退出 0。执行 `node dev.mjs stop`、`node dev.mjs up python-ts`、`node samples/run.mjs check`、`node dev.mjs stop` 均退出 0。再次启动时前后端容器重建，MySQL 容器、网络及镜像集合不变，三容器健康。前后两次管理 GET 匿名访问均返回 401，读回值和时间匹配，时间指纹均为 `7e42a72903fabfc8`。见 `A-seed`、`A-check`、`A-initial.json`、`A-stop-1.json`、`A-restart.json`、`A-stopped.json`。

### B · 源码只读

- A 释放端口后，正式树原管理器 `node database-only.mjs status`、`up`、`status` 均退出 0。原登记 `aiis-ics-arch-database-only-bind` 初态为 exited 0。通过 `ops/shared.py B prepare` 后做 B 只读预检，经 `127.0.0.1:3307` 核对同一登记库、UUID、精确来源、库级应用授权和时区，见 `probe-B`。
- `uv run run.py` 复用项目 .venv 并使用 no-sync、offline，TS 运行 `pnpm dev --host 127.0.0.1 --strictPort`。Human Owner 登录成功，`ops/pages.cjs B` 退出 0。按表核现有样本，未发业务写入、刷新、登出或吊销请求。关闭浏览器上下文，SIGINT 停 TS 返回 1，停 Python 返回 0，端口释放后才进入 C。

### C · 生产形态只读预检阻塞

- TS dist 已生成。`python3 -B ops/compose.py prepare` 使用 `python-typescript/docker-compose.prod.yml` 和 `docker-compose.app-private.yml` 构建 backend，退出 0。生产镜像 `pw022mac40f45cbd-backend:r4`，ID `sha256:58d6ee08c254a6758cdb3cf95f800be0aa5c591b399429689e53fc1586c4f279`，见 `prod-plan.json`、`prod-image`。
- `ops/shared.py C` 在原外部网络用该镜像和相同应用账号运行 `--rm` 临时只读预检，目标 `mysql:3306`。MySQL 拒绝该容器来源，`OperationalError 1130`，退出 2，见 `probe-C`。未取得容器侧成功连接和授权证据。未改授权、改路或重试，未启动生产应用或 Nginx，未请求登录。无法执行 B/C 相同窗口与样本比对。需另批精确来源授权和复验，不开通配。
- 原管理器 `stop`、`status` 均退出 0，已有库恢复 exited 0，bind 不变，无活跃对端，4 个端口空闲，见 `restored`。未改已有库业务数据、真实配置、原卷、网络或登记。

## Developer handoff

- 精确交接 `ARCH-PW-022 r4`，批准 spec 摘要见首节。正式源码为本仓 working tree，基于 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，未提交。DEV01–02 的 113 个受控实现、测试、模板及文档差异文件已整合。仓根 `git diff --binary -- CODE_INDEX.md platform-world/backend-python platform-world/deployment platform-world/docs docs/acquisition-data-guide.md docs/acquisition-data-guide.zh-CN.md | shasum -a 256` 为 `0666431b4d46831cd1ff6b3168dc8ee14360596fb618477c90230b7d3be58b84`。同范围 `git diff --check` 退出 0。另交本 tasks.md。PM 规格和协调者 PLAN、任务目录索引不计入该摘要。
- 请 fresh-context Verification 独立复核上述候选、DEV 自检、HEAD 同因失败、权限边界与脱敏证据。禁止重演实库或现场步骤。AC07 尚缺 C 组 4 项。A 和 B 仅证明本次组合可运行，均已停回。C 仅证明构建成功，目前无法接入现有库。没有切换常驻应用、发布、实际站点升级、Windows/Linux 实机或生产环境验收。
- 已知风险包括使用同名误配库会写错目标、旧开关与绑定不再隔离匿名读写、未迁移权限配置会被拒绝、生产容器的来源授权与宿主机不同。部署前须按双语 README 核对有效角色、网络来源、目标、业务约束和回退材料。未完成独立 Verification 或 Human Owner 终验。

## 临时资源收尾

- 已回收 `.local/ARCH-PW-022/deployment/`、C 临时探测容器及两组 Chrome 隐私上下文。A 三容器已停止，B 应用进程已退出，原库按初态停止。C 未创建应用容器、配置卷和应用网络，`prod-plan.json` 中对应名称只表示计划。
- 保留 `.local/ARCH-PW-022/` 下隔离候选、A 专属 bind、私有配置、日志、脱敏证据、ops、samples、notifier 和 backend 离线副本。独立复核使用 `proof/` 和离线证据，避免读取私有配置。A 项目 `pw32a0f8d0d457db` 留存 3 个已停容器、2 个网络、4 个非 MySQL 卷和 6 个镜像标签，精确清单见 `proof/A-stopped.json`。C 仅保留上述任务镜像标签。终验后由协调者确认交付和证据持久化，再按授权逐项定向清退并复核。禁止清退 B/C 原共库、数据目录、历史卷、共享网络、用户资源或全局缓存。

## 2026-12-27 · 第二次 developer_handoff · F-R4-QA1-001

保留上文首次交接和 QA1 记录。QA1 结论为 `qa_failed`，首次 tasks.md SHA256 为 `987ee668b943169bc7c5aa31b9d860161473c1316f6f2939dfda33d70603857d`。沿用已批 r4、原 HEAD 和正式未提交工作树。首次交接的同范围二进制 diff 摘要返工前核得 `0666431b4d46831cd1ff6b3168dc8ee14360596fb618477c90230b7d3be58b84`，本次交接为 `8f3f2ca52756289b28fe9198a0ec238999c71259bc6a6c458c7238569e17e069`。除本记录外仅改以下两项。

- `platform-world/backend-python/database/engine.py` 增一行删一行，将 MySQL 1130 归入 database_access_denied。无连接、权限、响应或部署逻辑变动。
- `platform-world/backend-python/tests/test_pw_path_migration.py` 增 33 行删 3 行。每轮清空事件，核唯一数据库警告、精确分类、日志和响应脱敏、HTTP 503 与 plc_facts_v2.not_ready。两种 MySQL 方言分别在驱动 connect 前合成 1130，经正式 SQLAlchemy 引擎核原码、连接未失效及唯一脱敏权限事件。

### Development 自检与范围

在独立后端副本使用示例配置和项目既有虚拟环境。命令前缀为 `uv run --offline --locked --no-sync python -m pytest -m no_db --tb=short -q`。

- 修复前追加 `tests/test_pw_path_migration.py -k 'mysql_source_denial or read_sql_failures'`，3 失败、10 未选，退出 1。HTTP 和两个驱动均复现 query。
- 修复后追加 `tests/test_pw_path_migration.py tests/test_role_api_authorization.py tests/test_acquisition_schema_compatibility.py tests/test_equipment_observation_r10_flow.py::test_registered_observation_ignores_revision_and_keeps_business_contract tests/test_role_api_permission_startup.py::test_capabilities_and_denied_requests tests/test_plc_facts_v2.py::test_unbound_anonymous_browse_capabilities_and_both_sample_versions tests/test_maintenance_records.py::test_ledger_method_matrix_and_aliases tests/test_maintenance_records.py::test_retired_items_and_manifest`，82 通过，退出 0。两文件与本次离线副本逐一 cmp 及 git diff --check 均退出 0。首次扩大回归的六项基线问题仍按上文保留，本次未重跑扩大集。
- 请新鲜上下文 Verification 复验第二次候选。上文 AC07 的 A、B/C 两份实测快照均在本次两文件返工前，原始摘要及对照不变。A/B 先前 8 项有证据，未在新候选重跑。C 直接 PyMySQL 预检仍受 B-R4-QA1-001 来源拒绝阻塞，四页与 B/C 比对未执行，生产不可用。须另批精确来源授权和只读复验。此次未连接实库、服务或 Docker，未调整权限或重新启动应用。

### 返工资源收尾

沿用上节已回收和保留清单。新增保留 `.local/ARCH-PW-022/backend/` 下 rework-before、rework-qa1（含 red、combined）及 tmp-qa1，供复核增量和离线结果，终验并持久化证据后由协调者定向清退。无新增运行服务。
