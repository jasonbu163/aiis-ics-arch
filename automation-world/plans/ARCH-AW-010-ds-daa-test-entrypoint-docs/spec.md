Task ID: ARCH-AW-010
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-AW-010 r3，待交 Development 按修订后的方法自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 校正 DS 与 DAA 现行文档和旧 S7 测试入口说明
Owner: Automation World
Acceptance Chain Reference: 本规格第 6 节及 [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-MULTI-003, ARCH-AW-005, DAA-007
Created: 2026-12-03 Asia/Shanghai

# DS 与 DAA 旧说明修订

## 1. 已核对的事实

- 阶段 B 的受控 DS → DAA → 本机 SQLite 联调，已按 DAA-007 r2 于 2026-10-30 获 Human Owner 验收。r2 修订前，DS 的计划页尾和部分手册以当时的待办语气提及该联调。阶段 B 的受控范围、证据限制和后续阶段以原记录为准。 [DAA-007 r2 最终验收](../../data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2)
- DAA 按配置的 IP、端口、机架、插槽与点位连接并读取。真实 PLC 与模拟器只要支持 DAA 所用的 S7 访问方式，且点位布局与配置匹配，就使用同一套读取逻辑。 [DAA S7 读取实现](../../data-acquisition-agent/src-tauri/src/infrastructure/managed_s7.rs) · [DAA 使用手册](../../data-acquisition-agent/USER_GUIDE.zh-CN.md)
- 公开根 `tools/` 已退出。DAA 的 `reads_samples_from_local_virtual_plc` 和 `reads_samples_from_local_virtual_plc_with_rust_snap7` 在 r2 实施前的跳过理由中指向旧模拟器。其 DS 替换尚未按这两条用例复验。 [根迁移规格](../../../plans/ARCH-MULTI-003-world-navigation-and-aiw-plan/spec.md) · [DAA 诊断测试](../../data-acquisition-agent/src-tauri/src/services/plc_diagnostics.rs)
- DS 的日常产品入口见使用手册。`ds-test-host` 的 manifest 校验绑定已验收的 ARCH-AW-005 r5、当时的绝对目录与固定试验端口。该入口服务于原验证工况。 [DS 使用手册](../../device-simulator/USER_GUIDE.zh-CN.md) · [DS manifest 校验](../../device-simulator/runtime/src/testing/hooks.rs) · [原产品验证规格](../../../plans/ARCH-AW-005-ds-g0-prototype-validation/spec.md)

- r2 候选已整合。Development 和独立 Verification 的离线库测试目标均成功编译。对旧模块内的指定单测进行精确过滤时，实际执行 0 项，241 项被过滤。现行 `src/services/mod.rs` 与 r2 交付基线一致，`plc_diagnostics` 未注册，指定单测及两条 S7 用例均未进入现行库测试目标。静态 AC01–AC04 通过，r2 第 4 节第 3 步无运行证据，独立验证为 `qa_blocked`。 [r2 交付](tasks.md) · [r2 Verification](checklist.md) · [现行模块注册](../../data-acquisition-agent/src-tauri/src/services/mod.rs)

## 2. 需求

1. **R1 校正阶段 B 的现行说法。** DS 文档明确 DAA-007 r2 已在受控工况验收，并链接原验收记录。保留 2026-10-27 的 DS 历史验收和 2026-10-29 草稿/版本增量各自的状态。阶段 C、自动启动和现场验证各自另行推进。
2. **R2 标明 DS 专用测试入口的适用范围。** DS 构建说明与测试指南明确 `test-automation`、固定 manifest 和 `ds-test-host` 属于 ARCH-AW-005 r5 的专用验证。原命令、端口、角色目录和历史证据继续用于查阅原试验。日常产品入口继续由现有 DS 手册提供。
3. **R3 更新 DAA 两条测试的跳过理由。** 用回环 S7 端点与点位布局描述运行条件。仅替换两处 `#[ignore = "…"]` 的消息，内容为 `requires a loopback S7 endpoint at 127.0.0.1:1102 with the expected test point layout`。测试名称、跳过状态、驱动 feature、夹具、固定回环地址和端口、机架、插槽及原断言保留。

## 3. 精确写入范围

表中路径相对于仓库根。EN 与 ZH-CN 的对应段落同步修订。

| 文件 | 允许改动 |
| --- | --- |
| `automation-world/device-simulator/README.md`、`automation-world/device-simulator/README.zh-CN.md` | 2026-10-27 验收综述末尾的 DAA 联调说法及验收链接。 |
| `automation-world/device-simulator/PLAN.md`、`automation-world/device-simulator/PLAN.zh-CN.md` | 表后 DAA 联调说明，保留原任务行。 |
| `automation-world/device-simulator/USER_GUIDE.md`、`automation-world/device-simulator/USER_GUIDE.zh-CN.md` | §2.8 第 6 步的 DAA 联调说明和文末相应历史说明。 |
| `automation-world/device-simulator/BUILD.md`、`automation-world/device-simulator/BUILD.zh-CN.md` | `test-automation` 与 `ds-test-host` 段落的用途限定。 |
| `automation-world/device-simulator/tests/README.md`、`automation-world/device-simulator/tests/README.zh-CN.md` | 开头的 ARCH-AW-005 r5 专用工况说明。 |
| `automation-world/data-acquisition-agent/src-tauri/src/services/plc_diagnostics.rs` | R3 指定用例的两条跳过消息。 |

本目录由角色依序记录 `spec.md`、`tasks.md`、`checklist.md`。主协调依据实际阶段机械同步 `automation-world/PLAN.md`、`automation-world/PLAN.zh-CN.md` 和 `automation-world/plans/README.md`、`automation-world/plans/README.zh-CN.md` 的本任务条目。

本轮范围为现行说明和测试提示。用例接替、协议联调、原生启动验证和现场验证需另行定范围。已验收任务正文与证据、FFS 的同类旧提示、根目录迁移成果、配置、依赖和既有 profile 均排除在本规格允许面之外。

## 4. 验收和验证

| ID | 可核对结果 |
| --- | --- |
| AC01 | DS 修改的三对文档等义，涉及的阶段 B 说法与 DAA-007 r2 的受控范围一致。链接可到达原验收节。DS 历史验收、手工确认状态和后续阶段边界均能从现有文档辨认。 |
| AC02 | DS 构建与测试说明标明 ARCH-AW-005 r5 的专用入口。对照 manifest 校验和原规格核实，原命令、路径、端口和归档记录没有变动。 |
| AC03 | 两条用例的跳过理由均为 R3 的精确文本。将指定 Rust 文件中这两条新旧提示归一后，文件其余内容逐字节一致。 |
| AC04 | `git diff --check` 通过，新增或改动的相对链接和锚点可达，文件差异仅包含允许的正文、提示和当时应有的任务记录。旧验收记录保持原件。 |

1. 先定位两处旧提示及 DS 双语段落，对照原记录校正文字 → 核对 AC01–AC03。
2. 逐段比对两个语言版本与代码差异 → 核对 AC01–AC04，在 `tasks.md` 记录命令、退出码和候选位置。
3. 在现有锁定 Cargo 环境编译现行 DAA 库测试目标 → 记录命令、退出码及实际生成的测试程序。构建产物放在根 `.local/ARCH-AW-010/`。

   ```sh
   cargo test --manifest-path automation-world/data-acquisition-agent/src-tauri/Cargo.toml \
     --locked --offline --features rust-snap7-driver --lib --no-run
   ```

4. 对构建输出中的同一个测试程序执行 `--list` → 保存实际清单并核对 `idle_sample_read_reflects_enabled_and_autostart_flags`、`reads_samples_from_local_virtual_plc`、`reads_samples_from_local_virtual_plc_with_rust_snap7` 的注册情况。对照当前 `src/lib.rs`、`src/services/mod.rs` 与 [r2 交付记录](tasks.md) 指定的基线，确认当前模块注册与基线一致，三条测试均未编入这个目标。构建成功和清单枚举是现行 DAA 库测试目标的证据，三条旧测试的执行状态为未运行。
5. 用 r2 交付清单逐一核对 11 个候选文件的 SHA-256，复核 AC01–AC04。按 AC03 将两个提示还原成基线文本，比较完整 Rust 文件字节 → Development 把真实结果、环境限制及精确候选写入 r3 交接。Fresh-context Verification 独立编译、枚举和复核。验证只涉及编译、列出测试和静态核对。

## 5. 风险和后续

当前用例依赖 `127.0.0.1:1102`、现有夹具及原断言。DS 可通过正常入口与显式独占的 `.local/<任务标识>/` 配置提供同机回环 S7 端点。测试端点参数化和两条用例的 DS 实跑另行验证，分别记录最小 S7 和 Rust Snap7 读取结果。两条用例的迁移结论以其后的实跑记录为准。

当前修订如需撤回，按本任务的正文与两条提示逐项恢复，不覆盖其他任务或本机数据。

## 6. 批准与交接

- 2026-12-03，r1 初稿待批准，草案 SHA-256 为 `e7b22b128d646d8e1de26538a55875c92fb8ebe7e9a5cb5f60386a35dd3f2fff`。
- 2026-12-03，按 Human Owner 本轮关于按协议连接的意见修订 r2。增加当前读取条件，更新两条测试提示及其验收，明确后续实跑范围。待 Human Owner 作出精确范围批准。
- 2026-12-03（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-AW-010 r2」。批准前草案的 SHA-256 为 `3e571910cb892e3f75ea50e237356c4fd44cf7dbf0bf5f637fac27cbbd10957d`，据此登记 r2 范围批准。

- 2026-12-03（Asia/Shanghai），r2 Development 已交接，独立 Verification 记录 `qa_blocked`。获批 r2 规格 SHA-256 为 `a0a325832548e439873b8c04751cbf33054e0fef2bbac48dd7d82584ac49045f`。 [r2 已批准原文](#r2-spec-archive) · [r2 Development](tasks.md) · [r2 独立验证](checklist.md)
- 2026-12-03（Asia/Shanghai），起草 r3 验证方法修订。现行目标用编译与测试清单核对，旧提示用文件字节核对。范围批准待 Human Owner 决定。
- 2026-12-03（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-AW-010 r3」。批准前草案的 SHA-256 为 `86dc324591338329db8866cc66ba786db7b4b43e01ce019c4afde39e4b75cea6`，据此登记 r3 范围批准。

批准用语为 **批准 ARCH-AW-010 r3**。获批后，Development 以正式工作树中的 11 份文件为候选，逐项匹配 r2 交付摘要后沿用同一候选，按第 4 节记录 r3 自检与交接。随后由 fresh-context Verification 独立核对。Human Owner 在独立核验后作最终验收。

Development 按 `project-governance` 维护对应双语文档，Rust 触达部分按 `rust-runtime` 及 `code-document-indexer` 的适用边界办理。开发及验证的临时资源归本任务目录管理，按仓库流程记录与收尾。

<a id="r2-spec-archive"></a>

## r2 已批准规格原文

<details>
<summary>ARCH-AW-010 r2 原文与批准记录</summary>

归档块的原文 SHA-256 为 `a0a325832548e439873b8c04751cbf33054e0fef2bbac48dd7d82584ac49045f`。

````text
Task ID: ARCH-AW-010
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-AW-010 r2，待交 Development 实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 校正 DS 与 DAA 现行文档和旧 S7 测试入口说明
Owner: Automation World
Acceptance Chain Reference: 本规格第 6 节及 [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-MULTI-003, ARCH-AW-005, DAA-007
Created: 2026-12-03 Asia/Shanghai

# DS 与 DAA 旧说明修订

## 1. 已核对的事实

- 阶段 B 的受控 DS → DAA → 本机 SQLite 联调，已按 DAA-007 r2 于 2026-10-30 获 Human Owner 验收。DS 的计划页尾和部分手册仍以当时的待办语气提及该联调。阶段 B 的受控范围、证据限制和后续阶段以原记录为准。 [DAA-007 r2 最终验收](../../data-acquisition-agent/plans/DAA-007-ds-joint-validation-and-time-contract/checklist.md#owner-acceptance-r2)
- DAA 按配置的 IP、端口、机架、插槽与点位连接并读取。真实 PLC 与模拟器只要支持 DAA 所用的 S7 访问方式，且点位布局与配置匹配，就使用同一套读取逻辑。 [DAA S7 读取实现](../../data-acquisition-agent/src-tauri/src/infrastructure/managed_s7.rs) · [DAA 使用手册](../../data-acquisition-agent/USER_GUIDE.zh-CN.md)
- 公开根 `tools/` 已退出。DAA 的 `reads_samples_from_local_virtual_plc` 和 `reads_samples_from_local_virtual_plc_with_rust_snap7` 仍在跳过理由中指向旧模拟器。其 DS 替换尚未按这两条用例复验。 [根迁移规格](../../../plans/ARCH-MULTI-003-world-navigation-and-aiw-plan/spec.md) · [DAA 诊断测试](../../data-acquisition-agent/src-tauri/src/services/plc_diagnostics.rs)
- DS 的日常产品入口见使用手册。`ds-test-host` 的 manifest 校验绑定已验收的 ARCH-AW-005 r5、当时的绝对目录与固定试验端口。该入口服务于原验证工况。 [DS 使用手册](../../device-simulator/USER_GUIDE.zh-CN.md) · [DS manifest 校验](../../device-simulator/runtime/src/testing/hooks.rs) · [原产品验证规格](../../../plans/ARCH-AW-005-ds-g0-prototype-validation/spec.md)

## 2. 需求

1. **R1 校正阶段 B 的现行说法。** DS 文档明确 DAA-007 r2 已在受控工况验收，并链接原验收记录。保留 2026-10-27 的 DS 历史验收和 2026-10-29 草稿/版本增量各自的状态。阶段 C、自动启动和现场验证各自另行推进。
2. **R2 标明 DS 专用测试入口的适用范围。** DS 构建说明与测试指南明确 `test-automation`、固定 manifest 和 `ds-test-host` 属于 ARCH-AW-005 r5 的专用验证。原命令、端口、角色目录和历史证据继续用于查阅原试验。日常产品入口继续由现有 DS 手册提供。
3. **R3 更新 DAA 两条测试的跳过理由。** 用回环 S7 端点与点位布局描述运行条件。仅替换两处 `#[ignore = "…"]` 的消息，内容为 `requires a loopback S7 endpoint at 127.0.0.1:1102 with the expected test point layout`。测试名称、跳过状态、驱动 feature、夹具、固定回环地址和端口、机架、插槽及原断言保留。

## 3. 精确写入范围

表中路径相对于仓库根。EN 与 ZH-CN 的对应段落同步修订。

| 文件 | 允许改动 |
| --- | --- |
| `automation-world/device-simulator/README.md`、`automation-world/device-simulator/README.zh-CN.md` | 2026-10-27 验收综述末尾的 DAA 联调说法及验收链接。 |
| `automation-world/device-simulator/PLAN.md`、`automation-world/device-simulator/PLAN.zh-CN.md` | 表后 DAA 联调说明，保留原任务行。 |
| `automation-world/device-simulator/USER_GUIDE.md`、`automation-world/device-simulator/USER_GUIDE.zh-CN.md` | §2.8 第 6 步的 DAA 联调说明和文末相应历史说明。 |
| `automation-world/device-simulator/BUILD.md`、`automation-world/device-simulator/BUILD.zh-CN.md` | `test-automation` 与 `ds-test-host` 段落的用途限定。 |
| `automation-world/device-simulator/tests/README.md`、`automation-world/device-simulator/tests/README.zh-CN.md` | 开头的 ARCH-AW-005 r5 专用工况说明。 |
| `automation-world/data-acquisition-agent/src-tauri/src/services/plc_diagnostics.rs` | R3 指定用例的两条跳过消息。 |

本目录由角色依序记录 `spec.md`、`tasks.md`、`checklist.md`。主协调依据实际阶段机械同步 `automation-world/PLAN.md`、`automation-world/PLAN.zh-CN.md` 和 `automation-world/plans/README.md`、`automation-world/plans/README.zh-CN.md` 的本任务条目。

本轮范围为现行说明和测试提示。用例接替、协议联调、原生启动验证和现场验证需另行定范围。已验收任务正文与证据、FFS 的同类旧提示、根目录迁移成果、配置、依赖和既有 profile 均排除在本规格允许面之外。

## 4. 验收和验证

| ID | 可核对结果 |
| --- | --- |
| AC01 | DS 修改的三对文档等义，涉及的阶段 B 说法与 DAA-007 r2 的受控范围一致。链接可到达原验收节。DS 历史验收、手工确认状态和后续阶段边界均能从现有文档辨认。 |
| AC02 | DS 构建与测试说明标明 ARCH-AW-005 r5 的专用入口。对照 manifest 校验和原规格核实，原命令、路径、端口和归档记录没有变动。 |
| AC03 | 两条用例的跳过理由均为 R3 的精确文本。将指定 Rust 文件中这两条新旧提示归一后，文件其余内容逐字节一致。 |
| AC04 | `git diff --check` 通过，新增或改动的相对链接和锚点可达，文件差异仅包含允许的正文、提示和当时应有的任务记录。旧验收记录保持原件。 |

1. 先定位两处旧提示及 DS 双语段落，对照原记录校正文字 → 核对 AC01–AC03。
2. 逐段比对两个语言版本与代码差异 → 核对 AC01–AC04，在 `tasks.md` 记录命令、退出码和候选位置。
3. 在现有锁定 Cargo 环境用 `--locked --offline` 编译含 `rust-snap7-driver` 的测试，只执行已有的纯单元测试 `idle_sample_read_reflects_enabled_and_autostart_flags` → 记录环境限制及实际完成范围，随候选交独立 Verification。测试产物放在根 `.local/ARCH-AW-010/`。

## 5. 风险和后续

当前用例依赖 `127.0.0.1:1102`、现有夹具及原断言。DS 可通过正常入口与显式独占的 `.local/<任务标识>/` 配置提供同机回环 S7 端点。测试端点参数化和两条用例的 DS 实跑另行验证，分别记录最小 S7 和 Rust Snap7 读取结果。两条用例的迁移结论以其后的实跑记录为准。

当前修订如需撤回，按本任务的正文与两条提示逐项恢复，不覆盖其他任务或本机数据。

## 6. 批准与交接

- 2026-12-03，r1 初稿待批准，草案 SHA-256 为 `e7b22b128d646d8e1de26538a55875c92fb8ebe7e9a5cb5f60386a35dd3f2fff`。
- 2026-12-03，按 Human Owner 本轮关于按协议连接的意见修订 r2。增加当前读取条件，更新两条测试提示及其验收，明确后续实跑范围。待 Human Owner 作出精确范围批准。
- 2026-12-03（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-AW-010 r2」。批准前草案的 SHA-256 为 `3e571910cb892e3f75ea50e237356c4fd44cf7dbf0bf5f637fac27cbbd10957d`，据此登记 r2 范围批准。

批准用语为 **批准 ARCH-AW-010 r2**。批准后，Development 依本规格实施并自检，随后由 fresh-context Verification 独立核对。Human Owner 在独立核验后作最终验收。

Development 按 `project-governance` 维护对应双语文档，Rust 触达部分按 `rust-runtime` 及 `code-document-indexer` 的适用边界办理。开发及验证的临时资源归本任务目录管理，按仓库流程记录与收尾。
````

</details>
