Task ID: ARCH-FE-009
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Approved Spec: [ARCH-FE-009 r1](spec.md)
Approved Spec SHA-256: `8834d237775b9ac5aa3491850787f51c070eb95989acc75f250f411580a9e0d0`
Handoff: 正式候选已整合且 DEV self-check 完成，交 fresh-context Verification
Updated: 2026-12-07 Asia/Shanghai

# 维保字段管理 Ant Design Vue 单页试点 · r1 开发交接

## 实施结果

正式源码已整合至 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 的获批工作树。Development 以 HEAD `3a2e4189f5956668872a82ec0741253c91cbe650` 和任务启动时的 [baseline.json](../../../.local/ARCH-FE-009-r1/baseline.json) 为基线。改动仍在工作树，暂存区为空。保留原有字段操作指南移位和协调者的任务索引行。

- 维保字段管理继续通过 `MaintenanceFields` 懒加载。页面直接导入 Ant Design Vue 4.2.6 所用组件及本页 theme/locale 桥接，采用私有样式前缀。页面拥有挂到 `body` 的 Modal、Tooltip 和每页条数浮层容器。类型下拉保留在 Modal 内并跟随正文滚动。页面卸载时释放容器和键盘监听。
- 保留停机、故障和保养三个切换项及现用管理员接口。表头上方提供重置列宽。主卡内的真实分页采用总数、翻页、每页条数顺序。编辑列固定在右边缘，列宽按工作区沿用现有本机偏好。新建和编辑保留字段规则、整组 PUT、草稿和请求世代保护。
- 两份 DESIGN 说明试点交互，根 AGENTS 第 2、8、9、10 节引用页面变体。代码索引登记本页和私有主题桥接。产品差异见 [developer-product.diff](../../../.local/ARCH-FE-009-r1/developer-product.diff)，SHA-256 为 `882776fcd66a3a44c981ea874d05bdab03c60bfcff08c759f1c8d0ad41bd82b5`。

### 正式产品文件

| 文件 | 工作树 SHA-256 |
| --- | --- |
| [AGENTS.md](../../../AGENTS.md) | `5ca150a565767891419bff4c0dbb74c8ae60df29080c592d79b0e9cba2b4fed2` |
| [CODE_INDEX.md](../../../CODE_INDEX.md) | `ace92f531470889688c1eade6fd0bfbc765acfaff29826e6daf04502625845bc` |
| [platform-world/frontend-javascript/DESIGN.md](../../../platform-world/frontend-javascript/DESIGN.md) | `4e5678d62345bc63c323b57b4d2c195cc6281da8bcb4b769a79e8fd4fa8d1f46` |
| [platform-world/frontend-javascript/DESIGN.zh-CN.md](../../../platform-world/frontend-javascript/DESIGN.zh-CN.md) | `c1f1b10a84a094a68fbe3071ae50d64ce53284d10b2ed2282b8416617c502638` |
| [platform-world/frontend-javascript/package.json](../../../platform-world/frontend-javascript/package.json) | `f662fd6d07520848e147e650496818dfa21e6affaee5a9789011df84ecad0e35` |
| [platform-world/frontend-javascript/pnpm-lock.yaml](../../../platform-world/frontend-javascript/pnpm-lock.yaml) | `f5b74f1a2b1c1702998278bc45b25ca1ddb5c8a459efa3b47a45b24e17411675` |
| [platform-world/frontend-javascript/vite.config.js](../../../platform-world/frontend-javascript/vite.config.js) | `044edb00ffb25e51809adb5e9c2058270e2c443cdce6f7e12cdbf70547f9618a` |
| [platform-world/frontend-javascript/src/app/maintenance/locales/en-US.json](../../../platform-world/frontend-javascript/src/app/maintenance/locales/en-US.json) | `afc9ced5c76046b786b2c3c13dd484e56c94f017a1822f9636d82b8435911528` |
| [platform-world/frontend-javascript/src/app/maintenance/locales/zh-CN.json](../../../platform-world/frontend-javascript/src/app/maintenance/locales/zh-CN.json) | `b65ece114ec8aa474f03040538242f419f9e431fca3b38a0ac69567cefb84080` |
| [platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue](../../../platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue) | `6ee68d0b4ca6bd0f914bdf05fe1ac9b504445444e4b93b83925396340472874d` |
| [platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js](../../../platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js) | `07e52a386a6c8fcf329b11104b70d65e31a5183a88d4062f443a7c11c772a193` |

## DEV self-check

本机 macOS 15.8.3 arm64，Node `v22.19.0`，pnpm `11.11.0`，Chrome `158.0.8127.108`。正式项目源码复制到 [候选构建工作目录](../../../.local/ARCH-FE-009-r1/candidate-src/platform-world/frontend-javascript)，以 SHA-256 核对获批输入。该副本以环境变量使用生产构建，Development 和 Production 的页面授权均用 supervisor 与 operator 合成配置 `["maintenance.fault"]`，`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`、`VITE_API_BASE_URL=/api/v1`，开发代理目标为不可用的 `http://127.0.0.1:9`。候选目录仅包含仓库示例 env。验证通过实际 Router、Registry、request 和构建产物，业务响应由 loopback 内存夹具提供。

| 检查 | 实际命令与结果 |
| --- | --- |
| 安装与锁定 | 协调者用 pnpm `11.11.0` 生成锁文件，命令为 `pnpm add ant-design-vue@4.2.6 --save-exact --lockfile-only --offline --ignore-scripts --registry=https://registry.npmjs.org --config.lockfile-include-tarball-url=true`。Development 在干净的候选副本执行 `CI=true pnpm install --frozen-lockfile --ignore-scripts --registry=https://registry.npmjs.org`，退出 0，安装 109 个当前平台包。[最终冻结安装日志](../../../.local/ARCH-FE-009-r1/candidate-install-clean-frozen.log)与[锁文件核对](../../../.local/ARCH-FE-009-r1/dev-lock-proof.log)记录原 131 个 packages、131 个 snapshots 和既有 importer 解析一致，各新增 24 项 Ant 相关解析。Ant 的 Vue peer 解析为 3.5.29。 |
| 模块、权限和生产构建 | 候选副本运行 `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest --outDir ../../../candidate-dist --emptyOutDir`，五项退出 0，模块检查 34 条路由，模块测试 134 项通过。隔离副本使用 `pnpm_config_verify_deps_before_run=warn` 处理 pnpm 的宿主与沙箱全局虚拟存储标记差异，安装仍单独按最终锁冻结完成。详见[退出码](../../../.local/ARCH-FE-009-r1/candidate-exitcodes.txt)及[构建日志](../../../.local/ARCH-FE-009-r1/candidate-build.log)。 |
| 文件、文档与静态 API | 仓库根执行 `git diff --check`、`git diff --cached --check`、`git apply --reverse --check .local/ARCH-FE-009-r1/developer-product.diff`、`python3 .local/ARCH-FE-009-r1/dev-static-check.py`，退出 0。核对获批 spec、产品允许文件、候选输入哈希、双语 locale 键结构及 DESIGN 链接和新增锚点。[文件校验输出](../../../.local/ARCH-FE-009-r1/dev-static-check.log) |
| 浏览器 | 从仓库根以任务内的 `browser-tmp` 为 `TMPDIR` 执行 `node .local/ARCH-FE-009-r1/dev-browser-check.mjs`，退出 0，八项浏览器场景、19 个隔离上下文完成。证据含请求路径、合成 PUT payload、布局量测和截图。[执行日志](../../../.local/ARCH-FE-009-r1/dev-browser-check.log) · [结构化报告](../../../.local/ARCH-FE-009-r1/dev-browser-report.json) · [截图目录](../../../.local/ARCH-FE-009-r1/dev-screenshots) |
| 逆向回退 | 协调者在隔离副本对 11 个产品文件应用精确逆向差异，保存恢复前后哈希。以回退工作树执行 pnpm 冻结安装和构建，两项退出 0。复验构建和保留的回退产物字节一致。Development 用同一夹具复验回退管理员路由、三种工作区、实际分页、旧列宽的恢复和原始整组 PUT。[回退哈希](../../../.local/ARCH-FE-009-r1/rollback-inverse.json) · [冻结安装](../../../.local/ARCH-FE-009-r1/rollback-recheck-install.log) · [回退构建](../../../.local/ARCH-FE-009-r1/rollback-recheck-build.log) |

### 验收场景的开发证据

| 验收项 | DEV self-check 结果 |
| --- | --- |
| AC01 | 核对生产 manifest 静态依赖图及入口文件。冷会话登录、打开非试点页和无权直达时，浏览器没有请求试点 JS/CSS。管理员首次进入工作区时请求试点文件，公共 Vue vendor 的文件名和构建字节与基线相同。 |
| AC02 | 访客直达跳转登录，合成管理员登录进入真实壳层。supervisor、operator 均回退至有权限的故障日志，字段菜单与字段 API 请求均未出现。管理员从侧栏、直接访问和重载进入字段管理，活动菜单、面包屑及三种类型与 GET 查询一致。后端只读源码核对见下方。 |
| AC03 | 在 1440 × 900 和 1024 × 768 对中文／英文、明／暗完成八组页面、提示和弹窗截图。核对工作区宽度、表格横滚、页脚和表头填色、右固定列、英文操作列标题和 Tooltip 实底。提示正文对比度为 17.76–17.92:1。用同一会话切换主题和语言，实测触屏提示、页大小与类型下拉、弹窗正文滚动、浮层随表单定位及 Escape 层级。 |
| AC04 | 用 54 条停机定义以及故障、保养和空数据夹具检查 10、20、50、100 档、上一页／下一页边界、切类型回首页和本地切页无 GET。核对有效旧列宽、无效值回退、拖动最小 100px、弹性列增量持久化、1920 宽屏填满和 1024 横滚两端行编辑。刷新、重开和空表重置按工作区隔离。 |
| AC05 | 捕获新增和编辑 PUT，正文逐字段对照进出夹具，含未显示页及停用定义。三个类型通过相同键的不同标签和 GET 观察隔离。覆盖加载失败再刷新、无效键／列顺序、取消和遮罩、保存失败后重试、连续保存点击、迟到 GET、同类重开草稿及跨类型迟到 PUT。 |
| AC06 | 用相同数据与视口比较基线和候选的 `/maintenance/faults`、`/system/user`、`/auxiliary/stop`、`/maintenance/log`，记录 Element Plus 表头／表行／分页／表面样式、台账详情、用户编辑弹窗及中英文和主题切换。通过菜单切离仍打开浮层的页面，再用浏览器后退离开仍打开弹窗的页面。两次均核对浮层宿主移除和滚动锁释放，另验证键盘方向键切换工作区及类型下拉实际选择。 |
| AC07 | 在精确回退构建里复验既有 Element Plus 字段工作区、分页、旧列宽和 55 项整组 PUT，包含未显示页及停用定义。下方提供候选和回退原始入口、夹具身份和复现说明。 |

服务端证据限于源码对照。GET 和 PUT 通过同一 [活跃管理员依赖](../../backend-python/core/deps.py#L104)，并在 [维保 API](../../backend-python/app/maintenance/api/records.py#L131) 使用 `recordType` 和 `FieldsResult`。服务使用 [FieldSet／FieldWrite](../../backend-python/app/maintenance/schemas/records.py#L166) 与 [RecordService](../../backend-python/app/maintenance/services/records.py#L45) 保留整组定义、拒绝保留名和重复键，并限制已保存键及类型的变更。真实认证、真实数据库持久化、部署与目标环境联调需对应审批和证据。

## 候选预览与独立交接

[候选登录入口](http://127.0.0.1:55291/login)使用本地独立端口。账号填 `pilot-admin`，密码填 `pilot-fixture-only`。登录后到左侧「维保管理 → 字段管理」，也可在同一浏览器会话打开 [字段管理](http://127.0.0.1:55291/maintenance/fields)。测试权限可用 `pilot-supervisor` 或 `pilot-operator`，密码相同。夹具仅面向 `127.0.0.1`，每个合成会话持有各自的内存记录。未声明的请求由浏览器拦截或由服务拒绝，候选预览与真实服务隔离。

从仓库根复现时，候选运行 `node .local/ARCH-FE-009-r1/preview.mjs candidate 55291`，比较基线用 `baseline 55292`，回退用 `rollback 55293`。端口已运行时直接使用。服务以对应 `*-dist` 目录响应正式 SPA 页面，API 仅接收夹具动作。源输入为本表哈希工作树。浏览器验证在本机 Chromium 完成，生产部署和真实数据验证另有交付边界。构建存在既有公共分包大小提示，并增加仅首次进入试点加载的约 205 kB gzip JS，属于本次已知性能成本。项目认证壳在窄窗口仍有自身的 1280px 设计约束，试点卡片按实际可视区收敛。

以本任务 `ARCH-FE-009 r1`、获批 spec 和上述精确正式工作树交 fresh-context Verification。独立角色复核 AC01–AC07、保存当前构建与审核证据后交 Human Owner 最终验收。

## 临时资源

浏览器上下文与 Chrome 进程由脚本关闭，已回收中断安装留下的候选半成品目录。保留 [.local/ARCH-FE-009-r1](../../../.local/ARCH-FE-009-r1) 的基线／候选／回退副本和构建、依赖存储、差异、夹具脚本、网络与截图、命令日志和三路 loopback 预览。待独立验证及 Human Owner 验收完成、所需证据持久化后，由协调者核对并停止本任务端口 55291–55293，再回收相关缓存及产物。既有 v22 预览按其所属任务管理。

## r1 人工预览后的视觉调整交接

2026-12-07，Human Owner 审阅本机候选并要求将两处视觉调整同步到正式源码并重新验证。继续使用同一获批 r1 和 AC01–AC07。正式工作树 HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`。本节记录当前候选，前述开发交接保留为首次候选的历史证据。

| 本轮文件 | 同步内容 | 当前 SHA-256 |
| --- | --- | --- |
| [FieldsPage.vue](../../frontend-javascript/src/app/maintenance/views/FieldsPage.vue) | 表头上方保留现有重置按钮和交互。使用 36px 圆角工具行、PW 中性实底和边框，按钮改用 Ant 小号尺寸。 | `1ba2328bde59285e17b8efbb7c2524a5572226fcb25bb91d5fd7632164752727` |
| [fieldsAntTheme.js](../../frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js) | 在本页主题桥接设置 Pagination 的 6px 圆角。 | `0b3cde9d66f1fc9304c29a99341c309aadc3539ad91a892c8dd24ad5b9e0a816` |

两文件与人工预览副本 `manual-review/frontend-javascript/src/app/maintenance/views/` 逐字节相同。本轮正式实现差异仅这两文件。当前试点对原始基线的 [11 文件产品差异](../../../.local/ARCH-FE-009-r1/ui-refinement-product.diff) SHA-256 为 `a9c7d53d5aa2e241df0d2cbf4cb271b27ffb8c8a4e6fcce8c2638af0d08f63f9`。相对首次交接的 [两文件视觉差异](../../../.local/ARCH-FE-009-r1/ui-refinement-visual.diff) SHA-256 为 `d1595229386b2d5de9c682372e5bd72defe7a0306e2b864f8d90a5ec3f6cae32`。[当前产品源码哈希](../../../.local/ARCH-FE-009-r1/ui-refinement-source-shas.json) · [完整性和逆向核对](../../../.local/ARCH-FE-009-r1/ui-refinement-integrity.log)

### 本轮 DEV self-check

- 在任务内 `ui-refinement-src/platform-world/frontend-javascript/` 从正式源码复制构建输入，逐文件校验哈希，排除 `.env*`、本机依赖和已有构建。用 Node `22.19.0`、pnpm `11.11.0` 执行 `pnpm install --frozen-lockfile --offline --ignore-scripts --registry=https://registry.npmjs.org --store-dir <任务目录>/pnpm-store --fetch-retries=0`，退出 0，复用缓存中的 109 个包。两种授权角色仅授予 `maintenance.fault`。生产构建显式使用 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`、`VITE_FRONTEND_MOCK_ENABLED=false` 和同源 `/api/v1`。[冻结安装](../../../.local/ARCH-FE-009-r1/ui-refinement-install.log)
- `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest --outDir <任务目录>/ui-refinement-dist --emptyOutDir` 各退出 0。134 项模块测试通过，模块契约覆盖 34 条路由。正式源码比较、未暂存差异、双补丁的 `git apply --reverse --check` 均通过。[模块契约](../../../.local/ARCH-FE-009-r1/ui-refinement-modules.log) · [模块测试](../../../.local/ARCH-FE-009-r1/ui-refinement-test.log) · [开发授权](../../../.local/ARCH-FE-009-r1/ui-refinement-access-development.log) · [生产授权](../../../.local/ARCH-FE-009-r1/ui-refinement-access-production.log) · [构建](../../../.local/ARCH-FE-009-r1/ui-refinement-build.log)
- 在 Chrome `158.0.8127.108` 用相同合成数据对本轮产物、基线和回退预览重跑 AC01–AC07。运行 `TMPDIR="$PWD/.local/ARCH-FE-009-r1/browser-tmp" node .local/ARCH-FE-009-r1/ui-refinement-browser-check.mjs`，退出 0。八个场景、19 个隔离上下文完成。在 1440 × 900 和 1024 × 768 的中英明暗组合测到工具行与表格同宽，工具行高 36px、圆角 12px，按钮高 24px，分页选中页圆角 6px。实际翻页、空表重置、夹具读写、路由隔离和浮层清理一并复查。[浏览器日志](../../../.local/ARCH-FE-009-r1/ui-refinement-browser.log) · [报告](../../../.local/ARCH-FE-009-r1/ui-refinement-browser-report.json) · [截图](../../../.local/ARCH-FE-009-r1/ui-refinement-screenshots)
- 在各自的隔离副本执行 `patch -R -p1`。两文件补丁恢复首次交接的两份源码字节。完整补丁将 11 项恢复到原始基线，含新增主题文件恢复为缺失状态。用完整回退源码按原锁离线冻结安装并构建，产物与此前实测的 `qa-rollback-dist` 逐字节一致。仅回退本轮视觉调整时使用两文件补丁，撤回整个 r1 试点时使用 11 文件补丁。正式回退另经 Human Owner 授权后执行。[回退安装](../../../.local/ARCH-FE-009-r1/ui-refinement-reversed-install.log) · [回退构建](../../../.local/ARCH-FE-009-r1/ui-refinement-reversed-build.log) · [产物比较](../../../.local/ARCH-FE-009-r1/ui-refinement-reversed-dist-diff.log)

### 本轮候选及限制

本轮 [正式候选登录](http://127.0.0.1:55295/login) 使用任务夹具账号 `pilot-admin`、密码 `pilot-fixture-only`。登录后打开「维保管理 → 字段管理」或 [本轮字段管理](http://127.0.0.1:55295/maintenance/fields)。验证边界为本机合成数据和 Chromium，真实后端、数据库与部署不在本轮验证范围内。试点首次进入仍触发约 205 kB gzip JavaScript 加载。以本节当前源码哈希和差异交 fresh-context Verification。

浏览器上下文由脚本关闭。本轮保留任务内 `ui-refinement-*` 源码、产物、差异、回退副本、报告与截图，以及协调者管理的 55295 候选预览，供独立验证和 Human Owner 复核。待验收及证据持久化后回收本轮资源。此前预览和证据依其已登记的归属管理。
