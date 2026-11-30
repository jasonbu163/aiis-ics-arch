Task ID: ARCH-ACQ-008
Revision: r1
Status: qa_failed
Owner Role: Verification
Handoff: AC02 的应用入口缺口退回 Development 与 PM。Human Owner 最终验收待定。

# 独立验证记录

2026-11-27，fresh-context Verification 在 macOS 15.7.7 arm64 正式工作树独立执行。HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。批准 spec 和 developer_handoff 的 SHA-256 分别为 `a425d161b997059ffd49482d2ae61ababff08a17d4968744cd776130a3ce3c55` 和 `3459178f211c43511d6d70f211a8b0a617918e6a9f66606af60db1325d7743cd`。启动时 49 项候选清单逐一匹配，清单 SHA-256 为 `57a0813536b9827c8a4d75c8396bf8dcc1d7fb181f8e69d08b186ba39935fd8c`。用批准前 status、diff 与逐文件比较脚本核对增量路径，49 项相符。正式源码已整合、未提交。测试前后两次复算相关 1654 文件，均匹配交接快照 `f989190a7840ba66a1f073800c7fa84c94736e454c56fe67bd3b0500e16ae3bf`。

## 阻断验收的发现

**AC02 在 SMA 应用入口处失败。** 规格第 2.5 节要求从 SMA 应用入口或现有 IPC 驱动映射预览。前端 [Acquisition API](../../automation-world/semantic-mapping-agent/src/app/twin-facts/api/acquisition.ts) 的预览调用 `acquisition_preview`。[Tauri 应用入口](../../automation-world/semantic-mapping-agent/src-tauri/src/app.rs) 的实际 `generate_handler!` 注册列表包含 Acquisition 的 latest、history、sample，却缺少该预览命令。独立断言同时核对前端 invoke 字符串及实际注册列表，第二项失败，退出 1。[链路测试](../../automation-world/semantic-mapping-agent/src-tauri/tests/acquisition_loopback_tests.rs) 的第 598 行直接调用 `flow::preview`。该服务能从真实 Core 生成正确的改名正文，测试绕过了上述应用入口。

`git show 9c30258 -- automation-world/semantic-mapping-agent/src-tauri/src/app.rs` 显示旧 Acquisition 预览、写入/投递等命令在本次批准前随界面换代撤下。注册中的 `sma_preview_mapping` 使用 mappingId、版本和 HTTP 来源状态，`sma_preview_target` 使用目标 ID 与输入字段。现有 QA 链未从这些入口对同一笔历史采集样本完成规格所列的筛选、改名与追溯预览。前端 Chrome 的通用 HTTP 界面也使用合成 IPC。

Development/PM 需协调当前受支持的预览入口与获批范围。若需变更 app.rs、命令注册或验收合同，进入新的 PM Revision 并取得 Human Owner 范围批准。复验须通过实际注册的应用命令或界面，驱动同一 S7 采样的历史事实，检查版本、点位选择、改名、质量、数值原文及目标预览正文，记录调用名、输入样本、输出数字和未发出目标 POST 的证据。

## 验收矩阵

| 项 | 独立结果 |
| --- | --- |
| AC01 通过 | 专用 DS 手工 DB501 经保存、关闭、重开，在 127.0.0.1:30103 运行。独立布局为 INT 42 占 [0,2)，LREAL 占 [2,10)，REAL 1.25 占 [10,14)。DAA 通过标准 .db 导入预览、命名、确认和激活，用 Snap7 读回。单点诊断、SQLite 原始 payload 与历史文本均为 1.2345678901234567。共享布局边界、非法来源、DS TIA 及 PLC JSON 拒绝和旧类型回归均有对应测试。初选 31283 被 DS 测试 guard 拒绝；改用允许的 QA 端口后通过。 |
| AC02 失败 | 同轮样本 8b92560b-d5c1-4af0-8a5d-d2cbefd961a8，冻结 POST SHA-256 为 3006f77811785721c667e38e06a945e2a35310a21c07975322e2823d25b5a0ad。QA 验证器将其原字节发送至 127.0.0.1:55757 的实际 Core，隔离 MySQL 中 history 哈希相同。latest、browse、history 及授权 next 与源 binary64 3ff3c0ca428c59fb 一致。SMA 原生服务读取同一 history ID，预览 mapped-lreal、LREAL、good，数字词法 1.2345678901234567。应用/IPC 入口见上。DAA 网络 worker 另有真实回环测试。 |
| AC03 通过 | 经原生配置编辑、确认、激活和 SQLite 采集分别运行默认、1、4、6 位并切回默认。采集详情始终为 23.456789012345，依次上报原数字、23.5、23.4568、23.456789、原数字。另验 REAL、无效位数、正负中点及跨整数位进位。Chrome 在 1440×900 中文浅色及 1024×768 英文深色实际选择保存 4 位并查看完整诊断，浏览器后端为合成 IPC。 |
| AC04 通过 | big-endian 解码核对负零、最小次正规数、最大有限值，空/7 字节报 bad_length，NaN、±Inf 报 bad_non_finite。调度器将读错或解码错映射为空值及原因。MySQL 核对 -0.0、5e-324、1.7976931348623157e+308 与 2.000010001E+140 原文本及全部读取面的 JSON number；坏质量空值带原因。非法类型、溢出等六个请求返回 422；仅一条原历史和一条事件。REAL 四字节和其他类型回归通过。 |
| AC05 通过 | 原生 SQLite 复验旧 REAL 的采集时版本、积压与冻结请求，及新 LREAL 配置切换、重启后同标识的原文与摘要。实际 worker 的错误回执/重试回环通过。实际 MySQL 同正文回 duplicate，尾随一个空格返回 409，未知来源代次 403、无令牌 next 401，授权租约与 ACK 重放通过。网络端点属于本机隔离服务，SMA 到目标正文预览为止。 |
| AC06 有限制 | 相关编译、构建、数值与机器合同检查通过，详见下表。两项既有套件断言仍红，另有一个压力用例首跑失败、单跑通过。SMA 应用级预览验证失败，AC06 不能作为完整应用链路的通过证据。 |

## 命令与环境

Rust 使用各 crate 的 Cargo.lock、离线依赖；Backend 使用项目 uv 锁定环境。MySQL 使用专用 QA 实例 127.0.0.1:53730，写前查询验证 8.4.6、UUID `38c9a446-ea0b-11f1-8d93-7e1b44b4c947` 和 28800 秒时差，专用凭据由 0600 文件注入子进程。夹具仅在随机 QA schema 运行并释放测试账号。所有浏览器及监听均为独立测试资源。

| 工作目录与执行命令 | 退出码及结果 |
| --- | --- |
| 共享 TIA：`cargo test --offline --locked` | 0，9 项。 |
| DS runtime：`cargo test --offline --locked --features test-automation --no-fail-fast --test plc_catalog_import --test plc_catalog_export --test source_import --test apply_retention --test typed_rules -- --test-threads=1` | 101。apply 5、export 14、source 5、typed 7 通过。catalog import 首轮 6/8。普通最大目录单跑成功（0），超大目录单跑仍在 plc_catalog_import.rs:718 报 save_receipt_unknown（101）。批准前完整源码同用例同位置同错；基线运行日志 SHA-256 为 f96aa9db76c80d5d4b6c656ad7bf070e34ff53207633d40a0e088e4f93b2d7a3。 |
| DAA src-tauri：`cargo check --offline --locked --features rust-snap7-driver`；同选项 `cargo test --lib` 分别过滤 domain::sample_upload::tests、infrastructure::local_store::sample_upload_tests、lreal_decodes_binary64_and_rejects_invalid_wire_values、v2_saved_binding_cycle_reopens_and_delivers_matching_receipts_over_loopback | 均 0，分别 8、22、1、1 项。QA 单独构建 DS harness，执行 run-native.py 轮次成功。 |
| SMA src-tauri：`cargo check --offline --locked`、`cargo test --offline --locked --test acquisition_loopback_tests -- --test-threads=1` | 0，常规 3 通过、2 个显式运行项忽略；同样本链另行启用 lreal_preview_from_isolated_core_sample，通过。 |
| DAA、SMA 各 `pnpm build`；DAA `node --test tests/point-editing.test.mjs tests/sample-details.test.mjs`；SMA `pnpm test`；独立 browser.py | 均 0。DAA 31 项、SMA 28 项。Chrome 的两个 Vite 端口 16218、16219，双语诊断与通用界面数字显示成功。 |
| backend：`uv run --offline --locked --no-sync pytest -q tests/test_plc_facts_v2.py tests/test_acquisition_data_browse.py tests/test_acquisition_consumption_contract.py` | 1，97 通过、2 跳过、1 失败。单跑 test_single_forward_successor 同样退出 1。原断言要求 head 9e0c5d41b7a2，实际 32ab7e787d26，两条能源迁移文件在批准前 status 中已有记录。 |
| backend：同 uv 环境 `pytest -q -s tests_mysql/test_acquisition_consumption.py -k 'lreal or lease_lost_commit_replay'`；`pytest -q -s <qa>/test_chain.py` | 均 0。隔离 MySQL 2 项通过；同一样本 TCP/Core/MySQL/SMA 服务链 1 项通过。 |
| 正式树：`git diff --check`、15 份既有发布 JSON 与 git show HEAD 字节比对、6 份新 JSON 解析、变更 Markdown 相对链接、合同测试与双语文档核对 | 通过。新 OpenAPI 与运行路由/模型、独立 Schema 与响应向量一致。 |

## 交接与资源

此版本的隔离源码环境已能采集、上报、存取 LREAL 并在 SMA 原生服务层预览。应用入口验收仍待返工，Windows 原生、现场 PLC、业务环境启用及最终验收留待对应门槛。本轮只写入本 checklist。

QA 的 DS、Core HTTP、两处 Vite 和 Chrome 会话已结束，四个端口均无监听。MySQL 夹具已释放测试 schema 和账号。QA 构建缓存、合成 profile 与临时测试目录完成回收。临时 QA 证据目录 `/private/tmp/arch-acq008-r1.kmTsgl/qa/` 交协调者，核对本 checklist 后可与本轮交接目录一并回收。隔离 MySQL 容器由协调者按原授权回收。

## ARCH-ACQ-008 r2 独立验证

- Revision: r2
- Status: qa_passed
- Owner Role: Verification
- Handoff: 交 Human Owner 最终验收。r1 的失败与其当时候选对应，原记录保留。

2026-11-27，fresh-context Verification 在正式工作树、macOS 15.7.7 arm64 上独立复验。HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`。批准规格 SHA-256 为 `3820b1bb8268bbfe45cb13f91fd3e1e67fcd1cb2b5f1530520326e561cafa072`，Development 交接为 `29fa3cd9f15948327b23179aaa0195624e8625ff17f73f8e034302fd2827253b`。r1 原 checklist 的 9172 字节 SHA-256 为 `bd1343bd626a7a0e5b673d2c2b0577c771a69573fbf25b63acd9a0bf68742ac7`。按批准前 SMA 清单和 `audit-sma-scope.py dev/candidate-r2.sha256` 核实 r2 的 17 个文件均在允许范围，清单 SHA-256 为 `538fea02b3bdc192f2cb320d2f27295f6ae44a4372387f32154c84942065fc42`。r1 的 49 个文件逐字节匹配。测试前后执行 `snapshot-candidate.py compare handoff-source.json`，1654 项均匹配 `6c3ef51f2b6359e5963a4f3d6dd247068189358aa6dd202f3d9205fd3b4b1b7d`。

### AC02 同一样本的实际应用预览

QA 的 DS 在 127.0.0.1:30103 将手工 DB501 保存、重开并启动。DAA 经实际 Snap7、配置激活及本地采集生成冻结正文，QA 驱动将这份原字节送入 127.0.0.1:60984 的 Core HTTP。QA 专用 MySQL 8.4.6 为 127.0.0.1:58834，UUID 为 `c2b32ac0-ea0f-11f1-beaa-82a1922c7e98`，时差为 +28800 秒。凭据文件模式 0600，夹具在写入前核验服务身份。首次上报返回 created，再发相同正文为 duplicate，追加空格为 409。数据库 history 的 content_hash 等于冻结正文 SHA-256 `e921f4aacb2d013009ef1bc11c2d1f6c448a15629d2daf04bc7f58e8ca2deded`。history、latest、browse 和授权 next 均读回同一点的 LREAL、good 与同一 binary64。

| 核对项 | 独立实测值 |
| --- | --- |
| 样本 / 历史 / 点位 | `1421de31-1ef8-4b1f-bb14-bdde0f8832eb` / `5` / `f2bb8c30-0681-42cd-a77c-ab147347f2f7` |
| 上游配置与时间 | `eff4db67-2aad-411d-b943-9d457e0dc544`，`2026-11-27T11:13:08.373+08:00` |
| SMA 输入 | 预览配置 revision 8，`sma_latest_sources` 快照 version 1，`sma_preview_mapping` 返回同一版本。来源点为 LREAL、good、原文 `1.2345678901234567`。 |
| SMA 目标正文 | 仅含字段 `renamed`，值为 JSON number `1.2345678901234567`，binary64 为 `3ff3c0ca428c59fb`。同一 DB 的额外 INT 和 REAL 均被筛除。 |
| 发送与版本防护 | 显式测试 GET 后无快照，启动 GET 才发布，停止 GET 后预览、取消。POST 调度保持 stopped，127.0.0.1:60989 的目标记录器计数为 0。变更来源后配置 revision 9，旧快照仍存于 SQLite，读取新定义时得到空快照。配置表 schema_version 与 SQLite user_version 均为 1。 |

独立构建的 SMA 桌面二进制 SHA-256 为 `7e82a73daa9b02c18cf22df923f33c0b30ba235d80a9fbc17a60de544be6da71`。QA 使用独占应用标识、incognito WebView、测试 profile 和测试配置文件。通过正式 main.rs/app.rs 的已注册 IPC 完成 28 次调用，包括 change_local_configuration、sma_test_source、sma_start_runtime、sma_latest_sources、sma_stop_runtime、sma_preview_mapping、sma_cancel_post。QA 在参考场景中额外对两个 IEEE 位串作常量断言。原生结果 SHA-256 为 `94f3bd64defb246056dd5dd0f4a6b2dff07e090c9538fe9c18659d224b59e509`。

### AC02a 和兼容性

- 同一应用读取真实 Core 的历史 8，上游 configRevision 为 null。源文本 `-0`、`2.000010001E+140` 分别组包为 JSON number `-0.0`、`2.000010001e+140`，位串分别为 `8000000000000000`、`5d10cb765346bea1`。BAD 为 null，原因 bad_non_finite。必填返回 SMA_HTTP_POINT_QUALITY_REJECTED，可选 BAD 和缺点在目标正文均省略。旧 expectedRevision 返回 SMA_CONFIGURATION_CONFLICT，变更历史 ID 后测试返回 404 且无法预览。Rust 回归另验 HTTP 200 但响应历史 ID 失配，以及重开后原生快照回读。
- QA 另用实际桌面保存无 acquisitionHistoryId 的普通来源，采集 234.125 后停止。检查 SQLite 中旧格式点位无 acquisition 字段，将该 profile 复制到另一个独占目录，重启桌面且不启动 GET。两次 sma_preview_mapping 均输出数字 234.125、配置 revision 3、快照 version 1、目标 POST 0，重开后 fromPreviousSession 为 true。首次 QA 脚本以紧凑字符串断言缩进正文，退出 1；改按解析后的 JSON 值断言后，两轮均通过。

### 其他验收项、命令与限制

| 项目 | 本轮结果 |
| --- | --- |
| AC01、AC03 | r1 的布局、DS 导入边界、采集原值及默认/1/4/6 位 POST 舍入继续适用。本轮独立构建 DS harness，执行 qa/run-native.py，内部运行 DAA `cargo test --locked --offline --features rust-snap7-driver --lib lreal_tia_activation -- --nocapture`，退出 0。 |
| AC04、AC05 | r1 的长短字节、非有限值、旧配置、实际 worker 失回执/重试证据继续适用。本轮 `python3 run_isolated_tests.py qa mysql <qa/mysql-round>` 退出 0，2 项通过，覆盖数值原文、非法输入、租约和重放；同正文与冲突另由上述实链复验。 |
| AC02 / AC02a 实链 | `native_ipc.py build <qa/native-build> <qa/scenario.js> --target <任务构建缓存>` 及 `run_isolated_tests.py qa chain <qa> --native <qa/native-build/aiis-semantic-mapping-agent>` 均退出 0。后者 1 项通过、2 条 WebSocket 依赖弃用警告。 |
| AC06 Rust | Rust 1.89.0。SMA `cargo check --offline --locked` 退出 0；`cargo test --offline --locked --lib services::http_mapping::acceptance_tests -- --test-threads=1` 初次因沙箱 bind EPERM 退出 101，同命令在获准回环环境退出 0，6 项通过。r2 六个 Rust 文件的 rustfmt 定向检查通过；全 crate fmt 检查仍只报告 r1 两个未变文件 acquisition.rs 与 acquisition_loopback_tests.rs 的排版差异。 |
| AC06 双语与合同 | Node 22.19.0、pnpm 11.11.0。SMA 的 `pnpm check`、`pnpm test`、`pnpm build --outDir <qa/dist> --emptyOutDir` 均退出 0，28 项前端测试通过。独占 Chrome 回环端口 60201，以 PC 1440×900、平板 1024×768 检查中英文、明暗主题、历史选择保存、原文/目标文本、弹窗及遮罩取消，退出 0。浏览器使用合成 IPC，实际 IPC 证据见 AC02。224 个双语叶键对称，两份 SMA README 的本地链接有效。15 份既有发布 JSON 与 HEAD 逐字节匹配，包含新增 6 份在内的 21 份 JSON 均解析成功；git diff --check 通过。 |
| 基线限制 | 本轮重跑 DS 超大目录用例，仍在 plc_catalog_import.rs:718 收到 save_receipt_unknown，退出 101。r1 记录中同位置的批准前对照证据继续适用，旧临时对照日志已回收。本轮定向重跑 backend 的 test_single_forward_successor，退出 1，预期 head 9e0c5d41b7a2，实际 32ab7e787d26。两项能源迁移已见批准前 status。r1 普通大目录压力用例曾单跑通过。上述既有失败与全量 fmt 限制一并交 Human Owner。 |

正式工作树已整合当前未提交候选，隔离 macOS 环境的采集、上报和 SMA 映射预览可用。Windows、现场 PLC、实际业务配置和部署切换仍待相应现场验收。最终验收由 Human Owner 决定。

临时资源收尾：QA 的 DS、DAA、Core HTTP、目标记录器、Chrome 和原生桌面已退出，数据库夹具已执行专用 schema 和账号清理。QA 的 profile 和构建缓存由本轮回收。保留任务根 `/private/tmp/arch-acq008-r2.4BXEKp/qa/` 中的合成驱动、正文、结果与日志，供协调者核对本记录后连同本轮交接材料回收；隔离 MySQL 实例及共享 Cargo 缓存由协调者按原授权收尾。
