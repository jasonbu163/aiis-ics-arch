Task ID: ARCH-AW-011
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-AW-011 r1，交 Development 实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 退役 FFS 旧 CA 无界面采集入口
Owner: Automation World
Acceptance Chain Reference: 本规格第 5 节及 [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)
Related Task: ARCH-AW-009, FF-007
Created: 2026-12-03 Asia/Shanghai

# FFS 旧 CA 无界面采集退役

## 1. 目标

移除 FFS 中旧 CA 的无界面批量采集入口及其调用脚本。日常启动仍打开 FFS 工作台，`--ca-legacy-console` 继续打开旧桌面兼容界面，应用标识继续使用 `com.aiis.ics.controlagent`。

## 2. 需求

1. 从 FFS 桌面程序移除 `--ca-collect-plc-snapshots-once`、`--ca-collect-plc-snapshots-loop`、`--ca-smoke-plc-collection-loop` 的采集派发。移除 FFS 独立 Cargo 二进制目标 `aiis-ics-control-agent-runtime` 及其专用 JSON Lines 运行入口。桌面二进制 `aiis-ics-control-agent` 继续按现有桌面入口规则派发，旧参数没有专门处理。移除 `package.json` 的 `plc:collect-once`、`plc:collect-loop`、`plc:collect-loop-smoke`、`plc:runtime` 四个脚本。
2. 保留 FFS 默认工作台与精确匹配 `--ca-legacy-console` 的桌面兼容模式。保留其窗口名称、应用标识、数据目录、配置读取、IPC、S7 能力及已配置的桌面采集行为。旧桌面继续通过 `autostart_plc_collection_loop_from_env()` 启动已配置的采集，沿用共用的采集、停止和状态管理。FFS 流程编辑、导入导出与单节点测试按现有实现运行。
3. 同步 FFS 双语 README、PLAN 与源码索引的现行说明。保留历史任务及其验证记录。FF-Rust 和 DAA 各自的源码、启动入口、配置、数据和运行资源由原任务管理。FF-007 的 S7 流程验证继续按自身范围推进。自动迁移、已安装版本或服务的清退、现场联调、发布和部署均需独立任务范围。 [ARCH-AW-009 验证记录](../../../plans/ARCH-AW-009-ca-flow-editor-json/checklist.md) · [FF-007 规格](../FF-007-ffs-s7-flow-roundtrip/spec.md)

## 3. 精确写入范围

下表路径以 `automation-world/field-flow-studio/` 为起点。

| 路径 | 允许改动 |
| --- | --- |
| `package.json` | 删除四条无界面采集脚本。 |
| `src-tauri/src/main.rs`、`src-tauri/src/lib.rs` | 删除无界面派发及独立程序包装入口，保留桌面入口和旧桌面自动采集。 |
| `src-tauri/src/bin/aiis-ics-control-agent-runtime.rs`、`src-tauri/src/commands/headless_runtime.rs`、`src-tauri/src/domain/headless_runtime.rs` | 删除独立目标及其专用实现。 |
| `src-tauri/src/commands/mod.rs`、`src-tauri/src/domain/mod.rs` | 删除专用模块注册。 |
| `src-tauri/src/services/plc_collection.rs`、`src-tauri/src/domain/plc_collection.rs` | 仅清理由本次入口移除产生的无调用包装、结果类型及关联导入。以剩余引用和编译为准，旧桌面与 FFS 仍调用的代码保留。 |
| `src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` | 经引用核对后移除仅用于独立程序信号处理的 FFS 直接 `libc` 依赖，只调整对应锁文件依赖关系，保留其他依赖及传递依赖。 |
| `README.md`、`README.zh-CN.md`、`PLAN.md`、`PLAN.zh-CN.md`、`CODE_INDEX.md` | 更新本次退役与继续可用的启动入口说明，保留历史参考。 |

本目录三文件由各角色按交付顺序记录。主协调按实际阶段同步 AW 双语 PLAN 和 `automation-world/plans/` 双语索引中的本任务条目。对照本轮开始前的工作树，保护其他任务已有的变更。

## 4. 验收

| ID | 结果及证据 |
| --- | --- |
| AC01 | 在交付工作树读取 Cargo metadata，确认没有 `aiis-ics-control-agent-runtime` 目标且桌面目标仍在。核对四个 pnpm 脚本及三个参数到采集函数的派发已移除。旧参数可保留在历史文档和已有负向单测。负检查使用清单、源码与纯参数测试，避免调用旧脚本、旧二进制或携带旧参数启动桌面应用。 |
| AC02 | 用项目锁文件和现有 S7 feature 编译 FFS 桌面目标，检查前端类型或构建。运行现有纯参数测试 `desktop_legacy_is_exact_opt_in`，结合 Rust 两条桌面分支、`ca_app_mode` 到界面的映射与 Tauri 配置差异核验 FFS 默认入口、旧桌面入口和应用标识。核对旧兼容桌面自动采集调用、共用 IPC 与 UI 的保留证据。 |
| AC03 | 两种桌面路径的运行验证仅可使用无用户配置、独立状态且不会访问真实 PLC、数据库或业务 HTTP 的受控环境。旧桌面会加载配置、按条件自动采集，前端也会探测后端。无法保证隔离时用 AC02 的编译、纯参数测试和分支到界面的静态证据验收，并记录原生窗口未实测。 |
| AC04 | FFS 双语文档中的现行启动命令和退役说明等义，相关链接可达且 `git diff --check` 通过。差异符合第 3 节，FF-Rust、DAA、FF-007 和历史证据保持原有内容。 |

## 5. 交接

2026-12-03（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-AW-011 r1」。批准前规格的 SHA-256 为 `a696ad0f4a69320626214e2e201e475c8a2b570c49924ab667ddbb0629b444a7`。

1. Human Owner 明确批准 `ARCH-AW-011 r1` 后，由 Development 按 `rust-runtime`、`desktop-tauri` 和 `code-document-indexer` 执行。实施和自检证据写入 `tasks.md`，包含命令、退出码、环境、正式工作树中的候选和验证限制。
2. 独立 Verification 在 fresh context 对准确的 Development handoff 执行第 4 节，按项目流程记录 `checklist.md`。独立验证通过后提交 Human Owner 最终验收。
3. 如产生临时程序、状态、日志或产物，落在仓库根 `.local/ARCH-AW-011/`。验收后在必要证据持久化的前提下回收本任务资源并报告结果，保护产品配置、已安装实例、历史及其他任务资源。
