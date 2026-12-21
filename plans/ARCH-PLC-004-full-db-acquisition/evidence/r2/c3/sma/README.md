# ARCH-PLC-004 r2 C3 SMA · DEV

正式工作树的 src-tauri/src 与 a7 隔离构建副本逐文件 diff，唯一差异为后补的 acceptance_tests.rs。原生运行使用正式 app.rs、命令注册、域、HTTP、SQLite 和预览。临时配置更换独立 app identifier、隐藏非持久 WebView、静态入口、空环境文件和独立 SMA_PROFILE_DIR。测试页仅启动 GET，停采后调 sma_preview_mapping 并取消令牌。未启动 POST 调度，未确认发送。独立的测试结果回传只到本机临时捕获器。

[原生预览](preview.json) 记录 a7 四份样本和从零计数的索引。两份 778 各取 0、389、512、777，紧凑 1024 取 0、512、1023，精度 6 点全取。以 DAA sample.json SHA-256 核对输入，逐个比较 pointId、sampleId、configRevision、historyId、plc-facts/v3、PLC 类型、质量、预览值及同一来源快照版本。原生执行后独立逐字核对 observedAt（含毫秒与 +08:00）和 numberText（含 -0.0、1e-20、1.0000000000000002），全部相同。复跑脚本已纳入这两项后置断言。原生结束后增加的脚本裸调用帮助不触及 WebView 行为。

从仓根复跑。DEV 用 dev，独立复测使用 qa 并指向该角色自己的合成回环服务清单，包含四个 kind、historyId、dir 和 sha256。需要 macOS GUI 会话、本机回环、已有 Cargo 缓存及独立 Playwright 与 Chrome。

```sh
E=plans/ARCH-PLC-004-full-db-acquisition/evidence/r2/c3/sma
R=dev
T="$PWD/.local/ARCH-PLC-004/r2/$R/c3sma"
python3 "$E/native.py" "$R" ".local/ARCH-PLC-004/r2/$R/c3chain/live.json"
(cd automation-world/semantic-mapping-agent/src-tauri && TMPDIR="$T" CARGO_TARGET_DIR="$T/target" cargo test --locked --offline --lib)
(cd automation-world/semantic-mapping-agent && pnpm check && pnpm test && pnpm exec vite build --outDir "$T/web")
TMPDIR="$T" NODE_PATH="<existing Playwright node_modules>" node "$E/browser.cjs" "$R"
```

DEV 最终结果均退出 0。Rust 26 通过，既有 catalog_exchange 依赖 ARCH-PLC-003 的专用导出，默认忽略 1。覆盖 4 MiB 正好成功、超 1 B 拒绝、缺版本无快照、未知版本、null、v2、v3、计数、ID 与第三方路径。前端类型检查、28 测试与构建通过，Vite 有大块警告。Chrome 运行构建页面与 tests/http-forwarding.browser.cjs 的 IPC fixture，通过中英切换、历史来源默认关闭、选中后保存与重开、预览原文。浏览器使用模拟数据。原生证据取自实际服务。最初沙箱限制监听，获准回环后通过。初次浏览器静态拦截未命中，改为 fallback 后通过。

临时 Tauri、捕获器和 Chrome 已退出。保留任务 dev/c3sma/ 内构建、日志、合成 profile 和临时副本用于 QA 对照，Owner 验收后定向清退。无真实配置、客户资料、设备或外部服务操作。
