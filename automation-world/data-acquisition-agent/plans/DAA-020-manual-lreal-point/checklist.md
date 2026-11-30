Task ID: DAA-020
Revision: r2
Status: qa_passed
Owner Role: Verification
Allowed Writers: Verification
Handoff: 交 Human Owner 最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r2 独立验证 · 返工后第二轮

2026-11-27，macOS arm64、本机 Chrome、Node 22、pnpm 11、Rust 1.89。新 Verification 上下文从正式工作树核对 [批准规格](spec.md)、[返工交接](tasks.md)、代码差异及 QA1 原始输出。正式工作树 HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`，规格 SHA-256 为 `77db1b4bd86d2824786b64b361a6f8e20f785681b096ebd3b9dabf4f7e7278b0`，开发交接为 `97352d6f5b843242128c42972837d67d1f098e447621836271a7a4e3c425b391`。下文 `R=/private/tmp/daa-020-r2.t07buc`，`Q=$R/qa2`。

从仓根执行 `python3 -B $R/snapshot.py verify $R/rework.json`，589 路径零差异，清单 SHA-256 为 `330590e1d0a107b62f3ca45d46d59e0fd8ed3a7f4a4dea089ffab1499de84dd3`。`shasum -a 256 -c $R/dev/candidate-r2-rework.sha256` 核对 18/18，清单摘要 `e045ff93555b6a8aec92c4f13fd7b4ed91ac6a1f12a6eba90c368cf41f7e1432`。对 QA1 的 candidate.json 逐路径复核，差异只有 ManualPointDialog.vue、commands/local_acquisition.rs 和 tasks.md。返工将范围信息绑定到 ElDialog 的 title，并在 Rust 适配层逐行反序列化后统一交给原批次用例。

| 条款 | 第二轮独立结果 |
| --- | --- |
| AC01、AC05，F1 已关闭 | 在真实 Chrome 的英文/中文 × 浅/深 × 1440×900/1024×768 八种组合逐一核对可见标题和 dialog 完整无障碍名称。初始中文为「新增手工点 · DEV-PLC-A / MinimalImport · DB21 · 8 字节」，英文以「Add manual point」和「8 bytes」显示相同范围；偏移 8 的 LREAL 提示至少 16。通过完整结构页面改到 16、保存草稿后重新打开，标题和无障碍名称同步为 16，单行提交成功。六行时实际滚动正文到底，标题顶坐标未移动，页脚仍在视口内。增删行、类型切换、三个取消路径、行冲突及结果未知部分匹配锁定均通过。页面使用合成 IPC。 |
| AC02，F2 已关闭 | 实际注册 IPC 收到合法首行和非法第二行时，字节偏移为 -1、2.5、超过 u32、数字字符串，位偏移为 -1、2.5，以及未知字段、缺字节偏移、整行 null 共九例，全部返回 invalid_request 且 row=2。每例逐项比较拒绝后的完整草稿和 ETag，均未变化。请求外层未知字段和旧单条格式错误维持全局错误。合法混合批次同 ETag 并发仅一胜，合法旧单条 LREAL 仍可保存。QA1 中的容量、跨 DB 重名、目录及旧运行时、结果未知全部吻合/缺失路径沿用该轮独立记录，复核相关原始结果和未变化的服务、事务与前端状态代码。 |
| AC03 | 用新建独占 profile、原生 DAA 及 127.0.0.1:30103 模拟 DS/S7，保存混合点后重开并逐项比较原草稿及旧样本，再显式启用、激活、采集。版本 `d785cab0-a8e4-4346-919d-f908f96d807a`，样本 `5d0ac392-3348-47e3-b2a4-1a591a033ec4`。逐一比较全部 16 个批次行的实际类型与预期字节/位，覆盖 13 种类型；两个 BOOL 分别 true/false，BYTE 255、USINT 200、CHAR Q、WORD 65535、UINT 64000、INT -32768、DWORD 4200000000、UDINT 4294967295、DINT -2147483648、REAL -7.25、LREAL 1.2345678901234567、STRING[1] K、STRING[254] Independent QA 均 good。容量不一致的附加行是 bad_decode / bad_string_length、null。LREAL 独立诊断 good，两次进程 exit 0、目标 POST 0。 |
| AC04 | 本轮实际执行旧单条 IPC，重开 QA2 profile 并比对旧样本和草稿，原有 LREAL 读到 2.5。在正式候选重新执行来源保真、配置保护、布局、目录和精度定向用例。冻结 r1 和省略 manualPointIds 的旧数据回读沿用 QA1 在本任务内的独立复演，已复核 first、second、old-reopen 输出摘要与第一轮记录一致。 |
| AC05 工程回归 | 在 DAA 根执行 `node --test tests/*.test.mjs`，62/62；`pnpm build` 完成类型检查和 Vite 生产构建。使用 `TMPDIR=$Q/daa-008-r1-a-rust cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --lib --features local-validation,rust-snap7-driver <filter>`，来源、点名、目录导入/导出、布局、TIA、解码、LREAL、上报依次通过 8/4/11/4/3/9/1/3/8 项。运行 cargo fmt 的同一 manifest 加 --check，仍报告上一轮的 local_decode.rs、local_store/sample_upload_tests.rs，输出逐字节与 QA1 相等。DAA git diff --check 通过。双语手册、索引及 bundle 相对链接文件目标均存在。 |

原生命令为 `python3 -B $R/native.py build $Q/build $Q/scenario.js --control 48044`，随后执行两次 `native.py run <stage> <input> --control 48044 --binary $Q/build/aiis-data-acquisition-agent --ds $Q/ds.json`，第二次追加 `--profile $Q/first/profile`。QA2 使用 QA1 的合成数据并扩展断言。场景 SHA-256 为 `5d0bafcce73b8f966b62ea7261b36b33eb6362320b77b56f090b8fc879803cf0`，两次 result.json 依次为 `4db8ec4d1dd4d76a19049f0a4b13c02763202db3f6f11d7a0e89cf873e7caec9`、`0a51d2b89e1e12cf17dae3eeaa731effad5ae5dfd2eac65ddeedc09eec3e584a`。浏览器使用 `node $Q/chrome.cjs`，48046 端口；脚本摘要 `0b5c7775b313e44ecbcf59a554ac5480b4c71707d44d47fff620fb5c9c535704`。另一次脚本沿用夹具的 48045 端口。

**交接。** 正式源码已整合，本机隔离模拟环境 QA 通过，Human Owner 最终验收待执行。现场配置、真实 PLC 和部署可用性留待目标环境确认。QA2 自有 DAA、DS、Chrome 和 Vite 已退出。保留 `$Q` 的场景、日志和合成 profile 供协调者核对后随任务根统一回收。

## r2 第一轮及 r1 原始记录

下文完整保留上一轮 checklist 原字节，SHA-256 为 `9aad8d1572cbc7ce04b44c888ddc2034600b12a1620f6afadb8613f4133111a8`。

Task ID: DAA-020
Revision: r2
Status: qa_failed
Owner Role: Verification
Allowed Writers: Verification
Handoff: 退回 Development 修正 F1、F2，重新交接候选后独立复验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r2 独立验证 · 第一轮

2026-11-27，Asia/Shanghai。正式源码已整合。fresh-context Verification 核对 HEAD `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`、[规格](spec.md) SHA-256 `77db1b4bd86d2824786b64b361a6f8e20f785681b096ebd3b9dabf4f7e7278b0`、[开发交接](tasks.md) SHA-256 `3f48b2b0d6892dfdb7645539551b584b64649e2eb009fea293d381da7fbf7b5b`。在正式仓根运行 `python3 -B $R/snapshot.py verify $R/candidate.json` 得到 589 paths, 0 changed，运行 `shasum -a 256 -c $R/dev/candidate-r2.sha256` 得到 18/18 OK。两清单摘要依次为 `3fc8ac1aa0c77f1a378920b80fe99ea3cac5b11c63e593e25ab7ce5e80c9f61a`、`80c16d6dfc20f3a71d8c6456e5f578587dbe74c7519d71ed320ec08284ac5a17`。

## 退回项

- **F1 · 弹窗标题缺少选中范围。** 规格 §2.1 要求「弹窗标题显示所选 PLC、DB 和 DAA 已保存的 DB 长度」。从配置中心选择 MinimalImport · DB21，打开新增手工点。中文 Chrome 标题实际为「新增手工点」，英文为「Add manual point」。选择信息位于可滚动正文首段。DB 长度从 8 保存为 16 后同样复现。定位 `src/app/plc/components/ManualPointDialog.vue` 第 4、10 行。QA 浏览器分别读取 `.el-dialog__header` 和 `.console-stack > p` 第一项。1024×768 深色中文分别为「新增手工点」与「DEV-PLC-A / MinimalImport · DB21 · 8 字节」。英文正文为「DEV-PLC-A / MinimalImport · DB21 · 8 bytes」。截图 `$Q/title-zh-CN.png` SHA-256 `d993815891c426c110b710537d567c11eb1139db50888fabd96b3ca9b314bb2b`，`$Q/title-en-US.png` SHA-256 `ff0238b2e31a464cc39d293e9816932494824f4f87ecf070babc4006d4710ac6`。复验需在固定标题上读取双语选中范围。
- **F2 · 原生 IPC 对可定位的行数值错误丢失行号。** 规格 §3 要求「对可定位到行的错误附从 1 起算的行号」。以有效 DB、当前 ETag，向真实 `daa_add_manual_points` 提交第 1 行合法 BOOL、第 2 行 `{"name":"Invalid","dataType":"BYTE","byteOffset":-1}`。将 -1 改为 2.5 再次提交。两次均得到 `{"currentActiveRevision":null,"currentEtag":null,"errorCode":"invalid_request"}`，缺少 `row:2`。草稿保持原样。相同序列的无效名称返回 `row:2`。原因可定位到 `commands/local_acquisition.rs:344` 的整份请求反序列化，`domain/local_configuration.rs:276` 将偏移直接解析为 u32。复验需分别覆盖负数、小数及合法首行无部分写入。

## 验收执行

| 条款 | 独立观察 |
| --- | --- |
| AC01 | 单条 LREAL 偏移 8 在 DB 长 8 时提示至少 16；通过完整结构页保存 16 后成功。页面可增删待填行、切换位及容量、提交混合批次。原生重开比对整份草稿，稳定 ID、手工归属、已确认地址、停用与未分组、旧活动版本均保留。标题要求见 F1。 |
| AC02 | 原生测试逐次比对完整草稿。空批、技术名、同批重复、DB22 已停用点重名、地址与类型错误、重复位、整字节覆盖、字符串头尾碰撞、长度、4097 行、目录 DB、旧运行时、旧 ETag 均拒绝。同 ETag 并发一胜一冲突。合法不同 BOOL 位、容量 1/254、恰到 DB 尾的批次成功。负数与小数错误定位见 F2。浏览器验证取消、Esc、遮罩均零提交；提交结果未知时，部分匹配锁定，全缺失仅回读后手动重试，全匹配关闭且未再次提交。 |
| AC03 | 原生 DAA 显式启用并激活后，通过 DS/S7 回环读取 DB21。新版本 `805a6dd3-eed9-4cc6-8273-fe7a25033d0a`，样本 `aa68d632-9927-4d83-bd27-d0d01bbef3a8`。逐点核对持久化地址、类型、值与质量。GOOD 包含 BOOL 0.1=true、0.7=false，BYTE 255、USINT 200、CHAR Q、WORD 65535、UINT 64000、INT -32768、DWORD 4200000000、UDINT 4294967295、DINT -2147483648、REAL -7.25、LREAL 1.2345678901234567、STRING[1] K、STRING[254] Independent QA。独立 LREAL 诊断也为 GOOD。附加容量不匹配点为 bad_decode / bad_string_length、值 null，因此整份样本为 partial。所有原生结果 appExit=0，targetPosts=0。 |
| AC04 | 用冻结 r1 建立源配置、历史和单条手工 LREAL；r2 新进程逐项比较草稿、旧活动版本和完整旧样本。旧 LREAL ID `4c3a7bbf-8581-4386-9bc8-7af4567eb42c`，旧样本 SHA-256 `418e767e45d22024bfec9328bc6e1d8a6a86e730ec7adfc25b472e944589f01f`。只读 SQL 确认旧活动版本 payload 缺少 manualPointIds；另一旧 profile 的草稿也缺少该字段，r2 注册命令成功读回。来源测试覆盖混合点同源更新、源偏移与长度、归档、伪造来源、普通保存缩短越界；目录导入/导出、历史及上报小数位定向测试通过。 |
| AC05 | 真实 Chrome + 正式生产构建，中文/英文 × 浅/深 × 1440×900/1024×768 八组合完成增删行、六行滚动、类型切换、行错误、三种取消、长度修正、未知结果及页脚可达检查。浏览器合成 IPC 只作为页面证据。标题问题在八种组合均出现。 |

## 命令、环境与资源

macOS 15.7.7 arm64、rustc 1.89.0、Node v22.19.0、pnpm 11.11.0。任务根 `R=/private/tmp/daa-020-r2.t07buc`，QA 根 `Q=$R/qa`。构建器和基础场景复用交接夹具，QA 用独立 profile、端口、独立选择的合成值、附加浏览器断言实际重跑。

- 在 DAA 根执行 `node --test tests/*.test.mjs`，62/62。执行 `pnpm build`，通过。运行 `node $Q/browser.cjs` 和 `node $Q/extra.cjs`，exit 0。补充断言以当前实现的标题和正文实测值固定 F1 复现。
- 在 DAA 根执行 `TMPDIR=$Q/daa-008-r1-a-rust cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --lib --features local-validation,rust-snap7-driver <filter>`。source_import_tests、point_naming_tests、catalog_import_tests、catalog_export_tests、plc_layout、tia_source、local_decode、lreal、domain::sample_upload 依次为 8、4、11、4、3、9、1、3、8 项通过。第一次使用普通 QA 临时目录的 source_import_tests 有两项被测试夹具路径断言拒绝，改为夹具接受的 QA 子目录后通过。
- `cargo fmt --manifest-path src-tauri/Cargo.toml --check` exit 1，输出仅涉及 infrastructure/local_decode.rs、infrastructure/local_store/sample_upload_tests.rs，分别与冻结 r1 文件逐字节相等。DAA 范围 `git diff --check` 通过。
- `python3 -B $R/native.py build $Q/native-build $Q/scenario.js --control 48044`；旧程序另加 `--source $R/r1-source/automation-world/data-acquisition-agent/src-tauri`。运行 `native.py run <stage> <case.json> --control 48044 --binary <独立构建> [--ds $Q/ds.json] [--profile <QA旧阶段profile>]`，DS 30103、浏览器 48046。原生结果 first、second、old-reopen 的文件 SHA-256 依次为 `b16d988a6e9aacd7de67a4eb60e0a546614a35a7090f2ed977c64c8c88fc8eff`、`fe4fe947cc7a01f6a4c14f41f74d58656b0e93b13495e4ebf5501228d162528c`、`c067b7cde8c01e0baedc80c436f24fa562db3f0f9b10edebe1d323952b3f353d`。

**交接。** 当前候选已整合，可在隔离环境运行，验证结果为 qa_failed。请 Development 处理 F1、F2，更新交接后重新独立验证。现场和 Human Owner 最终验收待后续阶段。自有 DAA、DS、Vite、Chrome 已关闭，三个专用端口均无监听。保留 `$Q` 的脚本、截图、测试输出及配套 profile 供本次修复复验；由协调者在无需复现且证据已持久化后统一回收任务根。

## r1 独立验证原文

以下保留 r1 checklist 的完整原字节，SHA-256 `1ea46c1a6d3f256f9e16c61e9990d95da12585e67e1bdcf9d98d83b338bfd8d3`。

Task ID: DAA-020
Revision: r1
Status: qa_passed
Owner Role: Verification
Allowed Writers: Verification
Handoff: 独立 Verification 将本候选提交 Human Owner 最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 独立 QA 记录

2026-11-27（Asia/Shanghai），从 fresh context 复核正式开发工作树，源码已整合，尚未提交。macOS 15.7.7 arm64、Rust/Cargo 1.89、Node v22.19.0、pnpm 11.11.0、本机 Chrome。独立验证绑定下列 SHA-256。

| 交接对象 | 实测值 |
| --- | --- |
| Git HEAD | `f0c5e396b01fb109b2c0d84f3d00ebd201eede34` |
| [批准规格](spec.md) | `c64b2ad4dae17f7f539e97dae44405123ae5f96eb27fdfb58e2659b548168922` |
| [开发交接](tasks.md) | `91fe14429277a189c61326fbb9174f23e2837932da82d78cee442fbbb6468952` |
| Development 21 文件清单 | `56735f669adca549308b7c6614023a9add8f8ce69513b813199b89ca1c25478c` |
| 正式候选及依赖 588 路径 | `c551a185c05052732e181f107463091c187ac3a841e7d2859b041786385cecb8` |

与实施前 DAA 357 文件基线比对，21 项交接文件均有变更，另有 DAA 双语 PLAN 和双语任务索引四项协调者文档。检查根契约、生命周期、模块 README/PLAN、任务全文、注册、服务、来源/布局、前端与回归。两份指南已给出新的手工操作路径，CODE_INDEX 标注注册命令。项目内 Verification 仅写本文件。

## 验收证据

| 条款 | QA 观察 |
| --- | --- |
| AC01 通过 | 实际页面从 DB21 长度 8 新增偏移 8 被拒，退出表单，使用「源文件与完整结构 → 查看完整结构」把长度调至 16，关闭后新增按钮锁定，点配置栏「保存草稿」后同一表单可保存。浏览器用 IPC 替身，另在真实注册 IPC 复核长度 8 时返回 `manual_point_range`。基线在加点前由普通 .db/.udt 生成，此后加点未再导入。草稿重开后完整对象相等，新点一项，停用、未分组、地址 8、无位偏移，旧三点定义和源档案未变，活动版本仍旧。 |
| AC02 通过 | 用真实 IPC 检查空名、非法名、0/4 占用、9 越界、负数、小数、u32 最大值、缺 DB、非 LREAL、旧 ETag。相同请求同一 ETag 并发一次成功一次拒绝，重发同名遭拒。普通保存向标记中插入导入点以及缩到 15 分别返回 `manual_point_origin_invalid`、`manual_point_range`。失败后回读 ETag 相同。另开三个 QA 测试生成的独立 profile，以真实注册 IPC 分别验证旧 runtime 3、目录 DB、同 PLC 另一 DB 的已停用点 `DB502_unit_running_Bool`，得到 `manual_point_runtime`、`catalog_derived_conflict`、`point_name_conflict`，草稿和 ETag 均未变。浏览器实测取消按钮、Esc、遮罩及本地非法输入均未提交。 |
| AC03 通过 | 独立运行 source_import_tests 的兼容更新、冲突及名称保护用例。原源树/派生点核对通过，每个旧档案行保留且哈希对应内容，原三个点及手工确认地址的导入点身份保留。源理论长 8，确认后实际长 16，手工点 [8,16) 不变。增加冲突叶、去掉旧叶、推算与已占用范围重叠的预览/确认均被阻止。另测批量命名保留手工名称，删除 PLC 清理标记，目录锁定与 v1 导出因含 LREAL 完整拒绝。 |
| AC04 通过 | QA 自写业务场景，分别构建、启动原生 Tauri 窗口并重开同一 QA profile。只对任务自有 DS 127.0.0.1:30103 发起 S7 读取。现有点位编辑预览/确认启用并加入 G1_1000，保存后仍为旧活动版本。显式激活后，单点诊断与新历史同属新版本，均返回 LREAL、good，binary64 `3ff3c0ca428c59fb`（1.2345678901234567）。同轮原三点 good，值 true、42、1.25。两次进程退出 0，控制端捕获目标 POST 次数均为 0，样本上报对象为空。旧详情对象在新增、重启和新版本采样后逐项相同。 |
| AC05 通过 | 从正式工作树 `pnpm build` 的产物用 Vite preview 和真实 Chrome 检查。中文/英文 × 浅/深 × 1440×900、1024×768 的 8 个独立浏览器上下文均通过。覆盖长度说明、三字段表单、非法姓名和偏移、三个取消路径、重叠提示、ETag 冲突后回读、成功行的双语手工来源和 LREAL / DB21 / 8。实测标题、正文和页脚边界均在两档视口内。浏览器侧用测试 IPC，持久化及诊断证据来自独立原生进程。 |
| AC06 通过 | 无 manualPointIds 的旧配置可读，旧版 profile 可启动。对 QA 合成配置库以 SQLite 只读方式读取两条 revision 并重算 payload 摘要。旧 revision 长 8、三个原点、新字段省略，新 revision 长 16、四个点。REAL/LREAL 解码、上报小数位、目录导入/导出及前端测试通过。项目既有 fmt 差异详见下表。 |

旧活动版本 `e2a5a100-8f2d-4fc6-a1c2-1d951a459a9c`，其配置内容 SHA-256 `a407ed053ac58c487474476a37896ed8a7a3d00f013acaa835be62425f86a536`。旧样本 `8b1f480f-ffea-4eb5-ac77-fb9786c194d8` 原始 payload SHA-256 `6f0626e4fec6c63a179a46a06e92839aac0d72539accfd43946439ad60597276`，manifest SHA-256 `b5536584a1c62c7c07213e77a8042be01d44301e1fca4a31d8b9f203ce2f0cc2`，context 摘要与旧配置摘要一致。手工点 ID `5b11224b-af5a-4d54-ba0f-24e11b77be35`，新版本 `a00cf5fb-0ac6-4a82-b034-2bf8f6c04ed0`，新样本 `092cbce3-051c-4a6b-aa95-b70434426b71`。

## 命令、结果与边界

以下以 DAA 根为源码入口，`T=/private/tmp/daa-020-r1.Xc7PTA`、`Q=$T/qa`、`H=$T/native-harness`。复用协调者的隔离窗口与 S7 启停工具，QA 业务脚本 `scenario.js` SHA-256 为 `c622a4999ebb8d1398b8a1a0a4bb9123e29d52f21b56e5118e0fe15c32c12bd4`。前端浏览器复用开发测试驱动并追加边界输入、草稿长度完整操作，在 QA 根重新运行。

| 命令 | 结果 |
| --- | --- |
| 从仓库根 `shasum -a 256 -c "$T/dev/candidate-r1.sha256"`，`python3 -B "$T/candidate_manifest.py" verify "$T/handoff-source.json"`，`git diff --check -- automation-world/data-acquisition-agent` | 21 项一致，588 路径验证前后均一致，差异空白检查 exit 0。 |
| `python3 -B "$H/native_daa.py" build "$Q/native-build" "$Q/scenario.js" --port 48044 --target "$H/cargo-target"`，`python3 -B "$Q/run.py"` | exit 0。后者依次运行两次 `run_with_ds.py --s7 30103 --control 48044`，第二次指定第一次 profile，分别得到结果 SHA-256 `1c95a2cf73aeeec003bb1b9374ea0527201d8d1fe589d9053be50f2c8c6c1a92`、`391f0af0ec5e00d7132017decfe7ac1d915b860e26aeb8b4c3f78332bc1bd829`。初次调试修正了 QA 输入的 PLC 超时参数与激活响应读取方式，成功运行从空 profile 开始。 |
| 用同一 build 命令构建 `guards-build` 与 `guards.js`，运行 `python3 -B "$Q/guard-run.py"` | 三个注册 IPC 负例均 exit 0，目标 POST 0。 |
| `TMPDIR="$Q/daa-008-r1-a-rust" cargo test --manifest-path src-tauri/Cargo.toml --locked --offline --lib --features local-validation,rust-snap7-driver <filter>` | source_import_tests 7、point_naming_tests 4、catalog_import_tests 11、catalog_export_tests 4、plc_layout 3、tia_source 9、local_decode 1、lreal 3、domain::sample_upload 8，每组 exit 0。各过滤器可包含相同测试。 |
| `node --test tests/*.test.mjs`、`pnpm build` | exit 0，59/59 通过。vue-tsc 和 Vite 生产构建完成，既有打包警告保留。 |
| `node "$Q/browser.cjs"`、`node "$Q/length.cjs"` | 均 exit 0；回环预览 48046。八组合结果 SHA-256 `acbbeeeb66d8e027811fbd195ffe8e5548fd3b3b89a5c907d0adf655e81ef420`；单独完整长度操作结果 `758c25b44dafec483251f566560e4d1e669b51f5c1ccc85a325efe4c344818e0`。 |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --check` | exit 1，仅 local_decode.rs、local_store/sample_upload_tests.rs，两者在本次 21 项之外。去除绝对工作树路径，QA 与实施前 fmt 输出 SHA-256 完全相同，均为 `6c94642bfc5f98fba507b67301fb2b5bee5d3dbcb55d541aa468c87814ea9d9a`。 |

原生测试使用独立 bundle ID、隐藏 WebView 及退出测试窗口所需权限，业务命令注册与 Rust 实现均来自正式候选。QA 结论覆盖规格相关回归。Development 额外试跑完整 Rust lib 的结果为 205 通过、26 失败、2 忽略；本次未将全套记为通过。现有用户 DAA profile、DS 动态值及现场环境留给 Human Owner 按双语手册操作，目标机切换和 11–30 范围读值待其确认。

## 临时资源收尾

QA 自有 DAA、DS、Chrome 和 Vite 已退出，复查 30103、48044、48046 均无监听。保留 `/private/tmp/daa-020-r1.Xc7PTA/qa/`（合成 profile、场景、产物、截图与日志），供协调者核对交接后随任务临时根统一回收。关键命令、结论及摘要已写入本记录。
