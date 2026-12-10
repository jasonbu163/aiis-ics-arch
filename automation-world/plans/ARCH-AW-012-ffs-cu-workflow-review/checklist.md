Task ID: ARCH-AW-012
Revision: r1
Status: qa_blocked
Owner Role: Verification
Allowed Writers: Verification
Handoff: 返回 Human Owner 知悉原生环境阻塞，待独立 Verification 补证
Workflow Mode: STD

# ARCH-AW-012 r1 独立验证 · QA1

2026-12-07，macOS 15.8.3 arm64，Node 22.19.0、pnpm 11.11.0、Cargo 1.89.0。核对了主聊天的用户批准、规格、Development 交接以及正式 FFS 工作树。spec、tasks、候选清单 SHA-256 分别为 `7741dee71cea576cca85c5fb6eeac5a705e21bde14f9e5adc1766187b62f2bdb`、`5fa252ba0e4eb6d9a95ab0654b74b126eb5ed53527f8a8237af94e3815478ce5`、`05d324be6040410d8779e75fcc01d149989e1d652a4c6073943dd7e19dcaef73`。逐项重算清单中的 19 个正式文件，全部匹配。原件和点表 SHA-256 均与 spec 第 4 节相符。

## F-R1-QA1-001 · 冲突版本无法另存显式副本

R02 要求相同身份、内容不同的流程保留显式副本入口。已有 status_gate r1 时，选取版本仍为 r1、周期改为 1100 ms 的有效副本。后端将返回 conflict。候选预览会显示冲突，但用户无法输入新流程 ID、提交副本。此结论由确定的渲染及事件条件核验，未将该场景标为原生实测。

- 基准 HEAD 的 Workspace.vue 第 216、264–265 行在 conflict 时直接给出新 ID 输入与新副本确认。
- 候选 [ImportPreview.vue](../../field-flow-studio/src/app/flow-editor/ImportPreview.vue#L74) 仅在 identical 时呈现副本选项，第 26 行又对所有 conflict 禁用确认。[Workspace.vue](../../field-flow-studio/src/app/flow-editor/Workspace.vue#L324) 同样提前返回，即使提供新 ID，也不会调用现有 IPC。
- [Rust 导入逻辑](../../field-flow-studio/src-tauri/src/services/ca_workspace.rs#L235) 已支持有效、未使用的新 ID，另存为 r1。修复后请经原生预览提交一个新 ID，验证原 r1 字节及版本数、目标副本身份，再复查重复 ID 拒绝及 identical 复用。

另有一项来源显示边界需在返工时复核。用户打开已保存的 r1 后可编辑流程 ID。当新 ID 尚无已存版本时，卡头仍按 current 显示基于 r1 的草稿，Rust 按编辑后的 ID 与 revision 查询，得到 unsaved。请检查编辑器与回执在同次测试中是否一致。此项为源码观察，未独立操作原生改名场景。

## 各项验收进度

| 标准 | QA1 独立结果 |
| --- | --- |
| AC01 | 检查了版本降序、当前与最新标签、切换护栏和保存路径。r1/r2 卡头切换、取消及重新导出的完整原生操作待重验。 |
| AC02 | 定向 Rust 测试通过同一预览重新校验、点位类型及补绑定。完整原生文件选择、表单取消、保存续办待重验。 |
| AC03 | 冲突拒绝覆盖的 Rust 分支存在，R02 明确要求的冲突副本入口在候选中不可达，详见失败项。空 profile 取消和原生窗口导出回导待重验。 |
| AC04 | 定向测试独立通过 saved、based_on_revision、unsaved 归属与 PLC、HTTP 替身路径。原生摘要、模拟输出选择及记录切换待重验。 |
| AC05 | 替身失败、unknown、重启与失效定向测试通过。旧记录无来源字段兼容检查通过。原生确认、重开后记录数量及摘要展示待重验。 |
| AC06 | 启动了独立的大窗构建，CUA 未枚举该裸调试程序，按程序名获取返回 Invalid app。未测量两个 CSS 视口或记录配套截图。返工后需建立可辨识的独立应用窗口并完成双尺寸、双主题、中英文和键盘矩阵。 |
| AC07 | 类型与生产构建成功。Rust 49 通过、3 忽略。双语均为 207 个叶子键，集合相同。原生截图和导出证据尚待补齐。 |

## 命令、环境与收尾

`QA` 指正式仓库的 `.local/ARCH-AW-012/qa/`。以下项目命令在 FFS 目录执行。

- `pnpm_config_verify_deps_before_run=false pnpm exec vue-tsc --noEmit` 与 `pnpm_config_verify_deps_before_run=false pnpm exec vite build --outDir "$QA/dist" --emptyOutDir` 均退出 0。构建日志见 QA 目录的 vite.log。
- `TMPDIR="$QA/tmp" CARGO_TARGET_DIR="$QA/cargo-target" cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features rust-snap7-driver --lib` 退出 0。完整结果见 cargo.log，其中包含两个本任务定向测试。真实设备和业务 HTTP 调用均为零。
- `git diff --check -- automation-world/field-flow-studio` 退出 0。用 SHA-256 独立比对清单、源文件、归档素材，使用 JSON 叶子集合对比语言包。
- 在 QA 独占 TMPDIR 下创建带 .ca-editor-fixture 的 profile，将 CA_FLOW_EDITOR_PROFILE 指向该目录。用 QA 的桌面配置执行 `pnpm tauri dev --no-watch --config "$QA/tauri-desktop.json"`。首次因沙箱禁止监听 127.0.0.1:15190 退出 1，重新获准运行后本机 Vite 就绪，QA 独立 cargo-target 构建完成并启动原生可执行文件。原生 UI 操作证据待补。
- 已停止此轮独占 FFS 及 Vite，复核 15190 无监听。本次构建在正式树自动生成三份 Tauri schema，已逐一核对保留的初始字节与 HEAD 相同并还原。保留 QA 目录内的构建、标记 profile、日志及窗口配置供返工对照；最终验收且必要证据持久化后定向回收。

正式工作树已包含本轮验证的候选。当前应退回 Development；Human Owner 最终验收仍待后续独立 QA。

## QA2 · 返工候选独立复验

结论为 `qa_failed`。F-R1-QA2-001 属于 R01/R03 的版本来源显示一致性问题，交 Development。原生操作取证另有工具阻塞。Human Owner 最终验收待后续独立验证。

核验根会话用户批准、spec、tasks、返工清单及正式文件。三个文档/清单摘要依次为 `7741dee71cea576cca85c5fb6eeac5a705e21bde14f9e5adc1766187b62f2bdb`、`66eb4267b38027f86a665c4e15e9406448bf74901fa7417259dee1a8cabec5fe`、`bad0981698c95e62ff69c2274123fcdaafb7df5eb26d183e153afcdad75ad2e7`。逐项 SHA-256 核对，19/19 正式文件一致。隔离输入副本摘要均与 spec 第四节一致。

### F-R1-QA2-001 · 改为已有流程 ID 时卡头与回执归属矛盾

由源码可确定的反例：工作区已有 A r1 与 B r1。打开 A r1，改 ID 为 B，并让周期与 B r1 不同。当前编辑的文档仍为合法 B r1，允许选择 PLC 节点并模拟。Workspace.vue 第 99–108 行仅比较打开时 A 与编辑后 B 的 ID，归入“新建草稿”。第 486、493 行把编辑后的 ID、revision 和文档传给 NodeTester，ID 可自由编辑。NodeTester.vue 第 81 行按原样发送预览。ca_node_test.rs 第 124–157 行允许这一输入，查得 B r1 且内容不同，返回 `based_on_revision`。TestSummary.vue 第 17–23 行据此显示“基于 r1 的草稿”。两处判定对同一次测试标出不同来源。现有定向用例只覆盖改为未被占用的新 ID。上述结论来自正式候选两条确定的代码路径，此轮原生交互未完成。返工验收应覆盖改为已有 ID、改为新 ID、撤销改名三种情况下卡头与回执的一致性。

### AC 与环境

| AC | QA2 独立证据 |
| --- | --- |
| AC01 | 已核查版本聚合、排序、未保存切换护栏及卡头条件。完整原生选版、保存、取消、重新导出待补。 |
| AC02 | 受影响的 Rust 回归通过。原生选择、类型拒绝、两次绑定、返回原预览待补。 |
| AC03 | F-R1-QA1-001 的源码入口已修复，ImportPreview 在 conflict 时显示命名输入且校验 copyId，Workspace 将该值传入 IPC。独立 Rust 冲突测试通过，覆盖原 ID、占用 ID、有效副本和不覆盖。原生副本操作、取消整次导入后只留明确绑定、导出回导待补。 |
| AC04 | 来源与预览失效定向回归通过。发现 F-R1-QA2-001。PLC/GET 摘要和草稿跨版本查记录的原生取证待补。 |
| AC05 | Rust 回归通过，包括替身错误、unknown、重开与失效。原生确认、失败摘要、重开无重发待补。 |
| AC06 | macOS 15.8.3 arm64。通过本机辅助功能只读查询确认专属 bundle 的活动窗口名为 Field Flow Studio。CUA 按该 bundle 绑定报 unknown or expired node_repl continuation，工具报告等待 5331 秒。未取得交互、截图或实际 CSS 尺寸。两尺寸、两主题、语言与键盘矩阵待补。 |
| AC07 | pnpm 11.11.0，Cargo 1.89.0。正式 FFS 目录执行 pnpm exec vue-tsc --noEmit、pnpm exec vite build --outDir 指向 QA2 私有 dist、git diff --check 均退出 0。cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features rust-snap7-driver --lib 结果 50 通过、0 失败、3 忽略。原件及点表字节经 SHA 核对。独立原生导出/截图证据待补。 |

### 运行与收尾

QA2 先在独占标记 profile 下执行 pnpm tauri dev --no-watch --config 指向 desktop.json。因沙箱禁止监听 127.0.0.1:15190 首次退出 1，获准后同命令成功启动。包装件与裸程序 SHA-256 均为 `bc6e829bf154e5edd10edf83609e84c4d0c2eddb416166dfbd37f91000ee2579`。真实设备与业务 HTTP 调用均为零。已停止 QA2 两个 FFS、Vite 和启动器，lsof 检查 15190 无监听。生成的 Tauri schema 目录 git status 无变更。正式候选已整合，保留 `.local/ARCH-AW-012/qa2/` 的独立输入、profile、desktop.json、构建缓存、包装件、dist、cargo.log 与 vite.log，供返工复查；最终验收且必要证据持久化后回收。

## QA3 · 最新候选定向复验

结论为 `qa_blocked`。正式工作树已整合，F-R1-QA2-001 定向复验通过。当前阻塞为本候选缺少规格要求的独立原生证据。交 Human Owner 知悉，待 Verification 补测后再交最终验收。

- 独立计算 spec、tasks 和候选清单 SHA-256，依次为 `7741dee71cea576cca85c5fb6eeac5a705e21bde14f9e5adc1766187b62f2bdb`、`19101c774d6e69f0f939af83b0b4a2eb5316d68573e04e0ede0c0e5eb08be255`、`9cd324c4eb353ecbd10ac0d30d3f10dfff3f6deaa5c4a441ac2eb81b6f9d6f5c`。Python hashlib 对照正式文件 19/19 相符。与 QA2 候选逐项比较，仅 Workspace.vue 及两个翻译文件变化。
- 在正式 FFS 目录用 Node 和 Vue computed 执行从 Workspace.vue 提取的身份、状态与保存条件。打开 A r1 得 savedVersion；改占用 B 得 editingIdConflict，保存与测试禁用；改未使用 C 得 newDraft，可保存；A 普通参数草稿得 basedOnRevision，可保存；撤销恢复原 A 得 savedVersion。五组断言退出 0。模板同时禁止冲突时挂载 NodeTester，避免产生来源矛盾的回执。源码复查确认 ImportPreview 仍接受显式副本 ID，Workspace 仍将验证后的 ID 交给 importFlow。
- 本机 FFS 执行 `pnpm exec vue-tsc --noEmit` 退出 0。执行 `pnpm exec vite build --outDir "$PWD/../../.local/ARCH-AW-012/qa3/dist" --emptyOutDir` 成功生成 bundle，Rollup 提示依赖注释和分块体积。两项均设置 pnpm_config_verify_deps_before_run=false。双语叶子键对比 212/212 一致，`git diff --check` 退出 0。三份 Rust 候选字节与 QA2 完全一致，本轮沿用 QA2 的 50 通过、3 忽略结果。
- AC01–AC05 的原生操作、AC06 的实测 CSS 视口及交互矩阵、AC07 的导出和截图仍缺独立证据。QA2 曾在本机绑定窗口时得到 unknown or expired node_repl continuation。本轮按交接限制未重试该工具，未启动窗口或服务，真实 I/O 为零。解除条件为可稳定操作与该清单匹配的原生 FFS，在隔离 profile 按规格完成 AC01–AC06，记录 1440×900、1024×768 实际内容视口、双主题、中英文和键盘结果，归档关键截图、导出摘要与脱敏回执并由 Verification 复核。
- 本轮保留 `.local/ARCH-AW-012/qa3/dist/` 作为 QA3 前端构建证据。待最终验收且证据持久化后定向回收。本轮无临时服务或待停止的进程。
