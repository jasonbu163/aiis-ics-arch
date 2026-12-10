Task ID: ARCH-FE-011
Revision: r2
Status: developer_handoff
Handoff: ARCH-FE-011 r2 修复 F-R2-QA1-001 后完成第二次 DEV 交接，交 fresh-context Verification 复核新指纹
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD

# Development 实施与交接

r2 批准：[spec.md](spec.md) SHA-256 `57c8ef97f23c63134e2f2088a234afc05f8967aee64dfc7419b24430c0fccb7a`。r1 暂停时获准的 [冻结规格](spec.md#8-冻结的-r1-规格) SHA-256 为 `6426d0deb0320f24a9715b9cac3215db88795e49713e396c54f2ced09425cd8f`。实施目标为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 正式工作树，基线 HEAD `3a2e4189f5956668872a82ec0741253c91cbe650` 含既有未提交改动。协调者在产品编辑前保存 `archive-origin/ARCH-FE-011-r1/baseline.json` 和源码副本。

1. 提取局部主题与宿主桥，迁移质量列表控件，沿用业务数据及 API。验证：源码差异、列宽及隔离 HTTP 请求。
2. 同步设计规则和索引。验证：双语条款、链接与文件 allowlist。
3. 用冻结依赖构建正式候选，在回环夹具内验证交互、隔离和回退。验证：命令退出码、浏览器记录和候选／基线指纹。

## r1 暂停记录

已在正式工作树形成六处候选。任务质量列表接入局部 Ant 控件，维保试点改用两页共享的主题、语言和宿主生命周期。中英文新增本页的每页条数可访问名称。候选文件如下。

- `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue`
- `platform-world/frontend-javascript/src/components/common/usePwAntPage.js`
- `platform-world/frontend-javascript/src/app/maintenance/views/fieldsAntTheme.js`
- `platform-world/frontend-javascript/src/app/maintenance/views/FieldsPage.vue`
- `platform-world/frontend-javascript/src/app/quality/locales/en-US.json`
- `platform-world/frontend-javascript/src/app/quality/locales/zh-CN.json`

仓库内临时目录 `archive-origin/ARCH-FE-011-r1/` 存放基线、候选和证据。相对改前工作树的 `dev-r1-partial-product.diff` 可由 `git apply --numstat` 读取，SHA-256 为 `b1b0e238c467bfbff6a497f6064649e3710b063a86a563736b2e43c3089be535`。六个源码文件和候选构建 manifest 的指纹见 `dev-r1-partial-sha256.txt`。候选源码从正式工作树同步到隔离构建目录。双语 DESIGN、根 AGENTS 与 CODE_INDEX 待后续实施。

## 已执行的 DEV 检查

环境为本机 macOS、Node 22.19.0 与 pnpm 11.11.0。构建使用隔离的 `dev-build/platform-world/frontend-javascript`，合成页面授权，关闭前端 mock 和演示账号，API 走 `/api/v1`。正式环境、真实服务和数据未参与。

| 操作 | 结果 |
| --- | --- |
| `pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts --registry=https://registry.npmjs.org --store-dir=<task>/dev-pnpm-store` | 退出 0，从已保留的锁定缓存离线恢复 109 项依赖，证据 `dev-install.log`。 |
| `pnpm check:modules` | 退出 0，证据 `dev-check:modules.log`。 |
| `pnpm check:access --mode development`、`pnpm check:access --mode production` | 均退出 0，证据 `dev-check:access_--mode_development.log`、`dev-check:access_--mode_production.log`。 |
| `pnpm build --manifest` | 首次退出 1，DatePicker 命名导入与锁定版导出不符。改为默认导入后退出 0，5.36 秒，有大 chunk 提示。证据 `dev-build_--manifest.log`、`dev-build-second.log`。 |
| `pnpm test:modules` | 协调者改前基线 134 通过。候选退出 1，131 通过，3 失败。证据 `coordinator-baseline-tests.log`、`dev-r1-dev-build-suite.log`。 |
| Playwright / Chrome 访问 `http://127.0.0.1:55352/quality/list` | 验证访客守卫、合成管理员登录 HTTP 200、默认计划页、动态质量列表、默认 20 条、第 2 页服务端请求。平板 1024 × 768 固定侧栏时，主卡左缘 256 px、宽 748 px，右缘 1004 px。证据 `dev-browser-iter2.log`、`dev-browser-iter3.log` 和截图。 |
| Playwright 补充用例 | 退出 0，证据 `dev-browser-iter6.log`。第 2 页切换 100 条时回到有效第 1 页。在 America/Los_Angeles 浏览器时区，搜索去除任务号和目标首尾空白，提交 `2026-12-07T09:10:11+08:00` 与 `2026-12-07T09:10:12+08:00`。详情保留上海时间与安全链接属性。Escape 关闭布尔下拉时保留编辑弹窗，独立详情用例中 Escape 关闭弹窗并恢复焦点。无改动编辑没有提交，新增准确提交 `{"taskNo":"DEV-SMOKE","items":{"score":0,"passed":false}}`，合成 API 记录一次带凭据写入。切换维保和系统列表时移除前页宿主。浏览器未发起外部请求。 |
| 部分差异的隔离回退 | `git apply --reverse --check` 和 `git apply --reverse` 在 `dev-rollback` 内退出 0，`cmp` 确认五个现有文件逐字节恢复并核对新模块已移除。隔离缓存以相同冻结安装参数重装，`pnpm build --manifest` 退出 0。两份 dist 的 `diff -qr` 退出 0，构建 manifest SHA-256 同为 `f7116c33f3ad3fd20ff47d444363e932b8ae0194055781b8a7676e75755d8196`。证据 `dev-rollback-bytes.txt`、`dev-rollback-install.log`、`dev-rollback-build.log` 和 `dev-rollback-dist-diff.txt`。 |

测试 99、100、102 在执行源码夹具时均报 `Missing initializer in const declaration`。夹具没有 Ant 控件和共享桥的导入替身，现有导入改写也无法处理默认与命名混合导入。源码断言依赖旧固定列模板、旧 Element Plus 遮罩属性和关闭回调。正式测试文件 `platform-world/frontend-javascript/tests/module-registry/quality-results.test.mjs` 在 r1 排除项内。已暂停正式产品写入，完整的浏览器矩阵与回退验收待后续 Revision，当前仍处于 Development。

## 临时资源

`dev-build`、`dev-rollback`、`dev-pnpm-store`、指纹、补丁、截图和日志保留供后续获批范围接续，交付验收且证据持久化后清理。候选运行期间只在回环端口 `55352` 启动任务夹具。已终止该进程，`lsof -nP -iTCP:55352 -sTCP:LISTEN` 确认端口无监听。保留的构建产物可供后续重新启动合成夹具，当前没有运行中的 Development 预览。未创建 Git 分支、worktree、Docker 资源或真实数据库数据。

## r2 实施记录

正式工作树承载 r1 六处产品改动和 r2 完成内容，基线 HEAD 仍为 `3a2e4189f5956668872a82ec0741253c91cbe650`。r2 追加或完成以下改动。

- `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue` 按认证壳的实际顶栏高度设置页面自己的顶部间距。1024 px 中文固定侧栏时，原顶栏换行会遮住主卡操作顶部。现按实测边界留 8 px 以上间距，宽屏保持原间距。
- `platform-world/frontend-javascript/tests/module-registry/quality-results.test.mjs` 适配既有 setup 夹具的 Ant 导入和 PW 桥替身，使用 Ant Table 行插槽及 Modal 的遮罩和关闭入口。保留原用例和业务断言，覆盖保存中拒绝关闭、可关闭时草稿清空。其他测试文件字节一致。
- `AGENTS.md`、`platform-world/frontend-javascript/DESIGN.md` 和 `platform-world/frontend-javascript/DESIGN.zh-CN.md` 登记两页采用边界及控件交互语义。`CODE_INDEX.md` 记录共享桥、两处调用者与试点适配入口。

r2 的精确候选差异包含 11 个获批文件。脚本输出 `dev-r2-final-scope.log` 同时核对协调者负责的 4 个索引行、其余 4041 个工作树路径、原 HEAD 和暂存区。每个获批文件的改前、改后指纹记录于 `dev-r2-fingerprints.json`，精确差异为 `dev-r2-product.diff`，SHA-256 `5174ead97517120cf35fe4c3f982da1ae8b8d88783b10d5de387e18738a10489`。构建 manifest SHA-256 为 `9efa6e179677f70d48a7511102bc4585e2959e78decd6bab2dcc5e9f4f70ea78`。基线清单 SHA-256 为 `a7e75ae78a665a1579039f85e7f9a4bfe64489a0c01413100a96b9fb5a9a60a9`。证据名以下均相对于 `archive-origin/ARCH-FE-011-r1/`。

## r2 DEV self-check

在 macOS，用 Node 22.19.0、pnpm 11.11.0，基于正式工作树同步候选到 `dev-r2-build/platform-world/frontend-javascript`。锁定安装用 `pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts --registry=https://registry.npmjs.org --store-dir=<任务目录>/dev-pnpm-store`，退出 0。网络不可用的在线安装已在 r1 记录，使用已存在的任务缓存及冻结锁。环境如下。

```sh
export VITE_SUPERVISOR_PAGE_ACCESS_JSON='["maintenance.fault","quality.list"]'
export VITE_OPERATOR_PAGE_ACCESS_JSON='["maintenance.fault"]'
export VITE_FRONTEND_MOCK_ENABLED=false
export VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false
export VITE_API_BASE_URL=/api/v1
```

| 项目 | Development 观察与证据 |
| --- | --- |
| AC01 | `pnpm check:modules` 显示启用 10 模块、34 路由及 10 组导航。沿现行 Router、Registry、manifest 和页面引用复核改前分类为 32 条 Element Plus 业务视图、1 条维保 Ant 试点、1 条质量旧入口重定向。认证壳、计划列表、记录及观测共享视图继续由原入口装配。FE-009/010 的最终验收见各自 checklist。改前四组路由基线在 `coordinator-baseline-browser/report.json`，r2 的依赖闭包在 `dev-r2-resource-graph.json`。共享桥由 `QualityList.vue` 直接使用，并由 `FieldsPage.vue → fieldsAntTheme.js` 使用。 |
| AC02 | `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest` 全部退出 0。134 项通过、零跳过，最终构建 5.29 秒，保留原大块体积提示。依赖、锁、workspace 与 Vite 配置字节一致。manifest 闭包与同源冷加载显示登录及计划页未请求 Ant 专属资源。字段管理单独加载共享桥及自己的资源，无任务质量专属请求。相对非 Ant 路由资源集，任务质量冷载 789183 B、gzip 238127 B，其中两页共用 chunk 为 664826 B、gzip 200505 B。改前质量对应 15788 B、gzip 5582 B。证据 `dev-r2-final-check-results.txt`、`dev-r2-audit.log` 和 `dev-r2-business-browser.json`。 |
| AC03 | 实际 Router 下，访客先登录。管理员通过侧栏进入任务质量，校验菜单、面包屑与刷新。监听请求验证缺省、文本 trim、日期边界、条件清空、刷新和乱序过滤；在 America/Los_Angeles 浏览器验证请求字面 `+08:00`，详情时间与链接安全属性正确。无可编辑字段时隐藏编辑。协调者另外验证主管明确授权与旧入口、操作员回退到维护故障且无质量 API。见 `dev-r2-pagination-shell-browser.json`、`dev-r2-business-browser.json` 和 `coordinator-r2-browser/report.json`。 |
| AC04 | 实际布局覆盖 8 组视口、语言、主题，明暗与语言在运行中切换。1024 中文固定侧栏卡片 x=256、右边缘 1004、顶边 118，顶栏底 110，首个可操作按钮顶边 132.5。浮动模式卡片 x=20、顶边 90，顶栏底 76，壳最小宽度均为 1280。1440 卡片保留原 14 px 顶栏间距。采样最小图标和焦点对比分别约 6.94:1 与 5.08:1，行操作和日期普通文字约 6.91:1 与 17.76:1。以触屏上下文点按日期与布尔选项，Tab 聚焦帮助、Escape 关闭最上层。长弹窗在合成夹具加字段后正文 1155 px、可视 622 px。正文滚动 40 px 时布尔下拉与触发控件同步移动 40 px，页脚独立。见 `dev-r2-layout-browser/report.json` 及同目录截图。协调者报告包含工具行对齐、固定列与缩表证据。 |
| AC05 | Chrome 逐档验证 10、20、50、100 的实际服务端请求，单次档位切换一个请求。尾页缩为 21 条时捕获页 3 到页 2 的必要纠正。空表保留重置及页大小，翻页禁用。改前偏好中的合法值、非法最小值、非法类型与已移除动态列分别验证恢复和回退。协调者验证拖宽、重载保存、固定操作与只清质量键。见 `dev-r2-pagination-shell-browser.json` 与 `coordinator-r2-browser/report.json`。 |
| AC06 | 实际 API facade 的合成证据覆盖详情错误、列表失败和恢复、迟到详情及搜索响应保护、遮罩、焦点、无变更、无效数字和链接。新增保留未填、空串、null、0 与 false 的语义，四类 409／422／401／403 失败保持草稿，编辑 503 保留草稿后可重试。创建记录路径为 `POST /quality/results`，编辑为 `POST /quality/results/upsert`，逐次记录带授权的原始 body。已有 setup 用例亦验证保存中再次提交被拒绝。见 `dev-r2-business-browser-complete.log`、`dev-r2-business-browser.json`。 |
| AC07 | 浏览器验证维保三类型 54／23／7 的对应分页取数与类型切换，保养提交发送完整 7 项配置，停机页 10 条档位及维保语言主题切换。质量离页后本页宿主清理。协调者核验 Element Plus 的质量本地字段和系统用户列表及无 Ant 宿主。实际登录在动画开启的 Chrome 会话启动展宽恰好一次，后续侧栏导航和刷新保持一次。证据 `dev-r2-business-browser.json`、`dev-r2-pagination-shell-browser.json`、`coordinator-r2-browser/report.json`。 |
| AC08 | `git diff --check`、新增 Markdown 链接及锚点、11 路径差异与中英文 locale 通过。隔离逆向最终 patch 将现有 10 个文件逐字节恢复并移除新增模块，含原测试文件，恢复后 134 通过、零跳过。冻结构建后与基线 `diff -qr` 退出 0。回退 HTTP 验证使用相同夹具，四组布局、原 Element Plus 的筛选、翻页、详情、隔离编辑和旧本机偏好均已运行，并验证维保 Ant 试点以及青蓝顶栏工具。见 `dev-r2-final-rollback-bytes.log`、`dev-r2-final-rollback-tests.log`、`dev-r2-final-rollback-build.log`、`dev-r2-final-rollback-dist-diff.txt` 和 `dev-r2-rollback-browser/report.json`。 |

## r2 Developer handoff

交 fresh-context Verification 核对精确 `ARCH-FE-011 r2`，批准规格、本节工作树、产品补丁和候选 manifest 的指纹如上。本次未提交 Git。正式源码已整合，macOS 隔离构建和本机 Chrome 可用，真实服务和生产环境未参与。验证中保留框架原有的构建大资源提示。长正文浮层试验仅在浏览器隔离路由响应中增加合成字段，正式夹具和业务配置未改变。专用浏览器证据中的 4xx/5xx 为夹具主动注入。

- 已实际打开的候选入口为 [任务质量](http://127.0.0.1:55352/quality/list)，访客转到 [登录](http://127.0.0.1:55352/login)。使用合成账号 `quality-admin` 和密码 `quality-fixture-only`，默认进入计划列表后可通过质量管理进入。授权主管 `quality-supervisor` 与未授予任务质量的操作员 `quality-operator` 使用同一合成密码。夹具初始质量 54 条，维护按类型提供 54／23／7 条。
- 可用的 DOM 定位包括 `.quality-results-card`、`#quality-filter-createdFrom`、`#quality-page-size`、`.quality-table .pw-quality-ant-table-content`、`[data-quality-column]`、`.pw-quality-dialog` 和 `.field-table-shell`。夹具读写记录只在当前合成 token 会话内，浏览器测试禁止外发。
- 临时资源保留 `dev-r2-build`、`dev-r2-rollback`、任务包缓存、候选与基线日志、脚本、浏览器记录、截图、补丁和指纹，供独立复验及最终验收后清理。候选进程保留在回环 `55352`，验收结束并持久化证据后定向停止。回退进程 `55356` 已停止并确认无监听。未创建 Git 分支、worktree、容器或真实数据库资源。

## r2 第二次 Developer handoff

本次交接接续同一获准的 r2。独立 QA1 原记录与复现保留于 `archive-origin/ARCH-FE-011-r1/qa-r2/`。QA1 checklist SHA-256 为 `5beb6cb8e86685cf4ba4f8b819a85ee12f585bbc7ecc06292eb53c29c811b0d3`。缺陷 F-R2-QA1-001 的原现象为 1024 × 768 中文深色触屏下，418 px 完整标签在 130 px 表头中截断，点按无完整提示，标签不能取得焦点。

- 仅修复 `platform-world/frontend-javascript/src/app/quality/views/results/QualityList.vue`。实际测出截断时才提供可 Tab 聚焦的原生按钮。提示使用本页现有 Ant Tooltip、浮层宿主、主题实底及 Escape 优先级，普通未截断列保持静态标题。拖拽把手与固定操作列仍走原路径。页面换列宽或退出时更新或移除浮层和监听。
- 在已构建候选复跑 QA1 的同一标签、视口、语种和主题。真实触屏点按、鼠标悬停、键盘 Tab 聚焦和 Enter 均显示完整标签。可见提示的前景 `rgb(247, 248, 248)`、实底 `rgb(16, 17, 19)`，对比度 17.76:1，无横向截断。Escape 关闭提示并保留键盘焦点，离页移除宿主。拖拽后标签可见宽度 130→162 px，右侧操作表头居中且仍在视口内。证据 `dev-r2-qa1-repair-header.mjs`、`dev-r2-qa1-repair-header.log` 和 `dev-r2-qa1-repair-browser/`。
- 冻结安装及 `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest` 最终均退出 0。134 项通过、零跳过。构建 5.20 秒，保留既有大分包提示。四组布局、角色访问及拖拽定宽重跑，见 `dev-r2-qa1-repair-matrix.log`。质量读写、失败恢复与维保三类型业务回归重跑退出 0，见 `dev-r2-qa1-repair-business-browser.log` 与同名 JSON 请求记录。scope guard 再核对 11 产品路径和其余 4041 个原工作树路径，第二次候选相对第一次候选只有质量列表源码变动。
- 在隔离副本逆向新补丁，恢复原 10 个文件、移除新增共享模块，原测试文件逐字节恢复。逆向后 134 项测试通过，重建与改前产物 `diff -qr` 退出 0。回退文件、恢复用例与产物日志使用 `dev-r2-qa1-repair-rollback-*`，沿用历史回退浏览器证据。无新增回退监听进程。

用于第二次独立核验的最新身份如下。

| 项目 | 指纹或路径 |
| --- | --- |
| 批准规格 | `57c8ef97f23c63134e2f2088a234afc05f8967aee64dfc7419b24430c0fccb7a` |
| 相对原工作树的 11 文件补丁 | `dev-r2-qa1-repair-product.diff`，SHA-256 `a886e4fc37b1d304447eb8232791e6cd43bdcc858c59793c863f754b34d7675a` |
| 单路径改前／改后指纹 | `dev-r2-qa1-repair-fingerprints.json`，修复后 `QualityList.vue` 的 SHA-256 为 `06cf0f8babf6627f2b4d694e3995db574e8975832ffee341406a2b6fa76955c1` |
| 最新候选构建 | `dev-r2-qa1-repair-build/platform-world/frontend-javascript/dist`，manifest SHA-256 `b5989e5c8a9d9dea854bfe43472c413ebcb7ba4b5628f1ba6de62d44e58f4588` |
| 已打开的本机预览 | [任务质量](http://127.0.0.1:55352/quality/list)，合成登录和依赖沿用第一次 r2 交接 |

先前 55352 候选服务已结束，先前产物和证据留档。当前 55352 仅为第二次 r2 交接候选，服务随独立复验及最终验收保留。修复的构建副本、补丁、日志、截图以及既有基线与回退副本均位于任务临时目录。独立核验及最终验收完成且持久证据已保存后，按任务归属清理。真实后端与生产环境未参与。
