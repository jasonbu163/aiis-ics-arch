Task ID: SMA-011
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 SMA-011 r1，交 Development 按获批范围编写、自检并记录交接
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch.aw.sma
Classification: root
Capability: SMA 首次使用的双语操作手册与模块入口
Owner: AIIS Automation World / SMA 模块 Human Owner
Acceptance Chain Reference: SMA-011 精确 Revision 范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: SMA-001

# SMA-011《SMA 操作手册》

## 1. 目标与依据

让第一次使用 SMA 的操作者从模块 README 进入手册，按 DS → DAA → 后端「采集数据」→ SMA → 实绩的顺序完成一次受控 dev 炉温示例。每一步给出所在应用和页面、要填的值或来源、操作后的可见结果，以及异常时先查的入口。沿用 DS／DAA 手册的快速流程、顺序操作和常见问题写法；DS 建模、DAA 配置及后端来源登记引用各自指南。 [DS 操作手册](../../../device-simulator/USER_GUIDE.zh-CN.md) · [DAA 使用手册](../../../data-acquisition-agent/USER_GUIDE.zh-CN.md) · [采集数据指南](../../../../docs/acquisition-data-guide.zh-CN.md)

`SMA-001 r3` 于 2026-11-30 获 Human Owner 验收，证据覆盖专用 dev 的单次上报、同号计划回写及采集／上报双开。同日归档的补充手测覆盖 DS 字符串任务号、周期转发、运行中切到另一已有计划的任务号，以及无同号计划时的实绩回读。手册按 `/latest` 讲动态来源，历史详情用于追溯原单次验收及核对某份样本。停止顺序作为操作步骤提供，归档时的停止状态仍待 Owner 确认。SMA-011 单独审批并验收文档。 [SMA-001 r3 验收](../SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) · [补充手测](../SMA-001-cu-integration-and-scope-cleanup/checklist.md#补充手测全线联动与运行中切换任务号)

## 2. 交付范围

| 范围获批后的文件 | 交付内容 |
| --- | --- |
| `automation-world/semantic-mapping-agent/USER_GUIDE.zh-CN.md` | 中文操作手册。 |
| `automation-world/semantic-mapping-agent/USER_GUIDE.md` | 对应的英文操作手册，交叉链接到中文手册。 |
| `automation-world/semantic-mapping-agent/README.zh-CN.md` | 增加中文手册入口，必要时就近标明原历史详情示例与新手册 `/latest` 路线的用途。 |
| `automation-world/semantic-mapping-agent/README.md` | 与中文 README 对应的手册入口及必要说明。 |

任务三文件按各自阶段归属生成。SMA PLAN 与任务目录中的本任务状态和链接由协调会话同步。手册编写和验收使用仓库源码、当前发布合同及已归档记录静态复核。示例中的启动和写入由操作者在自己的获准非生产环境执行。本任务的实施、验证不启动或停止服务，不执行 HTTP 写入、修改配置或数据库、操作 PLC／DS、部署或发布。应用代码、测试、项目配置、接口、数据格式及历史任务证据均超出本次写入范围。

## 3. 手册需求

1. **R01 准备本次炉温案例。** 用一张简图交代 DS 模拟字符串任务号及炉温、DAA 采集上报、后端查询、SMA GET／POST 与计划实绩的关系。给出 DS、DAA 对应手册入口，说明如何在已加载的测试实例和 DB 核对点位、在 DAA 确认新样本和上报结果、在 Web「采集数据」确认这台 PLC 与 DB 的最新值及历史样本。准备由 MES 或第三方预先创建的两条专用测试计划，查询确认两条计划都存在且允许被更新为 `running`。计划由上游系统创建。SMA 上报实绩可回写同号计划，省略 `productionStatus` 的实绩集成请求会采用 `running`。核对 `qaTempActual1` 已启用、允许集成写入及回写计划。任务号、PLC／DB、点位 ID 和样本 ID 从当前测试环境或响应取得，归档中的值只作历史证据。 [计划与实绩指南](../../../../docs/generic-plan-performance-guide.zh-CN.md)
2. **R02 从 SMA 连接到 GET 来源。** 给出 SMA 工程普通桌面启动入口及 profile、`SMA_HTTP_ENABLED` 的实际选择依据。说明在「工作台 → 连接」填写后端地址、测试 OpenAPI、保存连接，确认目标环境实际暴露相关接口。说明在「源事实 → 事实来源」加载 PLC 与 DB 选项、选择该用例的 PLC 和 DB、使用 `GET /api/v1/acquisition-data/latest`。给出 `plcId`、`dbNumber`、响应根 `/data` 和按现行合同采用的 `/code` 等于数值 `200`；覆盖间隔、超时和保存后点击「测试 GET」的入口。无选项、空结果或测试失败时指向连接、DAA 上报和采集数据界面复核。 [采集接口合同](../../../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)
3. **R03 从当前响应配置三个映射输入。** 在「测试 GET」响应中辨认任务号字符串点和炉温数值点，经「添加所选点位」逐一进入编辑并保存，按需再次测试。两点在 `/data` 下以 `/items`、`/pointId` 和响应里的实际 ID 选中，值路径为 `/value`。再添加一个独立日期时间点，沿用炉温点的数组选择器，将值路径改为 `/observedAt`，选「含时区的日期时间」。界面自动带入的时间元数据路径和可绑定的日期时间值应各有说明。每个点的 SMA 稳定标识用于本地引用，在同一来源内唯一，可编辑；上游 `pointId` 用于找数组项，`sampleId` 用于核对样本。操作者手动比较三个取值的质量、`sampleId` 与原采样时间。SMA 提交的一个 HTTP 快照可以包含不同上游样本，此用例需见到匹配的 `sampleId` 和采样时间，必要时查同一份采集历史。 [选点逻辑](../../src/app/http-mapping/ui.ts) · [来源编辑](../../src/app/http-mapping/components/FactSourcesPage.vue)
4. **R04 配置目标和事实绑定。** 在「目标 API 配置」按已核对的 OpenAPI 设置 `POST /api/v1/integration/performances/upsert`。给出最小可编辑正文模板、参数类型、正文字段路径及业务回执条件的录入方式。说明从 OpenAPI 选择操作，若动态 `items` 无法自动生成所需参数则按实际合同手工补齐。到「映射配置」用三个来源点依次绑定 `taskNo`、`items.qaTempActual1`、`observedAt`，说明本例中的必填、启用、上报间隔和快照有效期。使用来源事实驱动切换。 [实绩合同](../../../../contracts/published/http-api/generic-task-workflow-v2/README.zh-CN.md)
5. **R05 单次验证及周期运行。** 保持周期上报停止，先在「映射执行」启动 GET 并在「事实点位」看到已提交且有效的运行快照。用「测试此映射」预览实际 URL、正文、任务号、温度、原采样时间及来源快照，检查后「确认发送一次」。说明刷新快照或配置变化时重新预览，必要时暂停 GET 并在有效期内完成确认。核对 HTTP 与业务回执、`data.outcome` 和 `data.planSync`；按任务号回读实绩及同号计划，比较温度、生产状态与实绩 `lastObservedAt`。单次确认后再开启 GET／POST 周期运行，说明如何看快照推进、每条映射最新结果与后端回读。两侧运行中在 DS「在线值」按测试实例权限普通写入第二个已准备的任务号，确认该值保持并顺次出现在 DAA、采集数据、SMA 与第二个任务的实绩／计划回读，复核旧任务没有被新任务的炉温覆盖。回读用 `GET /api/v1/integration/performances/by-task/{taskNo}` 和 `GET /api/v1/integration/plans/by-task/{taskNo}`，也可指向现有 Web 查询入口。结束先「停止上报」，等待已准入 POST 收口，再「停止采集」，核对两侧「已停止」及在途数。开始周期运行前说明启用的其他映射也可能上报，应先核对本次测试配置。 [运行页](../../src/app/http-mapping/components/RuntimePage.vue)
6. **R06 常见问题。** 至少说明五个现象及第一处检查入口。

   | 现象 | 手册给出的检查路径 |
   | --- | --- |
   | 「测试 GET」成功，事实点位仍没有运行快照或映射提示 `SMA_HTTP_SNAPSHOT_MISSING` | 到「映射执行」启动采集，看「事实点位」的快照版本、状态、错误和年龄。测试 GET 供检查响应与配置选点，运行采集成功后才提交快照。 |
   | 确认时预览失效，如 `SMA_HTTP_PREVIEW_CHANGED` | 核对所引用的快照版本和近期配置变更，在有效期内重新生成预览。必要时先停采，核对保留的最新快照年龄。 |
   | 周期 POST 返回 `422` | 在「映射最近结果」定位映射、HTTP 状态和诊断，停上报后重新预览正文，核对当前 OpenAPI 与字段启用／写入权限、类型、日期时间、数值精度和范围。周期摘要没有原始响应正文；错误详情从当前可用的后端诊断或获准的人工单次测试取得。数值规则以现行合同和部署为准。 |
   | 多次成功上报，实绩 `updatedAt` 仍相同 | 回读同任务号，检查 `unchanged`、`planSync` 和实际业务字段、状态、原采样时间是否有变化。按周期请求、业务回执和按号回读共同判断。 |
   | 三处时间看上去不同 | 分别说明采集样本的 `observedAt`（上报后在实绩回读为 `lastObservedAt`）、SMA 成功 GET 的 `collectedAt`、记录实际发生变化时的 `updatedAt`，提示按上海时间及其原始精度核对。 |

## 4. 验收标准

| 编号 | 通过标准 |
| --- | --- |
| AC01（R01–R06） | 从 SMA 中英文 README 各自进入手册，两版互链。两版步骤、表格、字段、限制、排障及历史证据一致。所有新增或修改的相对链接与锚点可达。 |
| AC02（R01–R03） | 从空白 SMA 测试配置静态走通前置核对、连接、PLC／DB 筛选、保存来源、测试 GET 到三个点位。用当前中英文 locale 和实际页面逻辑逐步核对。两个值点能按响应真实 `pointId` 找到，原始采样时间单独配置为日期时间值，同批核验有可检查的 `sampleId` 和采样时间依据。 |
| AC03（R04–R05） | 按当前目标编辑和映射逻辑静态走读，示例正文为有效 JSON，三项映射的键、类型、嵌套和时间均与当前 API 合同一致。手册说明同号计划的来源、字段写入与同步条件、省略状态的影响、GET 运行快照和明确的单次确认动作，读者能识别成功回执并按任务号回读。 |
| AC04（R05） | 按文档能查到周期两侧运行状态和最近结果，并沿 DS 普通写入、DAA 样本、后端采集记录、SMA 输入和两个任务的计划／实绩回读检查运行中切号。停机顺序和收口条件明确。引用的 dev 观察与归档记录相符，文档验收与本轮实际运行证据各自记录。 |
| AC05（R06） | 五项 FAQ 均有所对应的当前入口与判断依据。逐项检查预览失效、运行快照时效、周期摘要字段、目标 API 的 `422` 处理和业务记录 `updatedAt` 更新条件。未要求客户端自动转换温度或扩展周期失败详情。 |
| AC06（交付范围） | Development 记录 Markdown 链接和锚点、示例 JSON／启动命令语法、双语和 `git diff --check` 自检。独立 Verification 在 fresh context 按本表复核获批 Revision、正式工作树差异、交付文档、当前源码和归档证据。检查与手册范围匹配，验收不要求构建、启动或重跑链路。 |

## 5. 风险、回退与后续

- 最新值是逐点结果。SMA 以一次响应提交快照，运行时不会强制三个点匹配同一上游样本。在本例预览、开始周期运行及复核切换任务号时，由操作者对照三个取值的 `sampleId` 和原采样时间。遇到混合样本或质量无效，先查 DAA 上报及采集历史，核清后再继续。
- 单次确认或开启周期上报均可能改写实绩和同号计划。主流程使用专用测试任务，发出结果未知时先回读目标，依据当前合同核清后再考虑新请求。避免借示例覆盖历史任务或运行中的业务记录。
- 手册与当前部署不一致时，先核对启动版本、实际 OpenAPI 和字段配置。若查明需要修正软件行为，另立范围。周期 POST 更详细的失败回执展示留待单独评估。
- 文档回退以本任务四个交付文件的增量为界，保留原有 README 内容及历史验收证据。

## 6. 审批与交接

2026-12-02（Asia/Shanghai）形成 `SMA-011 r1` 草案，提交 Human Owner 批准上述四文件范围及 AC01–AC06。同日 Human Owner 明确回复「批准 SMA-011 r1」。获批草案的 SHA-256 为 `203458998d663dd5b6d031441734eda96c650a591587d588d89cd392d9a0998d`。

Development 按获批范围编写并自检，在 `tasks.md` 记录精确 Revision、正式工作树、变更及实际检查结果。交接后由 fresh-context Verification 创建 `checklist.md` 并记录独立 verdict，最终验收由 Human Owner 决定。依仓库工作流选择适用于文档与只读核对的 skill，界面用语以现有中英文 locale 及实际入口为据。 [Development Lifecycle Workflow](../../../../.codex/workflows/development-lifecycle-workflow.md)
