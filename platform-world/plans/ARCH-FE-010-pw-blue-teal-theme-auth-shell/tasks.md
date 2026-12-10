Task ID: ARCH-FE-010
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Updated: 2026-12-07 Asia/Shanghai

# PW 青蓝明暗主题、登录界面与顶栏过渡

## 开发交接

Human Owner 已批准 [spec.md](spec.md) 的精确 r1 和 AC01–AC07。规格 SHA-256 为 `2b346b092d023116555b0cfad6391aaa4aca65e86fdf937b0caecaefce8d39e9`。正式源码已整合到当前共享工作树，HEAD 为 `3a2e4189f5956668872a82ec0741253c91cbe650`。此次交付采用工作树差异。产品补丁 SHA-256 为 `2408df9b9d6e226aafad111f836b25a35d9f0fb2fa6fa2a10101d095707850a5`。每文件 SHA-256 以任务目录外的本机证据为准。 [产品补丁](../../../.local/ARCH-FE-010-r1/product.diff) · [改前／候选指纹](../../../.local/ARCH-FE-010-r1/product-fingerprints.json)

- 主题统一使用 PW CSS 中的青蓝语义值。主动作、焦点、公共光晕和图表面积色复用主题源。Ant 只在维保字段的私有主题桥接入，深色实底保留精确主色与深色前景。
- 登录去除独立装饰，按两栏或纵向布局显示既有品牌与 Element Plus 表单。继续只记住用户名。两种壳共用工具组件。认证成功导航时只扩大顶栏表面并淡入新增区域。过渡使用实测的登录胶囊宽度，信号只从成功表单路径交接一次。
- Vite 将演示卡限定于显式启用的开发服务，生产编译删除演示卡渲染和预填数据。两份静态候选实际走合成 HTTP 的现有认证路径，角色和后端边界沿用规格。
- 可用本机候选为 [默认生产构建](http://127.0.0.1:55301/login) 与 [请求 true 的生产构建](http://127.0.0.1:55302/login)。在登录页输入合成管理员 `pilot-admin` 和合成密码 `pilot-fixture-only` 后提交。合成受限角色可用 `pilot-supervisor` 或 `pilot-operator`，密码相同，其授权仅为故障记录。夹具在 `127.0.0.1:55309`。目标部署环境的可用性未验证。

## 实际文件

| 范围 | 文件 |
| --- | --- |
| 公共主题 | `platform-world/frontend-javascript/src/styles/theme.css`、`src/store/theme.js` |
| 登录、认证壳与工具 | `src/layouts/AuthLayout.vue`、`src/layouts/MainLayout.vue`、`src/pages/login/index.vue`、`src/components/shell/HeaderUtilityCapsule.vue`、`src/components/shell/loginTopbarTransition.js`（新增）、`src/components/{ThemeToggle,FullscreenToggle,LangSwitch}.vue` |
| 双语文案 | `src/locales/{zh-CN,en-US}/{common,login}.json` |
| 构建门控 | `vite.config.js`、`src/config/permissions.js` |
| 维保字段颜色消费 | `src/app/maintenance/views/FieldsPage.vue`、`src/app/maintenance/views/fieldsAntTheme.js` |
| 文档 | `platform-world/frontend-javascript/DESIGN{,.zh-CN}.md`、`platform-world/frontend-javascript/README{,.zh-CN}.md`、`platform-world/deployment/README{,.zh-CN}.md`、`CODE_INDEX.md` |

除文档中的完整路径外，表内 `src/` 和 Vite 配置均归 `platform-world/frontend-javascript/`。产品差异为批准的 25 个文件，另含本 Development 记录。

## DEV self-check

环境为 macOS arm64、Node `22.19.0`、pnpm `11.11.0`、Vite `5.4.21` 和本机 Chrome。正式应用构建从正式工作树复制，排除 `.env*`、`node_modules` 和已有 dist。默认和显式 true 的 dist manifest SHA-256 分别为 `508e3511d24f789828627f8592b2a4fc8376605c9307bf4948e5933eb466333c` 和 `356883ded9c84a7f85c68f06ea067f0a5b6869f495de2933b17ead4d1f6f68fc`。两份生产构建共用 `VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:55309`、`VITE_FRONTEND_MOCK_ENABLED=false` 和只授予 `maintenance.fault` 的角色数组。

| 验证 | 命令、结果与证据 |
| --- | --- |
| 静态与锁定 | `git diff --check` 退出 0。正式前端与构建输入用 `rsync -naci` 核对，文件内容一致。两种 locale 的 `common` 和 `login` 键对称。新增相对链接均可解析，前端两份 README 各有一条既有缺失链接。冻结安装执行 `pnpm install --frozen-lockfile --offline --ignore-scripts --registry=https://registry.npmjs.org --store-dir <FE-009 pnpm-store>`，退出 0。首次默认脚本策略拒绝 `core-js` 的未批准安装脚本，后续构建使用已经验证的冻结安装，并以 `pnpm_config_verify_deps_before_run=false` 避免 pnpm 在运行命令时尝试重装。 [安装日志](../../../.local/ARCH-FE-010-r1/logs/install.log) · [源码比对](../../../.local/ARCH-FE-010-r1/logs/formal-source-compare.log) · [文档及 locale](../../../.local/ARCH-FE-010-r1/logs/docs-and-locales.log) |
| 模块和权限 | `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development` 与 `pnpm check:access --mode production` 均退出 0。34 条路由、10 个导航组。模块测试 134 项通过。 [命令日志](../../../.local/ARCH-FE-010-r1/logs/checks.log) |
| AC01 主题和实际对比度 | `node .local/ARCH-FE-010-r1/shell-check.mjs` 退出 0。桌面/横屏平板、明暗和中英文 8 组均核对 6 个根 token 及两套组件的实际颜色。所测动作与选中文字最低 5.50:1，Tooltip 最低 16.38:1，焦点最低 5.41:1，复选勾最低 5.50:1。系统主题连续跟随，手动选择可跨重载保留。 [浏览器测量](../../../.local/ARCH-FE-010-r1/shell-screens/report-all.json) · [浏览器日志](../../../.local/ARCH-FE-010-r1/logs/browser-final-all.log) |
| AC02 登录与品牌 | `node .local/ARCH-FE-010-r1/brand-fullscreen.mjs` 退出 0。在 390 px 深色窄屏验证缺省、隔离 SVG 和无效路径的 Logo 显示与回退，以及两语言独立标题、长无空格名称与说明、缺省说明、纵向滚动和无横向溢出。与固定侧栏来源、比例相同。键盘、记住用户名、校验、等待、失败和重试经实际表单验证。 [品牌与全屏报告](../../../.local/ARCH-FE-010-r1/shell-screens/brand-fullscreen-report.json) · [品牌样例截图](../../../.local/ARCH-FE-010-r1/shell-screens/brand-valid-en-US.png) · [键盘与等待](../../../.local/ARCH-FE-010-r1/shell-screens/report-boundaries.json) |
| AC03 菜单与工具 | 两处壳层分别量测工具 44 × 44 px 和认证导航 40 × 40 px。三条横线各 16 px。连同图形边框和语言可见字形，中心误差在 1 CSS px 内。验证菜单悬停、键盘、平板点按、资料/改密/退出入口、全屏进入和退出、换壳后的真实状态及不可用状态。 [字形测量](../../../.local/ARCH-FE-010-r1/logs/glyph-ink.log) · [浏览器报告](../../../.local/ARCH-FE-010-r1/shell-screens/report-all.json) · [全屏报告](../../../.local/ARCH-FE-010-r1/shell-screens/brand-fullscreen-report.json) |
| AC04 认证过渡 | `node .local/ARCH-FE-010-r1/motion-witness.mjs` 退出 0。1440 × 900、1024 × 768 逐帧记录。起始宽度取 ~368 px 的真实胶囊，两个壳右缘和顶缘对齐。认证顶栏按壳的实际宽度补偿超出视口的部分，平板上的维保故障帮助按钮保持基线命中位置。动画实际 420 ms，表面向左扩大，工具尺寸和内容及侧栏布局稳定。普通登录仅出现一对动画开始/结束事件。减少动态效果、认证失败、无授权默认页、硬刷新和直达不重播。延迟响应期间重复提交共发出一次请求。 [动画轨迹](../../../.local/ARCH-FE-010-r1/motion-report.json) · [过渡截图](../../../.local/ARCH-FE-010-r1/motion-screens/) · [无授权回退](../../../.local/ARCH-FE-010-r1/shell-screens/report-fallback.json) |
| AC05 构建与演示 | `pnpm build --manifest --outDir <dist> --emptyOutDir` 在默认与显式 `true` 下均退出 0。Vite 提示既有大分包。每份产物扫描 58 个 JS chunk，均无预填密码数据和演示卡渲染标记。55301/55302 预览都手动填写合成表单登录，55302 的预览进程也请求 `true`。55303 的开发服务真实展示演示卡，填入时无会话和 HTTP 请求，手动提交才访问合成 API。55304 开发服务在缺省 flag 下无演示。源码核对独立 Dockerfile 执行 `pnpm build`，prod Nginx 读取宿主机 dist。 [默认构建](../../../.local/ARCH-FE-010-r1/logs/default-build.log) · [显式 true 构建](../../../.local/ARCH-FE-010-r1/logs/true-build.log) · [静态扫描](../../../.local/ARCH-FE-010-r1/logs/dist-gate-static.log) · [实际预览及开发服务](../../../.local/ARCH-FE-010-r1/shell-screens/report-all.json) |
| AC06 业务回归 | 协调者运行 `node .local/ARCH-FE-010-r1/business-regression.mjs <candidate-dist>/.vite/manifest.json`，8 组 A/B 浏览器用例通过。覆盖 `/maintenance/fields`、`/maintenance/faults` 和 `/system/user`，管理员和两种受限角色，Ant 非试点路由隔离、分页/列宽/浮层及三类字段读取、整组隔离 PUT。 [A/B 浏览器记录](../../../.local/ARCH-FE-010-r1/business-ab-report.json) · [A/B 截图](../../../.local/ARCH-FE-010-r1/business-screens/) |
| AC07 回退与保全 | 协调者在隔离副本反向应用精确产品补丁，恢复本任务起点的 25 个文件状态并核对其余正式工作树。冻结安装及重建成功。回退 dist 与基线 dist 字节一致。原字段试点、既有验收记录和指南移位均保留。候选本机入口及截图见上。 [本机逆向日志](../../../.local/ARCH-FE-010-r1/inverse-final.log) · [回退构建](../../../.local/ARCH-FE-010-r1/rollback-final-build.log) · [工作树指纹](../../../.local/ARCH-FE-010-r1/product-fingerprints.json) |

## 限制和资源

验证环境为本机 Chrome、Vite 和隔离的合成 HTTP。两个品牌变体构建仅用于这次核验。目标部署环境需独立验证。Docker、数据库、真实现场账号及 Git 发布操作由各自流程另行处理。更换品牌资产后的视觉可读性继续依赖资产本身以及项目现有的三段光晕设置。

本任务没有回收需交接的临时资源。保留根 `.local/ARCH-FE-010-r1/` 中的候选源码副本、各 dist、逆向副本、测试脚本、截图、日志和指纹，供 fresh-context Verification 复验和 Human Owner 审阅。候选、基线、两种品牌变体和开发服务绑定 55301–55307，夹具绑定 55309。独立验证及 Human Owner 验收完成且证据落定后，由协调者停止这些本任务进程并回收不再需要的临时资源。FE-009 既有 pnpm 缓存为复用资源。

`developer_handoff` 交给 fresh-context Verification，以当前 Task ID、精确 r1、正式工作树和补丁指纹为输入。
