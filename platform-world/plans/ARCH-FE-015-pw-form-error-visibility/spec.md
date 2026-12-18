Task ID: ARCH-FE-015
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 r3 第 2 节和第 3 节，交协调者安排 Development 隔离实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW 已有可滚动保存表单的失败可见性与定位
Owner: Platform World JavaScript 前端
Acceptance Chain Reference: Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# PW 表单保存失败提示与定位 · r3

## 1. 正式复验阻塞与修订依据

55415 的界面效果已经 Human Owner 确认。r2 的 27 项改动已按原规格进入正式工作树，整合后检查的 HEAD 为 `91e0fd692dfa23f5585270d619714415dad4f328`。独立 Verification 通过 AC01–AC06，AC07 因交付构建仍含实际诊断 Mock 而失败（F02）。本修订解除 F02，批准与最终验收分别记录。既有 r2 规格、交接、独立证据及批准历史以原 bundle 为准。 [r2 规格 §3–5](evidence/r2/spec.md#3-r2-精确写入范围) · [正式整合交接](tasks.md#6-正式工作树整合与复验交接) · [正式独立复验](checklist.md#正式整合独立复验--qa_failed)

- 交付双关闭产物中，`callApi` 已编译为只执行真实回调，但主包仍有诊断认证固定令牌、样例用户和响应构造器，系统懒加载包仍有样例用户生成代码。同样证据见整合前的 `formal-smoke/baseline-dist`，也见已冻结的隔离 QA2 产物。正式 DEV 与 QA 构建的对应包字节一致。既有资源提供可检出正对照。`formal-smoke/base-build.log`、`integration/build-artifact-check.log` 和 `qa-formal/build.log` 是 `.local/ARCH-FE-015/` 下的历史路径。清退后的取证入口见[证据归档](evidence/README.md)。
- 认证、看板、质量、系统用户和字典、实绩各 facade 静态导入 Mock namespace，并把引用它的回调传入共享 `callApi`。最终产物虽选中真实分支，Mock 依赖仍有生成代码。以 `FRONTEND_MOCK_ACCESS_TOKEN`、`frontend_mock_admin`、`frontend_mock_user_` 等追踪实现及数据。实绩中英文 locale 也各含四个 `frontend_mock` 展示词条，属于把来源或状态值转成既有文案的字典，需保留并在产物命中中逐处归因。 [共享分流](../../frontend-javascript/src/api/mockMode.js#L10) · [认证接线](../../frontend-javascript/src/api/auth.js#L11) · [诊断认证](../../frontend-javascript/src/api/mock/auth.js#L15) · [系统样例用户](../../frontend-javascript/src/app/system/api/mock/user.js#L15) · [实绩英文词条](../../frontend-javascript/src/app/performance/locales/en-US.json#L70) · [实绩中文词条](../../frontend-javascript/src/app/performance/locales/zh-CN.json#L66)

## 2. 精确增量写入范围

唯一新增的源码许可为 `platform-world/frontend-javascript/vite.config.js` 的本地诊断 Mock 构建隔离。基线文件 SHA-256 为 `8e6ac3cffdb28a83604b2c55c7968ab65814382dd7fa04d519d6c156355eac6f`。r2 已整合的 27 个产品和测试路径作为 r3 的核对基线，r3 新补丁仅包含此配置路径。允许在 `.local/ARCH-FE-015/rev3/` 保存隔离源码、验证脚本、夹具、日志和产物。任务记录由对应角色接续。 [Vite 配置](../../frontend-javascript/vite.config.js)

1. 在标准 `pnpm build` 中，按现有 Vite 环境变量合并和优先级判定 Mock 开关。只有精确 `true` 保留诊断路径。其余值构建时仅切断当前 facade 通向本地诊断 Mock 实现的 imports，确保从入口及懒加载产物排除其实现、数据和仅其使用的诊断辅助代码。构建层按规范化的应用源码路径和 import 的归属定界，只处理下表所列静态 namespace 导入。记录导入覆盖，匹配出现歧义或出现新诊断入口仍进入产物时，明确阻断交接并回 PM 核对。
2. 保留项目已有 `callApi` 真实 HTTP 调用、API 方法、路径、请求及响应形状、权限、路由、Vite 分块策略，保留开发环境的 Mock 开／关和快捷填充逻辑，也保留 Mock 显式启用时的隔离构建。生产登录快捷填充仍由已有 dev-only 守卫控制。
3. 写入排除项沿用 r2。API facade、Mock 实现及数据、开关定义、登录页、locale、其他业务和项目配置、依赖、锁文件、构建命令、部署脚本、共享 skill 与模板、其他任务及真实环境均属本修订范围外。排除全局关闭副作用分析、放宽 Rollup 检查、生成后删包、改写产物字符串、注入到交付产物的测试夹具。

诊断接线核对表，左列均相对 `platform-world/frontend-javascript/`。

| 既有 facade | 诊断 namespace import |
| --- | --- |
| `src/api/auth.js` | `./mock/auth` |
| `src/app/dashboard/api/index.js`、`src/app/quality/api/index.js` | 各自的 `./mock` |
| `src/app/system/api/dict.js`、`src/app/system/api/user.js` | `./mock` |
| `src/app/performance/api/efficiency.js`、`src/app/performance/api/performance.js`、`src/app/performance/api/print.js`、`src/app/performance/api/split.js` | `./mock` |
| `src/app/performance/api/lineage.js`、`src/app/performance/api/transform.js` | 分别为 `./mock/lineage`、`./mock/transform` |

选用单文件构建隔离，原因是 11 个 facade 都采用同一种诊断 namespace 导入形式，开关关闭时可在构建图形成时集中处理，源码中的分流与 Mock 数据继续共用。另一可行方向是在 11 个 facade 分别增加编译期守卫，但涉及认证和多组业务调用点，对请求回归及并行编辑的影响更宽。集中方案的风险在于导入匹配、构建模式和环境优先级，按第 3 节分别取证。此稿依据源码和现有构建确定边界，实现可行性由 Development 在隔离候选验证。如单文件不足，由 Development 提交精确阻碍和最窄扩围路径，再回 PM。

## 3. 验收与独立复验

AC01–AC06 沿用 r2 原标准。核对 r2 的 27 个后像并复用已具独立证据的场景和矩阵。在 r3 双关闭实际构建中复跑受此次构建路径影响的代表场景，包括质量结果的动态字段校验与失败重试、一个维保长表单的页脚和首错、一个能耗长表单的定位，以及设备或监控列设置的部分成功重试。使用原有视口、语言和主题矩阵及既有 AC 覆盖；最终交接按 AC 映射哪些证据继承、哪些重跑。任何覆盖到的 r2 行为退化都应记录并解决。

| AC07 保留原要求，补充分项取证 | 明确通过条件 |
| --- | --- |
| 基线及构建命令 | 使用正式树已整合 r2 的精确前端副本、现有锁文件和记录的本地工具链。在构建命令上按 r2 交接固定 `VITE_API_BASE_URL=/api/v1`、两角色页授权数组 `[]`、两个开关 `false`。执行 `pnpm check:modules`、`pnpm test:modules`、`pnpm build` 和范围 diff 检查，记录命令、退出码、模块路由和测试结果。只将产物写入任务目录。 |
| 双关闭产物物理排除 | 扫描新鲜输出的全部静态资源，包括入口、懒加载、静态复制文件和如有的 source map。记录生成 chunk/module 归属或等效构建图证据，确认没有已知诊断入口、模块或数据进入生成资产。用 r2 既有产物确认检测能够命中实际 Mock 代码／数据后，对 r3 检查固定模拟令牌、认证及系统样例数据、共享诊断标记、验收夹具、快捷填充入口和预填数据。若存在通用 token 或 CSS 命中，给出来源和上下文。必须同时证明没有诊断实现／回包，以及没有验收夹具／快捷填充能力。 |
| 双关闭运行与真实请求形状 | 从回环地址实际加载双关闭产物。通过浏览器拦截或自有回环 HTTP 夹具检查登录及会话、看板、系统用户、质量以及实绩代表懒加载入口。观察请求方法、路径、参数／请求体和响应信封，验证请求经过原 real 分支且未拦截的 API 禁止发往真实后端。检查登录无快捷填充 DOM 且业务页面无诊断响应。 |
| 启用对照与配置优先级 | 在隔离 dev 复验 Mock 开、关，诊断返回带现有标记、真实分支按同一 API 形状请求夹具，并检查快捷填充显式启用时仍只填表。另以 Mock 与快捷填充均为 `true` 独立构建，验证诊断认证及至少一个模块回复、对照可检出诊断数据，且构建仍省略登录快捷填充。用合成配置见证环境文件与显式关闭值发生冲突时，编译裁剪与运行分流仍一致，并检查未设置／非精确 `true` 的现有行为。全部对照产物只留任务目录。 |
| 整合后验证 | 隔离候选通过 fresh-context Verification 并获 Human Owner 确认后，在不影响现行手测的窗口仅整合本次配置增量。复核正式树 27 项后像、配置补丁和实际入口，再从正式树重建至独立任务目录。由 fresh-context Verification 用同一分项标准检查新产物和受影响入口，之后进入最终验收。 |

## 4. 隔离、回退与角色交接

- Development 使用 `frontend-ui`、PW JavaScript README 及既有 Vite／pnpm 锁定工具链。在 `.local/ARCH-FE-015/rev3/` 记录候选的前像清单、配置单文件正反补丁、候选清单和公开合成设置。隔离预览使用独占回环端口并记录端口、模式、登录方式、Mock 与快捷填充值、夹具、启动命令和清理条件。55415、5190、8000、3307、现有真实配置和其他任务的候选服务由原归属继续管理。正式产物验证只使用隔离副本或任务目录输出，不向现有生产 dist、容器、业务数据库和真实 API 写入。
- 精确回退点为 r3 配置补丁前像。Developer handoff 提供反向补丁试查及其哈希，正式回退须由 Human Owner 授权并校验当前文件只含本次差异。遇其他编辑停止自动反向应用，按重叠块核对。若获准回退，只处理 r3 配置差异，保留已整合的 r2 及其他源码。回退产物会恢复原 F02 条件，仍受 AC07 阻塞。禁止用整树复位代替定向处置。
- Development 交付精确 Revision、差异、源码和产物指纹、验证矩阵及限制，由 fresh-context Verification 独立重建和运行。历史 55415、r2 产物和已出日志继续供对照。协调者在最终验收且必要证据已持久化后，按归属定向回收 r3 独占资源。

## 5. Human Owner 范围决定

2026-12-15（Asia/Shanghai），Human Owner 明确回复「批准 ARCH-FE-015 r3，按第 2 节和第 3 节实施。」PM 据此登记 `owner_approved` 并交协调者安排 Development。批准前审阅稿历史路径为 `.local/ARCH-FE-015/r3-review/spec.md`，SHA-256 为 `22ab56bf0afcf16bb62be58ae644603920dc8a8d15dbde88177524f27324dfbb`。

r3 获批规格已逐字节归档，SHA-256 为 `c59b939a31a20d0109196a105986132b175b34dbc750c48ddb9cc763821994c8`，供核对原批准及独立复验所引用的规格。 [r3 原件](evidence/r3/spec.md)

r2 获批规格已逐字节归档，SHA-256 为 `ec6a8c59a7fe0a46db6d0405653be43ebfef33112c38bfefeedc8e3edfbe71b6`。查阅历史原件的相对链接时，以本任务目录为基准。 [r2 原件](evidence/r2/spec.md) · [r1 原件](evidence/r1/spec.md)
