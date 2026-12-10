Task ID: ARCH-FE-012
Revision: r4
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 暂缓合入正式 JS 工作树，等待 Human Owner 恢复指示。

### 历史元数据（r4 QA3）

Task ID: ARCH-FE-012
Revision: r4
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: r4 QA3 → Human Owner，验收 55408 开发预览，指纹表 SHA-256 为 b0133fc49e94d7635f702adbeaee12995a478754f3574728840ff5ce2151b134。

### 历史交接（r4 QA2）

Handoff: r4 QA2 → Human Owner，验收 55408 隔离候选，指纹表 SHA-256 为 40b59aa5e1e516ed47bb5e4bd906662613c6f161456aa95336e70d6838b36e0a。

### 历史元数据（r4 QA1）

Task ID: ARCH-FE-012
Revision: r4
Status: qa_failed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: r4 QA1 → Development，修复 F-R4-QA1-001 后重新交接独立 Verification。

### 上一版历史元数据（r3 QA5）

Task ID: ARCH-FE-012
Revision: r3
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: r3 QA5 → Human Owner，候选指纹 3b086cd282bbb6f0bbadf7cb55acab93f9ba74ec7ee66adfa151e7066ba6cc3b，待完整预览及最终验收后整合正式 JS 工作树。

# QA1 独立验证

2026-12-07，macOS、Chrome、Node 22.19.0、pnpm 11.11.0。fresh context 验证已交接的隔离工作树。**候选未通过**。合成管理员无法保存用户，带数据的计划本地字段列表无法呈现，采集详情和来源参数操作亦发生回归。Human Owner 最终验收及 §5 正式整合待后续独立验证通过。

## 身份及复现

- 完整 spec SHA-256 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks 为 `381bcb7cdaadb149474c11a0024df06d7fb4f32df2956e50b344bb6714a55559`。
- 候选位于 `/Users/jason/.codex/worktrees/arch-fe-012-r1/aiis-ics-arch`，补丁为 `8c599b583eff0e491e19d09b7af8ea565ccfd6cdbff25a7d8a63a04801e544a4`。逐个比较指纹表中 93 条正式源 before、候选 after SHA-256 及文件是否存在，全部相符。正式目录运行 `git apply --check --whitespace=error-all .local/ARCH-FE-012/candidate.patch` 退出 0。
- 将候选应用排除 node_modules、dist 后复制到正式根 `.local/ARCH-FE-012/qa-r1/app/`。使用 tasks 中的合成权限和 mock 开关，冻结安装命令 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts --registry=https://registry.npmjs.org --store-dir=../../../ARCH-FE-009-r1/pnpm-store` 成功。依次运行 `pnpm check:modules`、`pnpm test:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm build --manifest`，退出码均为 0。独立构建与交接产物 manifest 的 SHA-256 同为 `985ef6d24a9f27db228ee1f14e07a21fd72d9c4c7cb3ac3d5ae2895ad5b97b98`。
- Chrome 通过 127.0.0.1 的 55365 基线和 55364 候选，以同一合成管理员登录。账号写响应和采集记录均为测试夹具，浏览器捕获请求。命令为 `node .local/ARCH-FE-012/qa-r1/business.mjs`、`node .local/ARCH-FE-012/qa-r1/probe.mjs`、`node .local/ARCH-FE-012/qa-r1/roles.mjs`；前者按场景输出结果，第二项以候选缺少按钮超时退出 1，第三项 12 组通过。定位证据在同目录 business.log、action-roles.json 和截图。

## 阻断项

| ID / 严重性 | 可复现条件与实测 | 修复后应验证 |
| --- | --- | --- |
| F01 高 · AC05 | 管理员打开 /plan/local-fields，夹具返回一条 planned。基线显示该行、表头及行复选框。候选总数 1，数据行空白、复选框 0 个；控制台显示 TypeError reading 'scope'。plan/views/shared-fields/index.vue:191 解构了 Element 的 {row}，Ant 传入 record，随后 identity(undefined) 出错。 | 共享和本地配置有数据时真实渲染，并能逐行选中、取消、整页选择、跨页和批量编辑/删除。同步检查该表第 60 行的 #header、64 行将 Ant change 事件直接用作布尔值及选中高亮。 |
| F02 高 · AC06/AC07 | /system/user，以管理员编辑 operator 名称，另新建合成账号并填写必填值。基线各发一次 PUT、POST，成功后关窗；候选两次都保持弹窗、写请求均为 0。system/views/user/index.vue:501 将写入包在旧式 Form.validate(callback) 回调中。 | 真实点击对照成功 body、重复提交、服务失败保留、校验及角色禁写。 |
| F03 高 · AC04/AC06 | /acquisition-data/history，合成历史 id 为字符串 1，打开只读详情按 Escape。基线关闭；候选保持打开，控制台报告 TypeError: d.$emit(...) is not a function。HistoryDetailDialog.vue:4 将事件对象作为可见性传给父级，再调用 emit 返回值。父页只在收到假值时关闭。 | Escape、遮罩、关闭按钮均返回列表、恢复焦点及清理弹层，不发写请求。 |
| F04 高 · AC04/AC05/AC06 | /acquisition-data/sources 返回一条来源，打开 Connection parameters。基线存在 Copy parameters 按钮，拒绝剪贴板后选中全部 77 个字符；候选等待该按钮 30 秒超时。历史详情同样在基线显示 Reset column widths、Close，候选仅显示 Close。两处同时向 Ant Modal 传 title 属性及含操作的 #title。来源页第 193 行的旧 textarea ref 与锁定 Ant 的 expose 也不对应。 | 核对各同形弹窗：来源复制成功/拒绝、历史详情复位、实绩详情有权补计划时的入口，以及设备 RecordList 的帮助、复位与质量标识。 |
| F05 中 · AC04 | 源审查发现计划列表、共享字段及采集实时/历史仍使用 Ant Tooltip 的 #content。锁定 4.2.6 es/tooltip/Tooltip.js:95、174 只读取 title 属性或 slots.title。这些页面的时区/保留期限等帮助正文没有传给组件。 | 对每个原有帮助入口实测鼠标、键盘、触屏打开及 Escape 收起，并依据实际组件区分 Popover 与 Tooltip 的插槽。 |
| F06 高 · AC04/AC06 | 源审查确认 /auxiliary/price 的 energy/views/price.vue:93 把历史详情遮罩/Escape 共用的 cancel 处理器写成 details = null(false)，求值时必然调用 null 并抛错，赋值不会完成。该项证据为候选源码，Chrome 对同类历史采集详情的差分见 F03。 | 以有小时价格的样本分别点击遮罩、按 Escape、点页脚关闭，详情都应消失，无写请求。 |

## 验收项判定

| 验收项 | QA1 结果 |
| --- | --- |
| AC01 | 身份、93 路径和安装/构建检查通过。模块 10、路由 34、导航组 10。全套模块测试 134/134；这些测试通过后仍能在真实浏览器复现 F01–F04。 |
| AC02 | 源码、测试、包、锁和 Vite 入口有界扫描无旧包名、旧标签及旧 token 命中，独立重建 manifest 相同。未对每条冷加载链分别签署通过。 |
| AC03 | 合成管理员真实登录及准入正常，计划列表平板可达。10 组、各角色拒绝直达、reload、演示开关完整矩阵待新候选重跑。 |
| AC04 | 未通过，见 F03–F05。1024×768 计划页实测 viewport/document.scrollWidth 均为 1024，面包屑含当前 Plan List。明暗 × 中英 × 计划、质量、故障记录共 12 组，行按钮均 24 CSS px。详情为中性描边，编辑背景浅色 rgb(228,242,246)、深色 rgb(30,59,67)，故障记录删除为透明底危险色文字。三页实际按钮数量依次 2、2、3。计划固定右列右边界在视口内且为实底。 |
| AC05 | 未通过，字段列表丢失数据行和批选能力。其他计划、实绩、质量、维保全写入及错误矩阵不签署通过。 |
| AC06 | 未通过，见系统账号与采集记录复现。其他设备、过程和能耗的成功/失败写入待补齐。 |
| AC07 | 未通过，有效用户提交没有产生基线对应的 HTTP 请求。各写入口 body、双时区跨日、分页及失败响应矩阵待新候选完整执行。 |
| AC08 | 已核对交接、隔离路径、精确指纹及基线路径。Development 回退演练为交接证据，本次未独立复跑完整回退安装和构建。无可交 Human Owner 验收的通过候选。 |

## 交接及资源

Development 按上述 ID 修复，更新任务事实、候选指纹、各页面差分证据，再交 fresh-context Verification 完整复核 AC01–AC08。正式产品和 5190 未操作。QA 临时 Chrome 进程已关闭。保留正式根 `.local/ARCH-FE-012/qa-r1/` 的隔离应用、依赖、产物、脚本、日志和截图，供本轮问题复现和复审，证据归档及后续验收后由协调者定向清理。使用既有两个回环预览，未新增常驻服务。

## QA2 独立复核 · 2026-12-07

**判定 `qa_failed`，退回 Development。** 本轮使用 fresh context、独立复制的候选前端、锁定依赖及运行中的任务合成预览。确认维保查询按钮不提交、批量字段弹窗无法点击遮罩关闭、班次日历重复显示日期。下表列出复现和受影响的同形入口。§5 正式整合等待后续 QA 和 Human Owner 验收。

### 精确身份和环境

- macOS、Node 22.19.0、pnpm 11.11.0、Chrome，源工作树及两个回环端口沿用 QA1。spec SHA-256 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks 为 `ef9736d960a9f21f8f449251feddbbe02ee4b69852899cf76d22cde2738eea70`，candidate.patch 为 `7388e18b8635340a3e81f24ef4497718b722aebf3f92a9ac144167dcda99371f`。逐项校验 93 个 before/after 指纹和缺失文件。正式根执行 `git apply --check --whitespace=error-all .local/ARCH-FE-012/candidate.patch` 退出 0。
- 以下日志与脚本均在正式根 `.local/ARCH-FE-012/qa-r1-rework/`。独立复制 app 后按 QA1 相同参数冻结离线安装，使用 tasks 的 mock 关闭和合成角色数组。依次运行 `pnpm check:modules`、`pnpm test:modules`、开发和生产两种 `pnpm check:access --mode ...`、`pnpm build --manifest` 均退出 0。独立产物与交接 manifest SHA-256 一致，为 `25a77445ddbc675576888ed16dc635bbf8e500b821f84aa7c73339d8fd08acf1`。
- 运行 `node <脚本名>.mjs`。recheck、qa1-business-replay、qa1-copy-replay、mask、action-roles、pc-roles、plan-browser、pagination-shell、quality-business、shift-roles、submit、routes 均完成。mask、submit 和 shift-roles 输出实际状态，退出 0 表示测量完成，产品差分以日志为准。首个 smoke-full 长时间等待，已定向终止，由带等待上限的 routes 完成全量入口扫描。浏览器使用各自的合成会话，所有写入针对回环夹具。

### 本轮失败

| ID | 证据与复核条件 |
| --- | --- |
| F07 高 · AC04/05/06 | `mask.log`：管理员在计划本地字段选择 21 行，分别打开批量编辑、批量删除并点遮罩，450 ms 后两窗仍显示，Escape 可关。根契约 §9、R03、候选 DESIGN 弹窗章节均要求可关闭时遮罩取消。基线该处也禁用遮罩，迁移后的交付仍须达到已批准条件。候选 `plan/views/shared-fields/index.vue:87,106` 两处以及 `equipment/views/observations/admin.vue:127`、`quality/views/local-fields/index.vue:52` 同样固定 mask-closable=false。后两者为源码证据。按页面验证查看、新增、编辑、确认和保存中限制，核对焦点及无意外写入。 |
| F08 高 · AC05/06/07 | `submit.log`：同角色打开 /maintenance/faults，实点 Search，基线按钮 type=submit，有一次 submit、一次 GET /api/v1/fault-logs。候选 DOM 为 native-type=submit、type=button，submit 0、请求 0。公共 ActionButton.vue:11 透传旧属性，锁定 Ant Button 的 htmlType 默认 button。候选 src 共 15 处 native-type="submit"，涉及维保记录、计划共享/本地字段、质量本地字段查询及其跨表单保存、设备记录/配置查询、过程曲线和能耗查询。复核各调用处原生点击、键盘及每次请求数，保留普通按钮无提交语义。 |
| F09 中 · AC04/06 | `shift-roles.log`：/auxiliary/shift 同月第一格基线可见文本为 29，候选依次显示 29、29。shift/index.vue:88 用 dateCellRender 再绘日期，Ant 4.2.6 的 generateCalendar.js:204–212 在该插槽外已经输出日期。班组新增两侧各发一次相同 POST /shift-teams。修复应保留班次标识并确保每格日期只显示一次。 |
| F10 低 · AC02 | 停用的 aiis_demo/views/example/index.vue:6 使用 a-card 的 #header 标题，锁定的 Ant Card.js:113/168 只读取 title，旧标题内容无法显示。证据为停用 SFC 与锁定源码的 API 对照。维持原装配状态，验证模板标题和正文。 |

### 前轮问题和验收覆盖

| 项 | QA2 结果 |
| --- | --- |
| F01–F06 | F01 的行和复选框恢复，21 行跨页选择及批量窗口 Escape 通过。F02 用户新增/编辑 body 对照一致，503 保留、双击去重、成功重试和底部 24 px 单条通知通过。F03 历史详情 Escape 后关闭、无 pageerror。F04 来源复制拒绝后选区两边均为 0–77，历史详情两侧均显示重置列宽。F05 四页帮助的 hover、focus、tap、Escape 通过。F06 单价详情真实数据下 Escape、遮罩及页脚关闭无写入。F03/F04 其余焦点、复制成功分支及其他模块的同形入口未逐项独立实测。 |
| AC01 | 通过本轮源身份、冻结安装、两模式权限、构建和 134/134 模块测试；模块 10、路由 34、导航组 10。 |
| AC02 | 有界扫描 src、tests、入口、包、锁和 manifest 无旧库/旧标签/旧变量匹配；安装 Ant 4.2.6。质量路由冷开资源实测见 quality-business。停用示例控件不符合要求，见 F10。未核完每条路由冷开资源体积。 |
| AC03 | 34 条地址 × 4 组访问样本，共 136 条有业务内容或重定向页面记录，采样无 pageerror、warning 或 HTTP 错误。管理员、主管、操作员访问系统、采集来源、设备配置、质量页面，两侧受限路径回落且无被拒业务请求；操作员与主管的质量权限符合配置。访客/无权限、演示开关、所有分组访问和重载的组合未逐个覆盖。 |
| AC04 | F07/F09 失败。另按 1440×900 和 1024×768、明暗、中英，量测计划/质量/故障记录共 24 组。三页分别有 2、2、3 个动作；详情中性细边，编辑浅青（深色为暗青），故障记录删除为透明底危险文字。按钮高度 24 CSS px。计划右固定操作列处于视口内且实底。证据为两份 action-roles JSON 和截图。 |
| AC05 | F07/F08 失败。计划部分编辑只发 planned=3.125、503 后保留；质量显式 false、0 与失败状态、分页等见 quality-business、plan-browser。三类维保完整写入和实绩全部写路径未签署。 |
| AC06 | F07/F08/F09 失败。已实测采集复制与历史、用户新增编辑、单价详情及班组新增。设备、过程、能耗的全部写入口待完整复核。 |
| AC07 | F08 失败。外区浏览器质量过滤提交 09:10:11 与 09:10:12，均为 +08:00。真实服务端分页档位、尾页修正和一次性调用见 pagination-shell。完整双时区跨日及全写入口成功/失败矩阵待复核。 |
| AC08 | 独立隔离 rollback 副本反向应用精确补丁，93 项恢复 before 字节或原先缺失状态。离线冻结安装恢复 Element Plus 2.13.3/icons 2.3.2，134/134 基线测试、基线生产构建均通过。原回环基线与候选做了登录及业务差分，逆向副本未另启端口做浏览器抽查。 |

### 交接与资源

Development 按 F07–F10 处理并重新提交精确候选、可复现差分及同形入口证据。下一轮 fresh Verification 重跑受影响用例和未覆盖验收矩阵。正式产品未整合，5190 未操作。QA 使用既有 55364/55365 合成预览；过期扫描进程已回收。保留上述 QA2 目录的隔离应用、回退副本、日志、浏览器脚本和截图供复现，待证据归档且最终验收后由协调者定向清理。

## QA3 独立复核 · 2026-12-07

**ARCH-FE-012 r1 判定 `qa_failed`，F11 退回 Development。** 在故障记录页面，用户触发标题旁的帮助按钮时，上海时区和筛选口径提示全部落在屏幕外。表单提交、日历、列宽和返回顶部的受测路径已通过。

### F11 · 维保台账的时间说明位于视口外

在 Chrome、英文、1440 × 900 下，以合成管理员分别登录 55365 基线和 55364 候选。打开 `/maintenance/faults`，悬停 `.title-help`，650 ms 后测量实际提示的 DOMRect。两侧触发器均位于 (367.66, 112.5)，大小 24 × 24。基线提示顶部 149、底边 181，候选顶部 900、底边 975，视口内可见高度为 0。候选 DOM 中有完整文本，简单检查文本存在或 visible 会漏报。见独立脚本 `qa3/tooltip.mjs` 和 `qa3/tooltip.log`。

候选 `src/app/maintenance/views/RecordsPage.vue:6` 的 Tooltip 使用 `bottom-start`。锁定版 Ant 的 `es/_util/placements.js` 定义了 `bottomLeft`。停机、故障、保养三个台账共用该组件。本轮独立几何复现针对故障页。请 Development 核对三个入口的 hover、键盘焦点及触屏触发，并验证提示文本在 PC、横屏平板实际可读。

### 身份与环境

独立读取交接和源码，使用正式根下 `.local/ARCH-FE-012/qa3/`。五项 SHA-256 均已核实。spec 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`。tasks 初次交接为 `70221d9a603286e4479067bcbb3e8a7c7fb8d8e8c63eb55ea5807f270a10dad3`，补述隔离 Vite 冒烟和 Demo SFC 验证后为 `9201e640a9f2340e5efa8972c849ee1cecdefeeb347166f832ef953d395fb9da`。补丁、manifest 和指纹清单依次为 `7377acd2722913d2221d1c33470cff4214fc1573a6393bfcb1a9b6ab85e685d0`、`7cd0bcb87da6a4ddc534acc843838d5d7bcfd32389410cfa8333c6e1502d7151`、`0f94fcf987667fdecc082eb382453cf68aa0a6bcae14a93a1acfae542b31d1f6`。

| 验收项 | 检查与结果 |
| --- | --- |
| AC01 | macOS、Node 22、pnpm 11。从交接工作树复制应用至 qa3/app，按 tasks 的角色环境，离线执行 pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts 并指定同一 registry 和 store-dir；check:modules、两模式 check:access、test:modules、build --manifest 均退出 0。10 模块、34 路由、10 导航组，134 项测试通过。独立重建 93 个产物逐文件与指纹清单一致。 |
| AC02 | F10 的停用示例 SFC 使用 #title，Development 补充的 Vite 证据记录了实际 SFC 的标题渲染。双时区 quality-business 用例检查质量和维保路由资源。未独立签署全路由资源矩阵。 |
| AC03 | shift-roles 对照管理员、主管、操作员的班次与系统、采集、设备配置、质量入口请求；完整访客、准入和重载组合尚未独立签署。 |
| AC04 | F11 失败。controls 实测 PC 鼠标与两种较窄窗口键盘返回顶部，44 × 44，距底 84、距右 32/32/18 px。action-roles 在平板双语及明暗主题共 12 组页面记录中确认详情中性色描边、编辑浅青或暗青、删除危险色文字，计划固定右列为实底且在视口内。widths 实测采集来源、计划、能耗和设备配置四表拖宽、回缩、重载、重置。 |
| AC05 | F11 影响维保台账。qa1-business-replay、plan-browser、两时区的质量与维保字段用例实测部分计划编辑、质量显式零及失败、维保字段操作。三类维保记录的全部写路径及实绩全部写路径尚未逐项核签。 |
| AC06 | recheck、qa1-business-replay、qa1-copy-replay 实测 F01–F06 的字段选择、用户写入与重试、历史详情关闭和重置、复制拒绝选区、四页帮助触发及单价详情关闭。此前帮助用例验证触发和文本，本轮增加的几何检查发现 F11。班组实际 POST 在两侧一致，本轮未逐项核签设备、过程、能耗所有写操作。 |
| AC07 | 分别运行 node time.mjs Asia/Shanghai 和 America/Los_Angeles，均退出 0。两环境质量筛选实际发送 2026-12-06T23:59:59+08:00 至 2026-12-07T00:00:01+08:00；清空、质量编辑、失败、分页和维护字段同脚本通过。pagination-shell 确认分页档位和尾页修正。submit 实测维保 Search 点击与 Enter 分别只发一个 GET；controls 实测外置 Save 按钮关联及一次 PUT。完整写入差分矩阵仍待后续核签。 |
| AC08 | 从批准范围抽取白名单，93 个变更路径均在范围内。逐项对照正式改前和工作树改后指纹；正式根 git apply --check --whitespace=error-all 通过，隔离 rollback 中 git apply -R 退出 0，逐项比对恢复了原始字节或原先缺失状态。上轮已做基线构建，本轮未重建逆向基线。 |

F07 在 mask 和 controls 中验证空闲遮罩关闭、焦点归还及延迟写入时遮罩／Escape 保护；F08 的按钮原生提交和表单外关联通过；F09 两侧首个日期单一并核对班组新增；F10 的独立检查为源码检查，实际装载依据 Development 补充记录。浏览器脚本均通过任务回环夹具，日志、截图、退出记录在 qa3 目录。成功用例只适用于记录中的交互与数据条件。

### Handoff 与资源

Development 处理 F11 后重新交接精确候选，fresh Verification 复验受影响入口并补齐尚未核签的验收项。正式前端和用户 5190 继续使用原有状态，尚未进入 §5。QA Chrome 均已关闭。保留正式根 `.local/ARCH-FE-012/qa3/` 的独立应用副本、依赖、重建产物、反向补丁副本、日志、脚本和截图，用于定位 F11 和复审；证据归档及最终验收后按任务归属清理。

## QA4 独立复核 · 2026-12-07

**ARCH-FE-012 r1 为 `qa_failed`。F11 已关闭。F12 与 F13 退回 Development。** 本轮在精确候选上复现两项用户可见回归。正式整合及 Human Owner 验收仍待后续交接。

### 复现与修复验收

| ID | 基线、候选和原因 | 回归验收 |
| --- | --- | --- |
| F12 · 高 · AC04/06 | 管理员访问 `/monitor/consumption`，对 `GET /energy/consumption/curve-configs` 返回合成 503。55365 错误提示内有 Retry，实点后 GET 计数从 1 到 2。55364 同样显示失败提示，Retry 数量为 0。候选 `energy/views/consumption.vue:45` 把按钮作为 Alert 默认子节点传入。锁定 Ant 4.2.6 的 `es/alert/index.js:128–132,187–193` 只渲染具名内容。另在表计、能源配置、曲线、价格、设备等错误提示发现同形用法，见 source-audit.log。 | 逐处盘点非空 Alert 默认内容和原有重试/维护入口。对应接口首次失败时按钮可达，恢复服务后实点仅重发预期请求，并显示恢复后的业务数据。 |
| F13 · 中 · AC04/06 | 管理员分别打开 `/equipment/observations/data` 和 `/monitor/observations/data`，鼠标实际命中记录 ID 表头的 Ant resize handle，水平拖 75 CSS px。两页 localStorage 列宽键均未写入。共享 `RecordList.vue:29,143` 的处理器返回另一个函数，Ant Table 只发一次 resizeColumn 事件。265 行的 resizeFlexibleColumn 接受四个参数。两个列表为浏览器证据，详情表为同组件的源码证据。 | 快照、历史的列表和非空详情实际拖大、拖小、重载或重新打开、分别重置。核对偏好按表隔离、最小列宽和弹性列。 |

### 精确身份、独立环境与证据

- macOS、Node 22.19.0、pnpm 11.11.0、Chrome。spec SHA-256 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks 为 `064c9edc8d4ae775c47ee2b4911c09e4132f2dafffb0a79305d3eead5b2d619a`。候选 patch、重建 manifest、指纹清单分别为 `9b5ac23582a32681c332c9893b87f4c32970881b256782621f75eeeb0626a205`、`4b91da806ceefd026f88e41eab58352c499a2165c18c37ef4e557aa8853f12e3`、`c5109d2fe3129c50acd438d2fdf67a2cc6c6d41f53e9fd5239bf0fdfb26850ad`。逐项核对全部 93 个正式改前和候选改后指纹。与 QA3 退回清单相比，差异仅 RecordsPage.vue 和双语 DESIGN。
- 独立副本 qa4/app 采用 tasks 的合成角色环境、既有离线缓存，运行 `pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts`（registry 和 store-dir 同 tasks）、check:modules、两模式 check:access、test:modules、build --manifest。全部退出 0，134/134 测试通过。正式根 git apply --check --whitespace=error-all 退出 0。隔离 rollback-git 执行 git apply -R 并核对 93 个 before 字节或原先缺失状态，全部通过。首次嵌套目录回退试验未得到完整结果，最终核对使用独立 git init 的副本。
- 证据均在正式根 `.local/ARCH-FE-012/qa4/`。以 Chrome 新上下文、回环 55365/55364、合成管理员使用真实页面操作。新增测试在浏览器请求边界返回夹具数据、503 和成功响应。records.log 和补充 log2.log 合起来覆盖三个台账 create/edit/delete 及保养 complete，两侧各十个动作；每个动作实际触发失败一次，保留对话框，重试提交相同 body 并成功关窗。business3.log 两侧各四个动作通过，实绩编辑向 /performances/upsert 提交 actual=3.125；从实绩详情补建向 /plans/upsert 另带 backfillExisting=true；表计 POST 保存双语名和 admin/supervisor，PATCH 只含标识、改动名称和角色。各有 503/200 的 method、endpoint 和 body。较早脚本中的定位或夹具失败按最终成功复跑的实际动作核销。
- `node title-help.mjs` 在三条台账路由、中英、明暗、两种宽度实际测试悬停、Tab/Escape 与触屏，共 72 项通过。最低对比 14.42:1，浮层全部处于视口内。header.mjs 对同矩阵内的帮助和全部卡头操作做 104 次中心点命中及视口检查。action-roles.mjs 的平板 12 组保留中性描边详情、青色编辑、危险色删除。submit、mask、shift-roles、recheck 四个旧回归脚本在本轮候选均退出 0。F03/F04 的按钮、复制与详情证据沿用 QA3 同字节页面和公共组件。retry.log 和 record-width.log 为 F12/F13 的直接复现。

| 验收项 | 本轮判定 |
| --- | --- |
| AC01 | 通过。已核对正式和候选身份，冻结重建及 Registry、权限和全部模块测试通过。 |
| AC02 | 未见本次三文件变更引入依赖变化。冻结重建 manifest 精确匹配。沿用 QA3 的旧库扫描、停用示例及代表路由冷开证据。逐路由冷开资源与完整编译闭包未在本轮独立签署。 |
| AC03 | 沿用 34 路由扫描、测试中的菜单与权限决策，本轮重跑 shift-roles。访客、无授权角色、逐路由直达与重载以及所有演示开关组合仍待完整核签。 |
| AC04 | 失败。F11 修复及台账卡头、行操作通过。F12/F13 分别损害错误反馈操作与列宽偏好。 |
| AC05 | 本轮三类台账的 10 个动作和实绩/补建通过。此前独立的计划精度、质量零/假值、维保字段、分页与选择见 QA2/QA3。全写入、权限和竞态组合仍待完整核签。 |
| AC06 | 失败。F12/F13 可复现。新增表计新增和部分编辑、角色变更成功及失败对照。单价写入、失败及迟到响应由 price-page.test.mjs，班次空规则/更新/失败由 shift-rule-empty-state.test.mjs 等模块测试覆盖。设备、过程和能源其他配置的每一项用户交互及失败恢复仍待核签。 |
| AC07 | 新增台账及实绩、补建、表计方法/请求体/重试记录。源审计对照 41 个 API/准入相关文件字节相同；write-source-index.txt 列出识别的 43 个 facade 写定义及引用，供逐入口补验。双时区跨日和分页分别沿用 QA3 time、pagination-shell。其余写入口逐项的成功、失败和无权无请求缺少完整独立证明。 |
| AC08 | 当前补丁逆向精确恢复。既有独立 QA2/QA3 基线冻结构建、测试和浏览器证据继续可用；本轮基线实测上述业务。最终可交验收的候选仍受 F12/F13 阻挡。 |

### 交接及资源

Development 修复 F12/F13 后交 fresh-context Verification。复验除两项直接复现外，应覆盖同形 Alert 的内容/操作、设备和过程的列表及详情表，并继续核对尚未签署的 AC02/03/05/06/07。正式源码仍为改前字节，未进入 spec §5，用户 5190 和真实数据均未操作。本轮浏览器均已退出，沿用既有回环夹具。保留 qa4 下独立副本、构建、回退副本、夹具脚本、日志及截图，供返工重现、指纹核对和复审，最终验收及正式整合复验后定向清理。

## QA5 独立复核 · 2026-12-07

**Verdict `qa_failed`，交回 Development。** F12 和 F13 已通过实际操作。新增 F14 影响 AC04、AC06，管理员无法从过程曲线配置列表区分启用和停用状态。

| ID | 基线与候选 | 修复验收 |
| --- | --- | --- |
| F14 · 中 | 在 55365 与 55364 登录合成管理员，打开 `/monitor/observations/admin`。给 `GET /monitor/curve-configs` 返回两条仅标识、enabled 不同的曲线，给指标目录返回空数组。基线两行状态分别显示 `true` 和 `false`，候选两行状态单元格均为空；同一行标识、分类、名称、操作正常。候选 `monitor/views/observations/admin.vue:41` 让 Ant Table 直接渲染布尔值。另有 `equipment/views/observations/admin.vue:60,97` 的设备指标组、卡片配置使用同形列，属源码证据。 | 分别在过程曲线、设备指标组、设备卡片的真实列表上显示并区分两种状态；核对实际布尔值与可读文本相符，检查其他隐式布尔列与动态字段。 |

验证环境为 macOS、Chrome、Node 22.19.0、pnpm 11.11.0。证据目录为正式根 `.local/ARCH-FE-012/qa5/`。本次 spec、tasks、候选补丁、指纹表、独立重建 manifest 的 SHA-256 依次为：

```text
1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b
c08c308360e5aa76dd47d31f6b5a0e3012d156fe13d937d6292ba9b81627c86b
1e73073242ed90ab672e0f31ef75804aed2e9cfa93fcf7a769d5ce7ef8bd61e3
372bf2cbd6ab4634fe12b721dbd4b68388796da1414b0580af1392a9b2844d55
71700bdafd6d04ca9edf4b21f50c654d35ab08f7b1e1360dbb5392848c1ebf7d
```

| 验收项 | 复核结果 |
| --- | --- |
| AC01 | 正式 before、候选 after 93 项逐文件匹配，QA4 后只有 10 个 SFC 的 after 改变。正式根 `git apply --check --whitespace=error-all` 成功。qa5/app 用交接的合成角色、禁用 mock 和 FE-009 离线缓存执行 `pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts`，沿用 tasks 的 registry/store-dir。模块检查、开发／生产权限检查、134/134 测试和 `pnpm build --manifest` 均退出 0，manifest 匹配 55364 对应交接产物。 |
| AC02 | 锁与入口沿用 QA4 时字节，独立冻结安装、生产构建通过。前轮旧依赖及 SFC 证据可复用；逐路由冷开资源与控制台完整矩阵本轮未签通过。 |
| AC03 | `node denied.mjs` 完成 20 次独立直达。访客和合成无授权角色在系统用户、设备管理、过程管理、能耗管理、采集来源五条路由回到登录，业务请求为零；实际登录主管和操作员回到计划列表，仅查询其落点。逐路由重载及演示开关完整矩阵尚待签署。 |
| AC04 | F14 失败。F13 在设备快照、过程历史的列表和非空详情共四张表实际拖大、拖小、重载或重开、局部重置成功，弹性表填满容器。`node action-roles.mjs` 对三页、中英、明暗共 12 组成功：中性细描边详情、浅青编辑、危险色文字删除，按钮高度 24 px，计划右固定操作列在平板内。QA4 的 72 项台账 tooltip 和 104 次卡头命中仍适用于相同组件。 |
| AC05 | 沿用 QA4 的维保、实绩/补建、前轮质量与字段、数字精度和编辑证据。全部写动作的权限与竞态组合未在本轮核签。 |
| AC06 | F14 失败。F12 的 12 条 Alert 分支均在 503 后实点 Retry 或 Refresh，恰好一次额外目标 GET 后恢复，见 retry.log。records.log 同时证明两种记录 PATCH 失败保留草稿、再次成功并重读。write-serial.log 记录能耗与设备写入源 POST、失败 PATCH 保留草稿、成功重试、取消停用无请求、启停 PATCH 和 DELETE。其余动态设备、过程、能耗配置写操作仍需逐入口核签。 |
| AC07 | 采用前轮双时区与分页记录。本轮补充上述实际写入请求和独立拒绝路径。尚不能为全量逐写操作的成功、失败 body 与无权分支签字。 |
| AC08 | 将本候选 93 路径复制到隔离 qa5/rollback，运行 `git init`、`git apply -R` 后核对全部 before 字节或原先缺失状态，成功。已有基线测试、构建与本轮两侧真实登录可复用。F14 阻止提交最终人工验收。 |

`node status.mjs` 的 status.log 保存 F14 两侧实际单元格文本。独立执行 retry.mjs、records.mjs、action-roles.mjs、denied.mjs、write-serial.mjs 均完成。首次沙盒 Chrome 启动出现 SIGABRT，获准使用本机 Chrome 后完成；写入源首次并行进程迟迟未返回，已定向停止，以串行重跑的两组完整请求记录为准。

**交接与资源**。Development 处理 F14 后重新交 fresh-context Verification。正式产品仍为 before，未执行 spec §5，用户 5190 和真实业务数据均未触达。本轮浏览器测试已结束。保留 qa5 独立安装、构建、回退副本、取证程序、日志和截图，以及既有候选工作树和 55364/55365 合成预览，供返工及同源复验；最终验收、正式整合和复验完成后按归属清理。

## QA6 独立复核 · 2026-12-07

**ARCH-FE-012 r1 为 `qa_failed`。F14 已关闭。F15、F16 与预览夹具问题 F17 交回 Development。**

| ID | 用户操作与实测差异 | 复验条件 |
| --- | --- | --- |
| F15 · AC06 | 在过程温度页给当前来源返回两条最近任务，默认无已选任务。点击空任务号，55365 立即列出 QA-LEFT、QA-RIGHT；55364 没有选项。两侧输入 QA- 后均显示两条。过程曲线共用 SFC 只在 search 事件更新独立的 taskOptions。见 suggest.log。 | 在空任务框用鼠标或键盘查看、选择最近任务；切换来源后只展示该来源的最新选项，并保留输入匹配。 |
| F16 · AC04/06 | 在设备生产参数、过程温度、能耗统计页对照卡头自动刷新。基线开和关均显示 Auto refresh，候选的文字未绘制在轨道内，设备默认开启时只有白色轨道和圆点。可访问名称仍在 DOM 中。switch-pixels.log、switch-55364-equipment-0.png 和 -1.png 记录切换前后；对应 55365 截图可直接比较。 | 在三个页面、中英及明暗模式检查开、关状态，文字和状态均能目视辨认，键盘、可访问名称和既有刷新行为可用。 |
| F17 · AC02/04/08 · 合成预览 | 两个预览访问设备快照及过程历史都会输出 TypeError reading 'filter'。fixture-final.mjs 的 observation-list-columns 返回 fields，改前及候选 RecordList 都读取 items。仅在测试请求中改为 items 空数组后，两侧两路由均无该错误。见 record-fixture.log。 | 更正任务夹具，复核交验用真实预览 URL 的直达、刷新及非空列，检查浏览器控制台。 |

| 验收项 | 本轮独立证据 |
| --- | --- |
| AC01 | macOS、Node 22.19.0、pnpm 11.11.0。重新核对 spec、tasks、补丁、清单与 manifest，五项 SHA-256 与本轮 Development 交接相符。identity.py 从 spec 提取路径，核对正式 before、候选 after 及反向恢复全部 93 项；与 QA5 比仅设备与过程 admin.vue 两项改变。qa6/app 冻结离线安装，模块检查、两模式权限检查、134/134 测试和 build --manifest 成功。全量 dist 文件名与内容逐一相等，manifest 为 107c74495521195e3ef4a6b73d02a845b9d17e3cb0f9be224d00151d12e60cc6。 |
| AC02 | 本轮独立编译 87 个 Vue SFC，扫描源码、构建入口、锁、测试、dist 无旧包、旧标签或旧样式命中。候选 JS/CSS gzip 分别 830942/31717 字节，回退基线 1067305/79544。管理员 34 路由 × 四组语言／主题／窗口设置均初次直达并重载，记录资源 URL、控制台、HTTP、落点和主内容。八次控制台异常均源于 F17。 |
| AC03 | 访客、无授权、操作员、主管各走 34 路由及未知路径，逐次检查直达和落点重载，共 280 个记录。访客与无授权均无业务请求，操作员只有计划权限，主管另可直达质量列表。管理员旧质量控制入口回退至质量列表，主管缺少旧页的独立授权时回计划。roles 证据在 role-sweep-final.log。两个独立 Vite production preview 分别覆盖默认构建和 demo=true 构建，两份产物逐字节一致，均无演示按钮。dev=true 两项可见，点击主管仅预填账号／密码、停留登录页且业务请求数为零。其余登录、导航和壳交互沿用此前同字节证据。 |
| AC04 | F16、F17 失败。F14 在三张非空配置表各覆盖两尺寸、双语、明暗，共 24 组真/假文本可见，编辑按钮可达。12 组行操作样式检查继续通过，中性描边详情、浅青编辑和危险色文字删除均为 24 px 高。计划表四组横向滚动 549/574 px 后，固定操作列右缘均维持 x=979；见 action-scroll.log。台账帮助、宽度记忆、浮层及键盘记录见前轮。 |
| AC05 | 维保三台账十个动作及实绩／补建来自 QA4 两侧实际请求；计划精度、质量零值、部分更新、字段选择、跨页草稿、删除保护及竞态由此前记录和本次重跑的模块测试覆盖。本轮两文件的变化与这些页面、公共控件及 facade 的字节核对见 identity.log。未追加对每个写动作的独立 UI 负例。 |
| AC06 | F15、F16 失败。过程曲线、设备指标组、设备卡片均实点编辑、切换为 false、首次 PATCH 503 和再次成功，保留排序 0、子项 false 和草稿，更新列表；设备快照列表及详情实测 0/false。采样组在两侧实点 POST 新增、PATCH 按键部分编辑，各失败后重试，四组请求完全对应。班组、表计、写入源、单价、记录编辑和 Alert 重试沿用 QA3–QA5 对应路径及同字节测试。 |
| AC07 | contracts.mjs 对两侧源码中的设备、过程、能源、采集来源及班次共 39 个写 facade 注入发送至随机回环端口的 transport，选用合成参数。每个入口的 HTTP method、URL、query、body 在 503/200 和两侧之间一致。此检查证明 facade 转发，不单独证明表单组装、字段业务校验或错误反馈。其余实际用户写操作依据此前浏览器、模块测试及本轮 status.log、sampling.log。双时区跨日和分页沿用 QA3 的 time 与 pagination-shell。配置写操作中尚未逐一实点的完整表单及其禁止路径不能按此层级证据全签。 |
| AC08 | 独立严格正向检查及隔离 git apply -R 都通过，逐项恢复所有 93 路径的改前字节或缺失状态。基线冻结构建／模块测试与两处 Ant 页面沿用先前独立记录；本轮在两侧真实浏览器比较监控曲线、记录列表和能耗采样组。F15–F17 阻挡提交最终验收。 |

核心命令为 `python3 identity.py`、`pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts`（沿用 FE-009 store 和 npmjs registry）、`pnpm check:modules`、`pnpm check:access --mode development` 与 production、`pnpm test:modules`、`pnpm build --manifest`。浏览器与 HTTP 检查从 qa6 执行 `node status.mjs`、status-baseline、action-roles、routes、role-sweep、demo、suggest、switch-pixels、record-fixture、sampling 与 contracts。首次角色矩阵将无 quality.control 权限的主管误期望为质量列表，依据该页独立 pageId 修订测试，重跑全部 280 个检查通过。

**交接及资源**。Development 修复三个问题后提交新的精确候选，fresh Verification 核对变更、复验上述入口并收口剩余权限及表单证据。正式产品仍为 before 字节，待候选 QA 通过及 Human Owner 一次验收后再进入 §5。所有业务验证限于合成回环，用户 5190 保持原状态。QA 专用临时 Vite 55474–55476、随机 HTTP 端口及本轮浏览器均按脚本结束关闭。保留正式根 .local/ARCH-FE-012/qa6/ 的复现脚本、截图、日志、冻结应用和 rollback 副本，原候选工作树和两侧预览继续用于返工复核；最终验收、正式整合及证据归档后依归属清理。

## QA7 独立复核 · 2026-12-07

**ARCH-FE-012 r1 为 `qa_failed`。F15–F17 已关闭，F18 退回 Development。**

**F18 · AC06 · 设备槽位绑定新增。** 英文界面，进入设备观察管理的槽位页，点击新增，选择 latest、组 G1。为该组提供指标键 KP01、英文名 Thermal pressure。在指标选择框输入 Thermal，改前 55365 出现 Thermal pressure (KP01)，候选 55364 无选项。两侧输入 KP01 均能选中同一指标。候选设备 admin.vue 第 162 行的可搜索选择框以键为值，选项展示本地化名称，当前筛选仅匹配键。返工复验应覆盖中英文显示名称、键、组切换和提交。独立脚本 slot-search.mjs 与 slot-submit.log 记录两侧实际回放。

| 验收项 | 当前候选证据 |
| --- | --- |
| AC01、AC08 | macOS、Node 22.19.0、pnpm 11.11.0。核对 spec、tasks、patch、fingerprints、manifest、fixture 六项交接摘要。identity.py 从批准范围提取允许路径，以严格 git apply --check 检查正向补丁，在隔离副本反向应用，93/93 项与正式改前字节或缺失状态一致。相对 QA6 仅 consumption.vue、cards.vue、curves.vue 和 theme.css 改变。独立冻结构建逐文件比对 candidate-dist 全部一致。 |
| AC02、AC03 | 离线冻结安装、check:modules、开发与生产 check:access、134/134 模块测试及生产 pnpm build --manifest 通过。两个角色数组及 VITE_FRONTEND_MOCK_ENABLED=false 使用交接的合成值。最初未设置角色数组时权限检查按设计报错，补齐配置后重跑；遗漏 mock 构建变量的试跑与候选有差异，完整环境重建后 manifest 为 1cada2b54c0baab5bcef31807f2a776d94c16f2d0b3d11ce9dcded359533bdc1。角色矩阵、默认／演示构建和旧符号闭包沿用 QA6 对应证据，四处实际源差异均在业务页面及其刷新样式。 |
| AC04 | 在计划、质量和维保故障非空行实测中英、明暗 12 组。详情中性描边，编辑浅青底，故障记录删除为危险色文字，按钮高均为 24 CSS px。样式和截图在 action-roles.json 及 roles-*.png。F16 三页两种尺寸、中英、明暗及开关两态共 48 组通过；鼠标、Space 和真实刷新定时器均复验，开启后补发 GET，关闭后停止。 |
| AC05 | 计划、实绩、质量、维保的写入与此前回归证据见 QA3–QA6。本轮相关页面、facade 与控件未变，theme.css 变化为自动刷新专用规则；实际行按钮另按 AC04 重测。 |
| AC06 | F15 复验空框点开、键盘浏览、大小写搜索、选择、清空、切换来源和旧请求迟到均通过；无意外写请求。F17 在 55364 实际夹具的设备快照和过程历史各直达及重载，均显示非空压力列且无控制台错误。F18 证实槽位指标按显示名过滤回归。 |
| AC07 | 新增两侧真实槽位表单轨迹。通过键选中 KP01 后，POST /api/v1/equipment/metric-slot-bindings 首次 503 保留草稿，重试 200 关闭。两侧成功和失败 body 均为 target=latest、groupKey=G1、slotNo=1、metricKey=KP01、enabled=true。39 项 facade、双时区和分页覆盖见 QA6。其余未实际逐项验证的配置表单、禁止路径仍保留为证据限制。 |

独立证据目录为正式根 `.local/ARCH-FE-012/qa7/`。浏览器通过任务回环 URL 运行 node suggest.mjs、switch.mjs、fixture-check.mjs、action-roles.mjs 和 slot-search.mjs。前四项重放 Development 的复现程序，槽位对照由 QA 单独编写。正式源码仍为改前字节。F18 修复后交 fresh Verification 重验；Human Owner 的整体验收和 §5 正式整合待后续。用户 5190 与真实业务数据均未触达。

本轮 Chrome 及测试会话均已退出。保留 qa7/ 的脚本、日志、截图、冻结构建与逆向副本用于回归对照，既有候选工作树及两侧任务预览仍供返工复核，正式整合复验及证据归档后按归属清理。

## QA8 独立复核 · 2026-12-07

**ARCH-FE-012 r1 为 `qa_failed`。F18 关闭。F19、F20 退回 Development，整体验收和正式整合仍待后续。**

| 问题 | 同一合成管理员在基线 55365 和候选 55364 的真实 Chrome 对照 |
| --- | --- |
| F19 · AC04、AC06 · 班组取消后残留校验错误 | 进入班次管理，新增班组，空表单点击确认，两侧均显示名称和负责人必填错误。点击页脚取消，再次新增。基线无错误，候选尚未输入就显示前一次的两条错误。两侧写请求均为零。候选 shift/index.vue 第 137、158、481 行分别为 Modal 取消事件、页脚关闭和表单重置。证据为 team-cancel.log 及两张 team-reopen 截图。 |
| F20 · AC03、AC04 · 已取消的改密输入保留至下次打开 | 从用户菜单进入改密，为三个字段键入合成值，点击页脚取消，再次打开。基线三个字段均为空，候选的旧密码、新密码及确认密码均仍有值。两侧写请求均为零。MainLayout.vue 第 161、181 行分别绑定 Modal 取消和页脚取消。父组件保有 passwordForm；重新打开时仅显示弹窗。password-cancel.log 只记录字段是否有值。复验应覆盖页脚取消、遮罩、Escape 和成功关窗后再打开，失败回显另行保留。 |

| 验收项 | 本轮证据与判定 |
| --- | --- |
| AC01 | fresh context，macOS、Node 22.19.0、pnpm 11.11.0。核对批准 spec、tasks、补丁、指纹、夹具、构建 manifest 共六项 SHA。与 QA7 仅设备配置 admin.vue 有源码差异。93 个任务路径逐项通过白名单及正式 before／候选 after 核对。独立安装、两模式权限检查、模块检查、134/134 测试、生产构建均退出 0。 |
| AC02 | 独立重建整个 dist 与交接产物逐文件一致，manifest 为 a9bbbac32119799182506683638edab2e1e41aee689250f3f32eea55826eeb18。QA6、QA7 的依赖、路由、SFC、冷开及禁用入口证据沿用，当前唯一改动为既有设备 Ant Select 的 label 绑定。 |
| AC03 | QA6 的 34 路由、角色及演示构建矩阵沿用。另重跑访客、无授权、操作员、主管对系统、设备、过程、能源、采集来源五个管理页面的 20 次拒绝直达，均无目标业务读取或写入。改密页脚取消失败，见 F20。 |
| AC04 | 12 组真实行内操作按钮复测通过。计划、质量和维保非空行，双语、明暗下详情中性描边、编辑浅青色、删除危险色文字，按钮高均为 24 CSS px。见 action-roles.json 与截图。F19、F20 的取消后状态失败。其余窗口、浮层与导航沿用 QA3–QA7 相应同源记录。 |
| AC05 | 计划／实绩、质量和维保的页面、共享控件与 facade 相对 QA7 同字节。沿用此前实际双侧记录，其中 QA4 的三个维保台账十项动作和实绩编辑、补建均覆盖失败重试。相应模块测试本轮全数重跑。 |
| AC06 | F18 在桌面英文浅色及平板中文深色实际按名称、键搜索、跨组排除和换组清空通过。两侧槽位表单提交首次 503、保留草稿、同 body 重试成功。单价项目新增、部分编辑另实测 POST／PATCH，两侧各有失败和成功，双语名缺项、单位 null、排序 0 和启用布尔均相同。班组取消校验失败，见 F19。 |
| AC07 | 独立重跑 39 个配置等写 facade 的 503/200 真实回环 HTTP 对照，全数匹配。20 次拒绝管理页面访问无写请求。实际表单层的槽位和单价项目见 slot-search、slot-exact、price-items 日志。QA3 的双时区分页、QA4–QA7 的表计、写入来源、采样组、配置 PATCH、记录编辑等历史浏览器证据适用于本轮相同路径。39 个 facade 试验使用合成参数，其自身不覆盖每种表单组装或业务验证。 |
| AC08 | 严格正向补丁检查通过，独立 git 副本逆向应用后 93 个路径与改前字节或缺失状态全部一致。基线回退构建及测试沿用此前结果。本轮使用相同基线回放槽位、班组、改密及单价配置。F19、F20 阻挡提交 Human Owner。 |

冻结安装命令为 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts`，使用 tasks 指定的 npmjs registry 与 FE-009 store。随后运行 `pnpm check:modules`、开发及生产 `pnpm check:access --mode …`、`pnpm test:modules`、`pnpm build --manifest`，启用交接合成角色及关闭 mock。身份和回退用 `python3 identity.py`。浏览器使用同目录的 slot-exact、slot-search、action-roles、team-cancel、password-cancel、denied、price-items 脚本；contracts.mjs 使用随机回环 HTTP 端口。首轮沙箱 Chrome 未启动，获准使用本机 Chrome 后完成；单价脚本修正合成夹具英文按钮定位后两侧通过。

交接给 Development 修复 F19、F20，并复查相同弹窗的各关闭路径。正式产品仍是冻结基线。候选补丁为 299a21f375fca58f078bbcc4ea9ba082d1daa44c495c9cd778f0c0e2013fa8d1。证据来自任务回环夹具，未触达用户 5190 或真实业务服务。

本轮浏览器、上下文和随机 HTTP 监听均已关闭。保留正式根 .local/ARCH-FE-012/qa8/ 的冻结应用、逆向副本、脚本、日志与截图，既有候选工作树和两个回环预览供返工复验，最终整合复验及证据归档后按所属任务清理。

## QA9 独立复核 · 2026-12-07

**ARCH-FE-012 r1 · 当前 verdict 为 `qa_passed`，交 Human Owner 一次人工验收。** 本节追加在 QA1–QA8 历史记录之后，以本节为当前交接。F19、F20 已关闭。正式前端仍是改前源码；§5 的正式整合、安装和复验在人工验收之后进行。

精确 spec SHA-256 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks 为 `4d8a98d11e27a8ccb3fc2365ea800bd5c3b6bc36b943befc30008cb1b794098c`。候选工作树为 `/Users/jason/.codex/worktrees/arch-fe-012-r1/aiis-ics-arch`。QA9 相对 QA8 的产品变化仅在班次页和 MainLayout。独立留存的 patch、指纹清单、manifest 和夹具分别为：

- patch · `b9752cc57f54920fe667348fe452493a13bbc6fa3d6a53b538bee6a6529836e0`
- 指纹 · `87904dc0b3998d0d834751a50642eaa96c0a5d370fe1716a501afb8e635e6693`
- manifest · `8f26e83a78453d05f8fe2b95e831f13d8bd37dd284def18f19c606dcdc1c6f85`
- 夹具 · `d7cf00079a7705b5ed644851c3e94829ea77fcbed33cd7306dec9f2b98858993`

| 验收项 | 判定及依据 |
| --- | --- |
| AC01 | 通过。独立冻结副本运行模块与两种权限检查、全量测试 134/134 和生产构建。93 个路径的白名单、正式 before、候选 after、逆向恢复相符。独立 dist 与候选全部文件逐字节一致。额外检查基线索引及候选 src/tests 的文件集合。 |
| AC02 | 通过。结合 QA6 的依赖与 SFC 闭包、冷开网络、退役入口和 Demo 构建，本轮同一锁文件独立安装构建成功。两处 Vue 更改保留既有依赖装配。 |
| AC03 | 通过。沿用 QA6 的 34 路由、角色直达／重载和演示构建检查，重跑四种身份对五个管理入口的 20 项拒绝。新壳两次打开资料均重新 GET，取消无写入。改密四种关闭均清空三个字段和校验，失败保留、重试成功清空，旧 PATCH 完成后新会话保持打开且新输入保留。证据只输出状态与次数。 |
| AC04 | 通过。班组四种关闭均无额外写入，立即重开新增为默认、编辑为当前记录；503 后原样重试及关闭重开时迟到 PUT 均通过。两种语言和明暗主题下 12 组计划、质量、维保行操作保持详情中性描边、编辑浅青、删除危险文字，高 24 CSS px。固定右列抽查及相同组件的 QA6 横向滚动量测一致。PC、平板、浮层、帮助、列宽、导航和键盘其余场景采用前轮对应路径记录。 |
| AC05 | 通过。计划、实绩、质量、维保相关表单、facade 与 QA8 同字节，模块测试全量重跑。沿用 QA2–QA5 双侧的计划精度、质量空值、三个台账完整字段及失败重试、实绩部分编辑和补建、跨页及列宽证据。 |
| AC06 | 通过。补做系统用户新增、编辑、重置密码、启用、删除，两侧五种动作均模拟 503 及 200，字段、角色、路径和重试一致；空表单和取消确认无写入。重跑单价项目新增编辑、班组及权限负例。核对设备、过程、能耗、系统 17 个 Vue 文件，142 个业务模型绑定出现次数一致，清单其余旧绑定均对应显式 Modal open。检查配置表单脚本差异，并沿用 QA4–QA8 的表计、记录、写入源、采样组、指标组、卡片、槽位、曲线、自动刷新及各专用页实际浏览器记录。 |
| AC07 | 通过。独立重放 39 个 facade 在真实回环 HTTP 下的两侧 method/path/query/body、503/200；与表单绑定核对、模块测试、上述实际浏览器提交及 QA3 双时区和分页记录交叉验证。部分配置操作的底层记录使用合成参数，浏览器覆盖代表性表单和专用路径。用户密码字段以存在性核验，未向输出写入字段内容。 |
| AC08 | 通过。严格正向补丁检查、独立 Git 副本逆向应用及 93 项字节／缺失状态核对全部成功；基线构建和历史文档检查沿用相同来源。本轮在 55365、55364 两个环境打开实际页面并操作，QA9 保存精确候选快照。 |

环境为 macOS、Node 22.19.0、pnpm 11.11.0 和本机 Chrome。使用 FE-009 离线 store、交接的合成主管及操作员权限和关闭 mock 的开关。执行 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts`（npmjs registry、指定 store）、`pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build --manifest`、候选范围 `git diff --check`、`python3 identity.py`、`python3 scope.py`，均退出 0。新证据在正式根 `.local/ARCH-FE-012/qa9/`。浏览器及传输日志含 close.log、roles.log、denied.log、contracts.log、price-items.log、accounts-stable.log。沙箱内启动 Chrome 失败后获准在本机复测。

**确认框时序限制。** 系统用户的启用确认框刚挂载时，测试在进入动画准备阶段立即派发 Escape，候选曾需第二次按键。随后以实际可见度为条件（透明度至少 0.5）分别重载三次，两侧均首按关闭且零写入；等待 100 ms 重载复测也是各三次通过。正常可见态的启用和删除均可一次取消。保留 confirm-keyboard、confirm-visible、confirm-cold 三组脚本及日志。

人工验收从 [候选登录](http://127.0.0.1:55364/login) 进入。合成账号为 `quality-admin`、`quality-supervisor`、`quality-operator`，共用夹具密码见 tasks.md「预览」段。可从计划列表、质量列表、维保台账进入，管理员另可检查系统用户和班次。验证仅使用任务回环环境和模拟响应；用户 5190、正式服务和真实业务数据均未操作。

已回收本轮 Chrome 实例、浏览器上下文及临时 HTTP 监听。保留 QA9 的 app、rollback、snapshot、脚本、日志和截图、隔离工作树及现有回环预览供人工验收。§5 正式整合复验并归档必要证据后按任务归属清退。

## QA10 登录反馈独立复核 · 2026-12-08

**qa_passed，提交 Human Owner 最终验收。** 验证对象为隔离工作树及 [55364 合成登录预览](http://127.0.0.1:55364/login)。正式产品源码保持 before 字节，等待人工验收与 §5 整合复验。本轮未操作 5190 或真实服务、账号和数据。

- 身份核对。spec SHA-256 为 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks 为 `f3984eab8ce700d182bc1c817f76534f46d3607ac164215ebf0ed0cf2734c113`，补丁为 `a8eb69d51b6d1e6c33363f2aaa99e7dbff136a3c76405b9124a2d5f539c043a0`，指纹为 `86958606c750b99efdfa9fce6a93a8539be33b0d92f85827ba501f5e4054e4a0`，独立构建 manifest 为 `5665aea2cf810ba2f054374afae2344f25a497038e0f7b8b2b002c1cef69672e`，夹具为 `d7cf00079a7705b5ed644851c3e94829ea77fcbed33cd7306dec9f2b98858993`。与 owner-review-before-login 归档比对，93 项仅 login/index.vue 的 after 变化，逐行差异为 scoped CSS。正向严格检查、逆向恢复 93 项、基线索引和独立 dist 全文件比对通过。
- 环境与命令。macOS，Node 22.19.0、pnpm 11.11.0、本机 Chrome。独立证据目录为正式根 `.local/ARCH-FE-012/qa-login-owner/`。首次离线安装引用错误缓存路径，修正为 qa-login-owner/app 相对路径后，`pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts --registry=https://registry.npmjs.org --store-dir=../../../ARCH-FE-009-r1/pnpm-store` 成功。沿用 tasks 合成权限和 mock 开关执行 `pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`、`pnpm build --manifest`，以及 `python3 identity.py`、`python3 scope.py`、隔离工作树 `git diff --check`，均退出 0。模块测试 134/134。
- R02／AC04。全局 theme.css 的 affix-wrapper 与 input 两条命中给两层加 inset shadow。1317 × 960 下取旧截图与独立 Chrome 新截图同点比较，浅色旧输入上缘和填充为 RGB (236,237,238) 与 (255,255,255)，新图两处均为 (255,255,255)。深色旧图为 (42,43,44) 与 (24,25,26)，新图均为 (19,20,21)。外壳保持 1 px 边框及 40 px 高，内层边框为 0、背景透明、两层阴影均为 none。
- 实际预览重放 `node login.mjs`，补充独立 `node focus.mjs`，均退出 0。覆盖 1317 × 960、1440 × 900、1024 × 768、390 × 844 的浅深两套主题，8 组、96 条字段状态量测。普通聚焦边框浅色为 RGB (0,99,122)，深色为 (136,223,236)。校验失败后两框保持危险色，聚焦位置由实际插入光标指示，1317 视口截图像素量测错误态光标相对背景对比度分别为 17.92:1 与 17.33:1。清除用户名、密码显隐、空提交零请求、连续 Enter 仅发一次合成请求且进入计划列表均通过。两主题另以鼠标点击有效登录，均只发一次请求并进入计划列表。
- AC01／AC08 已复核当前冻结构建、白名单与回退。AC02、AC03、AC05–AC07 及 AC04 其余共享页面沿用上节 QA9 逐项证据与已注明的确认框时序限制。其余应用源码、依赖、夹具与 QA9 一致。此次仅重跑登录视口矩阵。Human Owner 最终验收待记录。

已退出本轮 Chrome。保留 qa-login-owner 中的独立副本、回退副本、脚本、日志及截图，以及原候选和回环预览，待人工验收、正式整合复验及证据归档后清退。

## QA11 · 2026-12-08 第二次人工视觉反馈后的独立验证

**ARCH-FE-012 r1 当前结论为 `qa_failed`。** QA10 保留为历史。计划、共享字段和故障记录的输入与表格布局修正可见。维保台账的两种告警失去颜色，阻断 R02 / AC04。交回 Development。Human Owner 最终验收和 §5 正式整合待后续交接。

### F-QA11-01 · 停机中、已超期失去红色告警

Chrome 1317 × 960，以独立浏览器上下文在候选 55364 和基线 55365 打开 `/auxiliary/stop`、`/maintenance/log`。对各自列表 GET 响应填入单条合成记录，分别使用页面合同内的 `active` 和 `overdue`。将状态列滚入视口，得到“停机中”“已超期”。基线红字 RGB(245,108,108)、浅红底 RGB(254,240,240)。候选浅色两项均是白字、2% 黑色背景，文字在浅色行上几乎不可读。候选深色也只有白字和 4% 白底。候选 `RecordsPage.vue:62` 将 `statusTone` 返回的 `danger` 用作 Ant Tag 的 color。当前 Ant Design Vue 的状态色提供 `error`，传入 `danger` 会走自定义 CSS 颜色分支，浏览器丢弃该背景色。默认停机及保养夹具为空，故障夹具的 `open` 为黄色，三者均不能揭示此问题。复验须在两个路由的非空真实表格同时覆盖浅深主题，确认红色语义和文字可读性。命令为 `node status.mjs`，结果见证据目录的 status.log 和 status-*.png。

### 已核实范围与限制

- macOS，Node 22.19.0、pnpm 11.11.0、Chrome。独立比对正式 spec、tasks、补丁、指纹和夹具，依次为 `1984d460…e344b`、`490d9bd4…343bb`、`779956ee…d0ff0`、`b20bd99a…c0e06`、`060b6323…9a724a`。对照 QA10 快照的精确差异为本次交接列出的 11 个路径。冻结候选执行 identity.py、scope.py，93 个允许路径的正式 before、候选 after 与逆向还原逐字节一致，补丁正向检查成功。
- 在 QA 副本按任务离线 store 执行 pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts，随后 check:modules、开发及生产 check:access、test:modules、build --manifest 全部退出 0。10 个启用模块、34 条路由、10 个导航组，134/134 测试通过。全部构建产物匹配；manifest 为 `129f4d57c0ff217412666fbb947cd3c4e2f4dd47b49859b34202ab7d9ece9702`。
- 复用已审阅的合成浏览器驱动重新运行 `node surfaces.mjs`、`node families.mjs`、`node login.mjs`，证据为本轮独立生成。六组尺寸／主题各测 11 个常规页面、3 个客户端表入口、2 个参考页。检查 1317×960 改前图及实拍改后图、固定及悬停侧栏的组和叶节点图文间距 8–10 px、18 次带图标输入焦点、表头页脚等宽同色、单一表体横滚和右固定操作列、操作表头居中、重置靠右、批量操作和数量居左。1317 下分别实施拖宽／重置、每页 20 改 10、翻页、勾选、显式空表及双语回归。48 个专项／客户端工作区入口未出现运行时异常。登录 4 种尺寸含 390 px、两主题，常态／焦点／错误、清除、密码显示及键盘登录通过。计划和共享字段合成数据行实测高 41 px。
- `node direct.mjs` 以全新独立上下文检查入口。匿名计划链接登录后可见 12 条合成数据。匿名共享字段链接登录后统一进入计划页，同一标签再次打开共享字段后可见 12 条或 0 条。已登录用户直接打开相应链接即可。测试仅触达本机任务夹具。本轮未对真实服务验收，历史未变 facade 的写请求证据沿用原记录。
- QA 证据位于正式根 `.local/ARCH-FE-012/qa-owner-surfaces/`。保留截图、日志、冻结源码／依赖及 rollback 副本用于修复复验，最终验收及正式整合完成后定向清理。QA 浏览器进程已退出。任务原有 55364/55365 预览保留，正式产品仍为 before 字节。


## QA12 · 2026-12-08 人工反馈与全部页面复核

**ARCH-FE-012 r1 隔离候选通过独立 Verification，F-QA11-01 已关闭，交 Human Owner 最终验收。** 正式源码仍为本任务改前字节，正式目录整合和复验待规格 §5。QA1–QA11 的记录和附件保留。

- macOS、Chrome、Node 22.19.0、pnpm 11.11.0。fresh context 从正式 bundle 和指定隔离工作树复核。独立证据根为 `.local/ARCH-FE-012/qa-owner-all-surfaces/`。spec SHA-256 `1984d46037021bb101aabd313941aac3e9784c7a2df5006b4d53fe99152e344b`，tasks `e89af84b5c0ff2e91b014fe1292c94a3220f330bdba959412ad3e45ac9620726`，补丁 `a894207d67e2e2ee7fa3b0dd7c2f6bd930033be6de541345ef41c7d114cca51f`，指纹表 `f24c9d816224af8ff3f5cac6c63c12a96e2627143c985dc57bf2200f897b9277`，构建 manifest `ca92930932402f9258b1d73c3c07d949b961a08c061e2df2b85367c2edd1542b`，夹具 `060b632390b6bd97a0fbcb6bb31a61ad965379fc15a27ae8fff14ee44e9a724a`。
- AC01/02/08。执行 `python3 scope.py`、`python3 identity.py`、候选 `git diff --check`。93 个路径均在批准清单，正式 before、隔离 after、一份独立副本逆向恢复均逐字节符合指纹；正向 apply --check 通过。相对 QA11 归档的实际 24 个变化路径见 identity.log。复制候选源码排除 node_modules 和 dist，使用任务既定模拟角色变量和关闭前端 mock 的配置，执行 pnpm 离线冻结安装、check:modules、check:access 两模式、test:modules、build --manifest，均退出 0。10 模块、34 路由、10 导航组，134/134 测试通过，独立构建的全部 dist 文件和已交接产物一致。Vite 保留大块体积提示。
- AC03/04。浏览器仅访问 55364 回环夹具。settled.mjs 在 1317×960、1440×900、1024×768、390×844 的两种主题，等待浮层动画完全结束后量得面板左侧分别为 20、20、20、12 CSS px，宽均为 236，顶边分别为 86、86、86、194，各自距真实 header 下边缘 10。面板均在视口内，主体无位移，鼠标跨过间隙仍展开，Escape 收起并归还焦点。固定与悬浮菜单实际子列表计算背景透明，选中行保留填充；组与叶图标距文字各 9 px。与 QA11 同视口截图对照，旧图整组灰色矩形消失，顶栏下方可见留白。新开会话进入带 populated 参数的登录页后，通过菜单按名称点击共享字段，确认加载合成字段。direct.mjs 核实计划／共享字段各 12 条，empty 共享字段为 0；未登录直接访问共享字段后按现行守卫先落到计划列表。
- AC04/05/06/07。route-chrome.mjs 的 136 次路由访问覆盖 34 个入口在用户视口和平板的明暗模式，其中旧质量控制入口如约回到质量列表。108 个可见表、208 个嵌套原生输入、88 个通用页脚，未见页面或控制台错误。嵌套输入边框 0、阴影 none、背景透明。surfaces.mjs 另完成 66 个普通表、18 个客户端表、12 个参考页、18 组聚焦输入和 12 组导航检查，覆盖中英文、三个窗口宽度、固定操作列、表头与页脚、零选中／勾选、数值编辑、列宽拖拽及恢复、20 改 10 并翻页。系统用户页脚与表格左边线、宽度、垂直接合偏差均为 0。三张维保记录在 1024 两主题均为 698 px，与页脚齐平。login.mjs 的八组复核涵盖中文登录、主题、焦点、错误、眼睛与清空，登录和普通带装饰输入均保留单层外框。
- AC04/05，status-delta.mjs 在两种视口和主题上实际显示停机中、已超期及告警／成功状态与系统角色。危险标签为 ant-tag-error，浅色文本与标签底色对比度 6.78:1，深色 6.26:1。四页全部测得值为 6.255–9.748:1，均超过 4.5:1。与历史 QA11 的白色前景和近透明底色逐项对照。
- AC05/06/07。workspaces.mjs 在两种主题通过 48 个专用入口／子工作区，包括采集、班次、系统、设备、过程、能耗和质量统计，并实际把参考维保字段翻到第二页。client-populated.mjs 和 retry.mjs 检查合成配置数据、失败后重试及 0／false 值；action-roles.mjs 的 12 项按钮角色通过。首次并行 families.mjs 未产生完整结果，定向退出后使用带逐入口日志的 workspaces.mjs 独立完成，退出 0。其他未变业务和角色合同沿用此前 checklist 的逐项证据。本轮仅使用合成会话和合成记录，现场数据、正式 API、5190 及正式整合仍在本次 QA 边界之外。
- 验收入口为 [合成登录](http://127.0.0.1:55364/login?preview=populated)，账号 `quality-admin`，密码 `quality-fixture-only`。登录后从计划管理进入共享字段管理，或从维保管理、质量管理进入对应表格。保留既有任务预览和隔离工作树，以及本轮证据、冻结构建和逆向副本；本轮浏览器均已退出。Human Owner 最终验收并完成 §5 正式整合复验后按任务归属清退。

## ARCH-FE-012 r2 独立 Verification · 2026-12-08

**qa_passed**。本轮在 macOS、Chrome、Node 22.19.0、pnpm 11.11.0 使用隔离工作树的冻结副本和回环 HTTP 合成夹具。正式前端仍在阶段 A 的改前版本。Human Owner 可在 [55364 合成预览](http://127.0.0.1:55364/login?preview=populated) 以 `quality-admin` / `quality-fixture-only` 核验完整候选。正式整合及 5190 入口复验等待人工最终验收。

### 候选身份及静态验证

独立证据根 `.local/ARCH-FE-012/rev2/qa-r2/`。核对正式根与最近作用域文档、获批 spec、Development tasks、原 checklist、QA12 同源记录、六路径增量及累计范围。spec SHA-256 为 `8b19deba4f53b03a216380c76541f9f922f087fa767d0f93ea4efbbad14fa3f8`，tasks 为 `df98fe5fa78eb4c0bf57ddee54217b2ece77aaee1e8ff3eb24bf2eebb1b4b73a`，原 checklist 为 `ddeeb6d7b922bbda5ce2c9a3277b7c9645918c1d4421f7941e1549aaa6fc5ac6`。补丁、指纹与构建 SHA-256 如下。

| 内容 | SHA-256 |
| --- | --- |
| 累计补丁 | `7590e343e29e662981a1e830bfe90c2c3215f0ad1832d837670bec6be35428a8` |
| QA12 至 r2 增量 | `66727bce6a507b8ebd8027ae98546454e0f85337d78aba4f41ead7bdbb2a7a12` |
| 文件指纹 | `da0bed0546fa2f9c72e36fddec9ee2832f0cc99b414cd102c750121df9c4b222` |
| 独立构建 manifest | `448a2cc3856670c15fe4e762f182f370e2f7468eabaff2a845a5ae23d98e0d98` |
| 合成服务 | `b214753844ae6c1227b8b1f3c9985853b02dbebf9e96017aaa9722df6f3270ca` |

- `python3 identity.py` 比较交接工作树 after、正式 before、QA12 before；在独立 Git 目录对两份补丁依次执行 `git apply --check --whitespace=error-all`、应用、逆向检查及逆向应用，逐路径校验存在状态和字节。增量 6、累计 93 均通过。工作树范围 `git diff --check` 退出 0。
- 在 `qa-r2/app` 执行 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts --registry=https://registry.npmjs.org --store-dir=../../../../ARCH-FE-009-r1/pnpm-store`。使用交接约定的两组角色权限、关闭 mock 和进程级 `pnpm_config_verify_deps_before_run=false`。独立执行 `pnpm check:modules`、开发/生产两次 `pnpm check:access --mode`、`pnpm test:modules`、`pnpm build --manifest`，全部退出 0。10 个模块、34 条路由、10 组导航、134/134 测试。独立 dist 完整路径和逐文件 SHA 与指纹表相同。构建保留 Vite 体积提示。
- AC01–08 沿用上文 QA12 及其指向的同源源码、基线回退和业务行为证据。当前六路径仅涉及共享分页、质量档位、能耗结果表和三份规则文档，权限、API facade、日期处理、依赖和注册源保持同源。受影响路径由以下 r2 实测覆盖。

### 浏览器复验

| 验收 | 独立实测 |
| --- | --- |
| AC09 | `PW_R2_ORIGIN=http://127.0.0.1:55364 node ../browser.mjs matrix` 和 `pagination`，126 个分页场景核对可见与 DOM 顺序和可用项 Tab；计划／实绩改档、跳页、上一页分别一次读取，四个字段工作区的客户端操作零请求。班次 7/14/31、列配置固定页长、空表及两个试点均复核。 |
| AC10 | 同脚本 `quality` 与 `node tail.mjs`。中文和英文即时切换，四个档位完整，100 档英文收起值实测所需与可见宽度均为 85 px。鼠标、键盘、触屏、Escape、焦点返回、离页清理、空数据和尾页 3→2 均通过。见 quality.log、tail.log 和请求明细。 |
| AC11 | 同脚本 `energy`，三视口 × 两主题 × 无表计／有表计零样本／32 条样本。两种成功空态的表头可见，页脚左缘、宽度、垂直间距误差均为 0，文本对比度达 4.5:1。无表计只读 options。等待、options 与样本各自 503 后一次重试、复核 PATCH 503 保留草稿和 10 行、无权直达零目标请求均通过。另以 `node ../energy-contract.mjs` 比较 QA12 和本候选在同夹具的六段读取轨迹，逐项相同；实际拖拽、刷新恢复和重置列宽成功。 |
| AC12 | 使用 `node routes.mjs` 为 34 个入口在 1440×900、1317×960、1024×768 明暗各保存截图与 DOM，204/204、零页面异常或控制台错误。1317 中文，其余两档英文。复查 1317 浅色截图总览。所有共享页脚的实际矩形均与表格齐边贴合。另跑 `node workspace-census.mjs` 共 48 次工作区／专项页面，登录、侧栏、行操作分别 8、8、12 组，脚本全部退出 0。 |

### 按入口核验

各行均为六个视口／主题组合。表格列为每个入口六次观测的表次数及数据范围；共享分页列之外，试点分页由 AC09/10 专项覆盖。无行表示该夹具下核对空态或占位。输入列只计实际聚焦次数。完整表头、操作列 sticky 和对齐、工具条、内外边框及截图见 `route-chrome.json`、`routes-*.png`、`contact.png`。

| 入口 | 表格状态 | 固定操作列表次 | 共享分页次数 | 输入聚焦次数 |
| --- | --- | ---: | ---: | ---: |
| `/acquisition-data/history` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/acquisition-data/realtime` | 6 表次，夹具最多 0 行 | 0 | 6 | 6 |
| `/acquisition-data/sources` | 6 表次，夹具最多 0 行 | 6 | 6 | 0 |
| `/auxiliary/price` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/auxiliary/shift` | 12 表次，夹具最多 0 行 | 12 | 6 | 6 |
| `/auxiliary/stop` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/energy/observations/admin` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/energy/observations/data` | 6 表次，夹具最多 0 行 | 6 | 6 | 0 |
| `/equipment/cleaning` | 当前场景无可见表格 | 0 | 0 | 0 |
| `/equipment/drive` | 当前场景无可见表格 | 0 | 0 | 0 |
| `/equipment/observations/admin` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/equipment/observations/data` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/equipment/production-parameters` | 当前场景无可见表格 | 0 | 0 | 0 |
| `/equipment/temperature` | 当前场景无可见表格 | 0 | 0 | 0 |
| `/maintenance/faults` | 6 表次，夹具最多 1 行 | 6 | 6 | 6 |
| `/maintenance/fields` | 6 表次，夹具最多 20 行 | 6 | 0 | 0 |
| `/maintenance/log` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/monitor/cleaning` | 当前场景无可见表格 | 0 | 0 | 6 |
| `/monitor/consumption` | 当前场景无可见表格 | 0 | 0 | 6 |
| `/monitor/drive` | 当前场景无可见表格 | 0 | 0 | 6 |
| `/monitor/observations/admin` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/monitor/observations/data` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/monitor/temperature` | 当前场景无可见表格 | 0 | 0 | 6 |
| `/performance/list` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/performance/local-fields` | 6 表次，夹具最多 12 行 | 6 | 6 | 6 |
| `/performance/shared-fields` | 6 表次，夹具最多 12 行 | 6 | 6 | 6 |
| `/plan/list` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |
| `/plan/local-fields` | 6 表次，夹具最多 12 行 | 6 | 6 | 6 |
| `/plan/shared-fields` | 6 表次，夹具最多 12 行 | 6 | 6 | 6 |
| `/quality/control/1 → /quality/list` | 6 表次，夹具最多 20 行 | 6 | 0 | 0 |
| `/quality/list` | 6 表次，夹具最多 20 行 | 6 | 0 | 0 |
| `/quality/local-fields` | 6 表次，夹具最多 7 行 | 6 | 6 | 6 |
| `/quality/spc` | 12 表次，夹具最多 0 行 | 0 | 0 | 6 |
| `/system/user` | 6 表次，夹具最多 0 行 | 6 | 6 | 6 |

能耗页可分别直达 [无表计](http://127.0.0.1:55364/energy/observations/data?energyPreview=empty)、[零样本](http://127.0.0.1:55364/energy/observations/data?energyPreview=zero)、[合成样本](http://127.0.0.1:55364/energy/observations/data?energyPreview=populated)。图表与部分管理页只覆盖默认、空配置或夹具错误状态；真实业务数据、实际设备、生产部署及每个页面所有业务写入均超出本次全页视觉普查。弹层及写入保护按专项证据和原 QA 记录核对。

**交接及资源**。精确 r2 候选交 Human Owner 最终验收。临时对照服务 55366 及本轮 Chrome 均已退出。保留任务预览 55364、交接工作树及上述 QA 目录内独立构建、双向还原副本、截图和日志，供人工验收与正式整合复验后按任务定向回收。

## 2026-12-08 · r2 合成审阅夹具补充 Verification

**qa_passed**。本次独立复核对象为额外的 `preview=full` 合成预览，原 r2 产品 QA 结论沿用。Human Owner 最终验收与正式工作树整合待办。

- 以 `shasum -a 256` 核对规格、Development 交接、两份新夹具、累计及增量补丁、原夹具和指纹表，均与交接一致。以 Python hashlib 对照指纹清单，正式工作树 93 项匹配 before，隔离工作树 93 项匹配 after，冻结构建 92 个文件全部匹配且无额外文件。正式环境目前仍运行其原有版本的情况未作运行时探测。
- macOS、Chrome、中文浅色、1317 × 960，在独立浏览器会话中以合成管理员登录。于 `rev2/review-data/qa/` 执行 `PW_PREVIEW=http://127.0.0.1:55364 node ../check-full.mjs`，退出 0。34 个 Registry 地址（含质量旧入口重定向）及 11 次工作区切换，共 45 次画面观测，逐项比对交接的目的地址、表格行数、卡片数及画布数一致。共 91 条观测到的 API 响应，无 HTTP 错误、页面异常或可见错误提示。计划、实绩、采集历史及能耗样本各显示 20 行，四类设备画面各 3 张卡，三类过程曲线和能耗曲线各 1 张画布，SPC 有 3 张画布。结果在 `.local/ARCH-FE-012/rev2/review-data/qa/results.json`，SHA-256 为 `05b67449d943f632902d78905e926a5305174e0fd80feb4116922b56f0525cbd`，同目录保存运行日志和六张截图。未逐点核对每张图的数值，也未穷举详情、筛选与业务写入。
- 独立 Node fetch 检查登录页响应、页面产生的 cookie 及计划总数／能耗表计数／样本总数。默认及 empty 均为 1／0／0，populated 为 12／0／0，full 为 28／1／32。full 上显式叠加能耗 empty、zero、populated 后分别为 28／0／0、28／1／0、28／1／32。首次断言误预期默认计划为 0；复核原 r2 夹具保留一条 PLAN-FIXTURE 后按原合同重跑，七组断言全部通过。Development 的 45 个旧新响应对照另见 compat.log。
- 本机 55364 的 HTTP 登录页可达，lsof 核对 PID 78405 仅监听 127.0.0.1。浏览器只允许该 origin，本轮操作仅含合成登录、导航与查询。未访问 5190 或真实后端，未执行产品写入。
- 视觉意见沿用已有量测。选中行「编辑」按钮的轮廓与行底色过近，建议保留文字与填色并增强边线。建议普通成功空态统一采用紧凑的 Ant 箱形插图和场景短文案，如「暂无采样记录」「暂无采样组配置」，筛选无匹配时说明可调整查询条件。保留表头和页脚；加载、读取失败、权限不足各自呈现实际状态。两项均为人工审阅建议，当前精确产品候选尚未实施。

**交接与资源**。本次 QA 浏览器已退出。保留独立输出目录 `.local/ARCH-FE-012/rev2/review-data/qa/`、完整样例预览 55364 和前次登记的候选与证据，供 Human Owner 验收并在正式整合复验后定向清退。

## 2026-12-08 · r2 开发预览快捷填充独立复核

**qa_passed**。本次范围限于快捷填充。以 `shasum -a 256` 核对 tasks.md 交接 `65865ac59cf0dfe6722e189c83381414360e5958b5baf0fe84074c04a5daf3eb`，冻结构建 manifest 仍为 `448a2cc3856670c15fe4e762f182f370e2f7468eabaff2a845a5ae23d98e0d98`。

macOS 独立 Chrome 会话，1317 × 960。以 `node --input-type=module` 执行 quick-fill-dev/check.mjs 的内存副本，加入 HTTP 和 WebSocket 目的地址断言及填充后 350 ms 观察，省略截图写入。首次沙箱启动 Chrome 退出 1，获准运行后退出 0。55368 登录页初始两栏为空，点击管理员卡片后两项均匹配合成账号，登录 POST 为 0；明确点击登录后恰有 1 次登录 POST，进入 /plan/list 并显示 PLAN-SAMPLE-01。55364 的 /login?preview=full 无快捷卡片。页面观测到的请求均在回环地址。仅使用合成夹具。原 r2 和 full 样例核验结论沿用，正式整合及 Human Owner 验收待办。

QA 浏览器已退出，无新增保留临时资源。55368、55364 及既有任务资源继续供人工调试，按前次交接条件清退。

## ARCH-FE-012 r3 · 独立 QA1 · qa_failed

精确 spec SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`，Development tasks 为 `944245847d70cf06ab383d1243ff5fb90dd102b0eddb94a7a345555ce6e1d793`。逐条核查 candidate-fingerprints.json 的候选源码、夹具及 final-dist 资产哈希一致。独立 Chrome 使用本机 55382 的登录入口、合成管理员和独立浏览器会话，跨源流量封锁，测试拦截业务 PUT 并返回合成成功响应。

**F-R3-QA1-001 · AC16 · D01**。在任务 rev3 目录执行 `node qa/late.mjs`。打开用户编辑并保存，截留 PUT 后用页脚取消关闭，打开「新增用户」，再释放旧成功响应。预期新增窗保留；实际输出 `held PUT / reopened 新增用户 / new dialog still visible false`。脚本以 0 退出，末行是交互实测值，按 AC16 判失败。用户页 handleSubmit 在等待 updateUser 后直接关闭共享 dialogVisible。证据在 `.local/ARCH-FE-012/rev3/qa/late.mjs` 与 `late.log`。

本轮 AC16 失败，其余 AC13–AC15、AC17–AC20 未完成独立全覆盖，冻结重建、回退演练与完整浏览器矩阵尚无本轮独立结论。交回 Development 修正并重交精确指纹，复验覆盖编辑与新增交错、重置密码同类路径。正式 JS 集成与 Owner 验收待后续。独立浏览器已关闭；保留 qa 复现脚本及日志至修复复验、证据归档完成。

**F-R3-QA1-002 · AC16 · D02**。执行 `node qa/late-reset.mjs`。截留重置密码 PATCH，经页脚取消、重新打开同一重置密码窗后释放成功响应，新窗消失。证据为 `qa/late-reset.log`。

**F-R3-QA1-003 · AC16 · S01／S02／S03**。分别执行 `node qa/shift.mjs S01`、`node qa/shift.mjs S02` 和 `node qa/shift.mjs S03`。编辑班组、调整班次、编辑排班规则三种模式均在首个 PUT 等待时再次点保存，每种模式记到两次 PUT。请求由浏览器拦截，未转发。班组编辑重开后保留，班次与排班规则在取消、重开后均被旧成功响应关闭。证据为 `qa/S01.log`、`qa/S02.log`、`qa/S03.log`。维保 FieldsPage 源码具有 saving 和 dialogGeneration 校验，本次没有针对该组件的新浏览器结论。

## ARCH-FE-012 r3 · 2026-12-08 · 独立 QA2 · qa_failed

阶段 A 返工精确交接。spec SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`，tasks 为 `2ca9972a0d1e4a44a8eba1507af8c94a918e3c9d1899520536d151738b023b96`，候选指纹为 `39dc2100e685a5e92a1a1f8f41818f62d33b48016c50dac1de16ebe44d47b3e4`。证据目录为 `.local/ARCH-FE-012/rev3/qa2/evidence/`。macOS arm64、Node 22.19.0、pnpm 11.11.0、独立 Chrome，以 55386 提供精确返工产物和会话级合成数据。

**F-R3-QA2-001 · AC16/17 · 接管父窗关闭后丢失行焦点。** 来源登记行「编辑」→ 修改实例 → 保存打开接管确认 → Escape → 父窗「取消」。子层正确回到实例输入，父层关闭后 800 ms 的 activeElement 为 BODY，原编辑按钮仍连接。两次独立重现。两视口在子层经遮罩或页脚取消后再取消父窗也出现。运行 `node focus-nested.mjs`、`node walk-focus.mjs`，见 focus-nested.log 和 focus-{escape,mask,footer}/。规格第 3 节要求回触发项。应分别保护内层输入和外层行触发项。

**F-R3-QA2-002 · AC17 · 可见选择浮层收到一次 Escape 时父窗同时消失。** 打开新增窗，等待 700 ms，点击 Select 或 DatePicker，确认浮层可见、输入已聚焦，再等 500 ms 按一次 Escape。实测浮层数变为 0，父窗也消失，body overflow 恢复 visible。预期先关子层，保留草稿、父窗与滚动锁。W01 下拉及日期、S02 下拉及日期均复现。另确认 D01、W03、E03、N03 的下拉及 W02 的日期。命令为 `node popups-settled.mjs` 和 `node popup-extent.mjs`，见同名日志。上述是实际事件结果；修复应通过可见子层的键盘交互复验。

**F-R3-QA2-003 · AC16/17 · 保存或删除刷新后丢失原触发项或同区回焦。** 通过实际控件修改 D01 用户或 S01 班组，合成 503 留稿后重试 200；关闭刷新后 650 ms 均为 BODY，原「编辑」仍连接。T03 单条字段删除及 N05 单价删除成功，原按钮消失，实际也为 BODY。D03 删除正确回到同卡「新增用户」，W04 三个工作区和 E01 编辑均回到原按钮。见 `node save-focus.mjs` 产生的 save-focus.json，包含请求、状态、触发项存活和 activeElement。这些实际提交与普通取消走不同的刷新时序。

| 标准 | 独立结果 |
| --- | --- |
| AC13/14 | layout-evidence.mjs 得到 38 条量测。两种视口中计划、实绩、用户与维保三工作区的左右内距 24、结果前 12、工具高 36、表前 8–9 CSS px。设备 5 和能耗 6 个工作区实际切换，含方向键、可见焦点、操作列、滚动与宽度偏好。已登记调试服务的预填、独立 Mock 空表、生产候选无快捷卡已分别实际打开。 |
| AC15 | walk.mjs 在 1440×900 浅色中文和 1024×768 深色英文分别取得 106 个真实模式和 11 个负例。每组 117/117 走查完成，含 11 只读、74 表单、20 确认及 1 个嵌套模式。开闭、无意外写入及几何见 matrix-final。独立真实回焦检查中每组 102 个模式回到原节点；3 个菜单入口在菜单收起后回到 user-info 按钮；A03 失败。另对每视口 23 个模式测试遮罩、页脚，结果见 focus-mask/ 和 focus-footer/。 |
| AC16/17 | 三项 QA1 缺陷本轮复验通过。concurrency.mjs 在五入口、四种视口主题语言组合、旧 200/503 下覆盖 40 种情况，验证重复触发只有一次请求、旧结果不改新草稿、新窗失败可重试及空闲取消零写。首轮 39 通过，D02 的一个响应等待超时，单独 recheck.mjs 通过。mutation-matrix.mjs 95 种合成操作，首轮 91 通过，4 个导航/登录短超时在 15 秒等待、串行原断言下通过。含普通确认、接管及读回。另行检查焦点与浮层后发现上述三项验收失败，不能用请求成功覆盖。 |
| AC18 | 34 注册路由 × 3 尺寸 × 2 主题共 204 次访问。登录和导航各 8 组。运行 interaction-evidence、readback、历史能耗、分页、操作角色、质量业务及复制回退。冻结 r2 和候选能耗轨迹一致，无表计只请求 options。质量 100 / page、洛杉矶浏览器下上海筛选边界、失败码、两种角色拒绝路由和读写边界均有独立观测；拒绝系统剪贴板时全文选择 0–77/77。历史质量脚本按当前带单位的选项文本重新执行通过。全部使用回环合成数据。 |
| AC19 | 隔离副本冻结离线安装、check:modules、两模式 check:access、test:modules 134/134、build --manifest、范围 git diff --check 及 9 个变更文档链接通过。无环境授权数组的预检按预期拒绝，空数组构建与目标字节不同。采用交接产物实际公开的 supervisor=[plan.list,quality.list]、operator=[plan.list]、同源 /api/v1、mock=false、login demo=false 重建。diff -qr 全 95 个文件一致，manifest SHA-256 为 67d0ea6a96efa04dca1031e2a5e59508a9d1496c4dc5957574886ead6561d121。保留原有 Vite 大分块提示。 |
| AC20 | 在 QA 目录独立运行 artifacts.py，在隔离 Git 快照对正式改前累计 96 路径、r2 增量 29 路径、QA1 返工 2 路径做 strict apply、reverse、文件存在性及字节校验；重新产生的补丁和整份候选指纹精确匹配交接。冻结产物、正式改前路径和暂存状态按交接指纹一致。见 roundtrip.log。 |

**交接。** 将三个失败项交回 Development。待修复的精确新交接完成后再独立复验。正式 JS 保持改前，Human Owner 最终验收、完整候选预览交付及阶段 B 整合仍待后续。开发服务 55385、冻结对照 55364 继续保留。本轮 55386 夹具与测试浏览器已退出。QA2 路径保留独立脚本、日志、截图、隔离构建和指纹，待后续复验、正式整合与必要证据归档后定向清退。

## ARCH-FE-012 r3 · 2026-12-08 · 独立 QA3 · qa_failed

阶段 A 的精确对象为 spec SHA-256 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`、tasks SHA-256 `00ecde0b299616c841a5eee4d9073fe0886c0a86a7ab8f27d05a4a7b56332f04`、候选指纹 `81bae066c6414b77206102467557ea406075df25aa99fe0e5b362dd4f242def1`。本轮 fresh Verification 在 macOS arm64、Node 22.19.0、pnpm 11.11.0、本机 Chrome 执行。关闭 mock，只访问回环合成 HTTP。独立脚本、构建、逐项 JSON、截图与日志位于 `.local/ARCH-FE-012/rev3/qa3/`。以下两个问题违反 spec §3 的子浮层 Escape 顺序，影响 AC16、AC17 及 AC18 继承的键盘回归。

**F-R3-QA3-001 · 已显示的帮助提示与父窗同时关闭，丢失未保存输入。** 在 55393 独立精确构建以合成管理员打开实绩列表，进入未关联计划行的「详情」→「补建计划」。在「目标 / Target」输入 `QA3-draft`，保持该输入框聚焦。仅用鼠标悬停在回写选项旁的问号上，确认提示正文已经显示，再按一次 Escape。1440×900 中文浅色、1024×768 英文深色均同时关闭了提示和父窗，body overflow 从 `auto hidden` 变为 `visible`，业务写入 0 次。重开同一行的补建窗，目标值均为空。预期首次 Escape 收起提示并保留父窗、滚动锁和草稿，第二次才关闭父窗。按按钮打开并持焦的 T02 对照按预期工作。命令为 `node hover-sweep.mjs`、`node draft-loss.mjs` 和 `node anchor-focus.mjs`，见 evidence/draft-loss.json、两个语言各自的 draft-tooltip / after-tooltip 截图及以下覆盖。

| 鼠标悬停，键盘焦点留在另一控件 | 两组视口语言的观察 |
| --- | --- |
| T02 实绩补建 | 2 次。目标输入与回写帮助分别持焦、悬停。 |
| T03–T06 计划／实绩的共享／本地字段，新增、编辑 | 40 次。共享字段逐项实测使用、计划、实绩三组帮助。本地字段逐项实测其两组帮助。编辑或新增字段输入保有焦点。 |
| T03–T06 四个批量编辑入口 | 8 次。单元格中保留输入，悬停编辑子表的「重置列宽」。 |
| A01 采集样本、E06 设备、P02 过程、N07 能耗详情 | 8 次。采集以页脚关闭按钮持焦，其余用备注框持焦，悬停指标表的列宽重置提示。 |

共 58 次均确认 Tooltip 可见、实际焦点仍在另一控件、首次 Escape 后两层同时消失、滚动锁释放、零业务写入。证据见 evidence/hover-sweep.json。另用两个语言验证，T03 批量及 A01/E06/P02/N07 即使焦点就在重置按钮上，首次 Escape 也会同时关闭两层。

**F-R3-QA3-002 · 字段帮助按钮持续吞掉第二次 Escape。** 打开计划的「共享字段」→「新增字段」，聚焦「计划显示与编辑说明 / Help for Plan display and editing」帮助按钮并显示提示。第一次 Escape 关闭提示，父窗保留。保持同一焦点，第二次 Escape 后父窗仍可见。两种语言均复现。使用设置和实绩显示帮助也记录了第二次 Escape 后父窗仍可见。六组中五组实测第一次提示完全隐藏，一组英文使用提示仍可见，六组第二次均未关闭父窗。T02 相同的聚焦方式可通过第二次 Escape 关闭。见 evidence/anchor-focus.json。SharedFieldForm.vue 的帮助按钮持续使用无条件 `@keydown.esc.stop`，可与运行观测对照。

| 标准 | QA3 独立核验 |
| --- | --- |
| AC13、AC14 | `node layout-evidence.mjs` 得到 38 条布局／工作区观测。计划、实绩、用户，及维保三个工作区在两种视口左右均为 24 px，结果前 12 px、工具栏高 36 px、表头前 8–9 px，三栏筛选上下各 16 px。设备五工作区、能耗六工作区和用户操作列的定位／切换证据在 layout.json。历史调试副本的预填、空表开关、原配色及列宽偏好对照沿用本 checklist 上节 QA2 的同期证据。 |
| AC15 | `node dialog-matrix.mjs` 以 1440×900 中文浅色和 1024×768 英文深色，分别完成 106 项真实模式及 11 项负例，共 234/234。按入口保存标题、字段／页脚、外壳几何、普通 Escape、零意外写入及页面错误。批量编辑活动子表的旧 Popconfirm 均为零。见 evidence/matrix/walk-{0,1}.json。 |
| AC16、AC17 | 上述两项 Tooltip 交互失败。原 QA2 的 Select/DatePicker/TimePicker、本地前缀浮层和采集接管共 34/34 个场景通过，包括两次 Escape、子层回输入、父层回原行、移除原触发项后回同卡头、移动端紧凑菜单及零写。concurrency.mjs 的 40/40 通过。另以 request-state-evidence、preserve-external-focus、tooltip-escape 和 interaction-evidence 核对校验零写、重复触发一次、旧响应与新草稿隔离、延迟刷新保留外部输入／新窗焦点、已聚焦的 T02 提示和既有确认行为。 |
| AC18 | 三尺寸、两主题、34 注册路由共 204 次，页面错误 0。role-sweep.mjs 对 guest、unassigned、operator、supervisor 分别模拟直达与重载，280 次符合读取及写入边界。直接访问 55392 另测 4 个角色授权／拒绝案例。设备分组、能耗采样分组、故障三个编辑实际提交、页面读回、重载后可见；新合成会话保有原数据。质量的业务页在洛杉矶浏览器时区复核、历史能耗与 55364 合同对照、列宽拖拽及恢复、剪贴板回退选择 0–77/77 有同期回环证据。历史登录壳、桌面／移动主题及调试基线沿用 QA2 记录。继承的最上层键盘交互仍受上述两项影响。 |
| AC19 | 独立副本使用 npmjs registry 和 FE-009 store 执行 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts`，94 个依赖均复用。首次省略项目缓存路径时缺少离线 tarball；改用交接指定缓存后成功。按 `sh build-final.sh` 的同源公开权限与关闭调试开关执行 check:modules、两模式 check:access、test:modules 和 build --manifest。10 模块、34 路由、10 导航组、134/134 测试。95 个资产逐文件比对完全一致，manifest SHA-256 为 `f23ea937dfff444bfc5d972c2de05b59bc0b454dae50d3a0e4303740a3adb2bc`，保留原有 Vite 大分块提示。候选 dist 的旧库和夹具凭证／开关片段扫描无命中。候选 13 个夹具／验证脚本摘要与清单一致。范围 git diff --check 及 9 个变更文档链接、锚点检查通过。 |
| AC20 | 在 QA3 临时 Git 快照分别对三个交接补丁做 `git apply --whitespace=error-all`，反向和正向都先用 --check，再实应用。逐路径核对 QA1 返工 22、r2 增量 36、正式累计 96 个路径的前后字节／缺失状态。正式受保护路径的当前字节和暂存 diff 摘要匹配，另核对 r2 冻结 92 个资产、前两套 r3 各 95 个资产及对应指纹；正式改前原锁重建与登录冒烟沿用前序同一基线的记录。 |

**完整写入与普通回焦。** 在同一精确构建执行 `node save-focus.mjs`。95/95 个成功／确认模式全部完成，93 个留在业务页的模式关闭后焦点在操作按钮，另两项按原行为跳转登录。可写草稿走合成失败、保留输入、重试成功。D01 用户和 S01 班组编辑回原按钮，T03 字段与 N05 来源删除后回同区，N07 编辑仍回原详情按钮。另一次 `node walk-focus.mjs` 的每个视口 106 个实际弹窗中，103 个经普通关闭回到原按钮，其余 3 个因菜单项收起回到用户菜单按钮；每组另有 11 项负例。详见 evidence/save-focus.json 与 evidence/return-focus/。

**交接与资源。** verdict 为 `qa_failed`，两项实现问题交回 Development。待精确返工重新独立验证后再交 Human Owner 完整预览与最终验收。正式 JS 工作树的获批路径和暂存状态已对照改前，候选仍在隔离目录。真实后端、账号、设备与部署未纳入本轮。QA3 的 Chrome 会话及 55393 夹具（PID 13312）已停止，临时 Git 往返副本已自动回收。QA3 证据目录、构建及复现脚本保留至返工复验、正式整合及证据归档后按任务定向清退。55392 交接预览和 55364 冻结对照继续保留。

## 2026-12-08 · ARCH-FE-012 r3 阶段 A · QA4

**qa_failed。F-R3-QA4-001 交回 Development，影响 AC16、AC17 和 AC18 的继承键盘回归。** 精确 spec SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`，tasks 为 `d7a6fe12a0f9ba1dff10295df93bc04a02f10b3beaec39708d72dd2c9c60225e`，候选指纹为 `ab503648f046f12935801c0fee6cdfb0aa2b239f0b28ec2928a9903ef36ed398`。使用独立 Chrome 会话、macOS arm64、Node 22.19.0、pnpm 11.11.0 和 55404 回环合成服务。QA4 证据路径为 `.local/ARCH-FE-012/rev3/qa4/evidence/`。

1. 在 1440 × 900 中文浅色视口，以合成管理员在计划共享字段打开新增窗，填写稳定字段键 `qa4-motion`，保留输入焦点，用鼠标悬停「使用设置」的帮助按钮。等提示正文完整出现。
2. 按 Escape，紧接着把真实鼠标从帮助按钮移入当前可见的提示正文中央。静置 550 ms 后，连续两次复现均仍显示高 417 px 的提示，按钮仍有 `ant-tooltip-open`；输入仍持焦且保有草稿，滚动锁仍为 `auto hidden`。
3. 保持指针在正文，再按 Escape。两次均同时销毁提示和父窗，丢失未保存的输入，焦点回按钮，滚动锁变为 `visible`。按 spec §3、AC17，有活动提示时此次按键应只处理提示并保留父窗。英文深色 1024 × 768 对照两次均在首次按键后正确隐藏 690 px 的提示。逐阶段原始 DOM 见 `overlay-crossing.log`。

候选 `pwFeedback.js` 的首次按键先将触发项登记为正在关闭，再派发 mouseleave。锁定版 Ant 的触发项通过延迟隐藏，提示正文 mouseenter 会取消计时；若提示仍可见，后续 Escape 的候选触发项过滤会跳过已登记按钮。此机制与上述已显示、仍标记打开、再次按键误关父窗的观测吻合。

| 标准 | QA4 证据 |
| --- | --- |
| AC13、AC14 | 相对 QA3 所验源码严格差异仅三处，分别是共用反馈键盘事件、实绩补建帮助事件、单字段窗取消事件。列表布局、标记结构、样式、工作区、语言数据与构建依赖沿用前轮字节。承接 QA3 的 38 条几何与工作区观测及 QA2 调试态；键盘影响另实测。 |
| AC15–AC17 | 真实输入焦点留在别处的 58/58 个提示、帮助项自身持焦的 58/58 个提示均通过，首次保草稿、焦点、滚动锁，第二次正常关闭，零写。Select/日期/时间、两个独立前缀、嵌套接管、父子关闭方式及移除原触发按钮后的焦点回退共 34/34 通过。并发场景 40/40 通过。两种视口的挂起保存期间遮罩、禁用取消、Escape、503 恢复、草稿和一次写入通过。见 hover-sweep、anchor-focus、popup-focus、concurrency 和 guarded-mask 结果。普通成功与失败路径的上一轮 95 模式及 234 走查证据保留。上述指针移动时的实现问题仍阻止通过。 |
| AC18 | 已实际登录 55395 和 55364，均进入计划列表，看到合成计划 28 条，随后成功打开用户管理。QA3 的权限、上海时区、分页、入口和传输证据所依赖的源码未改变；全局反馈变化的遗留影响见 F-R3-QA4-001。 |
| AC19 | QA4 洁净副本执行 pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts，使用 FE-009 缓存、npmjs registry，94 包均复用。按原 build-final.sh 的公开授权与开关执行 check:modules、两种模式的 check:access、test:modules 和 build --manifest。134/134 通过。95 项资产逐字节一致，manifest 为 `062f33c1e5f07111c36758772379984fbc5a0eab19ee12da7476590689d053dd`。生产扫描未发现旧库或夹具片段，git diff --check 退出 0，9 项 Markdown 链接／锚点有效。 |
| AC20 | 在 QA4 副本执行 python3 artifacts.py。96、36、3 路径三套补丁分别完成严格正向及逆向应用、存在性及字节核对，重算的补丁、候选清单及构建与交接摘要完全一致。冻结 r2 和此前各候选均通过指纹校对。正式受保护路径和暂存范围保持改前。 |

候选自带 `tooltip-layered-escape.mjs` 首轮 7/8；首次英文重开后的 Esc 有一次 12 秒后仍显示提示。单独重复同一脚本四轮的英文场景全部通过；某次中文首次 hover 等待超时。另行先等真实 open 标记，桌面与平板各十轮静止指针按键均正确收起提示并保留输入，详见 `trace.log`。这些间歇结果单列，失败裁定依据为中文实际跨入可见提示后的重复复现。待修复后的精确交接由 fresh Verification 复验，再交 Human Owner 完整预览及最终验收。

**补充复验与收尾。** 独立 `node overlay-motion.mjs` 以真实 Escape 按下、指针进入提示正文、按键抬起重跑中文场景 3 次。3/3 均确认正文匹配 `:hover`、帮助按钮保留 open 标记、提示可见，字段仍有焦点和草稿；再按 Escape 后，滚动锁释放，重新打开同一新增窗字段为空，业务写入 0。见 `overlay-motion.log`。两视口的入口矩阵另完成 234/234，见 `matrix/walk-{0,1}.json`。附加写入矩阵完成前 52 项后为失败交接收尾；第 53 项 W04 收到 503、200 后浏览器被主动关闭，未完成收尾断言。其余 42 项未在 QA4 重跑。QA4 的浏览器与 55404 合成服务已停止，临时补丁往返目录已回收。55395 和 55364 继续监听。QA4 源码副本、构建、脚本及证据保留于上述 qa4 目录，待返工复验、正式整合及证据归档后定向清理。

## 2026-12-08 · ARCH-FE-012 r3 阶段 A · QA5

独立核对的 spec SHA-256 为 `b6d6ef3ef8577a1d90e54a119aaff49aa43c6896461f6fd01e1288ca0b2d3a9a`，tasks 第 403 行交接所在文件为 `746799a742eea79e8bb7039d0e58f2e40450259754e2e344b8ed8280141d4e3e`，重算候选指纹为 `3b086cd282bbb6f0bbadf7cb55acab93f9ba74ec7ee66adfa151e7066ba6cc3b`。本轮在 macOS arm64、Node 22.19.0、pnpm 11.11.0 上使用 QA5 源码副本、独立 Chrome 会话及 55406 回环合成服务。脚本及原始证据在 `.local/ARCH-FE-012/rev3/qa5/` 和其 `evidence/`。精确交接与 QA4 验证对象间的产品差异只有 `src/components/common/pwFeedback.js`。

| 标准 | QA5 证据 |
| --- | --- |
| AC13 | 两栏／三栏、筛选及表格的结构、样式、分页与宽度偏好代码未变。沿用 QA3 的 38 条几何和工作区观测，桌面左右 24、筛选上下 16、结果前 12、工具栏高 36、表头前 8–9 CSS px，以及同期数据状态与交互记录。 |
| AC14 | 两个上卡、5 个设备及 6 个能耗工作区、用户多按钮、列宽记忆、语言和主题数据与 QA3 同字节。沿用 QA2 的独立调试样例和 QA3 的真实工作区切换、键盘及列宽对照。 |
| AC15 | `node dialog-matrix.mjs` 两视口逐项复跑，各 106 个可达模式和 11 个负例，234/234。原始截图、标题、外壳与页脚几何、关闭请求、退役入口及旧 Popconfirm 负例见 `evidence/matrix/`。 |
| AC16、AC17 | `node hover-sweep.mjs`、`node anchor-focus.mjs` 各 58/58。输入持焦或帮助项持焦时，首次 Escape 收起提示，第二次正常关闭。两语言、两视口的 `tooltip-layered-escape.mjs` 8/8，包括连续两次 Escape、真实重入、Select 优先及保存守卫。 `popup-focus.mjs` 共 34/34，覆盖选择／日期／时间、不同前缀、接管父子层和移除原操作按钮后的回焦。 `concurrency.mjs` 以 2 个 worker 实跑 40/40；另行复核延迟刷新时筛选／新窗焦点均保留，实绩补建提示两种视口均按顺序关闭且零写。 |
| AC18 | 直接登录 55405 和冻结 55364，两个预览均读到合成计划 28 条、用户 3 条。另在 QA5 夹具复测 4/4 授权／拒绝直达；未改动的路由、权限、时间、接口、分页、能耗及剪贴板证据承接 QA3，包括 34 路由 204 次、角色直达／重载 280 次。所有网络验证仅使用本机合成服务。 |
| AC19 | 洁净副本执行 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts`，指定 FE-009 store 与 npmjs registry，94 包全复用。按交接公开开关运行 `sh build-final.sh`，模块检查 10 模块／34 路由／10 导航组、开发和生产授权检查、测试 134/134、生产 manifest 构建均通过。95 个文件逐字节一致，manifest 为 `c2ac4fcc190ff558f460783132033108bcec92e1df51f233b7764e74d1642ad6`。对 55405 的 95 个文件、55364 的 92 个文件逐一 HTTP GET 验证 SHA；范围 `git diff --check`、产物旧库／调试片段检查、9 个文档链接和锚点通过。构建保留现有 Vite 大分块提醒。 |
| AC20 | 在 QA5 副本运行 `python3 strict-artifacts.py`，三个补丁正反向都执行 `git apply --check --whitespace=error-all` 及严格实际应用，逐路径核对存在性及字节。累计 96、r2 增量 36、QA4 返工 1 个路径，重算摘要分别为 `35c546e125607418f5617451dd73f0b6af20730a400fa78d63fc8e3bcb517f8a`、`e649c2d7b6a5f289469317098c100a86db07571af1637ac5bc64070e0ab8f8a4`、`cf5b543439c61b9755ce0ca19025a6c8dae90b206b26c58a95a544d5685d6541`。正式受保护路径、暂存状态摘要、历次候选及 r2 冻结资产与交接一致。 |

**F-R3-QA4-001 复验通过。** `node overlay-motion.mjs` 在中文浅色 1440×900、英文深色 1024×768 各复测 6 次。中文 6/6 均在按下 Escape 后实际将指针移入正在关闭的浮层并记录可信 mouseenter。英文 6/6 的高提示已覆盖原指针，作为静止／已覆盖对照单列。12/12 的帮助 open 标记与提示清除，输入、焦点、父窗和滚动锁保持；移开再返回后提示可重开，之后两次独立按键按顺序关闭并释放锁，全程业务写入 0。自编 `node preview-control.mjs` 在 55405 的普通动画下另以真实指针进入，按住 Escape 650 ms 再抬起，获得第 7 次可信 mouseenter；同样保留草稿及焦点，第二次按键结束父窗。两次早期登录后的表格定位超时，改为读取已渲染的样例行及计数后完成两端预览实测，见 `preview-control-final.log`。

**写入与历史发现关闭。** 单 worker 的 `node save-focus.mjs` 完成全部 95/95 项，包括上轮中断位置之后的模式。74 项有实际合成失败留稿及重试，成功请求均为一次。93 项留在业务页并回到按钮，其中 D01、S01 编辑回原按钮，T03、N05 删除回同区新增，N07 回原详情；D05 修改密码、D06 退出沿原流程回登录。按 `mutations.json` 的请求及焦点逐项核对。F-R3-QA1-001/002/003 经 40 项并发复测关闭；F-R3-QA2-001/002/003 经 34 项浮层／接管和上述写入回焦复测关闭；F-R3-QA3-001/002 经 116 项双焦点提示复测关闭；F-R3-QA4-001 经真实跨入提示复测关闭。

**QA5 verdict 为 `qa_passed`，AC13–AC20 通过。** 本次交接给 Human Owner 进行 r3 阶段 A 完整预览与最终验收。[打开 r3 完整预览](http://127.0.0.1:55405/login?preview=full)，以合成管理员 `quality-admin`、测试口令 `quality-fixture-only` 登录。产品 Mock 与预填关闭，业务数据由同源合成服务提供。[冻结 r2 对照](http://127.0.0.1:55364/login?preview=full) 可用。候选仍在隔离目录，正式 JS 整合等待 Human Owner 对此精确候选的最终验收。实际后端、数据库、现场设备与部署不在本次验证范围。

**资源收尾。** QA5 的 Chrome 会话已关闭，55406 合成服务 PID 25245 已退出，补丁往返临时目录已回收。复核 55405 PID 22588、55364 PID 89559 继续监听。QA5 的源码副本、重建资产、复验脚本与证据保留于 `.local/ARCH-FE-012/rev3/qa5/`，供 Owner 追溯，正式整合及必要证据归档后定向清理。候选和冻结对照继续供 Owner 验收。

## 2026-12-08 · ARCH-FE-012 r4 · 第一次独立 Verification

**Verdict 为 `qa_failed`。F-R4-QA1-001 阻止本候选进入 Human Owner 预览验收。** 请 Development 在获批的预览覆写范围内纠正合成 API 的角色判断并重新交接。正式 JS 尚未整合。

### F-R4-QA1-001 · AC26 未满足合成端点的角色合同

[预览夹具](../../../.local/ARCH-FE-012/rev4/preview/fixture.mjs) 第 241–256 行的能耗场景在读取指标配置和管理样本时先返回结果，分支条件只有场景和请求路径。前面的通用会话检查确认了已登录，但没有检查管理员角色。真实后端的 [指标配置和管理样本路由](../../backend-python/app/equipment_observation/api/routes.py) 第 512–520、576–585 行均依赖 `get_current_active_admin`。R18 要求 HTTP 补位保留原权限判断。该发现来自独立控制流审查，影响本地合成夹具。QA 在管理员界面观察到零样本场景依次收到 options、metric-configs、admin/consumption-samples 三个 200；在无表计场景只查 options。主管和操作员的页面拒绝另经浏览器验证。底层角色分支以源码为证，未对未授权端点执行探测。修复复验应覆盖全部同类提前返回、普通／空／零数据场景和已授权读。

### 精确交接、产品检查与浏览器证据

- 独立输入 SHA-256 为 spec `ffe486025e4f7109e4028ccf91152d1b1d9820d83fc2eed4e50b7b4841f5c1b0`、Development tasks `b4b0f5c4e25522cdd370167fe2c90b4510b6ce8c2e7fe6bf7d69b002fa96ad6b`、产品及预览指纹表 `8dc81a94aa408ccd72907c392b244326997c2953fb602f0df6d940ac42fd5309`。本机 macOS arm64、Node 22.19.0、pnpm 11.11.0、Chrome 和 Playwright。实际候选为 `.local/ARCH-FE-012/rev4/source/`；[唯一 r4 预览](http://127.0.0.1:55408/login?preview=full)使用合成账号、内存数据、Mock 开、快捷填充关。宿主回环健康检查返回 r4 和端口 55408。
- AC21、AC29：用 Python hashlib 复算 260 项候选源码、95 项预览产物、95 项编译产物和 17 个预览脚本。对 96 条冻结记录同时校验正式改前和 r3 QA5 底本，另核对 95 个冻结资产。将两组文件分别复制到 QA 临时目录，执行 `git apply --whitespace=error --check`、应用、反向检查与反向应用，每一方向逐路径比对 SHA-256 及缺失状态。24 项增量补丁 SHA-256 为 `82aafaee7eeb2d684673505ea31e84b363537fc2e30e7d1b3309bc309babd9c9`，98 项累计补丁为 `db878701f1ef9ce1961452857f66983f3615845ac9cbfa0c7c87d212e59a982c`。
- AC28：在 QA 复制树离线执行 `pnpm install --offline --frozen-lockfile --trust-lockfile --ignore-scripts`，指定本仓 ARCH-FE-009-r1 离线 store。运行 `pnpm check:modules`、两种模式 `pnpm check:access`、`pnpm test:modules` 与 `pnpm build --manifest`。10 模块、34 路由、10 导航组，测试 134/134。首次编译未显式传入公开 API base，摘要有差异；补入 `VITE_API_BASE_URL=/api/v1` 后，以与 Development 一致的权限值、Mock 和快捷填充均 false 重建，`diff -qr` 证明 95 项完全相同。manifest SHA-256 为 `58bfb3d5ce4bf6a097d005ccebf8b2ff128ef8d14a0051367157ae0d9af6d636`。Vite 大分块提示仍在。执行 `python3 evidence/doc-links.py`，通过 60 个相对链接和两项新增中英文标题。见 [QA 编译输出](../../../.local/ARCH-FE-012/rev4/qa/build-exact.log)。
- AC22–AC25：在同一运行预览独立执行 `dialog-matrix.mjs`、`r4-controls.mjs`、`r4-clear.mjs`、`r4-surface.mjs` 和 `overlay-motion.mjs`。两份 walk 各 117/117，共 234/234，含两套视口下的 11 个负例；13 个紧凑危险确认取消首焦、36 px 和遮罩零写，11 张表实拖／重载／重置通过；11 个同行清空键盘操作通过。两视口补充 26 项，Tooltip 实际指针和 Escape 12 项通过。另用一次仅限当前浏览器的质量详情响应拦截，保留原包形状，赋值 score=0、passed=false、note=null，分别显示 0、否、空内容，只读字段没有可编辑输入。实际按 Space／Enter 切换过程温度图例，aria-pressed 往返成功。[QA 入口矩阵](../../../.local/ARCH-FE-012/rev4/qa/matrix/)、[表格与危险确认](../../../.local/ARCH-FE-012/rev4/qa/r4-controls.log)、[补充检查](../../../.local/ARCH-FE-012/rev4/qa/supplement.log)。
- AC26：除上述 finding，`r4-scenarios.mjs` 复测正常、成功空表、503、加载延迟和恢复。`final-public-config.mjs` 的四项页面授权和拒绝检查通过。浏览器自动化只允许预览同源。浏览器从未访问现有服务 5190、8000、3307、真实 API、设备或数据库。

- AC26 的同类路径补充：夹具第 261–277 行的普通／空场景兜底同样将上述两项列在成功返回的 catalogs／pages 内，有限的管理员检查清单未包含这两项。修复范围需覆盖统一入口的权限分派及同类直接返回，不能只改 zero 场景。真实质量结果读写在 [results.py](../../backend-python/app/quality/api/results.py) 使用 `require_permissions('quality')`；预览的质量结果分支直接使用已登录会话，请在修复时一起核对合成角色映射。未据此推定真实服务存在缺陷。
- AC21–AC25 补充：独立 `node route-census.mjs` 完成当前资产 6 × 34 = 204 次路由访问，控制台错误为零。用 `PW_DIRECT_VARIANTS=1`、实际受影响的 45 个模式和六组视口／语言／主题再次执行 `dialog-matrix.mjs`，最终资产 270/270 通过。四种设备指标卡在两种视口／主题用原响应形状模拟长标题、长指标名、单位、缺测与 0，8/8 无横向溢出，保留 0 和缺测状态。1024 × 768 的菜单可独立滚动，固定品牌区域底边误差 0、边框 0；浮动栏与顶栏实测间距 10 px；10 个有表弹窗横滚 7–80 px，工具条横移均为 0。55407 九个差异路径逐项对照，过程曲线、TaskFieldEditor、TaskPage、固定侧栏 4 个文件与 r4 字节相同；双语 DESIGN、RecordsPage、共享字段页和 theme.css 5 个路径在 r4 继续修改。[变体逐项记录](../../../.local/ARCH-FE-012/rev4/qa/variants/)、[路由资料](../../../.local/ARCH-FE-012/rev4/qa/route-chrome.json)、[卡片实测](../../../.local/ARCH-FE-012/rev4/qa/cards.log)、[横滚及侧栏](../../../.local/ARCH-FE-012/rev4/qa/sidebar-scroll.log)。
- AC27：独立执行 `PW_TEST_WORKERS=2 PW_TEST_TIMEOUT=10000 node qa/concurrency.mjs`，新旧响应隔离 40/40。初次将写入脚本放入 QA 子目录缺少其相邻 fixture-writes 模块，在访问页面前退出；改从原预览目录运行 `PW_MATRIX_OUTPUT=../../qa/evidence/mutations node preview/save-focus.mjs`。最终 95/95 成功，每模式一次成功请求；74 项先 503 后重试，草稿保留。93 项最终焦点为按钮，改密和退出返回登录。与 r3 QA5 逐模式比对，91 组完整请求完全相同。4 组实际值有差别，分别为实绩编辑选中了补齐的可编辑业务字段、质量链接使用当前合成端口、两个新增维保记录使用本轮上海时间；对应 method/path/query/status 一致。[写入证据](../../../.local/ARCH-FE-012/rev4/qa/evidence/mutations.json) SHA-256 为 `3af8dc58e3860c710025455ce7240f81d097e9ac09df311fe8485a5c4cc91daf`，[竞态证据](../../../.local/ARCH-FE-012/rev4/qa/evidence/concurrency.json) 为 `b15d091ab8635d8572d6ae6782c422a2f66167e0605ef66376e875f0fae3e4a7`。
- 范围与限制：按正式 r4 准写表逐路径复核 24 项增量，相对冻结底本执行 `git diff --no-index --check` 无空白错误。编译扫描未见本地测试账号、密码、场景端点或专用插件名称。r3 QA5 的额外浮层组合、全量校验细则和完整业务时间边界保留为继承证据；本轮对变更模式的直接测量见 QA 目录，未独立覆盖所有表格排列下的相邻表偏好隔离、每项必填拒绝或实际现场设备。所有结论限本机合成预览。旧 checklist 原始字节 SHA-256 `dad7757a406e9a254556590ad7cbfe3ea3bfaa1a5661075a9e69d7587e4c95e5`，可从所保留历史原样重算。

**资源与交还。** 本轮浏览器进程已正常退出，全部 PATCH 正反向校验临时副本已回收。保留 [QA 专用证据、构建和离线复制树](../../../.local/ARCH-FE-012/rev4/qa/)供 Development 修复对照、下次独立 Verification 和交付追溯；最终验收、正式整合复验并归档证据后按任务授权定向清理。55408 合成预览由 Development 继续管理。本轮没有启动第二套服务，也不存在针对 55408 的残留 QA 测试。r3 QA5 冻结底本为 `.local/ARCH-FE-012/rev3/qa4-rework/source/`；55405、55407 留作对照。无 r1 worktree 依赖，已按原授权清退，状态以 [共享交接](../../../.local/ARCH-FE-012/ui-followup-handoff.md) 和 [归档核对](../../../.local/ARCH-FE-012/worktree-retirement.json) 为准。下一关为 Development 修复和 fresh-context 复验。

## ARCH-FE-012 r4 · QA2 独立复验 · 2026-12-08

**qa_passed，F-R4-QA1-001 已关闭，提交 Human Owner 验收隔离候选。** 本节针对 spec SHA-256 `ffe486025e4f7109e4028ccf91152d1b1d9820d83fc2eed4e50b7b4841f5c1b0`、tasks `6cbda9020fbe00d8270b81ac6954566652db4d59a2276bb63312f286b43cf3bd`。追加本节前 QA1 checklist 为 `195ccbfe166e2f292a06c95654d8bb8ab650b9d6fdcaa50bf73182e38bc9be54`。

- AC21、AC29 通过。在 rev4 用 Python pathlib/hashlib 对新旧 JSON 作键值比较，逐项重算现候选 source 260、preview/dist 95、compile 95、previewOverlay 18 个文件的 SHA-256，全部符合。24 和 98 路径两套补丁实际摘要及逐路径前后值与 QA1 一致，沿用其双向应用证据。新旧总表实测摘要分别为 `40b59aa5e1e516ed47bb5e4bd906662613c6f161456aa95336e70d6838b36e0a`、`8dc81a94aa408ccd72907c392b244326997c2953fb602f0df6d940ac42fd5309`。
- AC22、AC23、AC24、AC25、AC27、AC28 各通过。仅夹具和新增回归脚本发生变化。对归档 fixture 与运行源码执行 diff -u，唯一行为变化是两条 GET 对非管理员的拒绝；其余五条原受限路径跨过的完整数据分支本就仅限管理员，场景特判只匹配能耗 options 或上述两条。写入在 GET 分派前返回。因而沿用 QA1 对同字节产品、展示/编译资产和相同行为分支的弹窗、控件、竞态、写入、双关构建及链接证据。
- AC26 通过。在 macOS、Node v22.19.0、Chrome 上独立运行 `node r4-energy-permissions.mjs` 和 `node final-public-config.mjs`。初次沙盒请求回环 EPERM，获准运行后两个命令均退出 0。三角色 × 五场景共 45 请求，主管和操作员读取两项管理数据均 403 且 data=null，管理员 200，公共 options 均 200。实际 Chrome 无表计只请求 options，有表计时再读取指标和样本；零样本显示空态，有样本展示数据行。管理员读到 32 条总数并保留首条 0 kW。四项页面权限通过，含主管可进质量页、主管进用户管理及操作员进质量页均回计划列表、管理员进用户管理成功。真实 routes.py 第 510、576 行对应 GET 均依赖 get_current_active_admin，仅作源码比较。网络测试仅访问 127.0.0.1:55408。
- 当前验收位置 [r4 完整合成预览](http://127.0.0.1:55408/login?preview=full)，源码为 .local/ARCH-FE-012/rev4/source/，底本 rev3/qa4-rework/source/。使用交接中的 quality-admin 合成账号，依次检查计划列表弹窗与能耗观测数据页。预览使用 Mock；正式编译的 Mock、快捷填充双关。Human Owner 确认后方可一次整合正式 JS 工作树，随后复验实际入口与构建。
- 资源：QA2 临时 Chrome 会话均已退出，无新增持久临时资源。保留既有候选、证据、55408 与旧对照服务至人工验收及后续收尾。已清退的 arch-fe-012-r1 无本轮运行、脚本或读取依赖；旧资源清退结果以 ui-followup-handoff.md 为准。

## ARCH-FE-012 r4 · QA3 开发预览快捷填充 · 2026-12-08

**qa_passed**。本轮复验快捷卡片及展示身份。QA2 其它验收项沿用上节证据。规格、追加交接与 QA2 原 checklist 的 SHA-256 分别为 ffe486025e4f7109e4028ccf91152d1b1d9820d83fc2eed4e50b7b4841f5c1b0、548c69f4f3c3027c828df416d683169413ae5d54a7e6286d8d15224388dd0df7、67423c41cb2c818a588e45c4b4d94021d9de4be196bfa54249aad00f45821092。

- 在 macOS 以 Python hashlib 逐文件重算候选源码 260 项、双关编译 95 项、本轮展示及归档展示各 95 项、展示脚本等 19 项，全部匹配。两版指纹中的源码、双关编译和两份补丁记录相等。任务内 build.mjs 仅在显式 true 时编入合成卡片；产品 Vite 配置限制在 serve 且非 preview。双关编译所有 JS 中均无合成口令或卡片元素类名。
- 运行 `node .local/ARCH-FE-012/rev4/preview/r4-fast-login.mjs`，Chrome 三个独立上下文全部通过，退出 0。三种角色各见三张卡，单击对应卡片后账号及口令符合夹具，仍在登录页，登录请求为零。点击登录后各发一次 POST，计划响应均为 200 且总数大于零。管理员进入用户管理，主管进入质量列表，操作员访问质量列表时回到计划列表。浏览器检查期间全部请求同源 55408。
- 待 Human Owner 确认[同一开发预览](http://127.0.0.1:55408/login?preview=full)。底本为 rev3/qa4-rework/source，候选为 rev4/source，展示使用 rev4/preview/dist 和同源完整合成数据，Mock 与快捷填充均开启。验收后再整合、复验正式入口。本轮 Chrome 已退出，无新增持久临时资源。候选、证据和原服务保留至验收后收尾；已清退工作树无本轮依赖。

## ARCH-FE-012 r4 · Human Owner 最终验收

Human Owner 在本次交接中回复：

> `验收通过，合入 r4`。但是先不要合并到js前端是吧。

Human Owner 已验收 55408 的 QA3 候选，指纹表 SHA-256 为 `b0133fc49e94d7635f702adbeaee12995a478754f3574728840ff5ce2151b134`。验收时 QA3 checklist 的 SHA-256 为 `232b11f5725a8ac9780fe213db6be11ff46219e1678978a11b4dd0ab6e50d935`。按后一句指示，正式 JS 工作树合入现已暂停，等待 Human Owner 明确恢复。此次登记仅记录用户决定。
