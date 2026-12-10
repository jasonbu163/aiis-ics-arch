Task ID: ARCH-AW-012
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已精确批准 ARCH-AW-012 r1，交 Development 按本规格实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 在 FFS 原生工作区完成可辨版本选择、导入缺项补齐后续办、单节点结果阅读与明暗主题回归
Owner: Automation World / Field Flow Studio
Acceptance Chain Reference: ARCH-AW-012 r1 范围批准 → Development developer_handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-AW-009 r2, ARCH-AW-011 r1, FF-007 r1

# ARCH-AW-012 r1 · FFS 版本、导入与单节点测试界面调整

## 1. 目标与依据

按 2026-12-07 的 CU 交互原型收敛 FFS 的操作路径。用户能在编辑前看清将打开的版本，在导入时逐项补齐本机绑定，在单节点测试后先读懂结果摘要，按需再看原始 JSON。以正式工程的 Tauri 原生窗口验收，保留真实 Vue Flow 画布和现有编辑能力。 [FFS 工程说明](../../field-flow-studio/README.zh-CN.md) · [CU 公共组件与页面组合](../../console-ui/README.zh-CN.md#element-plus-页面组合)

本次原生走查曾从同一份 `status_gate` r1 导入并保存 r2，PLC 模拟返回 INT16 值 `1`，GET 隔离替身返回 `200`。走查发现版本只在编辑器页脚标识、去资源页补绑定会丢失导入预览、测试结果以原始 JSON 为主。随后用 CU 原型演示了新的路径，原型用内置模拟数据。上述记录作为设计依据，实施后的证据按第 4 节另行取得。 [原生流程原件](../../field-flow-studio/tests/arch-aw-009/status-gate-native-export.json) · [现有工作区](../../field-flow-studio/src/app/flow-editor/Workspace.vue) · [现有单节点面板](../../field-flow-studio/src/app/node-tests/NodeTester.vue)

## 2. 拟实施需求

### R01 版本选择与编辑上下文

- 工作台显示最近打开或编辑的具体流程版本及最近单节点测试。「继续编辑」指向该版本，「选择版本」打开同一历史版本选择器。流程管理一行表示一个流程，显示最新已保存版本，行内「编辑」打开最新版，「历史版本」可打开任一已保存版本。初次使用无近期记录时给出到流程管理的入口。近期操作可沿用当前工作区会话状态。
- 编辑器卡头显示流程标识、当前版本及保存状态，显示已保存版本周期。历史列表按版本号降序，分别标识「当前」「最新」。已保存版本有改动时标为「基于 rN 的草稿」，新建未保存流程标为「新建草稿」。保存成功后更新卡头、工作台与列表中的对应状态。打开旧版本只切换当前编辑上下文，仍用现有保存规则新建 revision。切换版本会替换尚未保存的草稿时，提供取消或明确放弃。
- CU 卡头突出「保存版本」，把撤销放到画布操作区，校验状态可展开并定位到节点。JSON 预览与导出从同一处访问。节点参数、测试和删除操作保持清晰区隔，删除使用现有危险样式。保留拖节点、拉线、删除与撤销、校验、保存及 JSON 导入导出入口。

### R02 缺绑定时从同一导入预览续办

- 原生文件选择后进入 CU 样式的导入预览，显示流程标识、版本、输入文件 SHA-256 和校验结果。按节点列出逻辑引用、期望类型和原因，区分缺 PLC 目录、缺点位或别名、类型不符、缺 HTTP 目标，以及其余图结构问题。绑定操作定位到对应资源表单，引用用原文件的逻辑标识。PLC 目录为空时可从这条路径调用现有点表导入，再显式选择并绑定兼容点。源点表连接信息仍只作为来源信息展示。
- 复用现有的目录和绑定规则。下拉或列表明确标出类型不匹配的选项并阻止保存为该引用。若现有别名或身份冲突，显示冲突及返回预览入口，沿用现有资源管理规则处理。限制本轮可写动作在用户明确确认的本机资源保存，阶段内的未确认输入可以直接取消。
- 从补绑定表单保存或返回时，恢复同次预览及先前已保存的绑定，按最新工作区状态重新校验。该次预览的文档、原文件摘要、导入身份与确认 token 保持关联。缺项或其它校验错误存在时禁用导入，补齐后请用户显式确认。新版本按原合同导入，相同版本显示「打开已有版本」并复用。相同身份内容冲突时显示冲突，禁止覆盖，保留现有可用的显式副本入口。
- 取消补绑定，返回同一预览并舍弃该表单未提交的值。取消整个流程导入，关闭预览且流程数不变，先前明确保存的本机目录和绑定保留。原文件变更或预览过期时禁止沿用旧确认，提示重新选文件。该流程在当前窗口内续办。

### R03 先看懂单节点测试结果

- 选中节点后在检查器中进入「单节点测试」。按「输入 → 目标预览 → 运行 → 结果」排列。预览呈现从本机解析出的目标、实际输入、模式、已有确认和副作用提示。支持沿用手填和已保存模拟输出作为有类型的上游输入。改变节点、输入、模式、绑定或版本后，使旧预览不可运行，要求重新预览。沿用既有的确认、一次性运行和审计语义。
- 结果和测试记录详情复用同一摘要。优先展示流程、版本来源、节点、模式、目标、输入摘要及已知引用、输出或错误、状态、开始时间、耗时和是否实际 I/O。PLC 读值显示值、类型和质量，GET 显示 HTTP 状态码及响应摘要。状态跟随实际回执，区分读值完成、收到 HTTP 响应、失败、发送前失败和 `unknown`。收到非成功 HTTP 状态时照实显示状态码。缺失的历史字段按缺失展示，耗时来自现有计量。原始 JSON 默认收起，展开呈现现有回执且保留原有遮罩规则。记录列表至少可按行辨认流程版本来源、节点、模式及结果。
- 已保存版本、基于已保存版本的草稿、未保存新草稿各有明确标识。打开结果时展示运行当时的来源，不随编辑器后续切换。已有历史记录没有来源证据时显示「来源未记录」。`unknown` 保留现有说明和重开记录，无自动重发。测试只针对当前节点，原有整流未支持提示保持可见。

### R04 CU 外观与浅色可读性

- FFS 继续消费 CU 的公共壳、导航、主题、卡片、状态胶囊、动作按钮及表格样式，使用现有 Element Plus 弹窗。各步骤的标题、正文、页脚与焦点落点一致，弹窗关闭和返回走 R02 的取消语义。通过既有主题作用域覆盖弹层和 Vue Flow 画布，使用 CU 语义 token 表达文本、背景、状态、禁用、选中和键盘焦点。
- 浅色优先核对卡头、按钮、校验提示、标签、容器底色、流程及测试 JSON 和下拉浮层的实际对比。窄窗可让工具栏换行，画布和检查器可达，长 JSON 及弹窗正文可独立滚动，关键按钮及弹窗页脚仍可操作。明暗主题与中英文沿用 FFS 现有切换入口，新文案使用中英对称的 i18n 键。

## 3. 实施边界

复用 `ca_flow_list/get/save`、`ca_flow_import/export`、`ca_flow_validate`、现有点表和资源绑定 IPC，以及原单节点预览、运行与记录 IPC。补绑定后，以原预览文档调用 `ca_flow_validate` 并读取最新资源，原 import token 仍由 Rust 在确认时消费并重验源文件摘要、图有效性与冲突。需要细分 `resource_reference_invalid` 时，仅允许现有校验响应附加可选的诊断原因，基于同一资源解析和类型规则，保持原校验通过条件及代码语义。测试来源可由预览时的实际文档与工作区同 ID/revision 的已保存文档比较，在现有回执和对应记录中加可选的来源元数据，必要时保留可证的基准版本。旧记录可读并不做回填。 [保存、导入和绑定实现](../../field-flow-studio/src-tauri/src/services/ca_workspace.rs) · [单节点服务](../../field-flow-studio/src-tauri/src/services/ca_node_test.rs)

在隔离验收中只操作本机点表、流程 JSON 和 FFS 的模拟或内置替身。延期范围包括跨重启恢复待导入预览、整流执行与 FF 联验、真实 HTTP/S7、驱动和传输策略调整、公共工作流或 PLC 点表合同改版、档案迁移、旧 CA 入口、共享 CU 源码与其他应用。ARCH-AW-009 的历史及未完原生事项和 FF-007 的整流联验证据继续由各自任务判定。 [ARCH-AW-009 独立验证](../../../plans/ARCH-AW-009-ca-flow-editor-json/checklist.md) · [FF-007 规格](../FF-007-ffs-s7-flow-roundtrip/spec.md)

## 4. 原生验收场景与通过标准

Development 与独立 Verification 分别从正式 FFS 源码候选，按普通 `pnpm tauri dev` 路径使用带 `.ca-editor-fixture` 标记的独占 debug profile。将任务专属构建、临时目录、证据放在 `.local/ARCH-AW-012/`。设 `CA_FLOW_EDITOR_PROFILE` 指向该进程临时目录下的标记子目录。启动后核对 FFS 窗口、profile 和「隔离替身」状态。测试素材为仓内原件及其副本，原件保持原字节。 [FFS 隔离入口](../../field-flow-studio/src-tauri/src/commands/ca_flow.rs)

- 流程原件为 [status-gate-native-export.json](../../field-flow-studio/tests/arch-aw-009/status-gate-native-export.json)，`status_gate` r1，`1000 ms`，5 个节点、4 条连线，SHA-256 为 `19c0bbccf4fd1c402866a6ee742c3c85e309615c84899a5d501ec365ab41800f`。r2 在同一隔离工作区打开 r1，将周期改为 `1200 ms` 后由 FFS 实际保存。
- 点表用归档 [DS-raw.json](../../field-flow-studio/src-tauri/tests/fixtures/arch-aw-009/DS-raw.json)，SHA-256 为 `8d70a9d04b6481aaea402b0a44d5b797d6e5ac5700fd8871b7c9113abaa2931c`。本机 PLC 逻辑标识填 `plc_line_a`，`task_status` 绑定 DB21 的 `Count`，DB 字节偏移 `2`，S7 `INT` 对应流程 `int16`。同块的 `Ready` 为不匹配的 `BOOL` 选项。HTTP 本机标识填 `backend_api`，替身目标用 `https://fixture.invalid`，无真实请求或凭据。

| 验收 | 实际操作与可见结果 |
| --- | --- |
| AC01 选版与保存 | 导入 r1 后在工作台开历史列表并打开 r1。把周期改为 `1200 ms` 时，卡头显示基于 r1 的草稿。保存为 r2 后，工作台继续编辑入口指向 r2，流程管理同一行显示 r2 最新，旧版仍可经历史打开。轮流打开 r1/r2，核对卡头、选中项和 `1000/1200 ms`。在旧版进行未保存编辑后尝试切换，取消时保留编辑。重新导出 r1 的 SHA 与原件一致。 |
| AC02 补绑定续办 | 新空 profile 从原生文件选择器选 r1。预览显示原 SHA、原身份和 PLC/HTTP 的具体缺项，导入动作禁用。由预览导入合成点表并显式建立本机目录。尝试选 BOOL `Ready`，显示 INT16 类型要求且不能保存为 `task_status`。保存 `Count` 绑定后自动回到同一预览，只剩 HTTP 未解决。进入 HTTP 表单先取消一次，验证未提交内容不生效且 PLC 已匹配。再保存 HTTP 后回到同一预览，重验通过并启用确认。整个补绑过程不重新选择流程文件。确认后打开有效 r1。 |
| AC03 取消、冲突与往返 | 在独立的空 profile 场景中保存第一项资源后取消整个流程导入，重新打开流程管理仍无新增流程，已确认的资源可见。再次选相同原件并补齐后按既有路径导入。重新选相同原件显示可复用 r1，确认后版本数不增。在预览后修改任务文件副本，验证确认被拒绝并提示重选。用相同身份但内容不同的副本验证不会直接覆盖。保存 r2 后以原生文件对话框导出并回导同一导出件，核对版本、周期、节点、连线、引用、布局、输入文件 SHA 与既有重复判定。 |
| AC04 单节点成功与归属 | 打开已保存 r1，选择 `read_status`，模式模拟，样本 `int16 = 1`。预览可见 PLC 点位、DB21 及字节偏移 `2`，运行后摘要可见值 `1`、INT16、质量、耗时、流程版本和无实际 I/O。打开 `get_info`，选取刚才保存的模拟输出，隔离替身预览解析出 `GET /status?status=1`，按原有确认操作运行后显示 HTTP `200`。摘要无需展开 JSON。展开后可核对 `actual_io=false`，两次动作只各生成一条相应节点的记录。再修改 r1 周期生成草稿、进行一次模拟，切换版本后从记录详情确认仍标为基于 r1 的草稿。 |
| AC05 失败与动作确认 | 在隔离替身中重放一次 GET 失败，再用独立合成草稿中的 POST 节点触发已有 `unknown` 场景。核对确认前无动作，原因在摘要可见，失败与 `unknown` 区分。重开同一隔离 profile，仍能读到原 `unknown` 记录且无自动重发记录。用定向检查覆盖原预览过期、绑定刷新后旧测试预览失效及旧回执无来源字段。测试和记录中无实际 I/O。 |
| AC06 原生浅色与回归 | 在 macOS 实测 WebView 内容区 CSS 像素 `1440×900`、`1024×768`。两种尺寸的浅色均检查版本选择、导入缺项与补齐、编辑器与流程 JSON、测试成功/错误摘要与展开的测试 JSON。截图核对标题、按钮字色、正文、错误、表单下拉、弹窗和 JSON 对比；以 Tab/Shift+Tab、Enter、Escape 实测焦点、禁用、取消和返回，滚动时标题及必要操作可达。两种尺寸复查深色与中英文切换的主要入口和结果，无文字重叠、关键截断、离开主题的浮层和无法达成的动作。 |
| AC07 构建与回归证据 | 以锁定依赖运行 FFS 前端构建、受影响的 Rust 与 IPC 定向检查及既有节点和合同回归。保留 AC01–AC06 的实测操作记录、关键截图、输入及导出 SHA、脱敏单节点结果、命令退出码和实际视口。核对改动符合本规格、原件字节保持一致，真实设备与业务 HTTP 调用次数均为零。若原生窗口不能取得可辨候选与操作证据，将该项记录为阻塞。 |

## 5. 获批后的文件范围和风险

| 相对 `automation-world/field-flow-studio/` | 允许的改动 |
| --- | --- |
| `src/app/flow-editor/{Workspace.vue,workspace.css,FlowCanvas.vue,locales/en-US.json,locales/zh-CN.json}` 和本目录新增的私有界面面板 | 工作台、列表、编辑器卡头、版本选择、导入预览、流程 JSON、界面样式与本模块中英翻译。对 Vue Flow 限于展示和操作入口，保持已有图模型和节点参数语义。 |
| `src/app/plc-catalog/PlcResources.vue`、`src/app/http-connections/HttpResources.vue`、`src/app/node-tests/NodeTester.vue`、新增的同模块资源表单与结果面板及 `src/services/{caFlow,caResources,caNodeTest}.ts` | 复用资源表单、导入续办、测试摘要和对应类型展示。 |
| `src-tauri/src/domain/ca_flow.rs`、`src-tauri/src/services/{ca_workspace,ca_node_test}.rs` | 仅限第 3 节的可选诊断和测试来源元数据，以及对应定向测试。沿用现有 IPC 命令、Tauri capability、持久化机制及已锁依赖。 |
| `tests/arch-aw-012/`、`CODE_INDEX.md` | 需要时在已声明工具链中增加本任务的定向合成回归。结构变化时同步源码索引。既有原导出文件和历史证据仅作只读输入。 |

按 `frontend-ui`、`i18n-workflow`、`desktop-tauri`、`code-document-indexer` 实施。若触及列明的 Rust 本地响应，按 `rust-runtime` 及 `plc-point-mapping` 的相关约定处理。草稿切换、旧预览与绑定目标变更是主要误操作风险，由明确版本标签、失效反馈和原有 Rust 复核收口。若需要扩大文件范围、改校验判定或迁移记录，回 PM 修订。回退仅恢复本任务源码差异，保留既有版本、导出、资源绑定和测试历史。通过精确候选与归档证据核对后，定向清理本任务临时窗口、服务、构建及测试配置。

## 6. Human Owner 审阅

2026-12-07（Asia/Shanghai）创建 ARCH-AW-012 r1 草案。请审阅 AC01–AC07、补绑定续办和取消行为，以及第 3 节本地诊断与测试来源元数据边界。收到「批准 ARCH-AW-012 r1」再进入实施。当前仅有 PM 规格，本轮无代码改动、候选构建或新临时资源。

### 精确范围批准

2026-12-07（Asia/Shanghai），Human Owner 在本会话明确回复：

> **批准 ARCH-AW-012 r1**

批准对应的审阅草案 SHA-256 为 `6c1f1c260b0cf4b5de7160133725756ff5d0f5cfd6e706688540b9b1206ef95d`。本次只登记批准并交 Development，范围、文件边界与 AC01–AC07 沿用审阅原文。
