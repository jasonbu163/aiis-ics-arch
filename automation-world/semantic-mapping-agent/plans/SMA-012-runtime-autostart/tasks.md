Task ID: SMA-012
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Fresh-context Verification 复验本页所列正式工作树、精确指纹和 AC01–AC08
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch.aw.sma

# SMA-012 r1 开发记录

## 候选与范围

Human Owner 于 2026-12-02（Asia/Shanghai）批准 `SMA-012 r1`。获批草案 SHA-256 为 `20a45531d41fb37de8331a9a1f22ce3ac7cf0ff24948674980c5a291f575f928`，载有 PM 审批记录的 [spec.md](spec.md) SHA-256 为 `1ff77a15edde7dc1c8fbfb55aceff964ec0d272b17b3f4c0b2aa0fc3f98f9c43`。

正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，基于 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。45 个实施文件已整合在该工作树，处于未提交状态。文末完整内容清单 SHA-256 为 `d64eb3e93c69537b9b04a37870184eaad63608a4b0ed3808f20694ffc2df43b2`。任务材料和并行工作的 PLAN、任务索引与其他模块为清单之外的内容。

应用 `desktop-tauri`、`rust-runtime`、`frontend-ui`、`i18n-workflow` 和 `code-document-indexer`。浏览器验证使用 `playwright`，Rust 在原源码层内实现，独立验证脚本放在现有 `tests/`。实施无源码模块注册或代码索引结构调整。

| 范围 | 实施 |
| --- | --- |
| R01 | 去除旧环境变量对默认配置、HTTP IPC、连接、只读采集兼容入口、日志和顶栏的影响。网页预览保留原生操作边界，原生显式 OpenAPI、GET 与已确认的 POST 沿用已有请求约束。 |
| R02、R03 | 两张 CU 运行卡在标题和指标之间加入开关、说明和依赖提示，复用 Element Plus Switch。保存失败后重读，保留最近一次成功读取的偏好用于展示。当前 profile 以临时文件写入、同步并原子替换 `http-runtime-startup.json`，保存和加载均拒绝仅开启 POST 的值。关闭 GET 时提交两项为关。旧 `runtime-startup.json` 兼容读取继续可用。 |
| R04、R05 | Tauri setup 在解析 profile、装配配置服务后读取一次 HTTP 自启偏好。GET 调度先启动，再启动有首发门槛的 POST 调度。等待按映射单列，使用已成功提交且与当前进程记录相符的实际快照版本组包。时效、类型、质量、规则和可选省略使用现有 evaluator。实际 HTTP 准入时登记该映射已开始正常周期。 |
| R06 | 手动启停和预览确认继续进入现有唯一调度器。停止 GET 或 POST、退出时，在同一锁下取消待发自动意图并与 HTTP 准入互斥。停止 GET 时保留已进入正常周期的 POST。已在途请求按原超时收口，后续手动启动不恢复已取消的自启。 |
| R07 | 更新双语 README、操作手册和环境示例，说明升级行为、隔离验证和控制位置。四个重叠文件以主会话核对过的 SMA-011 QA2 手册字节为起点，旧版清单聚合指纹 `9d8d92356f84adf2a2c2b7b985933b3c9a4e8f17fb5cb31182e327b309023a46`。SMA-011 角色记录由其原任务维护。 |

## DEV self-check

验证环境为 macOS 15.8.3 arm64、Node v22.19.0、pnpm 11.11.0、Cargo/rustc 1.89.0。Node 检查及构建在逐字节同步的临时 SMA 源码副本完成，该副本排除项目 `.env*`、profile、缓存及旧构建，复用锁定依赖与正式 CU 的公开源码。Rust 测试从正式 SMA 源码执行，使用自有 `SMA_ENV_FILE`、`SMA_PROFILE_DIR` 和空 `SMA_BACKEND_BASE_URL`。真实 Tauri 进程由锁定 Cargo 从正式源码编译，使用独立临时 target、应用 ID、incognito WebView 和驱动本次 IPC 的临时前端覆盖。浏览器版使用正式 Vue 构建及模拟 IPC。两类验证使用各自的 `127.0.0.1` 回环监听。

| 命令或检查 | DEV 结果 |
| --- | --- |
| `pnpm --config.verify-deps-before-run=false --config.update-notifier=false check` | 0。Vue 类型检查通过。 |
| `pnpm --config.verify-deps-before-run=false --config.update-notifier=false test` | 0。28 项通过。 |
| `pnpm --config.verify-deps-before-run=false --config.update-notifier=false build` | 0。Vite 6.4.3 产出构建，保留依赖 pure comment 与 chunk size 警告。 |
| `cargo fmt --manifest-path src-tauri/Cargo.toml --check` | 1。仅 `src-tauri/src/domain/acquisition.rs` 与 `src-tauri/tests/acquisition_loopback_tests.rs` 的既有格式差异。用 HEAD 原始字节独立复现。前者与 HEAD 字节相同，后者只改一条旧门禁的结果断言。 |
| `git diff --name-only --relative -- src-tauri/src src-tauri/tests/startup_cleanup_tests.rs \| xargs rustfmt --check --edition 2021 --config skip_children=true` | 0。其余本次改动的 Rust 文件格式通过。 |
| `cargo test --manifest-path src-tauri/Cargo.toml --offline --locked` | 0。57 项通过，2 项依赖实际 dev 或 Core/DAA 的用例含 `#[ignore]`。普通沙箱首次运行因绑定 `127.0.0.1` 被拒，批准单次回环验证后复跑通过。 |
| `SMA_NATIVE_FIXTURE_TARGET=<独立临时 target> node tests/http-autostart.native.mjs` | 0。真实 Tauri 桌面进程通过 IPC 创建和恢复合成配置，反复正常关闭及重开并保留同一隔离 profile。最终监听 `127.0.0.1:50953`，夹具在创建进程前核对监听地址。脚本内部锁定离线编译，局部前端仅用于驱动 IPC。 |
| `pnpm exec vite preview --host 127.0.0.1 --port 15212 --strictPort` 与 `playwright-cli -s=sma012-dev run-code --filename <临时包装>` | 0。使用 `tests/http-forwarding.browser.cjs`，核对 1440×900 和 1024×768、亮暗主题及双语。验证开关位置、GET 禁用依赖、错误后复读保存值、主题和语言按钮、等待列表以及手动发送确认。 |
| 文档和范围 | 改动范围 diff 无空白错误。四份双语文档的 38 个相对文件路径均存在。三个 locale 均逐键对称，公共 65 键、HTTP 235 键、兼容事实 352 键。源码和环境示例找不到退役门禁键及对应 IPC。 |

### 原生观察

- 新建 profile 重开、配置完整的无新偏好 profile、旧 `enabled=true`、损坏 JSON、POST-only、偏好不可读以及配置不可用的场景均未发送 GET 或 POST。旧偏好文件可读取，字节保持。
- 在旧环境值为 `false` 时实际获取 OpenAPI，并通过原生显式 **测试 GET** 获得响应。只有 GET 偏好时，保存、刷新与整包恢复当前配置没有启动运行器，重开后 GET 才采集，POST 为零。第二 profile 默认为关。
- 可用期内的上次 A 快照版本为 1。等待中过期或失败、显式测试 GET、配置改变导致采集无法提交，以及已提交但质量不合格的版本均未为该映射发出首次 POST。A 后来提交的版本 3 发出 `{"a":101}`，旧的可选值从模板省略。A+B 此时仍等待 B，B 有效且 A 在时效内后收到 `{"a":101,"b":202}`。仅含固定值和缺少可选输入的映射在 GET 启动后收到 `{"a":42}`。两次周期之间至少 1050 ms，POST 全局峰值至多 2、每目标至多 1，符合合成配置。
- 保持当前自动等待时保存两关和重载 WebView，已有等待保持。按停止 GET、停止 POST 及原生关闭三种方式取消等待，释放迟到 GET 后相关自动 POST 仍为零。已经进入正常周期的 POST 在停止 GET 后独立继续，停止 POST 后队列为零，已在途响应完成并保留回执。取消后可显式手动开启周期上报。手动预览、取消、重生成、旧令牌及重复确认保持零额外请求，有效确认仅增加 1 条与预览一致的 POST。
- 初次沙箱绑定失败为 EPERM。夹具开发验证中修正合成配置字段、IPC 驱动状态和 Playwright 对组件可见点击区的定位。最终上述命令均基于本页指纹对应的源码及测试。

## 核验入口与边界

Fresh-context Verification 可由 SMA 目录使用同一锁定 Rust 命令，并以独立 `SMA_NATIVE_FIXTURE_TARGET` 指定可丢弃 Cargo target。macOS 可对当前缓存执行 `cp -cR src-tauri/target <独立临时 target>` 以缩短编译。原生驱动自动创建并删除自己的 profile、环境文件和 WebView 覆盖。浏览器夹具是 `async (page, baseURL)` 函数，传入从无实际 `.env` 的副本构建并启动的本机地址。

原生验证范围为 macOS 隔离回环与启动、业务写入均使用合成配置。目标 dev、真实 profile、现场设备、数据库迁移、多平台打包与部署等状态仍由各自的验收与交付记录决定。实际目标收到 HTTP 后有可能在停止期间完成处理，SMA 保留原有回执及未知结果语义。SMA-012 由 fresh-context Verification 给出独立结论，Human Owner 拥有最终验收。

本次自有临时源码、副本构建、原生 Cargo target、合成 profile、测试日志、Playwright 会话及 Vite 均在证据写入本页后回收。主会话保留 `/private/tmp/sma011-qa2-baseline.wg2ywy68` 作为 SMA-011 精确候选的复核输入，其清理由主会话在该手册的验收或归档后管理。

## 实施文件内容清单

以下为在 SMA 目录按模块内相对路径排序的 `shasum -a 256` 清单。每行使用哈希、两个空格、路径和 LF。对整段清单字节计算 SHA-256 可复现候选标识。

```text
58bb02abf7734f4500b7f8f5689f1dde5b01c0ef099713c0ed22d6ccde06f91c  .env.example
670405d52c843ee0f1b94dadc8be8d89d51e9aabdd2e0f855df4ca9539437b72  README.md
1ebf768bc3d84279ea244fbeaf64432442f9b4074361db0eae2fc7030e56f513  README.zh-CN.md
7fa14e90fe6d5f7821a3d9b2f4528a2770622f3a03362c54aae05b2a141239ce  USER_GUIDE.md
80465b83f922687d3df807e927397d0ad62ccd495f0c6f5e017f6f95d1fa12ea  USER_GUIDE.zh-CN.md
9ae66b3bc3afe4aeb89919541b2071216c7b03be54b8725677700d6e36c6beae  src-tauri/src/app.rs
cae3558e2be79e10e8c1852cec0c37b6a45d3d616c2994f56558af8741bdd866  src-tauri/src/commands/connection/mod.rs
dd212238314556e9ae78ef849b03833d2fc39ee8a8f3e8da19cd044fd37f431d  src-tauri/src/commands/http_mapping.rs
86826ee3302ffb4c6695d306323777980370dac389dfdcf84d076e48eeeed2d1  src-tauri/src/config/mod.rs
4a62c7a597e7dd4a504ca7f166ff6c4a340e1b6259e83c633a1db1f45e22c71b  src-tauri/src/config/runtime_startup.rs
5adc95778b54572680d29545b2f097e28c7e8bdb5b078795b88e1b41a5a90159  src-tauri/src/infrastructure/acquisition.rs
c5878721a59ded1003473dc1c3645dbe0c0a1b53254837442912f1f3959840f1  src-tauri/src/infrastructure/logging.rs
6867643d23f2e3c7ba3436123f45f0a3b31f10df3cb8ef80b4e20b8292e7b1cc  src-tauri/src/services/acquisition.rs
fce977dbba881ec95341f09892b9cf284655cdef5e39a0a35c3a345d3731f377  src-tauri/src/services/http_mapping.rs
b9137b9da0acff4e357cfdc1129ab055f051661ad354bd014781f07e3a59797e  src-tauri/src/services/http_scheduler.rs
a9e558a6bd872f478cae0e8747fd573db0fb52e3f802d0433049faeb7d05f493  src-tauri/tests/acquisition_loopback_tests.rs
1634a276fbcee33900685f79f77ef4bf5a613825e6328d965226eb4ba9679d71  src-tauri/tests/startup_cleanup_tests.rs
9e75f3dbfd389039c4dc827cd4e626f1264776a7d13e2e4c1d316fa64e56ffe0  src/App.vue
1ae783c55cdf4b0771f0dfab9e427f1396ca38bda91dc31352f441b5a56f6a56  src/app/connection/api/index.ts
b2889c350f48bb99f53500af4654120ebd438e64a845cb7793823b8ca76f6b58  src/app/connection/types.ts
7e30c55ad2e273bced9a302d72476963a7efa889e705e0d5c75c46651922b057  src/app/connection/views/ConnectionModuleView.vue
29b2c840c5c1589348b5efe0dd4fe5f62d5ba183c4a7cbc5a2367e0dcff346b2  src/app/errors.ts
f6ff32fe4a3d9fe20b14c7338c722301e488f3e9d3eaff9b64b50d123e5c4c69  src/app/http-mapping/api/index.ts
352391e9b74df7a1f75151a928f50acd28e2bb6e0c40bd5ddd3803e8502bfa56  src/app/http-mapping/components/FactSourcesPage.vue
fb9302cc2ab0a06fadebc79505fedf72db6bcd82a6c8c53344e6a2a39198022d  src/app/http-mapping/components/MappingsPage.vue
41cf46415a64bbe9f03645b6b95d551239164e74a458522ae66685f77298af51  src/app/http-mapping/components/OpenApiPicker.vue
b49ee4549fc4a444af842adabf9c28f1cbbb6fdd50f351fe5c919df185e766ff  src/app/http-mapping/components/PostPreviewDialog.vue
420a979091a5b412c2a44bcc57adf0c4c0f7e6a5624426f980e1eb7c58b93c40  src/app/http-mapping/components/RuntimePage.vue
407152023e19d3e186cf74a5f48599c7b020a850adf432d06e75d36774a1c3ae  src/app/http-mapping/components/TargetApisPage.vue
c2c0c7a0304aaf37a319ba8aa1d31a5f96816ad8064c895de7aff75e5ddf9431  src/app/http-mapping/locales/en-US.json
56f827756353e2b69316287415d7025e48abfeedc3aff6e4bc27e21221aca068  src/app/http-mapping/locales/zh-CN.json
70adfd3de8a872ba8b90013ac80f94f29eb7e4fe65195c3d1147bb7efabc8a2b  src/app/http-mapping/styles.css
8ce5312edec8cae60b608df834eb8269ca85083baafde87828bb7618b31ab297  src/app/http-mapping/types.ts
7a6ce2b1cfcb6a046efdad9cd15695c4f152f86ebe3d909b88c393ce6c4af4db  src/app/twin-facts/api/index.ts
f7fefdc56e6f987a85dff91b5528ecd20f4d965df52e8ae85a145097632d49b3  src/app/twin-facts/components/AcquisitionLoopbackPanel.vue
0fab3769c5b74f0dc50bfc82e7bf13180f052b091ed227904388b2d7edbbb049  src/app/twin-facts/locales/en-US.json
9132a2dcfde72dac26736f167efbb63f62c1e49691294c770c9bed9c67ee884b  src/app/twin-facts/locales/zh-CN.json
82639229348e254684c34e222ca9a84da2c67fbd99ac038b28e9971e7361aaa0  src/locales/common/en-US.json
b95aa8fc40250d0cd2cb4a70f04335bb0fb17fd7678198abc250a2345170f319  src/locales/common/zh-CN.json
5ebf2aec43061fb5d1c6ec3bda771235b9ba948968dd358968fc80c0bc38f8e2  tests/acquisition-loopback.browser.cjs
a0f80da41f7de06a76beaa215bedbf50551775845e24b292f51990a43f433568  tests/cleanup.test.mjs
4d9a6d43380f38883ac9147a2e0f17355d07f53a5f23ce0359aba37460c439c4  tests/http-autostart.native.mjs
d3e9c3054ce3cfde6cda8a0ee53e5c8e2e13e9b37c6e38359223700ec2486324  tests/http-forwarding.browser.cjs
ec598c3b8666d444055004493e99bf7c703262c3a26e4822712bde49948ad1a2  tests/isolation.test.mjs
874a5eaf0102b78dc421f3480883877ddebe8ae638f0a8525aefe490417f154d  tests/local-configuration.test.mjs
```
