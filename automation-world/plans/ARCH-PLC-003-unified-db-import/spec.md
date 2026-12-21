Task ID: ARCH-PLC-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Development for aiis-ics-arch::ARCH-PLC-003 r1 phases A and B only
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: TIA 多 DB 自动建草稿、完整布局与长度、块号后补及跨应用点位交接
Owner: Automation World
Acceptance Chain Reference: 本任务精确范围批准 → Development → fresh-context Verification → Human Owner 终验
Related Task: aiis-ics-arch::ARCH-PLC-001, aiis-ics-arch::ARCH-PLC-002, aiis-ics-arch::FF-006, aiis-ics-arch::FF-007

# ARCH-PLC-003 r1 · 从 TIA 源文件到可用点表

**用户选择文件后即可预览所有 DB，确认后批量建草稿。允许先不填块号。** 每个 DB 分别计算长度，编号、地址和容量通过检查后才可进入运行或交换。r1 已批准交付下文 A、B 两阶段。C、D 另审。

## 1. 改造前盘点

按当前仓库入口与调用代码分类。源文件中可同时包含类型和数据块。离线扫描遇到未写容量的 STRING，临时补容量后可关联三个类型，展开在 UDT 数组内再次遇到数组时失败。仅在内存改变结构后得到估计规模 **778 个叶子**（BOOL 34、INT 481、REAL 251、STRING 12）。该数用于构造合成回归，尚无原块地址、容量、长度或运行证明。

| 影响 | 模块及当前证据 | 处理 |
| --- | --- | --- |
| A 直接修改 | [共享解析](../../shared/tia-import-core/src/parser.rs)、[布局](../../shared/tia-import-core/src/layout.rs)、[命名](../../shared/tia-import-core/src/naming.rs) | 现有显式 STRING、数组展开及地址限制涉及三处。技术名还依赖 DB 号。统一解析、布局和长度规则，保留原配置解释方式。 |
| A 直接修改 | DS [源导入](../../device-simulator/runtime/src/services/source_import.rs)、[地址确认](../../device-simulator/runtime/src/services/layout.rs)、[点位页](../../device-simulator/src/app/simulator/views/points/index.vue)、[输入清单](../../device-simulator/source-inputs.json) | 现有默认编号与长度、策略区域、模拟内存、版本加载、初值和导出都受影响。共享库变更须核对固定输入。 |
| A 直接修改 | DAA [导入对账](../../data-acquisition-agent/src-tauri/src/infrastructure/tia_source/reconcile.rs)、[准入及分段](../../data-acquisition-agent/src-tauri/src/domain/local_configuration.rs)、[调度](../../data-acquisition-agent/src-tauri/src/services/local_scheduler.rs)、[样本](../../data-acquisition-agent/src-tauri/src/domain/sample_upload.rs) | 当前导入需要正块号。区分完整定义、实际启用点、采集组、本地样本和上报。检查手工点、存储、历史回执和中断恢复。 |
| B 直接修改 | [DS 点表](../../device-simulator/runtime/src/domain/plc_catalog.rs)、[DAA 点表](../../data-acquisition-agent/src-tauri/src/domain/plc_catalog.rs)、FFS [目录](../../field-flow-studio/src-tauri/src/domain/ca_catalog.rs)及[节点测试](../../field-flow-studio/src-tauri/src/services/ca_node_test.rs) | 三方交换 aiis.plc_points v1。FFS 增加源文件建表，保持目录、逻辑点和流程分层。现有真实 S7 节点读取限 INT。 |
| B 引用与兼容，C 容量联动 | SMA [事实来源](../../semantic-mapping-agent/src/app/http-mapping/components/FactSourcesPage.vue)、[回环](../../semantic-mapping-agent/src-tauri/src/domain/acquisition.rs) | HTTP 来源按 PLC、DB 和稳定点 ID 取值。补目录辅助选点及失配提示。回环有独立选择、映射和正文预算，不能外推为所有 GET 的限制。 |
| B 兼容，D 运行时扩展 | [Rust](../../field-flow-rust/src/config/catalog.rs)、[C#](../../field-flow-csharp/src/FieldFlow/Infrastructure/Configuration/CatalogReader.cs)、[Python](../../field-flow-python/src/field_flow/config.py)、[C++](../../field-flow-cpp/README.zh-CN.md) | 前两者有独立 ff.plc，Python 使用自身配置，已实现的 S7 路径以 INT16 为主，C++ 待实现。点表 JSON、[流程 JSON](../../../contracts/demands/ca-field-flow-v1/README.zh-CN.md)、运行配置不可互换。 |
| A/B 兼容，C 联动 | [平台采集合同](../../../contracts/published/http-api/plc-facts-v2/README.zh-CN.md)、[请求校验](../../../platform-world/backend-python/app/plc_facts/schemas/v2.py)、[来源授权](../../../platform-world/backend-python/app/plc_facts/models/source_registry.py)、[注册维护](../../../platform-world/backend-python/scripts/plc_facts_maintenance/source_registry.py)、[采集前端](../../../platform-world/frontend-javascript/src/app/acquisition-data/composables/useAcquisitionScope.js) | 改号影响来源授权、latest、历史、查询选项和前端筛选。r1 只用离线契约验证。全量上报需重新评估写入、存储、读取及展示。 |
| 兼容核查 | [消费合同](../../../contracts/published/http-api/acquisition-consumers-v1)、[观测证据](../../../platform-world/backend-python/app/plc_facts/services/observation_evidence.py)、[观测配置](../../../platform-world/backend-python/app/equipment_observation/profile.py)、[历史实绩服务](../../../platform-world/backend-python/app/performance/services/_sync_process_common.py)、[投影注册](../../../platform-world/backend-python/projection/registry.py) | 按绑定检查历史证据与旧编号。历史实现中的固定编号只记为潜在依赖，不能推断处于生产调用链，也不自动重写。 |
| 无直接改造依据 | [CU](../../console-ui)、[旧兼容入口](../../field-flow-studio/README.zh-CN.md)、[PW C#](../../../platform-world/backend-csharp)、[AIW](../../../ai-world) | 复用 CU 现有组件。旧 YAML 迁入、旧 FFS 入口只做兼容回归。未发现需要在这些模块新增解析器的依据。 |

## 2. 已批准的交付顺序

**A 先完成共享核心、DS 和 DAA。B 再完成 FFS 建表、SMA 选点与跨端验证。** 两阶段同属 r1，均须验收。先用匿名夹具固定输入和独立预期，再改核心和各应用，最后验证历史兼容。保持[共享目录设计](../ARCH-PLC-001-shared-plc-point-json/spec.md)与[导出行为](../ARCH-PLC-002-plc-json-export-feedback/spec.md)。不改变 [FF-006](../FF-006-rust-flow-json/spec.md) 既有验证结论或代替 [FF-007](../FF-007-ffs-s7-flow-roundtrip/spec.md) 草案的整流联验。动手前核对 [AW PLAN](../../PLAN.zh-CN.md) 所列在途任务和同文件未提交修改，隔离候选并保留原证据。

### A · 从源文件创建可保存的 DB

**R01 多源扫描。** 选择一个或多个 .db/.udt 后自动扫描。逐 DATA_BLOCK 生成默认勾选的新增候选，名称用声明原名。TYPE 只提供依赖。唯一直接或间接引用自动关联，跨文件与声明顺序无关。同名类型须选来源，缺失、循环、语法或资源超限定位到文件、行和完整路径。无 DB 时说明原因。预览逐块显示新建、更新、跳过或阻塞、依赖、点数、长度、块号及变化。用户可取消勾选，选中批次一次确认原子保存，取消、过期、任一选中项失败均不写入。

**R02 重导。** 在当前实例或 PLC 内按已有来源绑定和稳定 ID 判断。重复原件显示无变化，同名、同号或多个匹配只提示候选，禁止自行覆盖。更新须显式指定目标，预览新增、删除、类型或地址变化及受影响引用。兼容叶子沿用 ID、显示名、人工地址和策略，冲突要求人工处理。文件、选择、目标或草稿版本变化令旧预览失效。重启能恢复草稿、依赖选择与来源版本。

**R03 类型与布局。** 在共享核心增加可识别版本的解析及布局规则。支持一维数组经 UDT/STRUCT 再包含数组、非零和负下界、位数组及中文和带符号引号字段。路径保留字段和每级真实下标。直接多维声明、未知语法仍明确拒绝。保留文件、深度、数组、总节点、叶子、字节预算，递归展开前检查乘积和溢出。沿用每数组最多 1024 项、深度 8、展开最多 4096 叶及消费端整 PLC 限额。

按 [Siemens STEP 7 V20 的 STRING 声明规则](https://docs.tia.siemens.cloud/r/en-us/v20/declaring-the-block-interface/declare-block-interface-in-the-textual-view/declaration-of-string-and-wstring?contentId=6Q5z00WjErlPemxQEz0H7g)，未写容量的 STRING 在目标标准布局中按 STRING[254] 解释，显式 n 取 1–254，占用 n+2 字节。保留显式或默认来源。用独立、可追溯的 TIA 标准非优化布局样本确认默认容量、BOOL 位打包、奇偶串、数组步长、结构起止对齐与尾部填充。不得用初值长度、测试替代值或同一算法生成的预期自证。证据不全时显示待核对并阻断相关自动地址确认，AC03 不得通过。优化、未知布局或不完整结构不猜地址。

**R04 长度。** 逐 DB 独立计算，界面默认自动，空草稿不填长度。完整标准结构按布局末端含尾部填充求理论长度。手工点的最小占用取所有已定位点的最大结束位置，含停用点、BOOL 所在字节、字符串头和既有策略区域，空隙不累加。自动模拟长度向上取偶字节，新增或移动时自动扩容。删除或缩短只更新最小值，收缩已分配空间须预览确认。显式预留及 JSON 已声明边界受保护，越界先提示，禁止静默扩展外部声明、覆盖手工地址或越过 65536 字节。部分点位仅表示最小需求，DAA 不据此认定真实 PLC 长度。完全未定位或缺失容量时标待定。冲突、重叠、非法位号和越界阻止确认。

**R05 后补及修改块号。** 新源无可信编号时默认留空，允许多个未编号 DB，禁止用 0、1 或文件名猜号。DS 可显式选择分配空闲号。草稿允许浏览、编辑描述、地址和模拟策略，保存重开仍显示待配置。DB ID、点 ID 与块号分离。填号后校验同 PLC 内 1–65535 及唯一性，重算依赖块号的技术名并校验全命名空间，保留人工名。改号预览旧新值、名称、地址确认、分组、规则、外部授权和映射影响，区分可检测的本机绑定与须人工核对的外部绑定。失效引用须重新确认。禁止按同名跨系统自动改绑。

待定项不得进入运行版本、加载、采集、上报或真实测试。完整 PLC 导出遇到任一未就绪 DB 整台拒绝，不删点绕过。既有已加载版本与其他 PLC 不受编辑影响。旧样本、待发队列及回执保持原编号、版本和来源，变号后重新核对来源授权及代次。保持历史草稿、已确认地址、已保存版本可读，不用新布局重解释旧版本。

**R06 DS 初值。** 默认沿用现有行为。可选预览并采用可安全解析的标量字面量，按类型默认、字段声明、明确路径赋值顺序列出最终值和来源。校验范围、容量、编码、路径及重复赋值。表达式、未知语句或冲突不得执行或静默套用，允许放弃整批初值只导结构。保护已有人工覆盖。初值经策略确认及正常版本加载才影响模拟，DAA、SMA、FF 不执行源赋值。

**R07 DAA 准入。** 完整点表可保存。单独显示总点数、启用数、组和超限原因。runtime4 同一 DB 的启用点归一个组，最多 512 点。按实际读取计划核对 200 字节切段、每组最多 32 段和 6400 字节、单 DB 估算 2 MiB、组 4 MiB，以及 v2 单完整样本 512 点、正文 524288 字节。超限可留草稿，明确阻止不合规激活或发送。允许用户显式选择符合预算的启用集，禁止默认截取、伪造 DB 或跨组拼样本。跨段长串按同轮完整字节重组，缺段或坏头不产出正常值。保留旧运行版本原有预算。

### B · 同一份点表的下游使用

**R08 FFS。** 在 PLC 与点位入口复用 R01–R05，共享解析库，不复制算法。区分本地草稿与已确认目录。保留既有导入 v1 路径、逻辑引用和版本。目录更换或改号后列出失效绑定，重新校验后才允许测试。完整目录可展示本次四类点。运行不支持的类型在绑定或真实测试前明确拒绝，保持原写入限制。

**R09 SMA。** 增加可选只读 v1 点表辅助选点，展示 PLC、DB、路径、类型和显示名。以实际 HTTP 来源和稳定 pointId 为取值依据。外部目录 ID 与本机 ID 不同时要求可验证的映射或人工选定并测试。未匹配、改号、类型变化须提示并阻止受影响的映射继续上报，既有无目录 GET 流程保持兼容。回环分别校验点、映射、选择各 512 上限和 512 KiB 正文预算。SMA 不维护第二份物理地址或连接 PLC。

**R10 交换兼容。** 已确认的一台 PLC 一份完整 v1，保留来源身份、双语名、地址、长度、禁用项与本地 ID 映射。检查 DS→DAA→DS 与 FFS、SMA 读取同份数据。v1 无法表达的类型（如 LREAL）整台明确拒绝。验证 FF 既有配置、支持类型及拒绝路径，不把识别目录等同于驱动读写。

## 3. 验收与证据

| 编号 | 必须观察到的结果 |
| --- | --- |
| AC01 · R01–02 | 同文件三类型一 DB、跨文件多 DB、同名选择、缺失、循环、取消、重导、并发过期和失败回滚。逐项核对选择、差异、保存前后 ID 与重开结果。 |
| AC02 · R03 | 未改写的匿名同构输入直接展开 778 叶，四类计数与预先编制清单一致，双层索引首尾路径正确。超预算和直接多维输入有定位诊断。 |
| AC03 · R03–04 | 对照独立 TIA 预期逐叶核对路径、类型、字节、位、宽度和整块长度。另测手工 BOOL 0.0、INT 2、REAL 4、STRING[10] 8 得最小 20 字节，REAL 100 扩至 104。删除、预留、停用、空块和边界均符合 R04。 |
| AC04 · R05 | DS、DAA、FFS 原生各保存两个无号草稿并重开。补号、冲突、改号、撤销、旧版本恢复。核对稳定 ID、技术名、禁止动作、旧历史及既有活动配置不变。 |
| AC05 · R06 | DS 分别测试不导初值、合法覆盖、冲突、越界、恶意表达式。隔离模拟内存结果符合预览，零脚本执行。 |
| AC06 · R07 | 778 点完整草稿可重开。512 点在其他预算内通过，513 和 778 全启用明确拒绝。覆盖跨组、段数、字节、编码估算和正文各自边界及超一。隔离回环读取跨段串并注入缺段，核对样本和失败状态。 |
| AC07 · R08–10 | 同一完整 v1 跨端逐点比对，含 778 点定义及明确的合规启用集。验证未编号、缺点、未知类型、错绑和跨代次回归。FFS 源导入与目录结果一致，SMA 在合成 HTTP 下验证选点、失配阻断、回环限额及旧配置。 |
| AC08 · R05、R10 | 原生中英文关键流程及取消无副作用。对照已发布 schema 和合成查询验证旧号历史仍归旧来源、新号未授权不自动沿用。旧目录、FF 既有配置和流程各自按原入口验证，给出支持与拒绝矩阵。 |

开发和独立验证分别记录正式候选、工具链、输入摘要、期望来源、命令、退出码及限制。浏览器不能替代桌面文件选择和持久化。仅使用合成数据、隔离 profile、环回模拟器及 HTTP 夹具。禁止把客户文件、真实参数、名称或日志写入仓库。缺少必要的独立布局证据或原生验证时记录阻塞，不把单元测试当作全链通过。

## 4. 独立后续范围与决策

- **C · 超过 512 点的完整采集。** 建议优先设计显式新版本，保持一 DB 一轮一完整样本，以 778 点全启用为最低验证场景。先测读取段数、整轮时限、最坏编码、存储、队列、请求和响应体，再共同确定有界上限。涉及 DAA、PW 采集接口与合同、注册授权、历史与最新值、消费 API、前端及 SMA 回环。旧 v2 仍按原限额。新旧组合须协商能力或明确拒绝，测试 512、513、778、新上限及超一、重试去重、无部分可见和历史隔离。若单报文不可行，另审分片重组及原子发布。未批准前不改合同或容量。
- **D · FF 执行扩展。** 优先 Rust，再评估 C#、Python，C++ 随自身实现。明确目录到运行配置的转换、逻辑 ID 对照和读写权限，逐类型验证 BOOL 位、INT、REAL、STRING 的编码、质量和失败关闭，分别验收解析、模拟、读取与写入。LREAL 等超出 v1 的类型另审版本。各语言独立构建，不能互相代验。

## 5. 允许修改的范围、回退与批准

r1 精确批准后，A/B 仅限 AW 的 shared/tia-import-core、device-simulator、data-acquisition-agent、field-flow-studio、semantic-mapping-agent 下上述能力直接涉及的源码、IPC、应用内双语文案、合成测试及夹具、必要本地依赖声明与锁、DS 固定输入清单、相应双语手册和代码索引。历史固定清单保留可复核副本。FF 各运行时、PW、合同及其他模块只读验证。不得调整公共 CU、旧任务、数据库结构或历史数据，不发布、不部署、不访问真实设备及业务服务。若需存储迁移、公共合同变更或扩大范围，先返回 PM 修订并重新批准。

新草稿须有明确版本，旧客户端遇未知版本应拒绝覆盖。回退前保留新草稿并切回上次兼容的已保存版本，核对加载状态、绑定及未决回执。禁止清库、批量改号、重放真实请求。临时资源分别落在仓库 .local/ARCH-PLC-003/ 下，终验后核对整合及证据再定向清理。

执行按 aiis、project-governance、plc-point-mapping、rust-runtime、desktop-tauri、frontend-ui、i18n-workflow，跨端字段核对使用 interface-lineage-audit。采用各工程锁定的 Cargo、pnpm、uv 或 .NET 工具链。Development 批准后创建 tasks.md，交接后由全新上下文 Verification 创建 checklist.md，QA 与 Owner 终验分开。

**r1 · draft（历史）**　依据本次讨论和源码盘点提出 A/B，C/D 单列。草案提交时未获 Human Owner 范围批准，未实施、未验证。建议批准措辞为「批准 aiis-ics-arch::ARCH-PLC-003 r1，按 A、B 执行，C、D 另审」。

**r1 · owner_approved · 2026-12-21（Asia/Shanghai）**　Human Owner 原文「批准 ARCH-PLC-003 r1，先按 A、B 阶段执行，C、D 另审。」按本版原范围交接 Development 执行 A、B。C、D 未获批准。独立验证及 Human Owner 最终验收待后续记录。
