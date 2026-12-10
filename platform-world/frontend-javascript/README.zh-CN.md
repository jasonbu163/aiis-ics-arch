# AIIS ICS Architecture 前端（JavaScript）

应用使用 Ant Design Vue 4.2.6，沿用 PW 主题和共享控件。

English version: [README.md](README.md)

「能耗管理」下的能耗统计沿用地址 `/monitor/consumption` 和页面授权键 `monitor.energy`。能耗单价沿用地址 `/auxiliary/price` 和页面授权键 `auxiliary.price`。旧直链 `/monitor/energy` 已退出。已有 `monitor.consumption` 的部署须由负责人审查并显式处理，页面权限不会增加 `energy-consumption-read`、表计范围或管理权限。 [清退规格](../../plans/ARCH-OBS-002-legacy-observation-retirement/spec.md)

能耗单价按启用项目显示现价、录价字段和每日历史。管理员可在「能耗管理 → 配置管理 → 单价项目配置」维护项目。缺失价格显示为「—」。[单价 API](../../contracts/published/http-api/energy-pricing-v1/README.zh-CN.md)

这是 JavaScript 形态的 Vue 3 + Vite Core 前端模板，包含登录、认证壳层、系统页面、通用计划/实绩页面和共享基础设施。使用方项目在 src/app/<module>/ 下增加业务模块。

## 稳定边界

- src/app/moduleRegistry.js 是唯一 manifest/locale 发现与校验装配入口。
- src/router/index.js 与 src/locales/index.js 消费其活动路由和双语文案。
- src/layouts/ 只承载壳层结构；业务页面逻辑归属各自模块。
- src/api/ 只承载 auth/request/mock-mode 基础设施；业务 API facade 归属模块。
- 侧栏根据 manifest navigation 生成，与路由/默认入口使用相同 access provider。必需 system 保持启用，可选模块可退出全部四个 consumer。

## 命令

~~~bash
pnpm install
pnpm dev
pnpm check:modules
pnpm test:modules
pnpm build
~~~

只能使用 pnpm。Vite 只在进程启动时读取 .env，修改环境后需要重启进程。VITE_* 是公开浏览器配置，不得写入 secret。

## 项目页面配置

宿主机 `pnpm dev` 与 `pnpm build` 共用 Git 忽略的 `.env`，不需要 `.env.production`。
Docker dev 沿用 `.env.docker.dev`；复制对应 example 后调整项目值。Vite 在启动时读取 `.env`、
`.env.local`、`.env.[mode]`、`.env.[mode].local`（后者覆盖前者），现有进程变量优先。
`dev` 默认 development、`build` 默认 production；已有 mode/local 文件仍按此规则生效。

```dotenv
VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'
VITE_OPERATOR_PAGE_ACCESS_JSON='["performance.list"]'
```

数组填写 manifest 的 `meta.pageId`；operator 必须是 supervisor 子集。`[]` 不授权页面，
admin 内置且不在 env 配置。仅允许已启用的有效 leaf 页面，重复、未知、未启用、admin 专属页面、
非法 JSON 或缺失数组均明确失败；未知角色拒绝访问。配置只控制菜单、路由与默认入口，API 仍须后端授权。
模块 `enabled` 控制装配，`navigation` 和 leaf `visible` 控制菜单；模块 `order` 控制组顺序，
leaf `navigation.order` 控制组内顺序。当前 plan 20、performance 30、system 80，dashboard 和 aiis_demo 保持关闭。有计划页面权限时优先进入计划，否则按现有可访问页回退。退役 dashboard 与旧卷材实绩 pageId 须在另获批准的切换中从活动授权移除。

旧 `VITE_ROLE_PAGE_ACCESS_JSON` 对象要将 supervisor/operator 数组原样迁到两个新变量，保留成员、
顺序和其他设置。旧 JSON 在 README 历史节留档，实际 env 只保留活动配置与用途说明。不能同时保留活动旧 key；checker 会明确报迁移错误。
旧对象缺少角色时迁为 `[]`；非法对象、额外角色或新旧冲突须先人工处理，不能静默清空。
旧授权引用未迁入模块时应保留原值，启动/构建会报未知 pageId，待模块迁入或明确调整授权后恢复。

```bash
pnpm check:access --mode development
pnpm check:access --mode production
```

这两个命令与 dev/build 共用有效 env 校验。`pnpm check:modules` 只校验模块合同，不读取 env；
两个 checker 裸调用仅显示帮助。修改 env 后重启 dev；交付时重新 build dist，单独重启 Nginx
不会改变已编译权限。生产构建应核对 API 地址并关闭 mock。生产构建会移除演示账号，夹具构建仅用于隔离测试。

## 环境变量用途

两份已跟踪 example 提供公开默认值；实际 `.env` / `.env.docker.dev` 继续被 Git 忽略，不要把整份
真实 env 复制到文档或提交。下表说明当前读取方，不涉及后端凭据或 API 授权。Vite 在启动时读取
配置，被前端消费的值会写入浏览器构建产物。修改后重启 dev；消费的构建值变更后重新构建正式
`dist`。修改 env 或单独重启 Nginx 都不会改写已有 bundle。

| 配置项 | 用途与适用范围 |
| --- | --- |
| `VITE_API_BASE_URL` | 浏览器 HTTP API 基础地址，由 `src/config/api.js` 读取。默认 `/api/v1` 为同源请求：开发时由 Vite 代理，部署时由现有 Nginx 配置代理。绝对 URL 必须是浏览器能访问的地址，不能只在容器网络内可达。 |
| `VITE_PROXY_TARGET` | `vite.config.js` 中开发 `/api` 代理的目标。宿主机与 Docker dev 的网络环境不同，应填写 Vite 进程可访问的目标；此值不设置正式 Nginx upstream。 |
| `VITE_APP_PORT` | Vite 开发服务端口；缺失或无法解析时回落到 `5190`。它不设置 Nginx 监听端口。 |
| `VITE_REQUEST_TIMEOUT` | HTTP 请求超时，单位毫秒；默认 `10000`，由 API 配置读取。 |
| `VITE_FRONTEND_MOCK_ENABLED` | 精确为 `true` 时使用前端本地诊断 mock；其他值走真实 API facade。mock 结果不验证后端行为，交付时保持 false。 |
| `VITE_SUPERVISOR_PAGE_ACCESS_JSON` | supervisor 的 JSON 授权数组，元素为已启用、非 admin 专属 leaf 的 `meta.pageId`。`[]` 不授权页面；数组不改变模块 `enabled` 或后端权限。 |
| `VITE_OPERATOR_PAGE_ACCESS_JSON` | operator 的 JSON pageId 授权数组，必须是 supervisor 子集。未知、关闭、admin 专属页面或非法数组会阻止 dev/build。admin 内置，没有 env 授权数组。 |
| `VITE_LOGIN_DEMO_ACCOUNTS_ENABLED` | Vite 开发服务（含 Docker dev）仅在精确为 `true` 时显示仅填表的演示项。每次 `pnpm build` 都剔除入口和预填数据。`pnpm preview` 和 Nginx 使用该构建结果。 |
| `VITE_SYSTEM_NAME_ZH_CN` / `VITE_SYSTEM_NAME_EN_US` | 可选逐语言系统名，通过全局 `common.systemTitle` 用于登录 hero 大标题、Logo alt 与浏览器标题。独立 trim，缺失/空白时保留各语言原有默认。 |
| `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` | 可选逐语言登录 hero 描述，通过 `login.subtitle` 显示。独立 trim，缺失/空白时整行和间距隐藏，不回退到另一语言或名称。example 为活动 demo 署名，源码及独立 Dockerfile 默认空。 |
| `VITE_OPEN_BROWSER`（可选，四文件当前未配置） | 精确为 `true` 时在 Vite dev 启动时打开浏览器；缺失或其他值不自动打开。仅用于开发，由 `vite.config.js` 读取。 |

开发时新增公开配置字段，应同时维护两份对应 example 和现有本地 `.env` / `.env.docker.dev`
的活动 key，并保留用户已有值。可选字段可留空，但须说明空值语义；必填或有校验约束的字段仍须
填写合法项目值或经批准的安全默认。这是开发变更时的维护规则，不是运行时 env 同步器；
应用不会自动改写 env 文件。本次不追溯补齐既有可选 `VITE_OPEN_BROWSER`。
复制片段时替换已有同名赋值，不追加重复 key。

### 系统名称与可选登录描述

公司/组织标识使用 Logo；系统名称使用当前语言的 `common.systemTitle`。两份已跟踪 example
提供以下可直接启用的公开 demo，两描述值有意使用相同署名：

```dotenv
VITE_SYSTEM_NAME_ZH_CN="AIIS ICS Architecture"
VITE_SYSTEM_NAME_EN_US="AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_ZH_CN="Powered by AIIS ICS Architecture"
VITE_SYSTEM_SUBTITLE_EN_US="Powered by AIIS ICS Architecture"
```

现有实际 `.env` / `.env.docker.dev` 保留原项目名称，并已补入以下可选空配置块，继续隐藏描述：

```dotenv
VITE_SYSTEM_SUBTITLE_ZH_CN=
VITE_SYSTEM_SUBTITLE_EN_US=
```

验证 demo 时替换已有对应赋值，不追加重复 key，也不要整份覆盖真实 env。清空某语言描述即可
隐藏该行。源码/i18n 和独立 Dockerfile 的描述默认仍为空；example 的 demo 是显式示例选择。

两项系统名称分别去除首尾空白。缺失、空字符串或纯空白时，保留该语言原有默认值
（`AIIS ICS Architecture`），不会借用另一语言的配置。名称按普通文本显示，保留内部空格和标点。
全局 i18n 统一接入配置；登录 hero 大标题、共用 Logo alt 与浏览器标签页标题均消费
`common.systemTitle`。标题跟随语言切换、持久化语言刷新、登录和退出，不拼接页面名称。
JavaScript 初始化前 HTML 标题仍为静态默认；认证壳不增加额外名称控件。

可选 `VITE_SYSTEM_SUBTITLE_ZH_CN` / `VITE_SYSTEM_SUBTITLE_EN_US` 描述通过 `login.subtitle`
仅显示在登录 hero 大标题下。两项独立 trim，源码默认均为空；缺失、空字符串或纯空白时移除当前
语言的整行描述及其间距，不回退到另一语言、系统名称或默认宣传语。内部空格与标点
（包括 `@ { } | < >`）按普通文本保留。
独立 Dockerfile 通过 ARG/ENV 传入两描述，默认均为空。

这些值公开且在构建期确定。宿主机 dev 修改后重启 Vite；Docker dev 修改 `env_file` 后，
须按既有流程重新创建相应容器以重新读取环境，单纯 restart 不会重载 env_file 值。
生产须重新构建 `dist` 并按既有流程交付；修改 env 或单独重启 Nginx 不会改变已有 bundle。
独立 `Dockerfile` 通过构建 ARG/ENV 传入名称/描述，名称保持中性默认、描述保持空默认。
正式部署继续提供宿主机预构建 dist。字段维护由开发变更完成，应用启动不会自动修改本地 env。

### 品牌 Logo 配置

登录页和认证壳共用 `BrandLogo.vue`，通过 `src/config/brand.js` 消费以下五项配置。组件按照图片
自然比例 contain 显示，支持左/中/右对齐，并用 ResizeObserver 更新布局。光晕使用已有主题 token：
日间模式隐藏、夜间模式显示，不修改全局主题。

| 配置项 | 支持值与回退 |
| --- | --- |
| `VITE_BRAND_LOGO_FILE` | 已打包 `src/assets/brand/*` 中的文件名，默认 `demo-organization-logo.svg`，去除首尾空白。缺失、不存在的文件及非法路径/URL 回退中性 demo SVG；仅解析本地已打包资产。 |
| `VITE_BRAND_LOGO_ALIGN` | `left`、`center`、`right`，默认 `center`。空白与大小写规范化，非法值使用默认值。 |
| `VITE_BRAND_GLOW_LEFT` | 左段：`light`、`high-light`、`accent`、`none`，默认 `light`。 |
| `VITE_BRAND_GLOW_CENTER` | 中段：相同四种模式，默认 `accent`。 |
| `VITE_BRAND_GLOW_RIGHT` | 右段：相同四种模式，默认 `accent`。 |

光晕值规范化空白与大小写，兼容历史拼写 `hight-light`，等价于 `high-light`。`light` 为白色光晕，
`high-light` 为更强白色光晕，`accent` 使用主题强调色，`none` 为透明；三个区域独立配置。
图片 alt 使用当前语言的 `common.systemTitle`。公共回退图只有通用 demo 标识，不含客户 Logo。

使用项目 Logo 时，将经审核资产放入 `src/assets/brand/`，填写文件名后重启 dev 或重新构建 dist。
带路径分隔符、穿越或 URL 的值会被拒绝；只把图片复制到 `dist` 不会注册到源码 glob。实际品牌
配置值原样保留，如果当前 Core 中没有对应文件，则按设计显示 demo。公开 example 和独立 Dockerfile
ARG/ENV 使用中性图片、center 对齐和 light/accent/accent 光晕默认值。Docker dev 未配置这五项时
使用相同源码默认值；正式 Nginx 继续读取宿主机预构建 dist。

### 旧角色配置历史记录

以下是 Owner 提供的仅含 pageId 的旧 JSON 对象，从实际 env 注释移入文档。它们仅为历史参考，
**当前应用不读取这些记录**；活动配置仍只使用两个新数组。早期模块测试曾按当时启用的页面取交集。下方历史 20/14 对象保持不变；ARCH-TASK-001 退出旧 dashboard 和卷材实绩 pageId，切换时应按当前 registry 复核活动授权。不要把旧对象恢复为活动旧变量，也不要未经模块
可用性核对就把不支持的授权复制到可运行项目配置。

宿主机开发 / 正式构建（`.env`）历史：

```json
{
  "supervisor": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "monitor.temperature",
    "monitor.energy",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "auxiliary.stop",
    "auxiliary.shift",
    "auxiliary.price",
    "maintenance.log",
    "quality.list",
    "quality.control",
    "quality.spc",
    "system.user"
  ],
  "operator": [
    "dashboard.home",
    "plan.list",
    "performance.list",
    "performance.split",
    "performance.print",
    "performance.quality",
    "performance.efficiency",
    "quality.list",
    "quality.control",
    "quality.spc",
    "equipment.production-parameters",
    "equipment.drive",
    "equipment.temperature",
    "maintenance.log"
  ]
}
```

Docker 开发（`.env.docker.dev`）历史：

```json
{}
```

## 模块手册

创建模块前先阅读 [src/app/README.zh-CN.md](src/app/README.zh-CN.md)。其中说明最小 manifest、API facade、mock、locale、路由和权限/菜单边界。

## 验证

源码检查使用 Node contract matrix 与 pnpm build（含 prebuild manifest 校验）。新增/删除模块需要 dev 重启或生产重建。这些检查不启动 Docker、不连接 backend 真实数据库、不访问 PLC，也不发布版本。

已批准的 `ARCH-DOCKER-001` frontend 镜像使用固定 Node/pnpm lockfile 构建阶段，并把 dist 复制进 Nginx
runtime。runtime 不挂载源码或 `node_modules`，`/api/v1` 反向代理到 Compose 的 `backend` 服务；它只是
可丢弃的 MySQL smoke 表面，不是生产发布产物。

## 预构建 dist 部署

部署目录的 [`docker-compose.prod.yml`](../deployment/python-javascript/docker-compose.prod.yml) 使用固定版本 Nginx 和本目录现有 `nginx.conf`，把 `dist` 只读挂载到 `/usr/share/nginx/html/current`。启动前使用已提交的 pnpm 锁文件构建；缺少 `dist/index.html` 会明确启动失败。交付命令使用 `/api/v1`，显式关闭 mock 和演示账号。独立前端 Dockerfile 即使收到值为 `true` 的构建参数，也沿用生产构建的演示账号剔除规则。prod 使用宿主机构建的 dist。详见[部署准备](../deployment/README.zh-CN.md#单机部署)。


## 业务观测来源选择

设备状态四页按设备范围读取最新快照并显示配置的卡片；温度、传动和清洗监控从单独留存的过程样本
显示配置的曲线；能耗样本独立于任务。管理员配置稳定指标键、名称、卡片和曲线。缺测保持缺测和曲线
断点，真实的 0 正常显示。当前页面不使用 URL 的 `dataSource=legacy|http` 切换或默认读取 legacy 数据；
既有历史合同和原能耗统计继续遵循各自已说明的边界。

来源无关的 [v2 机器合同](../../contracts/published/http-api/equipment-observation-v2/README.zh-CN.md)
规定 SMA、第三方及其他程序经授权的 HTTP 上报；它不代表某个 SMA 或 PLC 已完成接入。配置、显示、
历史留存及访问权限参见 [r10 使用说明](../../docs/equipment-status-process-monitoring.zh-CN.md#r10-guide)。

[计划与实绩候选](../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)按当前字段配置读取，沿用列表路径、上海业务时间和本机列宽。管理员从计划管理和实绩管理各自侧栏的「本地字段管理」进入独立页面（`/plan/local-fields` 和 `/performance/local-fields`）；计划管理与实绩管理侧栏的共享字段管理入口进入同一个独立页面，使用同一份共享配置。没有同号计划时，实绩详情可进入普通计划创建。

操作步骤与接口模拟见[计划与实绩交互手册](../docs/generic-plan-performance-guide.zh-CN.md)；管理员也可参阅[字段设置简要说明](FIELD_SETTINGS_GUIDE.zh-CN.md)。

## 质量管理

质量列表展示结构化任务结果。有权限的用户可按任务号新增一条结果，并编辑允许人工录入的字段。用户访问遵循现有页面权限。旧检验链接经质量列表权限校验后进入质量列表，隐藏的 `quality.control` 页面标识兼容已有授权列表。管理员通过本地字段管理配置质量字段，两个列表使用公共的本机列宽偏好。[质量 HTTP 合同](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)

管理员在「能耗管理 → 配置管理 → 写入登记」通过现有登录会话维护来源标识、名称和启用状态。表计指标保留独立选项。[能耗写入合同](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md)

「能耗管理 → 配置管理」默认展示采样组配置，随后按表计管理、表计指标配置、曲线设置、写入登记、单价项目配置排列。新建表计指标及曲线引用时，可选择适用的启用采样组。

管理员在「能耗管理 → 配置管理 → 曲线设置」为一块表计及其一个采样组配置一张图。「能耗统计」支持按已保存曲线组或按表计查询。选组时，汇总取第一条启用曲线。[能耗曲线组](../../contracts/published/http-api/energy-curve-groups-v1/README.zh-CN.md)

筛选留空时，「能耗统计」按可读范围内最近的采集时刻定位表计和采样组，并显示该组最近最多 20 条采样。曲线卡头显示实际表计，悬停读数标签可查看采集时间和时段用量，点击可固定详情。自动刷新默认关闭，开启后每五秒刷新最近采样，查询固定历史区间时暂停。

「维保管理」归属停机实绩、故障日志、保养日志和管理员专用字段管理。停机仍使用 `/auxiliary/stop` 直链和 `auxiliary.stop` 页面授权。故障日志页面授权为 `maintenance.fault`。班组管理仍归辅助管理。
