Task ID: ARCH-ACQ-008
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-ACQ-008 r2，待 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: cross_runtime_capability
Capability: LREAL 双精度采集、上报与消费
Acceptance Chain Reference: 本规格第 6 节及 Development Lifecycle Workflow
Related Task: ARCH-ACQ-006 r1, ARCH-ACQ-007 r2, DAA-010 r8, SMA-001 r3, SMA-008 r3

# LREAL 双精度采集、上报与消费

## 1. r2 目标与已验证的基线

r2 补齐 SMA 应用中的历史样本映射预览。在「事实来源」选择 Core 的历史详情 GET，通过现有采集快照取得同一份样本，再在「映射配置」使用现有「测试此映射」生成目标正文。预览可核对点位的 PLC 类型、数字原文、质量和样本身份。目标值仍为 JSON number。

r1 的隔离实测已打通 DS/S7、DAA、Core HTTP/MySQL 和 SMA Acquisition 服务级预览，保留 `1.2345678901234567` 的双精度。独立 QA 的 AC02 因应用入口失败，结论为 `qa_failed`。基线 `9c30258` 已撤下旧 `acquisition_preview`、保存、推送及回读注册，前端旧模块仍留有调用。 [r1 批准规格原字节](evidence/r1-approved/spec.md) · [r1 开发交接](tasks.md) · [r1 独立 QA](checklist.md) · [当前命令注册](../../automation-world/semantic-mapping-agent/src-tauri/src/app.rs)

当前「使用历史详情接口」已能填写固定历史 ID 的 GET 地址、`/code` 条件和 `/data` 响应根。普通 HTTP 来源能按 `/points` 中的 `/pointId` 选点并筛选质量，但快照点值缺少上游 PLC 类型和采集配置版本，数组选中项也无法通过相对字段路径取得父级 `sampleId`。通用 JSON 数字解析会规范部分数字词法，前端 `JSON.stringify` 会进一步改变可见原文，例如将负零显示成零。r2 使用现有入口、快照和组包流程，加一处用于明确选择 Core 历史详情的原生读取适配和相应显示。 [事实来源](../../automation-world/semantic-mapping-agent/src/app/http-mapping/components/FactSourcesPage.vue) · [取值逻辑](../../automation-world/semantic-mapping-agent/src-tauri/src/domain/http_mapping/mod.rs) · [预览弹窗](../../automation-world/semantic-mapping-agent/src/app/http-mapping/components/PostPreviewDialog.vue) · [Core 读取路由](../../backend/app/plc_facts/api/v2.py)

## 2. 功能合同

1. **保留 r1 采集与上报合同。** r1 第 2.1 至 2.4 节继续适用，涵盖 DS/共享 TIA 边界、DAA 的 `REAL/f32` 与 `LREAL/f64`、历史原读数、配置激活、可选最多 1–6 位的 POST 舍入、冻结正文重试、Core 存取和消费者。r2 将 r1 第 2.5 节的应用预览落到以下现役入口。已整合的 r1 代码及合同快照作为 r2 的起点。
2. **通过现有事实来源锁定历史样本。** 用户使用「使用历史详情接口」保存 `GET /api/v1/acquisition-data/history/{id}`、当前成功条件与响应根。在本次选用的来源定义中保存一个可选的历史详情标识，普通来源已有配置默认沿用原行为。保留现有按稳定 `pointId` 选点、值路径和质量筛选，历史模式以实际响应核对请求的历史 ID、样本标识、点位类型与质量。复用已具备的采集值校验和原始 JSON token 读取，其中 `LREAL` 应为有限 binary64。错误响应、身份不符、非法类型和值按现有错误和快照规则处理。「测试 GET」仍为只读检查，经现有显式启动的 GET 侧发布一个快照后，可停 GET 再预览。修改来源地址或采集历史标识时沿用定义不匹配的快照防护。
3. **在同一快照保留数值和溯源。** 选中点采集时同时记录来自该历史详情的 `id`、`sampleId`、`configRevision`、点位 ID、PLC `dataType`、`quality`、坏值原因及 `observedAt`，并保留原数字 token 的独立文本表示。旧样本合法的空 `configRevision` 照实显示。SMA 配置 revision、HTTP 快照 version 和历史采集 `configRevision` 分别来自各自记录。使用原生解析取得数字原文，包括 `-0`、`-0.0` 及大写指数写法。映射参数沿用 `number`，真实 PLC 类型来自上游点位，来源点位和预览诊断中的值按原文显示。BAD 值显示缺失及质量原因，由现有必填阻断或可选省略规则处理。
4. **使用现役映射预览。** 通过应用中的「测试此映射」调用已注册的 `sma_preview_mapping`。保持现有绑定、目标字段改名、快照有效期、配置版本核对及错误反馈。展示映射实际使用的历史样本和点位，目标正文只含已配置的目标字段。请求预览的 JSON 文本由 Rust 已组包正文生成，界面直接展示，数值作为 JSON number 仍与实际来源按 `f64` 位模式一致，包括负零。来源处保留原数字 token，目标正文可使用等值数字写法。验收操作截止于预览或取消。现有发送确认和自动运行权限独立于此改动。

## 3. 本 Revision 的允许写入范围

以下路径相对 `automation-world/semantic-mapping-agent/`。r1 的源码 allowlist 保存在历史规格中，r2 新增实现以本节为限。

| 所属 | 允许范围 |
| --- | --- |
| Rust HTTP 来源和预览 | `src-tauri/src/contracts/http_mapping.rs`、`src-tauri/src/infrastructure/http_mapping.rs`、`src-tauri/src/domain/http_mapping/{mod,evaluate}.rs`、`src-tauri/src/services/http_mapping.rs`。仅涉及显式历史来源的解析、选点溯源、现有快照随附数据和已组包预览文本。复用 `domain/acquisition.rs` 已有解析校验和现有 IPC，沿用注册和调度入口。 |
| SMA 界面 | `src/app/http-mapping/types.ts`、`src/app/http-mapping/components/{FactSourcesPage,FactPointsPage,PointValuesTable,PostPreviewDialog,PreviewSources}.vue` 及 `src/app/http-mapping/locales/{zh-CN,en-US}.json`。以现有来源编辑和映射预览承载历史点位信息，共用现有弹窗、表格及双语资源。 |
| 验证与运行说明 | `src-tauri/src/services/http_mapping/{acceptance_tests,fixture}.rs`、`tests/{http-mapping.test.mjs,http-forwarding.browser.cjs}`，以及双语 `README.md`、`README.zh-CN.md` 中的现有来源和预览说明。原生联调驱动、合成配置、证据采集脚本和运行产物置于任务自有临时目录。 |

配置和快照增量使用向后兼容的可选 JSON 字段，SQLite 表结构沿用现有布局，旧快照可读。新标识只随用户保存的历史模式写入，普通来源及其映射沿用原配置。较早版本可能拒绝含新标识的配置，回退验证使用升级前的测试 profile 副本，保留新版配置和快照。正式候选沿用 r1 已整合源码，交接时核对 r1 清单及并行修改，再审计 r2 增量。发现必须改动 allowlist 外的路径或改变验收边界时，交回 PM 和 Human Owner 处理。

## 4. 验证环境与交付边界

复用获准的本机隔离 DS/S7、DAA、Core HTTP/MySQL 和 SMA profile。r2 验收时只在任务自有 SMA profile 启用隔离 Core 的读取，目标使用专用假地址或本机记录器，POST 侧保持停止。保存配置和打开窗口沿用现有无请求行为。新建或启停 Docker/MySQL、受限监听及实际环境操作按原授权边界另行处理。联调所需环境尚未获得时，记录具体 blocker 和解除条件。S7、Core 和 SMA 应用链路继续要求实际运行证据。

旧 Acquisition 回环预览、旧 push/导出、自动投递与启动、目标 POST、改变 Core API 或发布工件、SQLite/MySQL 表迁移、实际 dev 或生产切换、Windows 原生和现场 PLC 均在 r2 交付范围外。以前按 SMA-008 或 SMA-001 管理的业务验收继续由原任务处理。新增历史来源的精度和溯源可被现有映射读取，目标契约、发送权限、确认条件和启动行为沿用现有实现。

## 5. 验收标准

| ID | r2 可验收结果 |
| --- | --- |
| AC02 | 用实际 DS/S7 与 DAA 产生默认精度样本，经实际 Core HTTP 上报和专用 MySQL 存取。以同一个 `sampleId` 从 Core 历史列表找 `id`，在运行的 SMA 应用或真实注册 IPC 保存、采集与预览该历史来源。记录 `sma_latest_sources` 与 `sma_preview_mapping` 的调用、配置 revision、快照 version、上游 `configRevision` 和同一组样本标识。点位的 `LREAL`、质量、观察时间及 `1.2345678901234567` 原文可见，映射到不同的目标键时仍为 JSON number，位模式为 `3ff3c0ca428c59fb`。额外未选点位不进入预览目标正文。记录 DAA 与 Core 的既有数字和身份一致性及目标 POST 次数为零。 |
| AC02a | 通过同一现役预览路径补测 `-0` 或 `-0.0` 及 `2.000010001E+140` 等原文。源点位保留词法，目标预览用原生 JSON 文本核对数值类型、符号位与 binary64 等值。BAD 点位保留质量与原因，分别验证必填阻断与可选省略。继续验证点位缺失或错误历史 ID、旧 `expectedRevision` 拒绝，变更来源后旧快照不会冒充新数据，普通来源和旧快照仍可预览。夹具和内部服务测试提供补充证据，AC02 仍需原生应用或真实 invoke 和实际历史样本。 |
| AC01、AC03–AC06 | 保留 r1 原要求，特别是原 PLC 类型、上报舍入、数值边界、源权限、冻结字节及真实 MySQL。用已核对的 r1 原始证据、候选清单与本次差异指明仍适用的项目，对受新增路径影响的功能和回归重新验证。执行相关 SMA 定向 Rust 检查、`pnpm check` / `pnpm test` / `pnpm build`、中英文界面及原生链路验证。r1 已记录的 DS 超大目录和能源 Alembic 基线失败由 Verification 如实复核和报告，范围变化或例外接受交 Human Owner。 |

## 6. 审批与交接

| 日期（上海时间） | Revision | 记录 |
| --- | --- | --- |
| 2026-11-27 | r1 | Human Owner 曾明确批准 r1 按 STD 实施。原批准规格 SHA-256 为 `a425d161b997059ffd49482d2ae61ababff08a17d4968744cd776130a3ce3c55`，由原字节快照保留。r1 Development 交接和独立 QA 失败继续对应其原候选。 |
| 2026-11-27 | r2 | PM 草案。请 Human Owner 确认通过当前 HTTP 来源及映射预览入口补齐同一样本的 SMA 验收，并批准所列文件写入范围。 |
| 2026-11-27 | r2 | Human Owner 在本会话明确回复「批准 ARCH-ACQ-008 r2，按 STD 实施」。批准前规格 SHA-256 为 `a5fe2e84800a959f162bd39a5e3117b4fd70a15772157a40e66677ccebc7ae8c`。 |

Human Owner 已批准 `ARCH-ACQ-008 r2` 的精确范围。交由 Development 按上述增量实施并记录 r2 交接，随后由 fresh-context Verification 对同一候选验证，再交 Human Owner 最终验收。Docker、MySQL 及实际环境操作按第 4 节的授权边界执行。两份角色文档中的 r1 证据完整保留。r1 历史规格按原字节保留，其中相对链接以原任务目录为起点。

Development 和 Verification 按触达范围使用 `desktop-tauri`、`rust-runtime`、`frontend-ui`、`i18n-workflow`、`code-document-indexer`。记录验证环境、正式源码一致性、资源清理与未运行门槛。PM 阶段无临时资源。
