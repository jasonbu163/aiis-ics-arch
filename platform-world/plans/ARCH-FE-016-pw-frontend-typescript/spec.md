Task ID: ARCH-FE-016
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-FE-016 r1 全量范围，交 Development 实施并创建 tasks.md
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW TypeScript 完整前端与 Python API 对接
Owner: Platform World TypeScript 前端
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-FE-001, ARCH-FE-015, ARCH-BE-023

# PW TypeScript 完整前端

## 1. 目标与基线

在[预留目录](../../frontend-typescript/README.zh-CN.md)一次交付可独立开发、构建和静态交付的完整 Vue TypeScript 版。以[现用 JS 工程](../../frontend-javascript/README.zh-CN.md)的实际行为为准，默认使用 Python 的 PW API。JS 保持原状，未来可供 [C# 认证联调](../ARCH-BE-023-csharp-auth-js-integration/spec.md)。语言配对仅为默认开发方向，前端不按后端语言分支。

对照提交 `73643694d1ea3593cb93cd471f38ada4eb8f2008` 的 `platform-world/frontend-javascript`，目录 Git tree 为 `7ba7ffc4893e3e9d1faf9ac6a4f2c4269d8243a2`。起草时该目录无工作树差异，含 97 个 Vue、89 个 JS 和 6 个 MJS 源文件（含测试）。数量用于盘点，功能等价按下列标准判断。开发先记录基线与并行差异，再移植基础设施、全部模块、测试和文档，统一交接。遇到影响范围或验收的源变化退回 PM，不覆盖并行工作。

## 2. 写入范围与约束

- Development 可写 `platform-world/frontend-typescript/**`、本任务 `tasks.md`，以及根与 `platform-world/` 两处双语 README、根 `CODE_INDEX.md` 中直接相关的 TS 占位、结构和入口说明。任务 PLAN 及目录双语索引由协调者机械同步。PM 只写本文件，独立 Verification 只写本任务 `checklist.md`。
- 仅用根 `.local/ARCH-FE-016/` 存放临时程序、隔离副本、测试数据、运行依赖、日志和构建结果，记录与正式树的一致性及收尾条件。不得复制本地环境文件、账户、密钥、依赖树、缓存和已有产物。
- 不改 JS、任何后端、公共合同、共享技能、现用部署与端口。无新增业务或视觉改版，不实现 C# 兼容转换，不切换默认站点。不授权真实库、现场、生产、Docker 操作、发布、推送、删除或回滚。
- 按仓库契约使用 frontend-ui、i18n-workflow、backend-arch（API 合同）、project-governance、code-document-indexer。参考工业 Vue TS 模板的类型工具链，保留 PW 自身的组件、布局、品牌与交互。

## 3. 需求

1. **R1 独立工程**。Vue 3、Vite、Ant Design Vue 4.2.6、Pinia、Vue Router、vue-i18n、Axios、ECharts 等沿用 JS 栈，pnpm 11.11.0 和独立锁文件。开发端口默认 5191，支持环境覆盖，保留相对 `/api/v1`、可配置代理（默认 Python localhost:8000）、超时与构建配置。工程内具备所有源码、公共资源、配置和脚本，运行、检查和构建均不引用 JS 工程或外部模板。
2. **R2 实质类型化**。应用入口、Vite 配置、所有运行时 JS/MJS、Vue 脚本（含禁用模块与诊断代码）移植为 TS。工具与测试可保留独立 Node 脚本。启用 strict 和 Vue 模板类型检查，构建强制先跑类型及模块检查。声明环境、路由与 manifest、权限、store、请求响应与错误、分页、动态字段、表单、图表、组件 props/emits 等实际类型。开放数据用受约束的结构或 unknown 配合收窄。禁止整页 any、批量断言、忽略指令、排除业务目录、空声明或运行时套用 JS 版绕过检查。
3. **R3 共用行为**。登录、会话、失效、登出、授权与拒绝、默认页、直达和刷新、菜单及 locale 自动发现、品牌配置、日夜主题、中英文、顶栏转场、侧栏、全屏、日期和上海业务时间与现有行为一致。保留角色页配置和管理权限限制、表格与分页、工作区、弹窗、失败保留输入和错误定位。每个业务模块自有接口、文案和组件，保留所有已有诊断与真实数据源边界。
4. **R4 全量业务**。以[模块检查](../../frontend-javascript/scripts/check-module-manifests.mjs)与实际路由为准。Node 盘点为 11 组 39 条路由，包含排班重定向和动态详情，不能当作默认可见页面数。逐项迁移下表所有路由、子视图、动作和联动，连同已有空态、异常态及权限条件。禁止占位或用静态样例替代真实调用。

| 模块 | 覆盖重点 |
| --- | --- |
| plan、performance | 计划和实绩、动态字段、查询详情、增改、打印及模板 |
| monitor、equipment | 温度、传动、清洗、生产参数、观测管理与数据、图表及来源切换 |
| energy、auxiliary | 消耗、单价及历史、能耗观测管理与数据、班次 |
| maintenance | 停机、故障、维护日志、字段与类型 |
| acquisition-data | 实时、历史、来源、授权筛选和详情 |
| quality | 结果、本地字段、动态 quality/control/:id、SPC |
| scheduling | 开关仅精确 true 启用，入口重定向、日历、记录和配置 |
| system | 用户管理及其授权操作 |

保留 dashboard、aiis_demo 代码与默认禁用状态，不将诊断或隐藏入口扩展为正式业务。排班关闭时不得泄露受控路由或菜单。

5. **R5 接口与交付安全**。逐项保留 JS 对 Python 的路径、方法、参数、请求体、响应与错误处理、时间和精度语义。遵循 [PW API 合同](../../../contracts/pw-api-standard.zh-CN.md)，不在客户端另造字段映射。完整保留示例配置、品牌及角色校验。诊断 Mock 和演示账户默认双关闭，正式构建不得包含实际 Mock 实现、固定凭据、样例令牌和样例用户生成器。诊断开启只作用于既有范围。
6. **R6 交付资料**。提供独立安装、开发、检查、测试、生产构建、静态站点及 SPA 回退、API 转发、配置与诊断说明。保留现有工程内等效 Dockerfile、忽略规则及 Nginx 模板，静态复核，不执行容器操作。维护 TS 双语 README、PLAN、src/app 双语模块教程、源码索引与上层入口。明确 TS 独立使用条件、JS 现有部署和联调限制。

## 4. 验收标准

| 编号 | 必须通过的验证 |
| --- | --- |
| AC01 | 无 JS 兄弟目录的干净隔离副本可用 pnpm install --frozen-lockfile 安装，pnpm dev 独立启动，pnpm typecheck、pnpm check:modules、pnpm check:access --mode development、pnpm check:access --mode production、pnpm test:modules 和 pnpm build 均成功。检查生成资源与懒加载，正式静态产物可深链刷新。核对锁文件、无跨工程引用和写入范围。 |
| AC02 | 静态盘点全部源文件去向和类型覆盖，vue-tsc --noEmit 覆盖应用与模板。隔离副本注入错误 API 字段类型与错误组件参数，确认类型检查拒绝，恢复干净候选后复测。 |
| AC03 | 给出 JS→TS 路由和测试对应表。比较路由、名称、pageId、组序、菜单、默认入口、权限与开关矩阵。移植并运行原模块测试、维护日志、业务来源、实绩展示等独立测试，保留负例及等效断言，记录用例数量与差异。 |
| AC04 | 用隔离 HTTP 测试服务或浏览器拦截模拟 Python 合同，保持真实请求分支。登录、身份、刷新令牌、登出、401/403、角色越权、配置错误有证据。逐模块核对请求及主要读写成功和失败，覆盖动态字段、打印、图表、时间边界与分页，不访问真实业务数据。 |
| AC05 | 浏览器用非空合成数据逐条走查全部可达路由，验证排班两态、重定向和带有效 ID 的详情，记录逐页结果和异常。按模块抽验关键交互，登录、壳层、复杂表格、弹窗与图表对照 JS 检查宽窄屏、深浅色和双语，无新增遮挡、溢出、缺键、加载或控制台错误。 |
| AC06 | 对正式双关闭构建扫描全部产物，核查诊断依赖未打入，区分合法 locale 词条。分别开启诊断和演示作为正对照，确认开关独立且真实请求分支未被替代。示例文件、静态配置与文档无秘密、路径失效或虚假部署声明。 |
| AC07 | 交接正式工作树、修改清单、基线及候选一致性、命令与退出码、可复现浏览器证据、双语链接检查、可用本地预览地址及数据前提、未验证范围和资源清退清单。独立 QA 复核同一候选，缺少必要证据按阻塞或失败记录。 |

## 5. 风险、回退和后续

双前端可能随业务变化分叉，保留路由、请求和回归对照以发现偏差。类型检查无法证明网络返回正确，隔离合同验证不代表真实 Python、C#、数据库或生产联调。现有 JS 继续可用，若 TS 验收失败则维持原入口，仅修正本任务候选。任何实际回滚、部署切换和跨端联调另行授权。长期同步机制与 C# 采用时点留待后续决定。

## 6. 修订与批准

- r1 草案依据 Human Owner 要求完整实现 TS 版，覆盖上述全部范围。待 Human Owner 明确批准 ARCH-FE-016 r1 后交 Development 创建 tasks.md。开发交接后由 fresh-context Verification 创建 checklist.md，最终验收由 Human Owner 决定。
- Human Owner 通过本轮会话明确批准「批准 ARCH-FE-016 r1，开始全量开发，直接用8000的后端。」开发代理默认使用已有 Python 服务 `http://127.0.0.1:8000`，不新建数据库。自动化写入场景按 AC04 通过隔离响应模拟，不向现有后端写入真实业务数据。r1 其余范围和验收要求不变。
