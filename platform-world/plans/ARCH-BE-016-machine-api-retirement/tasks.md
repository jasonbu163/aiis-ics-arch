Task ID: ARCH-BE-016
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: ARCH-BE-016 r1 已整合至正式工作树，交全新上下文 Verification 复核正式整合。

# 观测与能耗机器接口退役 · 开发记录

## 起点与交付位置

2026-12-19，依据 [已批准 r1](spec.md)，SHA-256 为 `358f4c787b6fbb6723cb64c38dafb094fc44e6e01b2d6617fe8151b955c1bd5b`。正式工作树 HEAD 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，已有在途改动。Development 角色 retirement_dev 负责隔离、后端、自检和交接，retirement_tests 负责测试，retirement_docs 负责文档与合同。

仓根 `D=.local/ARCH-BE-016`，`D/base` 是正式树的后端、合同和相关文档起点，`D/src` 是唯一产品候选。以 `git ls-files -co --exclude-standard` 取当前文件，未复制真实 env、数据、运行日志、依赖目录或其他任务隔离树。两副本内任务文档只是起点副本，本任务 3MD 以正式树为准。隔离候选没有整合或部署。015 r2 尚在手测，正式 8000 自动重载且涉及重叠文件。按 AC4 保留补丁，不触发换版，不改 5190。正式树的 015 交付清单 121 项均仍与其候选 SHA 相同，其中 18 项与本次重叠。

## 实施

- 撤下两条机器定义 GET、设备和过程两条 POST、能耗样本 POST 及其隐藏别名，移除专属认证与 OpenAPI。旧能耗样本 GET 两个地址保持。旧 profile 仍参与身份碰撞与读范围检查。共享回执查询保留。
- 观测及能耗定义 GET 各读取本域启用登记，按目标绑定或合并表计目录筛选，按键稳定排列，仅投影合同字段；不加写锁，不返回槽位。严格校验参数，未知、重复或非法参数返回 422。令牌不扩大范围。来源标识可复制，限受控内网，同域登记共享可写定义。
- 保留登记 POST、历史记录、授权读取、PLC 与用户认证。外部旧生产者无法继续调用，切换前须核清在途回执并重建登记请求，禁止跨合同盲目重放。历史合同保留，活动入口、迁移说明、合成例和两个后继快照已纳入候选。
- 变更共 49 文件，42 修改、6 新增、1 撤下。以下花括号列举实际路径。B 指 `platform-world/backend-python`，M 指 `B/app/equipment_observation`，C 指 `contracts/published/http-api`，双语指 `.md` 和 `.zh-CN.md`。

| 范围 | 文件 |
| --- | --- |
| 8 个实现文件 | M 下 `api/{routes,write_source_contract}.py`、`profile.py`、`services/{energy_write_sources,ingest_v2,write_sources}.py`，新增 `services/async_metric_definitions.py`，撤下 `machine_openapi.py` |
| 10 个测试文件 | B 下 `tests/test_{energy_public_reads,equipment_observation_r10,equipment_observation_r10_flow,generic_task_revision_guards,machine_api_retirement,observation_retirement,openapi_router_tags}.py`、`tests_mysql/test_{energy_public_reads,energy_registered_ingest,observation_receipt_separation}_mysql.py` |
| 27 个文档 | 根 `CODE_INDEX.md`，根、contracts、B、M 的双语 README，C 下 `{energy-meters-v1,energy-public-reads-v1,energy-registered-ingest,energy-registered-ingest-v1,equipment-observation-v2,observation-write-sources-v1}` 双语 README，双语 `docs/equipment-status-process-monitoring{,-guide}`、`platform-world/docs/energy-management-guide` |
| 4 个合同产物 | C 下 `{observation-write-sources-v1,energy-registered-ingest}/{openapi,example}-be016-r1.json` |

## Development 自检

在 D/src 的 B 下使用 `uv run --offline --frozen --no-sync python`（下记 U），复用原 B 的 uv 项目解释器，UV_CACHE_DIR、TMPDIR、编译缓存归 D。仅进程注入合成配置，TESTING=True、SCHEDULING_ADOPTED=True、MYSQL_HOST=127.0.0.1、MYSQL_PORT=1，测试使用 ASGI 与内存 SQLite。首次仅设 TESTING 等缺少必填设置，补齐合成值后正常。无真实库、DDL、Docker、设备、外部系统操作。

1. `U -m compileall -q app tests tests_mysql` 退出 0。用 `create_app(testing=True).openapi()` 分别导出 `D/base-openapi.json`、`D/openapi.json`，退出 0。对照方法、地址及操作对象，旧 241 项移除 5 项，236 项逐项相同，新增 2 项，现有 180 条路径、238 项操作（含 49 项 Integration）、54 组。用 TestClient 导出 /docs，`cd "$D" && TMPDIR=$PWD/tmp node dev-ui.cjs` 以独立 Chrome 拦截本地文档与 Schema 请求，逐项对照渲染的分组、地址和两个新 GET 的 sourceKey 及无锁状态。沙箱启动受限，获准后复跑退出 0。未连接 8000。
2. C2 历史夹具由 `git archive fd99922^ backend/app/module_{contract,preflight,registry}.py backend/common/exceptions.py backend/core/registrar.py backend/app/system/{manifest.py,crud/async_projection_mapping.py}` 提取到 D/historical。配置 ARCH_ACQ002_HISTORICAL_BACKEND 为其 backend 子目录。首次基线 C2 用隔离子目录作 ARCH_BE005_REPOSITORY，历史路径未定位，改为正式仓根读取冻结 Git 源后基线单项退出 0。
3. 测试前缀为 `U -m pytest --noconftest -p no:cacheprovider -q --tb=short`。选择 `tests/test_{machine_api_retirement,observation_write_sources,energy_registered_ingest,equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,observation_retirement,openapi_router_tags,generic_task_revision_guards,acquisition_consumption_contract,equipment_observation_domain,observation_receipt_separation,energy_curve_groups,energy_meters,energy_sampling_groups,role_api_authorization,energy_task_usage}.py`。开发中扩展跑退出 1，201 通过、4 个失败均在 base 同文件复现。三条全库迁移头断言期望 9e0c5d41b7a2，当前 c716ab3d90ef；旧 metadata 断言仍要求 energy_prices 和 energy_price_hours。未改写这些断言。中间的共享回归也复现其中两个迁移失败。C2 已通过。
4. 新增登记实时快照重放及保留 GET 的多凭据检查后，用上列测试组附加 `-k 'not single_forward_only_revision_with_precise_retirement_allowlist and not old_operations_absent_from_routes_openapi_and_metadata and not single_forward_successor and not single_linear_observation_migration_and_guard'`，冻结候选退出 0，202 通过、4 排除、1 条 SQLite datetime adapter 弃用警告，见 D/logs/frozen.log。聚焦 `tests/test_{energy_public_reads,machine_api_retirement,acquisition_consumption_contract}.py -k 'not single_forward_successor'` 退出 0，12 通过、1 排除。覆盖三类凭据两轮旧路由、无写入、重复及未知参数、登记边界、无锁发现、登记写入回查、跨域、历史、配置变化、冲突重试、PLC 服务认证。不同测试集有重合，不相加。
5. `cd "$D/src" && python3 -B ../docwork/snap.py && TESTING=True MYSQL_PORT=1 ../../../platform-world/backend-python/.venv/bin/python -B ../docwork/check.py` 退出 0。对照当前 Schema 重建两份快照，检查变动行链接、围栏、空白及合成 GET 响应模型、POST 规范化，未发现新坏链。首次缺设置后使用公开 .env.example 注入进程。结构索引移除机器专用文件引用后再次通过。
6. 未跑受保护的 MySQL 实例测试，仅编译和静态检查。r8 专用历史 fixture 继续限前驱环境，旧回执分离 fixture 仍需历史快照与相应前驱私有查询。未验证真实客户端切换、运行中的用户服务或生产可用性。

## 精确交接与临时资源

正式仓根运行 `python3 .local/ARCH-BE-016/pack.py`、`git apply --check --whitespace=error .local/ARCH-BE-016/candidate.patch`、`python3 .local/ARCH-BE-016/verify.py` 均退出 0。逐项核对源树起点、正式树和候选字节。在 D/tmp 独占副本实际应用并逆向恢复 49 项，前后 SHA 完全一致。未向正式树应用产品补丁。

| D 下交接件 | SHA-256 |
| --- | --- |
| candidate.patch | `891e9de93c1479551e3a9ab04748d6943e839c2a4b22e9982f90ac7ef03be17c` |
| rollback.patch | `3dc90be8ba60a7e5458fac946b1a72bee786af771c80ce98b56dad4727829ef8` |
| sha.json | `287df9699700311758cb927c486f4b36c4f6fe1a68c3a86756e9030e514311dc` |
| openapi.json | `51869b337672c5c9bebc76ef18c86caa16477109b57eef4a07ab3c8ccfb2e3eb` |

请 Verification 对照已批准 r1、D/base、D/src、补丁和 SHA 独立检查。待 015 手测基线可安全解除保护且能避免未经授权的服务切换，协调者应重新核对 49 项前像及并行改动，在正式树整合并核验后像、实际启动入口和回归。冲突或范围变化时暂停，不覆盖在途工作。回退只针对本次差异，正式回退需单独授权。

已释放 Chrome、ASGI 客户端、内存 SQLite 和补丁往返副本。无独立服务、Docker、分支或 worktree。保留 D 下 base、src、正逆补丁、SHA、OpenAPI、历史夹具、docwork、testwork、浏览器检查程序、日志及缓存供 QA、正式整合与复核。协调者另在 D 管理 notifier、guide。正式整合、验收及必要证据持久化后由协调者核对依赖再定向清退。

## 2026-12-21 正式整合 · developer_handoff

Human Owner 指示「这三项都正常，验收通过 ARCH-BE-015 r2。继续整合 016，然后告诉我怎么手测。」已确认 [015 r2](../ARCH-BE-015-pw-api-standardization/checklist.md) 为 owner_accepted。前述隔离记录保留为 QA1 历史。交接对象为同一 HEAD 上未提交的正式工作树，上表 49 个文件及本 tasks.md。规格、QA1 原 tasks、正逆补丁、清单及 Schema 经 shasum -a 256 比对与 QA1 一致。

1. I 指 D/integration。仓根执行 `python3 $I/check.py 0` 核对清单及候选。D/accepted-015 的 sha.json 叠加 comments/sha.json 后 121 项中 18 项重叠全部符合前像，非重叠仅两份 SMA USER_GUIDE 有已知后续修改，未触碰。依次执行 `git apply --check --whitespace=error $D/candidate.patch`、`git apply --whitespace=error $D/candidate.patch`、`python3 $I/check.py 1`、`git apply --check --whitespace=error $D/rollback.patch`，均退出 0。49 项后像一致，未执行回退。
2. `bash $I/run.sh` 从正式树复制候选对应后端文件与完整 contracts 到 I/tree。初次复制检查遇到 015 的三个公开配置示例差异，按已验收清单核对并采用正式版。首次 Schema 比较退出 1，仅 info.title 不同。首轮回归因未复制旧合同报 9 个 FileNotFoundError，193 通过，退出 1。补齐合同并对齐 APP_NAME=BE016 后使用上文 U 加 --env-file .env.example，沿用合成配置、历史夹具及上述第 4 项相同的 17 文件和排除表达式。compileall、create_app(testing=True) 完整 OpenAPI JSON 对比及 pytest 均退出 0，180 路径，202 通过、4 个已知基线排除、1 条 SQLite 弃用警告，见 I/final.log。
3. 正式 B/run.py 以 reload=True 加载 main:app，由 core.registrar.create_app 创建。协调者报告用户 8000 自然重载后 /docs 200，Schema paths 和 components 与候选一致，仅标题和描述有环境差异，旧两定义 GET 404、新两 GET 缺参 422。未手动停启、发真实 POST、访问真实配置或数据库、部署或复测 MySQL。旧客户端中断及同域披露风险仍适用。请独立复核整合，待 Owner 验收。

复验进程已退出，内存数据已释放。I 下脚本、正式树副本、缓存与日志随 D 保留至正式验收及证据持久化后由协调者定向清退。
