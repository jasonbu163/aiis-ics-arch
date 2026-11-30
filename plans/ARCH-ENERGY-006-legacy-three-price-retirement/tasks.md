Task ID: ARCH-ENERGY-006
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 精确隔离候选、可重建补丁及 Development 自检交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 能耗旧三价退役与动态单价重建 · Development

- Human Owner 批准「批准 ARCH-ENERGY-006 r1，按 STD 启动 Development。真实库迁移和删除另行批准。」
- [获批 r1](spec.md) SHA-256 `af7b410bd5313a940576023123343fa010473fb66fa33ffa9a3ff506c9ee9383`。
- 正式源码基线 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。隔离目录 `/private/tmp/aiis-energy006-r1-dev.13dLae`，其本地快照 HEAD `cb8001b89789956de803863943948fba0f53cfaf` 与 32 个变更路径的正式前像一致。候选由该快照及下列完整补丁确定。
- [完整补丁](evidence/r1-candidate/ARCH-ENERGY-006-r1.patch) SHA-256 `7dbf868555c3738f46f8d75d736b3b1ce69e687df5b049a3290d2ae2f9840e79`。[逐文件前后像](evidence/r1-candidate/ARCH-ENERGY-006-r1.sha256.tsv) SHA-256 `8a697a13b8186bd07279e45dffdcae806f2decffb9dfe9c73510ef1874a51043`，共 32 路径，`-` 表示不存在。补丁含新增与删除文件，可从正式基线重建，无需访问隔离数据库。

## 实际变更

1. 在 `7cb6e40f3d19` 后加入在线 MySQL 8.4 后继 `6d2e8c4a1b70`。按确认的库身份和停写窗口 清退 `energy_price_hours`、`energy_prices` 和小时头四个兼容列及旧索引。保留动态三表、现行项目和价格事实。保留原 Alembic 文件字节，结构迁移与指定库的历史清理分别执行。
2. `backend/scripts/energy_price_retirement/` 独立提供 `basis`、`plan`、`apply`。`basis` 从已有 001 备份的独立恢复副本提取行指纹，备份归属、SHA 和原始 UTC 口径由操作方先核实。工具结合来源指纹、小时 ID、逐项金额、备注、用户和四个时间判断未变的 001 导入事实。审批清单绑定脱敏的连接 host/port、schema、server UUID、revision、来源及受影响小时快照。执行时事务内重读锁定，任何差异均中止。余价存在则保留小时头及总备注。裸运行只显示帮助。
3. 撤下旧三价两个 GET 和一个 POST 及其固定投影、模型、服务与当前前端未用的封装和 mock。动态页面和用户 API 继续使用现有精确解析、上海小时与日期规则、项目和小时写入锁。对写后读的小时头使用当前锁定读，覆盖第二个同小时事务已因认证读建立旧快照的情况。双语说明、当前公开合同说明和代码索引同步改动。采样域和实时／过程实现代码未触达。

## Development 自检

自检使用 Docker MySQL 8.4.6（仅 `127.0.0.1:65107`，UUID `7c55e92f-e933-11f1-b1bb-6e1a070954c4`）、候选 API `18706`、Vite `15706`、Chrome `1440 × 900`，数据全部为合成夹具。在候选可用时，经 `source .git/fixture-env <合成 schema>` 设置其回环连接及各历史迁移确认参数。后端使用项目锁定的 uv 环境（`uv run --offline --no-sync`）。命令中的隔离路径均相对于候选。

| 验收 | 实际检查与结果 |
| --- | --- |
| AC01 | `uv run --offline --no-sync alembic -x obs_r10_writers_quiesced=yes upgrade head`，`energy006_empty` 从空库根链到单一 head，退出 0，能耗 9 表。合成有数据的 `energy006_general` 先到 `af6d8b2c4e90`、经 001，再到同一 head，退出 0。动态价格 6 条全保留，小时元数据只余合同的四个字段。MySQL 测试另核对现行行全字段、旧表清退和采样行快照。变更清单仅一条新增 migration。 |
| AC02 | 以 `energy006_source` 的两条独立合成源记录运行实际 `uv run --offline --no-sync python scripts/energy_price_retirement/main.py basis …`，并对 `energy006_adopted` 运行 `plan …`、以精确文件 SHA 和停写参数运行 `apply …`。三步退出 0，计划和执行均为 5 个已匹配项、1 个空小时，另一小时的已改价保留。其后 `alembic upgrade head` 退出 0，9 表及 1 条有效价。MySQL 回归另覆盖同小时新项目、新小时、无来源证据、撤销与旧清单重试。仅在 `energy006_source` 手工模拟已完成第一段 ALTER 且 version 仍为前驱，普通升级按预期拒绝并报中断复核，设置隔离 `ENERGY_PRICE_RETIRE_RECOVERY_CONFIRMED=<schema>:<uuid>:7cb6e40f3d19` 后同命令退出 0，6 项价格保留。 |
| AC03 | 实际 Vite/API 下 `node .git/browser-smoke.cjs` 退出 0。浏览器登录，先经 Bearer 项目 API 创建工业用水，卡片空价为 `—`，原电价 `0`，历史列显示。页面录入 `3.60` 及水价备注。默认无日期历史仅一行，上海时口径和所选日期的 API 有相同价格。同小时电价 0、原逐项及总备注保留。用配置 API 停用后 Chrome 核对卡片、录价控件、历史列均隐藏，再启用返回 3.6。前端现有页面用例另覆盖清空日期恢复最新一小时。 |
| AC04 | 同一 Chrome/HTTP 脚本核对旧 GET /energy、GET /energy/current、POST /energy 均为 404 且 OpenAPI 入口消失，动态 GET/POST 缺 Bearer 为 401。后端聚焦用例核对公开 OpenAPI 文件和动态实际接口精确一致。MySQL 路由用例覆盖权限、精确输入和返回、同/异项目并发，当前读修正后通过，保留提交前已有项目。 |
| AC05 | 同一 Chrome/HTTP 脚本退出 0。管理员 Bearer 设置来源、表计、累计水量和曲线组。免 Token 10:00（100）、10:05（102.4）写入成功，重复第二包回同一回执，最新 GET 仅 102.4，历史 GET 和实际样本页面两条。浏览器正常选曲线组和统计时间，ECharts 实际序列数据为 `[100, 102.4]`，使用量为 `2.4 m³`。 |
| AC06 | MySQL 聚焦测试中运行实际 Core 路由，覆盖机器 Bearer 样本写入、来源未启用与未登记拒绝、回执重试、表计用户权限和采样读取、设备实时、过程读取以及引入合成无关后继后的业务可用性。新迁移只触达旧价来源及价的小时元数据，无新增采样、实时、过程跨域依赖。 |
| AC07 | 候选的 `git diff --check`、`compileall -q app/energy scripts/energy_price_retirement alembic/versions/20261126_0900_6d2e8c4a1b70_retire_legacy_energy_prices.py`，八条新增 Markdown 本地引用检查、`alembic heads`、维护入口无环境 bare/--help、模块清单检查、前端生产构建均退出 0。正式树只读 `git apply --check --whitespace=error-all <补丁>` 退出 0，另取干净快照实际应用补丁，对清单 32 条前后像逐文件复核通过。 |

后端聚焦的实际命令（候选 `backend`，`PYTHONPATH=.`）：

```shell
uv run --offline --no-sync pytest -q -p no:cacheprovider --basetemp ../.git/pytest-unit -m no_db tests/test_energy_price_api.py tests/test_energy_price_service.py tests/test_energy_price_migration.py tests/test_core_migration_baseline.py tests/test_openapi_router_tags.py tests/test_energy_registered_ingest.py tests/test_energy_public_reads.py tests/test_energy_curve_groups.py tests/test_energy_meters.py -k 'not contains_only_public_core_operation_tags and not excludes_disabled_hr_routes_and_c2_stays_clean'
uv run --offline --no-sync pytest -q -p no:cacheprovider --basetemp ../.git/pytest-mysql tests_mysql/test_energy_pricing_mysql.py tests_mysql/test_energy_registered_ingest_mysql.py
```

- 普通聚焦退出 0，72 通过、2 排除。真实 MySQL 聚焦退出 0，8 通过，其中包含同小时并发回归。MySQL 专用测试依据 `OBS010_TEST_PORT`、`OBS010_TEST_UUID`、`OBS010_TEST_PASSWORD`、`OBS010_TEST_ACK` 创建独立短命 schema。
- 前端生产构建 `VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]' VITE_OPERATOR_PAGE_ACCESS_JSON='[]' pnpm --config.verify-deps-before-run=ignore run build --outDir ../.git/dev-dist --emptyOutDir` 退出 0。候选根 `node --test frontend-js/tests/module-registry/{price-page,energy-write-sources,energy-curve-groups,equipment-observation-columns,equipment-observation}.test.mjs` 退出 0、45 通过。全量 `pnpm … run test:modules` 退出 1、122 通过、2 失败。干净前驱复现同名两条 `admin, supervisor, operator and unknown share route/menu/default decisions` 及 `actual source preserves Core route identity, shell locales and default-disabled demo`。
- 附加的 `pytest -m no_db tests/test_business_module_reintegration.py tests/test_openapi_router_tags.py` 在候选和干净前驱均为退出 1、4 通过／4 失败。相同失败为冻结 F 表/Owner 清单、绩效 sync 描述、全模块 OpenAPI tag 汇总、C2 外部保留历史 backend 配置缺失。冻结 F 和 Mapping 的历史入口依赖其对应历史源，那些 MySQL 历史用例未作为当前候选通用回归运行。当前能耗公开 OpenAPI 与 HTTP 的专项检查均通过。
- Chrome 使用已缓存的 Playwright Node 模块与本机 Chrome 可执行文件，以现有页面入口测试撰写和展示。本轮记录的浏览器和 MySQL 日志在候选的 `.git/browser-full.log`、`.git/mysql-tests.log`、`.git/recovery-fixture.log`；清理后的关键断言和精确源码复现材料已写入本交接。

## 正式采用边界与独立复核

- 正式业务源码尚未整合，当前正式工作树还服务于 5190/8000，旧小时字段 `has_builtin` 无服务端默认值。将候选提前装入自动 reload 进程会导致旧结构录价失败。真实 3307、正式服务器和外部应用未被 Development 接触或切换。当前本机仍使用现行已部署源码；不能在正式 5190 验收 006。
- 对仓库外源码的只读排查还发现 `vibe-l2-front-end/frontend-next-js/src/store/energyPrice.js` 与 `vibe-l2-front-end/frontend-next-js-collab/src/app/auxiliary/views/price/index.vue` 的兼容调用，两个 Vite 默认代理 localhost:8000，可由环境覆盖。采用前需核对它们的实际部署、接口目标和迁移顺序。相邻仓代码未修改，无关于其部署可用性的结论。
- 真实库事宜按第 6 节另批。若计划清理旧价，需先拿到已核实的 001 原始依据、在旧源可访问时生成审阅清单并批准具体哈希。独立核对备份与历史时区是操作方职责，清单和核对仅能证明可确认的匹配事实。结构后继不可逆，MySQL DDL 可能分段提交。已变行和证据不足的行保留。不在真实库使用任何本次水价或样本夹具。
- 精确交给 fresh-context Verification 的对象是上列 r1、基线、完整补丁和表中路径。Development 自检不代表独立结论或 Human Owner 验收。

## 临时资源收尾

已关闭本任务专用的 Chrome、Vite `15706`、API `18706`，已核对容器标签和 ID 后停止并回收带 `--rm` 和 tmpfs 的 MySQL `aiis-energy006-dev-13dlae`（`65107`），专用合成 profile `/private/tmp/aiis-energy006-profile.GChRO1` 已删除。正式端口和库未被停止或重配。

保留 `/private/tmp/aiis-energy006-r1-dev.13dLae` 的候选源码、隔离依赖、可选复验脚本和日志，供独立 Verification 取证和后续整合比对。其临时 Git 快照无正式分支或工作树注册。独立验证及正式采用所需比对完成或确认只依赖持久补丁后，由协调者清理该候选目录。

## 交接后勘误

上文 MySQL 自检命令抄录时漏列了公有读取、曲线组和表计三个测试文件。开发执行轨迹显示实际运行以下五个文件，退出 0，8 项通过。

```shell
uv run --offline --no-sync pytest -q -x -p no:cacheprovider --basetemp ../.git/pytest-mysql tests_mysql/test_energy_pricing_mysql.py tests_mysql/test_energy_registered_ingest_mysql.py tests_mysql/test_energy_public_reads_mysql.py tests_mysql/test_energy_curve_groups_mysql.py tests_mysql/test_energy_meters_mysql.py > ../.git/mysql-tests.log 2>&1
```

独立 Verification 运行原交接列出的两个文件，5 项通过。此处仅补正 Development 命令记录，保留原交接内容和独立复验结论。

## 2026-11-26 本机 dev 采用

以下记录由 Development 根据同会话协调者提交的[采用证据](evidence/r1-dev-adoption.json)补记，证据 SHA-256 为 `18cc286f4649b6e77f7e3ef496a7a3791066c3dd747a2774c81b3fd4aad4423e`。Human Owner 明确批准清单 `77503c569cda5e38ff7eb2ce19bee2e8631b1e0f9c9f87e299ff317ac876fe7e`，授权本机 8000 停写及恢复、3307 备份和按清单迁移、已独立验证补丁的整合，以及 5190 只读回归。页面试录由 Human Owner 执行。上文的正式树与运行状态为采用前的交接记录。

- 协调者先暂停 8000，再核验本机 `127.0.0.1:3307` 的 MySQL 8.4.6 备份和前驱 `7cb6e40f3d19`。初次备份计数漏识别两条带显式列名的 INSERT，修正统计后重新备份并在数据变更前完成核验。备份为 `backend/data/dev-backups/arch-energy-006-r1-adoption.tYYUkw/dev-before-6d2e8c4a1b70.sql`，SHA-256 `e4636eeb4e0b1f06fdee6328144c9e3b3ab123e789596e9ef079ead43df9bd23`。核验项目包括 dump 完成标记、前驱版本、73 张表各自的行数（共 867 行）、3 个触发器定义及文件权限 0600。本次未执行备份恢复演练。
- 按清单清理 9 条已确认的旧项目价格和 3 个无余价的小时头，再迁移至 `6d2e8c4a1b70`。两张固定三价旧表已退役，能耗表剩 9 张，现有 3 个单价项目保留。受保护的观测数据与配置、相关表行数及触发器完成迁移前后核对。
- 已将前述独立验证的补丁整合至正式工作树，核对 32 个路径的前后像一致，未新建 Git commit。8000 已恢复且健康检查通过，5190 已用正式服务完成只读回归。正式源码的 `git diff --check` 通过，后端聚焦检查 72 通过、2 排除，前端聚焦检查 45 通过。
- 5190 的单价页显示 2 张已启用项目卡和 2 个动态历史列，现价未录入，历史为 0 条。实时设备选项、实时快照、过程选项、过程样本、曲线设置、能耗统计选项、曲线配置和公有最新读取均返回 HTTP 200，详见证据中的计数和响应摘要；能耗当前无可访问表计配置及采样，当前只读回归覆盖页面和读取空态。两个旧三价 GET 返回 404，旧 POST 路径从 OpenAPI 移除，三个动态单价匿名 GET 仍返回 401。
- 采用后的浏览器回归没有业务写入。新增水价、页面试录及真实环境的能耗采样／曲线两点实测待 Human Owner，最终验收待明确确认。本段是本机采用与回归记录，此次采用未新增独立 Verification。原隔离候选留存至最终验收。
