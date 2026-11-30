Task ID: ARCH-ACQ-008
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-ACQ-008 r1，待 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: cross_runtime_capability
Capability: LREAL 双精度采集、上报与消费
Acceptance Chain Reference: 本规格第 6 节及 Development Lifecycle Workflow
Related Task: ARCH-ACQ-006 r1, ARCH-ACQ-007 r2, DAA-010 r8, SMA-008 r3

# LREAL 双精度采集、上报与消费

## 1. 目标和当前边界

让同一个 S7 `LREAL` 点以 8 字节 IEEE 754 `f64` 从 DS 或相同布局的 S7 来源进入 DAA，经过 `plc-facts/v2` 上报、Core 存取和 SMA 的现有采集读取及映射预览。以当前 DAA 工作树已实现的 4 字节 `REAL`、`f32` 显示及上报为回归基线。两种类型沿用相同的可选上报小数位规则。

- DS 当前工作树的手工 DB 已支持 `LREAL` 的配置、运行时八字节读写和双精度显示。复用该能力建立合成测试来源。DS 的 TIA 导入和 PLC JSON 交换继续沿用现有类型范围，第 3 节仅允许为此保留兼容行为。[DS 手册](../../automation-world/device-simulator/USER_GUIDE.zh-CN.md) · [DS 标量处理](../../automation-world/device-simulator/runtime/src/domain/typed_value.rs)
- DAA 经标准 TIA 来源导入、点位配置、保存激活、采集和上报进入本期链路。共享 TIA 解析目前将 `LREAL` 列为不支持，DAA 的现役解码和上报类型校验也需接入 8 字节读取。[共享解析](../../automation-world/shared/tia-import-core/src/parser.rs) · [DAA 解码](../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_decode.rs)
- Core 现有 v2 点类型和有效浮点值校验面向 `REAL`，读取端及消费者 `read-next` 共享样本详情。SMA 的 Acquisition Rust 校验接受 `REAL`，映射预览使用已校验的源数值。本期从这些入口接入 `LREAL`，SMA-008 r3 的现有验收状态按原任务处理。[v2 数值域](../../backend/app/plc_facts/v2_domain.py) · [消费者 Schema](../../backend/app/plc_facts/schemas/consumption.py) · [SMA Acquisition 数值域](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/acquisition.rs)

## 2. 功能合同

1. **点位接入和读取。** DAA 的标准非优化 `.db` 来源可以定义 `LREAL` 并经现有点位预览、命名、确认地址、保存和激活流程配置。共享 TIA 扩展须核对 `LREAL` 八字节布局及相邻字段边界，继承现有支持范围及验证约束。用独立布局依据核对合成来源，禁止用同一段待测实现同时生成期望结果和被测结果。DAA 按 S7 大端解码有限 `f64`。缺测、错误长度及非有限值按现有点质量规则产生带原因的 BAD 和空值，禁止产生合法的近似读数。`REAL` 继续保持 `f32`。
2. **显示和上报。** DAA 的历史详情和单点诊断按点位源类型显示可按该类型往返的最短表示，类型标识沿用 `REAL` 或 `LREAL`。原始样本及现有追溯信息在样本详情可用。新采集按采集时生效的配置上报。选择「按 PLC 类型上报」时，LREAL 使用保留相同双精度位模式的数字表示，包括负零和必要的科学计数法；POST `value` 为 JSON number。点位选择「最多 1–6 位」时，只在构造 POST 时对采集数值的十进制表示舍入，采用既有四舍五入语义，中点远离零，不补尾零。该限制适用于两种浮点类型，历史和诊断继续显示采集值。高位整数、科学计数法及进位不得产生溢出、二次舍入或非法 JSON。
3. **配置与重试。** 精度策略随已激活的配置版本进入样本上下文。升级前的配置与样本、原始 JSON、摘要、队列、回执及补传身份保持原语义。历史及积压样本按采集时的规则生成正文，已有冻结请求保持原始字节和摘要，重启恢复及重试继续核查该样本的原期望值。新类型接入沿用现有 DB、来源身份、代次和时间合同，兼容使用现有 config2/runtime4 布局。
4. **Core 公共合同。** 在当前 `plc-facts/v2` 增加 `dataType: LREAL`。以该类型的有限范围验证 JSON number，正常记录复用现有 JSON 列内的浮点数字文本策略，读回生成同一合法数字词法的 JSON number。BAD 沿用空值及原因合同。样本 POST、latest、latest/browse、history 详情和消费者 `read-next` 对同一保留样本保持精度、类型和质量一致。继续按现有来源准入、样本去重、原字节摘要、事务、事件、消费者权限及游标约束办理。新旧类型可出现在同一份样本；历史旧 `REAL`、整数及其他既有类型继续按各自合同处理。
5. **SMA 接入。** 在现有 Acquisition latest、历史详情与映射预览路径支持 `LREAL`，按 `f64` 校验，预览保留源数值类型、可追溯的数字文本和质量。点位筛选、映射改名及配置版本校验继续按现有规则执行。用 SMA 应用入口或其现有 IPC 驱动验收预览，范围到目标请求正文预览为止。

## 3. 本 Revision 的允许写入范围

| 所属 | 允许范围 |
| --- | --- |
| 共享 TIA | `automation-world/shared/tia-import-core/src/{lib,parser,model,layout,naming}.rs` 及该 crate `tests/`、`fixtures/` 内直接相关的合成测试。为 DAA 提供 `LREAL` 的类型识别和布局，保持其他调用方的现有行为。 |
| DS 兼容适配 | `automation-world/device-simulator/runtime/src/{domain/plc_catalog,services/source_import}.rs` 及本运行时 `tests/{plc_catalog_import,plc_catalog_export,source_import}.rs`。PLC JSON 的 `valid_type` 调用共享 `width`，TIA 导入调用共享 `expand_db`。若共享类型扩展会改变这些接口的行为，仅允许对两处调用及相应拒绝用例做必要兼容修改。DS 手工 DB 保留现有 `LREAL` 能力，TIA 导入和 PLC JSON 导入、导出沿用既有的不支持行为。 |
| DAA | `automation-world/data-acquisition-agent/src-tauri/src/domain/{local_configuration,local_sample,point_naming,sample_upload,facts_wire}.rs`；`src-tauri/src/infrastructure/{local_decode,plc_layout}.rs`、`infrastructure/tia_source.rs` 及其 `tia_source/`、`plc_layout/` 内直接相关文件，`infrastructure/local_store/{configuration,runtime,sample_upload,sample_upload_tests,source_import_tests,tests}.rs`；`src-tauri/src/services/{local_configuration,local_point_naming,local_scheduler,local_supervisor,local_delivery_tests}.rs`；`src/{app/plc/views/points/index.vue,app/plc/locales/,locales/,console/sampleDetails.ts,console/composables/useLocalAcquisitionConsole.ts,components/console/LocalSampleDetail.vue,services/localAcquisition.ts}`，本工程 `src-tauri/tests/fixtures/`、`tests/` 内直接相关用例及双语 `USER_GUIDE`、`CODE_INDEX.md`。此范围覆盖现役采集和 v2 上报，旧 v1 接口的行为及机器合同保留。 |
| Core Backend | `backend/app/plc_facts/{v2_domain.py,README.md,README.zh-CN.md,schemas/v2.py,schemas/consumption.py,services/async_v2.py,services/async_consumption.py,crud/async_v2.py,api/v2.py,api/consumption.py}` 中与类型承载和序列化直接相关的修改，及 `backend/tests/{test_plc_facts_v2,test_acquisition_data_browse,test_acquisition_consumption_contract}.py`、`backend/tests_mysql/{test_plc_facts_v2,test_acquisition_consumption}.py` 或两测试目录各一个专用 `test_acquisition_lreal.py`。保持现役表、列、约束及已部署历史的结构，使用既有持久化机制。 |
| SMA | `automation-world/semantic-mapping-agent/src-tauri/src/{contracts,domain,services}/acquisition.rs`，`src-tauri/tests/acquisition_loopback_tests.rs`，`src/app/twin-facts/{api,components,store,views,locales}/` 内直接相关的读取与预览显示，及本工程 `tests/` 内直接相关用例。 |
| 公开合同 | `contracts/published/http-api/plc-facts-v2/` 双语 `README` 和新增 `openapi-acquisition-dev-r5.json`、`schema-acquisition-lreal-r1.json`、`vectors-acquisition-lreal-r1.json`；`contracts/published/http-api/acquisition-consumers-v1/` 双语 `README` 和新增 `openapi-lreal-r1.json`、`schema-lreal-r1.json`、`vectors-lreal-r1.json`。新增快照说明基线与 additive 兼容边界，保留已发布 JSON 工件原字节，既有 URL 与协议版本标识继续使用。 |

仅有本任务的 `tasks.md`、`checklist.md` 由所属角色在各自阶段建立。状态索引由主协调者同步。DS 和其他任务的工作树可能尚未提交，开发和复核须在接手时记录候选基线及既有差异，沿其上进行增量修改，不能覆盖他人改动。若需扩展 allowlist 或改变验收边界，先交 PM 修订并重新取得 Owner 范围批准。

## 4. 验证环境与边界

- 以 macOS 源码开发环境为首轮目标。受控联调用自有临时 DAA/SMA/DS profile、合成 `.db`、本机回环 DS/S7 和 Core HTTP，Core 采用专用隔离 MySQL 8.4 兼容布局及仅限测试的来源/消费者配置。目标、端口及资源归属在执行时记录验明。库内写入仅为获授权的合成测试。环境分阶段获取时，可先运行无数据库测试、回环替身和双语 UI 校验，并标明证据边界。
- 复用已获准使用的隔离验证资源。需要新建或启停 MySQL/Docker、取得受限的本机监听权限时，按适用规则在执行前另行确认。无法执行的必需联调记录具体阻塞和解除条件，替身测试不替代实际隔离 S7 与 MySQL 存取。Windows 原生和现场验证留在后续门槛。
- `LREAL` 对仍按旧类型声明校验的接收端是新增类型。隔离验证先核对 Core 和 SMA 的类型支持，再激活 DAA 的 `LREAL` 点。环境失配时保留原样本、上下文及待传正文，待兼容版本就绪后按现有规则恢复。实际环境采用另行确认。
- 既有用户库、真实 PLC、开发或生产服务切换、真实业务 POST、SMA 自动投递、增加数据库权限、部署、发布、数据库迁移及数据回填均在本期范围外。现有来源验证、消费令牌、授权及回执规则继续生效。

## 5. 验收标准

| ID | 可验收结果 |
| --- | --- |
| AC01 | 在 DS 手工 DB 保存、重开并运行 `LREAL` 点，用同一物理布局的标准 `.db` 来源在 DAA 普通入口完成导入预览、命名、地址确认、激活和读取。检查 `LREAL` 的 8 个大端字节与相邻 `REAL` 或整数点无重叠，布局溢出、越界及非适用布局继续被现有规则拦住。同库示例 `1.2345678901234567` 的 DAA 单点诊断和历史都按双精度呈现，原始历史样本可读。同一 `.db` 在 DS TIA 入口仍按既有规则拒绝 `LREAL`，DS PLC JSON 入口仍拒绝导入含 `LREAL` 的目录或为含该点的实例生成导出文件。 |
| AC02 | 默认模式下，隔离链路 `DS/S7 → DAA → Core POST → latest/历史详情 → SMA Acquisition → 映射预览` 用一次合成采集证明 POST 为 `LREAL` JSON 数字、SQLite 原值和从 HTTP 及预览读回的 `f64` 位模式均与源一致。Core 的 latest/browse 和已授权 `read-next` 读取同一事实也保留类型、合法数字文本及质量。通过实际 MySQL 写读而非仅凭 Schema 或替身核对结果。 |
| AC03 | 经普通点位编辑分别保存「按 PLC 类型上报」、`1`、`4`、`6` 位；激活后收集新样本。示例 `23.456789012345` 在历史和诊断保留原读数、4 位 POST 为 `23.4568`，另覆盖负值、正负中点和舍入进位。超出 1–6 的配置被拒绝，切回默认后新样本按类型上报。核对配置生效边界、已有 REAL 的舍入结果，及点位编辑与样本显示的中英文键。 |
| AC04 | 受控向量覆盖 `-0.0`、有限最大值、次正规小值、科学计数数字，正常模式可按 `f64` 往返并接受现有后端文本存取。覆盖缺测、错误长度、NaN 和正负无穷的采集质量，以及过范围、非数字、错误质量和值组合的 HTTP 拒绝，无部分样本或消费事件。已有 REAL 的 4 字节及 `f32` 边界用例、其他点类型和错误语义通过回归。 |
| AC05 | 对版本切换前后的旧 REAL 与新 LREAL 分别验证积压待传、已冻结未确认、重启及重试。保持原样本标识和已冻结的正文、摘要及入库去重，重复提交得到既有 `duplicate` 回执，变更同标识正文继续触发既有冲突。核对源拒绝、未授权消费者、游标与 ACK 流程回归，以及真实业务目标从未收到测试请求。 |
| AC06 | 静态检查、相关 Rust 定向测试和 Tauri 编译、前端 `pnpm build` 与界面验证、Backend `uv run pytest` 相关单元/合同及隔离 MySQL 验证通过。共享 TIA 与 DS 定向回归覆盖 DS 手工 `LREAL` 的保留、DS TIA 和 PLC JSON 对 `LREAL` 的拒绝，以及既有类型的导入和导出。验证新旧机器合同文件与实际响应、双语文档和链接，逐字节核对旧发布工件。记录候选和正式源码一致性、命令与环境、遗留门槛、资源保留与清理。 |

## 6. 审批与交接

Human Owner 已批准 `ARCH-ACQ-008 r1` 按 STD 实施。交由 Development 按已批准范围实施，并在 `tasks.md` 记录自检和 `developer_handoff`。随后由 fresh-context Verification 复核同一候选并记录 `checklist.md`，最后由 Human Owner 验收。Docker 生命周期和实际环境操作继续按第 4 节的授权边界执行。

| 日期（上海时间） | Revision | 批准记录 |
| --- | --- | --- |
| 2026-11-27 | r1 | Human Owner 在本会话明确回复「批准 ARCH-ACQ-008 r1，按 STD 实施」。批准前规格 SHA-256 为 `dacb2c2534bf928a17e98aeafe36a08517ff0d5a597644759a500b98937b7f84`。 |

Development 和 Verification 按实际触达面使用 `plc-point-mapping`、`rust-runtime`、`backend-arch`、`frontend-ui`、`i18n-workflow`、`code-document-indexer`。按实际需要补充原生 Tauri 或隔离环境相关 skill。临时资源优先位于 `/private/tmp`，证据记录到所属文件后回收任务自有资源。本 PM 阶段无临时资源。
