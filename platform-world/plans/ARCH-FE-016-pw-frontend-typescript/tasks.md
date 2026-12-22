Task ID: ARCH-FE-016
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: QA2 返工已整合，第 6 节 r1 候选交新的 fresh-context Verification 独立复验

# PW TypeScript 前端开发交接

## 1. 范围与工作树

按 [r1 批准记录](spec.md)实施。Development 由 ts_dev 汇总，ts_business 负责计划、实绩、质量、系统和维保，ts_operations 负责其余业务及初版设备类型，ts_dev 接手设备、公共层和全量集成。交付在现有工作树，未提交。JS 基线提交 `73643694d1ea3593cb93cd471f38ada4eb8f2008`，JS tree `7ba7ffc4893e3e9d1faf9ac6a4f2c4269d8243a2`，开发前后该目录均无 Git 差异。

- [工程](../../frontend-typescript/README.zh-CN.md)包含原预留 README 双语替换及新增 293 个文件。完整文件清单从该目录执行 `git ls-files -co --exclude-standard .` 可复核。[源码索引](../../frontend-typescript/CODE_INDEX.md)覆盖入口、配置、脚本、模块、测试和部署示例。另改仓库与 PW 的中英文 README、仓库 CODE_INDEX 中 TS 占位行，以及本文件。上层索引原本有其他并行改动，只交接 TS 相关文本。
- 295 个正式工程文件按相对路径字典序，对路径 UTF-8、NUL、文件 SHA-256 二进制摘要连续拼接后求 SHA-256，得到 `4f7e982fc164d9fdb505a3ccfe490bbef82084b2b584d930730a2e561f6731a6`。验收期可用下述 audit.py 复算。无依赖树、个人配置、构建输出或符号链接计入该清单。
- JS 的 src 内 97 个 Vue 全量保留，脚本使用 TypeScript。89 个 JS 和 4 个运行时 MJS 同相对位置改用 TS，2 个源内 Node 测试保留 MJS。其余 src 文件同路径保留。整个工程共 107 个 TS 文件（含 Vite、全局声明及模块类型），无运行时 JS/MJS、整页 any 或 TS 忽略指令。工具与 Node 测试使用 MJS。严格模板检查、Vue 全局组件与图标声明、请求解包类型、Pinia 身份、路由、字段、图表和表单类型随工程提供。
- 保持原 11 个候选业务模块和 2 个关闭模块。打印、拆合、效率和旧关联组件没有额外暴露为页面。旧 JS 中无入口引用的 PlanFormDialog 和 PerformancePlanLinkDialog 存在已失效 API 导入，TS 改为必填回调，只有未来显式提供旧接口才能挂载。顶栏及公共日期、打印时间按仓库上海业务时区处理，不随客户端时区变化。
- `vite.config.ts` 使用 TS 语法树识别需移除的 Mock 导入并扫描构建模块。TS 配置标记 `allowJs` 仅供导入 Node 检查脚本，运行时源独立盘点。独立 Dockerfile、Nginx 及忽略文件已静态核对入口、TS 配置、SPA 回退和 API 代理。未进行容器构建或切换现有入口。

## 2. 开发自检

macOS，Node 22.19.0、pnpm 11.11.0。以下从 `platform-world/frontend-typescript` 执行，`L=../../.local/ARCH-FE-016`。隔离副本位于 `$L/clean`，没有名为 frontend-javascript 的兄弟目录，配置由自身 .env.example 生成。最终副本使用 rsync 核对内容，排除 node_modules、dist 和临时 .env 后无差异。原 JS 对照使用 Git 树导出到 `$L/js`，未读 JS 本地配置。

| 验收 | 实际命令与结果 |
| --- | --- |
| AC01 | 干净副本内 `pnpm install --frozen-lockfile --offline`、`pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm typecheck`、`pnpm test:modules`、`pnpm build` 均退出 0。两个 mode 的 supervisor/operator 均为 0。开发隔离正例用 `pnpm dev --host 127.0.0.1 --port 15816 --strictPort`，Chrome 访问后结束专属进程。测试日志 results。末次仅清理行尾空白后 `bash "$L/rebuild"` 重跑模块、角色、测试、构建及排班启用构建，日志 release-tests、release-build、release-enabled.log。 |
| AC02 | `bash "$L/negative"` 退出 0。在副本临时 Vue 注入 `detail(42)` 和向 PwPagination 的 total 传字符串，vue-tsc 非零，分别 TS2345、TS2322。移出探针后再次 vue-tsc 退出 0。正式工程 `pnpm --config.verify-deps-before-run=false typecheck` 退出 0。 |
| AC03 | JS 与 TS 的 loadRegistry 结果整体序列化后深比较一致，含模块列表、禁用状态、路由、pageId、导航顺序、元数据和双语消息。原 16 个 tests/module-registry 文件、tests/maintenance-log 和源内 businessDataSource、performance-presentation 均保持测试对应。Vue setup 源通过 tests/typescript.mjs 去除类型后注入依赖，新增模拟 DOM 节点、错误依赖及 TS 语法断言。原 152 项，加 3 个打印及旧路由边界、1 个 auth 与 1 个时区测试，合计 157 通过，0 跳过，0 失败。 |
| AC04 | `node "$L/business/api.cjs"`、`node "$L/ops/check-api.cjs"` 均退出 0。按 API 函数加载 JS 和 TS 正式逻辑并替代 HTTP 客户端，比对路径、方法、参数、请求体、配置、成功和拒绝。前者计划 8、实绩 5、质量 8、用户 6、维保 20，各成功和 401 共 94 组。后者采集 4、能耗 7、监控 3、设备 3、排班 4、维保 4，各成功和 409 共 50 组，维保有重叠。旧班次入口委托排班。tests/auth.test.mjs 用无监听 Vite 加载真实认证门面，Axios 内存适配器覆盖登录、身份、刷新令牌、退出、401 和 403。动态字段、失败保留、打印转义、图表、时间及分页还见模块测试。 |
| AC05 | 下表记录隔离静态构建走查。无真实写入。全路由和对照截图保留至验收。 |
| AC06 | `VITE_FRONTEND_MOCK_ENABLED=true pnpm exec vite build --outDir ../mock`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=true pnpm exec vite build --outDir ../demo-prod`、`VITE_SCHEDULING_ADOPTED=true pnpm exec vite build --outDir ../enabled` 均退出 0。生产日志显示排除 4 个可达门面的诊断导入。完整 dist、排班和演示生产构建均不含示例密码、令牌、模拟用户生成标记，环境变量键及合法 locale 保留。仅 Mock 正对照含 FRONTEND_MOCK_ONLY 与模拟令牌。隔离 dev 开启演示且关闭 Mock，2 个示例按钮可见且触发真实分支，由浏览器拦截为 401，`bash "$L/dev-positive"` 退出 0，结束 dev 子进程时 pnpm 显示预期终止消息。 |
| AC07 | `python3 "$L/audit.py"` 校验全部源码去向、文件摘要、标记、文档链接与产物，退出 0。`git diff --check -- . ../README.md ../README.zh-CN.md ../../README.md ../../README.zh-CN.md ../../CODE_INDEX.md` 退出 0。交接文件与上层变更链接另行按路径核对。 |

开发中遇到离线缓存路径、下载失败及 core-js 构建提示。切换至宿主已有 pnpm store，显式关闭 core-js 非必需 postinstall 后完成独立锁定安装，未修改全局配置。隔离 JS 基线初装因既有 core-js 提示退出 1，已安装的基线依赖可用，直接执行其 Vite 构建退出 0。首次类型检查、Vue 模板编译和 Node 脚本注入不兼容已按真实类型、SFC 语法与测试运行层逐项修正。测试中未知路径的 Vue Router 拒绝警告为原负例。生产构建保留 Vite 大块提示，主块约 1.29 MB、图表约 679 kB，未进行打包策略改造。

## 3. 浏览器复验

使用外部 Playwright 和本机 Chrome，不为项目安装浏览器依赖。运行 `bash "$L/release-browser"`，脚本使用本机现有 Playwright 位置，其他机器可将 PW_LIB 指向其外部 Playwright。scan.cjs 直接从构建目录送出资源，文档深链回退 index.html，拒绝外部请求，以 business.cjs 和 ops.cjs 拦截 API，注入合成管理员及业务数据。中文浅色 1440×930 逐路由重载。下表记录 URL、落点、请求数、表格行和 Canvas 数（行数包括表头测量行，卡片不计为表格）。全部请求均有夹具匹配，无浏览器异常、控制台错误、警告或页面级横向溢出。质量旧详情按 JS 行为跳回列表。

| 访问 | 最终路径 | HTTP | 行 | Canvas |
| --- | --- | ---: | ---: | ---: |
| /plan/list | /plan/list | 5 | 2 | 0 |
| /plan/local-fields | /plan/local-fields | 2 | 2 | 0 |
| /plan/shared-fields | /plan/shared-fields | 2 | 2 | 0 |
| /performance/list | /performance/list | 3 | 2 | 0 |
| /performance/local-fields | /performance/local-fields | 2 | 2 | 0 |
| /performance/shared-fields | /performance/shared-fields | 2 | 2 | 0 |
| /monitor/temperature | /monitor/temperature | 4 | 0 | 1 |
| /monitor/drive | /monitor/drive | 4 | 0 | 1 |
| /monitor/cleaning | /monitor/cleaning | 4 | 0 | 1 |
| /monitor/observations/admin | /monitor/observations/admin | 3 | 2 | 0 |
| /monitor/observations/data | /monitor/observations/data | 4 | 2 | 0 |
| /equipment/production-parameters | /equipment/production-parameters | 4 | 0 | 0 |
| /equipment/drive | /equipment/drive | 4 | 0 | 0 |
| /equipment/temperature | /equipment/temperature | 4 | 0 | 0 |
| /equipment/cleaning | /equipment/cleaning | 4 | 0 | 0 |
| /equipment/observations/admin | /equipment/observations/admin | 3 | 2 | 0 |
| /equipment/observations/data | /equipment/observations/data | 4 | 2 | 0 |
| /monitor/consumption | /monitor/consumption | 6 | 0 | 1 |
| /auxiliary/price | /auxiliary/price | 4 | 2 | 0 |
| /energy/observations/data | /energy/observations/data | 4 | 2 | 0 |
| /energy/observations/admin | /energy/observations/admin | 2 | 2 | 0 |
| /auxiliary/shift | /scheduling/calendar | 3 | 6 | 0 |
| /scheduling/calendar | /scheduling/calendar | 3 | 6 | 0 |
| /scheduling/records | /scheduling/records | 3 | 2 | 0 |
| /scheduling/config | /scheduling/config | 3 | 2 | 0 |
| /scheduling | /scheduling/calendar | 3 | 6 | 0 |
| /quality/list | /quality/list | 2 | 2 | 0 |
| /quality/local-fields | /quality/local-fields | 2 | 2 | 0 |
| /quality/spc | /quality/spc | 3 | 15 | 3 |
| /quality/control/1 | /quality/list | 2 | 2 | 0 |
| /auxiliary/stop | /auxiliary/stop | 2 | 2 | 0 |
| /maintenance/faults | /maintenance/faults | 2 | 2 | 0 |
| /maintenance/log | /maintenance/log | 2 | 2 | 0 |
| /maintenance/fields | /maintenance/fields | 2 | 2 | 0 |
| /maintenance/types | /maintenance/types | 2 | 2 | 0 |
| /acquisition-data/realtime | /acquisition-data/realtime | 3 | 2 | 0 |
| /acquisition-data/history | /acquisition-data/history | 3 | 2 | 0 |
| /acquisition-data/sources | /acquisition-data/sources | 2 | 2 | 0 |
| /system/user | /system/user | 2 | 2 | 0 |

`bash "$L/rebuild" && bash "$L/release-browser"` 和 `node "$L/release-evidence.mjs"` 均退出 0。详见 release-scan/routes.json、release-scan.log 及截图。排班关闭时，直接访问日历回到计划列表，未发排班请求；旧班次书签显示拒绝提示，退出返回登录。两版均切换为英文深色，计划编辑输入合成备注，模拟保存 403，检查草稿保留后重试成功。无授权操作员直达用户管理返回登录。390×844 与 768×850 的对比证据在 release-collapsed、release-js-collapsed。390px 保持 236px 侧栏时两版内容仅 130px，手动收起后内容及动画完成的弹窗均为 366px。此既有限制原样保留。两边均使用 America/Los_Angeles 浏览器上下文，JS 顶栏跟随本机，TS 顶栏按上海时间显示；计划记录按上海时间显示。无真实打印、真实用户登录、全量业务操作或后端持久化证明。

## 4. 入口、限制与资源

- 正式 TS 工程的开发预览 [5191](http://127.0.0.1:5191/login) 保持运行。启动使用进程变量设置 `VITE_SUPERVISOR_PAGE_ACCESS_JSON=[]`、`VITE_OPERATOR_PAGE_ACCESS_JSON=[]`，关闭演示和 Mock，代理 `http://127.0.0.1:8000`。命令 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`，没有复制真实 .env。检查全部页面需要有权限的管理员账号，非管理员按示例无页面，排班默认关闭。协调者只读核对 5191 的 / 与 /login 为 HTTP 200，两端未携带凭据的 GET /api/v1/auth/me 均为 HTTP 401。未触及 JS、Python、C#、真实库或部署配置。
- 正式 TS 目录已整合，完整锁定安装和构建在隔离副本验证。正式目录依赖被开发预览使用，不是源码交付项。开关构建、错误注入、合成账户、临时脚本、JS/TS 对照副本、截图、日志及通知状态仅位于根 `.local/ARCH-FE-016/`，保留供独立验证与 Owner 验收，之后由协调者按依赖关系定向清退。隔离浏览器和 15816 已退出，5191 保留至验收，5190、8000 是原有用户服务。未创建 Docker 资源、分支或 worktree。未授权发布、切站或真实数据库操作。

## 5. QA1 退回后的 r1 返工

2026-12-22，按[首次独立验证失败记录](checklist.md)继续执行同一批准范围。第 1 至 4 节为首轮交接，首轮候选和 QA1 目录保持原样。以下记录取代首轮候选作为本次开发交接对象。正式工作树未提交，HEAD 和 JS tree 与第 1 节相同，JS 无 Git 差异。根及 PW 层入口本轮无新增实现改动。

- F-R1-QA1-001。ts_business 处理计划、实绩、质量、系统、维保的接口和模型，ts_operations 处理采集、能源、设备、过程、排班，并适配能源、排班视图及两个能源测试中的泛型调用匹配。补足分页、筛选、字段配置、写入和响应类型，按记录种类区分维保正文。ts_dev 适配其余 Vue 调用方，检查任务缓存的分页、排序及状态，维保提交前用类型守卫核对动态键，设备和过程配置按表单种类构造提交数据，用户新增显式包含用户名、密码和姓名。
- F-R1-QA1-002。ts_dev 将原 19 处仅列名称的事件定义改为带参数元组的签名，连同原有按钮共 20 处。覆盖分页、排班字段和保存、拆合与分配、打印、弹窗等。排班 [FieldValues](../../frontend-typescript/src/app/scheduling/views/FieldValues.vue) 使用 Values 和字符串错误字典，发出更新前检查动态值。补充来源选择、表格、样式、翻译函数和路由元数据类型。生产 tsconfig 与构建前检查保持不变。
- 相对首轮副本，工程内 85 个文件更新，新增 [负例测试](../../frontend-typescript/tests/type-contract.test.mjs)、[模板](../../frontend-typescript/tests/type-contract/invalid.vue)、[独立编译配置](../../frontend-typescript/tests/type-contract/tsconfig.json)。合计变更 41 TS、40 Vue（含 1 个反例模板）、3 MJS、1 JSON、双语 README 和 CODE_INDEX。逐项相对路径在 `$R/changed`。正式 src 仍为原 97 个 Vue，测试模板在 tests 下。工程外只追加本交接记录并更新交接指向。
- 按首轮算法，正式目录和新独立副本均为 298 项，SHA-256 均为 `3bc96ae241d6f7baf7ec99b0d8f24bf8caafefb00f2bc6c296fa50e46e842485`。原 295 项复算仍为第 1 节摘要。以下命令工作目录是正式 TS 根，L 仍是仓库根下 .local/ARCH-FE-016 的绝对路径，R 为 `$L/rework`。新副本只按 git 清单复制，再将自身 .env.example 复制为自身 .env。

### 返工自检

1. `node --test tests/type-contract.test.mjs` 退出 0。新测试加载工程自身 vue-tsc，在生产配置基础上额外编译反例。19 行分别得到 TS2322，编译进程预期退出 2，逐行断言且拒绝额外诊断。覆盖 QA1 中计划三个查询字段、采集历史两个字段、重置密码、设备三项、维保周期、分页回调、排班嵌套值和数字错误，以及原合规对照的优先级与总数。另查用户启用状态、故障状态、分页 change 和排班更新监听器。编译反例无网络或业务调用。中间联调时曾因仍有能源视图错误而使新增测试失败，修正后完整重跑。
2. `bash "$R/copy"`、`PNPM_CONFIG_STORE_DIR="$HOME/Library/pnpm/store" bash "$R/accept"` 均为 0。新副本离线冻结安装，pnpm check:modules、check:access 两模式、typecheck、test:modules、build 均退出 0。角色配置两模式均为 0 项，158/158 测试通过，无跳过。另将排班、Mock、演示分别单独开启执行 vite build，均退出 0。默认构建仍提示 1291.79 kB 主块和 678.64 kB ECharts 块。详见 `$R/results`。
3. 正式目录运行 `node "$L/business/api.cjs"` 和 `node "$L/ops/check-api.cjs"` 均为 0。复跑第 2 节的 94 组成功与 401、50 组成功与 409 前端请求对照，覆盖维保交叠项，未访问真实接口。
4. `python3 "$R/audit.py"` 退出 0。源码对应、禁用标记、文档链接、摘要和产物扫描通过。默认、排班、演示、Mock 四次构建分别 2888690、2888704、2888644、2893894 字节。仅 Mock 产物命中诊断实现样例标记，无固定演示密码。`git ls-files -co --exclude-standard -z . | rsync -rcni --from0 --files-from=- ./ "$R/clean/"` 退出 0，无差异。
5. `bash "$R/release-browser"`、`node "$R/release-evidence.mjs"`、`bash "$R/dev-positive"` 分别退出 0。JS 和 TS 注册信息及消息深比较通过。按第 3 节同一顺序重跑 39 条路由并逐条校验路径，全部落点符合表中记录，未匹配请求、页面错误、警告与全页横向溢出均为 0。排班关闭、退出、计划模拟拒绝与重试、受限用户、英文深色和折叠侧栏对照通过。两版对照日志一致，390 宽主卡从 130 到 366，弹窗 366。临时 15816 单开演示时命中拦截的登录请求并收到 401，关闭子进程时 pnpm 输出终止提示。证据见 `$R/release-scan/routes.json`、`$R/evidence.log`、`$R/release-collapsed`、`$R/release-js-collapsed`、`$R/off.log`、`$R/dev-positive.log`。
6. 重跑第 2 节 git diff --check 与交接文档本地链接核对，退出 0。本次开发自检结束，交新的 fresh-context Verification 复核上述 r1 返工候选及两项 QA1 发现。原 QA1 判定保留，待独立复验及 Human Owner 验收。

### 返工资源

正式树与验证副本逐文件一致。[5191 预览](http://127.0.0.1:5191/login)保持第 4 节设置，已确认仍在监听，使用有权限账号。仍未执行真实登录、持久化、打印、部署、容器、C# 联调或全部业务操作。返工浏览器与 15816 已停止。保留 `.local/ARCH-FE-016/rework/` 中的独立副本、探针、构建、截图和日志，以及首轮开发、QA1 证据和正式工程依赖。复验及最终验收后由协调者按第 4 节清退本任务临时资源，保护既有 5190 和 8000。

## 6. QA2 退回后的 r1 返工

2026-12-22，按[QA2 问题 F-R1-QA2-001](checklist.md)继续同一批准范围，保留前两轮交接及独立验证原文。以下为本轮交接对象。HEAD、JS tree 仍同第 1 节，JS 无差异，交付位于正式工作树，未提交。L 同前，S 为 `$L/rework2`，Q 为 `$L/qa2`。正式树 299 项按首轮算法得到 `3634d8c8b4181d6b4fd44a3995898c0c020b8d4dab4e584653f5707e27b677d0`，与 S/clean 一致。前一轮副本仍为第 5 节的 298 项和原摘要。

- 本轮仅改 [设备类型](../../frontend-typescript/src/app/equipment/types.ts)、[设备接口](../../frontend-typescript/src/app/equipment/api/observations.ts)、[设备管理表单](../../frontend-typescript/src/app/equipment/views/observations/admin.vue)，新增 [设备保存回归](../../frontend-typescript/tests/equipment-editor.test.mjs)，另更新本交接。采样组及卡片 sortOrder、槽位 slotNo 在草稿和请求里可为数字或显式 null，成功响应仍要求数字。清空控件提交 null，保留原有请求层的拒绝提示。缺失结构字段的保护分支使用现有 i18n 错误提示。未放松编译器、其他 API 和第一轮负例。
- 对照第 5 节变更的 Vue 保存分支，检查维保记录的错误条、能源配置的错误摘要、排班配置和记录的校验与失败提示、拆合操作的分配校验和错误反馈。未发现本轮范围内另外可重现的清空后无反馈返回。此项为源码核查，不代表逐控件浏览器测试。
- 正式工程 `node --test tests/equipment-editor.test.mjs` 5/5，`node_modules/.bin/vue-tsc --noEmit --pretty false`、`pnpm --config.verify-deps-before-run=false test:modules` 均退出 0，163 项通过。新增用例运行真实 Vue 保存分支，逐项断言 API 422 拒绝透传、原草稿保留、改值重试的完整正文及成功关闭。第 5 节两个模拟 API 脚本复跑均退出 0，94 与 50 组请求对照一致。
- `bash "$S/copy"`、`PNPM_CONFIG_STORE_DIR="$HOME/Library/pnpm/store" bash "$S/accept"` 均退出 0。独立冻结离线安装、自身示例配置、模块与两种角色模式检查、严格类型、163/163 测试、pnpm build 及排班、Mock、演示单开构建通过，见 S/results。正式树额外执行 Vite 构建，未给角色数组时按预期拒绝，只给空数组时构建成功但与全示例的资源哈希不同。使用 `set -a; source ./.env.example; set +a` 加载完整示例再运行 `node_modules/.bin/vite build --outDir "$S/example-dist"` 和 `diff -qr "$S/example-dist" "$S/clean/dist"` 均为 0。未读取真实配置。主块和图表体积提示仍在。
- `bash "$S/editor-check"` 以隔离 Chrome 分别对 S/clean/dist 和 L/js/dist 运行未修改的 Q/editor.cjs、Q/add.cjs、Q/new.cjs。前两种脚本四个进程均退出 0。旧 new.cjs 在两版均因下拉动画超时退出 1，改用 QA2 已等待可见选项的 add.cjs 覆盖完整新增流程。日志、截图和各进程状态均位于 S 的 js-、ts- 前缀文件和目录中，QA2 原目录未修改。
- `python3 "$S/check-editors.py"` 退出 0。对照实际请求方法、路径、全部正文及可见消息，忽略成功后读请求的返回时序。采样组、卡片各新增和编辑一次，槽位新增一次。五次清空保存都发出带有显式 null 的 POST 或 PATCH，模拟 422 后页面显示服务返回的错误且弹窗仍在。只把数字改为 2，十次 JS/TS 重试均保留其余字段，模拟成功后关闭。证据为 S/{js,ts}-{editor,add}.log。使用内存夹具，无真实业务写入。
- `bash "$S/release-browser"`、`node "$S/release-evidence.mjs"`、`bash "$S/dev-positive"`、`python3 "$S/audit.py"` 均为 0。第 3 节所列 39 条路由按同一顺序全量直接刷新，落点、JS 注册信息与双语消息一致，无未匹配请求、异常、警告或全页横向溢出。开关、受限角色、403 草稿和重试、窄屏对照、演示登录拦截 401 通过。15816 退出时 pnpm 提示进程终止。默认、排班、演示和 Mock 产物分别为 2888976、2888990、2888974、2894180 字节，只有 Mock 包命中诊断标记。详见 S/release-scan/routes.json、S/evidence.log 和 S/dev-positive.log。
- 第 5 节的 git 路径清单 rsync 校验改用 S/clean，退出 0，无差异。第 2 节 git diff --check、任务本地链接核对均退出 0。开发自检完成，交新的 fresh-context Verification 独立复核本节候选。保留 QA1、QA2 结果，仍待独立验证和 Human Owner 最终验收。

### 本轮资源

正式工程已整合。[5191 登录](http://127.0.0.1:5191/login)仍按第 4 节条件监听，代理现有 8000。未使用真实账号、持久化数据或执行打印、容器、部署、C# 联调和全部业务动作。隔离浏览器和 15816 已停止。保留 `.local/ARCH-FE-016/rework2/` 的构建、依赖、副本、临时脚本和验证证据，连同之前各轮证据及正式预览依赖，待验收和证据持久化后由协调者定向清退，保护既有 5190、8000。
