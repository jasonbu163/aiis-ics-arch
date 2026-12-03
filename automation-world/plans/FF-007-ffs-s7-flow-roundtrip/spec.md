Task ID: FF-007
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM 草案交 Human Owner 精确批准后进入 Development 和独立 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 用既有 S7 模拟链路验证 FFS 实际导出的一条只读流程在 Rust Field Flow 执行并回导
Owner: Field Flow
Acceptance Chain Reference: FF-007 r1 范围批准 → Development developer_handoff → fresh-context Verification → Human Owner 最终验收
Related Task: FF-004 r2 A; FF-006 r1; ARCH-AW-009 r2; ARCH-AW-010 r3

# FF-007 r1 · FFS 导出、Rust S7 执行与回导

## 1. 目标与当前事实

2026-12-03（Asia/Shanghai），Human Owner 将 DS、DAA 的新增功能列为后续方向，优先完成 Field Flow 链路。r1 草案使用当前 S7 模拟能力，跑通 `FFS 原生导出 → Rust FF 读取并执行 → 同一文件回导 FFS`，用于 ARCH-AW-009 r2 AC13 的联合验证。FFS 的其他原生交互按其独立验收记录推进。 [ARCH-AW-009 AC13](../../../plans/ARCH-AW-009-ca-flow-editor-json/spec.md#9-可复现实施顺序与验收) · [FFS QA2](../../../plans/ARCH-AW-009-ca-flow-editor-json/checklist.md#qa2--replacement-candidate-independent-verification)

FF-004 r2 A 已接受 macOS arm64 回环环境的 Rust S7 INT16 和每 PLC 一个 `ff.plc` JSON 的目录。既有 `Devices` 可经同一设备 owner 提交只读请求。FF-006 r1 独立 QA 通过 HTTP 输入 `ready: bool` 的四节点流程，待 Human Owner 最终验收。当前图加载器只接受 HTTP 入口、空 query 和布尔条件，运行接线在纯图场景会清空 PLC owner 配置。FF-007 拟增加 FFS 实际流程所需的 S7 入口、整数条件与条件成立后的 GET。 [FF-004 验收](../FF-004-plc-json-catalog-and-multi-plc/checklist.md) · [FF-006 验收](../FF-006-rust-flow-json/checklist.md) · [只读设备](../../field-flow-rust/src/services/devices.rs) · [图加载](../../field-flow-rust/src/config/flow_json.rs) · [YAML v2 装配](../../field-flow-rust/src/config/runtime_v2.rs)

验收输入为已归档的 FFS 原生导出 `status_gate` revision `1`，文件 SHA-256 `19c0bbccf4fd1c402866a6ee742c3c85e309615c84899a5d501ec365ab41800f`。该原件复制到联验目录后保持原字节，FF 加载和 FFS 回导均用此 SHA 对账。 [FFS 原生导出](../../field-flow-studio/tests/arch-aw-009/status-gate-native-export.json) · [导出来源](../../../plans/ARCH-AW-009-ca-flow-editor-json/tasks.md#native-webview-and-io-evidence)

## 2. r1 范围与运行约定

| 要求 | 拟批准内容 |
| --- | --- |
| R01 文件与预检 | 继续以 YAML v2 的 `flow_files` 和显式 `--flows-dir` 选择文件，保持原路径、大小、结构、版本及总流程数限制。接受 `aiis.flow` v1 中一条 `plc.read → condition.compare`，`true → http.request → end`、`false → end` 的五节点图。两端节点结果为 `matched`、`not_matched`。边确定执行顺序，节点名称、数组顺序和可选布局只按现有语义校验。接受形状和绑定合规的图，原件 SHA 用于联验追溯。错类型、未声明引用、坏边、循环、未知节点或写操作在接触状态、日志及外部连接前拒绝并定位。 |
| R02 本机绑定 | `plc_ref`、`point_ref` 直接匹配 v2 `ff.plc` 中已启用的 S7 设备和 `int16` 点，并要求已有 `plc_runtime` 预算。`eq` 左值引用本轮 `plc.read.value`，右值为 `int16` 类型且数值在 −32768 至 32767 之间。HTTP `endpoint_ref` 匹配 `flow_http_endpoints` 中本机持有的 `id` 与 `base_url`。该形状用于 S7 状态图。FF-006 的条目仍各自提供 `source_id`、`input_max_age_ms`。两套条目均闭合，按图所需条目形状校验，允许在同一份配置中共存。 |
| R03 每轮 S7 读取 | 复用现有设备 owner、队列、超时及退出。S7 图在装配时取得所需只读设备，和同设备手写读流共享连接。原 HTTP 图保持零 PLC 依赖。每轮读取一次，按当前轮成功且质量良好的 `value` 做整数比较。读失败或质量无效时记该轮错误，零 GET。上轮读值、超时和缺失值均不得进入本轮比较。 |
| R04 分支和 HTTP | `false` 当轮结束，等本轮完成后按文件的 `interval_ms` 触发新读。`true` 才执行一次 GET，query 含一个通过 ID 校验的键，值绑定同轮 `plc.read.value` 并以整数文本编码。原件的键为 `status`。使用既有受限相对路径与已绑定 origin。沿用连接池及等候、总超时和响应大小预算，关闭代理、重定向与自发重试。状态 GET 成功口径为 HTTP `200` 和有界 UTF-8 JSON 对象，正文不进入比较或后续节点。状态、超时、正文错误均记当轮失败，下一轮重新读。联验使用现有 `dry_run` 模式。 |
| R05 证据与保护 | 复用 `flow_json_round` 的流程 ID、revision、文件 SHA、round ID、结果和错误键。S7 图另关联节点、设备、点位、读请求 ID、样本质量及实际收到 S7 应答的 `received_at`（`+08:00`），与轮次记录时刻分开。值在脱敏测试证据中以夹具观察核对，运行日志避免完整 HTTP 正文、凭据和真实设备数据。新图无 PLC 写、HTTP POST 或 `commands` 记录。 |

本 r1 以该 S7 图和同机合成联验为边界。FFS 候选 `aiis.flow` 和 FF 的支持矩阵各有原归属。全图通用化、合同发布、真实 PLC／业务服务、Modbus／MQTT、DS／DAA 扩展、其他运行时、部署与长稳分别审阅。配置、状态 schema、旧 hand-written 流和 FF-006 的已有结果纳入回归。

## 3. 隔离联验及验收

1. 以同一正式源码候选为基准，Development 与独立 Verification 在 `.local/FF-007/` 分开准备构建目录、合成状态和证据。原图按 SHA 复制。`ff.plc` 把 `plc_line_a` 的 `task_status` 绑定到 `127.0.0.1` 的自有 DS S7 非特权端口、标准 DB21 字节偏移 `2`、`int16`。Rack／Slot 与实际 DS 配置匹配，DS 中使用“在线值”操作专用合成实例的 INT 点。`backend_api` 绑定另一个已核实空闲的回环端口，夹具记录请求路径、query 和计数并提供受控响应。按 DS 普通入口 `pnpm tauri dev` 使用独立 `DS_PROFILE_DIR`，配置并加载专用版本后显式启动模拟实例。专用 `ds-test-host` 的原工况见 ARCH-AW-010。 [DS 普通手册](../../device-simulator/USER_GUIDE.zh-CN.md) · [ARCH-AW-010](../ARCH-AW-010-ds-daa-test-entrypoint-docs/spec.md)
2. 用 FF 普通 CLI 在独立合成 state 运行原文件。DS 初始值 `0`，观测首轮结束，再将合成点设为 `1` 并核下一次实际读。记录不同读请求和轮次、真实观测值、分支，以及该真分支唯一的 `GET /status?status=1`。以实际读值和夹具请求证明顺序，脚本或人工调整慢于一个周期时可记录如实发生的额外零值轮，仍要求首次读到 `1` 的轮次只有一次 GET。故障和补充场景用单独的短时运行重现。未来执行入口沿用 `config validate --config <文件> --flows-dir <目录>`、`state init --synthetic --mode dry_run --state-dir <目录> --instance-id <配置实例>` 及 `run --config <文件> --state-dir <目录> --flows-dir <目录>`。
3. Rust 运行取证后，在 FFS 原生窗口预览、导入并打开运行所用的同一文件。独立 FFS debug 实例使用现有隔离入口，指定 `CA_FLOW_EDITOR_PROFILE` 与 `.ca-editor-fixture`，临时目录放进任务根并满足代码对启动进程临时目录的包含检查。确认窗口与 profile 归属后，在其中导入已有 DS 合成点表，按旧记录建立 `plc_line_a` 对 `Count` 的 `task_status` 别名及合成 `backend_api` 绑定。仅做编辑与文件交换，保留隔离入口的替身传输。测试结束核对触达过的自有进程、端口、日志、profile 及清理条件。 [FFS 隔离入口](../../field-flow-studio/src-tauri/src/commands/ca_flow.rs) · [DS 合成点表](../../field-flow-studio/src-tauri/tests/fixtures/arch-aw-009/DS-raw.json)

| 编号 | 通过标准 |
| --- | --- |
| AC01 原始产物与失败预检 | 原生导出来源、原文件、FF 配置预检和加载报告以同一 SHA 对账。逐项验证缺失设备／预算／点位／HTTP 绑定、禁用点、错误类型、坏引用和写节点。错误指向对应文件和节点或字段，失败时旧 state 字节与外部调用计数不变。 |
| AC02 S7 与两个分支 | 正式 Rust 构建通过真实回环 S7 从专用 DS 依次观察 `0`、`1`，采样请求及轮次不同。`0` 时为 `not_matched` 且零 GET，其后首次新读到 `1` 的轮只发一次 `GET /status?status=1`，得到 `matched`。报告实际读回值、S7 请求 ID、分支、GET 计数及时间。共享设备的短时混合只读验证证明仍走同一 owner 和队列。 |
| AC03 失败恢复及释放 | 读失败的轮没有 GET，HTTP 非 200 或超时没有 `matched`，之后正常轮使用新读恢复。单图轮次不重叠，配置源文件在运行中改变只在重启后生效。记录正常停止后 FF、driver 与自有夹具退出、端口可用。验证无图 PLC 写、POST 或 `commands` 记录。 |
| AC04 原生回导 | FFS 原生文件选择、预览原 SHA、确认导入、复核原节点连线／类型化引用／布局。能编辑一处布局并保存为 revision `2`，再分别打开 r1、r2 核对历史，原输入文件 SHA 不变。记录 FFS 构建标识、隔离 profile 和回导证据。原生环境不可用时如实保留此项 pending，并报告阻塞，FF CLI 结果可单独交接。 |
| AC05 原有能力回归 | 锁定现有依赖构建正式 Rust 工程。运行新增的定向图测试，并运行 FF-006 `flow_json`、`cli_contract` 和 FF-004 `catalog_compatibility`、既有 `basic_examples` 的合成回归。FF-006 保持七字段命令校验、两分支及时效、零 PLC I/O，手写 flows/状态身份/CLI 兼容。测试所需自身文件可随 Rust 工程独立复制。联合原件通过显式外部文件输入。 |
| AC06 证据和结论 | Development 和 fresh-context Verification 各自提交逐项结果、候选标识、命令、退出码、环境与限制。FFS 来源、FF 两分支和新读、FFS 同文件回导齐全才提交完整联合结论。FF-006 r1 最终验收与 ARCH-AW-009 的其他原生事项各自判定。 |

## 4. 获批后的精确写入范围与回退

| 归属 | 文件 |
| --- | --- |
| Rust 运行时实施 | `automation-world/field-flow-rust/` 下的 `src/config/flow_json.rs`、`src/config/runtime_v2.rs`、`src/runtime/catalog.rs`、`src/app/flow_json.rs`、`src/services/devices.rs`、`src/infrastructure/http.rs`。仅增加本图所需预检、装配、单轮读取和有界 GET，保留原 owner、driver、轮次调度语义和原协议实现。 |
| 定向测试及操作说明 | 在同一工程新增 `tests/ffs_s7_flow.rs`，必要时改 `tests/flow_json_support/mod.rs` 以复用测试夹具。更新 `USER_GUIDE.md`、`USER_GUIDE.zh-CN.md`、`CODE_INDEX.md` 和增量已有错误文案所需的 `locales/en-US.json`、`locales/zh-CN.json`。任务配置副本和回环服务运行工件归 `.local/FF-007/`。 |
| 任务记录 | 本 `spec.md` 归 PM。获精确批准后由 Development 创建 `tasks.md`，交接后由独立 Verification 创建 `checklist.md`，随各自记录保留必要脱敏证据。 |

沿用当前 Cargo 清单、锁与工具链。后续实施遵守 `rust-runtime`、`plc-point-mapping`、`code-document-indexer`。新增用户文案须用 `i18n-workflow`，原生启动及验证遵守 `desktop-tauri`。共享合同目录、FFS／DS／DAA 源码、历史 bundle 和其他工作树修改均在开发范围之外。绑定错误、原件散列不符或需要变更合同、依赖、目标和文件范围时，保全证据并回 PM。回退先停自有进程并保全状态与日志，再从合成配置移除新流程选择或恢复本任务候选，保持旧数据和原始导出完整。

## 5. Human Owner 审阅点

2026-12-03 创建 `FF-007 r1` 草案。请审阅 S7 图节点子集、受控 DS 与 HTTP 联验、原件回导、文件范围和 AC01–AC06。当前等待精确范围批准，尚未启动 Development、构建、应用或联验。无临时资源。
