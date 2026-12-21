Task ID: ARCH-PLC-004
Revision: r2
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C1–C3 AC03–07 独立验证通过，交 Human Owner 终验。真实环境迁移与切换另审，D 排除。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r2 C3 · QA1 · 2026-12-21（Asia/Shanghai）

**qa_passed。** AC07 独立联调和 AC03–06 回归通过，无待返工项或阻塞。仅交 Human Owner 终验 [r2 批准范围](spec.md)。尚未在真实环境迁移、启用或部署。

## 验证对象

在 [C3 交接](tasks.md)后以 fresh context 复核根及作用域契约、完整任务包、实现、正式差异及开发证据。正式工作树已整合，未提交，HEAD `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。spec、tasks 的 SHA-256 依次为 `0a03a93562b90ff42357bbb3ec9603bfcf8b2a02205149a089e7af8c5c3a7bbc`、`637002fc7a448bb57abc31cd18ce505f7a0130ea09a636a749cc6822fc245b6d`。

- 仓根 `python3 -B -` 按 C1 原口径（证据限 c1、contracts）复算 46 文件，摘要同 C1 QA1。对 [C2 返工清单](evidence/r2/c2/rework2/working-tree.sha256)和 [C3 清单](evidence/r2/c3/working-tree.sha256)分别执行 `shasum -a 256 -c`，36/36、33/33 匹配。清单自身摘要分别同 C2 QA3 和 `5d27668e87114918a48343720fe8038bada42ad3324af83166795c02de0430c3`。核对 `git status --short -uall` 与 `git diff`，C3 除清单自身外对应 SMA 12、PW 9、证据 12 项。PW README 原有字段设置链接调整、并行 C# 及其他任务差异分开处理。旧合同 JSON 与 HEAD 相同。正式树 QA 只写本文件。
- Darwin arm64，Python 3.13.3、Cargo / rustc 1.89.0、pnpm 11.11.0、Node 22.19.0。下文 Q 为仓根下 `.local/ARCH-PLC-004/r2/qa` 绝对路径，E 为 `plans/ARCH-PLC-004-full-db-acquisition/evidence/r2`。uv 使用项目锁定环境、离线缓存 Q/uv-cache。回环和 GUI 已获准。仅使用任务专属 127.0.0.1:35442，建库前及独立 SELECT 前核对 server UUID、MySQL 8.4.6 和时差 28800 秒。a2、a7 新后端快照各 591 份 Python 源文件与正式工作树逐字节相同。

## AC07 · 同轮读取与授权消费

在 platform-world/backend-python 按[启动说明](evidence/r2/c3/chain/README.md)运行下列命令，第二条在第一条 Ready 后另开终端。全部退出 0。真实 Uvicorn 挂载采集 manifest，管理员依赖用合成身份，消费者使用实际授权与租约。四次独立 `cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture` 各通过 1 项。合成 S7 读取后先落 SQLite，再重开 LocalEngine 派发；确认后再次重开核对冻结原文、目标、摘要与回执。

```sh
C=../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/chain
uv run --frozen --no-sync python -B "$C/chain.py" --role qa --tag a7
uv run --frozen --no-sync python -B "$C/check.py" --role qa
```

| 历史 ID / 组 | 点数 / 正文 B | DAA 原文及 MySQL content_hash 的 SHA-256 | SMA 预览值，按零基索引升序 |
| --- | ---: | --- | --- |
| 1 original | 778 / 150998 | `ab92e85df741042a154d2ca7874d6e39da9df67f80829a59f109a3579ffc4089` | 298.25、−234、−710、−44 |
| 2 pressure | 778 / 154018 | `973b80229c9096fe80f250639269a24cce89357c10de8b961cec99034522ac78` | 517.25、518.25、−158、−325 |
| 3 compact | 1024 / 177388 | `cd9cf9ad0047e077eceb13fbdfce1346ab5995673a12ee8e085c469c535840bd` | −165、−443、−65 |
| 4 precision | 6 / 1407 | `0058634c65553d83aee0f20c987c4ddb6cdbac0422f743141844438d7f59aad3` | `-0.0`、`1e-20`、`5.25`、`0.125`、`-123.456789012345`、`1.0000000000000002` |

- 全 2586 点逐个核对预期、历史详情、latest、browse 和授权 next。唯一 ID、来源、类型、值、质量、时间一致，均 good，日历时间含 +08:00。两组 778 各含 34 BOOL、481 INT、251 REAL、12 STRING。历史 ID 用来确认同轮，latest 和 browse 只在各来源无并发写入时比对。报告 SHA-256 为 `9bf4516196651a79b30276a01631413ebd0915753b5e189d9a073c3c4276ecd6`。101 条 HTTP 中 83 次 200、8 次 409（旧详情和 next 分别返回对应 full_sample_required）、5 次 401、5 次 403。比 DEV 多首次来源登记、消费创建、启动各一次。最大响应正文 340956 B。
- 三个大样本按 pointId 一对一组为 v2，150882、153902、177273 B，均超 512 点且未超 524288 B。合成客户端在 pending 前阻断，未写目标、未 ack，重读得到相同事件。precision 仅读取。独立 v2 两点流完成 pending、重放、目标写入和确认，下一条为空。未推断外部客户端行为。
- 另在后端用 `uv run --frozen --no-sync python -B -` 及 PyMySQL 只读复核 arch_plc004_qa_fresh_a7，退出 0。逐份以 ID 查合同、sample_id、原文摘要、JSON 点数和序号，以 sample_id 查事件与全部 good 最新点 ID。共 4 条 v3、2 条 v2 历史，6 条事件，2590 条 latest。5 个游标中只有旧流为 1，其余均为 0。交付表只有 1 行。

## AC07 · 双语页面与原生 IPC 分列

- **PW**。前端目录 `pnpm exec node --test tests/module-registry/acquisition-data.test.mjs` 16/16，含旧响应、重号、截断和 endInclusive。仓根外置 Playwright 按 [PW 说明](evidence/r2/c3/pw/README.md)执行 `node "$E/c3/pw/browser.cjs" qa`，退出 0。Chrome 1600×960、正式 Vue、合成登录壳、同一 a7 HTTP。中英各按 100 点逐页对照四份冻结样本，共 28 页，含末页、负零、秒级时间、质量、原因及来源。实时第 2 页 50 条，总数 2590。结果 SHA-256 为 `8173c4326079bea841a7b28d13442db161a4288b46bb816cddc1a2320a2b03b2`。
- **SMA 原生**。按 [SMA 说明](evidence/r2/c3/sma/README.md)执行 `python3 -B "$E/c3/sma/native.py" qa "$Q/c3chain/live.json"`，退出 0。隔离 macOS Tauri WebView、独立 identifier、空环境文件和专属 SQLite。原生副本 src 与正式源码 `diff -qr` 无差异。实际 GET 后停采，调用 sma_preview_mapping，核对两组 778 的 0、389、512、777，1024 的 0、512、1023，精度组全部 6 点。17 项均为各自来源快照版本 1，历史、配置、合同、sampleId、pointId、PLC 类型、质量、带毫秒时间和原数字文本逐项正确。预览后取消令牌，未启动上报。另用 `python3 -B -` 联查 PW 双语结果、原生输出及原文，退出 0。
- **SMA 浏览器与单测**。前端 `pnpm check`、`pnpm test` 28/28，`pnpm exec node --input-type=module` 调用 Vite build（envFile:false，输出 Q/c3sma/web），仓根 `node "$E/c3/sma/browser.cjs" qa` 均退出 0。Chrome 使用模拟 IPC 验证完整模式默认关闭、保存重开、双语切换和预览。src-tauri 下以 Q/c3sma 为 TMPDIR，子目录 target 为 CARGO_TARGET_DIR，`cargo test --locked --offline --lib` 26 通过、1 个依赖 ARCH-PLC-003 导出的 catalog_exchange 忽略。真实回环夹具覆盖 4 MiB 等值及超 1 B、缺失或未知版本、NULL、v2/v3、计数和 ID 不符、失败无新快照、第三方 URL 不加参数。
- **构建和静态检查**。PW 在 Q/c3pw/build-src 使用 git ls-files 选取的源码、排除 .env 系列并链接现有 node_modules，采集模块与正式树相同。初次 pnpm 依赖状态检查失败，禁用副本的启动前依赖检查后缺页面权限配置，两次均退出 1。按 .env.example 用进程环境为 VITE_SUPERVISOR_PAGE_ACCESS_JSON 和 VITE_OPERATOR_PAGE_ACCESS_JSON 均传入 `[]` 后，`pnpm --config.verify-deps-before-run=false run build --outDir "$Q/c3pw/dist"` 退出 0。保留大块、外部输出目录、Rollup 注释与 Vite CJS 提示。双语键 PW 92、SMA 244 对称。SMA `cargo fmt --check` 退出 1，仅 src/domain/acquisition.rs、tests/acquisition_loopback_tests.rs 两处既有文件，与 HEAD 无差异。触达三份 Rust 的 `rustfmt --edition 2021 --check`、JS 证据 node --check、C3 六个脚本裸调用仅帮助、限定相对链接、git diff --check 与 git diff --cached --check 均通过。

## AC03–06 回归

- **AC03–04**。按 [C1 复跑说明](evidence/r2/c1/README.md)在后端执行 `uv run --frozen --no-sync python -B ../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c1/run.py --role qa --tag a2`，退出 0。报告 SHA-256 为 `1cd5de11cd7d50e0dc6818623868f778fd5d9be56eb99aa58739de3be193356d`。89 条 HTTP 的方法、路径（UUID 归一）、状态和错误码与 DEV a6 一致。旧服务协商失败零试写、四组合、点数和正文两端定长及分块边界、最新值 515、旧读保护、迟到与换代、重复及冲突、故障回滚和 1024 点原子可见均通过。1121 个 COM_QUERY 最大 199681 B，32 次提交中位 10.39 ms，最大 152.83 ms，隔离实例累计 4 次锁等待共 289 ms，最大 HTTP 正文 260147 B。
- 空库 arch_plc004_qa_fresh_a2 和升级库 arch_plc004_qa_upgrade_a2 均至 e4122104c101。旧行和旧写入保留 NULL，缺列、错列、模拟中断拒绝，恢复、无关后继、触发器、清理与 observation_evidence 通过。另用上述 SELECT 核实三库均为 nullable varchar(16)、ascii_bin、默认 NULL，升级库历史 NULL/v2/v3 各 2/7/16。
- **AC05–06**。设 TMPDIR 为 Q/c3chain，CARGO_TARGET_DIR 为 Q/daa-target，在 DAA src-tauri/src 分别执行下列四条，退出 0。依次 25、1、1、69 项通过，各批有重叠。默认忽略的配额、混合队列和外部 worker 均另跑。未改动的界面、驱动和延时协商补充场景沿用 C2 QA1–3 记录。

```sh
cargo test --locked --offline --lib -- full_db_tests domain::sample_upload local_scheduler::strict_deadline runtime2_and_3_keep_local_collection reporting_settings_are_atomic full_context_is_original fair_groups_skip_ticks long_string_requires --nocapture
cargo test --locked --offline --lib full_db_tests::quota -- --ignored --nocapture
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
cargo test --locked --offline --lib -- sample_upload local_delivery facts_http infrastructure::local_store::delivery_tests::daa018_legacy_batch_context --test-threads=1
```

三组 33、27、11 段，90/100/140 ms 九轮全 good，最长 4736.96 ms。40 段 × 140 ms 实测 5013.48 ms，6 点超时。准入、解码截止、多 DB、详情与上下文边界、异常重开、混合绑定、协商失败、原文重试和 ACK 恢复均通过。400 MiB 下实际增量 13369344/13496320/13385728 B，第 22/22/18 轮阻断，重开保留 21/21/17 pending。保留已有 empty_for_test 未使用警告。

## 限制与资源

验证覆盖本机合成链路。未做整站登录、独立旧版浏览器实连、全主题和窗口矩阵、DAA 原生 WebView、桌面打包、全仓套件、客户配置、真实设备、代理、物理断电、生产时延或部署验证。目标环境尚需另批迁移、切走旧读服务并核对来源、空间和能力，再显式启用新版。D 不动。

a2 的 PID/端口为 99841/49189、99911/49225、99945/49235、99989/49258、166/49277、184/49296、194/49304，均已退出。仓根 `touch "$Q/c3chain/a7/stop"` 后 Uvicorn 515/49427 报 stopped 且启动命令退出 0。捕获器 49669、Tauri、Vite、Chrome、worker 和测试进程均已退出，短时进程的 PID 与随机端口未全部输出。成功夹具自行清理部分 profile。未操作 Docker，QA 对两台任务 MySQL 已无运行依赖，交主协调按授权清退并核对。Q 下 integration/a2、c3chain、c3pw、c3sma、daa-target、uv-cache 含合成配置、日志、快照和构建，供复核至终验且无依赖后定向清退。正式证据不依赖本地资源。

## r2 C2 QA3 历史交接

> Status: qa_passed
> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 AC05–06 独立通过。按批准顺序交主协调安排 C3。r2 整体验证和 Human Owner 终验待办。

# r2 C2 · QA3 · 2026-12-21（Asia/Shanghai）

**qa_passed，仅限 C2 AC05–06。** F-C2-004 关闭，QA2 已关闭的前三项保持有效，无待返工项或阻塞。按[批准规格](spec.md)第五至七节可进入 C3。C3 交接后须独立验证 AC07 并回归 AC03–06。保留下方全部失败记录。尚未进行 r2 Human Owner 终验。

## 返工范围与证据

本轮 fresh-context Verification 在[QA2 返工交接](tasks.md)后独立读取项目与作用域契约、完整三文件、源码、差异和[开发输出](evidence/r2/c2/rework2/results.txt)。正式工作树已整合，未提交，HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。spec SHA-256 同 QA2，tasks 为 `7bfffb7fe55e73064af0f1d268bb6fa8c03c4a982752109fd55e6dca7cfee4de`。

仓根 `shasum -a 256 -c plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c2/rework2/working-tree.sha256` 复核[清单](evidence/r2/c2/rework2/working-tree.sha256) 36/36 匹配，清单 SHA-256 为 `1157dc7bcc72385aa5c3af5dbb8323d273f0809dc24963af9a2fc2386e0b9af4`。用 `python3 -B -` 比对清单、[QA2 清单](evidence/r2/c2/rework/working-tree.sha256)和 DAA 的 `git status --short -uall` 路径集合，三者相同。35 个文件字节未变。在内存中从 [local_delivery_tests.rs](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_delivery_tests.rs) 移除[唯一新增行](evidence/r2/c2/rework2/fixture.diff)后，摘要从 211ba445… 还原为 QA2 的 ef9314cb…，完整 256 位均匹配。仅将 accept 成功的连接设为阻塞，保留非阻塞监听、2 s 读超时、22 s ACK 等待、30 s 回环上限及全部断言。产品实现无变化。

## F-C2-004 复验

Darwin arm64，Cargo / rustc 1.89.0。仓根设 `Q=$PWD/.local/ARCH-PLC-004/r2/qa`，导出 `TMPDIR=$Q/c2c CARGO_TARGET_DIR=$Q/daa-target CARGO_NET_OFFLINE=true`，创建专属 TMPDIR。在 automation-world/data-acquisition-agent/src-tauri/src 执行。

```sh
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
cargo test --locked --offline --lib -- full_db_tests::admission full_db_tests::decode_deadline full_db_tests::legacy_admission_and_replay local_scheduler::strict_deadline ac06_crash_rebind_and_ack_reserve mixed_bindings_preserve --test-threads=1 --nocapture
rustfmt --edition 2021 --check services/local_delivery_tests.rs
```

- 首次沙箱拒绝 127.0.0.1 监听，在 2976 行退出 101。获准后用 `python3 -B -` 串行调用第一条命令 5 次，以 pgrep 及 lsof 记录 PID 与回环端口，五次和外层均退出 0。每次运行初始不可用、初始可用两个场景。前者 9 次 GET、后者 5 次 GET，各有 5 次 v3 POST。404、重定向、非法 JSON 及错误点数上限均未导致试写。每场两份 v2 各发一次至 /custom/samples，两份 v3 分别尝试 2、3 次。断连、错版回执和路由失效后重放字节相同。每场重开核对 4 个不同样本的 URL、原文摘要、尝试数和已确认状态均通过，未再出现 WouldBlock。
- 独立首字节延迟对照用 `python3 -B -`，PID 82738，退出 0。非阻塞监听上用 select 等连接，取原始 accept 描述符，fcntl 确认继承 O_NONBLOCK。两组均设 SO_RCVTIMEO 为 2 s，客户端用 threading.Timer 延迟 80 ms 发送同一 60 B 能力请求首行。58690 端口保留原标志，os.read 在 0.047 ms 返回 errno 35，稍后完整可读。58692 端口只对接收连接清除非阻塞标志，首读 85.239 ms 得到完整首行。两次监听端均仍为非阻塞。此为独立系统调用对照，未修改 Rust 夹具注入延迟。

| 轮次 | 测试 PID | 127.0.0.1 端口 | 测试用时 s |
| --- | --- | --- | ---: |
| 1 | 81915 | 58484、58513 | 11.30 |
| 2 | 82129 | 58543、58616 | 11.33 |
| 3 | 82551 | 58648、58681 | 11.20 |
| 4 | 82808 | 58708、58742 | 11.21 |
| 5 | 83094 | 58758、58777 | 11.11 |

## AC05–06 与交接

- 第二条命令 6/6 通过，退出 0。AC05 复核准入、严格截止和解码截止，长名 1021/1022 本地预算分别通过和拒绝，v3 最坏正文均拒绝，旧 v2 最坏 528683 B 及历史重放通过。AC06 复核混合绑定、异常退出、重绑和 ACK 预留，重开前后主库均 360448 B，回执 219 B，保留 3 pending。限定 rustfmt、DAA 与本任务的 `git diff --check`、`git diff --cached --check` 及三文件相对链接目标检查均退出 0。
- 依据上述逐文件一致性沿用 QA1、QA2 独立结果，含 AC05 两组 778 与紧凑 1024 的逐点核对、分段、故障及计时，AC06 独立接收端、历史详情、存储阻断与恢复和双语模拟 IPC。未重跑全量、UI 或驱动测试。仅使用任务专属 SQLite 与合成回环，未接入 PW、真实配置、用户库、设备或 Docker。真实 WebView、现场时延、物理断电与目标部署未经本轮验证，真实环境迁移和切换另审，D 排除。
- 测试进程及回环服务已退出。成功夹具已自行清理专属 profile。保留仓根 `.local/ARCH-PLC-004/r2/qa/c2c/` 内首次监听被拒时的合成 profile 和工具缓存，以及同级 daa-target 编译缓存，供复查和后续回归。终验且无依赖后由主协调定向清退。正式证据不依赖临时目录。

## r2 C2 QA2 历史交接

> Status: qa_failed
> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 QA2 退回 Development 处理 F-C2-004。重新交接后另起 fresh-context Verification。C3 暂停。

# r2 C2 · QA2 · 2026-12-21（Asia/Shanghai）

**qa_failed。AC05 通过，F-C2-001 至 F-C2-003 已关闭。AC06 混合队列回环测试存在可复现的接收竞态，退回 Development 修复测试夹具。** 失败时未发现 DAA 误确认或丢样本。保留 C1 结论和下方全部历史。未进入 C3 或 Human Owner 终验。

## F-C2-004 · AC06 混合队列回环测试无法稳定复跑

- 查看[返工自检](evidence/r2/c2/rework/README.md)及 DEV mixed.log 后，QA 在 Darwin arm64 上不变更阈值，连续三次执行下列 mixed_queue 命令，退出码依次 0、0、101。前两次各自完成两场景。第三次旧服务场景通过，初始即支持新版的场景与 DEV 同样在 [local_delivery_tests.rs](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_delivery_tests.rs) 第 2999 行 read_line 返回 OS 35 WouldBlock，接收线程退出，3113 行等不到第 4 条 ACK，整项 29.73 s 失败。
- 第 2982 行启用非阻塞监听，2990 行 accept 后仅设 2 s 读超时。用独立 `python3 -B -` 在 127.0.0.1 最小复现。第一次立即 accept 也遇 errno 35（退出 1），改为 select 等待监听可读、取原始 accept 描述符、fcntl F_GETFL 查标志、设置 SO_RCVTIMEO=2 s、客户端延迟 60 ms 写首行。PID 50639 的两个对照均继承 O_NONBLOCK。56813 端口首读仅 0.007 ms 即 errno 35，稍后可读完整首行。56815 端口将已接收连接显式设为阻塞，65.129 ms 成功读到同一行，退出 0。故只设读超时并不能等待首字节。
- 对失败回环 127.0.0.1:56524 的专属 SQLite 以 mode=ro 联查 samples 和 sample_uploads，重算四份原文字节 SHA-256，均一致。两份 v2 /custom/samples 各尝试 1 次且有回执。两份 v3 固定路径均 unknown，无回执，分别为 2 次 target_protocol_mismatch、1 次 invalid_receipt。没有把接收端异常归为产品投递失败。
- 请只修复该回环夹具已接收连接上的有界读写，保留非阻塞监听退出、原时限、四组合、失败零试写、重放字节和 ACK 断言。提供首字节延迟的确定性证据及连续复跑结果。新交接后按正式摘要差异复验，禁止通过放宽时限或忽略失败放行。

## 验证对象和复跑

本轮独立 fresh context 在 [C2 返工交接](tasks.md)后读取[批准规格](spec.md)、完整历史、作用域契约、源码、diff 和自检输出。正式树已整合，未提交，HEAD `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。spec 摘要与 C1、QA1 相同，tasks SHA-256 为 `c6ad514565b6f4bd80dd00762b65347609cc90bd983bd30e5ce8522386eb9836`。[返工清单](evidence/r2/c2/rework/working-tree.sha256) SHA-256 为 `3092d4f05f116847b6dd8b7bb9a48ddeb811f8339ba5ec05aef78829e87fea86`。仓根 `shasum -a 256 -c` 36/36 均匹配，路径集合等于 DAA 的 `git status --short -uall`。较首轮清单更改六项、增加 schema.rs，仅准入与恢复、样本详情、调度及专项测试。SQLite DDL、版本、界面和 HTTP 实现无返工差异。

Cargo / rustc 1.89.0，仓根设 `Q=$PWD/.local/ARCH-PLC-004/r2/qa`、`export TMPDIR=$Q/c2b CARGO_TARGET_DIR=$Q/daa-target CARGO_NET_OFFLINE=true`，在 DAA src-tauri/src 执行。

```sh
cargo test --locked --offline --lib -- full_db_tests domain::sample_upload local_scheduler::strict_deadline runtime2_and_3_keep_local_collection reporting_settings_are_atomic full_context_is_original fair_groups_skip_ticks long_string_requires --nocapture
cargo test --locked --offline --lib full_db_tests::quota -- --ignored --nocapture
cargo test --locked --offline --lib -- sample_upload local_delivery facts_http infrastructure::local_store::delivery_tests::daa018_legacy_batch_context --test-threads=1
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
cargo test --locked --offline --features rust-snap7-driver --lib -- full_db_tests::admission full_db_tests::decode_deadline local_scheduler::strict_deadline
rustfmt --edition 2021 --check domain/local_configuration.rs services/{local_scheduler,local_supervisor}.rs infrastructure/local_store/{full_db_tests,runtime,sample_upload_tests,schema}.rs
```

- 前三批 25、1、69 项通过，退出 0，覆盖有重叠。首批忽略的 quota 单跑。第三批两项 ignored 为专用回环。串行队列与 mixed 首次沙箱禁监听各退出 101，获准后仅用回环，mixed 结果见上。
- **F-C2-001 关闭。** 样本首段和续块从冻结行读取 contract。同 ID 的 v2/v3 列表、详情、各块状态及摘要在 prepared 和重开后 acknowledged 一致。v1 仍保留原分片。实测 3145728 B 详情通过，再加 1 B 拒绝。跨 65536 B 的三字节字符在 65535 断块，重组摘要一致，截入字符中间拒绝。
- **F-C2-002 关闭。** 草稿与激活调用 validate_for_runtime，重装与历史核验走 validate_stored。512 点短名 v2 可用。100 B 名和 128 个 U+0001 错误原因构成 528683 B，超 4395 B，新激活报 encoding_budget。无标识历史原文重开一致，一份已冻结请求逐字节不变，第二份未构造轮仍按 v2 派发，确认后重开。长名 1021/1022 本地预算分别通过和拒绝，v3 最坏正文均拒绝。
- **F-C2-003 关闭。** 两段三点的末读及时，第二点解码后相对 5000 ms 的 −1、0、+1 ns 分别为全 good、后两点 bad_timeout、后两点 bad_timeout，超时值为空且原因保留。40 段每段 140 ms 时整轮 5052.55 ms，6 点超时。模拟读允许晚返回，未证明设备能按期取消。
- AC05 另覆盖 32/33、40/41 段，200/201、6400/6401 B，跨段缺失、坏头、实际准入、合成 S7 Transport、保存、重开、按 ID 与值逐点冻结和回执、同组两 DB 分开确认及第二份插入失败回滚。90/100/140 ms 每段时 original 778 整轮 3108.69/3454.22/4774.69 ms，pressure 778 为 2554.53/2809.54/3910.94 ms，compact 1024 为 1041.31/1152.18/1594.13 ms，均全 good。
- AC06 其余回归含旧历史、来源绑定、unknown 显式重绑、进程异常退出重开、ACK 写故障和非法回执。400 MiB 任务配额、100 ms 配置周期下连续提交，三组实际主库增量依次 13369344/13496320/13385728 B，第 22/22/18 轮阻断，保留 21/21/17 pending。重开冻结总量 3019431/3079831/2837831 B 未变。混合回环成功轮分别为 9 GET / 5 次 v3 POST、5 GET / 5 次 v3 POST，失败协商零试写，v2 各两份完成，v3 各两份按原文重试确认。
- DAA 根 `pnpm exec node --test tests/*.test.mjs` 63/63、`pnpm run build --outDir "$TMPDIR/dist"` 和 QA 构建目录 `TMPDIR=$PWD node ../../dev/c2ui/ui.cjs` 均退出 0。保留 Rollup 注释和 chunk 大小警告。隔离 Chrome 模拟 IPC 双语复核 778 点、8/40 段、1556/6400 B、运行 v2 与草稿 v3、保存重读及切回省略。双语 PLC 321、common 718 个键对应。限定 rustfmt、git diff --check 与 git diff --cached --check 通过。未复跑含历史基线失败的全量测试或全 crate 格式化，未验证真实 WebView、主机断电、现场 PLC 或生产时限。

- 驱动 feature 下的准入及两项截止共 3 项通过，退出 0。独立接收端第一次自动审批超时未执行，拆出离线逐点核验后重试获准。用 `python3 -B -` 的 ThreadingHTTPServer（PID 52164，127.0.0.1:57477）按[回环说明](evidence/r2/c2/queue/README.md)分别执行 `cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture`，四次及外层均退出 0。original、pressure、compact、precision 实收 150998/154018/177388/1407 B，原文与冻结文件相同、SHA 正确，均 1 次 POST 后确认。precision 首次能力 GET 等待 16 s 无回复，顺序为 GET、GET、POST。另用 `python3 -B -` 根据公开 TSV、三组生成规则和名称序号交叉检查 778/778/1024/6 个点的唯一 ID、类型、值、负零符号、质量和 +08:00，退出 0。未连接 PW。

## C2 QA2 交接与资源

交回 Development。未使用真实配置、用户库、Docker、设备或 D，未迁移、发布或部署。目标环境不放行。测试进程、临时接收端和浏览器均已退出，内置随机端口未全部输出。成功夹具自行清理部分 profile，保留仓根 `.local/ARCH-PLC-004/r2/qa/c2b/` 内失败合成库、四组匿名输出、构建和日志及同级 daa-target 缓存供复核，待终验、证据留存且无依赖后由主协调定向清退。

## r2 C2 QA1 历史交接

> Status: qa_failed
> Handoff: aiis-ics-arch::ARCH-PLC-004 r2 C2 QA1 退回 Development 处理 F-C2-001 至 F-C2-003。重新交接后须由新的 fresh-context Verification 复核。C3 暂停。

# r2 C2 · QA1 · 2026-12-21（Asia/Shanghai）

**qa_failed。** AC05 的最坏准入和整轮截止、AC06 的历史样本详情合同均有实现缺口。其余实测分项见下文。无待解除的环境阻塞。保留 C1 结论，尚未进入 C3、r2 终验或真实环境切换。D 不动。

## 验证对象

在 [C2 开发交接](tasks.md)后以独立 fresh context 核对[批准范围](spec.md)、三文件历史、根与作用域契约、实现、工作树差异及 [AC05](evidence/r2/c2/core/README.md)、[AC06](evidence/r2/c2/queue/README.md) 自检与输出。正式树已整合，未提交，HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。spec、tasks、[C2 清单](evidence/r2/c2/working-tree.sha256) 的 SHA-256 依次为 `0a03a93562b90ff42357bbb3ec9603bfcf8b2a02205149a089e7af8c5c3a7bbc`、`cacf7c880b1840f52d43bfc446adcb6f957ba73f5ae1c103b0a2ddba8bc79ecd`、`3b439a3afa2738a1ac438bd8101eb68ea6afc3fa1031d46e5a115ffb04ceddab`。仓根 `shasum -a 256 -c` 复核交接清单 35/35、队列子清单 5/5。DAA 的 `git status --short -uall` 与清单路径集合相等。yaml_migration.rs 与 tia_source/tests.rs 各一行仅为相邻测试初始化，SQLite DDL、版本、依赖未变。主协调索引与并行文档未纳入实现判定。QA 仅写本清单。

## 退回 Development 的三项问题

### F-C2-001 · AC06 / R2-06 · 历史样本 IPC 错报合同

[daa_get_sample](../../automation-world/data-acquisition-agent/src-tauri/src/commands/local_acquisition.rs) 第 205–207 行经 services/local_queries.rs 第 73–75 行进入 [Stores::sample_chunk](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/runtime.rs) 第 368 行。查询不取 contract，所有已有上传记录都写死 `sampleUpload.protocol = "plc-facts/v2"`。同一条 v3 记录经 [daa_get_delivery 对应的 get_sample_upload](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/sample_upload.rs) 则返回实际 v3。前端 useLocalAcquisitionConsole.ts 第 782、789 行的样本首段和续块均走错误路径。

用默认特性编译出的测试程序设置 `DAA_AC06_CRASH_CHILD=1`，运行 `--exact infrastructure::local_store::sample_upload_tests::ac06_crash_rebind_and_ack_reserve --nocapture`，子进程按设计退出 73。用 `python3 -B -` 以 mode=ro 联查专属 SQLite 的 sample_uploads、samples 和 configuration_contexts，重算正文和上下文摘要，退出 0。样本 `df35b929-6f51-49f6-8dc1-4a59df911424` 的 inflight 行和正文均为 v3，目标为 127.0.0.1:8001 的 v3 固定路径，正文 SHA-256 为 `26e6d7e19a7abf8a243b9de6acd0073c88b18b5fa74265269a9ce2e743e5b284`。同库另一条 prepared 为 v2 /custom。IPC 结论由实际行与无条件构造代码确定，未启动原生 WebView。返工后须对照同一 ID 的冻结版本、列表、详情、样本首段与续块，重开及 ACK 后也要一致。

### F-C2-002 · AC05 / R2-01、05 · 默认 v2 缺少最坏请求准入

[validate_for_runtime](../../automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs) 第 665–687 行仅在 `if v3` 下估算请求。默认 runtime 4 组只核点数、读取和本地预算，到 [build_with_identity](../../automation-world/data-acquisition-agent/src-tauri/src/domain/sample_upload.rs) 第 416–422 行才按实际正文拒绝过大的 v2。合法最坏原因可越过 524288 B。

独立 `python3 -B -` 基于下述 compact-worker/sample.json 复算，按 name 排序取前 512 个连续 INT，合同置 v2，唯一名称右补 X 至 100 B，各点 value=null、quality=bad、reason 为 128 个 U+0001。保留其余身份与时间。按 `json.dumps(o,separators=(',',':')).encode()` 计得每点 1031 B，完整请求 **528707 B，超过 4419 B**。点数 512、6 段、1024 B 均合规，本地估算低于同布局 1021 点已通过的上界。domain/facts_wire.rs 第 320–328 行和 PW v2_domain.py 的 text_field 接受该长度与内容。此为合同边界推导，当前调度器通常只生成短错误码，未观察到现场超限或超限 POST。须验证新激活配置的 v2 最坏界及拒绝原因，并保持历史旧配置、已激活上下文、无标识未组包轮与已冻结账本可重开、原字节不变，不能将新准入追溯用于拒读历史。

### F-C2-003 · AC05 / R2-01、05 · 最后一段返回后未核整轮解码截止

[collect](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_scheduler.rs) 第 93、103 行在读前、读后核单调时钟。最后一次读后检查通过后，第 138–208 行拼接、解码、组轮直至 finished_at 无截止判定。[LocalEngine::io](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_supervisor.rs) 第 182–189 行只登记、移除在途项，第 543–556 行随后提交，runtime.rs 第 178 行起按点质量汇总。故末读检查时为 4999 ms、后续解码耗时超过 1 ms 且值均正常时，超时轮仍可记为全 good。此为控制流反例，未用真实时钟强制抢占线程。现有 5000 ms ±1 ns 测试只覆盖 expired 函数，40 段延迟测试覆盖读越界。请增加末读及时而解码期间恰到或超过期限的确定性验证，保留截止前已完成的独立正常点、完整成员和超时点的 bad/null 原因，不可把此前正常点全部改坏。

## 实测与回归

Darwin arm64，Cargo / rustc 1.89.0，离线锁文件。仓根设 `q=$PWD/.local/ARCH-PLC-004/r2/qa`、`export TMPDIR=$q/c2a CARGO_TARGET_DIR=$q/daa-target`，建立 TMPDIR 后在 automation-world/data-acquisition-agent/src-tauri 运行。以下最终运行均退出 0。混合队列首次沙箱监听被拒，退出 101，获准后限本机回环重跑。

```sh
cargo test --locked --offline --lib -- full_db_tests domain::sample_upload local_scheduler::strict_deadline --nocapture
cargo test --locked --offline --lib full_db_tests::quota -- --ignored --nocapture
cargo test --locked --offline --lib -- sample_upload local_delivery facts_http --test-threads=1
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
cargo test --locked --offline --lib -- ac06_crash_rebind_and_ack_reserve fair_groups_skip_ticks_and_full_timeout_quality lreal_decodes_binary64_and_rejects_invalid_wire_values --nocapture
cargo test --locked --offline --features rust-snap7-driver --lib -- full_db_tests::admission local_scheduler::strict_deadline
```

- 依次 16、1、68、1、3、2 项通过，各批有重叠。首批忽略的 quota 已单跑，第三批忽略的两个回环均已实跑。实际配置激活、合成 S7 Transport、分段解码、SQLite、重开、逐点 ID 和值、逐 DB 确认通过。禁止交换 DB 成员、缺失另一 DB 清单、第二份 INSERT 失败时整轮回滚。原布局加 128 INT 同组 35 段，两份分别冻结 150971、22332 B。32/33、40/41 段，200/201、6400/6401 B，长名 1021/1022 本地预算边界及两者 v3 请求拒绝均符合预期。跨段缺失、坏头、负零、REAL/LREAL、可选舍入和错过周期不追读通过。
- 下表为 AC05 实测，耗时含解码、不含保存或网络，九轮全 good，最大 4767.50 ms。40 段每段 140 ms 时 5035.27 ms，6 点超时。另按 400 MiB 配额、配置周期 100 ms 连续提交与冻结，未等待周期。事务后 journal 为 0，首次阻断前共保留 21、21、17 份 pending，重开总数和冻结字节不变。原配额仍停采，同一实测用量按 1 GiB 复核满足恢复条件。检查 80/90/70%、四轮、journal、维护、ACK、配置、日志、卷空间和串行投递独立预留。未实际耗尽主机磁盘。

| 布局 | 段 | 90 / 100 / 140 ms 每段的整轮 ms | 运行库增量 B | 冻结 B | 预留 B | 首阻轮 |
|---|---:|---|---:|---:|---:|---:|
| original 778 | 33 | 3092.81 / 3440.80 / 4767.50 | 13369344 | 3019431 | 364236120 | 22 |
| pressure 778 | 27 | 2510.76 / 2797.44 / 3883.00 | 13496320 | 3079831 | 364490320 | 22 |
| compact 1024 | 11 | 1047.02 / 1135.69 / 1577.81 | 13385728 | 2837831 | 364711720 | 18 |

- AC06 混合两轮各两 DB，真实 LocalEngine worker 的旧、新服务场景分别 9 GET / 5 次 v3 POST 和 5 GET / 5 次 v3 POST。404、302、无效 JSON、上限错误未试写，旧 v2 的 /custom/samples 两条仍完成。断连、错版回执、路由 404 后原字节重试，两条 v3 各需 2 或 3 次，重开按四个唯一 ID、URL、摘要和确认核对。v1 历史只读、旧上下文与未组包轮、首次绑定、unknown 显式重绑审计、来源拒绝、回执事务失败均有通过项。exit(73) 后重开 unknown，零空间拒派，停采时允许有余量的单条重放，ACK 写失败未误确认，重开匹配 duplicate 后只确认一份，剩 3 pending，前后主库均 360448 B，回执 219 B。
- 另用 `python3 -B -` 启动独立 ThreadingHTTPServer（PID 15434，127.0.0.1:51774），按[复跑说明](evidence/r2/c2/queue/README.md)设置 DAA_C2_RUN、PORT、KIND，逐组运行 `cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture`。四次及外层均退出 0。接收原文与冻结文件逐字节相等，独立按名称序号、公开 TSV、压力布局及精度常量核对全部值、唯一 ID、good、时间 +08:00、SHA 和 ACK。original、pressure、compact、precision 分别 778/778/1024/6 点与 150998/154018/177388/1407 B。precision 首次 GET 等待 16 s 不回复，实际次序 GET、GET、POST，重查成功才发送，attempt=1。前三组另以三项身份各 128 个引号、非字符串点各 128 个全转义原因复算为 737289、740275、961558 B，低于各自 v3 估算 765379、765383、994304 B。未向 PW 或真实设备发送。
- DAA 目录 `pnpm exec node --test tests/*.test.mjs` 63/63 及 `pnpm run build --outDir "$TMPDIR/dist"` 退出 0，保留 Rollup 注释、chunk 大小提示。审阅并从 QA 构建目录执行 `TMPDIR=$PWD node ../../dev/c2ui/ui.cjs` 退出 0。隔离 Chrome 双语模拟 IPC 验证 778 点、8/40 段、1556/6400 B、运行 v2 与草稿 v3、保存重载及切回省略。非原生桌面验证。
- 限定 `git diff --check`、`git diff --cached --check`、开发所列六文件 `rustfmt --edition 2021 --check`、双语键集合与写入前 152 个相对链接目标检查均退出 0。全 crate `cargo fmt --check` 退出 1，涉及既有 local_decode.rs、sample_upload_tests.rs 旧段以及新增 full_db_tests 的 mod.rs 排序。未改格式。未重跑 DEV 报告中含历史两项基线失败的全量测试，未验证主机掉电、现场时限、原生安装包、真实库迁移、部署或生产可用性。

## C2 QA1 交接与资源

退回 Development 按原范围修复并提供新摘要和定向回归。重新交接后另起 fresh-context Verification。正式树尚不能按 r2 放行，C3 和 Human Owner 终验待办。合成 HTTP、worker、浏览器和测试进程已退出，成功测试自行移除部分临时 profile。内置测试用随机回环端口，未输出全部端口或 PID。保留仓根 `.local/ARCH-PLC-004/r2/qa/c2a/` 的日志、构建、四组匿名输出、失败及核对用合成 profile 和同级 `daa-target/` 编译缓存供返工复测。终验、证据留存且无依赖后由主协调定向清退。本轮无 Docker 操作。

## r2 C1 历史交接

> Status: qa_passed
> Handoff: 仅 aiis-ics-arch::ARCH-PLC-004 r2 C1 AC03–04 独立通过。按已批准分阶段顺序交主协调安排 C2。r2 整体验证和 Human Owner 终验待办。

# r2 C1 · QA1 · 2026-12-21（Asia/Shanghai）

**qa_passed，仅限 AC03–04。** 无阻塞或待返工项。按[批准规格](spec.md)第五至七节，C2 可进入开发，C2、C3 均未在本轮实施或验证。AC05–07、C3 交接时的全链回归与 r2 Human Owner 最终验收仍待办。D 排除。

## 验证对象与环境

独立 Verification 在 [Development 交接](tasks.md)后以 fresh context 读取根契约、作用域文档、完整三文件、当前实现、diff、测试和匿名输出。正式工作树已整合，HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，本候选未提交。spec 和 tasks 的 SHA-256 分别为 `0a03a93562b90ff42357bbb3ec9603bfcf8b2a02205149a089e7af8c5c3a7bbc` 和 `1341e62f7c14dd26742198884dca58751cc864a58a37afcbdab6236f2245b9cb`。复跑前后用仓根 `python3 -B -` 按交接算法复算 46 文件，均为 `693f3bd34dfce0bd53f93917f0738f8c00aec1e481bf3b6a706a563fafe8ed2b`。

- `git status --short -uall`、`git diff`、`git diff --check`、`git diff --cached --check` 和 `git diff --exit-code HEAD -- 'contracts/published/http-api/**/*.json'` 退出 0。旧合同 JSON 未改。C0 两入口与 r1 QA2 摘要一致。区分主协调索引、ARCH-BE-018 并行文档和本次两条新增路由及读取快照。未见 C1 超出批准路径。正式树仅写此文件。
- Darwin arm64，后端锁定环境 Python 3.13.3。仅在主协调登记的 QA 专属 MySQL 8.4.6 回环 `127.0.0.1:35442` 验证，UUID 与独立配置一致，时差 28800 秒，max_allowed_packet 为 67108864 B。旧程序来自 HEAD 归档，两个 QA 新程序副本各核对并内存编译 591 个正式 Python 文件，全部逐字节一致。演练用的空后继仅在集成副本内。无真实环境配置或真实库迁移。

## 复跑与交叉检查

在 `platform-world/backend-python` 按[独立复跑说明](evidence/r2/c1/README.md)执行下列命令。首次沙箱访问 uv 缓存受限，退出 2，尚未创建用例。经审批原命令重跑退出 0。

```sh
uv run --frozen --no-sync python -B ../../plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c1/run.py --role qa --tag a1
```

QA report SHA-256 为 `845edcdaa3a89eba0684ec2af172fb609feebfc73172fa3c305fa28602744c7e`。仓根 `python3 -B -` 逐项比对 [DEV a6](evidence/r2/c1/dev-a6.json) 和 QA 的 89 条 HTTP 路径、状态和错误码，均一致。200 共 51 次，403/404/409/410/413/415/422/503 分别 2/1/6/1/4/2/12/10 次。另在后端根用 `uv run --offline --frozen --no-sync python -B -` 和 PyMySQL 复核同一 UUID、两库的列定义、触发器、历史、事件和 latest，仅 SELECT。均退出 0。

在仓根设 `root=$PWD`、`q=$root/.local/ARCH-PLC-004/r2/qa`。用后端 `git ls-files -co --exclude-standard | grep -v isolated | rsync -a --files-from=- ./ "$q/unit/source/"` 生成测试副本，使用 .env.example，父目录 contracts 链接正式合同。进入副本，TMPDIR 和 uv 缓存置于 q 下，UV_PROJECT_ENVIRONMENT 指向后端已有 .venv，TESTING=True、PYTHONPATH=.。以下命令退出 0。

```sh
uv run --offline --frozen --no-sync python -B "$root/plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/contracts/verify.py" "$root/contracts/published/http-api"
uv run --offline --frozen --no-sync python -B -m pytest -p no:cacheprovider -q -rs --basetemp="$q/pytest" -m no_db -k "not test_business_runner_accepts_only_guarded_previous_and_successor" tests/test_plc_facts_v2.py tests/test_acquisition*.py
```

178 通过、2 跳过（退役 BE012 B 和历史独立库夹具）、1 排除（旧 guard 限 /private/tmp），未把这些项记为通过。向量 1 正 6 反、两回执、能力、Schema、OpenAPI 和双语索引通过。另用同环境 `python -B -` 检查 create_app().openapi() 实际装配 v3 两路由、两种回执精确相等、重复键/非法 UTF-8/NaN 拒绝及三个证据脚本无参帮助，退出 0。仓根 Python 检查任务包、维护说明、模块与相关合同文档相对链接目标，无缺失。

## AC03 · 通过

- `arch_plc004_qa_fresh_a1` 空库安装成功。另一库 `arch_plc004_qa_upgrade_a1` 从唯一前驱 c716ab3d90ef 升级。迁移检查停写声明、目标、九表、键与辅助索引、激活和历史触发器。未声明停写、错列和模拟 DDL 已执行但版本未进均拒绝。确认夹具空列后仅撤回合成列重演，未 stamp。缺列或错列时新程序能力、latest、两版 POST 均 503，历史、latest、事件、流保持不变。
- 两库最后均为 e4122104c101，新增列 varchar(16)、ascii_bin、可空、默认 NULL，append、immutable、expiry 三个触发器在位。原 512 点行逐列及原文摘要相同。旧程序扩列前后均成功写 v2，重复不补列。无关后继 a00000000001 下旧 profile 仍可运行。历史修改报 1644，已有版本记录时拒绝降级。直接查询 seq 1–4 依次为 NULL、NULL、v2、v3。升级库留存 25 行，按上述合同类别为 2、7、16 行，关联事件缺失或关键身份、有效期不符为 0。
- 实际登记、接管及 observation_evidence.confirm_task 第 513 点成功。显式维护服务按实际后继校验，plan 和 apply 均 2 行 421 B。历史清退后 DB 33 仅 P0001 仍有效并可由 latest 读取。

## AC04 · 通过

- 旧服务接受 v2，能力返回 404 后合成客户端未试发 v3。新服务同时接受 v2、v3。核对能力四字段。0、1025 拒绝，1、512 两版成功，513、1024 仅 v3 成功。两组 778 分别以公开类型顺序和压力类型构造，历史逐点相等。524288 B、1048576 B 各自减一、等于、加一，定长与分块均为成功、成功、413，成功原文摘要匹配。错版、重复 ID、越界值、媒体错误和过期均拒绝。受保护目标 403，v3 消费专用头 422。
- 旧程序 latest 累积至 514，纯 v2 增至 515，混合后 515 点来自序列 2、3、4。迟到不倒退，接管后旧代次上报 403，旧 1023 点仍在表中但不再可见。v3 详情和授权 next 缺省分别返回 409 及各自 full_sample_required，显式读取均得到同一份 513 点、版本相符，游标未变。NULL 旧行协商与默认形状、未知版本拒绝另有单测。
- 同文并发一次创建、一次重复，只有一行历史和一个事件。异文、跨版本、复用序列及复用身份均 409。丢弃回执正文后原文重放为 duplicate。事件或 latest 故障分别 503，四表回滚。末点持锁期间读取与提交前完全相同，提交后 1024 点均为序号 50004。复核事务源码的提交结果不明分支，未模拟实际网络故障。
- COM_QUERY 1121 个，最大 199681 B。32 次提交从 ORM after_begin 到 after_commit 的常规中位数 12.59 ms，最大 147.28 ms。脚本取排序后上中位数，报告为 13.83 ms。隔离实例累计行锁等待 2 次、141 ms。最大 HTTP 响应正文 260147 B。均为本机合成值。HTTP 使用 manifest 和合成管理员身份，消费者执行实际授权与租约。未验证整站登录、代理、设备、生产时延、真实 DAA/SMA 或目标部署。目标环境仍需另审迁移并先切换全部读服务。

## C1 交接与资源

七个 QA 回环服务均已退出，PID/端口为 92105/58312、92174/58334、92205/58341、92235/58348、92303/58376、92333/58385、92334/58391。QA 未操作 Docker 或执行清退。保留 `.local/ARCH-PLC-004/r2/qa/` 下 integration/a1、unit、缓存、日志及合成配置，QA 容器 `arch-plc004-r2-qa-02791c4` 和上述两库，连同 [DEV 登记资源及匿名卷](tasks.md)供复查。主协调按专属资源授权及后续依赖定向清退并复核，正式证据不依赖其保留。

## r1 C0 历史原件

> Task ID: ARCH-PLC-004
> Revision: r1
> Status: owner_accepted
> Owner Role: QA / Verification
> Allowed Writers: QA / Verification, Human Owner
> Handoff: Human Owner 已终验 aiis-ics-arch::ARCH-PLC-004 r1 C0。主协调负责资源收尾，PM 起草 r2，C1–C3 实施另审，D 不动。
> Workflow Mode: STD
> Execution Mode: agent_team_same_session
> Task Namespace: aiis-ics-arch

# C0 独立验证

## QA1 · 2026-12-21（Asia/Shanghai）

**qa_failed。** AC01、AC02 的离线数据复核通过。证据脚本入口未满足[根契约第 5 节](../../AGENTS.md)的裸运行要求，退回 Development。无环境阻塞，尚未进入 Human Owner 终验。

### F-C0-001 · 入口在校验参数前读取夹具或异常退出

在 `evidence/c0/` 运行 `python3 run.py` 和 `python3 probe.py` 均退出 1，报 `IndexError: list index out of range`，未显示帮助。[run.py](evidence/c0/run.py) 第 33–43 行先读取公开 TSV，至第 209 行才访问缺失的参数。[probe.py](evidence/c0/probe.py) 第 7 行直接取参数构造工作目录。两者都须在读输入、构造写入路径或调用子进程前处理无参数情况，只显示帮助。

同处需注意，探针第 8 行仅靠 assert 限制 dev/qa。以 `python3 -` 对源码做 `compile(..., optimize=0/1)` 和 `dis.get_instructions` 静态检查，退出 0，成员检查从 1 条变为 0 条。未以非法路径运行。交接已明确禁用优化模式，本轮复跑断言有效。返工请使用显式参数校验守住任务目录，保留正常复跑与结果对照，并复查空参数和非法参数均不开始测量。

### 验证基线与命令

- 在 Development 交接后以独立 fresh context 读取 [r1 批准范围](spec.md)、[开发交接](tasks.md)、四份证据、正式源码与索引。仅 C0。初查 HEAD 为 `2dd517de3b112229d1a0bef725c751d5e0e935cf`，八份索引有修改，六份任务文件未跟踪。期间 HEAD 变为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。QA 未操作 Git 写入，未核实提交者或远端。前后 `shasum -a 256` 六文件一致，spec 为 `7ccc5b43810c8dc68ca6bde1ba066fea6161eb7a5b45e107575a1fd0edf829af`，tasks 为 `110235c75bc1948c2594a0f8a375e74dde608dc3806f96af5ba2ae2e69b0a161`。
- `git status --short -uall`、`git diff -U0`、`git diff --stat 2dd517d..02791c4`、`git diff --check 2dd517d..02791c4`、`git diff --cached --check`、`git diff --check` 均退出 0。提交差异仅上述 14 个文件，随后四份 PLAN 的任务链接已由 tasks 调整到 spec。根及 AW 的 PLAN 和任务目录均对应本任务。写入本记录前 `python3 -` 检查规格、交接及相关索引 46 个相对链接目标，退出 0。正式树已整合测量材料，产品、在库测试、依赖和合同无变化。
- Darwin arm64，Python 3.9.6（`assert __debug__` 有效），Cargo 和 rustc 1.89.0，离线缓存。在 `evidence/c0/` 依次运行下列命令，均退出 0。隔离 crate 通过 [probe.py](evidence/c0/probe.py) 与 [measure.rs](evidence/c0/measure.rs) 调用现役 DAA 纯计算函数，Cargo 使用 `--offline`。结果与 [result.json](evidence/c0/result.json) 逐字节一致，SHA256 为 `6a73602123eae107b0de48b1e0561d32a8871d7af0ca592a9dd6e3c7fb438b0c`。

```sh
rustfmt --edition 2021 --check measure.rs
mkdir -p ../../../../.local/ARCH-PLC-004/qa
python3 run.py qa > ../../../../.local/ARCH-PLC-004/qa/result.json
cmp result.json ../../../../.local/ARCH-PLC-004/qa/result.json
shasum -a 256 ../../../../.local/ARCH-PLC-004/qa/result.json
```

### AC01 · 通过

在仓库根以 `python3 -` 独立构造八组输入，调用 QA 的 `target/debug/probe`，不导入生成器。逐组核对输入摘要、区间合并、分段、跨段成员、清单与样本摘要、配置估算和实际编码。按字段重建请求，独立重算两组 778 的 IPC 各块与平台各层字节。另按 1524 B 满转义串和余数重建六份临界正文并核对摘要、原函数及候选判断。联合 AC02 断言退出 0，输出 `PASS 27 cases 6 body limits`。

| 全启用组 | 跨度 / 有效 B | 连续区间 / 段 / 跨段点 | 样本 + 清单 = 轮 B | 上下文 / 最大 IPC B | 请求 / 历史 / 详情 / next B |
|---|---:|---:|---:|---:|---:|
| 公开 TSV 回归 | 4564 / 4552 | 13 / 33 / 10 | 441167 + 36115 = 477282 | 356478 / 620866 | 139519 / 139716 / 139664 / 139974 |
| 匿名压力 | 5052 / 5043 | 3 / 27 / 17 | 441289 + 35169 = 476458 | 356103 / 619938 | 140020 / 140217 / 140165 / 140475 |

两组均为 BOOL 34、INT 481、REAL 251、STRING 12。回归留 12 B 空隙，压力留 9 B，后者 12 个 STRING[254] 均满且跨段。两组最长段 200 B。回执 duplicate 均 191 B。latest 批次模型、回包和 browse 首 100 项分别为 334994 / 252852 / 38504 B、335495 / 253353 / 38168 B。与 PW 的 stored_points、latest_item、sample_detail、read_next 字段对照，批次沿用开发记录的近似 JSON，next 仅按等长身份估算。SMA 4 MiB 减去 next 分别余 4054330、4053829 B。

1、512 点旧组包成功，512 点正文 89906 B 与模型一致。0、513、两组 778、1024、1025 返回 sample_incomplete。候选在这些基准组中仅拒 0 和 1025。524287 / 524288 / 524289 B 旧字节门禁通过、通过、拒绝，候选均通过。1048575 / 1048576 / 1048577 B 旧门禁均拒，候选通过、通过、拒绝。字节探针不验证 HTTP 接收或可采集性。

### AC02 · 通过

- 核对 [DAA 准入](../../automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs)、[整轮计时](../../automation-world/data-acquisition-agent/src-tauri/src/services/local_scheduler.rs)和[容量预留](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/capacity.rs)。27 组逐一断言段数门禁、读取字节、编码门禁、90/100/140 ms 延迟、页增长以及缓冲最后可容一轮与下一轮的严格不等式。200/201 B 为 1/2 段，6400/6401 B 为 32/33 段，后者仍超总量。32/33、40/41、48/49 的段数门禁与时限分开判断。
- 两组旧版先受 512 点限制，回归另超 32 段。预留 500 ms 后每段平均须低于 4500/段数 ms。按每段 100 ms 两组为 3800/3200 ms，40 段候选覆盖，48 段满载已达 5300 ms。紧凑 1024 的估算 1909674 B，100 B 技术名改为 2102186 B，超 2 MiB 5034 B。该布局 1021 可容、1022 超限，不能推广到所有 1024 点配置。
- 按 1 GiB、初始 16 MiB、每秒一轮、净增按两倍轮与正文合计向上取整到页，旧页逐页计 journal，另预留 320 MiB（四轮在途、维护及 ACK）。两组均 4453171200 B/h，4 KiB 和 64 KiB 扇区独立反算 156 和 14 秒。80% 告警，90% 或预留不足停采，恢复须低于 70% 且仍满足预留。仅为断网模型，实际设备、代理、SQL、磁盘增长和恢复待另审。

### Handoff 与资源

交回 Development 处理 F-C0-001 并重新交接。保留本轮结果供下一轮独立验证。Human Owner 最终验收待定。AC03–05 未执行，C1–C3 另审，D 未动。未接触客户材料，未启动服务或连接网络、设备、数据库，无部署或迁移。目标环境仍限旧版。

本轮无回收。保留 `.local/ARCH-PLC-004/qa/` 下的隔离 crate、构建缓存与结果副本，以及 Development 的 `.local/ARCH-PLC-004/dev/` 供返工复核。正式证据不依赖临时目录。终验后由主协调确认无依赖再定向清退。

## QA2 · 2026-12-21（Asia/Shanghai）

**qa_passed，仅限 r1 C0。** F-C0-001 已关闭，AC01、AC02 独立复核通过，无阻塞。上文保留 QA1 的 `qa_failed` 原判及证据。待 Human Owner 终验。

### 返工基线与入口复验

新的 fresh-context Verification 复核了[返工交接](tasks.md)、完整任务包与四份证据。正式工作树 HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。核对 `git diff --stat 2dd517d..02791c4`、`git diff -- plans/ARCH-PLC-004-full-db-acquisition`、`git status --short -uall` 和 `shasum -a 256` 均退出 0。提交范围与 QA1 记录一致，本任务未提交返工为下表三项。spec、measure.rs 与 result.json 相对 HEAD 未变。根和 AW 索引由主协调同步，PW 另有无关任务文档，未纳入本次判定。

| 返工文件 | SHA256 |
| --- | --- |
| tasks.md | `3722572cad4b59e87394c0618c9a9a89d37dda0a218b5c2a46d931243c6f14c5` |
| evidence/c0/run.py | `9923fbfa2194b033f8e545e7a5b6cfd07fd6d50d53434e5f955bf209056cd47a` |
| evidence/c0/probe.py | `2c525b11b59296208950ad2e8a5e5aadf83b5b0eaf900c7dd4290ec0b01a4630` |

Darwin arm64，Python 3.9.6，Cargo / rustc 1.89.0。在 evidence/c0 用 `python3 -` 驱动 subprocess，分别直接执行与用 `-B -c` 加 sys.addaudithook、runpy 复核。两个脚本各通过 68 项，外层退出 0。普通、-O、-OO 下无参、-h 和 --help 仅显示相同帮助，退出 0。bad、../bad、双角色、未知选项、分隔符后非法路径、空字符串和大写 QA 退出 2。两种优化模式显式 dev 或 qa 也退出 2。均无 traceback，未触发夹具和探针输入读取、写文件、建目录或启动子进程的审计拦截。源码确认先执行 argparse 白名单与优化模式检查，再定位输入与工作目录。

### AC01、AC02 回归

在 evidence/c0 复用 QA 离线缓存，以下命令均退出 0。新输出与正式结果及保留的 QA1 副本逐字节一致，SHA256 同 QA1 的 `6a73602123eae107b0de48b1e0561d32a8871d7af0ca592a9dd6e3c7fb438b0c`。

```sh
q="$PWD/../../../../.local/ARCH-PLC-004/qa"
rustfmt --edition 2021 --check measure.rs
export CARGO_NET_OFFLINE=true TMPDIR="$q"
python3 run.py qa > "$q/result-qa2.json"
cmp result.json "$q/result-qa2.json"
cmp "$q/result.json" "$q/result-qa2.json"
shasum -a 256 "$q"/result*.json
```

仓库根 `python3 -` 不导入生成器，独立重建八组输入，直接调用 QA 的 target/debug/probe。退出 0，输出 `PASS 8 input sets, 2 full layer checks, 6 boundaries, 27 cases`。

- **AC01 通过。** 复算排序区间并集、逐段覆盖、输入与样本摘要、编码、清单、上下文、请求和组包判定。两组 778 的全层结果与 QA1 表相同，含 IPC 每块、历史、latest 批次估算及回包、browse、详情、next、回执。回归和压力分别为 33 与 27 段，跨段 10 与 17 点，请求 139519 与 140020 B。旧组包只接受八组中的 1、512 点，候选基准只拒 0、1025。重建 524288 和 1048576 B 各自减一、等于、加一正文，校验六份摘要与旧函数、候选边界，均含上限。
- **AC02 通过。** 对照 DAA 准入、调度和容量源码，逐组反算 27 组点数、段数、读取量、估算超限、90/100/140 ms 模拟、SMA 余量、页增长和两档扇区最后可容轮与下一轮。两组 778 均先超旧版 512 点，回归还超 32 段。按每段 100 ms 另留 500 ms，40 段档覆盖两组和紧凑 1024，48 段满载超时。长名 1022 点先超编码预算。两组 778 断网估算均为 4453171200 B/h，4/64 KiB 扇区分别为 156/14 秒，条件与 QA1 相同。
- `git diff --check 2dd517d..02791c4`、`git diff --cached --check`、`git diff --check` 及以 2dd517d 为基准对合同、DAA、SMA、AW shared 和 PW Python 的 `git diff --exit-code` 均退出 0。正式树已整合离线返工，产品代码、依赖、在库测试和合同未改。

### QA2 Handoff 与资源

仅交 Human Owner 终验 C0。目标环境仍用旧版限额。40 段仅供下一版评审，不能承诺任意 1024 点或现场时限。未使用客户材料、网络、设备、数据库或服务。实际 HTTP、SQL、磁盘、恢复和现场性能未验，未部署或迁移。AC03–05 未执行，C1–C3 另审，D 未动。

无回收。保留 `.local/ARCH-PLC-004/qa/` 的隔离 crate、工具与编译缓存、QA1 result.json 和 QA2 result-qa2.json，以及 `.local/ARCH-PLC-004/dev/` 供复核。正式证据不依赖临时目录，终验后由主协调确认无依赖再定向清退。

## Human Owner 最终验收

**2026-12-21（Asia/Shanghai）· ARCH-PLC-004 r1 C0 · `owner_accepted`**

Human Owner 原文「好的，ARCH-PLC-004 r1 C0 验收通过，按你的建议参数出一下 C1–C3 的 r2 实施 spec，D 先不动。」

终验仅覆盖 AC01–02 离线容量测量。QA1 失败与 QA2 通过的记录均保留，本次仅登记决定，未追加测试。目标环境仍用旧版限额。PM 按建议参数起草 r2，C1–C3 尚未获实施批准，D 不动。

本次登记未新建或回收临时资源。主协调核对正式证据及依赖后定向清退 `.local/ARCH-PLC-004/qa/` 和 `.local/ARCH-PLC-004/dev/`。
