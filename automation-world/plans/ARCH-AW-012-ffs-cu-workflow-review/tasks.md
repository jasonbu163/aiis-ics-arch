Task ID: ARCH-AW-012
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 将正式 FFS 源码工作树候选交 fresh-context Verification 按 r1 AC01–AC07 独立核对
Workflow Mode: STD
Execution Mode: agent_team_same_session

# ARCH-AW-012 r1 · Development 交接

## 正式候选

2026-12-07（Asia/Shanghai），在正式 `automation-world/field-flow-studio/` 源码工作树实施。基准 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`，候选未提交。获批 [r1 spec](spec.md) SHA-256 为 `7741dee71cea576cca85c5fb6eeac5a705e21bde14f9e5adc1766187b62f2bdb`。候选 19 个文件的 SHA-256 清单在仓库内 `.local/ARCH-AW-012/dev/candidate-manifest.json`，清单 SHA-256 为 `05d324be6040410d8779e75fcc01d149989e1d652a4c6073943dd7e19dcaef73`。清单包含 15 个已跟踪改动和 4 个未跟踪新增文件，后者为三个私有界面组件及一个 Rust 定向测试文件。

| 项 | 实现 |
| --- | --- |
| R01 | 现行工作台和历史版本共用版本选择器。流程表按流程聚合，最新版本与当前版本分别标明。编辑器卡头展示版本和草稿基准，历史选择有显式取消和放弃。保存后同步最近版本。撤销进入画布工具栏，JSON 预览中可复制和导出，节点删除保留危险操作。 |
| R02 | 同次 JSON 预览持有原文档、输入 SHA 和现有一次性 token。补绑定调用现有目录和资源表单，通过 Rust 校验分辨缺 PLC、缺点位、类型不符及缺 HTTP。按期望类型禁用不匹配点位。保存或取消表单返回原预览并复验，提交时仍由 Rust 消费 token、检查源字节、冲突和图有效性。 |
| R03 | 节点检查器及记录页共用摘要，显示模式、目标、已知输入引用、输出或原因、耗时和实际 I/O。GET 显示响应状态码，PLC 显示值、类型及质量。测试预览固定来源，旧记录可读且按来源未记录显示。模拟输出在编辑手填值时解除来源选择。原始 JSON 默认折叠，已有确认、失败和 unknown 回执规则继续沿用。 |
| R04 | 继续使用 CU 壳、卡片、动作、状态胶囊和表格。弹窗和原始 JSON 使用当前主题语义色，新增中英文键对称。流程表及测试表复用 CU 列宽偏好、固定操作列和恢复默认。 |

变更面为 FFS 的流程编辑模块、现有资源和节点测试页、三个本地 TypeScript IPC 类型、三个列明的 Rust 文件、定向回归和源码索引。共享 CU、FF-Rust、旧 CA 入口、流程和 PLC 点表公开 JSON、依赖锁文件及 ARCH-AW-009 历史均无变更。

## Development 自检

环境为 macOS 15.8.3 arm64（24H241）、Node 22.19.0、pnpm 11.11.0、Cargo 1.89.0、正式 FFS 已安装依赖。编译目录及预览测试配置均归本任务。

| 命令和检查 | 实际结果 |
| --- | --- |
| `pnpm_config_verify_deps_before_run=false pnpm exec vue-tsc --noEmit` | 退出 0。 |
| `pnpm_config_verify_deps_before_run=false pnpm exec vite build --outDir <task>/dev/dist --emptyOutDir` | 退出 0，Vite 5.4.21。保留第三方纯注释及较大 chunk 的已知提示。 |
| `CARGO_TARGET_DIR=<task>/dev/cargo-target TMPDIR=<task>/dev/tmp cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features rust-snap7-driver --lib` | 退出 0，49 通过、0 失败、3 个既有依赖虚拟 PLC 的诊断用例未启用。两个新增定向测试核查最新绑定、同预览原 SHA、错类型、相同文件复用、源变更、过期、测试预览失效、旧回执及草稿来源。已有 GET/POST/PLC 替身、重启和合同回归通过。 |
| `rustfmt --check --edition 2021 --config skip_children=true` 作用于三个 Rust 变更文件和新增定向测试 | 退出 0。 |
| 双语叶子键集合、原始素材 SHA、原生状态摘要、`git diff --check` 及候选清单 | 207 对双语叶子键。原生 r1 与 DS 点表均命中批准规格的摘要，r1 原生重新导出文件与源字节一致。工作树格式检查通过。三个 Cargo/Tauri 生成的描述文件已恢复为任务前字节，最终无超出许可的 FFS 文件。 |

## 隔离原生走查

正式普通入口为 FFS 目录下的 `pnpm tauri dev`。本轮从同一入口启动，并设置 `TMPDIR=<task>/dev CA_FLOW_EDITOR_PROFILE=<task>/dev/profile CARGO_TARGET_DIR=<task>/dev/cargo-target CARGO_NET_OFFLINE=true pnpm_config_verify_deps_before_run=false`。为 CUA 选取应用另建临时 `.app` 外壳，外壳里的 debug 可执行文件与同次 Cargo 候选副本 SHA-256 相同。外壳使用独占的带标记 `native-profile`，界面可见「隔离替身」，仅使用本机 Vite 和内置假传输。默认二进制 SHA-256 `09cdf981e3c1c785a2831fe01c53b1061de951abdfaa37440bc6818fb1eda792`。

精确视口通过 `pnpm tauri dev --no-watch --config <任务自己的临时文件>` 重建候选。临时配置仅覆盖 `app.windows` 中的 `main` 窗口，宽窗设置 `width=1440, height=928, minWidth=1440, minHeight=928`，窄窗设置 `width=1024, height=796, minWidth=1024, minHeight=796`。原生标题栏占 28 点，用 WebKit Inspector 实测实际内容尺寸。

| AC | Development 实际观察与限制 |
| --- | --- |
| AC01 | 打开 r1 `1000 ms`，改周期到 `1200 ms` 时见 “基于 r1 的草稿”，原生保存得到 r2。历史显示 r2 当前/最新和 r1 原周期。r1 改为 `1100 ms` 后点开 r2，选取消保留草稿。工作台继续编辑能回到最近版本。r1 再导出 SHA 为 `19c0bbccf4fd1c402866a6ee742c3c85e309615c84899a5d501ec365ab41800f`。 |
| AC02 | 空隔离配置原生打开归档 r1，识别两个具体缺项和原 SHA，确认禁用。原生导入 DS 点表后，在点位下拉见 BOOL Ready 禁用，显式绑定 Count。回到同一 r1 SHA，仅缺 HTTP。填写 HTTP 后先返回预览，重开表单空白。保存 `backend_api → https://fixture.invalid` 后回同一预览并校验通过，再另行确认导入。 |
| AC03 | 原生导出 r2 并回导同一件，见 “已保存相同版本”，复用后仍为两版本。r2 SHA 为 `2c468c312f18b377d30bda9d4b4df0a78b19df3c69321d5047cd744db9311cc1`，与现有视图校验一致，离线比较 r1/r2 节点、连线、引用和布局完全一致。源变更、同文件复用和过期由 Rust 回归验证。本轮未另在空配置中重放“已确认首项资源后取消整次导入”及原生同身份异内容拒绝，保留给独立 Verification。 |
| AC04 | 实跑 PLC 模拟值 `int16 = 1` 后，摘要见 DB21/字节 2、值、类型、质量和无实际 I/O。GET 复用同一模拟记录，解析 `GET https://fixture.invalid/status?status=1`，显式确认后摘要见 HTTP 200。r1 改周期的草稿测试后切到 r2，记录仍标原草稿基准。 |
| AC05 | 实跑 GET 发送前失败和 r2 合成 POST 草稿的替身 unknown，确认前运行禁用。原生重开同一隔离 profile，记录总数仍为 5，unknown 仍显示且无重发。定向 Rust 用例覆盖旧记录无来源字段、预览超时、工作区代次使旧节点预览失效。五条记录的 `actual_io` 均为 false。 |
| AC06 | WebKit Inspector 分离检查器后，实测默认 CSS `1248×872`。使用任务自己的窗口配置强制外框 `1440×928` 和 `1024×796` 分别实测 CSS `1440×900` 和 `1024×768`，DPR 2。大窗测量候选 SHA `01cf08db0fa959b7882349f366ef9b1a73f0b68227144e52f401f2fdcc6ed269`，窄窗候选 SHA `eb23c643bedc1fec0b63a1ef614cf9dbf12ba10f915e1d9bac66ca6d581902b9`。默认窗口检查浅色版本及导入、深色英文记录。精确窄窗检查浅色中文的版本、流程 JSON、unknown 摘要和可展开回执，实际用 Tab、Shift+Tab 查看焦点，默认窗口 Escape 取消护栏可用。大窗超出物理可视区时部分 CUA 点击返回捕获参数无效，精确大窗全组合和精确窄窗的其余组合待独立验证。 |
| AC07 | 核对正式候选、双语、两原件及 r2 导出摘要。原生证据来自上述过程，图及状态均由应用原生界面操作。原生简化证据 SHA-256 `bef0831c883a58de70ca601655d9f58ead042eaa8ed7350d38e0ee6cbfc5cf73`。末次源代码小调整为 CU 表格列宽接入及测试时间与数据类型展示，列宽表在精确窄窗运行，末次格式调整后重新通过类型检查和 Vite 构建。真实设备与业务 HTTP 调用为零。 |

## 交接与资源

独立 Verification 请从此正式源候选重新构建，并另建 `.local/ARCH-AW-012/qa/` 标记 profile。默认入口可用，需时间窗和本机权限才能打开原生窗口，设备和 HTTP 回执仍走替身。尺寸可沿用任务 dev 目录下的 `tauri-desktop.json` 和 `tauri-narrow.json` 的内容重建独立配置。文件对话框可通过 Go to Folder 输入精确任务路径，确认预览 SHA 后再操作。验收核对应继续覆盖本记录明确未完成的步骤。本记录仅陈述 Development 自检。

已关闭本轮原生窗口与 Vite 开发服务，复核端口 `15190` 无监听。保留 `.local/ARCH-AW-012/dev/` 下的独占构建、临时应用、隔离 profile、合成素材副本、输出、日志和证据清单，供独立验收核对。必要证据持久化且 Human Owner 最终验收完成后按范围回收。未使用或清理其他任务的真实配置和测试数据。

## QA1 返工交接

2026-12-07（Asia/Shanghai），对 [QA1](checklist.md) 的 F-R1-QA1-001 和附带的改名归属观察完成返工。QA1 检查单 SHA-256 为 `51755434086028dfb5d23cf436d6c1717eedfd63cde7e60b015eb7706aa0e465`。保留上方首次交接及其候选记录。正式源码仍为同一工作树，批准规格摘要保持一致。新候选清单为 `.local/ARCH-AW-012/dev-rework/candidate-manifest.json`，SHA-256 为 `bad0981698c95e62ff69c2274123fcdaafb7df5eb26d183e153afcdad75ad2e7`。清单覆盖 19 个候选文件，包括三个新增界面组件及一个定向测试。相对 QA1 只改了流程预览、工作区、流程 IPC TypeScript 模块、两套翻译及本任务定向测试，合计 6 个文件。

- 同流程 ID 和版本、内容冲突时，预览保留冲突说明以及新流程标识输入。用户需填写语法有效且未使用的新 ID，所有资源和结构校验通过后才可提交副本。确认仍走既有 `ca_flow_import` 的原 token 与显式 `copy_id`，Rust 保留最终冲突检查。相同文件复用和可选副本入口保留。
- 将已打开的流程改为一个新逻辑 ID 时，卡头和测试结果都标作「新建草稿」。这与现有保存路径为新 ID 建立 r1 一致。只改周期时仍显示基于原版本的草稿，恢复原标识且内容一致时显示原已保存版本。本地节点 Intent、Rust 执行与公开 JSON 合同维持既有形态。

### 返工复核

| 方法 | 结果 |
| --- | --- |
| 原生冲突副本 | 使用独立的合成快照打开周期为 1100 ms 的 `status_gate` r1 冲突件，看到冲突及无新 ID 时的禁用状态。提交唯一 ID `statusgatecopy`，保存为该新 ID 的 r1，周期 1100 ms。重新打开冲突件，输入原 ID `status_gate` 和另一已使用的 `statusgatecopy` 均提示已使用，按钮禁用。含 `backend_missing` 的冲突件即使填写未使用 ID 也禁用副本。 |
| 原生原件复用及改名 | 在同一配置重新选择归档 r1，预览认定已保存相同版本，打开已有 r1。临时改名为 `status_gate_renamed`，卡头和 PLC 模拟结果均写「新建草稿」。模拟值 1，回执为 `version_source=unsaved`、`actual_io=false`。撤销改名后界面回到原 r1/1000 ms。原生重新导出 r1，字节与归档相同（SHA-256 `19c0bbccf4fd1c402866a6ee742c3c85e309615c84899a5d501ec365ab41800f`）。工作区只比返工开始多一条副本，原 r1/1000、r2/1200 均保留。 |
| Rust `cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features rust-snap7-driver --lib` | 退出 0，50 通过、0 失败、3 个虚拟设备诊断未启用。新增检查同身份冲突不能覆盖、原 ID 与已占用目标 ID 均拒绝、合法副本重置为 r1、原始字节不变、相同文件复用。归属用例检查改名结果 `unsaved` 及重开后保留。CARGO_TARGET_DIR 为 `dev-rework/cargo-target`。 |
| `pnpm_config_verify_deps_before_run=false pnpm exec vue-tsc --noEmit` 与同配置 `pnpm exec vite build --outDir <task>/dev-rework/dist --emptyOutDir` | 均退出 0。双语 210 个叶子键集合相同，`git diff --check` 通过。三个生成的 Tauri schema 已复核并恢复到 HEAD。 |

返工隔离状态摘要 `.local/ARCH-AW-012/dev-rework/rework-native-evidence.json` SHA-256 为 `feb77e20ab1efff238b0178fd84b9971f42ab8d469f52cddc30f9b50e7fcd328`。返工按失败项和所涉回归复核，完整 AC01–AC07 原生矩阵交独立 Verification。

### macOS 原生窗口取证复现

从正式 FFS 目录运行项目入口，为裸 Cargo 二进制建立同字节的任务专属 `.app`，以便 macOS CUA 按 bundle ID 找到窗口。QA2 使用自己的目录、profile、可执行程序和 bundle ID，两个终端均由同一验证角色管理。

1. 在正式 FFS 目录执行，`RUN_DIR` 为仓库内的任务专属绝对路径。按需在 `pnpm tauri dev --no-watch` 后加 `--config "$RUN_DIR/tauri-desktop.json"` 或窄窗配置，参数见首次交接。
   ```sh
   mkdir -p "$RUN_DIR/cli-profile" "$RUN_DIR/native-profile"
   touch "$RUN_DIR/cli-profile/.ca-editor-fixture" "$RUN_DIR/native-profile/.ca-editor-fixture"
   env TMPDIR="$RUN_DIR" CA_FLOW_EDITOR_PROFILE="$RUN_DIR/cli-profile" \
     CARGO_TARGET_DIR="$RUN_DIR/cargo-target" CARGO_NET_OFFLINE=true \
     pnpm_config_verify_deps_before_run=false pnpm tauri dev --no-watch
   ```
2. 等待 Vite 127.0.0.1:15190 和 Cargo 原生入口就绪。在另一个终端创建并启动同字节外壳。
   ```sh
   BUNDLE="$RUN_DIR/FFS012 Test.app"
   APP_ID=com.aiis.aw.ffs012qa2
   mkdir -p "$BUNDLE/Contents/MacOS"
   cp "$RUN_DIR/cargo-target/debug/aiis-ics-control-agent" "$BUNDLE/Contents/MacOS/ffs012"
   /usr/bin/plutil -create xml1 "$BUNDLE/Contents/Info.plist"
   /usr/bin/plutil -insert CFBundleIdentifier -string "$APP_ID" "$BUNDLE/Contents/Info.plist"
   /usr/bin/plutil -insert CFBundleName -string "FFS012 Test" "$BUNDLE/Contents/Info.plist"
   /usr/bin/plutil -insert CFBundleExecutable -string ffs012 "$BUNDLE/Contents/Info.plist"
   /usr/bin/plutil -insert CFBundlePackageType -string APPL "$BUNDLE/Contents/Info.plist"
   shasum -a 256 "$RUN_DIR/cargo-target/debug/aiis-ics-control-agent" "$BUNDLE/Contents/MacOS/ffs012"
   env TMPDIR="$RUN_DIR" CA_FLOW_EDITOR_PROFILE="$RUN_DIR/native-profile" "$BUNDLE/Contents/MacOS/ffs012"
   ```
3. CUA 按测试 bundle ID 绑定窗口并核对「隔离替身」。首次 DEV 绑定等候约 145 秒，返工 bundle 首次绑定约 27 秒。允许约 160 秒初始化。画面超出物理桌面时优先 AX 控件和键盘。原生文件对话框出现 `originalApplicationActivationFailed` 时，先从 AX 获取 Open 面板的 `Raise` action 并执行，再按 Command+Shift+G。对 `PathTextField` 使用 `setValue`，Return 后按原生 Open。向网页 ID 输入带下划线的值时用粘贴，避免某些环境中逐键输入丢符号。

返工使用 `com.aiis.aw.ffs012rework` 外壳，二进制及复制件 SHA-256 相同，为 `468ebb178bcd33b80cfb88835bd48e94d6ac5082f82dd58500d319db495d68f5`。返工窗口和 Vite 已停，15190 无监听。保留 `.local/ARCH-AW-012/dev-rework/` 候选与脱敏证据供 QA 核对，最终验收且必要证据持久化后回收。旧 DEV 与 QA1 资源保留原位。

## QA2 返工交接

2026-12-07（Asia/Shanghai），对 [F-R1-QA2-001](checklist.md#f-r1-qa2-001--改为已有流程-id-时卡头与回执归属矛盾) 完成最小返工。QA2 检查单 SHA-256 为 `40987ada2385ab32fe8a48d18c56da04726fae58c3d9309dfef1adb663853675`，获批 r1 规格摘要及先前交接、候选清单均保留。正式 FFS 工作树新候选仍为 19 个文件，清单 `.local/ARCH-AW-012/dev-qa2-rework/candidate-manifest.json` 的 SHA-256 为 `9cd324c4eb353ecbd10ac0d30d3f10dfff3f6deaa5c4a441ac2eb81b6f9d6f5c`。相对上次交接只有 `Workspace.vue` 和中英文流程编辑翻译三处文件变化。

编辑中的 ID 与当前已打开的保存身份不同，且该 ID 已被其他流程占用时，卡头显示「流程标识冲突」，界面提示换用未使用 ID 或撤销改名。保存和测试入口均禁用，已有测试面板也不会挂载。未使用的新 ID 仍称为「新建草稿」，撤销改名后恢复当前保存身份。只编辑普通参数时仍为原版的草稿。未新增 IPC、审计字段或跨 ID 谱系。

- 定向检查从 Vue SFC 解析正式 `Workspace.vue`，以五种状态执行原有及新增的响应式计算。检查打开 A r1、改为已占用 B、改为未使用的新 ID、同 ID 普通草稿、撤销回 A 的状态文案及保存门禁，并核对模板中测试按钮禁用、测试组件不挂载和可读错误提示。退出 0，结果见 `.local/ARCH-AW-012/dev-qa2-rework/editor-identity-check.log`。本项为源代码和计算验证。
- `pnpm_config_verify_deps_before_run=false pnpm exec vue-tsc --noEmit` 和 `pnpm_config_verify_deps_before_run=false pnpm exec vite build --outDir <task>/dev-qa2-rework/dist --emptyOutDir` 退出 0。双语 212 个叶子键集合相同，`git diff --check` 通过。
- 用本轮隔离 target 执行 `cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features rust-snap7-driver --lib`，退出 0，50 通过、3 个既有虚拟 PLC 诊断忽略。生成的 Tauri schema 未留在工作树差异中。

本轮仅运行计算、构建、测试与静态检查，未启动 CUA、原生 FFS 或 Vite，15190 无监听。新候选的原生验证仍由独立 Verification 确认。保留 `.local/ARCH-AW-012/dev-qa2-rework/` 的清单、构建及日志供复核，最终验收且必要证据持久化后回收。
