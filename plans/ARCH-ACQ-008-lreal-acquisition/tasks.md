Task ID: ARCH-ACQ-008
Revision: r1
Status: developer_handoff
Owner Role: Development
Handoff: 正式工作树的 ARCH-ACQ-008 r1 候选、自检及合成实测证据交由 fresh-context Verification。

# LREAL 双精度采集开发交接

Human Owner 于 2026-11-27 批准 ARCH-ACQ-008 r1 按 STD 实施。实施时批准规格 SHA-256 为 `a425d161b997059ffd49482d2ae61ababff08a17d4968744cd776130a3ce3c55`。正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，基准 HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。候选已在正式工作树整合，仍是未提交源码。开始时已有 DAA REAL DIRECT、DS 手工 LREAL 与并行 Backend 能源变更。以 `/private/tmp/arch-acq008-r1.kmTsgl/baseline-status.txt` 和 `baseline-scoped.diff` 区分它们。

## 实现

- DAA 标准非优化 TIA 导入识别 LREAL。共享布局按 8 字节和既有 word 对齐规则计算。DS TIA 维持原扫描入口，DS PLC JSON 保持拒绝 LREAL，手工 DS DB 继续支持原有 LREAL。DAA 当前配置使用现有 config2/runtime4，旧 runtime 的激活校验与 v1 上报类型保持原范围。
- DAA 解码有限 big-endian binary64，诊断和历史详情用类型精度显示，SQLite 保存原始样本。每点可选默认按 PLC 类型上报或最多 1–6 位。指定小数位仅在构造 POST 时做十进制舍入，中点远离零，不补尾零。采集配置版本和首次冻结的请求正文继续决定积压与重试。REAL 默认使用 binary32 往返表示。
- Core 在既有 v2 持久化与消费链中对 LREAL 按 binary64 验证，以内部数字文本保存，向 latest、latest/browse、history 和消费者 next 输出原数字 token。BAD 保留空值和原因。SMA 原生 Acquisition 读取与映射预览复用同一数值文本及质量，并按 f64 验证。六份新快照沿用 URL 和协议版本，15 份此前发布的 JSON 逐字节相同。

## 实际改动

下列 49 个实现和验证文件的逐文件 SHA-256 在 `/private/tmp/arch-acq008-r1.kmTsgl/dev/candidate.sha256`。清单按路径排序，清单本身 SHA-256 为 `57a0813536b9827c8a4d75c8396bf8dcc1d7fb181f8e69d08b186ba39935fd8c`。另有本交接文件。

- `automation-world/shared/tia-import-core/` 内 `src/model.rs`、`src/naming.rs`、`src/parser.rs`、`tests/contract.rs`。
- `automation-world/device-simulator/runtime/` 内 `src/domain/plc_catalog.rs`、`tests/plc_catalog_export.rs`、`tests/source_import.rs`。
- `automation-world/data-acquisition-agent/` 内 `CODE_INDEX.md`、`USER_GUIDE.md`、`USER_GUIDE.zh-CN.md`。
- DAA `src-tauri/src/` 内 `domain/facts_wire.rs`、`domain/local_configuration.rs`、`domain/local_sample.rs`、`domain/point_naming.rs`、`domain/sample_upload.rs`、`infrastructure/local_decode.rs`、`infrastructure/local_store/sample_upload_tests.rs`、`infrastructure/tia_source/parser.rs`、`services/local_point_naming.rs`、`services/local_scheduler.rs`。新增 `src-tauri/tests/fixtures/source-import-lreal/lreal.db.txt`，以逻辑名 `lreal.db` 导入。
- DAA `src/` 内 `app/plc/locales/en-US.json`、`app/plc/locales/zh-CN.json`、`app/plc/views/points/index.vue`、`console/sampleDetails.ts`、`locales/en-US/common.json`、`locales/zh-CN/common.json`。测试 `tests/point-editing.test.mjs`、`tests/sample-details.test.mjs`。
- `backend/` 内 `app/plc_facts/README.md`、`app/plc_facts/README.zh-CN.md`、`app/plc_facts/schemas/v2.py`、`app/plc_facts/services/async_v2.py`、`app/plc_facts/v2_domain.py`、`tests/test_acquisition_consumption_contract.py`、`tests/test_plc_facts_v2.py`、`tests_mysql/test_acquisition_consumption.py`。
- `automation-world/semantic-mapping-agent/` 内 `src-tauri/src/domain/acquisition.rs` 和 `src-tauri/tests/acquisition_loopback_tests.rs`。
- `contracts/published/http-api/plc-facts-v2/` 双语 README、`openapi-acquisition-dev-r5.json`、`schema-acquisition-lreal-r1.json`、`vectors-acquisition-lreal-r1.json`。
- `contracts/published/http-api/acquisition-consumers-v1/` 双语 README、`openapi-lreal-r1.json`、`schema-lreal-r1.json`、`vectors-lreal-r1.json`。

## DEV self-check

| 采集与回读 | 结果 |
| --- | --- |
| AC01 布局和诊断 | 实际 DS 手工 DB501 保存并重开。DS 监听 `127.0.0.1:30102`。独立手写 INT 位置 0、LREAL 位置 2、REAL 位置 10，总长 14 字节。DAA 经配置预览、导入、命名、地址确认、激活与 Snap7 读取，诊断和样本详情均为 `1.2345678901234567`。Shared 测试覆盖超限，DS TIA 实际消费者拒绝同一夹具，PLC JSON 拒绝 LREAL 导入与导出。 |
| AC02 同样本到 SMA | DAA 冻结样本 `c02be5a0-5fbf-400b-b474-439fae9cda14` 的原 POST SHA-256 为 `f2550117e4d2db4de306faf664e2405c4a998f38d299fce398b4d4270bb84d36`。临时 Python 验证驱动发送该原字节至真实 Core HTTP `127.0.0.1:54020` 和隔离 MySQL。数据库原哈希相同。latest、latest/browse、history 和授权 next 的 LREAL 位模式均为 `3ff3c0ca428c59fb`。SMA 原生 Acquisition 从同一个 Core 服务读取同样本并生成改名后的 JSON 数字预览，范围止于预览。发送点是验证驱动。另测 DAA 原生 HTTP worker 用原有样本实际派发、拒绝错误回执、保留冻结字节并在重试后接收回执。 |
| AC03 舍入和配置 | DAA 走普通保存激活、收集、冻结、重开。用同一合成二进制布局覆盖默认、1、4、6 位与切回默认。采集及详情保持 `23.456789012345`，4 位 POST 是 `23.4568`。回归覆盖正负中点、进位、有限大数、科学计数、REAL 与超出范围拒绝。DAA Chrome 用中文浅色 1440×900 和英文深色 1024×768，实际控件选并保存 4 位，诊断显示原精度。浏览器使用合成 IPC。 |
| AC04 值域及错误 | DAA 解码覆盖负零、最小次正规、最大有限值、错误长度、NaN、正负无穷。真实 MySQL 按字面保留负零、`5e-324`、`1.7976931348623157e+308` 与 `2.000010001E+140`。无效数字、类型及质量组合由单元或 MySQL 路径拒绝。拒绝请求后只有一条原样本和消费事件。 |
| AC05 版本与重试 | 真实 SQLite 回归旧 REAL 采集版本、冻结，新增 LREAL 版本切换、重开、保留未知记录的原文及 SHA。真实 MySQL 同原字节返回 `duplicate`，同身份改正文返回 409，来源越界及无服务令牌承接原有拒绝。实际消费租约、待投递、ACK 和失回执恢复另有隔离回归。 |
| AC06 兼容与交付 | 两个前端构建通过，Rust 原生定向和 Tauri 编译通过。Core 新 OpenAPI/Schema 与实际模型相等，向量与数值词法核对通过。旧 JSON 全字节相同，新 JSON 可解析，新增本地文档链接有效。测试环境的已知独立失败见下文。 |

### 命令与结果

- Shared TIA 执行 `cargo test --offline --locked`，9 项通过。DS 在 `runtime/` 执行 `cargo test --offline --locked --features test-automation --test plc_catalog_import --test plc_catalog_export --test source_import --test apply_retention --test typed_rules -- --test-threads=1`。Apply 5 项、导出 14 项通过。目录导入 7 项通过，1 项已知失败。定向重跑目录导入、TIA、typed_rules 的剩余 19 项通过。
- DAA 在 `src-tauri/` 执行 `cargo check --offline --locked --features rust-snap7-driver`，并用相同 Cargo 选项运行 `--lib local_store::sample_upload_tests` 22 项、`--lib domain::sample_upload::tests` 8 项、`--lib lreal` 2 项及真实网络 worker 回环定向 1 项，各次退出 0。SMA `cargo check --offline --locked`、`cargo test --offline --locked --test acquisition_loopback_tests -- --test-threads=1` 原生常规回归通过，独立 Core→SMA 的忽略用例由链路夹具显式启用并通过。未调用旧 SMA dev-only GET 测试。
- 两个前端各执行 `pnpm build`，退出 0，保留第三方注释及 chunk 大小提示。DAA 执行 `node --test tests/point-editing.test.mjs tests/sample-details.test.mjs`，31 项通过。SMA 前端执行 `pnpm test`，28 项通过。Chrome 通过 DAA 双语编辑及抽测当前 SMA 前端的完整精度显示。SMA 日常 UI 中历史 Acquisition 页面已退出主导航，LREAL 的 SMA Acquisition 映射预览由同一 Core 样本的原生服务测试覆盖。
- Backend 执行 `UV_CACHE_DIR=<任务临时目录> uv run --no-sync --locked --offline pytest -q tests/test_plc_facts_v2.py tests/test_acquisition_data_browse.py tests/test_acquisition_consumption_contract.py`，97 项通过，2 项按现有条件跳过，1 项旧 Alembic 固定 head 断言失败。并行能源迁移 `6d2e8c4a1b70` 与 `32ab7e787d26` 使实际 head 变为 `32ab7e787d26`，原测试仍固定 `9e0c5d41b7a2`。独立 MySQL 按既有夹具配置迁移至 ACQ 保留布局，以独立未涉真实库的凭据运行消费和 LREAL 模型回归，2 项通过。全链 TCP/HTTP/MySQL/SMA 夹具 1 项通过。
- DS 旧大目录用例 `oversized_complete_output_is_rejected_per_instance_without_overwrite` 在整组与定向重跑都返回 `save_receipt_unknown`。该夹具使用 INT。将与此测试有关的 DS 类型 guard 和 Shared LREAL 宽表恢复到 r1 前行为，临时源码视图同用例仍返回 `save_receipt_unknown`。协调者另用完整批准前源码对照，在同一位置收到相同错误，退出 101，证据为 `/private/tmp/arch-acq008-r1.kmTsgl/ds-before-vendor.log`。正式工作树的并行迁移与既有大目录用例保留待相应工作处理。
- `git diff --check`、15 份历史 JSON 与 HEAD 二进制对照、6 份新 JSON 解析及新增 Markdown 文件链接检查均退出 0。

### 独立复验入口

- 正式源码测试使用本文件所列 Cargo 和 pytest 入口。DS 必须给 `DS_TEST_RUN_ROOT` 提供验证角色自有临时目录。DAA 使用显式临时 `TMPDIR`，可复用目录名中的 `daa-008-r2-a-` 以通过现有 profile guard。
- `/private/tmp/arch-acq008-r1.kmTsgl/dev/` 保留参考适配器 `ds-harness/src/main.rs`、`run-native.py`、`test_chain.py` 和浏览器脚本。先在临时 DS harness `cargo build --offline`，运行 `python3 run-native.py`，生成 `native-post.json`。该 harness 将自有 profile 保存、重开并启动 DS，通过 DAA 测试现役 runtime/Snap7 和诊断。macOS 通过 harness 自己的原生动态库目录解析链接。验证角色选择独立 profile、验证库和可用回环端口。
- MySQL 运行 `uv run --no-sync --offline --locked pytest -q tests_mysql/test_acquisition_consumption.py -k 'lreal or lease_lost_commit_replay'`。同样本链运行 `uv run --no-sync --offline --locked pytest -q -s <角色临时目录>/test_chain.py`。两者从 Backend 目录运行，`PYTHONPATH=.`。既有夹具显式接收 `ACQ007_TEST_ROLE`、`ACQ007_TEST_PORT`、`ACQ007_TEST_SERVER_UUID`、`ACQ007_TEST_PASSWORD`、`ACQ007_TEST_EXECUTION_ACK`。执行标记格式是 `ARCH-ACQ-007-r2:<dev 或 qa>:127.0.0.1:<port>:<uuid>`，仅为原夹具技术 guard。本轮资源操作由 Human Owner 就 ARCH-ACQ-008 单独批准。Development 目标是 `mysql:8.4.6`，`127.0.0.1:52018`，UUID `df2dc084-ea09-11f1-9fd6-565081f13fa9` 和 UTC+08:00。夹具在写前核验身份，并清理其专用 schema 和测试账号。口令从授权的 0600 文件注入进程而未进入记录。

## developer_handoff

本文件及清单锁定的 49 个文件组成精确 r1 工作树候选，供 fresh-context Verification 使用。合成源码环境和设备回环已完成开发自检。实际环境采用与 Windows 原生和现场验收留待各自门槛。采用时先保证 Core 和 SMA 接收端识别 LREAL，再激活 DAA 点位。开发验证期间的网络目标均为回环合成服务。Development 证据与上述运行结果不构成独立 QA 或 Human Owner 验收。

临时资源收尾。DS、Core HTTP 和两个 Vite 回环端口已复核关闭，Chrome 验证会话已结束。夹具专用 schema、测试账号、受控 profile、批准前诊断副本及临时测试缓存已清理。保留 `/private/tmp/arch-acq008-r1.kmTsgl/dev/` 的复验脚本、合成正文、日志、截图和源码清单供独立复核。Verification 完成并在任务内保留必要证据后回收。专用 MySQL 实例由协调者按已批准生命周期回收。

## ARCH-ACQ-008 r2 开发交接

- Revision: r2
- Status: developer_handoff
- Owner Role: Development
- Handoff: 正式工作树的 r2 SMA 候选及实际桌面 IPC 自检交由 fresh-context Verification。

Human Owner 于 2026-11-27 批准 r2 按 STD 实施。批准后规格 SHA-256 为 `3820b1bb8268bbfe45cb13f91fd3e1e67fcd1cb2b5f1530520326e561cafa072`。正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，基准 HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。r2 已整合到正式工作树，当前为未提交源码。与批准后的 SMA 初始清单 `b48cd45b69d491ac6500a7ea5a28d259f6a2444c77cf40ce2e41a6557e5dfb9f` 对比，17 个增量文件均在 r2 允许范围内，r1 候选清单的 49 项仍全部匹配。

### 实施和候选

历史详情来源经现有 UI 选择后保存可选的 `acquisitionHistoryId`。Rust 核对 GET 路由和响应历史 ID，沿用成功条件、点位选择与值路径。选中项从同一历史详情记录上游样本、采集配置版本、点位类型、质量和时刻。原始 `/value` 的数字文本独立保留，也按真实类型验证有限值。其它取值指针保留自身配置语义。BAD 显示缺失及原因，由现有必填判断阻断或可选判断省略。

GET 调度提交的 SQLite 快照与现有来源定义绑定。历史标识或来源地址变化后，旧快照不会匹配新来源。已注册的 `sma_preview_mapping` 继续核对 SMA 配置 revision 和输入快照版本。界面显示 Rust 生成的 JSON 正文文本，`LREAL` 保留为 JSON number，包括负零符号。普通来源和旧快照可按原路径读取。现有 IPC 注册、数据库表结构和发送权限沿用原合同。

以下 SMA 路径以模块目录为起点。17 项逐文件校验清单为 `/private/tmp/arch-acq008-r2.4BXEKp/dev/candidate-r2.sha256`，SHA-256 为 `538fea02b3bdc192f2cb320d2f27295f6ae44a4372387f32154c84942065fc42`。

- Rust 为 `src-tauri/src/contracts/http_mapping.rs`、`src-tauri/src/infrastructure/http_mapping.rs`、`src-tauri/src/domain/http_mapping/{mod,evaluate}.rs`、`src-tauri/src/services/http_mapping.rs` 和 `src-tauri/src/services/http_mapping/acceptance_tests.rs`。
- Vue 和 IPC 类型为 `src/app/http-mapping/types.ts`、`src/app/http-mapping/components/{FactSourcesPage,FactPointsPage,PointValuesTable,PostPreviewDialog}.vue` 和该模块 `locales/{zh-CN,en-US}.json`。
- 浏览器、前端回归和运行说明为 `tests/{http-forwarding.browser.cjs,http-mapping.test.mjs}`、`README.md` 和 `README.zh-CN.md`。

### DEV 自检

| 检查 | 实际结果 |
| --- | --- |
| AC02，真实同一样本 | DS 手工 DB501 在 `127.0.0.1:30102` 保存重开，DAA 经真实 S7 采集并生成冻结正文。开发驱动按原字节上报到真实 Core HTTP `127.0.0.1:58555`。专用 MySQL 8.4.6 保存同一 SHA-256 `653555b6dc85e34ed176ae330d83b31aeac2cf482b68dcdf7e4bc268925c2e7c`。回复确认同一 `sampleId`，重复原文为 duplicate，变更原文为 409。history、latest、browse、授权 next 均读回 binary64 `3ff3c0ca428c59fb`。 |
| AC02，当前应用入口 | 使用正式 `main.rs` 和 `app.rs` 构建隔离 Tauri 应用，临时覆盖仅提供独占应用标识、隐藏非持久窗口和 IPC 测试脚本。通过实际注册的 `change_local_configuration`、`sma_test_source`、`sma_start_runtime`、`sma_latest_sources`、`sma_stop_runtime`、`sma_preview_mapping` 和 `sma_cancel_post` 等共 28 次调用。测试 GET 不发布快照。GET 侧实际发布后停止，SMA 配置 revision 8，来源快照 version 1。preview 同一历史 ID `5`、样本 `54d3faac-4703-41c2-8517-4a97b75ceac7`、点位 `34d6d56d-268f-43b9-bebf-c225d88f31d8`、DAA 配置 `22b31f37-9edb-4d7b-a330-b7a036895834`、时间 `2026-11-27T11:05:29.932+08:00`、LREAL、good 和文本 `1.2345678901234567`。目标正文仅含改名后的 `{"renamed":1.2345678901234567}`，目标 POST 为 0，POST 侧停止。 |
| AC02a，边界 | 同一现役 IPC 另取真实 Core 记录，保留 `-0` 与 `2.000010001E+140` 原文本。目标分别为数字 `-0.0` 和 `2.000010001e+140`，binary64 位分别为 `8000000000000000` 和 `5d10cb765346bea1`。BAD 的 `bad_non_finite` 可见，必填阻断，可选 BAD 与缺点省略。旧 expectedRevision 返回 `SMA_CONFIGURATION_CONFLICT`。更改来源历史 ID 后，旧快照失效且未知 ID 返回 404。独立 Rust 夹具补测 HTTP 200 返回错误历史 ID、重建 SMA 服务后的 SQLite 快照读回、普通历史 URL 未开启显式模式的兼容行为。 |
| AC01、AC03–AC06 | r1 的 49 项源码逐字节匹配，原布局、采集舍入、冻结正文、Core/API、机器合同及已有 QA 证据与限制继续适用。此次新跑真实同一样本链、MySQL 专项、本任务触达的 SMA 前端与 Rust 检查。r1 的 DS 超大目录与 Backend 固定 head 基线失败按原记录保留，未重新申报通过。 |

### 命令和结果

- 环境为 macOS 15.7.7 arm64、Rust 1.89.0、Node v22.19.0、pnpm 11.11.0。SMA `cargo check --offline --locked` 退出 0。获批 Rust 文件的 `rustfmt --check --config skip_children=true --edition 2021` 退出 0。全 crate `cargo fmt --manifest-path src-tauri/Cargo.toml --check` 退出 1，差异仅为 r1 清单中保持原字节的 `src/domain/acquisition.rs` 与 `tests/acquisition_loopback_tests.rs`。
- SMA `cargo test --offline --locked --lib services::http_mapping::acceptance_tests -- --test-threads=1` 退出 0，6 项通过，包括 LREAL 新用例、普通来源、真实本机 GET、SQLite 快照、预览和既有调度回归。旧调度测试的 POST 仅对其自建假目标，r2 同样本桌面路径仍为 0 次目标 POST。
- SMA `pnpm check`、`pnpm test`、`pnpm build --outDir <dev>/dist --emptyOutDir` 均退出 0，前端 28 项通过。Chrome 在 1440×900 英文浅色、1024×768 中文深色下选择历史详情、保存和重开，现役映射预览显示源文本 `-0`、配置版本、LREAL 和原生正文 `-0.0`；校验了弹窗边界、遮罩取消及无额外发送。浏览器 IPC 为合成夹具，单独于实际桌面 IPC 联调。第一次浏览器夹具未去除包装尾分号，修复临时驱动后复验退出 0。构建保留第三方注释和 chunk 尺寸提示。
- DS 合成 harness 使用 `cargo build --offline --locked`。在任务临时目录执行 `python3 run-native.py`，内部以 `cargo test --locked --offline --features rust-snap7-driver --lib lreal_tia_activation -- --nocapture` 读取 DS。端口不得超过该夹具允许的 30102/30103。早期临时复制的 r1 目录前缀与一次不被测试 guard 接受的 30104 尝试已纠正。最终 DS 30102 实测退出 0。
- 实际 SMA 桌面使用 `python3 native-harness/native_ipc.py build <stage> <scenario.js> --target <task-target>`，由 `cargo build --offline --locked --features tauri/custom-protocol --bin aiis-semantic-mapping-agent` 完成。被测二进制 SHA-256 为 `4182c5b90cdf05f6aea57a15d4c23665b1b3c532811b4c363fe4b2fa5554a635`。同样本桌面 IPC 结果在 `dev/core-round1/native-app-run/result.json`，SHA-256 `fbfe21ff7b815f1b77552fc6909cb408e05eada3ebf62f4ec9bbefe4f144a01f`。
- 从任务临时根执行 `python3 run_isolated_tests.py dev chain <dev/core-round1> --native <dev/native-build/aiis-semantic-mapping-agent>`，1 项通过，2 条已安装 websocket 依赖弃用警告。执行 `python3 run_isolated_tests.py dev mysql <dev/mysql-round>`，2 项通过。脚本使用项目 `uv run --offline --locked --no-sync pytest` 和已获批的独占 MySQL `127.0.0.1:57406`、UUID `13ac922a-ea0f-11f1-9723-761020619ba7`、UTC+08:00。身份在写入前验证，夹具释放角色 schema 和账号，临时凭据不进入证据。
- `git diff --check`、r1/r2 候选 SHA 核验、增量路径允许范围、双语键与 Markdown 在用链接检查通过。QA 应使用自己的临时 DS 30103、SMA profile、实际注册 IPC 构建和另行获批的 MySQL 实例。

### 交接与资源

本记录只反映 Development 自检。候选已进入正式源码工作树。实际应用采用、Windows 原生、现场 PLC 和 Human Owner 最终验收留待各自门槛。

本轮 DS、Core HTTP、SMA 测试窗口及 Chrome 已结束。已回收各轮临时 profile、失败 DS 初始化目录和 Python 测试缓存。保留 `/private/tmp/arch-acq008-r2.4BXEKp/dev/` 中的 DS 与 IPC 复验脚本、编译品、合成正文、测试日志、Chrome 证据和候选清单，独立验证完成并持久化必要证据后由协调者清理。共享原生夹具与任务专用 MySQL 生命周期由协调者管理。
