Task ID: SMA-012
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 SMA-012 r1，交 Development 按获批范围实施、自检并记录交接
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch.aw.sma
Classification: root
Capability: SMA 本机采集与上报自启，以及 HTTP 环境门禁退役
Owner: AIIS Automation World / SMA 模块 Human Owner
Acceptance Chain Reference: SMA-012 精确 Revision 范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: SMA-001, SMA-011

# SMA-012 SMA 采集与上报自启

## 1. 目标与依据

将 HTTP 作为 SMA 的内建能力。在「工作台 → 映射执行」分别选择下次打开桌面应用时是否启动 GET 采集和 POST 上报。新装和升级默认两侧均停止。显式开启上报自启后先启动采集，每条映射按自己的来源依赖等待本次进程提交的有效快照。

现行 SMA 独立控制 GET 与 POST，按来源持久化最新成功的快照并保留版本和原采集时间。重新打开可看到旧快照，「测试 GET」只检查响应，运行采集成功提交后才发布新快照。`SMA_HTTP_ENABLED` 当前参与网络入口准入和顶部状态显示。旧 `runtime-startup.json` 可读取，但旧偏好未参与现行 GET／POST 启动。 [SMA-001 r3 验收](../SMA-001-cu-integration-and-scope-cleanup/checklist.md#owner-acceptance-r3) · [启动入口](../../src-tauri/src/app.rs) · [快照提交与映射执行](../../src-tauri/src/services/http_mapping.rs) · [旧偏好读取](../../src-tauri/src/config/runtime_startup.rs)

Owner 已确认界面预览方向并圈出要移除的顶部「HTTP 已启用」标记。本地预览 `sma-startup-review.html` 和 `sma-startup-review.png` 由 Owner 保管。布局、文案位置和状态要求以本规格 §2 为准。现行操作手册来自 SMA-011 r1，独立 QA2 通过，最终验收待 Owner 决定。该版本记录保留，本任务在自身批准后按新增行为修订手册。 [SMA-011 独立验证](../SMA-011-operator-guide/checklist.md)

## 2. 需求

**R01 退役 HTTP 环境门禁。** 删除 `SMA_HTTP_ENABLED` 对 SMA 的配置读取、运行准入和界面状态的作用，旧进程环境和 `.env` 中的 `false`、`true` 或其他值均视同该键缺省。移除 SMA 顶部栏「HTTP 已启用／HTTP 已关闭」两种状态标记和对应的门禁提示，保留相邻主题／语言操作及实际的请求和运行状态。原生应用中，OpenAPI 查询、事实来源测试、采集和上报按现有操作入口及配置执行。连接地址、请求校验、预览令牌与确认、外部 API 的权限约束及只读入口边界继续生效。配置维护和纯预览保持离线，普通浏览器预览继续遵循原有原生能力边界。

**R02 在现有运行卡内设置自启。** 保留「GET 采集」「POST 上报」两张卡、卡头标题和当前状态，以及右侧的手动启动／停止操作。每卡在卡头下方、第一排指标上方增加一行。左侧为「下次打开时自动启动」及说明，右侧为开关。采集侧在说明中交代关闭时会同时关闭上报自启，上报侧说明先等本次启动后的有效快照，并在采集自启关闭时提示开启条件。复用现有 CU 布局、状态标记、操作按钮、主题样式及组件体系，中英 locale 键成对。预览中的「模拟重新打开」、模拟状态和示例数值属于交互演示，验收以真实状态与原有指标为准。 [现有运行卡和结果列表](../../src/app/http-mapping/components/RuntimePage.vue) · [SMA 桌面壳](../../src/App.vue)

**R03 保存到当前 profile，仅下次启动生效。** 两项为 SMA 本机 profile 内的独立运行偏好，由原生应用跨进程读取。新装、已有 profile 无新偏好，以及只有旧 `runtime-startup.json` 且旧 `enabled=true` 的场景均默认为关闭。保留旧文件及其字段的兼容读取。新偏好独立于业务配置 revision 与 JSON／XLSX 导入导出及整包备份恢复。GET 自启关闭时 POST 自启不可开启，关闭 GET 时成对保存为关闭。原生端同样保证 POST 自启以 GET 自启为前提。保存失败时展示错误和实际已保存状态。偏好保存只改变下次启动的配置，当前正在运行或等待的动作由卡头按钮控制。

**R04 每次原生进程启动应用一次。** 只在 SMA 桌面进程启动、当前 profile 与有效配置就绪后读取当次自启决定。默认两侧关闭时，打开配置完整的 profile 也保持 GET 和 POST 请求数为零。仅开 GET 时，自动启动已启用来源的采集，POST 仍停止。两侧均开启时，GET 先进入运行，再按 R05 处理 POST。GET 未能启动时保持 POST 无请求，并显示相关原因。页面切换、刷新、WebView 重载、保存偏好、保存或导入业务配置均不会触发或重置原生自启。运行中发生的配置变更继续按原运行器的正常配置读取规则处理。

**R05 逐映射等待本次进程提交的输入。** 在每条启用映射首次自动 POST 前，实际用于组包的每个必需 GET 来源均须已有本次 SMA 进程成功采集并提交的快照。发送使用通过检查的实际快照版本。进程启动时从 profile 读回的旧快照即使仍满足 `maxAgeMs`，也不能触发首次自动发送。GET 测试、失败或未提交的采集，以及单独的时间变化均不足以证明已提交新快照。继续按映射的时效、质量、类型、必填和规则校验请求。首次自动请求可使用符合相同条件的可选来源，缺少合格值时按原可选逻辑省略，包含模板中的相应字段。固定值按现有验证处理。对没有必需 GET 参数的有效映射，r1 草案按「GET 已启动后，以实际组包的合格输入为准」理解。仅可选的未就绪来源按省略处理，纯固定值映射没有来源快照等待项。此行为随 r1 范围一并请 Owner 确认。

等待按映射独立判定。A、B 均为一条映射的必需来源时，只有 A 就绪仍须等 B，另一条只依赖 A 的映射可照常进入现有调度。POST 卡可在所有待自启映射均等待时显示「等待新快照」，有映射运行时显示相应运行状态。现有「映射最近结果」区域应能逐条辨认未就绪来源、必要输入或有效性原因。等待状态与已经发生的 HTTP 执行结果分别呈现。首条自动请求交给既有 POST 传输后，该映射后续使用正常周期的最新快照、有效期、间隔、队列和并发机制，无需每周期等待各来源刷新。目标失败后的回执、未知结果与正常后续周期按现有合同处理。

**R06 手动控制与收口。** 现有手动采集、手动启动周期上报及相应独立停止入口继续可用，POST 自启对 GET 自启的依赖仅用于自动启动。已有手动单次测试由操作者预览实际请求，再确认发送一次，保留取消、旧预览失效及防重复行为。复用现有调度和队列清理、在途收口。等待期间手动停止 POST，或手动停止为其供数的 GET，均取消当次尚在等待的自动上报。迟到的 GET 提交、后续手动启停、页面刷新、偏好或配置保存均不会恢复已取消的自动意图。允许操作者随后显式手动启动同一侧。停止 GET 时，已经进入正常周期的 POST 沿用已有的两侧独立启停及时效规则。应用退出清理未派发的自动动作，已进入 HTTP 的请求按既有有限收口规则处理。同一进程内任何一侧的手动与自动触发均复用唯一运行器。

**R07 更新双语运行说明。** 模块 README、USER_GUIDE 的中英文版本交代新装及升级默认、工作台设置位置、等待和启停方式、单次预览确认，以及旧 `SMA_HTTP_ENABLED=false` 升级后无法再禁用 HTTP、可移除旧键。此前靠该值把 HTTP 设为关闭的操作者，升级后可使用两侧偏好控制下次自动运行，当前运行由手动停止控制。可丢弃测试改用独立 profile 与回环地址说明。`.env.example` 删除旧条目，保留其余配置说明并反映新的默认启动行为。

## 3. 实施范围与文件

当前交付为本规格。Human Owner 明确批准 `SMA-012 r1` 后，Development 可在 `automation-world/semantic-mapping-agent/` 内调整下列实现面，以 R01–R07 为目的。模块路径以下均相对于 SMA 根目录。

| 文件或目录 | 允许的变化 |
| --- | --- |
| `src/App.vue`、`src/app/{connection,http-mapping}/`、`src/app/errors.ts`、`src/app/twin-facts/` 使用旧门禁的兼容入口、`src/locales/common/{en-US,zh-CN}.json` | 运行卡、等待状态、双语资源、原生调用适配和旧 HTTP 门禁的直接消费者。沿用 CU 组件的公开接口。 |
| `src-tauri/src/app.rs`、`src-tauri/src/config/`、`src-tauri/src/commands/{connection,http_mapping.rs}`、`src-tauri/src/contracts/http_mapping*`、`src-tauri/src/services/{http_mapping.rs,http_mapping/,http_scheduler.rs,http_scheduler/}`、`src-tauri/src/domain/http_mapping/` | 启动与退出衔接、运行偏好与状态、现有调度、首次请求快照准入，以及过时门禁的直接清理。确有需要可在同一模块新增对应小文件。 |
| `src-tauri/src/{commands,services,contracts}/mod.rs` | 仅限本任务新增小模块所需的注册。 |
| `src-tauri/src/{commands,services,infrastructure}/acquisition*`、`src-tauri/src/infrastructure/logging.rs`、`src-tauri/src/{services/local_configuration,infrastructure/config_store}/` | 移除现有只读 HTTP 消费者与运行日志里的退役门禁，复用本地已提交快照读取。保持持久化业务合同、现有日志和配置交换格式。 |
| `tests/`、`src-tauri/tests/` 及上述现有 Rust 单元测试位置 | 扩展与 R01–R07 直接相关的隔离回归、原生启动和界面用例，更新以旧门禁做隔离的夹具。 |
| `README.md`、`README.zh-CN.md`、`USER_GUIDE.md`、`USER_GUIDE.zh-CN.md`、`.env.example` | R07 运行、升级和测试说明。 |

Development 负责 `tasks.md`，fresh-context Verification 负责 `checklist.md`。主会话按实际阶段同步 SMA PLAN 和任务目录。已验证 SMA-011 的手册候选及工作树中的并行变更需纳入差异核对。改动 `SMA-011` 的角色记录、根／AW 治理文档和项目共享实现均属独立范围。其他独立范围包括 CU 公共源码、后端及其他 AW 工程、对外 HTTP 业务合同、业务数据库或配置格式迁移、真实 profile 或 `.env` 写入、操作系统开机启动、发布部署、真实 dev 接入和现场操作。

## 4. 验收标准

Development 和 Verification 仅使用任务自有隔离 `SMA_ENV_FILE`／`SMA_PROFILE_DIR`、合成配置及本机回环 HTTP 夹具。测试前核对所选 profile 和实际监听地址。原生进程启动、关闭和重开以真实桌面入口为据，使用浏览器夹具另外核对界面。夹具记录两侧实际请求、请求正文和输入代次，联合原生状态与提交的快照版本判定先后关系。

| 编号 | 可观察的通过标准 |
| --- | --- |
| AC01（R01、R06）HTTP 和手动确认 | 旧键缺省或为 `false` 时，旧顶部 HTTP 状态标记均已移除，原生的显式 OpenAPI／GET 和原手动操作可用。纯预览、取消或关闭时 POST 计数为零，实际确认一次只增加一个匹配正文的 POST，重复确认与失效令牌不会产生请求。只读操作仍限制为原允许的请求类型。 |
| AC02（R02）页面 | 在现有入口核对两卡开关、说明、指标、手动按钮位置及状态。中英、亮暗及 SMA 正常和窄窗口下均可操作。顶栏保留主题和语言，预览模拟按钮不存在。 |
| AC03（R03–R04）默认与升级 | 新 profile、含有效来源和映射的无新偏好 profile，以及预置旧 `enabled=true` 的 profile 分别真实重开。首次与重开期间两侧默认停止、回环 GET／POST 计数均为零、旧偏好文件与业务数据可照常读取。验证损坏、读取失败和仅 POST 为开的新偏好都不会产生自动请求。保存有效的新偏好后，一个新进程读取其状态，同机另一个隔离 profile 默认关闭。 |
| AC04（R03–R04）只影响下次 | 从两关启用 GET，POST 开关才可启用。开启后现进程所处运行状态和请求计数不因开关变化。保存后以真实退出和打开验证仅 GET 时有采集、POST 计数为零。再验证关闭 GET 同时清除 POST 自启，两项在下次打开均为关闭。手动刷新、WebView 重载、页面切换、保存和导入配置均不产生启动调用，保存或导入业务配置不携带或覆盖偏好。覆盖运行中与等待中保存下一次偏好的行为。 |
| AC05（R04–R05）旧缓存和新提交 | 两项开启。用上一进程生成仍在 `maxAgeMs` 内且业务有效的旧快照，新的回环 GET 暂缓、失败或出现未提交结果时，启动后的自动 POST 计数保持零。显式「测试 GET」成功亦不放行。GET 成功提交后，以回环记录和快照版本核对首条 POST 使用本进程合格的值。分别验证有效期、质量等仍按原判定处理，旧可选快照则不会出现在首条请求中。 |
| AC06（R05）逐映射恢复 | 至少两条映射，一条依赖 A，另一条同时必需 A、B。释放 A、延迟 B 时，前者收到可验证的 POST，后者为零并在其行指出等待 B。释放并提交 B 后第二条才可发送，且请求使用合格的 A、B 数据。用两个周期核对常态继续按原间隔、有效期以及并发上限执行。另覆盖可选项省略与 r1 约定的无必需来源情形。 |
| AC07（R04、R06）手动、停止与退出 | 关闭偏好仍可按 SMA-001 独立手动启停。对于正在等待的自动上报，分别在手动停止 GET、手动停止 POST、原生退出后释放夹具 GET，确认无迟到自动 POST 或第二运行器。使用可控在途请求核对停止侧清理及有限收口，保留已有快照和执行结果的明细。随后手动启动不被已经取消的自动意图干扰。偏好只在新的原生进程重新读取。 |
| AC08（R07）文档、差异与工具链 | 中英 README、USER_GUIDE 与 `.env.example` 和实际行为相符，升级提示明确写出旧 `false` 不再禁用 HTTP。核对路径、链接、文案键对称、文件范围和旧资料保留。Development 记录 `pnpm check`、`pnpm test`、`pnpm build`、Cargo 格式与锁定的 Rust 测试，以及对应原生回环用例。Verification 在 fresh context 核对精确 Revision、候选差异及执行结果，并独立取得关键负例的回环和状态证据。 |

## 5. 风险、兼容与回退

- **升级时外部请求边界变化。** 旧 HTTP 开关曾提供一个统一运行门禁，升级后操作者的显式网络操作可直接发出请求。新旧 profile 的自启关闭为默认。操作者显式开启 POST 自启前，手册引导核对已启用映射和目标地址。首条自动请求使用本进程合格快照，人工单次发送继续需要明确确认。
- **旧数据与偏好。** `runtime-startup.json` 旧解析器拒绝未知字段，向原结构加字段会影响旧版本读取。新偏好持久化由 Development 在本地边界内选定，必须证明升级及回退仍可读取原文件和业务配置。新偏好缺失、非法或无法读取时，自动启动按关闭处理并保留可诊断信息。运行快照原值、时间和版本继续供事实点位查阅。
- **停止与提交交错。** 屏蔽已取消的当次自动意图及迟到完成，已经发出的 POST 仍可能在目标完成，按原未知结果规则保留证据。需要停止当次待启动或运行的动作时，使用原手动停止入口。需要恢复默认启动行为时，保存两侧关闭供下次打开。
- **回退。** 若需回退本功能，以对应源码与文档差异为界，并在隔离 profile 验证旧版可重开、历史数据可读与旧门禁的配置含义。操作用户 profile、回退部署和处置已发生的目标写入均由 Owner 另行决定。
- **延后。** 周期 POST 的详细失败响应、可靠投递、自动补发、历史逐条处理、运行和故障策略扩展分别评估。验收范围为本地原生应用与隔离回环夹具。

## 6. 审批与交接

2026-12-02（Asia/Shanghai）形成 `SMA-012 r1` 草案。同日 Human Owner 在会话中明确批准该 Revision 的 R01–R07、文件范围与 AC01–AC08。获批草案的 SHA-256 为 `20a45531d41fb37de8331a9a1f22ce3ac7cf0ff24948674980c5a291f575f928`。

批准后交 Development，原生启动、偏好与收口适用 `desktop-tauri` 与 `rust-runtime`，工作台和文案适用 `frontend-ui` 与 `i18n-workflow`。角色按实际修改和根契约确定其他适用 skill。本地 IPC 沿用 SMA 的状态和错误契约。新增或调整源码结构时按 `code-document-indexer` 和根契约核对索引规则，发现必需文件超出 allowlist 时提交 PM 修订。Development 记录正式候选、DEV 自检、验证环境与资源归属，随后由 fresh-context Verification 对同一候选验证并记录 verdict，Human Owner 最终验收。 [Development Lifecycle Workflow](../../../../.codex/workflows/development-lifecycle-workflow.md)
