Task ID: ARCH-AW-011
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 交 fresh-context Verification 核对 r1 精确候选、AC01–AC04 与限制
Workflow Mode: STD
Execution Mode: agent_team_same_session

# FFS 旧 CA 无界面采集退役实施记录

2026-12-03（Asia/Shanghai），按 Human Owner 批准的 [r1 规格](spec.md)实施。批准后规格 SHA-256：`78eb09b876004629214ec17414dd5210fa7c4116147b07619d9d229b2a746b1d`。正式工作树基准 HEAD：`659ad709dfc16f9dfe8b715156a2b844db410bd9`，含本轮开始前的命名改动，未提交。

## 实际改动

| 实施面 | 结果 |
| --- | --- |
| `package.json` | 删除 `plc:collect-once`、`plc:collect-loop`、`plc:collect-loop-smoke`、`plc:runtime` 四条旧脚本。 |
| `src-tauri/src/main.rs`、`src-tauri/src/lib.rs` | 移除参数到一次采集、采集循环和冒烟采集的分派，以及独立后台包装入口。桌面主函数直接进入现有 Tauri 启动函数，由原有精确模式参数选择工作台或旧桌面。 |
| `src-tauri/src/bin/aiis-ics-control-agent-runtime.rs`、`src-tauri/src/{commands,domain}/headless_runtime.rs`、`src-tauri/src/{commands,domain}/mod.rs` | 删除自动发现的独立 Cargo 目标、JSON Lines 分派及专用 DTO，取消模块注册。 |
| `src-tauri/src/services/plc_collection.rs`、`src-tauri/src/domain/plc_collection.rs` | 仅删除无调用的旧命令包装、后台目标校验包装和专用结果类型。仍由旧桌面调用的采集自动启动、按 PLC 采集、停止标记、状态和 IPC 保留。 |
| `src-tauri/Cargo.toml`、`src-tauri/Cargo.lock` | 删除用于原后台信号处理的直接 `libc` 依赖及本包锁定清单中的对应一项。传递依赖与其他依赖保持原状。 |
| 双语 `README`、双语 `PLAN`、`CODE_INDEX.md` | 同步现行启动入口、旧无界面退役说明和源码索引。 |

## Development 自检

在 `automation-world/field-flow-studio/` 执行。Cargo 构建使用本任务专属 `CARGO_TARGET_DIR`，前端输出亦落到任务目录。

| 验收 | 命令或检查 | 实际结果 |
| --- | --- | --- |
| AC01 | `cargo metadata --manifest-path src-tauri/Cargo.toml --offline --locked --no-deps --format-version 1`；解析 Cargo 目标与 npm 脚本，以 `rg` 查旧分派 | 退出 0。唯一 bin 为 `aiis-ics-control-agent`，无 `libc` 直接依赖，四脚本不存在。旧的三个参数仅留在现有负向参数测试中。 |
| AC02 | `cargo build --manifest-path src-tauri/Cargo.toml --offline --locked --features rust-snap7-driver --bin aiis-ics-control-agent`；`cargo test --manifest-path src-tauri/Cargo.toml --offline --locked --features rust-snap7-driver --lib commands::ca_flow::tests::desktop_legacy_is_exact_opt_in -- --exact` | 均退出 0；纯参数用例 1 通过、49 过滤。断言基线到候选的模式选择器、`ca_app_mode` 到 `App.vue` 视图映射、`tauri.conf.json` 均相同。检查独立保留旧桌面的采集启动、生命周期和状态 IPC。 |
| AC02 | `pnpm exec vue-tsc --noEmit`；`pnpm exec vite build --outDir <task>/dev/dist --emptyOutDir`，设 `pnpm_config_verify_deps_before_run=false` | 均退出 0。构建包含默认工作台和旧控制台资源。Vite 有 Rollup 第三方纯函数注解和主包大小提示。 |
| AC03 | 按 r1 使用入口映射、精确参数测试、两条分支和 S7 编译的静态验收证据 | 本轮未运行任一原生窗口或旧可执行文件。旧桌面会加载本机配置并可能自动采集，存在实际 I/O，未满足可证明隔离的运行条件。未触及真实 PLC、数据库、业务 HTTP 或产品运行配置。 |
| AC04 | 双语现行命令、相对文档链接、`git diff --check -- automation-world/field-flow-studio`，文件摘要对照 | 均通过。FF-Rust、DAA、FF-007 与已纳入基线的 ARCH-AW-009 历史材料字节一致。Tauri 生成的 3 个 schema 文件已还原到经过 SHA-256 核对的任务起始内容。 |
| 格式基线 | `cargo fmt --manifest-path src-tauri/Cargo.toml --check` | 退出 1。仅报告 4 个模块注册文件中原有的排序差异。对已触达的 `commands/mod.rs`、`domain/mod.rs`，用起始字节和 `rustfmt --edition 2021 --config skip_children=true --check` 复现同样排序提示。保留原有相对顺序，未做范围外格式化。 |

## 精确候选和资源交接

- 候选是正式工作树的上述 14 个修改文件与 3 个删除文件。逐文件 SHA-256 和删除记录在 `.local/ARCH-AW-011/dev/candidate-manifest.json`，清单 SHA-256 `3657ee1e54a3435e32823f1398d70b80b880e64db1d47e259b6a3937feddf996`。对照任务起始基线 SHA-256 `96d1243e76874b1290957d18e64cc9f690d2bc262e6d9c524c1c9c2f2a89f2e8`，受核对的其余 617 个文件保持字节一致。
- 该候选编译的桌面 debug 二进制位于 `.local/ARCH-AW-011/dev/target/debug/aiis-ics-control-agent`，SHA-256 `8874813653f264fe46e1193fc6e017778ade8201aff32d6e00956f11956a0947`。未重打包或安装应用。已有旧版本、已部署服务的退役是独立操作。
- 保留 `.local/ARCH-AW-011/dev/` 的产物、日志和候选清单供独立验证核对，以及 `.local/ARCH-AW-011/coordinator-baseline.json` 供边界复核。Development 未启动任何服务。必要证据持久化且不再有验证依赖后，由协调者定向回收任务临时资源。
