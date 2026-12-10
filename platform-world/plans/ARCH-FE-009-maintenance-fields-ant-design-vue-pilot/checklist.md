Task ID: ARCH-FE-009
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: Human Owner 已最终验收 ARCH-FE-009 r1 正式候选 55295，验收交接结束
Updated: 2026-12-07 Asia/Shanghai

# 首次候选独立验证记录（历史，55291）

在 Development 交接后的独立上下文复核正式工作树。HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`，产品变更已整合至工作树。AC01–AC07 全部通过，当前可供本机人工验收。阻塞项为零。

| 交接对象 | 实测 SHA-256 |
| --- | --- |
| [批准规格](spec.md) | `8834d237775b9ac5aa3491850787f51c070eb95989acc75f250f411580a9e0d0` |
| [开发交接](tasks.md) | `52c07fa9e4e3e9f62b0c862c755ef4672fcbdf27c17bc461948df6d09d6c5329` |
| [11 项产品差异](../../../.local/ARCH-FE-009-r1/developer-product.diff) | `882776fcd66a3a44c981ea874d05bdab03c60bfcff08c759f1c8d0ad41bd82b5` |
| 开发浏览器报告 | `d106b92e250ae6246a01060f2c2c193cf643a0a6f5500facb5f9091d5c28b3b1` |
| [独立运行报告](../../../.local/ARCH-FE-009-r1/qa-browser-report.json) | `4fb5c1eb09deab259ed288978f61f2dbb5427bfcf5514449531cd5139d6b5bde` |

## 环境与复现

macOS 15.8.3 arm64、Node 22.19.0、pnpm 11.11.0、Chrome 158.0.8127.108。以下任务目录为仓库根的 `.local/ARCH-FE-009-r1/`。从正式 frontend-javascript 复制构建输入到任务目录下的 `qa-src/platform-world/frontend-javascript`，排除 node_modules、dist 和所有 .env*。两类角色的 VITE 页面授权均为 `["maintenance.fault"]`，API 为 `/api/v1`，代理指向 `127.0.0.1:9`，前端 mock 与演示账户关闭。

| 独立执行 | 结果 |
| --- | --- |
| `git diff --check`、`git apply --reverse --check .local/ARCH-FE-009-r1/developer-product.diff`、`python3 .local/ARCH-FE-009-r1/dev-static-check.py` | 各退出 0。核对 11 项候选哈希、原指南删除与新路径字节状态，以及双语文档链接和 locale 对称。暂存区为空。 |
| QA 源码副本执行 `pnpm install --frozen-lockfile --offline --ignore-scripts --store-dir <任务目录>/pnpm-store`、`pnpm check:modules`、`pnpm test:modules`、两次 `pnpm check:access --mode <development或production>`、`pnpm build --manifest --outDir <任务目录>/qa-dist --emptyOutDir` | 各退出 0。109 个包从缓存安装，34 条路由，134 个测试通过。构建设置 CI=true、pnpm_config_verify_deps_before_run=warn。与实际预览 candidate-dist 的递归字节比较退出 0。[构建与测试输出](../../../.local/ARCH-FE-009-r1/qa-build.log) |
| 任务目录执行 `TMPDIR="$PWD/browser-tmp" node qa-browser-check.mjs` | 常规沙箱 Chrome 启动受限，获准运行本机浏览器后退出 0。复用开发断言，另设 QA 输出路径；全新运行八项场景、19 个隔离上下文，保存 30 张截图。三路均为 localhost 合成 HTTP 夹具。[运行日志](../../../.local/ARCH-FE-009-r1/qa-browser.log) · [截图](../../../.local/ARCH-FE-009-r1/qa-screenshots) |
| 在 qa-rollback 副本执行 `patch -R -p1 < <任务目录>/developer-product.diff`、相同冻结安装及生产构建 | 各退出 0。对照 baseline.json，11 项均恢复原字节或原缺失状态。回退预览与 QA 重建的页面及 assets 逐字节相同；QA 另外生成 .vite/manifest.json。[逆向清单](../../../.local/ARCH-FE-009-r1/qa-inverse.log) · [回退构建](../../../.local/ARCH-FE-009-r1/qa-rollback-build.log) |

## 验收明细

| 验收 | 结果与观察 |
| --- | --- |
| AC01 | 通过。使用 PyYAML 解析前后锁文件对照。旧 packages 与 snapshots 各 131 项全部相等，各增加 24 项，原 importer、settings 与锁格式保留。单一新增直接依赖 Ant 4.2.6，Vue 3.5.29。正式产物 manifest 与冷浏览器请求均支持路由级按需加载。登录、其他页及无权直达均未取试点资源。 |
| AC02 | 通过。真实 Router/Registry 下管理员可通过侧栏、直达、重载进入，三种类型各自发送 GET。访客转登录，两类非管理员回退且无字段请求。只读核对后端 maintenance/api/records.py 的 GET、PUT 均有 get_current_active_admin。 |
| AC03 | 通过。1440×900、1024×768 的明暗及双语组合验证卡片、提示、弹窗、固定动作列和横滚边界。另测会话中切换、触屏提示、下拉定位、长正文滚动、Escape 逐层关闭及离页释放。提示正文对比度超过 4.5:1。两种尺寸均为 CSS 视口。 |
| AC04 | 通过。54 条起始定义、空集、四档分页、局部切页、翻页边界、旧宽度、无效偏好、拖动下限和工作区隔离重置均经浏览器复验。宽屏填满，横滚两端能编辑。 |
| AC05 | 通过。夹具核对成组新增、编辑 PUT 及未显示页、停用项保留。覆盖取消、非法输入、失败重试、防重复提交、迟到 GET 和 PUT 对新类型或弹窗草稿的保护。后端 RecordService 源码对重复键、保留名、已存键和类型执行约束。 |
| AC06 | 通过。基线与候选对照故障、用户、停机及保养页面。已有 Element Plus 属性、权限、分页、弹层和路由可用，退出试点后遮罩、宿主和滚动锁释放。双语 DESIGN、根契约、索引变更和既有指南状态符合允许范围。 |
| AC07 | 通过。只在副本逆转获批 diff，使用同夹具实测回退页面的 Element Plus、三工作区、旧宽度、真实分页和整组 PUT。端口 55291 为候选，55292 为基线，55293 为回退。 |

## Human Owner 交接与资源

1. 打开[本机候选登录](http://127.0.0.1:55291/login)，用户名填 `pilot-admin`，密码填 `pilot-fixture-only`。登录后应看到认证壳。
2. 打开「维保管理 → 字段管理」或[直接打开页面](http://127.0.0.1:55291/maintenance/fields)。默认显示停机实绩定义，可在当前合成会话内编辑验证。

浏览器写入使用任务专属内存数据。真实后端授权与数据库持久化只作源码对照，部署及目标环境可用性未验证。Chrome 进程和上下文已由脚本关闭。保留任务目录内 QA 源码副本、两套重建产物、脚本、日志、截图及报告，与三路现有夹具一同用于人工验收。验收完成并持久化所需证据后，由协调者停止任务预览并清退本任务资源。

## 当前正式候选独立复验（55295）

**qa_passed，AC01–AC07 全部通过，阻塞项为零。** 本次验证基于同一正式工作树 HEAD、同一批准规格 SHA 和追加交接后的 tasks.md，后者 SHA-256 为 `fa56a490e160994687729c3c88161ac682c7e25ffe4bc4bc934d95497eb00f77`。

| 核对对象 | 独立结果 |
| --- | --- |
| 当前产品 | 11 项正式文件均匹配 [SHA 清单](../../../.local/ARCH-FE-009-r1/ui-refinement-source-shas.json)。对比上次交接，仅 FieldsPage.vue 和 fieldsAntTheme.js 有产品变化。另有 tasks.md 和双语 PW PLAN、任务索引的交接状态更新。暂存区为空。 |
| 精确回退 | 全产品补丁 SHA-256 为 `a9c7d53d5aa2e241df0d2cbf4cb271b27ffb8c8a4e6fcce8c2638af0d08f63f9`，本次视觉补丁为 `d1595229386b2d5de9c682372e5bd72defe7a0306e2b864f8d90a5ec3f6cae32`。两次 `git apply -R --check` 和 `git diff --check` 退出 0。在独立副本分别用 `patch -R -p1` 逆转，逐项比对 11 个路径，分别恢复原始基线及首次 QA 候选（含原缺失状态）。 |
| AC01–02 | 从正式前端目录复制源码到 qa-refinement/src，排除 .env*、dist、node_modules。沿用上文同源 API、最小角色授权、mock/demo 关闭的生产环境参数。离线冻结安装、模块检查、134 项测试、开发及生产授权检查、manifest 生产构建全部退出 0。独立 dist 与 55295 的 ui-refinement-dist 经 `diff -qr` 字节一致。冷加载、菜单、直达和权限回退通过，两条后端路由均使用 get_current_active_admin。[构建日志](../../../.local/ARCH-FE-009-r1/qa-refinement/build.log) |
| AC03–04 | 两种尺寸 × 中英 × 明暗共八种组合通过，提示对比度最低 17.75:1。另用四个浏览器上下文实测，工具栏与表格同宽、高 36 px、圆角 12 px，右侧按钮高 24 px，活动页码 24 × 24 px、圆角 6 px。翻页、横滚固定操作、空表、本机列宽按工作区重置通过。[专项输出](../../../.local/ARCH-FE-009-r1/qa-refinement/toolbar.log) · [专项截图](../../../.local/ARCH-FE-009-r1/qa-refinement/toolbar-screenshots) |
| AC05–07 | 三类型读写、整组 PUT、失败与迟到响应、取消及重试通过。与 55292 基线对照的四个非试点页面及浮层卸载通过。55293 回退产物的 Element Plus、三类工作区、旧偏好、分页与整组保存通过。 |

Chrome 158.0.8127.108 的本机执行采用任务内 TMPDIR，运行 qa-refinement/browser.mjs 与 toolbar.mjs，各退出 0。八项主场景、19 个主上下文及四项专项检查合计保留 38 张截图。主报告 SHA-256 为 `aae332b688c1bd55ca229474973d885227d4b4b73f814b722c3c0987cb02d050`。[独立报告](../../../.local/ARCH-FE-009-r1/qa-refinement/ui-refinement-browser-report.json) · [主场景输出](../../../.local/ARCH-FE-009-r1/qa-refinement/browser.log) · [主场景截图](../../../.local/ARCH-FE-009-r1/qa-refinement/screenshots)

**Human Owner 人工验收**。打开[当前候选登录](http://127.0.0.1:55295/login)，填入 `pilot-admin` 和 `pilot-fixture-only`，登录后进入[维保字段管理](http://127.0.0.1:55295/maintenance/fields)。验证环境使用本机合成 HTTP 数据；真实数据库、生产部署及现场设备验证均未执行。此处为复验完成时的交接记录，最终决定见[最终验收记录](#最终验收记录)。

**临时资源**。本轮浏览器及其上下文已关闭。保留 `.local/ARCH-FE-009-r1/qa-refinement/` 下的源码副本、构建、逆向副本、脚本、日志及截图用于复核。已有夹具服务由协调者管理，验收并持久化必要证据后统一清退。

## 最终验收记录

2026-12-07（Asia/Shanghai），Human Owner 对通过独立复验的 ARCH-FE-009 r1 正式候选（55295）明确表示：“好的，我最终验收 ARCH-FE-009 r1。” 最终状态为 `owner_accepted`。本次仅登记验收决定，沿用上述 QA 结果与验证边界。
