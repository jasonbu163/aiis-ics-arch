Task ID: ARCH-FE-010
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: Human Owner 已最终验收 ARCH-FE-010 r1
Updated: 2026-12-07 Asia/Shanghai

# PW 青蓝主题与登录壳独立验证

精确 r1 的 AC01–AC07 通过。正式产品已整合至工作树，HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`。本机合成环境可供人工验收。阻塞项为零。

| 交接输入 | 独立核对的 SHA-256 |
| --- | --- |
| [批准规格](spec.md) | `2b346b092d023116555b0cfad6391aaa4aca65e86fdf937b0caecaefce8d39e9` |
| [Development 交接](tasks.md) | `d0ed2829d9430ca874a9935ad2d47c59987b98bbb2296b87a9845b2d21690601` |
| [25 个产品文件的精确补丁](../../../.local/ARCH-FE-010-r1/product.diff) | `2408df9b9d6e226aafad111f836b25a35d9f0fb2fa6fa2a10101d095707850a5` |

## 验收结果

| 项目 | 实测结果与独立证据 |
| --- | --- |
| AC01 | 桌面 1440 × 900、横屏平板 1024 × 768 各跑中英、明暗四组，六项 token 与规格逐项匹配。Element Plus 与 Ant 所测主动作及选中文字最低 5.498:1，Tooltip 16.380:1，焦点 5.414:1，勾选标记 5.498:1。系统主题跟随、手选、重载通过。[浏览器量测](../../../.local/ARCH-FE-010-r1/qa-independent/shell-screens/report-all.json) |
| AC02 | 登录双栏与窄屏堆叠、390 px 深色、有效／缺失／错误品牌、长文案换行、空说明和侧栏同源通过。浏览器实际操作覆盖键盘提交、记住用户名与认证失败。[品牌与全屏](../../../.local/ARCH-FE-010-r1/qa-independent/shell-screens/brand-fullscreen-report.json) · [截图](../../../.local/ARCH-FE-010-r1/qa-independent/shell-screens/) |
| AC03 | 两个壳均测得 44 px 工具，导航为 40 px，三线各 16 px。可见字形像素中心偏差为水平 0、垂直 0.5 px。键盘、触控、固定／浮动导航、账户入口、真实全屏进入退出、换壳状态同步与受限状态通过。[字形](../../../.local/ARCH-FE-010-r1/qa-independent/glyph-ink.log) · [四路由顶栏及帮助按钮命中](../../../.local/ARCH-FE-010-r1/qa-independent/route-header-report.json) |
| AC04 | 两种视口逐帧确认表面从实测约 368 px 胶囊沿固定右缘展开，持续 420 ms。工具尺寸、正文与侧栏稳定。减少动态效果、刷新、直达、无权回退及失败无重播。重复提交只发出一次登录请求。[动画轨迹](../../../.local/ARCH-FE-010-r1/qa-independent/motion-report.json) · [过程截图](../../../.local/ARCH-FE-010-r1/qa-independent/motion-screens/) |
| AC05 | 从正式源码单独复制构建，冻结安装、模块检查、134 项测试、两种模式权限检查、两份生产构建均退出 0。默认及显式 true 的完整 dist 与在线各自候选逐文件字节一致。两个生产预览手动登录，静态 chunk 无演示入口或预填密码。开发 true 显示仅填表，缺省关闭。Dockerfile 运行 pnpm build，prod Compose 挂载宿主 dist。[模块与权限](../../../.local/ARCH-FE-010-r1/qa-independent/modules.log) · [开发与生产门控](../../../.local/ARCH-FE-010-r1/qa-independent/build-gate-witness.json) |
| AC06 | 同一合成 HTTP 夹具对改前与候选执行管理员与两种受限角色的浏览器回归。三条业务路由、授权回退、分页、列宽、弹窗清理、三类字段 GET、整组 PUT 和 Ant 分包隔离通过。[A/B 浏览器报告](../../../.local/ARCH-FE-010-r1/qa-independent/business-ab-report.json) · [截图](../../../.local/ARCH-FE-010-r1/qa-independent/business-screens/) |
| AC07 | 正式 25 文件逐一匹配候选指纹。在独立副本反向应用补丁后逐一恢复基线指纹，既有 FE-009 记录及指南状态通过比对。回退以基线原有的显式 false 重建，完整 dist 与基线字节一致。中英 locale 键对称，双语 DESIGN、前端和部署 README 记录此次变更，新增壳模块已有索引。git diff --check 退出 0。[回退重建](../../../.local/ARCH-FE-010-r1/qa-independent/build-rollback-matched.log) |

## 命令、环境及复核说明

独立上下文使用 macOS arm64、Node 22.19.0、pnpm 11.11.0、Vite 5.4.21 与本机 Chrome。构建副本排除真实 env、node_modules 和 dist。使用合成 API、关闭 mock，两种受限角色各只分配 maintenance.fault。

- 冻结安装命令为 `pnpm install --frozen-lockfile --offline --ignore-scripts --registry=https://registry.npmjs.org --store-dir <FE-009 pnpm-store>`，随后以 `pnpm_config_verify_deps_before_run=false` 执行 `pnpm check:modules`、`pnpm test:modules` 及开发、生产的 `pnpm check:access --mode <mode>`。安装脚本未执行。[安装日志](../../../.local/ARCH-FE-010-r1/qa-independent/install.log)
- 默认及显式 true 分别执行 `pnpm build --manifest --outDir <QA-dist> --emptyOutDir`。manifest 的 SHA-256 分别为 `508e3511d24f789828627f8592b2a4fc8376605c9307bf4948e5933eb466333c`、`356883ded9c84a7f85c68f06ea067f0a5b6869f495de2933b17ead4d1f6f68fc`。Vite 报既有大分包提示。
- `patch -s -R -p1` 仅在 QA 副本运行。首次回退重建省略了基线的演示 flag，dist 有差异。恢复基线原输入 `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false` 后，`diff -qr` 退出 0，manifest SHA-256 为 `8a5d0afd2fd33d13af55176c9d9bc030d6d03dd8ac2ee7ad36cc0f441d8c3008`。
- 将交接脚本复制到 QA 目录，以独立 Chrome 上下文分别执行 shell-check、brand-fullscreen、motion-witness、business-regression、build-gate-witness、route-header-witness 与 glyph-ink。首轮 shell-check 多传了报告路径，随后无参数重跑完整矩阵退出 0。其余脚本通过。浏览器测试复用交接服务，实际服务候选与独立构建通过完整产物比对。
- 环境证据限于本机 Chrome 与隔离 HTTP。目标部署环境、真实账户、数据库及 Docker 运行未验证。并行 AW 工作排除在验收范围外。

## Human Owner 交接与资源

在[默认生产候选](http://127.0.0.1:55301/login)或[显式 true 生产候选](http://127.0.0.1:55302/login)手动填写合成账号 `pilot-admin`、密码 `pilot-fixture-only`。预期进入授权默认页，顶栏沿右缘向左展开一次；刷新后直接显示稳定顶栏。QA 交接时待 Human Owner 最终验收，最终决定见下节。

已关闭 QA 启动的临时浏览器上下文。保留 [QA 副本、三个 dist、日志及截图](../../../.local/ARCH-FE-010-r1/qa-independent/) 和原交接资源供复核。候选及夹具继续使用 55301–55307、55309，待 Human Owner 验收并确认所需证据已留存后，由协调者定向清理。FE-009 的共享缓存沿用原资源生命周期。

## Human Owner 最终验收

2026-12-07（Asia/Shanghai），Human Owner 在会话中明确确认：

> 我最终验收 ARCH-FE-010 r1。

本次最终验收对应上述精确 r1、AC01–AC07 和本机 55301 默认生产候选，候选 manifest SHA-256 为 `508e3511d24f789828627f8592b2a4fc8376605c9307bf4948e5933eb466333c`。独立 QA 结论保留为 `qa_passed`。验证环境、限制及资源处置条件见上文。
