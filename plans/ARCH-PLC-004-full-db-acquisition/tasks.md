Task ID: ARCH-PLC-004
Revision: r2
Status: developer_handoff
Owner Role: Development
Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C3 交 fresh-context Verification 独立验证 AC07 并回归 AC03–06。
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r2 C3 · developer_handoff

C1、C2 已分别独立通过。正式工作树基于 02791c400e42283d85a4cc9cba2d37a1e203aaa0，未提交，源码已整合。[C3 清单](evidence/r2/c3/working-tree.sha256) SHA-256 为 `5d27668e87114918a48343720fe8038bada42ad3324af83166795c02de0430c3`，含 PW 9、SMA 12、链路及两端证据 12 份。另有清单本身和本 tasks.md。PW 两份 README 仅新增采集数据节，清单按整文件记录，既有字段设置链接差异归其他工作。协调索引另管。本阶段复用 C1 读取与消费实现和 C2 worker，无新增后端与 DAA 源码改动。

## DEV 自检 · AC07

- [复跑步骤和失败记录](evidence/r2/c3/chain/README.md)及 [a7 逐项证据](evidence/r2/c3/chain/dev-a7.json)。macOS，platform-world/backend-python 下以 `C=../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/chain` 执行 `uv run --frozen --no-sync python -B "$C/chain.py" --role dev --tag a7`，另一终端 `uv run --frozen --no-sync python -B "$C/check.py" --role dev`。初次沙箱拒绝 uv 缓存，获准后本机回环。MySQL 8.4.6、上海时间、UUID 和 127.0.0.1:35441 校验后新建 arch_plc004_dev_fresh_a7，正式 Alembic 至 e4122104c101。快照 591 份 Python 源文件与正式树逐字比对一致。两入口最终退出 0。每组独立 cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture 退出 0。
- 历史 1–4 为 778、778、1024、6 点，冻结字节摘要等于 SQL content_hash，全点核对 expected、详情、latest、browse、授权 next。精度覆盖负零与 LREAL。旧详情和 next 合计 8 次 409，缺凭据和越权各 5 次 401、403。合成消费客户端三个大包均未 pending、未发送、未 ack，游标 0 保持，重读相同事件。旧 v2 流独立验证两点 pending、重放、目标写入与 ack 至 1。消费责任仅覆盖合成客户端。
- [PW 命令](evidence/r2/c3/pw/README.md)与[中英结果](evidence/r2/c3/pw/results.json)。前端目录 `pnpm exec node --test tests/module-registry/acquisition-data.test.mjs` 16/16，双语键、node --check 和仓根外置 Playwright 执行 browser.cjs dev 均退出 0。首次沙箱监听拒绝，回环放行后通过。Chrome + Vite 使用正式页面和合成登录壳，详情逐页逐点核对，实时第 2 页 50 条，总数 2590。旧响应和时间筛选由测试覆盖，未启动旧版实体或真实登录。
- [SMA 命令、构建与限制](evidence/r2/c3/sma/README.md)和[原生结果](evidence/r2/c3/sma/preview.json)。cargo test --locked --offline --lib 26 通过、既有 catalog_exchange 忽略 1。pnpm check、pnpm test 28 项、Vite 构建、rustfmt 与双语 Chrome 模拟 IPC 均退出 0，Vite 大块告警。独立 macOS Tauri WebView 使用正式命令、隔离 profile 与同轮真实 HTTP，sma_preview_mapping 17 项核对成功，含时间和数字原文，未确认发送。原生副本仅测试文件有后补差异。另用 Python 核对两端和链路全部样本 ID 一致。
- ruff check --no-cache、两 Python 链路入口裸调用仅帮助、git diff --check、C3 相对链接和仓根 shasum -a 256 -c plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/working-tree.sha256 均退出 0。交独立 Verification 使用 qa 专属库与新 tag 执行 AC07 和 AC03–06 回归。未验收、未发布，未切换真实服务。目标环境须单独批准迁移且先切走旧读服务再启用 v3 写入。未访问客户资料、真实设备或 D。

临时 Uvicorn PID 87407、worker、Vite、Chrome、Tauri 和捕获器均退出。保留仓根 .local/ARCH-PLC-004/r2/dev/ 下 c3chain、c3pw、c3sma、复用 daa-target 及专属实例内 arch_plc004_dev_fresh_a7，供独立复核。终验且无依赖后由主协调按实例登记定向清退。

> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 QA2 返工交 fresh-context Verification 独立复核 F-C2-004。

# r2 C2 · QA2 返工 · developer_handoff

正式工作树基于 02791c400e42283d85a4cc9cba2d37a1e203aaa0，未提交。仅修复 F-C2-004。在 DAA 的 src-tauri/src/services/local_delivery_tests.rs 的混合队列回环夹具中，accept 成功后将该连接显式设为阻塞，再按原有 2 秒读超时等待首行。非阻塞监听、全部超时与断言、产品实现均保持原样。见[一行差异](evidence/r2/c2/rework2/fixture.diff)和[最新 36 文件清单](evidence/r2/c2/rework2/working-tree.sha256)，后者 SHA-256 为 `1157dc7bcc72385aa5c3af5dbb8323d273f0809dc24963af9a2fc2386e0b9af4`。对照上次清单，仅该测试文件变化。前两份清单和交接记录保留。

仓根设置 `CARGO_TARGET_DIR=$PWD/.local/ARCH-PLC-004/r2/dev/daa-target` 和 `TMPDIR=$PWD/.local/ARCH-PLC-004/r2/dev/c2core/qa2` 并导出，在 automation-world/data-acquisition-agent/src-tauri/src 连续执行五次 `cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture`。每次退出 0，均完成初始不可用和初始可用两个场景，探测各 9、5 次，v3 POST 各 5 次，未见 WouldBlock。[五轮输出](evidence/r2/c2/rework2/results.txt)记录各轮耗时。仓根 `shasum -a 256 -c plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c2/rework2/working-tree.sha256` 匹配 36/36。测试文件 rustfmt --edition 2021 --check、限定 git diff --check 和本地链接检查退出 0。

仅为开发自检，交新的独立复核。QA2 已关闭的 F-C2-001 至 F-C2-003 未重复测试。未启动 C3、设备、外部服务或真实环境。临时回环及测试进程均已退出，任务目录 c2core/qa2 内的原文件副本和五轮日志保留至终验后随首轮资源定向清退。

> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 QA1 返工正式 working tree 交新的 fresh-context Verification 复核 AC05–06 与 F-C2-001/002/003。

# r2 C2 · QA1 返工 · developer_handoff

正式工作树基于 02791c400e42283d85a4cc9cba2d37a1e203aaa0，未提交。[返工后 36 个文件清单](evidence/r2/c2/rework/working-tree.sha256) 自身 SHA-256 为 `3092d4f05f116847b6dd8b7bb9a48ddeb811f8339ba5ec05aef78829e87fea86`。仓根执行 `shasum -a 256 -c plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c2/rework/working-tree.sha256` 36/36 一致。保留首次清单及首轮交接供追溯。

- F-C2-001。DAA src-tauri/src/infrastructure/local_store/runtime.rs 使用冻结合同，增加最终详情 JSON 字节复核。sample_upload_tests.rs 与 full_db_tests.rs 覆盖 v1、v2、v3、本地状态、列表与详情、续块、重开和确认。
- F-C2-002。domain/local_configuration.rs 新激活按实际合同预估最坏正文，services/local_supervisor.rs 与 infrastructure/local_store/schema.rs 恢复历史版本时沿用旧 v2 准入，未改 DDL。实测长名 v2 最坏 528683 B 拒绝新激活，既有版本仍能重开并重放。
- F-C2-003。services/local_scheduler.rs 按最后所需段及时解码，点入轮后检查截止。确定性测试覆盖末读及时、解码时到截止前 1 ns、恰到及超过 1 ns。

[开发复跑命令和限制](evidence/r2/c2/rework/README.md)及[实测结果](evidence/r2/c2/rework/results.txt)。采集与详情 25 通过，历史及上报 34 通过，容量与混合 HTTP 回环各 1 通过。rustfmt、限定 git diff --check 和文档相对链接通过。一次回环接收端超时已记录，未放宽阈值。仅合成 S7、任务 SQLite 和本机回环，未重新执行首轮全量测试或真实 WebView。待独立复核，C3 未启动，未涉及真实环境、发布、迁移、D 或 Human Owner 终验。

临时回环和测试进程已退出，成功路径的专属测试目录按夹具清理。任务 `.local/ARCH-PLC-004/r2/dev/c2core/rework/` 内日志及剩余合成目录、原有 daa-target 与首轮资源保留至终验并完成证据核对后由主协调定向清退。

> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 正式 working tree 交 fresh-context Verification 独立复核 AC05–06。

# r2 C2 · AC05–06

C1 独立验证通过后，按同一批准稿实施。正式 working tree 基于 02791c400e42283d85a4cc9cba2d37a1e203aaa0，未提交。DAA 的文件与内容逐项见 [C2 SHA-256 清单](evidence/r2/c2/working-tree.sha256)，不含本记录、证据及其他并行项目。仅在 infrastructure/yaml_migration.rs 和 infrastructure/tia_source/tests.rs 的相邻测试初始化补 Group 缺省值。未改 SQLite schema、C0、PW、SMA、D 或设备配置。

### 开发实现与复测

- [AC05 复跑命令、计量及历史失败](evidence/r2/c2/core/README.md)。runtime 4 仅显式 plc-facts/v3 改用 1024 点、40 段、1 MiB 预算，旧字段省略。两者继续受 200 B/段、6400 B/组、2 MiB/DB、4 MiB/轮及严格小于 5000 ms 的读截止限制。1021 点长名仅本地预算通过，1022 点长名本地也超限，最坏正文均拒绝。三组正常合成 S7 及逐点保存、重开、冻结和回执、跨段故障、清单与事务负例等专项 16 通过，配额另 1 通过，退出 0。400 MiB 配额下，两组 778 分别在第 22 轮、1024 在第 18 轮首次停采，重开后未丢积压。全量旧测试有限制，单线程排除依赖历史路径的两个模块后 205 通过、2 失败、6 ignored，失败均在未改动基线复现。未据此宣称全量绿色。
- [AC06 复跑与 worker 入口](evidence/r2/c2/queue/README.md)。未构造轮按原采集上下文确定合同。已冻结记录保持合同、URL、身份、正文和摘要。v3 派发前同源核对能力，v2 保留自定义路径。支持已尝试样本原文重放及显式重绑审计。采集容量预留保持四轮，单条投递保留 16 × 1 MiB、旧页 journal、维护、ACK、卷可用空间与 90% 门禁。串行队列与回环回归 68 通过，2 项 ignored 另跑。混合版本 worker、进程退出恢复复跑及 original、pressure、compact、precision 四个独立回环均退出 0。初次沙箱禁监听，另有旧测试两超时竞争，已在测试中调整释放顺序保留断言。GET 真实等待超时未单独注入。
- DAA 目录执行 `pnpm exec node --test tests/*.test.mjs` 为 63/63，`pnpm run build --outDir "$PWD/../../.local/ARCH-PLC-004/r2/dev/c2ui/dist"` 退出 0，Rollup 注释和 chunk 大小警告。双语键、说明链接核对通过。隔离 Chrome 首次在沙箱中 SIGABRT，放行后修正展开配置中心步骤，在任务 c2ui 目录 `TMPDIR=$PWD node ui.cjs` 退出 0。实构建页面用内存 IPC 模拟 778 INT，验证双语悬浮提示、草稿 8/40 段与 1556/6400 B、运行 v2、保存复读和切回省略。预算提示沿用双语 encoding_budget。
- 正式源码执行 `git diff --check` 限定 DAA 与本 bundle，`rustfmt --edition 2021 --check` 限定 domain/{sample_upload,local_configuration,local_runtime}.rs、services/local_scheduler.rs、infrastructure/local_store/{full_db_tests,runtime}.rs，及 Python 本地相对链接检查，均退出 0。

### C2 Developer handoff

交 fresh-context Verification 复核 aiis-ics-arch::ARCH-PLC-004 r2 C2 AC05–06。先从仓根执行 `shasum -a 256 -c plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c2/working-tree.sha256`，另核任务记录及证据。仅验证合成 Transport、专属 SQLite、回环和模拟 IPC。未使用真实 PLC、真实配置或常驻数据库，未验证原生 UI、主机物理断电、现场时延、部署或生产可用性。实际启用须先确保 PW 兼容读写和能力声明、核对来源及本机空间，禁止旧程序打开新版组或降版重编码积压。尚待 C2 独立验证，C3 未启动，Human Owner 未终验。

临时回环、浏览器和测试进程已退出，成功用例专属目录及浏览器 profile 已清退。仓根 `.local/ARCH-PLC-004/r2/dev/` 的 daa-target、c2core、c2queue、c2ui 保留构建、隔离基线、合成资料与日志供核对，终验且证据持久化后由主协调定向清退。C1 隔离库由主协调另管。

# r2 C1 · AC03–04

> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C1 正式 working tree 交 fresh-context Verification 独立复核 AC03–04。

正式工作树基线 02791c400e42283d85a4cc9cba2d37a1e203aaa0。保留并行 ARCH-BE-018 目录、README 与计划改动。后端实现路径（相对 platform-world/backend-python/）为 app/plc_facts/{manifest.py,v2_domain.py,schemas/v2.py,models/v2.py,api/{v2,consumption}.py,crud/{async_v2,sync_v2_maintenance}.py,services/{async_v2,async_consumption}.py,README*.md}、alembic/versions/20261221_1200_e4122104c101_ingest_contract.py、scripts/plc_facts_maintenance/README*.md、tests/test_plc_facts_v2.py、tests/test_acquisition_consumption_contract.py、tests/test_acquisition_schema_compatibility.py。合同及隔离验证由同阶段同事负责。仅使用任务隔离资源。

### 开发记录与隔离边界

[已批规格](spec.md) SHA-256 为 `0a03a93562b90ff42357bbb3ec9603bfcf8b2a02205149a089e7af8c5c3a7bbc`。原有 r1 文本、C0 工件和并行编辑保留。新版本在原 manifest 路由装配 v3，只读能力探测复用目标时钟和九表结构校验。两版分开限制请求原文字节和点数。写入复用登记、流行锁、消费目标保护、历史、事件复核和逐点 latest 同一事务。明确拒绝 v3 消费专用头及受保护目标。新列只在写入时记录，旧行和旧程序写入保持 NULL。历史详情及 next 按 fullSample 协商，latest 不加门禁。显式清理按实际 revision、完整新结构及含新列的字节预算运行。迁移只允许在线执行，限定 MySQL 8.4、停写、目标与单一前驱，核对触发器和索引。意外已有列时即使完全匹配仍停下，禁止自动 stamp。

用户追加授权原文「批准本任务专用 Docker 隔离库及清退」。主协调管理 MySQL 8.4.6，默认 bridge，仅回环。DEV 容器 `arch-plc004-r2-dev-02791c4`，127.0.0.1:35441，匿名卷 `d578e9d2b845bf3e3d7eb64d18dd6775b8448985b05a91df12dfa09e97e56d3a`。QA 独立容器 `arch-plc004-r2-qa-02791c4`，127.0.0.1:35442，匿名卷 `cfa6927be040c5aaedc872c1c6565f6362b5834cd117ea84fe7789369c4dbd6e`。仅按任务阶段需要保留，由主协调在相应验证结束后停止并核对 --rm 定向清退。不连接常驻数据库、外部服务或设备。

### 后端与合同 DEV self-check

- Darwin arm64，后端项目锁定环境 Python 3.13.3。隔离目录 `.local/ARCH-PLC-004/r2/dev/backend/`。从后端根用 `git ls-files -co --exclude-standard | grep -v isolated | rsync -a --files-from=- ./ "$tmp/source/"` 复制源码，隔离副本的 .env 来自 .env.example，父目录 contracts 只读引用正式合同。UV_PROJECT_ENVIRONMENT 指向项目现有 .venv。初次模块预检退出 4，补齐 manifest 对应 V3ErrorCode 后解决。全选 no_db 退出 1，177 通过、2 跳过，旧 BE012 测试的 guard_configuration 限定 /private/tmp，与本任务目录要求冲突。未改该守卫或其断言。首次 pytest 默认 tmp_path 使用系统临时根，复跑显式指定任务内 TMPDIR 和 basetemp。
- 在上述隔离副本执行 `uv run --offline --frozen --no-sync python -m pytest -q -rs --basetemp="$tmp/pytest" -m no_db -k "not test_business_runner_accepts_only_guarded_previous_and_successor" tests/test_plc_facts_v2.py tests/test_acquisition*.py` 退出 0，增加消费目标阻断用例后 178 通过、2 跳过、1 排除。跳过项为已退役 BE012 专用候选和历史独立 MySQL 夹具。包含 0/1/512/513/778/1024/1025 点、版本绑定、原文摘要、历史协商、未知合同、旧版 REAL 数字保真、预检默认值和无关后继。无论携带授权上下文与否，受保护目标拒绝 v3。四个消费专用头即使空值也在建立会话前被拒绝。显式迁移复用 a1c307f8d2e4 的触发器集及正文核验，核对九表主键、唯一键和 ORM 声明的辅助索引名与列序。Python compile、正式源码与隔离副本逐字节比较、模块及维护 README 相对链接和限定 git diff --check 退出 0。
- 合同文件为 contracts/{README,pw-api-index}{,.zh-CN}.md、contracts/published/http-api/{plc-facts-v2,acquisition-consumers-v1}/README{,.zh-CN}.md 和各自 openapi-full-sample-r1.json、消费者 schema-full-sample-r1.json、plc-facts-v3/{README.md,README.zh-CN.md,openapi.json,schema.json,vectors.json}，以及 [合同校验程序](evidence/r2/contracts/verify.py)。在仓库根运行 `sh .local/ARCH-PLC-004/r2/dev/contracts/check.sh` 退出 0。隔离副本以 TESTING=True PYTHONPATH=. 调用项目 .venv/bin/python -B 和上述程序，传入 contracts/published/http-api 绝对路径。正式解析器 1 正 6 反、能力、两回执、路由快照、双语索引 15 份 102 操作 51 Integration、旧 JSON 摘要和新增链接通过。保留并行 ARCH-BE-018 的索引增量。校验程序先用 argparse 校验输入再导入项目，python3 -B 裸运行只显示帮助退出 0，相对路径及 -O 运行各退出 2。
- 保留 `.local/ARCH-PLC-004/r2/dev/{backend,contracts}/` 的隔离副本、运行结果与校验脚本供复验，验收后由主协调定向回收。正式源码已整合，未提交。真实环境仍需另批迁移和服务切换。

### MySQL 与 HTTP DEV self-check

在 platform-world/backend-python 运行 `uv run --frozen --no-sync python -B ../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c1/run.py --role dev --tag a6` 退出 0。变更和证据见 [复跑说明](evidence/r2/c1/README.md)、[驱动](evidence/r2/c1/run.py)、[合成 HTTP 服务](evidence/r2/c1/service.py)、[匿名报告](evidence/r2/c1/dev-a6.json)。脚本裸调用和在证据目录执行 `ruff check --no-cache *.py` 均退出 0。a1–a5 退出 1，分别修正历史迁移停写参数、能源维护凭据路径、隔离私有配置位置、显式清理目标 revision 和历史更新守卫预期。各轮独立保留，未 stamp。

- AC03 的完整空库安装、含 512 点旧行的升级、旧服务扩列前后写入、旧行与重复请求保留 NULL、缺列或错列拒绝且无写入、模拟中断停止和恢复、无关后继、登记、事件守卫、清理及 observation_evidence 第 513 点验证均通过 DEV 断言。显式清理 plan 与 apply 均为 2 行 421 B。
- AC04 覆盖旧服务协商 404 后零试写、新旧四组合、两版点数和原文字节边界、定长与分块、两组 778、纯 v2 和混合 latest 515 点、清理后有效点、换代和迟到、详情与授权 next 默认 409 和显式 513 点、同文并发、异文冲突、过期、回执正文丢弃重试、事件或 latest 故障时四表回滚。末点受锁时读到提交前内容，提交后 1024 点统一切换。
- 实测 COM_QUERY 最大 199681 B，32 次提交中位 10.50 ms、最大 147.99 ms。实例累计行锁等待 4 次共 291 ms，包含前轮。最大响应正文 260147 B。旧版来自固定 Git 归档，新版为正式源码快照且已核对。管理员依赖采用合成身份，消费端执行实际授权和租约逻辑。未测全平台登录、代理、真实网络断连、现场设备或生产时延。
- 七个 HTTP 服务均已停止。保留 `.local/ARCH-PLC-004/r2/dev/integration/` 下 a1–a6 快照、日志与合成配置及专属开发实例的 fresh_a1–a6、upgrade_a4–a6 数据库供复验。验收后由主协调按已授权边界统一清退并核对。

### Developer handoff

请 fresh-context Verification 复核上述 r2 C1 精确工作树与 AC03–04，在独立 QA 实例按复跑说明用 `--role qa --tag a1` 或尚未使用的 tag。对 app/plc_facts 下全部 .py、新迁移、上述三个单测、evidence/r2 的 .py 和 .json、plc-facts-v3 全部 JSON 和两处 *full-sample-r1.json 共 46 个文件，以仓根相对路径排序，逐行拼接小写 SHA-256、两个空格、路径和 LF 后的 SHA-256 为 `693f3bd34dfce0bd53f93917f0738f8c00aec1e481bf3b6a706a563fafe8ed2b`。不含并行编辑的索引和说明文档，需另核其差异。未执行 C2、C3 或 D，未迁移真实环境，尚待独立验证，不代表 Human Owner 验收。

## r1 历史交接

> Task ID: ARCH-PLC-004
> Revision: r1
> Status: developer_handoff
> Owner Role: Development
> Handoff: aiis-ics-arch::ARCH-PLC-004 r1 C0 正式工作树与离线测量证据交由 fresh-context Verification 独立复核 AC01–02。
> Allowed Writers: Development
> Workflow Mode: STD
> Execution Mode: agent_team_same_session
> Task Namespace: aiis-ics-arch

# C0 离线容量测量 · AC01–02

**建议下一版只评审 40 段、每 DB 1–1024 点且逐项预算通过的方案。** 两组 778 和紧凑 1024 在 100 ms/段、另留 500 ms 时均能表达。旧程序仍拒绝超过 512 点。1024 并非任意合法配置均可激活，时限也没有设备保证。C0 止于测量，C1–C3 另审，D 不动。

## 实施与复算

Development 在正式工作树 HEAD 2dd517de3b112229d1a0bef725c751d5e0e935cf 上执行 [已批准规格](spec.md)，SHA256 7ccc5b43810c8dc68ca6bde1ba066fea6161eb7a5b45e107575a1fd0edf829af。变更仅本文件与 evidence/c0/ 下 [run.py](evidence/c0/run.py)、[probe.py](evidence/c0/probe.py)、[measure.rs](evidence/c0/measure.rs)、[result.json](evidence/c0/result.json)。无提交。主协调另管索引。

Darwin arm64，Python 3.9.6 标准库，Cargo / rustc 1.89.0，已有离线缓存。以下命令在 evidence/c0 执行，全部退出 0。QA 用 `python3 run.py qa` 即可独立生成 stdout，与 result.json 比较。禁用 Python 优化模式以保留断言。

```sh
python3 run.py dev > result.json
python3 run.py dev > ../../../../.local/ARCH-PLC-004/dev/result.json
cmp result.json ../../../../.local/ARCH-PLC-004/dev/result.json
rustfmt --edition 2021 --check measure.rs
git diff --check
shasum -a 256 *
```

两次结果一致，SHA256 6a73602123eae107b0de48b1e0561d32a8871d7af0ca592a9dd6e3c7fb438b0c。各组共用以上版本、环境和命令，cases.input 是有序 DB 数组紧凑 JSON 的 SHA256，每行依次为技术名、类型、偏移、位、值、原因、备注。plans 给出独立预期数量、半开区间 runs、[起点,长度] parts、跨段点零基序号 cross。Python 用字节集合复算，逐段断言等于 Rust 结果。

- 原代码实测。probe.py 从 DAA Cargo.toml 选依赖并复制锁文件，在隔离目录 cargo run --offline --quiet。直接引用原 domain 模块，完整保留 sample_upload.rs，另加私有字节函数调用入口。复用 two_db_fixture 初值，重建唯一 UUID、手工点、匿名来源与同轮清单。调用 validate_for_runtime(4)、segments、encode 和 build_with_identity。issues 为准入错误集合，build 为各 DB 实际组包结果。两个函数各自独立测量，配置拒绝时不会激活或提交。序列化读耗时固定 0，沿用夹具短身份、固定上海毫秒时间，未执行导入、调度或落库。
- 模型。按原 Point、Sample 字段独立生成上传 JSON，所有组包成功项均逐字节比对，含 512。旧拒绝后仅在 Python 计算同形候选，v2/v3 等长。IPC、PW、队列、时延与 fit40/48 均为估算，未调用服务。

## AC01 · 点数与读取

| 组 | 实际段/有效 B | runtime4 预算错误 | v2 组包 | 模型请求 B | 候选 40 / 48 |
|---|---:|---|---|---:|---|
| 0 | 0/0 | 无 | sample_incomplete | 307 | 拒/拒 |
| 1 | 1/2 | 无 | 成功 | 481 | 可/可 |
| 512 | 6/1024 | 无 | 成功 | 89906 | 可/可 |
| 513 | 6/1026 | 点数 | sample_incomplete | 90081 | 可/可 |
| regression 778 | 33/4552 | 点数、读取 | sample_incomplete | 139519 | 可/可 |
| pressure 778 | 27/5043 | 点数 | sample_incomplete | 140020 | 可/可 |
| 1024 | 11/2048 | 点数 | sample_incomplete | 179506 | 可/可 |
| 1025 | 11/2050 | 点数 | sample_incomplete | 179681 | 拒/拒 |

两组均全启用，BOOL 34、INT 481、REAL 251、STRING 12。回归直接消费公开 synthetic778.tsv，末字节 4563，12 个单字节空隙，1 + 10×453 + 13 + 8，字符串宽度 10×256、7、8。压力按位打包 BOOL [0,5)，INT [6,968)，REAL [968,1972)，12×256 字节满串 [1980,5052)，末字节 5051，空隙 1+8。最长段均 200，跨段点分别 10、17，含全部压力长串。multi 加第二 DB 128 INT，同组 35 段 4808 B，两份样本分别判定。普通 INT 取 -32768，REAL -123.25，BOOL true，满串 A。escape 改为 ASCII 0x01，每字节转义占 6 B，压力请求增至 155260。lreal 原构造覆盖正负最大有限值、最小正次正规、负零和 1.0000000000000002，不证明设备解码。

| 边界 | 原门禁实测 | 候选预期 |
|---|---|---|
| s32/33/40/41/48/49，BYTE 间隔一字节 | 仅 32 通过读取 | 40 档至 40，48 档至 48，另核时间 |
| b200/201 | 1 段 / 2 段 | 保持 200+1 |
| b6400/6401 | 32 段通过 / 33 段拒绝 | 两档仍拒 6401 |
| 524287/524288/524289 B | 可/可/拒 | 可/可/可 |
| 1048575/1048576/1048577 B | 拒/拒/拒 | 可/可/拒 |

正文表只比较 check_body_size 与候选字节门禁。body 记录逐份摘要，使用 512 或 1024 个唯一点、100 UTF-8 字节名称（33 个测加 A）、STRING[254] 内控制字符和 A 精确构造 JSON。此为接口层样本，无法同时满足读取范围，未测 HTTP。DAA 手工技术名仅 ASCII 标识符。wireOnly 分别测最长转义名称、128 字节带引号标识、六位微秒、最大序号、全满转义串或 128 字节转义坏原因，1024 good/bad 请求 2545344/1770176 B，均须拒绝。不得据此把协议极值等同可采集地址。

## AC02 · 容量与时限

| 组 | 配置估算 | 实际样本 | manifest | 实际轮 | 上下文 | IPC 最大 | history | latest 批/回包 | browse | 详情 / next |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 512 | 958378 | 288154 | 21440 | 309594 | 234347 | 421144 | 89601 | 218113/164403 | 38202 | 90051/90361 |
| 回归 | 1472032 | 441167 | 36115 | 477282 | 356478 | 620866 | 139716 | 334994/252852 | 38504 | 139664/139974 |
| 压力 | 1471282 | 441289 | 35169 | 476458 | 356103 | 619938 | 140217 | 335495/253353 | 38168 | 140165/140475 |
| 1024 | 1909674 | 576410 | 42208 | 618618 | 468331 | 767132 | 179201 | 436225/328755 | 38204 | 179652/179962 |

单位 B。估算每 DB 和每组各起算 8192，每点加两倍定义 JSON、1024，字符串再加 1524。实际轮为各样本加 manifest。100 字节技术名时 long1021/1022 分别 2096048/2098094，故此布局上界 1021；1024 估算 2102186 超 5034，实包 672666，估实差 1429520。500 字节备注另测 2933674 对 1088410。沿用 2 MiB/DB、4 MiB/轮双重检查，不按平均值放行。固定这组 INT 定义和时间时，即使每个 -32768 换 null、good 换 bad_timeout、null 原因换 128 字节全六倍转义文本，每点增量低于 780，long 样本小于 1471386 B。此界仅适用固定夹具。其他身份、来源、故障和上下文无统一实证上界，须在激活前按实际定义和最坏转义核算，无法证明时拒绝，不能承诺全域 1024。

IPC 按 runtime.rs 3 MiB 内部预算、首段显示值、每次最多 65536 B 上下文模拟，断言本地上下文全 ASCII。db.ipc 包括重复的原包、清单及二次转义，假定 pending、空 deliveries、无上传详情。实际状态、非 ASCII 切块和 WebView 限额待测。平台用紧凑 UTF-8，历史浮点存文本，latestBatch 为更新行的近似 JSON，沿用响应的字段名及 sourceType，实际 advance_latest 的 14 列无 sourceType，不能视作 SQL 包。latest 重复来源，微秒时间，browse 首 100，详情保留原点，next 含 UUID 目标和事件包装。普通 duplicate 回执 191 B，created 少 2 B。上述四组 next 距 SMA 4 MiB 至少 4014342 B。HTTP 流式 524288、代理、实际授权回包、MySQL 包/锁/事务、吞吐与 SMA 实读尚未验证。

整轮 5000 ms，模拟预留连接与解码合计 500 ms，分段平均必须严格小于 4500/段数。回归、压力分别约 136.364、166.667 ms，100 ms 时总计 3800/3200，140 ms 时 5120 超时/4280 可容。40 段要求低于 112.5，48 段低于 93.75，后者 90 ms 时 4820 ms 可、100 ms 时 5300 ms 超时。恰到 5000 视为超时。slots 仅段数，fit 包含 100 ms 模拟。40 为覆盖目标的最小候选。连接重试、设备与解码实际耗时未知，超时停止推进。

断网模型按 1 GiB 配额、初始主库 16 MiB 已含上下文、无活动 journal、卷余量充足、每秒一轮、未确认零清退（独立高频压力假设，与每段 100 ms 的时延场景分开）。每轮净增假定为轮加各冻结正文的两倍向上取整到 4096 页字节，非物理保证。旧页 P、扇区 S 时预留 P×(4096+8+S)+S，另四轮×4 MiB×16、维护 32 MiB、ACK 32 MiB（含 256 KiB 辅助子预算，模型按未分配）。使用量加预留须严格低于 90%，故反算页上界 floor((floor(0.9Q)−320 MiB−S−1)/(8200+S))。两组 778 各 4453171200 B/h，S=4096/65536 时约 156/14 秒。紧凑 1024 为 5750784000 B/h，121/11 秒。拒绝组的增长仅为假设成本。实际达 80% 告警，90% 停采或预留先阻断，恢复低于 70% 且仍满足预留。配置库含 journal 小于 64 MiB、日志不超 32 MiB，卷剩余大于 512 MiB 加预留、两倍配置占用及 96 MiB，准备上下文另计三倍。无真实断网、磁盘、重启或 ACK 证明。

## Developer handoff

交主协调启动 fresh-context Verification，复跑 AC01–02 并复核正式差异。正式树已整合离线证据，产品、合同、已有测试与依赖未动，未启动服务或访问网络、设备、数据库、客户材料。目标环境仍用旧限额，未发布、部署或迁移。本交接无 QA 或 Owner 结论。

临时资源未回收。仅保留仓库根 .local/ARCH-PLC-004/dev/ 的隔离 crate、锁文件副本、构建缓存与复跑输出供复核，Owner 验收且无复核依赖后由主协调定向清退。

## QA1 返工 · F-C0-001 · developer_handoff

ARCH-PLC-004 r1 C0 原批准范围不变。当前正式工作树 HEAD 02791c400e42283d85a4cc9cba2d37a1e203aaa0。本轮仅改 evidence/c0/run.py、probe.py 与本记录。两入口在读取输入、拼工作目录或启动测量前用 argparse 处理帮助和 dev/qa 白名单，显式拒绝优化模式。保留 QA1 历史与原 result.json。

DEV 自检在 evidence/c0 用 python3 - 的 subprocess 矩阵分别调用 python3、python3 -O、python3 -OO 加两个脚本。无参、--help 仅输出帮助，退出 0。bad、../bad、dev qa 均退出 2，两个优化模式的 dev 和 qa 也退出 2。每脚本 19 项，脚本外检查退出 0。执行以下命令均退出 0，重算结果与前述 SHA256 对应原件逐字节一致。

```sh
python3 run.py dev > ../../../../.local/ARCH-PLC-004/dev/result.json
cmp result.json ../../../../.local/ARCH-PLC-004/dev/result.json
git diff --check
```

交新的 fresh-context Verification 复核本轮入口与 AC01–02 回归。未改变产品、合同或既有验证限制。未新增临时目录，无回收。原 .local/ARCH-PLC-004/dev/ 与 QA1 的 qa/ 保留供复核，终验后由主协调确认无依赖再定向清退。
