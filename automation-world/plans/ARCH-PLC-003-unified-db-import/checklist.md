Task ID: ARCH-PLC-003
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner accepted r1 A/B import recognition only. Full r1 QA4 remains qa_blocked on AC03, AC04 and AC08. C and D remain unapproved.
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: TIA 多 DB 自动建草稿、完整布局与长度、块号后补及跨应用点位交接
Owner: Automation World
Acceptance Chain Reference: 本任务精确范围批准 → Development → fresh-context Verification → Human Owner 终验

# QA1 · 2026-12-21 上海时间 · qa_failed

全新上下文 Verification 独立读取 [r1 批准范围](spec.md)、[A/B 交接](tasks.md)、工作树差异、源码和测试输出。完整 .db 与 .db + .udt 均可导入待核对草稿。DS 的旧预览失效和超限定位不满足 R01–02，退回 Development。AC03、AC08 另有证据缺口。C、D 未纳入。未做 Human Owner 终验。

## 需返修

1. **QA1-01 · AC01、AC08 · DS 旧票据仍有效，取消消耗预览容量。** 隔离空 Store 新建实例，固定同一 etag、实例、文件名 test.db、声明 A、无号、新建。第一个标准非优化 DB 的字段为 `value:INT;`，第二次改为 `other:INT;`。依次调用正式 `source_import::preview(A)`、`preview(B)`、`Configuration::confirm("import", A.token, A.expected_etag, A.candidate_sha256)`，实际成功且重读为旧 value。另起空实例连续预览相同单点 DB，每次按当前 UI 取消路径丢弃返回值，不提交。前 8 次成功，第 9 次报 `preview_capacity`，DB 数一直为 0。[导入面板](../../device-simulator/src/app/simulator/components/SourceImportPanel.vue) 第 57、86 行及 watch 仅清空 candidate，未释放票据。[配置服务](../../device-simulator/runtime/src/services/configuration.rs) 的 preview 保留多张票据 300 秒，confirm 未核对后续输入变化。[确认 IPC](../../device-simulator/src-tauri/src/commands/import.rs) 直接接到该服务。旧票据复用为服务级复现，未声称正常 UI 会自行提交。复验须拒绝已替换或取消的票据，旧输入无落盘，当前输入可提交，连续取消再预览不耗尽容量。
2. **QA1-02 · AC01、AC02 · 超限未逐块定位。** 同一 test.db 使用第一行 `DATA_BLOCK "A" { S7_Optimized_Access := 'FALSE' } VAR`，第二行 `x:ARRAY[0..1023] OF STRUCT y:ARRAY[1..5] OF INT; END_STRUCT;`，第三行 `END_VAR BEGIN END_DATA_BLOCK`。DS analyze 返回 issues 和 dependencyIssues 均为空，preview 仅报 `leaf_limits`，未给出 test.db、2 和 x[0].y。第二行换为 `x:ARRAY[0..256] OF STRING;`，同样扫描为空，preview 仅报 `layout_overflow:path=x[256]:line=2`，缺文件名。[DS diagnostic](../../device-simulator/runtime/src/services/source_import.rs) 只保留首个 code，[核心布局](../../shared/tia-import-core/src/layout.rs) 错误转换未保留文件。应逐块定位并允许只勾选合规块。直接多维语法反例能给出 test.db、2、A.x。

## AC 核对

| AC | QA1 观察与结论 |
| --- | --- |
| 01 | 失败见 QA1-01/02。三类型一 DB、跨文件、同名显式选源、缺失、循环、单块取消勾选、持久化、失败回滚和版本冲突均有通过用例。DS 人工偏移 16 在前插 INT 后保持。DAA、FFS 的旧输入或代次失效用例通过。 |
| 02 | 展开通过，超限定位失败。未改写 synthetic778.db 的 BOOL/INT/REAL/STRING 为 34/481/251/12，10 个默认 STRING[254]。逐行比对独立预编 TSV，含 units[-2].flags.ready[-1]、units[7]、备注-B。DS 另独立运行完整、拆分及逆序三种文件组合，逐项核对 778 路径、类型、字节、位及重开一致性，重导均 unchanged。 |
| 03 | 阻塞。合成 TSV 宽度与理论长度 4564、末偏移 4556 一致，手工 BOOL/INT/REAL/STRING[10] 最小 20，移至 100 扩至 104，删除仍保留 104。停用项、策略区、显式预留、重叠、65536 边界已覆盖。无独立 TIA 编译布局，不能证明实际偏移和长度。DS/DAA 对相关自动确认设防，FFS 提示人工核对。按用户澄清无需提供工程。仅获独立预期对照或批准调整此验收范围后解除。 |
| 04 | 服务验证通过，原生部分覆盖。DS、DAA、FFS 双无号草稿保存重开、冲突、补号、稳定 ID、未就绪限制与历史保护通过相关用例。DAA 72/73 后改 74 生成 DB74 名，FFS 保留旧目录直到确认替换。未独立走完三端原生撤销、改号和旧版恢复。 |
| 05 | 合成通过。默认忽略、声明与路径覆盖、重复、越界、表达式和函数调用拒绝，DS 正常确认及版本编译后隔离 Image 的 DB77 起始 INT 为 99，未执行源语句。 |
| 06 | 合成通过。DAA 完整 778 点重开，512 合规、513/778 拒绝，跨组、32/33 段、6400/6401、2/4 MiB 编码估算（最小增量 2）、524288/+1 正文边界覆盖。独立本机回环 200+56 字节分别 good、bad_read、bad_decode，后两种无正常值。 |
| 07 | 合成互读通过。DS 与 DAA 交接文件 origin、DB ID 和 778 个按 ID 比较的完整点对象相等，DB71、4564 字节、77 启用。DS 回读 DAA，FFS 分别读取两份及同源建表，SMA 两份核对、错绑、代次、类型、缺点、重开、旧 GET 和预算用例通过。DAA 的合成往返测试硬断言临时根为 DEV 的 daa，未在 QA 根执行该写入用例，使用 DEV 交换件独立逐点核对。 |
| 08 | 部分阻塞且取消见 QA1-01。核读 DEV 的 DS proof.log、DAA 双语 trace、FFS ipc-result/component-result、SMA native/cancel 日志。DS/DAA 为 WebView 注入文件，FFS 为分开的组件与 IPC，SMA 有原生选择记录。QA 未连续操作各系统文件面板至保存重开，需补独立原生关键路径证据。 |

**授权与兼容。** PW 离线调用实际 parse_sample，空/0/65536 号拒绝，1、65535 通过，512 合规，513/778 拒绝。使用 SQLAlchemy 查询对象和内存替身核对 history 按 DB71/74 分离。admit 按 PLC、实例、代次核对，同三元组下换号不产生平台拒绝，换未登记代次报 scope_rejected。DAA 的 sample_upload_bindings 与 next_sample_upload_ready 按含 DB 号的绑定筛选，旧队列与回执有独立回归。未证明改号后的完整跨系统上报授权，不能把平台登记当成逐 DB 授权。FFS 支持 v1 四类点展示，真实 S7 节点仍限制 INT 和既有写入条件。DS/DAA 的 LREAL v1 导出拒绝。FF Rust、C# 保留各自配置与路径拒绝，Python 旧配置拒绝用例通过，C++ 无执行证据。

## 候选和命令

macOS arm64 Darwin 24.6.0，Cargo 1.89.0，Node 22.19.0，pnpm 11.11.0。正式工作树已整合未提交，HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3。仓库根 C=.local/ARCH-PLC-003、Q=$C/qa1，使用绝对路径及 TMPDIR=$Q/tmp。以下成功命令退出 0。仅核心、DS runtime 在 QA 目录重新编译，其余 Rust 应用直接独立运行交接构建的测试程序。

- `shasum -a 256 -c $C/core/implementation.sha256` 共 105 项匹配，清单摘要 948c02bbd587e7e03624f9b6628a068c1442d027dcb865ec03efbe7b5d92dd82。五目录 `git diff --check` 通过。Python pathlib/json/hashlib 核对 21 个共享 pin、旧清单与 HEAD、双语键及 Markdown 本地文件链接。输入/TSV 的 SHA256 为 1d23abdcc2455af2220453258e7d25f26f3742b59d74c3f4b478d70e283d2098 / bc2ec8e086ba8d01b40601c7427f15c66907c8bfc0dde31de7d0c0ea4ce4a9d9。
- 核心 `cargo test --offline --locked --target-dir $Q/core` 15 通过。DS 设置 DS_TEST_RUN_ROOT=$Q/ds、DS_SYNTHETIC_EXCHANGE=$Q/exchange、DS005_DAA_EXPORT=$C/daa/daa778.json 及 DS005_DAA_EXPORT_SHA256=fb2e67770046470a071579c1f5e004a336743b25fa70651abe265f731fa1222e，执行 `cargo test --manifest-path runtime/Cargo.toml --locked --offline --target-dir $Q/ds-target --features test-automation --test source_import --test layout_naming --test point_display_names --test plc_catalog_export --test apply_retention --test plc_catalog_import --test versions --test configuration_store --no-fail-fast` 56 通过，2 辅助用例忽略。
- DS 独立探针对上述构建的 ds_runtime、serde_json 用 `rustc --edition=2021` 从标准输入链接。首次缺 ds_s7_native 退出 1，指定 `-L native` 及 DYLD_LIBRARY_PATH 为 $Q/ds-target/debug/build/ds-runtime-*/out/native 后编译运行成功。仓库根依次运行 `$Q/two-inputs`、`$Q/probe`、`$Q/cancel`、`$Q/diag`，均退出 0，后 3 项打印上述实际失败行为。
- 各应用 src-tauri 下运行 $C/{daa,ffs,sma}/target/debug/deps 中对应测试程序。DAA `aiis_data_acquisition_agent_lib-65ddc516f7787eb6 tia_source source_import_tests long_string_requires plc_layout catalog_export_tests versioned_configuration_import_activation domain::sample_upload::tests catalog_import_tests v2_group_read` 50 通过 1 忽略。另跑 `owned_loopback_long_string_segments --nocapture` 1 通过及 `v4_candidates_bind_oldest_and_newest_to_confirmed_source_and_target rebind_rechecks_complete_sources_after_late_historical_cycle reporting_settings_are_atomic_and_sampling_preserves_each_start_binding` 3 通过。
- FFS_DS_EXCHANGE=$C/exchange/ds778.json（SHA256 5c91d643303137444cdf8a547949f7b505560d305facccd6016c80fb56f24260），`aiis_ics_control_agent_lib-717d9705443926f7 services::ca_ --include-ignored --test-threads=1` 15 通过，换 DAA 文件 `tia::tests::ds_exchange --ignored` 1 通过。SMA_EXCHANGE=$C，`aiis_semantic_mapping_agent_lib-3cbdb50a83b690a8 catalog --include-ignored --test-threads=1` 沙箱 bind 拒绝退出 101，获准后 6 通过。
- 四应用 `pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit`，DAA `node --test tests/*.test.mjs` 62 通过，SMA `pnpm --config.verify-deps-before-run=false test` 28 通过。FF Rust `FF004_EVIDENCE_ROOT=$Q/ff-rust $C/compat/rust-target/debug/deps/plc_catalog-2427c666b02ad94a --test-threads=1` 4 通过。FF Python `uv run --locked --no-sync --offline --python 3.11 --no-python-downloads python -B -m pytest -p no:cacheprovider -q tests/unit/test_cli_config.py::test_config_rejections` 1 通过。C# `dotnet vstest $C/compat/cs-local/bin/FieldFlow.Tests/Release/net10.0/FieldFlow.Tests.dll --TestCaseFilter:FullyQualifiedName~ConfigurationTests --ResultsDirectory:$Q/csharp` 沙箱 bind 退出 1，获准后 7 通过。PW backend-python `uv run --locked --offline --no-sync python -B -` 使用 vectors-acquisition-lreal-r1.json 派生合成输入、内存 Base 和查询替身，无真实库。

**交接及资源。** 仅写本清单，待 Development 修复并重新交接独立复验。未部署，目标环境未验证，未访问客户文件、真实设备或业务服务，未操作已有 15194 进程。测试进程已退出，临时环回已结束。保留 .local/ARCH-PLC-003/qa1/ 构建、合成数据库、探针、日志与交换件供复验，DEV 原有证据仍按 tasks.md 保留，终验并确认整合与证据持久化后定向清理。

# QA2 · 2026-12-21 上海时间 · qa_blocked

**QA1-01、QA1-02 复验通过。** 使用全新上下文，在 [r1 A/B](spec.md) 的 [返修交接](tasks.md) 后独立核对正式树、差异、实现和测试输出。完整单 .db 内含 TYPE、拆分 .db 与 .udt 均可保存和重开待核对草稿，无需用户提供 TIA 工程。未发现需退回 Development 的同项失败。AC03、04、08 仍缺下列必要证据，整体不能记为 qa_passed。C、D 未验证。QA1 及当时的失败结论保留。

## 复现与回归

| AC | QA2 证据和结论 |
| --- | --- |
| 01 | **QA1-01 关闭。** [DS 服务](../../device-simulator/runtime/src/services/configuration.rs) 以互斥锁串行替换与确认，只撤销 import 票据。[面板](../../device-simulator/src/app/simulator/components/SourceImportPanel.vue) 在取消、输入变化和卸载时释放。独立探针用 QA1 同一 test.db、A、etag，value 改为 other 后确认旧票据报 preview_not_found，取消后确认被拒。再连续预览、取消、尝试提交 20 次，etag 不变。最后新预览提交只写入 other。正式测试另覆盖扫描、替换失败、其他票据保护、同名依赖、来源变化、未选项、回滚和版本冲突。 |
| 01、02 | **QA1-02 关闭。** 独立重跑原两条超限输入，扫描分别返回 test.db 第 2 行 leaf_limits / x[0].y 和 layout_overflow / x[256]，预览拒绝且 etag 不变。另用 x:ARRAY[-3..253] OF Item，Item 的默认 STRING 字段 y 报 item.udt 第 3 行 x[253].y。三次仅勾选同文件显式非优化的合法 OK 块均能保存。DS IPC 响应与扫描一致。DAA、FFS 测试覆盖跨文件 x[256].y 与合法兄弟块。直接多维声明拒绝。 |
| 02 | 合成通过。独立 DS 探针按 DATA_BLOCK 前分割原件，依次用完整 .db、.db + .udt、.udt + .db，均自动关联 3 个 TYPE。每组保存、关闭 Store、重开后与预览工作区相等，无号、地址未确认，逐行核对 778 个路径、类型、字节、位，重导 unchanged。DAA 同三组及 FFS 完整和拆分的持久化测试通过。BOOL、INT、REAL、STRING 分别 34、481、251、12。 |
| 03 | **阻塞。** 预编 TSV、核心宽度与边界、DS 手工最小值与预留、FFS 20→104 测试通过。末偏移 4556、理论长度 4564。DS layout_review、DAA layout_review_required 和 FFS 人工复核提示仍在。合成清单不能认证现场偏移。须取得独立可追溯的标准非优化 TIA 样本，按 r1 逐点比较及核对总长。 |
| 04 | **原生部分阻塞。** 双无号与冲突、补改号、稳定身份、历史、版本回退等服务级用例通过。核读 DEV 的 DS、DAA 重开记录和 FFS 保存、重开 IPC 结果。仍须在隔离原生 DS、DAA、FFS 补齐从双无号草稿重开到补号、冲突、改号、撤销、旧版恢复的连续操作，核对活动配置与历史不变。 |
| 05 | 合成通过。重跑核心默认、声明、路径覆盖、重复、范围与表达式拒绝及 DS 安全初值、版本测试，沿用 QA1 隔离 Image 结果。 |
| 06 | 合成通过。DAA 本轮重跑完整 778 点与启用预算、分段、编码、正文、长串缺段与坏头测试。512 合规集与 513、778 全启用拒绝结论维持。未改动的驱动回环沿用 QA1 的 200+56 及两种故障证据，本轮未另启 S7。 |
| 07 | 合成通过。QA2 独立生成 DS 文件并通过 DAA 运行导入、确认、选组再导出，DS 回读 DAA 成功。两文件 origin、DB ID 和按 ID 对齐的完整点对象相等，DB71、4564 字节、778 点、77 启用，各点路径、类型、字节和位对齐 TSV。FFS、SMA 均读取两份文件，SMA 本机合成 HTTP 失配及过期预览拒绝、回环上限通过。交换文件为按合成清单确认的样本，不代表待核草稿可直接导出。 |
| 08 | **原生部分阻塞。** DS 取消副作用已复测。核读 DEV 的 ds/qa1-visible.log 中文及 qa1-visible-first.log 英文记录，均有定位、778/4564、取消后保存、重开两无号记录。合并运行中的中文超时由后续中文单跑覆盖。DAA 双语 trace 重开 2 DB 共 779 点，FFS 独立组件双语 778 行与 IPC 分段记录。仍须补齐 DS、DAA、FFS 原生系统选文件、取消无写入、确认保存重开的中英文独立证据。WebView 注入文件无法覆盖系统面板。SMA、FF 和 PW 兼容矩阵沿用上文 QA1 边界，未重测真实跨系统授权，不引申为平台按 DB 号授权。 |

## 正式候选和复验命令

macOS arm64 Darwin 24.6.0，Cargo 1.89.0、Node 22.19.0、pnpm 11.11.0。正式树 HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，已整合未提交。C 为仓库根下 .local/ARCH-PLC-003 的绝对路径，Q=$C/qa2，默认 TMPDIR=$Q/tmp。除下述过程性失败外，最终命令退出 0。

- 根目录 `shasum -a 256 -c $C/core/implementation-qa2.sha256`、五模块 `git diff --check`。Python 按 git ls-files -m -o --exclude-standard 重建 108 项清单，摘要 47f1f3b6ef88c867a29c93dacc43edce28ed86d0d4c938db481e407eb3966fc3，与交接一致。QA1 至本轮共 23 项新增或摘要变化。另核对原件及 TSV 同 QA1 摘要、21 项核心 pin、旧清单与 HEAD、双语键及 17 份 Markdown 本地文件链接。
- 核心 `cargo test --locked --offline --target-dir "$Q/core"` 16 通过。DS 目录设 DS_TEST_RUN_ROOT=$Q/ds，命令前缀 `cargo test --manifest-path runtime/Cargo.toml --locked --offline --target-dir $Q/ds-target --features test-automation`。先以 DS_SYNTHETIC_EXCHANGE=$Q/exchange 跑 `--test plc_catalog_export synthetic778` 及 `--test source_import -- --test-threads=1`，1 和 10 通过。再将前者输出目录换为 $Q/ds-extra，设 DS005_DAA_EXPORT=$Q/daa/daa778.json 和下列回件 SHA256 为 DS005_DAA_EXPORT_SHA256，跑 `--test source_import --test layout_naming --test point_display_names --test plc_catalog_export --test apply_retention --test plc_catalog_import --test versions --test configuration_store --no-fail-fast -- --test-threads=1`，59 通过，2 辅助用例忽略。未复核 DEV 并行超时的稳定性。
- DS 独立探针由标准输入经 `rustc --edition=2021` 链接 $Q/ds-target/debug/deps 的 ds_runtime 与 serde_json，-L native 与 DYLD_LIBRARY_PATH 均取 debug/build/ds-runtime-*/out/native。最初兄弟块漏声明非优化报 optimized_access_unknown，直接 drop 后立即重开一次 profile_in_use，退出均 101。一次未设动态库路径退出 134。显式声明非优化、按 Store.shutdown 等待关闭并配置动态库后，根目录 `$Q/probe` 连续三轮通过。
- DAA 的旧驱动测试程序 65ddc516f7787eb6 仍断言 DEV 根，隔离运行退出 101，未使用其结果。DAA 目录从正式源码 `TMPDIR=$Q/daa cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --target-dir "$Q/daa-target" --lib synthetic778_catalog_roundtrip -- --ignored` 1 通过。恢复默认 TMPDIR，同前缀 `--lib -- tia_source source_import_tests long_string_requires plc_layout catalog_export_tests versioned_configuration_import_activation domain::sample_upload::tests catalog_import_tests v2_group_read --test-threads=1` 51 通过，1 忽略已单跑。DS 出件 SHA256 1df690debc8f77d5e59336d71e52ed4750ee56f6503d9c301ea88b9a8a0e064e，DAA 回件 3e99762058d4f9db9a366250d24d76ba6e642fe63f407a69b4942c2b7169af7a。
- FFS、SMA 在各自 src-tauri 运行交接测试程序。FFS_DS_EXCHANGE=$Q/exchange/ds778.json，`$C/ffs/target/debug/deps/aiis_ics_control_agent_lib-717d9705443926f7 services::ca_ --include-ignored --test-threads=1` 16 通过，改用 $Q/daa/daa778.json 跑 `tia::tests::ds_exchange --ignored` 1 通过。SMA_EXCHANGE=$Q，`$C/sma/target/debug/deps/aiis_semantic_mapping_agent_lib-3cbdb50a83b690a8 catalog --include-ignored --test-threads=1` 沙箱 bind 被拒退出 101，获准后 6 通过。
- DS `node --test tests/*.test.mjs` 64 通过、1 跳过。`pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit` 及同前缀 `exec vite build --outDir "$Q/dist"` 通过，保留大包警告。

**交接。** 将 qa_blocked 与上述缺证条件交 Human Owner，未作最终验收。若保持 r1，补齐证据后须重新独立核验。若调整验收范围，交 PM 修订并重新批准。未部署或验证目标机，未接触现有 15194、真实 profile、客户文件、设备或业务服务。仅更新本清单。

**资源。** QA2 测试进程与合成 HTTP 环回已结束。保留 .local/ARCH-PLC-003/qa2/ 下构建、探针、日志、合成存储和交换件，供核对及补验。未清退 DEV 与 QA1 资源，终验并核对正式整合、证据持久化后按归属定向回收。

# QA3 · 2026-12-21 上海时间 · qa_failed

**DS 手册 §2.2 不能按指引保存新建手工 DB，退回 Development。** 双语提示交互和链接检查通过，DS 手工操作路径失败。全新上下文 Verification 核读 [批准规格](spec.md)、[QA2 后帮助交接](tasks.md)、原清单、正式树、差异及自检输出。其余未改运行规则的部分沿用 QA2 及其引用的 QA1 证据。未扩大至 C、D。

## QA3-01 · R04、R05 / AC03、AC04、AC08 · 新工作区手工 DB 自动长度或留空编号无法保存

协调者另报在原生 DS 空 profile 按 [手册 §2.2](../../device-simulator/USER_GUIDE.zh-CN.md#manual-create) 保存实例，新增 DB31，逐个添加 BOOL 0.0、INT 2、REAL 4，长度依次为 2、4、8，配置栏保存草稿返回 db_parameters。QA3 独立核对 [前端提交](../../device-simulator/src/console/composables/useDeviceSimulator.ts)、[IPC](../../device-simulator/src-tauri/src/commands/configuration.rs) 与运行时，并从普通命令委派的 queries::save 复现。未将导入确认或直接调用 Configuration::save 当成普通保存。

- 仓库根设 T=.local/ARCH-PLC-003/qa2/ds-target/debug 的绝对路径，N=$T/build/ds-runtime-3a1f1c5c1ca3d4db/out/native，Q 如下。由标准输入运行 `rustc --edition=2021 -L dependency=$T/deps -L native=$N --extern ds_runtime=$T/deps/libds_runtime-8ae9590a2575a712.rlib --extern serde_json=$T/deps/libserde_json-a702980fe514ed90.rlib -o "$Q/manual-save" -`，链接与当前实现摘要相符的 QA2 运行库。执行 `TMPDIR=$Q DYLD_LIBRARY_PATH=$N "$Q/manual-save"`，编译和探针均退出 0，以下三次业务保存明确失败。未启动监听。
- App::open_desktop 使用全新隔离目录，queries::save 仅保存一个合成实例，重读 schemaVersion=1。保留相同 etag，在该工作区新增手工 Manual_Demo，三点如上，各有 UUID 和地址理由，length=8，confirmPoints 为空。依次测试「31 号自动」「无号固定」「无号自动」。单独 prepare 均能产生 v2 候选，普通 queries::save 却均返回 db_parameters，重读 etag 不变且 DB 数为 0。最后同输入「31 号固定」普通保存成功，etag 改变，重读有 1 个 DB。
- [queries.rs](../../device-simulator/runtime/src/services/queries.rs) 第 57 行先 validate，才于第 58 行调用 [prepare](../../device-simulator/runtime/src/services/configuration.rs) 提升为 v2。[校验器](../../device-simulator/runtime/src/domain/configuration.rs) 第 335 行拒绝 v1 中的无号或自动长度。Vue 复制当前草稿并原样提交。该运行时路径相对 QA2 未变，手册操作复核暴露了原有缺陷。
- 复验须从新建和已保存的 v1 工作区，沿普通 ds_save_configuration 验证自动长度 8、无号草稿及组合可保存，重开后长度、编号状态、稳定 ID 和内容正确。保留固定长度、非法编号与越界拒绝、失败无写入等回归。只验证文件导入或底层准备函数不足以关闭本项。

## 复验结果

| 覆盖项 | QA3 观察 |
| --- | --- |
| AC01、02、05、08 · DS | 中文转英文后，选源和标量初值两个入口均能查看提示。页面区分单个完整 .db 与同选外部 .udt，说明默认勾选、跳过、更新目标、后补号和初值默认忽略。帮助说明重名选源、覆盖顺序与冲突时仅导结构。核对手册 §2.2 的 BOOL 0.0、INT 2、REAL 4 和自动 8 字节，源码按最远末端及策略区域扩至偶数，自动时长度框禁用，非目录 DB 常显解释。 |
| AC01、03、04、06、08 · DAA | 导入和完整结构内的长度帮助均可见。双语页面与操作手册区分编号 1–65535、长度上限 65536、预留边界、保存草稿和激活。核对运行时 4 同 DB 同组最多启用 512 点，读取 32 段、每段 200 字节、总计 6400 字节，编码估算 2/4 MiB 和 v2 正文 524288 字节。未将采集上限当作导入截断条件。 |
| AC01、03、04、07、08 · FFS | 在实际建表组件注入匿名无号草稿，看到选择文件、默认候选、显式更新、理论／最小／分配 8/8/8、预留与核对说明。双语 README 明确确认目录、重绑与流程复核，真实读取限 INT，写入仅模拟。 |
| AC07、08 · SMA | 实际事实来源组件注入 latest、/data 的合成测试结果，双语提示可见，中文已显示“找不到点位”。核对界面与指南的可选只读 v1、手工比对、质量 good、HTTP pointId 取值、失配阻断及独立回环限额。未调用服务。 |

协调者另报 DS 隔离 WebView 中文注入三点匿名源、预览保存、英文重启重开，空号、自动 8 字节、只读框、选源及长度常显无溢出。此项为协调者补充，QA3 未自行重做该原生操作，不能覆盖系统选文件面板或手工逐点创建流程。

## 候选、命令与限制

macOS arm64 Darwin 24.6.0，Node 22.19.0、pnpm 11.11.0、Cargo 1.89.0。正式树 HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，已整合未提交。H 为仓库根 .local/ARCH-PLC-003/help 的绝对路径，Q=$H/qa3，构建与浏览器使用 TMPDIR=$Q。以下最终命令均退出 0。

- 仓库根 `shasum -a 256 -c "$H/lead/implementation-qa3.sha256"`、五模块 `git diff --check` 通过。Python 按 `git ls-files -m -o --exclude-standard` 重建 115 项，逐字节一致，清单 SHA256 为 77f47aede03641fd4a3e394068c0bb8c2df20d9c2573d4e6bdafa9e4cbe47cdd。对照 QA2 的 108 项清单，新增纳入 7、摘要变化 24、移出 0。增量为 16 份文档、8 份翻译、6 份 Vue 文件和 DS 输入摘要。未含 Rust、公共 CU、FF runtime 或 PW。
- Python pathlib、json、hashlib、re 检查 16 份文档共 240 处本地链接，其中 92 处含锚点，目标均存在。21 个核心 pin 与文件相符。DS、DAA、FFS、SMA 模块中英叶键分别 682、313、253、242，键和占位符匹配。按 package.json 与 Tauri 配置核对四端 `pnpm tauri dev` 入口和驱动声明，未启动默认 profile。仓库根 `CARGO_TARGET_DIR=$Q/core cargo test --manifest-path automation-world/shared/tia-import-core/Cargo.toml --locked --offline` 16 通过。
- 四应用目录分别执行 `pnpm --config.verify-deps-before-run=false run build --outDir "$Q/$应用目录名"`，含 vue-tsc，保留 Vite 大包及第三方注解警告。独立构建的 14 份文件与交接构建同路径文件逐字节相同，DEV 的 DAA、FFS、SMA 临时目录另有旧构建文件，未用作验证输入。DS、DAA、SMA `node --test tests/*.test.mjs` 分别 64、62、28 通过，DS 既有故障注入用例跳过 1。FFS 同层通配无匹配退出 1，改按实际目录 `node --test tests/arch-aw-009/*.test.mjs` 2 通过。
- 沙箱启动 Chrome 遇 SIGABRT，Node 退出 1。获准后各应用目录以 `TMPDIR=$Q node -` 内存运行核读过的 $H/{ds,daa,lead}/check.cjs，DS 拦截请求加载 QA3 构建，其他三端 Vite 内存装配正式组件和匿名状态。补查浮层数量、视口边界、水平溢出、中心命中及 Esc 后入口仍可见。1280×720 两语言 hover、focus、tap，DS 与 DAA 各两个入口，FFS 与 SMA 各一个入口并遍历明暗主题，共 48 项通过。一次窄屏复跑仍为默认视口，未计入窄屏。明确读取 800×720 后另查 6 个入口双语 hover 和 Esc 共 12 项通过。按键关闭提示未误关父弹窗。触屏为浏览器模拟。

**阻塞与交接。** QA3-01 退回 Development，重新交接后须由全新上下文独立复验。未做终验。AC03 另缺可追溯的独立标准非优化 TIA 逐点偏移及总长对照。AC04 缺 DS、DAA、FFS 从双无号重开到补号、冲突、改号、撤销、旧版恢复与历史保护的连续原生验证。AC08 缺三端中英文系统选文件、取消无写入及保存重开的独立原生证据。保持 r1 时须补齐后独立复验，变更验收范围须由 PM 修订并重新批准。未访问客户文件、已有 profile、实际设备或业务服务，未部署，目标机可用性未验证。

**资源。** QA3 测试及隔离浏览器已退出，临时浏览器 profile 由驱动回收。保留 .local/ARCH-PLC-003/help/qa3/ 下独立构建、缓存、测试日志、manual-save 探针及隔离合成库供返修核验。前轮证据及 DEV 资源继续按原记录保留，终验并确认整合和证据持久化后由协调者按归属定向回收。

# QA4 · 2026-12-21 上海时间 · qa_blocked

**QA3-01 复验通过，关闭。四端双语帮助沿用 QA3 通过结论。** 全新上下文 Verification 核对 [r1 A/B 批准范围](spec.md)、[QA3-01 返修交接](tasks.md)、历轮清单、正式源码、差异及测试输出。未发现本次返修需再退回 Development 的失败。r1 整体仍有三处证据缺口，交 Human Owner，未做终验。C、D 未纳入。

## 普通保存复验 · R04、R05 / AC03、04、08

[页面](../../device-simulator/src/console/composables/useDeviceSimulator.ts)提交工作区副本及 ETag，经 [ds_save_configuration](../../device-simulator/src-tauri/src/commands/configuration.rs) 到 [queries::save](../../device-simulator/runtime/src/services/queries.rs)。首次完整校验已进入 [prepare](../../device-simulator/runtime/src/services/configuration.rs)，仅在 v1 提交副本含自动长度或无号 DB 时先升到 v2。保留来源和派生字段保护、最终校验、存储 CAS 及历史读取规则。

独立探针每组用 App::open_desktop 新建隔离实例，普通保存得到 v1，按[手册 §2.2](../../device-simulator/USER_GUIDE.zh-CN.md#manual-create) 新增 Manual_Demo 和 BOOL 0.0、INT 2、REAL 4，长度 8，confirmPoints 为空。用 queries::save 保存，shutdown 后重新打开，逐组比对回执 ETag 及整个工作区，含 DB 和点 UUID、人工名称、地址、编号和自动标志。

| 编号 | 长度方式 | 保存及首次重开 |
| --- | --- | --- |
| 31 | 自动 | v2，8 字节 |
| 留空 | 固定 | v2，8 字节 |
| 留空 | 自动 | v2，8 字节 |
| 31 | 固定 | v1，8 字节 |

- 每组提交版本 99、编号 0、长度 65537、重复编号 31、重复身份、错误 ETag、REAL 起点 65533 均拒绝，分别核对草稿及 ETag 未变。编号 65536 在反序列化时拒绝。成功后用旧 ETag 尝试写回原空实例报 etag_conflict，三点仍在。
- 四组再补或改至 65535，自动长度，REAL 移至 65532，重开均为 v2、65536 字节，完整内容相符。固定 31 组先发布 v1 隔离快照再切换，二次重开后旧版本仍逐项相等。正式测试另覆盖无号补 31、固定 v1 切自动、冻结版本及回滚。
- 协调者在 tasks.md 记录原生中文页面逐点添加，自动长度 2→4→8，英文重启核对四组和常显帮助，固定 31 首次超时后单跑成功。核读 rework/{before,final-suite,build}.log，修复前 db_parameters 可见，隔离壳与正式 src-tauri 经 `diff -qr -x target -x gen -x .env` 一致，realpath 指向正式 runtime，日志含两者重编。原生 UI 结果来自协调者，QA4 独立复测到桌面运行时普通保存与重开，未另启窗口。

## 候选与命令

macOS arm64 Darwin 24.6.0，Cargo、rustc 1.89.0。正式树 HEAD 6049b814fada14acc3e31d45af643fa4b3f5f6a3，已整合未提交。C 为仓库根 .local/ARCH-PLC-003 的绝对路径，Q=$C/help/qa4。下列检查退出 0。

- 仓库根 `shasum -a 256 -c $C/help/rework/implementation-qa4.sha256`、五模块 `git diff --check`，Python 按 git ls-files -m -o --exclude-standard 重建并逐字节比对 117 项，清单摘要 8d58515f4e940e9fa92df69c5d6437d4de1d0538bde3c481c853b195f75ab9d9。相对 QA3 增列 queries.rs、configuration_store.rs，更新 configuration.rs，移出 0。DS 目录 `rustfmt --edition 2021 --check runtime/src/services/{configuration,queries}.rs runtime/tests/configuration_store.rs` 通过。
- DS 目录 TMPDIR=$Q、DS_TEST_RUN_ROOT=$Q/cases、CARGO_TARGET_DIR=$Q/target、DS005_DAA_EXPORT=$C/qa2/daa/daa778.json、DS005_DAA_EXPORT_SHA256=3e99762058d4f9db9a366250d24d76ba6e642fe63f407a69b4942c2b7169af7a。独立编译 `cargo test --manifest-path runtime/Cargo.toml --locked --offline --features test-automation --test source_import --test layout_naming --test point_display_names --test plc_catalog_export --test apply_retention --test plc_catalog_import --test versions --test configuration_store --no-fail-fast -- --test-threads=1`，60 通过，2 个辅助用例忽略。未验证并行稳定性。
- T=$Q/target/debug，N=$T/build/ds-runtime-3a1f1c5c1ca3d4db/out/native。仓库根以标准输入运行 `rustc --edition=2021 -L dependency=$T/deps -L native=$N --extern ds_runtime=$T/deps/libds_runtime-8ae9590a2575a712.rlib --extern serde_json=$T/deps/libserde_json-a702980fe514ed90.rlib -o "$Q/manual-save" -`，再运行 `TMPDIR=$Q DYLD_LIBRARY_PATH=$N "$Q/manual-save"`，四组断言均通过。

**证据边界与解除条件。** 四端文档、Vue、双语资源与 QA3 摘要一致，核读 qa3/*.ui.log 和 *.compact.log 中 48 与 12 项记录，沿用 QA3 交互、构建、翻译与链接结论。其余 AC01、02、05、06、07 沿用 QA2 及其引用证据，DS 相关回归见上。AC03 仍缺独立可追溯的标准非优化 TIA 逐叶地址、位、宽度和总长对照。AC04 仍缺 DS、DAA、FFS 双无号重开至补号、冲突、改号、撤销、恢复旧版及活动配置保护的连续原生验证。AC08 仍缺三端中英文原生系统选文件、取消无写入、确认保存及重开的独立证据。保持 r1 须补齐后独立复验，若改变标准须由 PM 修订并重新批准。未部署，目标机可用性未验证。未访问既有进程、真实 profile、客户文件、设备或业务服务。

**资源。** QA4 测试和探针已退出，无新增监听或 Docker 资源。保留 .local/ARCH-PLC-003/help/qa4/ 下构建、探针与合成库用于复核。前轮及 DEV 证据按原记录保留，终验后确认正式整合及证据持久化再由协调者定向回收。

<a id="owner-acceptance-r1"></a>

# Human Owner 终验 · 2026-12-21 上海时间 · owner_accepted（仅 r1 A、B 导入识别）

Human Owner 先澄清「能正常导入识别到就好了，不用功动tia之类的东西。联动之类的都已经做过了。现在是导入识别问题的问题」，随后明确决定：

> 好的，ARCH-PLC-003 A、B 阶段就按导入识别的范围验收通过吧，相关任务文档和状态同步更新一下，C、D 先不动。

Verification 据实转录该决定。**验收仅覆盖 A、B 的导入识别。** DS、DAA、FFS 支持内含完整类型的单个 .db，也支持 .db 与外部 .udt 一起导入。SMA 仍只读 v1 点表辅助选点。

协调会话此前对 Owner 指定原件做过本机隔离交叉检查，三端均导入、保存并重开，识别 1 个 DB、3 个 TYPE、778 个点，其中 BOOL 34、INT 481、REAL 251、STRING[254] 12。三端理论长度均为 5052 字节，字段路径、类型、字节及位一致。该记录与 QA 使用的 4564 字节合成样本分开，未作为独立 TIA 或现场证明。

保留 [r1 原验收标准](spec.md) 及 QA1–QA4 历史。全口径 QA4 仍为 `qa_blocked`，AC03 独立 TIA 布局、AC04 三端改号与恢复连续原生操作、AC08 双语系统文件面板等证据缺口仍在。本次未重跑测试、TIA 或联动，未扩大到部署或现场验收。C、D 未批准、未执行。

**交接与资源。** 复核 QA4 清单 SHA256 为 `8d58515f4e940e9fa92df69c5d6437d4de1d0538bde3c481c853b195f75ab9d9`，正式树 117 项均匹配。必要结果与限制已持久化于本清单及 [开发记录](tasks.md)。本次记录无新增临时资源。由协调者核对占用后定向回收 `.local/ARCH-PLC-003/` 下本任务已无依赖的临时资源。
