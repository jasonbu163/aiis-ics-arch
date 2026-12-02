Task ID: SMA-012
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Handoff: Human Owner 已最终验收 SMA-012 r1，主会话同步 PLAN 和任务目录
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch.aw.sma

# SMA-012 r1 独立验证

2026-12-02 在 fresh context 核对正式工作树及隔离副本。正式源码已整合至工作树，HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。spec 与 tasks 的 SHA-256 分别为 `1ff77a15edde7dc1c8fbfb55aceff964ec0d272b17b3f4c0b2aa0fc3f98f9c43`、`4b5ffc7ddbdc92637fcf7e1f28bd1f9c20a2c620dadf2f1f4bf9a0ef04e4d627`。按 tasks 中文件顺序提取清单，SHA-256 为 `d64eb3e93c69537b9b04a37870184eaad63608a4b0ed3808f20694ffc2df43b2`，`shasum -a 256 -c` 的 45 项逐一通过。候选均在 spec §3 允许路径内。SMA-011 留存的四份文档哈希均通过，当前手册相对基线的两组变更位于启动说明和执行页。协调者双语 PLAN、任务目录和历史 bundle 单独归属。`git diff --check -- .` 在 SMA 目录通过。

| 验收 | 独立证据 |
| --- | --- |
| AC01 | 真实原生 OpenAPI 与测试 GET 成功。预览、取消或旧令牌无 POST，确认一次仅捕获一次，正文等于预览，重复确认被拒。浏览器顶栏和原生只读入口回归通过。 |
| AC02 | 本机 Chrome 执行正式八页测试，1440×900、1024×768、中英及亮暗主题通过。两卡开关、提示、依赖、保存错误后的复读、手动按钮、等待信息与顶栏主题和语言均通过断言。 |
| AC03 | 原生进程使用合成 profile 实际重开。新装、无新偏好、旧 enabled=true、损坏、只开 POST、读取失败、配置不可用均保持停止、无自动请求。另一 profile 默认关闭。 |
| AC04 | 保存、页面重载与配置交换未启动当前运行器。原生重开仅 GET 时采集成功且 POST 为零；双开、等待中更改、运行中更改与关闭 GET 后的重开均通过夹具断言。 |
| AC05 | 旧 A 版本 1 仍可读取。仅测试 GET、延迟、失败及未提交均无对应上报。首条 A 上报使用本进程版本 3，正文为 `{"a":101}`，旧可选值未进入请求。时效与质量负例通过。 |
| AC06 | A 已更新时仅依赖 A 的映射可发送，A+B 行仍指出 B。提交 B 后首条为 `{"a":101,"b":202}`。固定值映射、第二周期、全局与目标并发上限通过。 |
| AC07 | 在途停止期间已派发请求有界收口；分别停止 GET、停止 POST 和退出后释放回环 GET，无迟到等待上报。手动恢复及保留执行结果通过。 |
| AC08 | 核对 README、USER_GUIDE 双语升级提示与 .env.example，四份文档相对文件链接均可解析，三组修改过的中英文 JSON 键递归对称。锁定构建、测试及格式结果如下。 |

## 环境与命令

macOS 15.8.3 arm64，Node 22.19.0、pnpm 11.11.0、Cargo 1.89.0。临时源码排除实际 .env、.local、dist 与 target，复用已安装依赖及 CU 源码；Cargo 使用专属缓存副本。Rust 测试另用空环境文件、临时 profile 和空后端地址。

- `pnpm --config.verify-deps-before-run=false --config.update-notifier=false check`、同前缀的 `test` 和 `build` 全部退出 0；28 项 Node 测试通过。Vite 仍有依赖注释与大 chunk 提示。
- 在本地静态服务上用 Playwright Chrome 执行 `tests/http-forwarding.browser.cjs`，退出 0。浏览器使用模拟 IPC。实际 IPC 独立使用 `SMA_NATIVE_FIXTURE_TARGET=<临时target> node tests/http-autostart.native.mjs` 验证。普通沙箱首次绑定回环被拒，经批准运行，监听 127.0.0.1:52982，退出 0。
- `cargo test --manifest-path src-tauri/Cargo.toml --locked --offline` 首次并行退出 101。两个 startup_path_tests 在 config/mod.rs 的 fixture_root 创建目录时返回 AlreadyExists，辅助函数沿用 HEAD，以 PID 加时钟构造目录名。使用同一候选附加 `-- --test-threads=1` 串行复跑，退出 0，57 项通过，2 项依赖外部环境的用例按原标记忽略。
- `cargo fmt --manifest-path src-tauri/Cargo.toml --check` 退出 1，仅报告 domain/acquisition.rs 和 tests/acquisition_loopback_tests.rs。分别取 HEAD 原文件运行 `rustfmt --edition 2021 --check` 均同样退出 1。前者无候选改动，后者仅替换旧门禁返回值断言。

## 交接与资源

结论为 `qa_passed`，交 Human Owner 最终验收。隔离 macOS 原生候选可运行，现场设备、真实服务与部署可用性未验证。并行夹具重名及既有格式漂移如上记录。

本次临时副本、target、profile、构建、静态服务与浏览器均已回收。SMA-011 基线 /private/tmp/sma011-qa2-baseline.wg2ywy68 由主会话持有，用于手册核对，按其验收或归档时点回收。

## Owner Acceptance r1

2026-12-02（Asia/Shanghai），Human Owner 在会话中明确决定：“验收 SMA-012 r1。”本条由 Verification 代录。主会话在登记前复核 spec、tasks 及 45 个候选文件，均与独立 QA 的精确交接一致。验收对应的清单 SHA-256 为 `d64eb3e93c69537b9b04a37870184eaad63608a4b0ed3808f20694ffc2df43b2`。

最终状态为 `owner_accepted`。验收沿用上述隔离 macOS 原生回环及浏览器夹具证据、串行 Rust 复跑结果和既有格式差异。现场设备、真实服务与部署可用性仍未验证。本次登记未重跑测试，无新增临时资源。SMA-011 单独等待 Owner 决定，其手册基线继续由主会话保留。
