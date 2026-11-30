Task ID: DAA-020
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 DAA-020 r2，待 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 在 DAA 现有普通 DB 中手工录入一个或一批 DS 支持的点位
Owner: Data Acquisition Agent
Acceptance Chain Reference: aiis-ics-arch::DAA-020 r2
Related Task: aiis-ics-arch::ARCH-ACQ-008 r2, aiis-ics-arch::DAA-019 r3

# DAA 手工录入 DS 支持的点位

## 1. 目标与基线

在 DAA 选中已有 PLC 和普通 DB 后，同一个「新增手工点」窗口支持录入一条，也可以加行一次保存多条。类型覆盖当前 DS 点位编辑器支持的 13 种类型。使用已经配置的 S7 端点及原有分组、激活和读值流程。`DEV-PLC-A / DB21` 的 LREAL 仍可作为一条录入的例子。 [DS 点位类型](../../../device-simulator/src/app/simulator/components/PointEditor.vue) · [DS 标量编码](../../../device-simulator/runtime/src/domain/typed_value.rs) · [DAA 类型与宽度](../../src-tauri/src/domain/local_configuration.rs) · [DAA 读值解码](../../src-tauri/src/infrastructure/local_decode.rs)

r1 的单条 LREAL 已在隔离 DS/S7 与 DAA 上通过独立 QA，Human Owner 最终验收仍待确认。r2 以已整合的 r1 为基线，保留已有点的 ID、归属和历史。r1 批准及验收记录各自有效。 [r1 获批规格原文](#r1-获批规格原文) · [r1 Development](tasks.md) · [r1 独立 QA](checklist.md)

## 2. 操作与数据要求

1. **录入。** 入口沿用「点位与采集组配置 → 新增手工点」。只对选中的完整普通标准 DB 启用，条件沿用 r1 的来源校验、已保存草稿及运行时版本 4。弹窗标题显示所选 PLC、DB 和 DAA 已保存的 DB 长度。默认提供一条待填行，每行含技术名称、类型和零基字节偏移。`BOOL` 显示且要求位偏移，`STRING` 显示且要求容量。显示行号和该行将占用的字节区间或位。允许继续加行或移除任一未保存行。切换类型时清除不适用的字段。批次至少有一行，每行校验通过后才可保存。取消、Esc 和点遮罩关闭均放弃尚未保存的录入。
2. **修正。** 不合格的行显示行号、字段和原因，冲突时指出另一行或既有点的占用。输入位、偏移和容量都只接受整数，界面不做隐式四舍五入。越界显示已保存的长度和容纳该行所需的最小长度。DB21 长 `8`、LREAL 偏移 `8` 时显示该行占用字节 `8–15`、至少需要 `16` 字节。按「源文件与完整结构 → 查看完整结构」修正 DB 长度，关闭后在配置栏点「保存草稿」，按新的已保存长度重新录入提交。仅改变未保存的长度不能解锁保存。普通校验失败后弹窗保留当前各行，便于就地修正。新增弹窗不自动修改 DB 长度。 [现有 DB 长度与采集操作](../../USER_GUIDE.zh-CN.md)
3. **保存和后续操作。** 点击弹窗的「保存草稿」确认各行地址，由 Rust 在一次草稿事务中提交整批。每个新点保存稳定 ID、手工来源和已确认地址，初始停用且未分组。列表按现有规则显示名称、实际类型（包括 `STRING[n]`）及 DB 字节和位。可用现有点位列表勾选多点并分组、启用，再经原有显式激活与采集流程读值。保存本身只写草稿。

| 类型选项 | S7 读取宽度与占用 |
|---|---|
| `BOOL` | 读取 1 字节，只占 `0–7` 中用户选择的一位。 |
| `BYTE`、`USINT`、`CHAR` | 1 个完整字节。`CHAR` 沿用单字节 ASCII。 |
| `WORD`、`UINT`、`INT` | 2 个完整字节，沿用现有大端有符号或无符号解码。 |
| `DWORD`、`UDINT`、`DINT`、`REAL` | 4 个完整字节。`REAL` 沿用 IEEE 754 binary32。 |
| `LREAL` | 8 个完整字节，沿用 IEEE 754 binary64。 |
| `STRING` | 显式填容量 `n`，整数 `1–254`，最终类型为规范形式 `STRING[n]`。预留 `n+2` 个完整字节，其中前两字节存声明容量和实际数据长度。内容沿用 ASCII。 |

表单复用 DAA 现有的紧凑弹窗和操作按钮。多行可滚动，标题和操作按钮仍可达。所有新增用户文案和错误在中文、英文对称提供。

## 3. 写入与兼容要求

- **批量命令。** 新增命名 IPC `daa_add_manual_points`，接收一个 `dbId`、一个 `expectedEtag` 及按表单顺序排列的 `rows`。行提供 `name`、实际 `dataType`（字符串以 `STRING[n]` 提交）、`byteOffset`，BOOL 另提供 `bitOffset`。其他类型的位偏移须为空。成功返回包含完整新草稿的 `ConfigurationView`。业务校验未通过时，返回错误码，并对可定位到行的错误附从 1 起算的行号及所需范围或冲突位置。全局 ETag 或存储错误沿用现有语义。保留 r1 的 `daa_add_manual_point` 为同一保存用例的单条 LREAL 兼容入口，沿用注册命令原有的形状和规则。
- **占用与名称。** Rust 从已保存草稿验证 DB、归属和长度。全批沿用区分大小写的技术名规则，在同 PLC 内检查重名，覆盖其他 DB、停用点、手工点与导入点。按类型宽度用检查算术确认偏移和边界，`offset + width` 不得超过当前 DB 长度和 `65536`。既有确认地址参与检查，未确认的导入点采用可验证的标准源布局确定占用，无法判定则拒绝。相邻区间允许。同字节不同 BOOL 位可共存，同位重复及整字节覆盖任何 BOOL 位须拒绝。检查同时覆盖已有点与本批各行，`STRING` 的头与预留尾部都参与占用。可保存的点数由既有 PLC、草稿及持久化容量规则决定。
- **事务与重试。** 从同一份草稿验证全批，再在现有 ETag 和 SQLite 草稿事务中一次提交。任一非法行、过期 ETag、容量不足或事务失败都不留下点、手工标记或部分修改。同一 ETag 的竞争只能有一份成功写入。提交结果未知时先阻止重试并重载草稿，逐条核对手工来源、DB、名称、规范类型、字节和位。全部吻合可向用户显示已经存在。全部不存在可在用户核对后重试。只找到其中一部分或发现同名定义不符时，显示差异并保持原批次重试阻断。不得自动补交部分行。
- **已存配置与来源。** 继续使用可选的 `manualPointIds` 和现有 Point、地址、历史以及 SQLite 表结构。无此字段的旧草稿和 r1 已保存的 LREAL 直接读回。普通保存、已有点位编辑、手工来源保护、同源更新、派生偏移预览与确认及运行验证遵守同一占用规则，允许兼容的来源更新，拒绝占用冲突、缩短越界或伪造来源。归档原文、哈希、源树及已有派生点身份保留。已保存点的独立删除不在本次范围。PLC JSON 目录 DB 继续锁定，PLC JSON v1 仍完整校验点集，凡不符合原合同的实例继续由既有路径拒绝。

正常端点连接、采集类型、REAL/LREAL 历史与上报精度，以及上报开关沿用已验证实现。人工录入针对用户从 DS 或 PLC 资料得知的地址，不探测设备地址，也不下发 PLC 写入。

## 4. 改动范围

以下路径相对于 `automation-world/data-acquisition-agent/`。花括号枚举允许的精确路径。

| 区域 | 允许改动 |
|---|---|
| Rust 适配与配置 | `src-tauri/src/{commands/local_acquisition,lib}.rs`，`src-tauri/src/{domain/local_configuration,services/local_configuration,services/local_point_naming}.rs`，`src-tauri/src/infrastructure/{plc_layout.rs,tia_source/reconcile.rs}`。用于类型、批次事务和原有保存/来源校验的必要调整。沿用原权限与 SQLite 事务。 |
| 界面与状态 | `src/app/plc/views/points/index.vue`，可将同一弹窗整理至 `src/app/plc/components/ManualPointDialog.vue`。另允许 `src/services/localAcquisition.ts`、`src/console/composables/useLocalAcquisitionConsole.ts`、`src/app/plc/locales/{zh-CN,en-US}.json`、`src/locales/{zh-CN,en-US}/common.json`。 |
| 定向回归 | `tests/point-editing.test.mjs`、`src-tauri/src/infrastructure/local_store/{tests,source_import_tests,point_naming_tests,catalog_import_tests,catalog_export_tests}.rs`、`src-tauri/src/infrastructure/{plc_layout,tia_source}/tests.rs`。原生复演脚本与夹具可使用任务自有临时目录。 |
| 说明与交接 | `USER_GUIDE.md`、`USER_GUIDE.zh-CN.md`、`CODE_INDEX.md`，保留 r1 LREAL 操作示例和现有链接入口。当前 bundle 的角色文档按 STD 更新并保留 r1 原文及证据。协调者可机械同步双语 PLAN 及任务索引。 |

范围限于 DAA 的人工录入与本地采集证明。CSV/Excel、手工创建 PLC/DB、把未列出的 S7 类型纳入手工录入、点位批量覆盖或删除、DS/S7 编解码改造、PLC JSON 合同升级、SMA、Core、MySQL、发布和现场运行另行处理。

## 5. 验收与回退

| ID | 可观察结果 |
|---|---|
| AC01 单条与多条 | 在实际页面以既有 DB 打开同一弹窗，完成一条和混合多条录入。可增删未保存行，显示所选 DB 的已保存长度、行号、占用、BOOL 位及 STRING 容量。复验 DB21 长 8 时 LREAL 偏移 8 的拒绝、修正到 16 并保存后的成功。已保存行刷新和重启后保持同样的 ID、类型、来源、地址、停用及未分组状态，活动版本和原有点未变化。 |
| AC02 校验与原子性 | 从页面及真实注册 IPC 覆盖空批次、格式错名、跨 DB 已停用点重名、同批重名、非法类型和数值、缺失或无效 BOOL 位、非 BOOL 带位、字符串容量 0/255、重复位及整字节覆盖、字符串头或尾部重叠、越界、超过现有容量、目录 DB 与旧运行时。允许同字节不同位、`STRING[1]`/`STRING[254]` 和恰好到 DB 末尾的合法范围。注入末行错误、旧 ETag、相同 ETag 并发或结果未知，逐次对比草稿与稳定 ID，验证无部分保存及重复写入。实际取消、Esc、遮罩不发起保存。 |
| AC03 实际 DS/S7 读值 | 用任务隔离的 DS 固定值和 DAA 原生注册 IPC，在同一普通 DB 录入包含全部 13 种类型的混合批次，沿用批量分组启用、显式激活、开始采集。以同一新配置版本中的历史样本验证所有类型、地址、`good` 及实际值。补测单点诊断、同字节两个 BOOL 的 `true`/`false`、整型典型正负边界（含 `INT=-32768`、`DINT=-2147483648`、`UDINT=4294967295`）、ASCII CHAR、REAL/f32、LREAL/f64 及 `STRING` 短容量和 254 容量。用隔离 DS 的声明容量与 DAA 不同的读值验证 STRING header 错误被现有解码明确拒绝。没有真实 PLC 或 POST。 |
| AC04 既有配置与来源 | 新实现重开一个由 r1 形成的 LREAL 配置和无 `manualPointIds` 的旧配置。对混合类型复验同源更新、源偏移保护和 DB 长度保留。原始归档与哈希、既有派生点、LREAL 身份、旧版本和旧样本内容及摘要保真。覆盖旧单条 IPC 回归、普通保存企图伪造来源、手动调整 DB 长度导致越界、PLC JSON 目录完整校验与现有精度/历史/POST 小数位设置回归。 |
| AC05 界面与定向回归 | 中文/英文 × `1440×900`/`1024×768` × 浅色/深色实际界面检查。覆盖多行滚动、字段切换、明确行级错误、长度修正和保存结果未知提示，确认标题、各行表单字段及操作按钮可达。运行并记录相关 Rust 配置、来源、布局、目录、解码及采集回归，`cargo fmt --check`、`node --test tests/*.test.mjs`、`pnpm build`，区分已复现的既有基线问题。浏览器 IPC 替身只做界面验证。 |

Development 与 fresh-context Verification 各用任务独占 DAA profile 和回环 DS/S7，使用合成配置及样本，按候选与各自实际命令记录证据和资源回收结果。正常入口沿用 `pnpm tauri dev`。现有 `DEV-PLC-A / DB21`、DS 策略、真实用户配置与历史供 Human Owner 手测。若活动配置需要回退，使用原有版本回退入口并保留历史。r1 二进制的手工点规则仅支持 LREAL，包含 r2 新类型手工点的配置应继续使用支持 r2 的程序。另需降级时保全当前 profile 和历史，并在独立确认后使用 r1 可读的配置副本。

Development 使用 `plc-point-mapping`、`rust-runtime`、`desktop-tauri`、`frontend-ui`、`i18n-workflow` 及 `code-document-indexer`。Human Owner 批准精确 r2 后，Development 按此范围实施并写 `developer_handoff`。独立 Verification 在 fresh context 以同一候选验证，随后交 Human Owner 最终验收。 [STD 生命周期](../../../../.codex/workflows/development-lifecycle-workflow.md)

## 6. 修订依据与范围批准记录

2026-11-27（Asia/Shanghai），Human Owner 提出「ds里面有什么类型，最好帮我都兼容了吧。就手动添加一个，顶多说测试的时候才这样设计。实际使用怎么可能只可以手动加一个值？」据此起草 r2 的 13 种类型及可一次录入多行。

2026-11-27（Asia/Shanghai），Human Owner 在本会话明确回复「批准 DAA-020 r2，按 STD 实施」。批准前规格 SHA-256 为 `fdbcb9ee6e28e1c07516929a89a8a5646ba98ece31cb48e07377cd00233b95d0`。

## r1 获批规格原文

下列围栏内保留批准后 r1 的原始 UTF-8 字节及末尾换行，SHA-256 为 `c64b2ad4dae17f7f539e97dae44405123ae5f96eb27fdfb58e2659b548168922`。原相对路径以本任务目录为起点。

~~~~markdown
Task ID: DAA-020
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 DAA-020 r1，待 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: DAA 在现有普通 DB 中手工新增 LREAL 点位
Owner: Data Acquisition Agent
Acceptance Chain Reference: aiis-ics-arch::DAA-020 r1
Related Task: aiis-ics-arch::ARCH-ACQ-008 r2, aiis-ics-arch::DAA-019 r3

# DAA 在现有 DB 中手工新增 LREAL 点位

## 1. 场景与目标

在 DAA 的「点位与采集组配置」选中已有 `DEV-PLC-A / DB21`，填写技术名 `Lreal_Demo`、类型 `LREAL` 和从 0 起算的字节偏移 `8`，将点加入当前 DB 的已保存草稿。随后使用已有点位编辑、激活和单点诊断流程，从正在运行的 DS 读取该点。全程使用现有 DAA PLC、DB、连接端点和采集组，无需重新导入 `.db`、`.udt` 或 PLC JSON。

| 当前对象 | 已知布局 |
|---|---|
| DS `DEV-PLC-A / DB21` | 16 字节。`BOOL` 在 `0.0`，`INT` 在 `2`，`REAL` 在 `4`，`Lreal_Demo` 为 `LREAL`，占字节 `[8,16)`。 |
| DAA `DEV-PLC-A / MinimalImport · DB21` | 普通 DB/UDT 来源，当前配置长度为 8 字节。原有三个点 `payload.ready`、`payload.count`、`payload.temperature` 的地址已确认，已在采集组 `G1_1000` 启用。普通保存当前会拒绝新点 ID。 |

`LREAL` 的 8 字节解码和双精度显示沿用现有实现。本任务补齐手工建点入口，并保证手工点与既有导入点可以共存。 [ARCH-ACQ-008 r2](../../../../plans/ARCH-ACQ-008-lreal-acquisition/spec.md)

## 2. 操作与持久化要求

1. **核对并保存 DB 长度。** 在「源文件与完整结构 → 查看完整结构」修改现有 DB21 的「DB 长度（字节）」为 `16`，关闭对话框后点配置栏的「保存草稿」。以已保存的 DB 长度校验新点，错误时提示所需范围。加点本身不改长度。
2. **新增手工点。** 既有完整的普通标准 DB/UDT、当前运行时支持 LREAL，且已选定 PLC 和 DB 时，在点位表旁提供「新增手工点」。表单仅需技术名、数据类型和字节偏移。显示所选 PLC、DB 与当前字节长度，类型列表首版只有 `LREAL`。点「保存草稿」即确认填写的地址。取消、按 Esc 或点遮罩关闭均不提交，已有未保存编辑先通过现有草稿操作完成。文案和错误用对称的中英文 i18n，复用 DAA 的紧凑表单和操作按钮。
3. **保存与采集。** 成功后列表显示名称、`LREAL`、`DB21 / 8` 和「手工新增」来源。地址为人工确认且无位偏移，并记录本次人工确认依据。新点初始停用、未分组。通过现有点位编辑选择 `G1_1000` 并启用，保存后显式激活。使用现有「单点诊断」对活动配置中的新点发起只读检查。正常建立连接并开始采集时可在新历史样本中看到该点。保存草稿不切换活动配置，不启动采集或上报。

关于 DB 长度、分组与激活的现有入口见 [DAA 操作手册](../../USER_GUIDE.zh-CN.md)。

### 草稿写入与校验

- 新增本地命令 `daa_add_manual_point`，输入 `dbId`、`name`、`dataType`、`byteOffset`、`expectedEtag`，返回现有 `ConfigurationView`。Rust 从受校验的已保存草稿确认 DB 归属及适用性，生成稳定点 ID 和独立的内部路径键，并复用现有草稿事务、ETag 和容量校验。前端沿用冲突处理。响应结果未知时重新读取草稿并核对点，再决定是否重试。
- 技术名沿用现有规则。长度为 1–100 个字符，首字符为英文字母或 `_`，其余为英文字母、数字或 `_`。按现有区分大小写的口径，在同一 PLC 的全部 DB 中检查重名，覆盖已停用及导入点。字节偏移必须是非负整数，按当前采集宽度校验 `offset + 8` 无溢出且不越过 DB 边界。范围覆盖的任一位已有点使用即拒绝，包含停用点、多字节点和 BOOL 位。未确认的源点用可验证的标准布局确定占用，无法判定时拒绝该次新增。先在 Rust 校验，再持久化，错误、重复请求和过期 ETag 不写入点、来源或部分状态。
- 手工来源使用配置 JSON 中可选的点 ID 集合 `manualPointIds` 保存，缺字段按空集读取，空集合省略。点定义和历史样本结构沿用现有格式。已有 `address.origin=manual` 或 `nameMode=manual` 的导入点仍按源归属处理。手工新增点的来源、归属、类型和内部路径键保持稳定。现有编辑入口可以调整技术名、人工确认地址、分组和启用，保存时继续执行同样的名称、地址和冲突校验。批量生成技术名保留手工点已确认的名称。删除整台 PLC 的既有入口同时清理该 PLC 的手工点 ID。首版不新增独立删点功能。
- 普通 `daa_save_draft` 保持对来源证据、新点身份、源叶子及目录绑定的保护，并拒绝在仍保留的 PLC 中伪造或移除手工点标记。共用写入逻辑还须拒绝具体违例，涵盖已通过其他入口提交的重名、地址重叠或 DB 长度缩短至手工点越界。只有有效手工点可走其专有的运行准入条件，导入点继续匹配源树，目录点继续校验目录绑定。仅现有支持 LREAL 的运行时版本 4 可创建和采集；无需升级旧 profile 或改变现有版本识别。

### 导入源与布局的兼容

- **保留原始来源。** `verify_db` 继续复核归档文件哈希、DB/UDT 绑定、原语义树与派生叶子的路径、类型和数量，将已核准的手工点排除在派生叶子对账之外。手工点内部键不出现在原始源树。PLC JSON 目录 DB 保留原锁定规则，界面和直接 IPC 均不能向其手工新增。PLC JSON v1 继续完整校验点集，按已有规则拒绝含不支持的 LREAL 的实例，不能略过该点后输出不完整目录。
- **保留后续操作。** 同源 `.db` / `.udt` 更新只对具备来源身份的点做匹配、删叶检查和布局失效处理。兼容更新保留手工点、它的人工地址和现有 DB 长度。若新源点按标准布局或保留地址会覆盖手工点、占用其内部路径键或导致技术名冲突，预览应指出冲突并阻止提交。仍然阻止删掉既有派生叶子的更新。
- **保护实际 DB 长度。** `plc_layout` 以源树计算派生点的理论布局，并在预览和确认时检查手工点占用。DB 含手工点时，全量确认保留用户当前配置的 DB 长度。DB21 保持 `16` 字节，原导入树的理论长度 `8` 可继续作为预览信息。会覆盖手工点地址的推算不得确认。无手工点的 DB 沿用原有长度计算行为。

当前保护和限制由下列现役入口承担。 [配置服务](../../src-tauri/src/services/local_configuration.rs) · [配置域与运行准入](../../src-tauri/src/domain/local_configuration.rs) · [TIA 源对账](../../src-tauri/src/infrastructure/tia_source/reconcile.rs) · [偏移预览与确认](../../src-tauri/src/infrastructure/plc_layout.rs) · [PLC JSON 导出](../../src-tauri/src/services/catalog_export.rs)

## 3. 允许改动的文件

路径以 `automation-world/data-acquisition-agent/` 为基准。花括号表示列出的精确文件组合。

| 边界 | 允许文件 |
|---|---|
| 配置、权威校验与来源兼容 | `src-tauri/src/domain/local_configuration.rs`、`src-tauri/src/services/{local_configuration,local_point_naming}.rs`、`src-tauri/src/infrastructure/{plc_layout.rs,tia_source/reconcile.rs}`。继续使用现有 SQLite 配置事务，无需修改表或迁移。 |
| 注册与调用 | Rust 适配和注册 `src-tauri/src/{commands/local_acquisition,lib}.rs`，前端类型及调用 `src/services/localAcquisition.ts`，草稿状态 `src/console/composables/useLocalAcquisitionConsole.ts`。复用主窗口现有应用命令入口，权限和 Tauri 配置沿用当前值。 |
| 点位界面与文案 | `src/app/plc/views/points/index.vue`、`src/app/plc/locales/{zh-CN,en-US}.json`、`src/locales/{zh-CN,en-US}/common.json`。 |
| 回归 | `tests/point-editing.test.mjs`、`src-tauri/src/infrastructure/local_store/{tests,source_import_tests,point_naming_tests,catalog_import_tests,catalog_export_tests}.rs`、`src-tauri/src/infrastructure/{plc_layout,tia_source}/tests.rs`。 |
| 操作说明与交接 | 双语 `USER_GUIDE.md`、`USER_GUIDE.zh-CN.md` 的手工新增与验收步骤，`CODE_INDEX.md` 记录新入口。本目录的三份任务事实分别由有权角色维护。协调者可根据已记录的事实机械同步 DAA 双语 PLAN 和任务索引。 |

真实 DS 工程及用户 DAA 配置、设备端点和历史数据由 Human Owner 操作。交付范围局限于 DAA 单点手工创建和本地读值。批量新增、其他手工类型、PLC 或 DB 创建、改造 PLC JSON 交换合同、DS 源码、共享协议库、S7 驱动、REAL/LREAL 精度和上报处理、Core、MySQL、SMA、现场设备以及部署另有各自的范围。

## 4. 验收标准

| ID | 操作及可观察结果 |
|---|---|
| AC01 | 在同布局的普通源 DB21 中，由点位页面手工新增 `Lreal_Demo`。DB 长度 `8` 时偏移 `8` 被拒绝，按现有路径保存长度 `16` 后同一表单可保存。列表显示 `LREAL / DB21 / 8` 及手工来源，点停用、未分组。重载草稿和重启后点 ID、范围、来源与状态相同，活动版本及原三点保持原状。提交前后无源文件导入、PLC 或 DB 增量。 |
| AC02 | 通过界面及直接调用新 IPC 覆盖空名、非法名、同 PLC 其他 DB 重名、停用点重名、负数、小数、超大值、偏移 `0`（BOOL 位冲突）、`4`（多字节冲突）、`9`（越过 16）、非 LREAL、缺失 DB、旧运行时和目录 DB。取消、遮罩关闭、过期 ETag、重复提交或两个从同 ETag 发出的并发提交均不产生重复记录或部分写入。直接调用普通保存验证来源伪造与缩短越界会被拒绝。 |
| AC03 | 使用该 DB 的原 `.db` / `.udt` 做兼容更新和偏移预览、确认。源树、旧档案内容及哈希、原三个点身份保持可验证，手工点 `8–15` 与长度 `16` 保留。分别提交会覆盖手工点的源布局或推算候选，确认回报冲突而草稿不变。检验导入点手工确认地址仍属原来源，导入叶子移除保护仍有效，目录保护与 PLC JSON v1 导出仍完整校验。 |
| AC04 | 在任务隔离的原生 DAA 中，用现役 UI 或注册 IPC 完成 `DEV-PLC-A / DB21` 同布局的创建，启用并加入 `G1_1000`，显式激活，再通过实际回环 S7 单点诊断。DS 合成固定值 `1.2345678901234567`，诊断与一次本地采集的历史详情均显示 `LREAL`、`GOOD` 和同一 binary64 值，样本以新激活的配置版本归属。原三个点仍可读取，旧版本、旧历史原始数据可读且未改写。可用原始 JSON 解码或位模式 `3ff3c0ca428c59fb` 核对精度。测试不接真实 PLC，不触发 POST。 |
| AC05 | 校验中文、英文的表单、取消、来源标记、校验和冲突提示。实际应用或浏览器运行界面检查 `1440×900` 与 `1024×768`、浅色及深色主题，浏览器外观验证可用测试替身。读取或持久化的证据仍由真实注册 IPC 和 DS/S7 检查提供。 |
| AC06 | 无新字段的旧配置和版本由新实现正常加载。基线历史样本的内容与摘要不变，已有 REAL/LREAL 值、上报小数位设置和目录合同回归通过。记录 Rust `cargo fmt --check` 与相关配置、来源、布局、目录、采集测试，DAA `node --test tests/*.test.mjs` 和 `pnpm build`。注明执行入口、候选版本及结果。 |

## 5. 环境、回退与交接

- Development 与 fresh-context Verification 各用任务自有、相互独立的临时 DAA profile 和回环 S7 模拟资源，只用合成数据。正常应用开发入口沿用 `pnpm tauri dev`。隔离验证资源与正式候选的关系、重要证据和收尾回收记录分别写入各自的任务文件。当前已运行的 DS 和用户的 DAA 数据不供自动化写入。Human Owner 最终走现有 `DEV-PLC-A / DB21`，在单点诊断中核对 `Lreal_Demo` 的 `LREAL` 类型、质量及与 DS 运行策略相符的 `11–30` 范围。两个应用可轮询到不同瞬间的值。
- 未激活时，活动版本本身可继续运行。若已激活，使用现有 DAA 回退功能回到添加前的配置版本，保留已采样历史及新草稿。含 `manualPointIds` 的草稿或活动版本需要支持该字段的二进制。若另需降级应用，沿用旧程序可读的变更前配置副本，保全当前 profile 和历史，单独确认执行。旧配置从新应用打开不要求迁移。
- 适用技术技能为 `plc-point-mapping`、`rust-runtime`、`desktop-tauri`、`frontend-ui`、`i18n-workflow` 与 `code-document-indexer`。Development 按精确批准范围实施、自检并记录 `developer_handoff`，随后独立 Verification 对同一候选记录结果，最终由 Human Owner 验收。 [STD 生命周期](../../../../.codex/workflows/development-lifecycle-workflow.md)

### 范围批准记录

2026-11-27（Asia/Shanghai），Human Owner 在本会话明确回复「批准 DAA-020 r1，按 STD 实施」。批准前规格 SHA-256 为 `4f2e37776a77b01ccc5228625823788a5dbe42a120c797e1322ef102d56b6549`。
~~~~
