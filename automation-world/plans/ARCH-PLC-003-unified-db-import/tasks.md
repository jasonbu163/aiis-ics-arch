Task ID: ARCH-PLC-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: fresh-context Verification QA4 for aiis-ics-arch::ARCH-PLC-003 r1 A/B QA3-01 repair
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: TIA 多 DB 自动建草稿、完整布局与长度、块号后补及跨应用点位交接
Owner: Automation World
Acceptance Chain Reference: 本任务精确范围批准 → Development → fresh-context Verification → Human Owner 终验

# A、B 开发记录

按 [r1 批准范围](spec.md) 先固定匿名输入与预期，再实现共享核心、DS 和 DAA，随后进行 B 和兼容检查。C、D 另审。

## A 共享核心 DEV self-check

正式工作树基线 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交。相对 automation-world/shared/tia-import-core/ 修改 .gitignore、README.md、README.zh-CN.md、fixtures/README.md、fixtures/README.zh-CN.md、src/{dependencies,layout,lib,model,parser}.rs，新增 fixtures/synthetic778.db、fixtures/synthetic778.tsv、tests/v2.rs。新版本扫描、展开前预算、默认容量来源、嵌套数组、定位、理论布局及 DS 可选初值预览。保留旧版入口。未编号项由应用保留，补号后再调用原命名契约。

- SHA-256 输入 1d23abdcc2455af2220453258e7d25f26f3742b59d74c3f4b478d70e283d2098、预期 bc2ec8e086ba8d01b40601c7427f15c66907c8bfc0dde31de7d0c0ea4ce4a9d9。先按[固定地址序列](../../shared/tia-import-core/fixtures/README.zh-CN.md)转录独立预期，后实施。778 行逐点路径、类型、偏移、位、宽度一致，BOOL/INT/REAL/STRING 各 34/481/251/12，理论长度 4564。缺独立 TIA 编译样本，STRING 和嵌套数组须人工核对，AC03 证据不足。
- Cargo 1.89.0，核心目录 CARGO_TARGET_DIR=../../../.local/ARCH-PLC-003/core cargo test --locked --offline -q 退出 0，15 项通过，含 BOM/CRLF、STRUCT、VERSION、S7_SetPoint、中文符号与多层小数赋值、拒绝表达式与超限。仅简单安全字面量，字符串限制可打印无转义 ASCII。DAA 提示深度与空结构的诊断优先级，已按原展开规则调整。rustfmt --edition 2021 --check src/lib.rs tests/v2.rs、git diff --check .、python3 pathlib 校验四份双语 README 本地链接退出 0。保留 .local/ARCH-PLC-003/core 构建缓存供复验，终验后回收。

## 协调会话兼容性自检

以下由主会话提供，均为正式工作树只读兼容性核查。下文 C 指 .local/ARCH-PLC-003/compat，保留用于复验，终验后回收。成功命令退出 0。

- FF Rust `FF004_EVIDENCE_ROOT=$C/ff-rust cargo test --locked --offline --target-dir $C/rust-target --features test-fixture --test plc_catalog -- --test-threads=1` 4/4。
- FF Python `uv run --locked --no-sync --offline --python 3.11 --no-python-downloads python -m pytest -p no:cacheprovider -q tests/unit/test_cli_config.py::test_config_rejections` 1/1。
- FF C# macOS .NET 10.0.403 默认并行还原挂起后定向停止，缺资产命令退出 1。改用本地包 --locked-mode 和 -m:1 还原构建 cs-local 成功。沙箱 VSTest bind 13 退出 1，提权重跑 `dotnet test tests/FieldFlow.Tests/FieldFlow.Tests.csproj --no-build --no-restore --disable-build-servers -m:1 -c Release -p:FFBuildRoot=$C/cs-local --filter FullyQualifiedName~ConfigurationTests --results-directory $C/results-local` 7/7，不含 Windows。
- PW backend-python `uv run --offline --no-sync --locked python -B` 内存调用 app.plc_facts.v2_domain.parse_sample，基于已发布 vectors-acquisition-lreal-r1.json 合成 STRING[254]，块号空/0 拒绝、1 和 65535 通过、512 点通过、513/778 拒绝，未接数据库。

## A、B DS · R01–06、R10

DS Development 提供的正式树记录，相对 automation-world/device-simulator/ 包含 CODE_INDEX.md、USER_GUIDE{,.zh-CN}.md、source-inputs{,.pre-ARCH-PLC-003}.json、runtime/src/domain/{configuration,layout,plc_catalog,source}.rs、runtime/src/infrastructure/config_store/transactions.rs、runtime/src/services/{catalog_import,configuration,layout,naming,source_import,versions}.rs、runtime/src/testing/hooks.rs、runtime/tests/{apply_retention,layout_naming,plc_catalog_export,point_display_names,source_import}.rs、src/services/deviceSimulator.ts、src/app/simulator/{components/SourceImportPanel.vue,locales/{en-US,zh-CN}.json,policyEditing.ts,views/{points,policies}/index.vue}。

- DS 目录设 `DS_TEST_RUN_ROOT=$PWD/../../.local/ARCH-PLC-003/ds`、`CARGO_TARGET_DIR=$DS_TEST_RUN_ROOT/target`。首次 no-run 无 test-automation 退出 101。修正后 `DS005_DAA_EXPORT=$DS_TEST_RUN_ROOT/../daa/daa778.json DS005_DAA_EXPORT_SHA256=fb2e67770046470a071579c1f5e004a336743b25fa70651abe265f731fa1222e cargo test --manifest-path runtime/Cargo.toml --locked --offline --features test-automation --test source_import --test layout_naming --test point_display_names --test plc_catalog_export --test apply_retention --test plc_catalog_import --test versions --test configuration_store --no-fail-fast` 退出 0，56 passed，2 ignored。
- 设 `DS_SYNTHETIC_EXCHANGE=$DS_TEST_RUN_ROOT/../exchange`，上述 cargo test 仅 `--test plc_catalog_export synthetic778` 退出 0，导出 ds778.json SHA256 5c91d643303137444cdf8a547949f7b505560d305facccd6016c80fb56f24260。合成 TSV 人工设置 DB71、4564 字节、778 点、77 启用。DAA 回传 DS 重开再导出身份与逐点字段一致，DS 重导入默认全停用，source_enabled 取本机。
- `cargo check --manifest-path src-tauri/Cargo.toml --features native-s7 --locked --offline`、`pnpm exec vue-tsc --noEmit`、`pnpm exec vite build --outDir $DS_TEST_RUN_ROOT/dist-final`、`git diff --check .`、Python 核对 21 个共享 pin、手册链接、顶级 locale 键均 0。初次 tsc nullable sort 已修。S7 未启动，原生窗口与独立 TIA 依据未验证，旧 DAA 固定清单历史漂移保留，初值导入保留非空点级覆盖。资源 .local/ARCH-PLC-003/{ds,exchange} 供复验，终验后清理。

## B FFS · R01–05、R08、R10

正式树相对 automation-world/field-flow-studio/ 的文件为 CODE_INDEX.md、README{,.zh-CN}.md、src-tauri/Cargo.{toml,lock}、src-tauri/src/{lib,commands/ca_flow,domain/ca_catalog,services/ca_node_test,services/ca_workspace,services/ca_workspace/tia}.rs、src/app/flow-editor/locales/{zh-CN,en-US}.json、src/app/plc-catalog/{PlcResources,TiaDraft}.vue。预览令牌绑定用户选择的原生路径、摘要、版本、编辑与 workspace 代次，草稿独立版本文件原子保存。本机目录用独立格式，替换时显示流程影响并清除绑定和别名。保留既有 v1 验证器、INT 真实读取和写入限制。无号草稿不产生目录，源赋值不执行。技术名使用共享地址命名。

- FFS 的 src-tauri 下设 F 为仓库绝对路径 .local/ARCH-PLC-003/ffs，CARGO_TARGET_DIR=$F/target、TMPDIR=$F/tmp。首次 `cargo test --offline --lib --no-run -j 3` 更新本地 path 锁，实施中命令先接入、函数未齐退出 101，补齐后 --locked 通过。设 FFS_DS_EXCHANGE=$F/../exchange/ds778.json，`cargo test --offline --locked --lib -j 3 -- services::ca_ --include-ignored --test-threads=1` 退出 0，13/13。覆盖原目录和模拟节点回归、取消、并发过期、两无号草稿重开、冲突、补改号、保留活动目录及清除失效绑定、来源变化和重导、手工长度 20→104、预留、收缩与重叠。换 FFS_DS_EXCHANGE=$F/../daa/daa778.json 过滤 tia::tests::ds_exchange 退出 0，1/1。两个实际合成 v1 各自导入重开与原始 JSON 值相同，DB71、4564 字节、778 点、77 启用，逐路径类型与偏移、位与 FFS 同源建表一致。两测试均为合成、无网络设备。 `cargo build --offline --locked --features rust-snap7-driver -j 3` 退出 0。
- FFS 目录 pnpm exec 首次自动依赖检查因 no TTY 退出 1，未重装。改用已有锁定依赖 `pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit` 与 `pnpm --config.verify-deps-before-run=false exec vite build --outDir $F/dist` 均退出 0，Vite 报外部输出目录、第三方纯注解与大包提示。Python pathlib/json 检查本地手册与代码索引链接、242 个语言键对称，git diff --check . 退出 0。全树 cargo fmt --all -- --check 退出 1，仅现有 commands/domain/infrastructure/services 的 mod.rs 与共享 tests/contract.rs 格式差异，保留原状。
- 增加同名 UDT 人选、重启保留选择及未知版本拒绝后，再跑上述 services::ca_ 14/14 与带驱动构建均 0。变更 Rust 文件 rustfmt --edition 2021 --config skip_children=true --check 通过，三份 gen/schemas 仅 dialog 元数据自动变化，已核对并还原。再次核对 DS 引用的 21 个核心摘要均一致。
- 本机原生 DEV 采用 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 15190 --strictPort`（沙箱 EPERM 退出 1，提权启动）与 `TMPDIR=$F/tmp CA_FLOW_EDITOR_PROFILE=$F/tmp/profile`，后者含 .ca-editor-fixture。调试可执行文件首次无法由 CUA 识别，临时应用包硬链接相同二进制启动后可见中文工作台、「隔离替身」、「PLC 与点位」与 EN 按钮。CUA 单次 AX 获取约 108 秒，未执行原生文件选择、草稿操作与切换语言。主会话核对已无进程。临时应用包和空目录已回收。保留 $F 下构建、日志、合成 two.db 及隔离 profile 供复验，终验后回收。

## A、B DAA · R01–05、R07、R10

DAA Development 提供正式树自检，未提交。相对 automation-world/data-acquisition-agent/，以 git diff --name-only --relative 核对 28 项。

```text
USER_GUIDE.md
USER_GUIDE.zh-CN.md
src-tauri/src/domain/local_configuration.rs
src-tauri/src/domain/point_naming.rs
src-tauri/src/domain/sample_upload.rs
src-tauri/src/domain/source_import.rs
src-tauri/src/infrastructure/local_store/catalog_export_tests.rs
src-tauri/src/infrastructure/local_store/delivery_tests.rs
src-tauri/src/infrastructure/local_store/sample_upload_tests.rs
src-tauri/src/infrastructure/local_store/source_import_tests.rs
src-tauri/src/infrastructure/local_store/tests.rs
src-tauri/src/infrastructure/plc_layout.rs
src-tauri/src/infrastructure/plc_layout/tests.rs
src-tauri/src/infrastructure/tia_source/parser.rs
src-tauri/src/infrastructure/tia_source/reconcile.rs
src-tauri/src/infrastructure/tia_source/tests.rs
src-tauri/src/services/catalog_export.rs
src-tauri/src/services/local_configuration.rs
src-tauri/src/services/local_point_naming.rs
src/app/plc/components/ManualPointDialog.vue
src/app/plc/components/SourceImportPanel.vue
src/app/plc/locales/en-US.json
src/app/plc/locales/zh-CN.json
src/app/plc/views/points/index.vue
src/console/composables/useLocalAcquisitionConsole.ts
src/locales/en-US/common.json
src/locales/zh-CN/common.json
src/services/localAcquisition.ts
```

- T 为仓库绝对路径 .local/ARCH-PLC-003/daa，DAA 目录 Cargo 1.89.0，`TMPDIR=$T cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --target-dir "$T/target" --lib -- tia_source source_import_tests long_string_requires plc_layout catalog_export_tests versioned_configuration_import_activation domain::sample_upload::tests catalog_import_tests v2_group_read` 退出 0，49 通过、1 忽略。相同前缀 `--lib synthetic778_catalog_roundtrip -- --ignored` 单跑退出 0。经应用服务导入 DS 合成文件再导出，逐点、origin、DB ID 和长度一致，units[-2] 77 启用。$T/daa778.json SHA256 fb2e67770046470a071579c1f5e004a336743b25fa70651abe265f731fa1222e 交 DS 回读。
- 覆盖旧 v1、SQLite 双无号草稿重开改号、778 行 TSV 理论值逐点未确认、512/513/778、同组分段与字节和编码、524288 与 +1、同轮内存 transport 长串 200+56、缺段及坏头。编码估算最细步长 +2，未测试 TCP S7 或实际设备。
- pnpm 11.11.0、Node 22.19.0，`pnpm exec vue-tsc --noEmit`、`pnpm exec vite build --outDir "$T/dist4"`（chunk 警告）、`node --test tests/*.test.mjs`（62 通过）、git diff --check .、Python 双语键和手册链接均 0。rustfmt --edition 2021 --check --config skip_children=true 检查变更 Rust，sample_upload_tests.rs 尾部既有格式排除。
- 原生 local-validation debug Tauri 独立 49183 + native2 profile 启动重开为 stopped，复制库身份不符被拒，未放宽保护。CUA 卡住，原生文件选择和中英文 UI 未完成。原生及端口已停止。T 中隔离数据库、日志、编译缓存及合成交换保留至终验后清理。

## B SMA · R09–10

SMA Development 初次记录，正式树相对 automation-world/semantic-mapping-agent/ 有 USER_GUIDE{,.zh-CN}.md（保留原修改，仅插入章节）、src-tauri/src/{app,commands/http_mapping,contracts/http_mapping,domain/http_mapping/{catalog,mod,evaluate},services/http_mapping,services/http_mapping/acceptance_tests}.rs、src/app/http-mapping/{api/index.ts,components/{FactSourcesPage,PointValuesTable,SourcePointEditor}.vue,locales/{en-US,zh-CN}.json,sourceDraft.ts,types.ts,ui.ts}、tests/http-mapping.test.mjs。

- D 为仓库绝对路径 .local/ARCH-PLC-003/sma，TMPDIR=$D/tmp、CARGO_TARGET_DIR=$D/target、SMA_EXCHANGE=$D/..。src-tauri 目录 `cargo test --offline --locked --lib catalog -- --include-ignored --test-threads=1` 沙箱回环 bind 退出 101，提权 6/6，去掉 catalog 全部 26/26 退出 0。逐点核对 DS 与 DAA 778/77，拒绝 DB0、LREAL、重复 ID，独立 512/513 与 524288/524289。隔离 HTTP 与 SQLite 核对人工对应外部及本机 ID、错名/类型/代次/实例/块号/PLC/缺点、旧预览失效、重开须重采、500 不沿用、无目录兼容。
- `pnpm --config.verify-deps-before-run=false test` 首次无目录旧对象多 undefined 字段退出 1，修复后 28/28，同前缀 exec vue-tsc --noEmit、exec vite build --outDir $D/dist2 均 0（第三方注解与大包提示）。Python pathlib/json 手册链接和 239 键对称、git diff --check . 退出 0。目录仅手选读取，不跟踪磁盘变化。无真实服务设备。临时夹具已停止，保留 D 构建和日志供复验，终验后回收。

## 用户澄清及 FFS DEV 补测

用户补充「没有tia，你只需要调整好这些导入到适配就好了。还是可以导入db/udt，或者db里面有完整的信息也支持。」按 r1 A/B 保留两种输入，用户无需提供工程。缺独立 TIA 编译证据仍保持待核对。

- FFS 在测试 complete_db_and_split_udt_reopen_with_identical_theoretical_addresses 中直接使用完整 synthetic778.db，再按 DATA_BLOCK 前分为 .udt 与 .db，分别保存至独立逻辑 ID 后重开。两者均 3 类型、无号、理论 4564 字节、待核对，分别核对 TSV 的 778 路径、类型、字节和位。上述 services::ca_ 最终重跑 15/15 退出 0。
- 在 $F 执行 `python3 ipc.py` 退出 0。在独占环回 15190 端口加载已构建 dist 和独立 probe.js，真实 debug 二进制使用 $F/tmp/ipc-* 隔离标记。预置两条合成无号草稿，原生 ca_tia IPC 打开、取消、重复编号阻止、补 21/22 号、点 ID 保留、保存，第二次启动重开及文件值核对成功。$F/ipc-result.json 为 saved、reopened。进程及服务器均已停止，脚本与隔离夹具同 $F 留至终验后清理。本项不含文件对话框选择或 UI 点击。

## SMA 原生补充记录

SMA Development 报告 macOS TAURI_CONFIG 隔离标识 com.aiis.aw.sma003test、incognito、devUrl=http://127.0.0.1:15439，cargo build --offline --locked -j 3 退出 0。$D 下 python3 native.py 两次均 0，独立 synthetic.env/profile，dist2 原 Vue/JS/CSS 与临时驱动脚本，osascript 限定本进程操作原生文件面板。中文选择 DS JSON 显示 778 项和占位、首项 DB71 BOOL 就绪 Ready，手选 local-id 后 SQLite rev2，英文重开 GET 200/true/good，原生 Cancel 全配置相等。native.log/cancel.log 内 /trace 404 为临时驱动用 URL 记录结果，业务 GET 为 200。临时进程已关闭，$D 构建、测试脚本、隔离 profile 与日志保留至终验后回收。

## 双输入适配最终 DEV 复验

- DS 在标准 v2 首次导入及兼容重导带出理论 byte/bit，界面明确待核，保留人工和历史地址。上文 8 套测试复跑 56 passed 2 ignored、native-s7 check、pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit 及同前缀 exec vite build --outDir $DS_TEST_RUN_ROOT/dist-theory 均 0。DS 的 src-tauri 源码、Cargo、配置及资源逐字节复制到 .local/ARCH-PLC-003/ds/isolated/device-simulator，runtime/native/shared 指回正式树，未复制 .env。该目录 `TAURI_CONFIG='{"build":{"devUrl":"http://127.0.0.1:15468"}}' cargo build --manifest-path src-tauri/Cargo.toml --locked --offline --features native-s7` 退出 0。仓库根 `python3 .local/ARCH-PLC-003/ds/webview.py >.local/ARCH-PLC-003/ds/proof.log 2>&1` 退出 0。debug WebView 经临时驱动 IPC 建合成实例，File API 注入输入，未操作系统文件面板。中文单 .db 内嵌 TYPE、英文 .db+.udt 各 778 点块加第二块，自动勾选、预览、取消 ETag 不变、重预览保存、重启原生进程重开两无号块，末地址 4556 长 4564，提示待核。Python 比对正式树/候选、21 共享 pin、旧清单原件、手册链接和 git diff --check . 通过。未改旧 DAA 派生和无关 r4 漂移。15468 和进程已停，ds/ 隔离资源及 WebKit 数据存储标识 414fb2f0-be0b-45ec-b69b-7b6a625e5665、a4f45085-e651-4843-8a39-caf9561ae84b 留至终验后清理。
- DAA 目录 `TMPDIR=$T cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --target-dir "$T/target" --lib v2_single_and_split_778_are_equivalent` 退出 0，单 .db、DB+UDT 和 UDT+DB 经正式 identify、preview、confirm 和 SQLite 重开，778 个路径、类型、未确认理论地址一致，4564 字节。同前缀 `--lib --features rust-snap7-driver owned_loopback_long_string_segments -- --nocapture` 首次沙箱拒绝 bind，获准重跑 0。真实 rust-snap7 驱动与任务本机合成回环 127.0.0.1 随机端口 57873/57875/57877，200+56 按轮重组完整 254 字符，缺第二段 bad_read、坏头 bad_decode 均 null。已断开和停服，日志 $T/split 和 $T/s7loop。前述未测 TCP S7 的限制收窄到未接真实设备。
- FFS 目录 `NODE_ENV=development node "$F/component-build.mjs"` 用项目本地 Vite 构建独立组件测试，$F 中 `python3 component.py` 在原生调试 WebView 内将正式 TiaDraft.vue 挂载至独立测试容器。预置从 DS 合成 JSON 派生的 778 点无号草稿，通过组件方法调用实际 IPC。初次错误读取地址的文本节点退出 1，改读数字输入框 value 后退出 0。中英文均出现选择 DB / UDT、打开草稿与待核提示，778 行、4564 字节、末地址 4556，取消后文件字节不变。结果 $F/component-result.json，保留测试脚本、组件产物、profile 供复验，终验后回收。进程和端口已停。此项覆盖组件双语渲染和 IPC，不含系统文件面板及人工窗口交互。

### DAA WebView 复验

DAA Development 追加原生验证，替代首次仅能确认启动的限制。DAA 目录执行 `env TMPDIR=$T TAURI_CONFIG='{"build":{"devUrl":"http://127.0.0.1:49183","frontendDist":"../../../.local/ARCH-PLC-003/daa/dist4"}}' cargo build --offline --locked --manifest-path src-tauri/Cargo.toml --target-dir "$T/target" --features local-validation --bin aiis-data-acquisition-agent` 退出 0。分别运行 `python3 "$T/native.py" zh-CN` 和 `python3 "$T/native.py" en-US` 并重启，均退出 0，trace DONE。首次超时和过早轮询 daa_get_configuration 导致预览失效，改为等待渲染后重测。真实 WebView 加载 dist4，以 driver.js 的 File/DataTransfer 触发 Vue 文件 change，中文整 .db、英文拆分 .db+.udt，各附加 Extra.db。预览、取消 etag 不变、再次预览、保存、IPC 持久化、重开，均保留 2 无号 DB、779 点、4564+2 字节，界面显示 4564 与 4556，全部待核。未操作 OS 文件面板。T/{zh-CN,en-US}.trace、native.py、driver.js、webview-{zh-CN,en-US} 留至终验。lsof 核对 49183、57873、57875、57877 及 pgrep 本任务程序无残留。

## Developer handoff · aiis-ics-arch::ARCH-PLC-003 r1 · A、B

交接 fresh-context Verification。候选已整合到正式工作树，HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3 上未提交，具体变更文件如各节所列，另有本 tasks.md。未修改 spec.md 和 checklist.md。各模块在 macOS 本机按以上工具链进行 DEV 自检，不代表目标机安装、真实服务接入、独立验证或终验。C、D 不在本次实施内。

- 实现快照取上述五目录，git ls-files -m -o --exclude-standard 列出核心 13、DS 29、DAA 28、FFS 15、SMA 20，共 105 个文件。按每行 SHA256、两个空格、仓库相对路径及 LF，整行字典序排列。`.local/ARCH-PLC-003/core/implementation.sha256` 清单自身 SHA256 为 `948c02bbd587e7e03624f9b6628a068c1442d027dcb865ec03efbe7b5d92dd82`。仓库根 `shasum -a 256 -c .local/ARCH-PLC-003/core/implementation.sha256`、五目录 git diff --check 退出 0。清单按完整文件识别，SMA 两份既有手册仅本次新增段落归本任务。仓库其他计划、索引和并行修改均不属开发交接。
- 复核重点为 AC01–08。单文件内嵌 TYPE 与多文件均支持，理论地址不能作为现场证明。AC03 独立 TIA 编译预期缺失，相关自动确认受阻，保留人工核对。DS、DAA 未经 OS 选文件界面，FFS 验证分为原生 IPC、独立挂载的双语组件及服务实测，尚缺原生文件面板到保存的连续 UI 操作。SMA 目录按选择时快照工作。改号必须复核本机引用、外部授权和映射，旧活动配置和历史不能自动改绑。512 点等旧预算、INT 真实读取及写入限制不变，未做生产或真实 PLC 验证。
- 临时资源收尾。FFS 临时应用包、空目录、自动生成差异已回收，各应用临时进程与环回已停。保留仓库根 `.local/ARCH-PLC-003/{core,ds,daa,exchange,ffs,sma,compat}` 中的构建缓存、隔离环境、匿名夹具、测试脚本、日志、摘要与复验证据，以及上文两项 DS WebKit 数据存储标识，供 Verification 与终验核对。终验后确认正式整合与证据持久化再定向清理。未创建分支、worktree 或 Docker 资源。

## QA1 返修 · r1 A/B

前一交接为历史候选。依据 [QA1 返修项](checklist.md)，重新进入 implementation_in_progress，保留前次实现清单和 QA 记录。批准范围不变。

- QA1-02。共享核心 src/{lib,model,parser,layout}.rs、tests/v2.rs 从结构化叶段回查声明，保留实际来源文件及默认串容量。布局错误保留原有 code 和附带定位文本，同时填充 Diagnostic.file、line、path。跨文件 UDT 的来源为实际定义文件。核心目录 `cargo test --locked --offline --target-dir ../../../.local/ARCH-PLC-003/core -q` 退出 0，16/16，包含 leaf_limits 的 x[0].y、layout_overflow 的 x[256] 和跨文件负下界、带 :line= 的引号字段。
- DAA 的 src-tauri/src/infrastructure/tia_source/{parser,reconcile,tests}.rs 在转换为本地树前校验 v2 标准布局并按原字段诊断传递，保留错误码供本地化。FFS 的 src-tauri/src/services/ca_workspace/tia.rs 新增回归测试。两者均用跨文件 UDT 复现 item.udt 第 3 行 x[256].y，确认只勾选合法兄弟块可继续。重跑上文 DAA 过滤 tia_source 等的 --lib 命令 51 通过、1 忽略，FFS 的 services::ca_ --include-ignored 16 通过，均 0。DAA 保留既有 empty_for_test 未使用提示。
- AC07 可复验性。DAA 的 src-tauri/src/infrastructure/local_store/catalog_export_tests.rs 支持任务根内独立复验子目录。C 为仓库绝对路径 .local/ARCH-PLC-003，Q=$C/daa-recheck。DAA 目录 `TMPDIR=$Q/daa cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --target-dir "$C/daa/target" --lib synthetic778_catalog_roundtrip -- --ignored` 读取 $Q/exchange/ds778.json，输出 $Q/daa/daa778.json SHA256 8983a7ddd6caf54a0a6888cf072c568d707f3a0daaacaaf5992b814d2a602e9c。开发者与本次集成复跑各 1 通过，退出 0。重跑已有输出时使用独立子目录，DEV 原交换件不变。TMPDIR 取 $Q、$C/../daa、$Q/../daa、$PWD 负例均按预期退出 101。QA2 可在 $C/qa2 下建立 daa、exchange，同级放入合成 ds778.json 并独立编译复验。保留 $C/daa-recheck 至终验后回收。
- DS QA1-01、QA1-02 相对首次交接改动 runtime/src/{config/workspace,services/{configuration,source_import}}.rs、runtime/tests/source_import.rs、src/{app/simulator/{components/SourceImportPanel.vue,locales/{zh-CN,en-US}.json},console/composables/useDeviceSimulator.ts,services/deviceSimulator.ts}、tests/point-display-names.test.mjs、USER_GUIDE{,.zh-CN}.md、source-inputs.json。扫描和替换先撤销既有导入票据，与确认串行。取消、离开与输入变化释放票据，回读失败保留不确定状态以核对结果。按块扫描时预检展开和布局，通过 IPC 传递结构化诊断。双语手册明确完整单 .db 和外部类型文件两种选法。
- DS 目录 `cargo test --manifest-path runtime/Cargo.toml --locked --offline --features test-automation --test source_import qa1_` 先退出 101，复现旧票据可提交、容量耗尽与定位缺失，修复后含 IPC 响应 3/3 退出 0。上文八套测试保留交换件环境与 SHA，首次并行超大版本发布 save_receipt_unknown 退出 101，改 `--no-fail-fast -- --test-threads=1` 后 59 通过、2 忽略、退出 0，未证明并行稳定性。`node --test tests/*.test.mjs` 初因旧 mock 缺 policyEditing 和 element-plus 失败，修正后 64 通过、1 跳过。pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit、同前缀 exec vite build --outDir $DS_TEST_RUN_ROOT/dist-rework、沿用上述 isolated/device-simulator 和 15468 正常 debug native-s7 cargo build 均 0。Python 核对源码、21 核心 pin、手册链接、git diff --check 与 rustfmt 通过。
- DS 原生 qa1-webview.py 两次无 bootstrap 退出 1 后重跑 0，旧驱动仅观察到隐藏按钮。qa1-v.py 首次中文在文件变化同一轮点击旧按钮超时，合并退出 1，英文成功见 qa1-visible-first.log。改为等待两行新声明可见后中文单跑退出 0，见 qa1-visible.log。分别显示 test.db 第 2 行 x[0].y、x[256]。取消勾选问题块，连续 10 次预览取消合法块 etag 不变。中文单文件、英文拆分导入时可见 778 点与 4564 字节摘要，取消再预览，保存重启重开双无号、末偏移 4556。使用 File API，未操作系统文件面板。

## Developer handoff · QA1 返修后 · aiis-ics-arch::ARCH-PLC-003 r1 A/B

交接 fresh-context Verification 重新独立核验。正式树 HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交，已整合。上述首次清单仅用于回顾 QA1。当前实现范围同前，新增计入 DS 的 runtime/src/config/workspace.rs、src/console/composables/useDeviceSimulator.ts、tests/point-display-names.test.mjs。任务 bundle 仅写 tasks.md，保留原 QA1 和批准规格。其他工作树差异不在交接内。

- 按前述路径和摘要规则生成 `.local/ARCH-PLC-003/core/implementation-qa2.sha256`，清单自身 SHA256 `47f1f3b6ef88c867a29c93dacc43edce28ed86d0d4c938db481e407eb3966fc3`，核心 13、DS 32、DAA 28、FFS 15、SMA 20，共 108 项。根目录 shasum -a 256 -c 该清单与五模块 git diff --check 退出 0。变更 Rust 定向 rustfmt --edition 2021 --check --config skip_children=true 通过。
- 优先复核 QA1-01、QA1-02 与 AC07 独立复跑。原 AC03 独立 TIA 样本缺口与 AC08 操作系统文件面板覆盖限制仍存在。未确认理论地址不可视为现场依据。发布、部署、真实设备与 C、D 均未执行。
- 资源状态。DS 临时进程和 15468 已停，保留 ds/qa1-*、dist-rework、target、isolated 及本轮 WebKit 测试存储 1903c343-d7f4-4362-9b7e-6213450a103b、101508f9-79d0-4e2c-b3c9-a9f9317dbc07、4a615751-9310-4388-be22-0f43ba531adf、8eea7d91-d58d-435c-97ba-47355c01f241。核心、DAA 和 FFS 的测试已退出，DAA 增加 daa-recheck/，其余复用原构建目录。SMA 与兼容性核查本轮未启动服务。保留前述 .local/ARCH-PLC-003/ 各任务目录、两版清单和独立 qa1/ 原证据供复验，终验并确认整合后按所属范围定向回收。

## QA2 后 A、B 操作帮助收尾

按 Human Owner 本轮指示统一四端提示、tooltip 与双语操作文档。保留 QA2 历史与 AC03、AC04、AC08 缺口，不变更业务逻辑、验收标准或 C、D。

### 本轮文件与自检

以下相对 automation-world/，双语文档均含 .md 和 .zh-CN.md，locale 均为 locales/{zh-CN,en-US}.json。以 QA2 交接为基线，仅改本轮帮助和对应摘要，不接管原有差异。H 为仓库根 .local/ARCH-PLC-003/help 的绝对路径。

- 四端及 shared/tia-import-core 双语 README，另有 DS、DAA、SMA 双语 USER_GUIDE。区分含完整 TYPE 的单文件与外部依赖、多块默认候选、显式更新、后补编号、每块理论和最小长度、预留、人工核对、发布或确认及消费限制。核心保留 v1 历史，补充 v2 操作。device-simulator/source-inputs.json 仅同步 r4FrozenInputs 中两份核心 README 的文件 SHA256，未改变历史 DAA、固定注册表或旧清单。
- device-simulator/src/app/simulator/ 下 components/SourceImportPanel.vue、views/points/index.vue、locale 及 device-simulator/src/components/console/ConsoleFieldHelp.vue。选源与初值帮助，长度常显。DS 下 node --test tests/*.test.mjs 初因 points 桩不识别新增组件失败，长度改常显后 64 通过、1 既有故障注入跳过。pnpm run build --outDir "$H/ds/dist" 含类型检查通过。Python 检查四文档 100 处链接目标及 quick-tia 锚点。DS 两个入口单独启用 Esc 及触屏处理。进入 $H/ds 执行 TMPDIR=$PWD node check.cjs，隔离 Chrome 拦截请求返回 dist。初轮 Esc 与触屏失败，修改后中英两入口 hover、focus、tap 共 12 次显示且无横向溢出，Esc 后无可见提示，退出 0。无原生桥与实例，未实测长度表单。DS 双语 USER_GUIDE 2.2 示例默认自动扩至 8 字节，仅固定预留时关闭自动，复查链接与 diff 通过。
- data-acquisition-agent/src/app/plc/ 下 components/SourceImportPanel.vue、locale。补充导入编号、完整布局长度、保存与启用边界。DAA 下 pnpm exec vue-tsc --noEmit、pnpm exec vite build --outDir "$H/daa/dist"、node --test tests/*.test.mjs 均 0，62/62。Python 校对 40 个 sourceImport 键及占位符、四文档相对路径。TMPDIR=$H/daa node "$H/daa/check.cjs" 初次沙箱 Chrome SIGABRT，获准隔离重跑，修正 Esc 时机、Map 引用与触屏后两入口中英 hover/focus/tap 加 Esc 共 12 项通过。
- field-flow-studio/src/app/ 下 plc-catalog/TiaDraft.vue、flow-editor/locale 和 semantic-mapping-agent/src/app/http-mapping/ 下 components/FactSourcesPage.vue、locale。FFS 将长度与核对说明就近放入所选 DB，SMA 在合格 GET 测试内常显 v1 辅助选点、HTTP 取值和失配阻断。两个应用目录各执行 pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit 和同前缀 exec vite build --outDir "$H/lead/$应用目录名" 均 0。SMA node --test tests/*.test.mjs 28/28 退出 0。Python 核对两组 locale 顶层键、八份文档 70 处相对链接文件及共享核心 21 个 SHA256 pin 通过。
- FFS、SMA 各执行 TMPDIR=$H/lead node "$H/lead/check.cjs"。初次沙箱 Chrome SIGABRT，获准外跑后发现仅悬停时 Esc 未关闭或误关父弹窗。改为只在提示期间捕获 Escape，隐藏或卸载清理。隔离 Chrome 加载实际 Vue 组件，SMA 在内存植入合成 GET 结果。明暗主题、中英文、悬停/聚焦/触屏点击、浮层可命中及 Esc 单独关闭共 24 项退出 0。各端构建有第三方 PURE 或大包等警告。本轮未改 Rust、业务规则、测试标准，未重跑原生及设备链路。
- SMA 中文提示另将“缺点”写明为“找不到点位”，同步 README 和 USER_GUIDE 后复跑类型、构建、28 个测试及链接检查通过。上文 Chrome 交互在该文字澄清之前执行，未改变交互代码。

## Developer handoff · QA2 后帮助收尾 · aiis-ics-arch::ARCH-PLC-003 r1 A/B

正式工作树已整合，HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交。交接全新上下文 Verification QA3 核验本次帮助和兼容性。按前述 git ls-files 与 SHA256 整行排序规则生成 $H/lead/implementation-qa3.sha256，核心 13、DS 35、DAA 30、FFS 15、SMA 22，共 115 项，较 QA2 新增或内容变化 31 项。清单 SHA256 为 77f47aede03641fd4a3e394068c0bb8c2df20d9c2573d4e6bdafa9e4cbe47cdd。根目录 shasum -a 256 -c "$H/lead/implementation-qa3.sha256" 与五模块 git diff --check 均 0。bundle 仅写 tasks.md。

保留 QA2 的 AC03 可追溯独立标准非优化 TIA 逐点和总长样本、AC04 三端双无号至改号冲突撤销与旧版恢复连续原生证据、AC08 三端中英文系统文件面板与取消、保存重开证据缺口。浏览器模拟不能补齐这些缺口。未使用真实现场、既有 profile、真实服务或客户文件，未更改 FF runtime、CU、C/D 或目标环境。已具备本地前端构建产物，未部署或验证目标机可用性。

资源。本轮隔离浏览器全部关闭，临时浏览器目录由驱动回收。保留 $H/{lead,ds,daa}/ 内隔离脚本、构建、日志及本次清单供独立核验，连同前轮证据待终验且确认正式整合和证据持久化后定向回收。不清退其他任务资源。

## QA3-01 返修 · r1 A/B · DS 普通手工草稿

- 在正式树 automation-world/device-simulator/runtime 下修改 src/services/queries.rs、src/services/configuration.rs、tests/configuration_store.rs。普通 queries::save 的首次完整 validate 移到共用 prepare 开头，仅将含自动长度或缺少块号的 v1 提交副本先提升为 v2，再做首次校验。保留 ETag、来源与派生字段保护、候选最终校验和存储 CAS。固定且已编号的 v1 仍按 v1 保存，未知版本不提升，未改持久化读取、历史版本、存储结构或业务 UI。
- DS 目录设 `H=$PWD/../../.local/ARCH-PLC-003`，导出 `DS_TEST_RUN_ROOT=$H/help/rework TMPDIR=$H/help/rework CARGO_TARGET_DIR=$H/ds/target`。新增普通保存回归，`cargo test --manifest-path runtime/Cargo.toml --locked --offline --features test-automation --test configuration_store manual_draft` 首次失败，before.log 记录 DB31 自动 8 字节返回 db_parameters。修复后及增加断言后均 1 通过、退出 0。实际由 App::open 新建隔离实例，queries::save 保存后从 v1 提交 BOOL 0.0、INT 2、REAL 4。DB31 自动、无号固定、无号自动、DB31 固定四组完整重开比对，包括稳定 ID、长度、块号与内容。无号补填 31、已冻结固定 v1 切换自动均核对，旧版内容不变。非法版本 99、块号 0、重复身份、长度 65537、过期 ETag 均被拒绝。
- `DS005_DAA_EXPORT=$H/daa/daa778.json DS005_DAA_EXPORT_SHA256=fb2e67770046470a071579c1f5e004a336743b25fa70651abe265f731fa1222e cargo test --manifest-path runtime/Cargo.toml --locked --offline --features test-automation --test source_import --test layout_naming --test point_display_names --test plc_catalog_export --test apply_retention --test plc_catalog_import --test versions --test configuration_store --no-fail-fast -- --test-threads=1` 两次退出 0，各 60 通过、2 忽略，最终记录 final-suite.log。三文件 rustfmt --edition 2021 --check 通过。
- DS 目录 `diff -qr -x target -x gen -x .env src-tauri "$H/ds/isolated/device-simulator/src-tauri"` 无差异，realpath 确认 runtime、native、shared 均指向正式树。在 $H/ds/isolated/device-simulator 按原命令 `TAURI_CONFIG='{"build":{"devUrl":"http://127.0.0.1:15468"}}' cargo build --manifest-path src-tauri/Cargo.toml --locked --offline --features native-s7` 成功，build.log 确认重编 ds-runtime 和桌面应用。
- 主会话原生 DEV 自查，以下路径以仓库根 .local/ARCH-PLC-003/help 为基准。通过 `python3 -B -` 内存驱动、15468 与 ds/dist，逐组新建 ui-check-* 临时 profile。空实例保存为 v1，中文 DB 点位页创建手工 DB，依次完成 BOOL 0.0、INT 2、REAL 4，自动长度依次 2、4、8，固定组关闭自动后填 8。配置栏经 ds_save_configuration 普通保存，英文重新启动核对配置与常显帮助宽度。31 自动、无号自动、无号固定均升为 v2，长度 8、偏移 [0,2,4]、块号和自动状态正确。第四组窗口加载前超时使组合命令退出 1，单独复跑 31 固定退出 0，重开仍 v1、31、auto=false、长度 8、偏移 [0,2,4]。四组中英文提示及宽度核对通过。未涉及设备 I/O。

## Developer handoff · QA3-01 返修 · aiis-ics-arch::ARCH-PLC-003 r1 A/B

正式工作树已整合，HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交。交接全新上下文 Verification QA4。按前述五目录 git ls-files -m -o --exclude-standard、SHA256 整行排序重建 `.local/ARCH-PLC-003/help/rework/implementation-qa4.sha256`，清单 SHA256 为 `8d58515f4e940e9fa92df69c5d6437d4de1d0538bde3c481c853b195f75ab9d9`。核心 13、DS 37、DAA 30、FFS 15、SMA 22，共 117 项。较 QA3 增列 DS runtime/src/services/queries.rs、runtime/tests/configuration_store.rs，更新 runtime/src/services/configuration.rs 摘要，无移出。根目录 `shasum -a 256 -c .local/ARCH-PLC-003/help/rework/implementation-qa4.sha256` 和五目录 git diff --check 通过。bundle 仅更新 tasks.md。

本轮仅处理 QA3-01，仍需独立验证。前述 AC03 独立 TIA 标准样本、AC04 三端完整原生变更与历史链路、AC08 三端原生系统选文件等证据缺口保留。未触及 C、D、客户文件、用户 profile、真实设备或业务服务。仅验证本机隔离调试构建，未部署或确认目标环境可用性。

资源。原生测试进程和 15468 已停，ui-check-* 临时 profile 已清理。保留 .local/ARCH-PLC-003/help/rework/ 的测试目录、日志和 QA4 清单及复用的 ds/target、ds/isolated、help/ds/dist，供复验使用，待终验并确认正式整合及证据持久化后定向回收。
