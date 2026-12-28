Task ID: ARCH-PW-022
Revision: r5
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收 ARCH-PW-022 r5，交根协调者按原授权核实归属、定向清退并复查
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端统一业务库配置与运行校验
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-020, ARCH-PW-021, ARCH-BE-015, ARCH-PW-026 r1

# ARCH-PW-022 r5 独立验证

2026-12-28（上海时间），独立 Verification 在新上下文复核[获批范围](spec.md#r5-review)和[开发交接](tasks.md)。**r5 独立验证结论为 `qa_passed`。** r5 只变更 AC07 C 的验收路径。原 `mysql:3306` 直连预检遭 MySQL 1130 拒绝，旧镜像 `58d6ee08c254…` 未启动应用。B-R4-QA1-001 仍是 r4 的阻塞记录，直连可用性仍未证实。r5 无阻塞或返工。

## 复核基准

- Darwin arm64，按 project-governance 与 docker-project-ops 核对任务分工、候选、连接路径及资源边界。仓根 `git rev-parse HEAD` 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。正式工作树已整合，未提交。两个任务目录均未跟踪，按文件实值核对。写入前 `shasum -a 256` 核得 022 的 spec、tasks、原清单依次为 `89b96fbafe6f0765e5223aabff78d8ee69ddceeb8be46ce4043a025d68e50549`、`89a1268a0eab07859b25ed9df6b47c0f43c88fc93ecda31d32536c9774dc2a4b`、`014517ed234febe2fd1ab9b77660a2d4da077e41b17a5ecbcde94e2dcee63704`。[026 终验清单](../ARCH-PW-026-mac-prod-database-only/checklist.md) 为 `3f9aa453c0af98aed3a2227f7fe6d075e65ce6ce8218fd192cd38067de78a532`，其规格、交接摘要与该清单一致。
- 用 `git ls-files -zc --others --exclude-standard` 和 `python3 -IB -` 在内存重算公开文件摘要。Python 659、部署 100、TS 300，合计 1,059 项，按 QA3 的排序 JSON 算得 `5a38fba07f14b765f3893bdc4730be1838bb4290b7dc947eebf0620ee45686dd`，与 026 实测输入一致。022 原两份输入清单摘要均与 QA1 一致。对原 A 有 49 项变化，对原 B/C 有 48 项变化，各另有 7 删 1 增。保留各轮证据边界，不合并为同版 12/12。
- `git diff`、`git diff --check` 及公开源码核对覆盖引擎和两层 Prod Compose。1130 在拒绝码集合中，叠加文件清除 extra_hosts 并指定双网络，Mac 主机和端口见公开应用示例。上述命令均退出 0。本轮仅复核记录、公开输入及既有脱敏证明，未执行测试、构建、登录、Docker 或数据库操作，未读取真实配置和私有目录。

## 验收结果

| 条目 | 采信的证据与适用范围 |
| --- | --- |
| AC01–04 | 通过。沿用下方 QA1 审计表与 QA2、QA3 差异记录。覆盖 18 项主连接配置、manifest、读写与回滚、业务约束、显式维护、动作权限和范围拒绝。保留模拟入口、离线及抽查限制。 |
| AC05 | 通过。QA2 的 73 项、双驱动 16 轮和 HTTP 7 轮支持关闭 F-R4-QA1-001。修正日志分类未改变来源授权。 |
| AC06 | 通过。沿用模板、旧授权迁移、恢复和升级隔离的静态与合成证据。保留扩大集 512 通过、6 项基线同因失败、2 跳过及部署模拟 1 跳过，未做 Windows/Linux 实机升级。 |
| AC07 A | 通过。复核原 A 的 A-browser、A-seed、A-check 及启停清单。独立 admin 会话四页有样本和业务响应，合成上报、匿名管理 401、重启后读回成立，时间指纹均为 `7e42a72903fabfc8`。同一 MySQL 未发布端口。仅限返工前 Dev 演练，不覆盖 PW-023 以后的生成流程。 |
| AC07 B/C | 通过。原 B 无法单独恢复同窗样本。采信 026 已终验的串行 B/C 及下方 QA3。源码 B 走 `127.0.0.1:3307`，Mac Docker Desktop 手工 Python + TS Prod C 用两层 Compose、镜像 `33bbfba64120…`，经 `host.docker.internal:3307` 到同一登记 bind 库。核过实例、业务库、精确来源、授权和时差。仅 Nginx 发布回环 18081。 |

026 两端分别登录 admin，按相同筛选和上海时间窗只读对照。每端过程监控、设备状态、能耗统计、采集数据首轮必要 GET 分别为 3、3、17、2 次，合计 25 次。对应键、值、时间匹配 56、11、47、13 份，共 127 份。逐页界面依据见 026 AC5。页面只核代表值，能耗按集合比对，未证明逐项显示映射。原账号具写权，未做全库写审计。026 原样本摘要和运行产物已清退，无法复算或重验。原库恢复停机依当时记录，未永久部署，本轮未核实时可用性。

## r5 Human Owner 最终验收

2026-12-28（上海时间），Human Owner 在独立验证后明确选择「ARCH-PW-022 r5 终验通过，按原授权清退」。据此登记 `owner_accepted`。终验涵盖上述 AC01–06、原 Dev A 演练和 026 的 Mac 源码 B 与手工 Prod C 宿主入口只读对照。各轮候选和证据限制保持不变，不延伸至原直连路径、新装生产环境或其他平台。

## r5 交接与资源

**2026-12-28 终验后，根协调者回执。** QA 仅登记，未执行清退。根协调者按登记、UUID、目录身份、容器与网络 ID、标签及摘要核对，定向删除 `desktop-linux` 下 A 项目 `pw32a0f8d0d457db` 的 3 个停机容器、2 个网络、4 个专属卷、6 个 Dev 镜像标签，以及旧 C 标签 `pw022mac40f45cbd-backend:r4` 和 4 条对应 Buildx 记录。确认无其他挂载引用后，在站点锁下移除 A 独立 bind 和临时站点，再清退 `.local/ARCH-PW-022/` 内候选、凭据、日志及证明副本。验收证据保留在本清单和 026 终验记录。计时记录由根协调者结束时清退。

根协调者复查 Docker 项目及清单资源均无残留，5191、8000、18081 无占用。清退前后两原库容器的身份、启停时间、重启计数、挂载、卷、网络及端口映射均未变，原 bind 库保持运行，旧命名卷库仍停机。收尾全程未连库或补测。

---

以下保留 r4 历史。原结论为 `qa_blocked`，原交接为「QA3 → 协调者与 Human Owner。026 已证实 Mac 手工 Prod 经宿主入口的四页对照。r4 指定的 mysql:3306 直连仍受 B-R4-QA1-001 阻塞。待决定是否保留该路径，未进入终验」。

# QA1 · ARCH-PW-022 r4 独立验证

**结论为 `qa_failed`。** 主库两个驱动都把 MySQL 拒绝客户端来源的错误 1130 记录成普通查询错误，违反 AC05。另有 AC07 C 组 4 项 `qa_blocked`。修正日志分类不会消除数据库拒绝。Human Owner 最终验收待定。

## 核定候选

2026-12-27，Verification 在独立上下文接收正式 [Development 交接](tasks.md)，以 [r4 已批准范围](spec.md#r4-review) 为准，历史稿不参与判定。核对根及触达目录的工程规则、README 和 PLAN、任务三文件分工、正式树差异和测试输出。按项目治理、后端架构、打包、维护脚本和代码索引规则复核。仅写本清单。

- 仓根 `git rev-parse HEAD` 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，正式树已整合，未提交。任务目录 `shasum -a 256 spec.md tasks.md` 依次为 `b9b2ee4baeaa0bfea3ef058d6af7932b65f9662edae3b780a9276c570cef3ec2`、`987ee668b943169bc7c5aa31b9d860161473c1316f6f2939dfda33d70603857d`。
- `git diff --binary -- CODE_INDEX.md platform-world/backend-python platform-world/deployment platform-world/docs docs/acquisition-data-guide.md docs/acquisition-data-guide.zh-CN.md | shasum -a 256` 为 `0666431b4d46831cd1ff6b3168dc8ee14360596fb618477c90230b7d3be58b84`。同范围 `git diff --name-only` 113 项，`git diff --check` 退出 0。含排班两文件删除和索引同步。未计入四个协调索引与任务文档。

## Acceptance Audit

| 验收项 | QA1 结果 | 证据与限制 |
| --- | --- | --- |
| AC01 | 通过，离线 | 18 项示例装配，模拟两种监听地址均进入 main:app，root 引擎为 None，测试库隔离，另三种连接可解析。禁用三个 manifest 后对应路由和动作消失。健康检查及启动警示的 28 个方法与路径和双语清单一致。冻结入口按代码复核，未运行原生包。 |
| AC02 | 通过，离线与 A/B 证据 | 复核排班、观测、来源登记、表计和采集读写路径。模拟表计、指标、班组提交一次及失败回滚，抽测任务、维保。质量回归采信 Development 隔离结果。实际页面见 AC07。 |
| AC03 | 通过，离线 | 核对无绑定浏览、v2/v3、登记观测、能源别名、任务证据、消费授权和重复投递。业务来源、代次、目标、租约及事务仍受约束。普通读取走业务时钟，写入保留布局和激活锁，显式维护另核实例与精确版本。未运行实库测试。 |
| AC04 | 通过，离线 | 复测管理员边界、Operator 上限、同域读扩展、动作子集和排班歧义。审阅旧 actions、显式 legacy 和未知键、401/403、范围与档案优先级及坏档案拒绝证据。未读取真实授权。 |
| AC05 | **失败** | 连续两次 options 共 4 条 SQL，无身份、版本或结构探测，空结果正常，缺记录 404。缺表、缺列、断连与常见拒绝分类可区分，但 1130 误报，见 F-R4-QA1-001。 |
| AC06 | 通过，静态与合成 | 核三模板、Dev 覆盖与持久化、Windows 构建和恢复、原版备份、数据库专用配置与旧入口、C# 分支。合成校验省略沿用、显式空数组撤权、旧 actions 展开、业务规则、消费档案和机密保留。核升级隔离、版本配套及回退说明。未做 Windows/Linux 实机或真实站点升级。 |
| AC07 | **8/12 有通过证据，4/12 阻塞** | 仅复核原一轮 Mac 证据。A、B 各四页通过。C 未登录，四页及 B/C 比对未执行。 |

## F-R4-QA1-001 · 来源拒绝被记为查询错误

在 [database/engine.py](../../backend-python/database/engine.py) 的 `failure_reason` 中，拒绝码集合缺少 1130，该异常进入 SQLAlchemyError 的 query 分支。QA 先用两种方言的 `is_disconnect`、`DBAPIError.instance` 复查，再用正式引擎完整事件链复现。两次诊断脚本均退出 0，表示成功取证。

1. 用下述隔离 Python 入口导入 `database.engine`，分别在 `sync_engine` 和 `async_engine.sync_engine` 用 `event.listen(target, 'do_connect', connect)` 注册合成函数。该函数在建立连接前直接抛出 `dialect.dbapi.OperationalError(code, 'fixture-secret')`，不调用驱动连接。
2. 每个码清空捕获数组，以内存收集器替代 `engine.log_event`。同步调用 `sync_engine.connect()`，异步用 `async with async_engine.connect()`，核对包装异常原码、失效标识和当次唯一事件。两种驱动各 6 次，均无夹具敏感串。
3. 两种驱动均为 1130 → `OperationalError`、`connection_invalidated=False`、`backend.database_failed(reason=query)`。期望为 `database_access_denied`。对照 1045/1142 均为 `database_access_denied`，1146 为 `missing_table`，1054 为 `missing_column`，2013 为 `connection`。

交回 Development 修正分类并覆盖该码。[现有回归](../../backend-python/tests/test_pw_path_migration.py) 的 `test_read_sql_failures_and_sanitized_logs` 第 200–206 行在累计 events 中查找原因，前一轮同类事件可掩盖后续漏报。复验须逐轮核对本次事件、脱敏及既有 HTTP/业务码。完成后重新交接候选与差异，由新鲜上下文独立复验，保留 QA1 历史。

## 独立命令和测试复核

- Darwin arm64，项目现有 Python 3.13.3、SQLAlchemy 2.0.48、Node v22.19.0。仓根用后端 `.venv/bin/python -IB` 内联 `compile()` 55 份 Python，`node --check` 9 份 mjs，遍历 41 份改动 Markdown 的 902 处本地链接目标，无缺失，退出 0。锚点用 Development 记录补充。部署 `node --input-type=module` 直接调用 `pythonActions`、`pythonApplication` 和 `parseEnv`，三示例分别 18、65、63 项，无退役或空范围键，继承、撤权、保留和 6 组非法输入断言通过，退出 0。
- 正式 `platform-world/backend-python/` 下 `env -i PATH=/usr/bin:/bin .venv/bin/python -IB -` 内联运行。仅注入 `.env.example` 与 TESTING，禁用 dotenv 文件自动发现和日志落盘，用 Python audit hook 拒绝真实 .env、文件写入、外部连接、子进程及非内存 SQLite。调用 `pytest.main`，参数为 `-p no:logging -p no:cacheprovider -s -q -m no_db --tb=short`。第一次未关闭 pytest 日志插件，写入限制令其退出 3。关闭后 71 通过、1 项质量临时 SQLite 夹具因禁止建目录而报错，退出 1。仅剔除该项后 71 通过，退出 0。未改测试文件。
- 71 项选择器为 `tests/test_role_api_authorization.py`、`tests/test_acquisition_schema_compatibility.py`，以及 `tests/test_pw_path_migration.py` 的 `test_runtime_settings_and_engines`、`test_manifest_and_anonymous_surface`、`test_read_sql_failures_and_sanitized_logs`、`test_manual_transactions`、`test_unbound_task_evidence_and_authenticated_delivery`，另含 `tests/test_plc_facts_v2.py::test_unbound_anonymous_browse_capabilities_and_both_sample_versions`、`tests/test_equipment_observation_r10_flow.py::test_registered_observation_ignores_revision_and_keeps_business_contract`、`tests/test_generic_task_flow.py::test_partial_writes_current_configuration_and_independent_times`、`tests/test_maintenance_records.py::test_three_types_and_field_contract`。
- 审阅 `.local/ARCH-PW-022/backend/` 的 `target/combined` 80 通过、`target/extra` 14 通过，按交接选择器有重叠。部署模拟的 31 通过 1 跳过、10 通过及 19 通过为 Development 报告，QA 未重跑涉及临时文件的套件。
- 逐名核对 `candidate/results` 的 512 通过、6 失败、2 跳过与 `baseline` 的 6 失败。两者均退出 1。采集迁移旧用例期待拒绝 8.0.41，历史业务 runner 要求专用临时路径，价格、回执及观测退役三项仍断言旧迁移 head，实际为 e4122104c101，剩余观测元数据项仍要求两张旧价格表。六项同因，不计为本轮新增缺陷。顶层 `backend/results` 是早期 22 失败记录，未当作最终结果。

## AC07 与 B-R4-QA1-001

证据目录为 `.local/ARCH-PW-022/proof/`。用 `shasum -a 256 A-inputs.json inputs.json` 核得 `2883c1822b8b7de2897f25da4f21157ea637d04396a3d322e41a4180ddaa1aca` 与 `497a67fba5af41e29ce849e3b7945b306cff2ef6414cf3fb9a03b3d0946148d7`。内联 Python 对照正式树 Git 跟踪文件，两清单各 1065 项，B/C 全匹配，A 仅离线测试 test_plc_facts_v2.py 不同。核对公开检查脚本与脱敏结果，未查看私有材料、业务值或原始日志，未重跑现场。

| 页面 | A · Dev | B · 源码 | C · Prod |
| --- | --- | --- | --- |
| 过程监控 | 上下文及历史曲线，1 图 1 图例 | 上下文及历史曲线，6 图 14 图例 | 阻塞 |
| 设备状态 | 任务、最新卡片及值，1 项可见 | 任务、最新卡片及值，11 项可见 | 阻塞 |
| 能耗统计 | 表计、定义、曲线组、样本、汇总，1 图例 | 同五类请求，样本和汇总各 7 次，7 图例 | 阻塞 |
| 采集数据 | 选项及实时行，1 项可见 | 选项及实时行，13 项可见 | 阻塞 |

- `A-browser.json`、`B-browser.json` 两独立会话均为 admin 登录成功，四页的必需请求均 200，业务、可见内容与非空样本检查均成立，错误和被拦写请求均为 0。读回由检查脚本作断言，QA 未接触原值。
- A 的 `A-seed`、`A-check` 均见独立 bind、binlog 关闭、匿名管理 GET 401、温度 3 点、设备任务和卡片、能耗 3 样本与汇总、采集值和时间匹配。仅 seed 记录真实上报，重启前后时间指纹同为 `7e42a72903fabfc8`。四份容器清单显示前后均三容器健康，MySQL 同一容器、无发布端口，最后均退出。
- B 的 `probe-B` 支持登记库、精确来源应用权限和时区预检成功，浏览使用现有样本。C 的 `prod-plan.json`、`prod-image` 仅证明计划与镜像，`probe-C` 为 `OperationalError 1130`，退出 2。生产容器接入外部网络后被 MySQL 拒绝，未启动应用与 Nginx，无登录或四页证据。该探测直接使用 PyMySQL，和 QA 离线复现的应用日志事件分开判定。
- **解除条件**为另获授权后核清并开通所需精确来源及只读复验范围，不开通配。先证明容器侧可连接同一登记实例、库、应用权限及业务时区，再按批准范围登录并核四页的相同筛选、时间窗和已知样本。不得自动重试或沿用本轮授权增加现场操作。尚不能认定生产可用。

## 交接及资源

QA1 签署人为独立 Verification。实现失败返回 Development，环境阻塞交协调者记录，未授予终验、迁移、部署或切换。A/B 已停，C 未运行应用。无新增 QA 临时资源。

按 `restored`、`C-inventory` 与交接，已有库恢复停止、bind 不变、无活跃对端、四端口空闲。已回收部署自检目录、C 探测容器和两组浏览器上下文。保留 `.local/ARCH-PW-022/` 的隔离候选、A 专属 bind、私有材料、离线结果与证据等供返工复验。A 项目 `pw32a0f8d0d457db` 的 3 个已停容器、2 个网络、4 个非 MySQL 卷及 6 个镜像标签见 `A-stopped.json`，C 仅保留 `pw022mac40f45cbd-backend:r4`。待最终验收且证据持久化后由协调者依授权定向清退复核。保护原共库、数据目录、历史卷、外部网络及用户资源。

# QA2 · ARCH-PW-022 r4 第二次独立验证

**2026-12-27，独立 Verification 签署 `qa_blocked`。** AC05 的 F-R4-QA1-001 复验通过并关闭。AC07 的 B-R4-QA1-001 仍阻塞 C 组四页及 B/C 比对。修正前 Mac 记录可支持 A/B 八项历史结果，当前候选未重跑现场。未进入 Human Owner 最终验收。

## 第二次交接与差异审计

- 新鲜上下文核对项目契约、工作流、相关目录文档、[批准的 r4](spec.md#r4-review)、[第二次交接](tasks.md)及 QA1。仅采用历史稿之前的范围。仓根 `git rev-parse HEAD` 与 QA1 相同，正式树已整合，未提交。任务目录 `shasum -a 256 spec.md tasks.md checklist.md` 在本轮写入前依次为 `b9b2ee4baeaa0bfea3ef058d6af7932b65f9662edae3b780a9276c570cef3ec2`、`d2bbfce244f555c94b1f8c5211814c69fa7396a74f063b79f982ea207824b0a8`、`7eef1b570323895c1e0ae878f39cfac92f92ef29479e57d74708aa3a884cfbf7`。首次 tasks 摘要依 QA1 原记录，现文档交接头已更新，直接截断新增章节不能复原旧文件。
- 复跑 QA1 同范围 `git diff --binary`、`--name-only` 与 `git diff --check`，113 项，摘要 `8f3f2ca52756289b28fe9198a0ec238999c71259bc6a6c458c7238569e17e069`，检查退出 0。对 `.local/ARCH-PW-022/backend/rework-before/` 的两份旧源码用 `git show HEAD:<路径>`、`git diff --binary --no-index` 重建差异，内存规范化路径和旧 blob 标识。先确认此法能逐字节生成当前两段，再仅替换这两段，得到 QA1 完整摘要 `0666431b4d46831cd1ff6b3168dc8ee14360596fb618477c90230b7d3be58b84`。两文件与 rework-qa1 测试副本 `cmp` 均退出 0。
- 唯一运行变化是 [engine.py](../../backend-python/database/engine.py) 将 1130 加入拒绝码集合。[回归测试](../../backend-python/tests/test_pw_path_migration.py) 改为逐轮清空事件并断言唯一数据库警告、脱敏及响应，另在两种方言替换 connect 模拟拒绝。其余 111 项一致。正式树内联 `compile()` 55 份 Python，Node v22.19.0 `node --check` 9 份 mjs，41 份 Markdown 本地相对链接文件目标检查无缺失，均退出 0。

## AC05 与 F-R4-QA1-001

在 Darwin arm64、项目 Python 3.13.3、SQLAlchemy 2.0.48 上，正式 `platform-world/backend-python/` 运行 `env -i PATH=/usr/bin:/bin .venv/bin/python -IB -`。仅加载公开 `.env.example` 和 TESTING，关闭其余 dotenv 自动读取和文件日志。Python audit hook 拦截实际环境文件、写文件、子进程、网络和非内存数据库连接。首版额外禁止所有含 .local 的路径，误拦解释器标准库导入，退出 1。去掉该路径判断后保留上述限制。无私有配置、实库、外部服务或浏览器访问。

1. 内联 `pytest.main` 使用 QA1 最终 71 项同参数和选择器，增加 `tests/test_pw_path_migration.py::test_mysql_source_denial_event` 两参数，**73 通过，退出 0**。覆盖连续读无重复探测、空结果、404、逐轮错误日志和响应。复核 Development 的 `rework-qa1/red` 三项原失败与 `combined` 82 通过，两个集合有重叠，不累加。
2. 独立于测试替身，在 `sync_engine` 和 `async_engine.sync_engine` 注册 SQLAlchemy `do_connect`。每次在进入驱动连接前抛出该方言的 OperationalError，带合成敏感标记。保留正式 `handle_error` 与 `log_event`，用 Loguru 内存 JSON 序列化接收器逐轮清空并解析。PyMySQL、aiomysql 各按 1130、2013、1045、1142、1146、1054、9999、1130 顺序执行 8 轮。每轮仅调用一次钩子，原码保留，仅 2013 的连接失效标记为真。每轮恰有一条 WARNING 级 `backend.database_failed`，附加字段仅含事件名和原因。1130、1045、1142 归入 `database_access_denied`，2013 为 connection，1146 为 missing_table，1054 为 missing_column，9999 为 query。16 轮均无标记泄漏。
3. 保留该钩子，用 httpx ASGITransport 经正式 v2 路由、会话和异步引擎调用 `GET /acquisition-data/options`，依次模拟 1130、2013、1146、1054、1045、1142、1130。7 轮均只触发一次连接钩子、一次上述正确分类的数据库事件。另有原有的 `plc_facts_target_not_ready`（query）与请求拒绝事件，不能用模块级 query 判断驱动原因。每轮 HTTP 和 code 均为 503，message 与 errorCode 均为 `plc_facts_v2.not_ready`，data 为 null，日志和响应均无合成标记。第 2、3 步同一内联进程退出 0。

## 其余验收项与阻塞

- **AC01–04、AC06 沿用 QA1 所列范围和限制。** 两轮差异未触及成功路径、业务判断、动作权限、配置或部署。73 项复测覆盖主连接、manifest、权限、人工事务、采集与观测等。部署和需临时文件的用例仅复核原证据。对照 `candidate/results` 与 `baseline`，六个失败名一致，保留 QA1 的历史失败与跳过说明，未声称扩大集全绿。
- **AC07**。内联 Python 校验 `proof/A-inputs.json`、`inputs.json` 摘要与 QA1 一致，各 1065 项。相对第二次候选，B/C 差异为上述两个返工文件，A 另差 `tests/test_plc_facts_v2.py`。替回旧两文件后 B/C 全匹配，A 仅余该离线测试。复核两份浏览器脱敏记录，独立登录成功，四页必要请求均为 200，业务、可见内容、样本均通过，无报错和写请求拦截。A 读回及重启记录与 QA1 一致。**原 8/12 项仅属修正前候选，C 的原镜像也未含修正。**
- `probe-B` 为宿主预检成功，`probe-C` 为容器来源遭 MySQL 1130 拒绝。原镜像构建与直接 PyMySQL 探测均不能证明生产应用可用。C 未启动应用或 Nginx，无登录、过程监控、设备状态、能耗统计、采集数据及同窗样本比对。未补测、未变更授权。
- **B-R4-QA1-001 解除条件**。交协调者与 Human Owner 审阅 PM 最小补测方案。另获明确授权后才可处理精确来源与只读复验，禁止通配。须核对受验源码和镜像与正式候选一致，证明容器侧目标、实例、业务库、精确来源权限及业务时区正确，再独立登录核四页首轮请求、业务和可见样本，与 B 同筛选同时间窗核对。若缺少可比证据需在授权内补齐。新证据交独立 Verification 复核。原一轮批准不自动延续。

## QA2 资源交接

本轮无新增临时资源，未执行清退。按 QA1 和第二次交接保留原已回收清单和保护范围。原库已恢复停止、A 已停、B 已退出、C 探测容器已移除均依脱敏记录，未现场复查。继续保留 `.local/ARCH-PW-022/` 下原快照、A 专属 bind、证明材料及 `backend/{rework-before,rework-qa1,tmp-qa1}` 等，连同前述 A 专属资源和 C 旧镜像供核对。终验且证据持久化后由协调者按授权定向清退，不动 B/C 共库及外部资源。

# QA3 · ARCH-PW-022 r4 补测证据复核

2026-12-28（上海时间），独立 Verification 在新上下文复核[第二次交接](tasks.md)与 [PW-026 r1 的独立验收记录](../ARCH-PW-026-mac-prod-database-only/checklist.md)。**按[已批 r4](spec.md#r4-review) 仍为 `qa_blocked`。** 唯一悬项是 AC07 的 C 组直连。026 已证明 Mac 手工 Prod 经 `host.docker.internal:3307` 复用原库、四页与源码一致，无需重复这套验证。r4 明列 C 经 `mysql:3306`，两条路径到达同一库时，MySQL 看到的客户端来源可以不同。接入同一外部网络不能证明采用了直连路径。未发现新的实现失败，未授予终验。

## 候选与依据

- Darwin arm64，仓根 `shasum -a 256` 核对 022 的 spec、tasks 与 QA2 记录，依次为 `b9b2ee4baeaa0bfea3ef058d6af7932b65f9662edae3b780a9276c570cef3ec2`、`d2bbfce244f555c94b1f8c5211814c69fa7396a74f063b79f982ea207824b0a8`、`7c71fb98dd07c86f466f6b1ec27c04583d4aea615bef1a33ad5f496611de58d4`。026 的[规格](../ARCH-PW-026-mac-prod-database-only/spec.md)和[交接](../ARCH-PW-026-mac-prod-database-only/tasks.md)与其 QA 摘要一致，终验清单为 `3f9aa453c0af98aed3a2227f7fe6d075e65ce6ce8218fd192cd38067de78a532`。
- 用 `git ls-files -zc --others --exclude-standard` 枚举 PW 后端 Python、部署和 TS 的现存公开文件，`python3 -IB -` 在内存对各文件取 SHA-256，再对 `json.dumps(hashes, sort_keys=True)` 取 SHA-256。正式工作树共 1,059 项（659、100、300），`5a38fba07f14b765f3893bdc4730be1838bb4290b7dc947eebf0620ee45686dd`，精确匹配 026 实测清单。以上命令均退出 0。026 当时核过 107 文件的 dist、镜像 `33bbfba64120…` 和 16 份封存证据。本轮依据持久记录，已清退的报告、镜像、dist 和样本摘要无法重新取证。
- 复算 022 的 `proof/{A-inputs,inputs}.json` 均与 QA1 摘要一致。当前相对原 A 有 49 项变动、7 删、1 增，相对原 B/C 有 48 项变动、7 删、1 增。两份原清单仅一份离线测试不同。全部 TS 输入一致。当前 [engine.py](../../backend-python/database/engine.py) 与回归文件均匹配第二次交接自检副本。`git diff --no-index` 对返工前副本各退出 1，显示引擎仅给拒绝分类补 1130，测试增 33 删 3。后续 [023](../ARCH-PW-023-python-env-and-deployment/checklist.md) 调整 Dev 授权输入、生成和应用模板，[024](../ARCH-PW-024-retire-python-js-dev/checklist.md) 退役旧 JS Dev，[025](../ARCH-PW-025-python-backend-deployment-cleanup/checklist.md) 整理构建文件及入口。各自离线验收范围保留。当前整合树与 022 原快照有别。

## Acceptance Audit

| 项目 | 复核结果 |
| --- | --- |
| AC01–04、AC06 | 沿用 QA1、QA2 对 r4 的结论与限制。后续独立任务未改变三模块的业务路径和 TS 页面。保留原扩大集 6 项基线失败及跳过记录。 |
| AC05 | F-R4-QA1-001 保持关闭。核对返工前后自检摘要 3 失败、82 通过及 QA2 的 73 项、双驱动 16 轮和 HTTP 7 轮记录。日志分类修正不改变连接或授权。 |
| AC07 A | 原 Dev 四页与上报、匿名拒绝、重启读回证据成立。`A-browser.json`、`A-seed`、`A-check` 及启停清单显示 admin、非空四页、401、相同时间指纹及同一未发布端口的 MySQL。r4 返工只动拒绝日志与测试，不要求为此再造数重跑。该结果限原 Dev 演练，未实测 023 后的 Dev 生成流程。 |
| AC07 B | 原 B 四页成立，原报告单独无法还原同窗样本。026 已先串行补读当前源码，宿主机用 `127.0.0.1:3307`，关闭浏览器、停应用并释放端口后才进入 C。 |
| AC07 C 及 B/C 比对 | 022 原 `probe-C` 为 1130，旧镜像 `58d6ee08c254…` 未启动应用。026 用新镜像及原两层 Compose，后端接入 default 和原库网络，经宿主入口核对登记实例、业务库、账号精确来源、库级授权和上海时差，双服务健康，仅 Nginx 发布回环 18081。该组合四页对照通过。原直连四页仍未执行，不合记为 r4 原组合 12/12。 |

026 每端关闭 mock 与演示登录，独立会话各登录一次。协调者转交的同会话脱敏执行回显显示，`pages.cjs` 核登录业务码及角色 admin 后，B、C 分别输出 `ADMIN_AUTHENTICATED`，均退出 0。清退前两报告的单次登录和 admin 断言通过。此项来自转交记录。026 独立 QA 已核每端 13 组共 25 次首轮 GET、业务响应、非空页面、同筛选与上海时间窗，错误和拦截写请求均为 0。过程监控上下文和历史曲线 56 份、设备任务和最新卡片 11 份、能耗表计与指标、曲线组、样本、汇总及图表 47 份、采集选项和实时行 13 份，共 127 份键值时间匹配。沿用代表值和能耗集合比对限制，未做全库写审计。

## B-R4-QA1-001 与最小后续

1. 若目标为 Mac 手工 Prod 复用原库，026 的现有证据已足，无需补跑。以该路径替代 r4 明定的直连涉及验收范围变化，应交 PM 修订并由 Human Owner 明确批准，保留原直连受拒历史。026 的终验仅适用于 026。
2. 若保留 r4 原条件，先另批核实直连精确来源及必要授权。只读预检仍拒绝即停。获准且能接入后，仅需补齐直连 C 四页及与 B 的同窗比对。026 已无可复用的逐样本比对材料，需先串行补读 B 四页，再以同候选、独立 admin 会话核 C。无需重跑 A、重测宿主入口 C 或扩大离线回归。未经批准不执行。

## QA3 资源交接

本轮只读核对公开实现、差异和脱敏证据，仅更新此清单。未重跑测试、访问真实配置、业务数据、服务、数据库或 Docker，未清退资源。按 026 记录原库已恢复停机，未永久部署，本轮未核实时状态。无新增临时资源。022 的 `.local/ARCH-PW-022/`、A 专属资源及 C 旧镜像沿用 QA2 清单，供核查及待决事项使用，终验并持久化证据后由协调者按授权定向清退。保护原共库、挂载、外部网络及用户资源。
