Task ID: DAA-020
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: DAA-020 r2 已整合至正式工作树，交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# DAA-020 r2 Development 记录

## 范围与实现

Human Owner 已明确批准「批准 DAA-020 r2，按 STD 实施」。采用 [r2 获批规格](spec.md) SHA-256 `77db1b4bd86d2824786b64b361a6f8e20f785681b096ebd3b9dabf4f7e7278b0`。正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 的 HEAD 为 `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`，交付增量仍在该工作树。对照实施前逐文件快照 SHA-256 `733ac65e6cc8a69fd8828a499bc25a3c11bb99db6d24754cb39a5f6f141413e2` 确定本轮触达路径。原 r1 的实施记录在下方完整保存，独立验证记录仍在 [checklist](checklist.md)。

- 在现有普通 DB 的「新增手工点」加入多行录入、13 种类型、BOOL 位和 STRING 容量。表单显示实际占用、已保存的 DB 长度、所需长度和冲突行或点位。切换类型会清理不适用的字段。
- Rust 批次命令以全批执行一次草稿事务。复用现有来源保真、ETag、容量、历史结构和采集行为。记录每一点的手工来源，旧单条 LREAL 命令仍可使用。已保存草稿的其他入口共用按位地址校验。
- 保存结果未知时按原批次回读。全匹配确认成功，全缺失可由用户确认后再试。部分匹配或配置不符会给出差异行，继续锁定重试。回读后弹窗使用当前所选 DB 的已保存长度。
- 补充 [中文操作手册](../../USER_GUIDE.zh-CN.md#在同一个-db-中录入多条手工点)、[英文操作手册](../../USER_GUIDE.md#add-multiple-manual-points-to-the-same-db)和 [代码索引](../../CODE_INDEX.md)，原 r1 操作示例和标题保留。

## 自检

验证环境为 macOS 15.7.7 (24G720) arm64、Rust 1.89.0、Node 22.19.0、pnpm 11.11.0、DAA 正式工作树和本机 Chrome。角色专用根 `/private/tmp/daa-020-r2.t07buc/dev`。原生 DAA 和原生 DS 使用任务自有临时配置，DS 回环端口 `30102`，测试控制端口 `48043`。Chrome 使用同一生产构建及回环端口 `48045`，界面数据来自合成 IPC 替身。

| 条款 | 命令及结果 |
| --- | --- |
| AC01、AC02、AC03、AC04 | 用父目录的 `native.py build ... --control 48043` 编译真实 Tauri 注册命令。构建选项为 `--offline --locked --features tauri/custom-protocol,rust-snap7-driver`。用 `native.py run ... --control 48043 --ds dev/ds.json` 运行 `verified-first` 与 `verified-reopen`，第二阶段沿用前者的独立 profile。批次原子写入、二次开进程、实际 DS/S7 的诊断和采集均成功。 |
| AC02 兼容门槛 | 用 `native.py build` 编入 `guards.js` 后，运行 `guard-cross`、`guard-catalog`、`guard-legacy`，只使用本轮测试套件和原生探针产生的 profile。4,097 项输入返回 `plc_limits`，已停用 DB22 点重名返回 `point_name_conflict` 并有行号，目录 DB 返回 `catalog_derived_conflict`，旧运行时返回 `manual_point_runtime`。均核对拒绝前后 ETag。 |
| AC04 旧程序数据 | 用 `native.py build ... --source <任务根>/r1-source/automation-world/data-acquisition-agent/src-tauri` 由冻结 r1 构建旧程序。用旧程序保存旧源与旧样本，再经旧单点命令加入 LREAL。用 r2 重开同一 profile 后重新读取完整旧草稿、旧活动修订和样本对象。 |
| AC04、AC05 Rust | 设任务自有 `TMPDIR`，从 DAA 根运行 `cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --lib --features local-validation,rust-snap7-driver <filter>`。来源 8、点位命名 4、目录导入 11、目录导出 4、偏移 3、TIA 来源 9、解码 1、LREAL 3、上报小数位相关域 8，均 exit 0。不同过滤组可能有重复测试。 |
| AC05 前端 | `node --test tests/*.test.mjs` 62/62，通过。 `pnpm build` 通过类型检查及 Vite 构建，保留原有依赖标记和打包体积提示。 |
| AC05 实际界面 | `node dev/browser.cjs` 通过真实 Chrome 的中文/英文、浅色/深色、1440×900/1024×768 八组合。覆盖 DB 长度 8→16 的完整保存路径、三种取消、单条提交、六行滚动、移除行、类型切换清理位、行级重叠、结果未知回读后部分匹配继续锁定。混合提交的持久化由原生注册命令证实。 |
| AC05 格式及文档 | `cargo fmt --manifest-path src-tauri/Cargo.toml --check` exit 1 仅报告实施前已存在的 `infrastructure/local_decode.rs` 与 `infrastructure/local_store/sample_upload_tests.rs`。本轮 Rust 文件格式检查通过。 `git diff --check -- automation-world/data-acquisition-agent` exit 0。新增键的中英文及占位符对称，核对规格、索引和两份手册等共 76 个相对链接。 |

构建测试窗口只替换临时 bundle 标识、测试页面及允许关闭窗口的测试权限。注册业务命令和采集代码来自候选源码。DS 使用合成只读实例。所有原生验证进程均正常退出，POST 记录合计为零。实际目标环境的使用仍由 Human Owner 验收。

### 原生观察

- 两个相同 ETag 的混合保存请求中，只有一次提交。此前 18 个拒绝的草稿读取与提交前相同。验证范围包括 DB21 长度 8 时 LREAL 在偏移 8 至少需要 16 字节、错误末行、非法类型或数值、BOOL 同位/整字节覆盖、STRING 两字节头或尾部重叠、同批名称冲突和过期 ETag。
- 进程重开后所有点位、地址和已保存 ID 一致。旧样本 `80f6209c-be8b-4722-854c-9179b7e90d23` 的 payload SHA-256 为 `d68c38a50493d6d64711bbf18e41e608d4e864065d017255fc4c5117b9367b80`，旧样本详情对象在重启、激活和新序列采集后保持一致。新样本 `942228c0-a78d-4dd7-a30e-59707a2098c4` 归属修订 `6892c50a-af83-4616-94d5-70fe1ca0de27`。
- `good` 结果包括同字节 BOOL 的 true / false，BYTE 255、USINT 200、CHAR Z、WORD 65535、UINT 64000、INT −32768、DWORD 4200000000、UDINT 4294967295、DINT −2147483648、REAL 1.25、LREAL 1.2345678901234567、STRING[1] X、STRING[254] DAA native S7。LREAL 单点诊断与历史一致，binary64 为 `3ff3c0ca428c59fb`。另外将 DS 的 STRING[2] 作为 DAA 的 STRING[1] 采集，样本中的质量为 `bad_decode`、原因 `bad_string_length`、值为 null。
- Rust 兼容更新保留混合手工点和原有来源标识，偏移确认保留 272 字节 DB 容量及恰好到末尾的 STRING[254]。新增源 BOOL 若占用已保存手工点的同一位，预览拒绝。现有目录合同、旧手工点身份保护及上报精度回归通过。

合成结果文件 SHA-256

| .../dev/ 下的路径 | SHA-256 |
| --- | --- |
| verified-first/result.json | `868db3d8238df004ca2c85eff78e41a8d0ad678995f30f07c8494f25bf8f5071` |
| verified-reopen/result.json | `7baff67fed8a24f2a768096cf9729f57fe935d1adba0fe6aa5f214ad0ed17c7c` |
| legacy-first/result.json | `21aaeb5fc2e6dcad82b71931df4a2d059b157a2dd198747dd3fcdf1c7b398bd6` |
| legacy-reopen/result.json | `b265dbac4812fb3775aa7cc2b55d5f8f8d5b38cef4600d729bcd70b76032a784` |
| guard-catalog/result.json | `3d83652393fcc0f0a3c27eea5502ee6ebb3e172b018a009b702e5d65082a43af` |
| guard-legacy/result.json | `ec1dea7c077795b8eda9ecd7f806532bc99c1e8859b4a9be8dc0210684b64dda` |
| browser.log | `c8bb452cc2c1d4c7efab1e057bb6033a7009a9d982693ea8b32152f7514deb3f` |
| guard-cross/result.json | `bb540502a0359f7eda5ed3ba9d26b633622b96020a63a6661740412326e9871a` |

## 候选与资源交接

交接面以同一正式工作树为准。两份手册为现有 DAA 操作入口，当前可通过常规 `pnpm tauri dev` 使用候选源码。本地已有用户 DAA/DS 组合中的读值和实际采用交 Human Owner 手工验收。将本记录与获批规格、下方逐文件 SHA-256 交给 fresh-context Verification。原生与浏览器的临时进程已退出。已回收前期调试与重复试跑的五个隔离阶段目录。角色测试目录保留脚本、构建和合成结果供独立验证核对，协调者在后续阶段确认无依赖后统一回收任务根。

### 本轮逐文件 SHA-256

下方 18 项路径从仓库根解析，清单 SHA-256 为 `80c16d6dfc20f3a71d8c6456e5f578587dbe74c7519d71ed320ec08284ac5a17`。

```text
f70b860e3f7c07804bcb3235204d76b41d544a9d5d15f5992f4d3e81f6a02b86  automation-world/data-acquisition-agent/CODE_INDEX.md
eab75932a55ac527cfbfd733d5af3dde541b081700b9142a43fb176eda4f11cd  automation-world/data-acquisition-agent/USER_GUIDE.md
bc65d17cfb38129ec3519926e5e44427ff00d602a0943808ab44fcd655b2725c  automation-world/data-acquisition-agent/USER_GUIDE.zh-CN.md
9b5de7baba1b82e022911ffff2d2c4b48b0ca91d1528947c3d47babb23010c28  automation-world/data-acquisition-agent/src-tauri/src/commands/local_acquisition.rs
73cd54fb24d411b3d7010e770247f424df9f086c3525c2a11ed110e89833e302  automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs
833af0358ca2e5bb37878bfe2713f8e9108737c3e0af094ac60554144dd5a051  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/source_import_tests.rs
ce115c6508a26cece4e00a0ce5ab03243d5f88183d2ad20f5e37d72ce0fe6b71  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/plc_layout.rs
fd6022b2578f23949a8efae84bd21e917cc165f79dd38add6b8d9ec972267055  automation-world/data-acquisition-agent/src-tauri/src/lib.rs
87ca08f1839fc39d0ad611cb3684965d048ba93f157fe262bcc8851ceb593ccf  automation-world/data-acquisition-agent/src-tauri/src/services/local_configuration.rs
567d686ca40909146ab59db058ab4915691dad5be83b7bcb1cc6d9629447c394  automation-world/data-acquisition-agent/src/app/plc/components/ManualPointDialog.vue
1fee0e81524552be5591d332fafb3897e9c604c4f964c578d8ad56beaaabb34e  automation-world/data-acquisition-agent/src/app/plc/locales/en-US.json
81e293d6a78138f402abeeda9b8219ae8e25eed40f1afcc097c4feffc4083746  automation-world/data-acquisition-agent/src/app/plc/locales/zh-CN.json
d4c1b2d73e0536ece02394c9298d23a91e387c97365e0e1ac2c22b09ebc8e289  automation-world/data-acquisition-agent/src/app/plc/views/points/index.vue
438072d9e98fa280ad74ee09a1dcd5252f41fe8f03d38edafb75b83c539e351b  automation-world/data-acquisition-agent/src/console/composables/useLocalAcquisitionConsole.ts
f7a7023a92166e534a206c5becce6c8635153f32ccdc4379d053514f8713bf5f  automation-world/data-acquisition-agent/src/locales/en-US/common.json
94617d827274a6f2e923118628afc7742cbcc456be18b0bad5c801509ac15142  automation-world/data-acquisition-agent/src/locales/zh-CN/common.json
05eca7f88243aaeca3fa98806d49d101292a27ec07b965c5f4b6d3922e5fcdd8  automation-world/data-acquisition-agent/src/services/localAcquisition.ts
6d6ac5b7e17727d91ec3125381a5f53d699c3a1df32d7e789e093c0d511074c8  automation-world/data-acquisition-agent/tests/point-editing.test.mjs
```

## r1 Development 完整原文

围栏中的原字节 SHA-256 为 `91fe14429277a189c61326fbb9174f23e2837932da82d78cee442fbbb6468952`。

~~~~markdown
Task ID: DAA-020
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式工作树候选及隔离 Development 自检交接 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# DAA-020 r1 Development 记录

## 批准及实现

Human Owner 已明确批准「批准 DAA-020 r1，按 STD 实施」。交接绑定 [r1 规格](spec.md) SHA-256 `c64b2ad4dae17f7f539e97dae44405123ae5f96eb27fdfb58e2659b548168922`，正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `f0c5e396b01fb109b2c0d84f3d00ebd201eede34`，尚未提交。实施前 DAA diff SHA-256 `fc4bdd7dc5707c15908264efe05cdebef0c48a0616804b3f660ca79765916b73`，逐文件基线清单 SHA-256 `8e76e70b363fd321ed09fbf4291c15ce64f6f150863e2b1a4c007b2fe0757625`。21 项源码、文档及测试变化已与正式工作树核对。根与模块计划和目录由协调者管理。已有 ARCH-ACQ-008 与 DS 等并行修改保留。

- 点位页对选中的普通完整 DB 在 runtime 4 提供 「新增手工点」。表单提交技术名、LREAL 类型和零基偏移。配置服务从已保存草稿取 PLC / DB 和长度，执行 ETag、类型、名称、容量、源证明及占用校验。插入点初始停用、未分组。取消、Esc 和遮罩退出不提交，结果未知时重载并核对。
- `manualPointIds` 作为省略空集合的配置字段保存。手工点用单独 ID 与内部路径，沿用点位对象和确认地址。普通草稿、来源更新、批量命名及偏移确认各自保护手工来源、已占用范围和 DB 实际长度。现有点位编辑可保存名称、已确认人工地址、分组和启用。
- 已更新 [中文操作手册](../../USER_GUIDE.zh-CN.md#在已有-db-中手工新增一个-lreal-点位)、[英文操作手册](../../USER_GUIDE.md#add-one-lreal-point-to-an-existing-db)和 [代码索引](../../CODE_INDEX.md)。

## DEV self-check

环境为 macOS 15.7.7 (24G720) arm64、Rust/Cargo 1.89.0、Node 22.19.0、pnpm 11.11.0。Rust 与前端命令从正式 DAA 根运行。隔离复验根 `/private/tmp/daa-020-r1.Xc7PTA/dev`。应用实际配置仅来自隔离的空环境文件和预建 profile。

| 范围 | 命令与实际结果 |
| --- | --- |
| AC01、AC02、AC04、AC06 原生读写 | 用 `native-harness/native_daa.py build dev/native-build dev/native-scenario.js --port 48043 --target native-harness/cargo-target` 从正式 Rust 源构建专用测试壳，Cargo 用 `--locked --offline --features tauri/custom-protocol,rust-snap7-driver`，exit 0。然后分别运行同级 `run_with_ds.py`，传入 `--s7 30102 --control 48043 --binary dev/native-build/aiis-data-acquisition-agent`，第一阶段用预建空 profile，第二阶段用第一阶段的合成 profile 和回传数据重启。两个阶段 exit 0，DS ready，原生 DAA 退出 0，捕获 POST 0。 |
| AC02、AC03、AC06 Rust | `TMPDIR=<隔离根>/daa-008-r1-a-rust cargo test --manifest-path src-tauri/Cargo.toml --locked --offline --lib --features local-validation,rust-snap7-driver <filter>`。设置临时目录名兼容旧测试保护，清除可选 `ARCH_ACQ008_DS_PORT`。依次 `source_import_tests` 7、`point_naming_tests` 4、`catalog_import_tests` 11、`catalog_export_tests` 4、`plc_layout` 3、`tia_source` 9、`local_decode` 1、`lreal` 3、`domain::sample_upload` 8，均 exit 0。5 项新增 Rust 测试覆盖兼容更新、原归档、布局和名称冲突、停用跨 DB 重名、伪造来源、缩小 DB、旧 runtime 拒绝、目录禁止新增和 PLC JSON v1 完整拒绝。 |
| AC05 浏览器 | `node browser-scenario.cjs`，现有 Chrome + Playwright，无新增依赖，正式前端构建经 `vite preview --host 127.0.0.1 --port 48045 --strictPort` 启动，IPC 替身。中文、英文 × 浅色、深色 × 1440×900、1024×768 共八组 exit 0。检查标题、正文和页脚完整可见，切换及三个退出路径均无提交，拒绝非整数，展示地址重叠和 ETag 冲突，重载后显示「手工新增」/ Manually added、LREAL 和 DB21 / 8。 |
| AC05、AC06 前端 | `node --test tests/*.test.mjs` exit 0，59 passed。含保存前已保存 DB 长度、取消、三字段请求和保存结果未知回读。 `pnpm build` exit 0，包含 `vue-tsc --noEmit` 与 Vite 构建。Vite 报第三方 PURE 注释和既有分块体积提示。 |
| AC06 格式与文档 | `cargo fmt --manifest-path src-tauri/Cargo.toml --check` exit 1，差异仅在基线已复现的 `infrastructure/local_decode.rs` 与 `infrastructure/local_store/sample_upload_tests.rs`。两文件在 r1 范围外，且与实施前 DAA 清单哈希一致。本次 Rust 文件按项目 rustfmt 格式化。 `git diff --check -- automation-world/data-acquisition-agent` exit 0，PLC locale 每种语言 289 叶键、common 每种语言 707 叶键且差集均空。代码索引及双语指南共 54 个相对链接目标均存在。 |

额外尝试了默认沙箱中的完整 Rust lib套件，exit 101（205 通过、26 失败、2 忽略）。其中 HTTP 回环 POST 模拟测试遇到 EPERM，旧 profile 合同专用 fixture 需要另一特定临时目录命名，另有 YAML 及投递 pending 测试环境问题。未将这次试跑当作全套回归通过，也未写入相关其他范围。上表指定用例均独立复跑通过，AC04 的 S7 运行使用独立获准回环执行。

### 原生观察记录

测试窗口为临时独立 bundle ID、incognito 隐藏 WebView，加载测试脚本并调用正式 Tauri 注册的命令，临时测试配置只提供退出窗口所需权限。读取由正式 DAA S7 驱动和现有 DS runtime 完成，DS 使用合成 DB21 的固定值。使用正式应用的步骤仍见双语操作手册，未在真实用户 profile 或 DS 实例上执行。

- 从 8 字节旧草稿偏移 8 得到 `manual_point_range`。保存 16 后验证空名、非法名、0/4 冲突、9 越界、负数、小数、超大输入、缺失 DB、非 LREAL 和旧 ETag；每次回读目标 ETag 并比对。两个同 ETag 并发请求仅一个提交，重发同名被拒绝。清空标记和缩至 15 均由普通保存拒绝。
- 保存后仍为旧活动版本 `ad013858-d06c-45fe-a515-cfacb45e587e`。手工点 `8a741fc3-5cc5-403c-b601-242615c99950`、草稿 ETag `25129dce-7cf1-486b-851d-affafcec7947`、DB21 长度 16、未分组和停用状态在重开后不变。原三点定义逐项相同。
- 在第二次启动通过现有预览/保存启用该点并分配 `G1_1000`，显式激活到 `83c126b1-52f2-4071-bbe1-a233bc37b640`。单点诊断与新历史样本 `4c2d9034-9187-4541-aa8e-01aa45035948` 均得到 `LREAL`、`good`、`1.2345678901234567` 和 binary64 `3ff3c0ca428c59fb`。原三点同轮为 `true`、`42`、`1.25`，质量均为 `good`。新样本为本机记录，未生成上报。
- 旧样本 `4ec7bc5a-4e63-406f-b4f1-9b80a756439c` 的 raw、manifest、context 及其摘要在新增后、进程重开后、新配置激活并采样后均完整相等。旧样本 SHA-256 `c44bee4de0dd532d21d457bcad772bd6523a63bb0963c163672c04847c613e28`、manifest `45b48f2c232483e0d08244033b7390b6728562de100c2257d373aca5473836c6`、context `8d50289ed110debfa9f1b77d4a0d46268f5eb025a598b26d788fd2c72a20fc63`。

### 交接及限制

正式源码已整合，macOS 隔离运行证据在上文。现有目标 profile 上的可用性待 Human Owner 按现有 DAA 启动入口切换到此候选并手测。Windows 原生、用户已有 DS 的 11–30 动态策略和用户环境采用各自待确认。保存后活动版本可继续运行，已激活时可用既有版本回退，读取含 `manualPointIds` 的配置需本次支持该字段的二进制。

交给新的独立 Verification，按 r1 的 AC01–AC06 对同一候选使用独立 profile、S7 回环端口与原生注册命令验证。正式工作树文件清单 SHA-256 `56735f669adca549308b7c6614023a9add8f8ce69513b813199b89ca1c25478c`，用 `shasum -a 256 -c <隔离根>/candidate-r1.sha256` 从仓库根校验。Dev 原生结果 `candidate-native-create/daa/result.json` SHA-256 `6651639896325920ab21dcfe1bb87d79ba5b08f561932323690246ee55e02856`，`candidate-native-reopen/daa/result.json` SHA-256 `d8d1d0338df4356bb335b8922f85efc469b524f735fdbbfbdef3e90f327d3802`。Dev Chrome 结果 `browser-result.json` SHA-256 `3fe29b3ce48a85c44fb7b49b8900f61d5d43b06b1c767b6cde4cf40df4995e9b`。这些是 Development 自检证据。

### 逐文件 SHA-256

路径基于正式仓库根目录，清单不含本记录自身。

```text
ad806c908b2e6bc90fadc06627ef4560f0c12266bf10f650a4a4c072ef5db2d9  automation-world/data-acquisition-agent/CODE_INDEX.md
82b61d3a26a69ea1be0444991503d0c7ef4ae01c18e5ef35f8ea16cfa3e0edf7  automation-world/data-acquisition-agent/USER_GUIDE.md
c1c5a2e5205823e47c537eda2a1d167f4036c3086959e59a07bdd580d35e6ba9  automation-world/data-acquisition-agent/USER_GUIDE.zh-CN.md
fa48910fc7852625753b9181dd15c5448ab2a446890317061545ebe80109372d  automation-world/data-acquisition-agent/src-tauri/src/commands/local_acquisition.rs
26dfaaa9debdddf2553021ff95153754144c857997c8ab7f8367135c09441b75  automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs
40e9cbdb4341d13446e2ea0e14c2a9f14ba6c138f7f6f354965eff119a1a478a  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/catalog_export_tests.rs
bad507351e260e6887f8a9f805247e59877f93ca1c6a1cda510b8b4ffa01f143  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/catalog_import_tests.rs
c3e1f83dea079a02eaa9233b882a0675c4174eaccb4510b8d6d0433f9caa4801  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/source_import_tests.rs
df329fcc619919af9ee9386cf35d8d3d72e25e1d103d510165429da2d8b17a93  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/plc_layout.rs
660f324030cb530d9b51713e6493a7a39161f2343c769b7e8668bff77fd3e98b  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/tia_source/reconcile.rs
8195f9b17cbe55c080562308d0caf950ae344651785202e8f70642efdcb799f1  automation-world/data-acquisition-agent/src-tauri/src/lib.rs
ec272d51db912529fcb554c8b3e45409f0e68cbdf468043dbb5e40e154efba4c  automation-world/data-acquisition-agent/src-tauri/src/services/local_configuration.rs
f8536f780ead5a3ffccf9f02c877e9589973c0970b5190d529678e7516edeffc  automation-world/data-acquisition-agent/src-tauri/src/services/local_point_naming.rs
ac1cbbf6f5ff149f86b08e55c5b12c8717a651a48fa3b0dffd0afe296bd45066  automation-world/data-acquisition-agent/src/app/plc/locales/en-US.json
b12d0b6a1f822d10f6115bf79e4f3672a8db67c1042f774f3fb7b3967f22409d  automation-world/data-acquisition-agent/src/app/plc/locales/zh-CN.json
11d306f6849a0f507cc308f2dbf6940b1c39b76f43860cc776e6ad7ae60a5731  automation-world/data-acquisition-agent/src/app/plc/views/points/index.vue
36a9e757b823c80d0e4c273555121f6918fa0bb5ce8470c7cfe4dd32deaa4ada  automation-world/data-acquisition-agent/src/console/composables/useLocalAcquisitionConsole.ts
9b9af72a7773468af297f1b3f336d3850e5c6bb3676c309ad3b2b35b73e8ae5d  automation-world/data-acquisition-agent/src/locales/en-US/common.json
fe1b8d121f2d74d7e110ff9485703918c036fb18ecce12af6ccdf1e99b3528ae  automation-world/data-acquisition-agent/src/locales/zh-CN/common.json
f18951f5511848e271dc43bbe528696de85153afaffb12bbf463c7da9bc501be  automation-world/data-acquisition-agent/src/services/localAcquisition.ts
309f8f44cd3fc789c8e925658d670d2652ada2ef1de5c295ed83cdaacfe9a012  automation-world/data-acquisition-agent/tests/point-editing.test.mjs
```

### 临时资源收尾

已关闭自有 DAA、DS、Chrome 和页面服务器。已回收 Dev 的合成 DAA 与 DS profile、首次原生试跑目录和 Rust 测试 profile。隔离根保留本次场景脚本、浏览器截图、原生测试壳、产物和日志供候选与交接复核，SHA-256 与主要观察已写入本记录。协调者在独立验证结束、确认不再依赖后清理任务临时根。正式 DAA 根常规构建所用的已有 Cargo 与前端生成缓存按项目惯例管理。
~~~~

## r2 返工后的 Development 再交接

同一获批 r2 的 F1、F2 返工已进入正式工作树。规格 SHA-256 仍为 `77db1b4bd86d2824786b64b361a6f8e20f785681b096ebd3b9dabf4f7e7278b0`。[独立验证首轮记录](checklist.md) 在本次交接时的 SHA-256 为 `9aad8d1572cbc7ce04b44c888ddc2034600b12a1620f6afadb8613f4133111a8`。本节之前的全部内容仍为此前 Development 交接的原始字节，SHA-256 为 `3f48b2b0d6892dfdb7645539551b584b64649e2eb009fea293d381da7fbf7b5b`。

- **F1。** [点位弹窗](../../src/app/plc/components/ManualPointDialog.vue) 使用统一的双语固定标题与可访问名称，同时显示操作名、PLC、DB 和最新已保存长度。将原正文的范围信息移入标题，正文仍可滚动。
- **F2。** [批量注册命令](../../src-tauri/src/commands/local_acquisition.rs) 先严格解析请求对象，再顺序解析各条记录。可定位的字段格式错误返回从 1 起算的行号。所有记录通过解析后才进入现有批次事务。原单条 IPC、顶层格式错误和旧 ETag 仍按原形式返回。

### 返工自检

- 2026-11-27 在原隔离环境，用 `native.py build dev/rework/native dev/rework/scenario.js --control 48043` 构建正式候选的原生注册命令。用 `native.py run ... --control 48043 --ds dev/ds.json` 创建全新临时 profile，再用 `--profile` 重开。两个阶段均 appExit 0、POST 0。实际回环 DS/S7 读取全部 13 种类型、单点诊断、STRING 头不匹配拒绝及旧样本保真复跑成功。
- 实际 IPC 已验证 23 个失败调用的草稿比对。有效首行之后使用负数和小数字节偏移、负数和小数位偏移，以及嵌套未知字段，均返回 `invalid_request` 与 `row: 2`。顶层未知字段、旧单条负偏移仍无行号。并发同 ETag 仍只提交一批。阶段结果 `dev/rework/first/result.json` 摘要 `caa12d9ba0cb282e699aea02ff269e95ac0499f167258f9f8d6aaba7fedf48c4`，`dev/rework/reopen/result.json` 摘要 `941974a8b59a477b20a6a3c9a19fb9ae415234113db4bd84616db82ff5d4bfd2`。
- `pnpm build` 通过。用 `node dev/rework/browser.cjs` 在真实 Chrome 以合成 IPC 复跑中文/英文、浅色/深色、1440×900/1024×768 八组。每组以精确 role/name 和 DOM 标题文本分别核对 8、16 字节两种显示，且验证标题、页脚可达和正文滚动。批量编辑及回读流程也复跑通过。
- `node --test tests/*.test.mjs` 62/62。先前九组定向 Rust 测试均重新通过。 `cargo fmt --manifest-path src-tauri/Cargo.toml --check` 仍报告同一两份实施前基线文件，输出与前次一致。DAA 范围内 `git diff --check` 通过。

### 返工候选与收尾

本轮只改动已批准的两个源文件及本记录。将下方清单与当前交接记录交 fresh-context Verification 复验。原生与浏览器专用进程退出，保留 `/private/tmp/daa-020-r2.t07buc/dev/rework/` 的构建、脚本和合成证据至协调者确认独立复验结束后统一清理。目标实际使用仍待 Human Owner 验收。

Chrome 八组结果日志 SHA-256 为 `c8bb452cc2c1d4c7efab1e057bb6033a7009a9d982693ea8b32152f7514deb3f`。完整 18 路径的现行清单 SHA-256 为 `e045ff93555b6a8aec92c4f13fd7b4ed91ac6a1f12a6eba90c368cf41f7e1432`。

```text
f70b860e3f7c07804bcb3235204d76b41d544a9d5d15f5992f4d3e81f6a02b86  automation-world/data-acquisition-agent/CODE_INDEX.md
eab75932a55ac527cfbfd733d5af3dde541b081700b9142a43fb176eda4f11cd  automation-world/data-acquisition-agent/USER_GUIDE.md
bc65d17cfb38129ec3519926e5e44427ff00d602a0943808ab44fcd655b2725c  automation-world/data-acquisition-agent/USER_GUIDE.zh-CN.md
8a4026eee1d3d9a5577126f05591d8fba34593d82ea0d478974e3e6b81097b73  automation-world/data-acquisition-agent/src-tauri/src/commands/local_acquisition.rs
73cd54fb24d411b3d7010e770247f424df9f086c3525c2a11ed110e89833e302  automation-world/data-acquisition-agent/src-tauri/src/domain/local_configuration.rs
833af0358ca2e5bb37878bfe2713f8e9108737c3e0af094ac60554144dd5a051  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/source_import_tests.rs
ce115c6508a26cece4e00a0ce5ab03243d5f88183d2ad20f5e37d72ce0fe6b71  automation-world/data-acquisition-agent/src-tauri/src/infrastructure/plc_layout.rs
fd6022b2578f23949a8efae84bd21e917cc165f79dd38add6b8d9ec972267055  automation-world/data-acquisition-agent/src-tauri/src/lib.rs
87ca08f1839fc39d0ad611cb3684965d048ba93f157fe262bcc8851ceb593ccf  automation-world/data-acquisition-agent/src-tauri/src/services/local_configuration.rs
9be66c6cb88ce8894c123f2aeced21b7b4f2ac7ab7a92e82a14870514c60b1c7  automation-world/data-acquisition-agent/src/app/plc/components/ManualPointDialog.vue
1fee0e81524552be5591d332fafb3897e9c604c4f964c578d8ad56beaaabb34e  automation-world/data-acquisition-agent/src/app/plc/locales/en-US.json
81e293d6a78138f402abeeda9b8219ae8e25eed40f1afcc097c4feffc4083746  automation-world/data-acquisition-agent/src/app/plc/locales/zh-CN.json
d4c1b2d73e0536ece02394c9298d23a91e387c97365e0e1ac2c22b09ebc8e289  automation-world/data-acquisition-agent/src/app/plc/views/points/index.vue
438072d9e98fa280ad74ee09a1dcd5252f41fe8f03d38edafb75b83c539e351b  automation-world/data-acquisition-agent/src/console/composables/useLocalAcquisitionConsole.ts
f7a7023a92166e534a206c5becce6c8635153f32ccdc4379d053514f8713bf5f  automation-world/data-acquisition-agent/src/locales/en-US/common.json
94617d827274a6f2e923118628afc7742cbcc456be18b0bad5c801509ac15142  automation-world/data-acquisition-agent/src/locales/zh-CN/common.json
05eca7f88243aaeca3fa98806d49d101292a27ec07b965c5f4b6d3922e5fcdd8  automation-world/data-acquisition-agent/src/services/localAcquisition.ts
6d6ac5b7e17727d91ec3125381a5f53d699c3a1df32d7e789e093c0d511074c8  automation-world/data-acquisition-agent/tests/point-editing.test.mjs
```
