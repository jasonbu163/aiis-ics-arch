Task ID: ARCH-BE-016
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-21 验收 ARCH-BE-016 r1，交协调者核对正式源码及证据后定向清理任务临时资源。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 观测与能耗机器接口退役、登记来源可写指标发现
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Updated: 2026-12-21 Asia/Shanghai

# ARCH-BE-016 r1 独立验证

**当前状态为 `owner_accepted`。** 见 [Human Owner 最终验收](#human-owner-最终验收)。以下 QA1、QA2 记录保留各轮交接时的状态和限制。

**QA2 结论为 `qa_passed`。** 2026-12-21，正式工作树已整合 QA1 的 49 项变更，独立副本通过入口、合同及 137 项聚焦回归。无新增阻塞。Human Owner 尚未最终验收 016。下列 QA1 记录描述整合前状态。

**QA1 结论为 `qa_passed`，限隔离源码与正逆补丁。** 批准范围内未发现新增失败。扩展回归有 4 项失败，已在未应用补丁的基线独立复现。正式工作树未整合产品改动，现有服务没有切换。Human Owner 最终验收待定。

## 交接与验证环境

- Verification 角色 retirement_qa1 在 `developer_handoff` 后以独立 fresh context 核对根与最近作用域规则、工作流、双语 README 与 PLAN、[批准规格](spec.md)、[开发记录](tasks.md)、[015 r2 验证基线](../ARCH-BE-015-pw-api-standardization/checklist.md)、候选实现、补丁、测试与开发日志。使用 project-governance、backend-arch、development-team、aiis、code-document-indexer。正式树只创建本清单。
- R 为仓根，D 为 `R/.local/ARCH-BE-016`，Q 为 `D/qa1`，B 为 `platform-world/backend-python`。用 `git rev-parse HEAD` 确认 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`。用 `shasum -a 256` 确认 spec 与 tasks 分别为 `358f4c787b6fbb6723cb64c38dafb094fc44e6e01b2d6617fe8151b955c1bd5b`、`1b83c0d18014a05d052ae3f85ac26e692e85f848570cebaab9a29473a90fdd9b`，候选补丁为 `891e9de93c1479551e3a9ab04748d6943e839c2a4b22e9982f90ac7ef03be17c`，rollback.patch、sha.json、openapi.json 与开发记录逐项一致。
- Darwin arm64、uv 0.7.8、CPython 3.13.3、Node 22.19.0、无头 Chrome。Q/base 和 Q/rebuilt 均从 D/base 复制，后者应用补丁后验证。复用正式 B/.venv，对应项目 uv.lock。U 指 `uv run --offline --frozen --no-sync --env-file .env.example python`，工作目录为对应副本的 B。设置 TESTING=True、SCHEDULING_ADOPTED=True、MYSQL_HOST=127.0.0.1、MYSQL_PORT=1，临时目录、日志与缓存归 Q，历史夹具指向 D/historical/backend、ARCH_BE005_REPOSITORY 指向 R。只使用合成数据、内存 SQLite 和进程内 ASGI，未读取真实 env 或 profile。

## 验收结论

| 验收项 | 独立检查结果 |
| --- | --- |
| AC1 通过 | 两次独立创建完整应用并比较路由表，含隐藏项的方法与路径记录 291 → 287，恰好撤下 5 个公开操作和 1 个隐藏 POST、增加 2 个 GET。OpenAPI 原有 236 个保留操作对象完全相同，机器 Bearer 已移除。Chrome 逐项匹配分组、方法、路径，操作 241 → 238，Integration 52 → 49，非空组 56 → 54。仅撤下 Equipment 和 Monitor 的 Observation Integration 组，私有组仍在。展开两条新 GET，参数齐全、无授权锁，Schema 显式 `security: []`。三种凭据分别重复请求原 6 条路由，两条定义与实时、历史入口为 404，两条能耗 POST 为 405，无重定向、写入或回执重放。两个能耗 GET 的可见性和数据保留。 |
| AC2 通过 | 两域同名与跨域、大小写、无 producer、禁用、删除、不同凭据、参数缺失、重复、未知、目标与标识非法、空集合、冲突和存储异常均按合同处理。逐项比对字段、空单位、目标与组绑定、错误归组、停用槽、合并表计目录、组与表计精确匹配、停用采样组和禁用指标。监听 SQLAlchemy 查询为只读，无 FOR UPDATE、首次使用标记、脏对象或新增记录。独立探针补测中英文、大小写、重音及非 BMP 键的 UTF-8 字节排序，非法参数优先于目标故障，分别得到 422 与 503。 |
| AC3 通过 | 按发现结果生成实时、历史及多表能耗请求并回查。覆盖数字零、布尔假、空串、三种计量模式、区间边界必填与非区间禁填、配置变更后拒绝新写、等价重试、冲突、旧快照与历史曲线、登记身份碰撞、私有权限和 PLC 服务令牌 401/403。旧机器专属写入测试已按退役语义调整，保留旧样本夹具及授权读取断言。共享 `ingest_v2._previous` 仍由两个登记服务调用，写锁与事务路径保留。 |
| AC4 通过 | 49 项变动均在允许范围内，42 修改、6 新增、1 删除。正向应用后与 D/src 相同，逆向恢复后与 D/base 相同，忽略 Python 与 pytest 缓存。正式树 49 项前像及 015 交付清单 121 项哈希均匹配，重叠 18 项。合同快照、合成例、双语迁移说明、历史标记和代码索引均已核对。015 仍为 qa_passed，依规格保留补丁和独立副本，不触碰 8000、5190。 |

## 命令与结果

1. 正式树 `git apply --check --whitespace=error "$D/candidate.patch"` 退出 0。首次副本命令仍受外层 Git 工作树影响，未应用补丁，diff 退出 1。以 `GIT_CEILING_DIRECTORIES=$Q` 限定副本，在 Q/rebuilt 执行 `git apply --no-index --whitespace=error "$D/candidate.patch"`、`git apply --no-index "$D/rollback.patch"`、再次正向应用，逐次 `diff -qr -x __pycache__ -x .pytest_cache` 与预期树对照，均退出 0。用 Python hashlib 复核两份清单。
2. `U -m compileall -q app tests tests_mysql` 退出 0。P 指 `U -m pytest --noconftest -p no:cacheprovider -q --tb=short`。在 Q/rebuilt 执行 `P tests/test_{machine_api_retirement,observation_write_sources,energy_registered_ingest,equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,observation_retirement,openapi_router_tags,generic_task_revision_guards,acquisition_consumption_contract,equipment_observation_domain,observation_receipt_separation,energy_curve_groups,energy_meters,energy_sampling_groups,role_api_authorization,energy_task_usage}.py`，退出 1，202 通过、4 失败、1 条 SQLite datetime adapter 弃用警告，见 Q/run.log。
3. 在 Q/base 执行 `P tests/test_{acquisition_consumption_contract,observation_retirement,observation_receipt_separation}.py -k 'single_forward_only_revision_with_precise_retirement_allowlist or old_operations_absent_from_routes_openapi_and_metadata or single_forward_successor or single_linear_observation_migration_and_guard'`，退出 1，4 项同名断言均复现，见 Q/base.log。3 项仍要求全库迁移头为 `9e0c5d41b7a2`，实际为 `c716ab3d90ef`。另 1 项 metadata 仍要求 `energy_prices`、`energy_price_hours`。未修改断言或迁移。
4. 候选聚焦 `P tests/test_{machine_api_retirement,observation_write_sources,energy_registered_ingest,equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,acquisition_consumption_contract}.py -k 'not single_forward_successor'` 退出 0，82 通过、1 排除、同一警告。与扩展集重合，不叠加。另用 `U -` 在内存夹具执行 AC2 排序、每个参数的空值、超长、换行、前置空格、控制符、格式字符、目标不可用以及 AC3 多语言指标写入、等价时区重试、非区间禁填探针，退出 0。
5. 两副本用 `U -` 调用 `create_app(testing=True)`、`app.openapi()`、TestClient 获取 /docs，导出两份路由、Schema 与 HTML。两份 Schema 分别与 D 中相应 JSON 完全相同。用 `TMPDIR=$Q/tmp node` 运行独立 Playwright Chrome 校验，拦截文档与 Schema 请求，仅加载 Swagger UI 静态资源。首次沙箱启动失败，获准重跑后两次分组选择器与页面结构不匹配，改按标签与操作的 DOM 顺序核对，最终退出 0。
6. `U -` 比对两份 openapi-be016-r1.json 的全部路径、组件和引用，验证 GET 示例响应模型及 POST 登记规范化。检查 27 份 Markdown 改动的围栏、行尾空白和新增行 76 处相对路径。首次检查把 diff 前缀误算为新增空行的尾空白，排除前缀后全部通过，退出 0。

## 限制、交接与资源

未运行受保护的 MySQL 套件，仅编译与静态审阅。SQLite 不能证明真实 MySQL 锁竞争、迁移或故障恢复。未操作真实库、Docker、PLC、外部客户端、现有服务或部署。旧客户端切换时将直接中断，须先核清在途回执、分域登记、刷新目录并重建请求，禁止跨合同重放。

隔离 QA 无阻塞。正式整合须先保护 015 手测与验收基线，复查重叠前像、并行变更和自动重载影响，再核对整合后的文件、实际入口及回归。当前目标服务尚未采用 016。交 Human Owner 决定最终验收，未授予发布、切换或回退授权。

已关闭验证使用的 Chrome、ASGI 客户端和内存 SQLite，未创建常驻服务。保留 `.local/ARCH-BE-016/qa1/` 下的基线与重建副本、日志、浏览器输入、路由清单及缓存供复核。D 下原始交接件和正逆补丁保持原样。待正式整合、验收及必要证据持久化后，由协调者核对依赖并定向清退。

## QA2 正式源码整合复核

2026-12-21（Asia/Shanghai），Verification 角色 be016_formal_qa 在[正式整合交接](tasks.md)后以全新上下文复核同一 [r1 规格](spec.md)。适用的根与最近作用域规则、STD 工作流、角色和技能同 QA1。正式树只更新本清单。R、D、B 沿用上文，Q2 为 `D/qa2`。以下检查除注明的探针初试外均退出 0。

### AC4 交接、整合与回退

1. 仓根 `git rev-parse HEAD` 仍为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，交付位于未提交工作树。`shasum -a 256` 核对 spec 与 QA1 相同，本轮 tasks 为 `95b2b91c5576e17928754c7f0bb7b7af30deb73a8285f322aa0da8f208716a08`，更新前 checklist 为 `3b2949766913f28dd105d815264c6bf230c554ae6d0bb247650837bb053a0ca4`。候选、逆向补丁、sha.json 和 openapi.json 均与开发交接及 QA1 一致。
2. 复核 [015 r2 终验](../ARCH-BE-015-pw-api-standardization/checklist.md#human-owner-最终验收)和 `D/accepted-015`。使用 `python3 -B -` 与 hashlib 核对 015 两份清单、原补丁摘要及 3 个公开配置示例的前后衔接。121 项中重叠 18 项的 015 验收后像均等于 016 前像。另 103 项有 101 项相同，只有 SMA 双语 USER_GUIDE 与清单不同，和 015 终验记录相符，均未纳入 016。
3. `git apply --numstat` 核对正逆补丁的路径集合。按 D/sha.json 比较 D/base、qa1/base、src、qa1/rebuilt 与正式树，42 修改、6 新增、1 删除全部符合允许范围及预期前后像。正式树按清单执行 `git diff --check`、`git apply --reverse --check --whitespace=error "$D/candidate.patch"` 和 `git apply --check --whitespace=error "$D/rollback.patch"`，均只读，未实施回退。复核 CODE_INDEX、27 份变更 Markdown 的围栏、增行空白和 76 个相对链接目标，均通过。原有 96 份 HTTP 合同 JSON 与基线相同。
4. 从正式树 `git ls-files -co --exclude-standard -- platform-world/backend-python contracts` 的现存文件独立复制到 Q2/tree，逐字节复核后端 660 项及合同 160 项。与 QA1 重建树相比，仅 015 已验收的 3 个公开配置示例有差异。未复制真实配置、数据库或依赖。复核了 D/integration/final.log 中的 202 通过、4 排除，以及 QA1 基线和候选的 4 个同名既有失败。

### AC1–AC3 正式入口、合同及回归

在 Q2/tree 的 B 下使用 Darwin arm64、uv 0.7.8、CPython 3.13.3。U 同上，复用正式 B/.venv 和锁文件，APP_NAME=BE016，TESTING=True，SCHEDULING_ADOPTED=True，MYSQL_HOST=127.0.0.1，MYSQL_PORT=1。历史夹具和冻结 Git 源同 QA1，缓存、临时目录及日志指向 Q2。数据仅用内存 SQLite 和进程内 ASGI。

- **AC1 通过。** `U -m compileall -q app tests tests_mysql run.py main.py core` 通过。核对 run.py 的 reload 入口 main:app，分别用 `U -` 导入 main.app 与调用 create_app(testing=True)。两次 TestClient 的 /docs HTML、完整 OpenAPI 和含隐藏项的 287 条路由均与 QA1 相同。180 路径、238 个公开操作、49 个 Integration 操作、54 个非空组，原有 236 个保留操作对象不变。比对 015 的 current-guards.json，6 条旧操作撤下，2 条新 GET 仅依赖 get_db，277 条保留操作的具名处理函数、依赖与权限参数均匹配。浏览器渲染沿用相同输入的 QA1 证据。
- **AC2、AC3 通过。** `U -m pytest --noconftest -p no:cacheprovider -q --tb=short tests/test_{machine_api_retirement,observation_write_sources,energy_registered_ingest,equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,openapi_router_tags,generic_task_revision_guards,acquisition_consumption_contract,role_api_authorization}.py -k 'not single_forward_successor'` 得到 137 通过、1 排除、1 条 SQLite datetime adapter 弃用警告。排除项属于 QA1 已复现的迁移头断言。覆盖旧地址与多凭据、两域登记和只读筛选、登记写入回查及重放冲突、保留读取、PLC 与角色授权。未将重合测试累计。
- **合同通过。** 用 `U -` 将两份 openapi-be016-r1.json 的路径、组件及引用与运行时对照，观测 6 路径、8 个模型，能耗 2 路径、4 个模型。两份 example-be016-r1.json 的必填查询参数、显式空 security、响应模型及登记 POST 规范化通过。初试在创建应用前导入业务模型，完整 Schema 比较退出 1，定位到既有 MetricPatch.valueType 的 3 个枚举值顺序差异。另一次探针按函数取 HTTPBearer 实例的 __qualname__ 退出 1。按正式入口装配，按 015 清单口径比对具名函数后均通过。完整 Schema 比较保留所有安全声明，未过滤差异。

### QA2 限制与交接

正式源码已整合，独立验证限合成环境。QA2 未访问用户服务、真实配置或数据库，未启动端口、运行 MySQL 套件、迁移、部署或切换服务。开发交接中 8000 的观察由协调者提供，目标可用性以实际配置和手测为准。旧机器客户端将直接中断，同域启用来源可见相同可写定义。切换前须核清回执、分别登记、刷新目录并重建请求，禁止跨合同重放。交 Human Owner 手测与最终验收。

已释放进程内客户端和内存数据，未清退文件。保留 `.local/ARCH-BE-016/qa2/` 下正式树副本、缓存及诊断和验证日志（focus.log、formal2.log、entry.log 等）供复核。既有 D 交接件和 QA1 资料保留。待 016 终验、必要证据持久化并确认无依赖后，由协调者定向清退。

## Human Owner 最终验收

**2026-12-21（Asia/Shanghai），Human Owner 明确验收 ARCH-BE-016 r1。** 协调者转达原文「验收通过 ARCH-BE-016 r1，清理临时资源。接下来推进 C# 后端。」本次终验仅覆盖 [016 r1](spec.md) 的正式源码、合同及验证范围，包括退役五个公开机器操作与一个隐藏 POST、新增两个免 Token 指标查询，以及保留登记写入和既有读取。后续 C# 后端工作单独推进。

- 协调者转达的本机 8000 只读手测结果为观测实时、历史分别返回 35、24 项可写指标，三块电表均返回累计电量 `totalEnergy`，能耗历史样本新旧 GET 返回的 9 条记录一致。跨域或未登记来源返回 403，异常参数返回 422，未登录访问私有登记接口返回 401，旧定义 GET 返回 404。
- 协调者转达的隔离扩展复跑为 202 项通过、4 项已知基线失败。真实环境未做写入或外部联调。本次仅登记终验，未重跑业务测试。QA1、QA2 的证据与限制继续适用，生产部署和外部客户端切换另行确认。
- 协调者在确认正式源码、必要证据已持久化及资源无依赖后，按用户指示定向清理 `.local/ARCH-BE-016/`。本次登记未执行清理。
