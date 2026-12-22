Task ID: ARCH-FE-016
Revision: r1
Status: qa_failed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA2 已关闭 QA1 两项类型问题，退回 Development 处理 F-R1-QA2-001，待 r1 重新交接及新 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# ARCH-FE-016 r1 独立验证

## QA1 结论与对象

2026-12-22 上海时间，fresh-context Verification 依据[已批准的 r1](spec.md)和[开发交接](tasks.md)复验。**qa_failed**。AC02 的实质类型覆盖不满足 R2。多项有确定字段的请求、动态表单及分页事件可传入明显错误类型而通过构建前的类型检查。下列反例仅供编译，没有发出这些请求。无环境 blocker，Human Owner 尚未最终验收。

- 正式工作树为 [PW TypeScript 工程](../../frontend-typescript/README.zh-CN.md)，交付已整合，未提交。HEAD 为 `73643694d1ea3593cb93cd471f38ada4eb8f2008`，JS tree 为 `7ba7ffc4893e3e9d1faf9ac6a4f2c4269d8243a2`，JS 无本地差异。已检查 Git diff、未跟踪文件、根及 PW README 双语入口和根 CODE_INDEX 的 TS 行。其他工作树差异未纳入本候选，未改动。
- 在 TS 根目录对 `git ls-files -co --exclude-standard .` 的 295 个相对路径用 Python `sorted(map(pathlib.Path, paths))` 按路径分段排序。逐项拼接路径 UTF-8、NUL、文件 SHA-256 二进制摘要后计算 SHA-256，复算为 `4f7e982fc164d9fdb505a3ccfe490bbef82084b2b584d930730a2e561f6731a6`。按清单从正式树新建独立副本，未复制依赖或本地配置。复验结束逐项 cmp 一致。
- macOS arm64，Darwin 24.6.0，Node 22.19.0，pnpm 11.11.0，TypeScript 5.9.3，vue-tsc 2.2.12，Vite 5.4.21，本机 Chrome 与工程外 Playwright。以下 L 代表根 `.local/ARCH-FE-016` 的绝对路径，Q 为 `$L/qa`。独立安装、构建及探针工作目录为 `$Q/app`，无 JS 兄弟工程，`.env` 来自其自身示例。对照脚本在正式 TS 目录运行。

## AC02 失败复现

**F-R1-QA1-001　固定 API 字段未受约束。** [设备接口](../../frontend-typescript/src/app/equipment/api/observations.ts)第 13–35 行 11 项写入及[维保接口](../../frontend-typescript/src/app/maintenance/api/records.ts)第 10–21 行 4 项写入仅收 `object`。[用户重置密码](../../frontend-typescript/src/app/system/api/user.ts)第 127 行、计划与采集历史等查询收 `Record<string, unknown>` 后直接转发。对照 Python [设备 Metric 与 SlotPatch](../../backend-python/app/equipment_observation/schemas.py)、[维保日志](../../backend-python/app/maintenance/schemas/records.py)、[密码重置](../../backend-python/app/user/schemas/user_in.py)及[任务分页](../../backend-python/app/task/schemas/workflow.py)，这些字段已有确定类型。下列布尔值、数组和嵌套对象错误均未被检测。

**F-R1-QA1-002　组件事件与动态表单类型丢失。** [PwPagination](../../frontend-typescript/src/components/common/PwPagination.vue)第 28、35–47 行实际发送数字，声明只列事件名，允许父组件传只接受字符串的回调。20 处 defineEmits 中 19 处使用数组，需复核带负载的事件。[排班 FieldValues](../../frontend-typescript/src/app/scheduling/views/FieldValues.vue)第 28–37 行仅用 Object 接收 items、errors，直接发送未收窄的值，未落实[已有 Values 类型](../../frontend-typescript/src/app/scheduling/types.ts)。以下错误的监听器和动态值同样通过。

在隔离副本的 `src/QAQuery.vue` 放入以下内容运行 `pnpm typecheck`，**实际退出 0，无诊断**。较小的 `QAContract.vue` 仅验证设备、维保和组件时也退出 0。预期应拒绝各类错误。

```vue
<script setup lang="ts">
import {createMetric, updateBinding, updateLatest} from './app/equipment/api/observations'
import {createRecord} from './app/maintenance/api/records'
import PwPagination from './components/common/PwPagination.vue'
import FieldValues from './app/scheduling/views/FieldValues.vue'
import {list} from './app/plan/api'
import {resetUserPassword} from './app/system/api/user'
import {getHistory} from './app/acquisition-data/api'
list({page:'first', pageSize:[10], createdFrom:false})
getHistory({dbNumber:['bad'], page:{}})
resetUserPassword(1, {newPassword:false})
createMetric({metricKey: false})
updateBinding('latest', 'g', 1, {listOrder: ['bad']})
updateLatest('1', {remark: {nested:true}})
createRecord('maintenance-logs', {cycleDays: ['bad']})
const wrong = (page: string) => page.toUpperCase()
</script>
<template>
<PwPagination @current-change="wrong" />
<FieldValues :items="{weight:{bad:true}}" :errors="{weight: 42}" :fields="[]" prefix="" />
</template>
```

对照 `src/QAProbe.vue` 中 `upsert({taskNo:'QA', priority:'high'})` 和 `<PwPagination total="bad" />` 分别报 TS2322，退出 2。三个探针逐次移出 src 后再跑 `pnpm typecheck` 均退出 0。确认 strict、strictTemplates 和 src 全量 include 生效。移植盘点 97 Vue、89 JS 和 4 个运行时 MJS 对应 Vue TS 与 TS，2 个源内 Node 测试保留，工程共 107 TS。未发现业务目录排除、运行时借用 JS 工程、整页 any 或忽略指令。

返工请按 R2 为确定的请求字段、分页、表单和带参数的组件事件补足类型，开放输入在使用前收窄。重新交接候选摘要与负例结果，保留此轮失败记录。复验时同时检查负例确实逐项被拒绝和干净候选仍能正常构建。

## 其余验收结果

| 项目 | 独立命令、结果及证据 |
| --- | --- |
| AC01 通过 | 默认沙箱 store 离线缺包，访问宿主索引首次报 SQLite 错误。获准使用 `PNPM_CONFIG_STORE_DIR=$HOME/Library/pnpm/store` 后 `pnpm install --frozen-lockfile --offline` 退出 0，复用 112 包。依次跑 `pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build` 均为 0，两个角色两模式均 0 项授权。构建先跑模块和类型检查，生成懒加载资源。主块 1291.79 kB、ECharts 678.64 kB 有体积提示。独立 dev 和静态深链见下。 |
| AC03 通过 | `node "$L/release-evidence.mjs"` 退出 0，JS/TS Registry 序列化深比较一致，包含名称、路径、pageId、菜单顺序、禁用模块和消息。39 条一一同路径对应[交接逐页表](tasks.md#3-浏览器复验)。JS 基线副本运行 `node --test tests/module-registry/*.test.mjs tests/*.test.mjs src/utils/*.test.mjs src/app/performance/views/list/*.test.mjs` 为 152/152，TS 的 `pnpm test:modules` 为 157/157，均退出 0、无跳过。逐名比对原用例无缺失，16 个 module-registry、maintenance-log、businessDataSource、performance-presentation 同名对应，增加打印及旧入口 3、认证 1、上海时间 1。角色、默认页、隐藏路由与错误配置负例通过。两种语言各 2078 个已装配叶子键对称，活动源码正则提取的 681 个完整字面量 t/te 键均可解析。 |
| AC04 通过 | `node "$L/business/api.cjs"` 与 `node "$L/ops/check-api.cjs"` 均为 0。真实分支对照 JS 请求方法、地址、参数、正文及拒绝结果，47 项成功与 401、25 项成功与 409，维保有交叠。覆盖计划、实绩、质量、用户、维保、采集、能源价格及观测、过程、设备和排班。认证测试使用 Axios 内存适配器验证登录、身份、刷新、登出及 401/403。模块测试覆盖动态字段、打印转义、精度、时间、分页与失败反馈。浏览器计划保存 403 保留草稿后重试成功，无授权操作员直达用户页回登录。 |
| AC05 通过 | 沙箱中 Chrome 启动失败，获准使用独立无头浏览器重试。运行 `node "$L/scan.cjs" release-enabled qa/scan`、`node "$L/off.cjs" clean/dist qa/off`、`node "$L/extra.cjs" release-enabled qa/ts-compare` 和同脚本 `js/dist qa/js-compare` 均为 0。QA 副本 dist 与 clean/dist、QA enabled 与 release-enabled 分别 `diff -qr` 为 0。独立核验 qa/scan/routes.json 的 39 条路径、落点、请求与页面状态，详情如下。 |
| AC06 通过 | 分别只置 `VITE_SCHEDULING_ADOPTED=true`、`VITE_FRONTEND_MOCK_ENABLED=true`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true` 跑 `pnpm exec vite build --outDir ../enabled`、同命令 `../mock` 和 `../demo`，均为 0。逐字节扫描四套各 108 个产物。默认构建 2885180 字节，排除 4 个可达诊断门面，无固定演示密码、模拟用户、样例令牌及生成标记。仅 Mock 构建命中模拟用户、示例域名、诊断标记和两种样例令牌。配置键名及 locale 仍保留。用 dev-positive.cjs 将工作目录和端口替换为 qa/app、15826，运行 `pnpm dev --host 127.0.0.1 --port 15826 --strictPort`，只开演示时显示 2 项，登录确实发往拦截的 /api/v1/auth/login 并收到 401。验证脚本退出 0，关闭自建子进程产生 pnpm 终止提示。Dockerfile、忽略规则、Nginx SPA 与代理、示例和双语说明静态核对。 |
| AC07 通过 | `python3 "$L/audit.py"`、相关路径 `git diff --check` 及额外 Markdown 本地链接检查均为 0。交付清单、摘要、脚本、对照基线和预览条件可复核。沙箱外匿名 curl 检查 [5191 登录](http://127.0.0.1:5191/login) 为 200，5191 代理和 8000 直连的 GET /api/v1/auth/me 均为 401。预览需要有权账号，默认非管理员空授权，排班关闭。 |

### 浏览器覆盖和限制

合成管理员登录，拦截 HTTP 与静态文件，1440×930 中文浅色逐条刷新。按[逐页记录](tasks.md#3-浏览器复验)顺序，计划 3、实绩 3、过程 5、设备 6、能源 4、旧班次 1、排班 4、质量 4、维保 5、采集 3、系统 1 均通过。排班开启时旧班次与排班根进入日历，质量 control/1 按原行为进入质量列表。其余 36 条落点不变，未匹配夹具、异常、警告与页面横向溢出均为 0。排班关闭时日历回计划列表且无排班请求，旧班次提示拒绝，退出回登录。

另在 QA enabled 上沿用 scan 拦截器，逐页点击首行首个按钮并检查可见 dialog，计划、实绩、质量结果、保养日志、用户、采集历史、设备快照、过程样本、能源样本、排班记录和价格共 11 个弹窗均打开，无异常或未匹配请求。390×844 英文深色及 768 宽弹窗对照截图，JS/TS 在 390 宽展开侧栏时主卡仅 130 px，折叠后主卡与弹窗均 366 px，既有限制保留。未覆盖每一项业务操作、真实账号、真实打印、后台持久化、生产环境、C# 或 Docker 联调。未切换默认站点。

## 资源与交接

QA 独立 Chrome、15826 dev 已退出。保留 `.local/ARCH-FE-016/qa/` 的隔离源码、依赖、构建、探针、截图和日志，连同 `.local/ARCH-FE-016/` 中的开发证据供返工与复验。5191 预览及其正式工程依赖继续保留，5190、8000 为既有服务。待 Human Owner 最终验收、证据持久化及依赖确认后由协调者定向清退任务资源。未创建数据库、容器或 Git worktree。

## QA2 独立复验

2026-12-22 上海时间，新的 fresh-context Verification 复验 [r1](spec.md) 与[返工交接第 5 节](tasks.md#5-qa1-退回后的-r1-返工)。**qa_failed**。QA1 两项类型缺陷均关闭。设备状态配置的 5 个保存场景新增无反馈问题，AC04 和 AC05 未通过。无环境 blocker，退回 Development，Human Owner 尚未最终验收。

### 复验对象和环境

- 正式工作树已整合，未提交。HEAD、JS tree 与 QA1 一致，JS 无工作树差异。独立复算正式 TS 的 Git 已跟踪及未跟踪清单，按 QA1 的 pathlib.Path 排序和摘要算法，298 项 SHA-256 为 `3bc96ae241d6f7baf7ec99b0d8f24bf8caafefb00f2bc6c296fa50e46e842485`。与 QA1 副本差异 88 项，和返工清单完全相符。根、PW 双语 README 与根 CODE_INDEX 的 TS 入口已核对，未归并其他并行改动。
- 运行环境同 QA1。L 为仓库根 `.local/ARCH-FE-016` 的绝对路径，R 为 `$L/rework`，Q 为 `$L/qa2`。按正式 TS 的 `git ls-files -co --exclude-standard -z .` 清单以 rsync 复制到新建的 `$Q/app`，仅从自身 .env.example 生成 .env。无 JS 兄弟工程。复验完成后逐文件比较正式树、Q/app、R/clean，298 项一致。下列工程命令在 Q/app 运行，JS/TS 对照命令在正式 TS 目录运行。Chrome 由工程外 Playwright 驱动，PW_LIB 指向外部 playwright 包，所有浏览器业务请求由本地合成夹具拦截。

### F-R1-QA2-001　设备配置数字输入清空后保存无反馈

在[设备配置](../../frontend-typescript/src/app/equipment/views/observations/admin.vue)第 407–447 行，isGroup、isCard 要求 sortOrder 非空，isSlot 要求 slotNo 非空。输入框可以清空，保存按钮仍可用，但 save 中第 428、438、447 行直接返回。对照 [JS 基线](../../frontend-javascript/src/app/equipment/views/observations/admin.vue)第 405–430 行，原实现会调用接口并展示拒绝消息。Python [新增输入](../../backend-python/app/equipment_observation/schemas.py)要求上述数字，[组更新](../../backend-python/app/equipment_observation/services/configuration.py)第 75 行及[卡片更新](../../backend-python/app/equipment_observation/api/routes.py)第 635 行均拒绝显式 null。

1. 使用隔离管理员访问 `/equipment/observations/admin`。在采样组配置、卡片设置分别编辑首条或新增并填入键 new1、中文名「测试」、英文名 Test。清空「排序」，按 Tab，点「保存」。另在槽位设置新增，选择 latest，填组 qa，选择 t01，清空「槽位」后保存。
2. JS 四次组及卡片操作分别向 `/api/v1/equipment/metric-groups`、`/api/v1/equipment/card-configs` 发送 POST 或带 `/qa` 的 PATCH，正文含 `sortOrder: null`。新增槽位向 `/api/v1/equipment/metric-slot-bindings` 发送含 `slotNo: null` 的 POST。五次模拟 422 都有可见错误，弹窗和草稿保留。TS 五次均零写请求，等待 700 ms 后无消息、字段错误或告警，弹窗停留且用户不知道原因。两版将数字改成 2 后均发出对应写请求并在模拟成功后关闭。
3. 在正式 TS 目录运行 `node "$Q/editor.cjs" app/dist ts-edit`、`node "$Q/editor.cjs" ../js/dist js-edit`，新增用 `node "$Q/add.cjs" app/dist ts-add` 和 `node "$Q/add.cjs" ../js/dist js-add`。四个采集进程均退出 0，逐项比较同名日志和目录截图发现差异。首个新增探针 new.cjs 在两版均因下拉动画超时，add.cjs 等待动画结束并选取可见 t01 后完成。探针只在隔离页面模拟返回，不写真实后端。

返工时请保留严格类型与草稿，恢复上述错误反馈和纠正重试行为，覆盖五个反例与正常写入。按同一 r1 重新交接候选、证据与限制，交新的独立 Verification 复验。

### AC01–07 与原失败关闭证据

| 验收 | QA2 结果 |
| --- | --- |
| AC01 通过 | 沙箱内宿主 pnpm 缓存索引报 SQLite 错误，获准后以 `PNPM_CONFIG_STORE_DIR="$HOME/Library/pnpm/store" pnpm install --frozen-lockfile --offline` 复用 112 包。依次执行 `pnpm typecheck`、`pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build`，全部退出 0。两个角色两模式均空授权。构建先检查模块和类型，生成懒加载资源。主块 1291.79 kB 与图表 678.64 kB 有体积提示。开发启动及深链复验见下。 |
| AC02 通过 | 将 QA1 原始 QAQuery.vue、QAContract.vue、QAProbe.vue 一并放入 Q/app/src，`pnpm typecheck` 按预期退出 2，分别产生 13、7、2 个 TS2322，移出全部探针后退出 0。F-R1-QA1-001 的计划、历史、密码、设备、维保字段及 F-R1-QA1-002 的分页监听器、排班值与错误字典均拒绝原错误输入。20 处 defineEmits 均有参数元组，FieldValues 发送前收窄值。新增独立测试逐行检查 19 个非法调用。97 Vue、89 JS、4 个运行时 MJS 和 2 个 Node 测试的去向、107 TS、strict、strictTemplates、全量 include 及禁用模块均复核，未见业务排除、整页 any、忽略指令或运行时借用 JS 工程。 |
| AC03 通过 | `node "$R/release-evidence.mjs"` 和使用 QA2 浏览器记录的 `node "$Q/release-evidence.mjs"` 均退出 0。11 组 39 条路由、名称、pageId、菜单、顺序、启停与消息深比较一致，沿用[逐页对应表](tasks.md#3-浏览器复验)。两语言各 2078 叶子键对称，681 个完整字面量键可解析。JS 导出副本按 QA1 同一 node --test 命令退出 0，152/152。TS 158/158，无跳过，逐名对照原用例无丢失，原 19 组文件与 QA1 新增 5 项保留，再增类型反例 1 项。权限、默认入口、开关及配置负例通过。 |
| AC04 失败 | `node "$L/business/api.cjs"` 和 `node "$L/ops/check-api.cjs"` 均退出 0，47 项成功与 401、25 项成功与 409 的两版调用参数匹配，含维保交叠。认证适配器测试覆盖登录、身份、刷新、退出、401/403。动态字段、打印、时间、分页、图表、计划拒绝重试与角色拒绝通过。设备表单有 F-R1-QA2-001，单独调用 API 无法发现该回归。 |
| AC05 失败 | 沙箱 Chrome 启动受限，获准后运行 `node "$R/scan.cjs" "$Q/enabled" "$Q/release-scan"`、off.cjs 对 Q/app/dist、extra.cjs 对 Q/enabled 与 L/js/dist 均退出 0。1440×930 中文浅色 39 条直接刷新与落点均符合逐页表，首个计划页本次 3 请求，未匹配、错误、警告及全页横向溢出均 0。排班开时两个入口进日历，关闭时日历回计划且无排班请求，旧班次显示拒绝，质量 control/1 回列表。退出、受限角色、计划 403 保留草稿再成功、英文深色、390 与 768 宽对照通过，390 宽侧栏展开后主卡仅 130 px、收起后主卡和弹窗均 366 px 的既有限制保留。设备配置交互抽验失败，见上。 |
| AC06 通过 | 分别仅开启排班、Mock、演示，按返工命令 `pnpm exec vite build --outDir ../enabled`、同命令 ../mock、../demo-prod 均退出 0。四套各 108 文件，依次默认 2888690、排班 2888704、Mock 2893894、演示 2888688 字节。前三套与 R 逐字节一致，演示构建比 R 多 44 字节，替换 JS 引用哈希后差异集中在主块，未据此主张该对照产物逐字节相同。默认构建排除 4 个诊断门面，仅 Mock 命中样例令牌、模拟用户及生成标记，无固定演示密码。沙箱监听 EPERM 后获准运行 `node "$Q/dev-positive.cjs"`，以 `pnpm dev --host 127.0.0.1 --port 15836 --strictPort` 单开演示，2 项提示可见，登录命中拦截的真实分支 401。脚本退出 0，结束子进程时 pnpm 提示终止。示例、Dockerfile、忽略与 Nginx 模板静态核对。 |
| AC07 通过 | `python3 "$R/audit.py"`、交接相关路径 `git diff --check`、本地 Markdown 链接和副本比较均通过。匿名 curl 复核 [5191 登录](http://127.0.0.1:5191/login) 为 200，代理与 8000 直连 GET /api/v1/auth/me 均为 401。可打开登录页，真实业务需有权限账号，默认非管理员无页面，排班关闭。未验证全部动作、真实账号、打印、持久化、C#、容器或生产部署。 |

### QA2 资源与交接

QA2 无头浏览器、15836 临时 dev 已退出。保留 `.local/ARCH-FE-016/qa2/` 的独立源码、依赖、构建、对照脚本、日志和截图，连同原开发、QA1、返工证据及正式工程依赖供返工、复验和最终验收。5191 继续保留，5190 和 8000 均为既有服务。待 Human Owner 最终验收、证据持久化和依赖确认后由协调者定向清退。未创建数据库、容器、分支或 worktree。
