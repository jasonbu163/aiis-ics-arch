Task ID: ARCH-MAINT-001
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Handoff: Human Owner 已完成 ARCH-MAINT-001 r1 本机 dev 最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 独立验证 · 2026-12-01

在 fresh context 消费已批准规格 D01–D04 和 developer_handoff。正式工作树 HEAD 为 `2fb1e99`，候选含未提交及未跟踪文件。核对了该范围的 diff、新实现、迁移、测试、公开合同和应用入口。工作树另有能源、SMA 等并行改动。验证在 macOS、本机 Chrome、SQLite 内存旧库和指定一次性 MySQL 8.4.6 完成。

## 退回 Development

1. **F1 · 公有业务日期、时间及筛选接受合同外输入并成功记账。** 在隔离 TestClient 使用有三类权限的机器凭据。向公有保养日志依次 POST 已存在的 maintenanceId 18，并传入 `lastDate: "2026-11-30T00:00:00Z"`、`lastDate: 0`，两次分别 HTTP 200，返回新 ID 12、13。故障 POST 使用合法设备及名称、`occurredAt: 0` 也返回 200 及 ID 1。公有保养 GET 的 `from=0` 和 `from=2026-11-30T00:00:00Z` 均返回 200。R07/R09 要求纯日期按 YYYY-MM-DD 传输，业务时间输入带偏移，非法筛选返回 422。公有请求模型继承可转换的 date 或 AwareDatetime，当前缺少原始输入格式校验。见 [schemas/records.py](../../backend/app/maintenance/schemas/records.py)。复验应同时断言返回 422、无新增、合法日期和时区偏移仍正常，覆盖 POST 与区间两端。
2. **F2 · 旧保养「完成」允许缺少操作员。** HEAD 中 MaintenanceCompleteDialog.vue 要求 completeDate 与 operator 必填。新 [RecordsPage.vue](../../frontend-js/src/app/maintenance/views/RecordsPage.vue) 的完成字段只将 lastDate 标为必填。以生产构建打开合成保养日志 11，operator 为空，点击「完成」再保存，Chrome 实际捕获 PUT，载荷为 `{"lastDate":"2026-12-01","operator":null,"status":"normal"}`。R03/R08 要求沿用既有维护与完成操作。复验应覆盖空操作员无写请求、有操作员可完成以及取消无写请求。

## AC 核对

| AC | 结果与证据 |
| --- | --- |
| AC01 | 前端注册合同及页面授权测试通过。Chrome 实际从旧停机直链、故障、保养、字段页请求对应私有接口。四项导航和旧 pageId 见维保 manifest，班组继续由辅助模块注册。 |
| AC02 | SQLite 带原数据升级、空表初始化和单一停机映射通过。MySQL 对缩小的前驱形态执行真实后继 DDL，保留停机主键、原时间微秒、保养项 FK 及历史值。在 SQLite 写入合成无关 alembic_version 后三类 HTTP 读写仍正常。未演练完整历史升级链及旧应用切回。 |
| AC03 | 三类私有创建、读取、修改、删除与响应形状见聚焦测试及独立 HTTP 探针；逐类删除后余类原 ID 仍可读。保养项 FK 保留。旧完成操作失败，见 F2。 |
| AC04 | 三类可使用同键异型；独立探针验证网页专写字段 test_Mixed=0 保留原键，公有读取得到 0，公有写返回 422；停用后公有详情隐藏，写入和改型各返回 422。普通用户配置写入拒绝、布尔 false 由聚焦测试覆盖。 |
| AC05 | 合成机器及网页登录分别新增三类记录，详情返回 sma 或 web，重复普通 POST 返回不同 ID。公有 PUT/DELETE 拒绝、机器访问私有路由返回 401，原历史空来源仍可读。非法时间产生记录，见 F1。 |
| AC06 | 聚焦测试覆盖合法 119、120、121 秒、无偏移旧请求、跨偏移读取、端点及原分钟值。公有纯日期和必带偏移要求失败，见 F1。 |
| AC07 | 聚焦测试逐项比对运行 OpenAPI 和已发布 paths、schemas 和方法分组。两语合同相对链接存在，JSON 可解析。运行时接收超出公开时间格式的输入，见 F1。 |
| AC08 | 在四个视口/主题组合分别对四页实测表格、空态和新增弹窗，页脚在可视区内，遮罩关闭，仅产生 GET。本轮另外针对有数据的「完成」弹窗复现 F2。列宽拖动、分页/筛选后保留、长正文滚动、双语及错误态的完整交互矩阵待返工复验。 |
| AC09 | 见命令表。独立工具链检查通过；协调人另在干净 HEAD 复现既有全局 Swagger 标签断言缺少 Quality - Defects；本次针对维保的 OpenAPI 测试通过。 |

## 运行记录

| 工作目录 | 命令与结果 |
| --- | --- |
| backend | `UV_NO_CACHE=1 uv run --no-sync --frozen pytest --noconftest -q -p no:cacheprovider tests/test_maintenance_records.py`，4 passed，退出 0。相同入口改为 `tests_mysql/test_maintenance_records_mysql.py`，沙箱 loopback 首次被拒；获准连接后 1 passed，退出 0。先核对端口 54018、实例 UUID ecb73aa0-ed37-11f1-865b-ca7f18485ba6 与 +08:00 会话，再建立并删除本次唯一 schema。 |
| backend | `UV_NO_CACHE=1 uv run --no-sync --frozen alembic heads`，唯一 head 为 63ee9a7124d0，退出 0。独立 `uv run --no-sync --frozen python -` 使用 TestClient、临时 SQLite、合成用户与机器凭据，输出反例和结果见 F1、AC02–AC05。 |
| frontend-js | `pnpm check:modules`、`pnpm test:modules`、`VITE_FRONTEND_MOCK_ENABLED=false VITE_API_BASE_URL=/api/v1 pnpm build --outDir /private/tmp/arch-maint-qa-site`。注册检查通过，133 个测试通过，Vite 构建完成，有已有的大 chunk 提示。 |
| 根目录 | 两次 `node` 调用本机 Playwright / Chrome，拦截所有网络，仅供应上述构建和合成私有 API。1440×900 与 1024×768 分别 light/dark，浏览器时区 America/New_York。首次 16 个页面组合和遮罩操作通过；第二次实际捕获 F2 的 PUT，两次探针均正常结束。合同链接/JSON 脚本及 `git diff --check` 通过。 |

## 交接与资源

正式工作树已含候选。当前 verdict 为 qa_failed；修正后需重新交接。目标环境采用仍需核对旧调用方、历史时区、部署配置、显式迁移和现场切换，Human Owner 最终验收待定。

QA 已关闭浏览器与内存数据库；MySQL 测试在 finally 回收唯一合成 schema。生产构建目录 `/private/tmp/arch-maint-qa-site` 交协调人于本次证据交接后回收。一次性 MySQL 与 `/private/tmp/arch-maint-001-mysql.8gKcbM` 归协调人，供返工复验或在无后续依赖时关闭并清理。

## QA2 · 2026-12-01 · qa_failed

独立 fresh-context Verification，正式工作树基线 `2fb1e99`，按同一获批 r1 及 tasks.md 的 QA1 返工再次交接核对。上文保留 QA1 原始结论。本轮关闭 F1 和 F2。**F3 未通过 R07 和 AC06，返回 Development。**

| 复核项 | 独立观察 |
| --- | --- |
| F1 / AC05–07 | SQLite 聚焦测试对三类公有 POST 的开始、结束或日期以及两端 GET 做原始格式检查，非法请求全部 422、逐表数量不变。合法偏移与纯日期可按等号边界回读。另以独立 TestClient 请求公有故障 POST，数字 0、字符串 0、无偏移时刻均 422，库内数量保持为 1。已发布 OpenAPI 与运行时逐路径及模型检查通过。 |
| F2 / AC03、AC08 | Chrome 实际打开有数据的旧保养完成操作。空值和纯空格保存均留在弹窗提示必填，取消及遮罩关闭时合计零 PUT。有效操作仅一个 PUT，载荷为 lastDate=2026-12-01、operator=TECH-QA2、status=normal，操作人首尾空格已修整。 |
| AC02 | 取 Git 基线的原始 auxiliary 和 maintenance SQLAlchemy 模型，在独立 declarative registry 中运行。对已执行新迁移并经新公有 API 写入三类记录的 SQLite，旧模型实际读出停机 ID [10,11]、保养 ID [11,12] 和维保项关联 18，提交旧模型字段 reason/remark。切回新 HTTP 实现，原新增 ID 11、12 读回旧模型提交的 checked，故障 ID 1 仍存在，三个来源均为 sma。覆盖旧 ORM 读写切回，未启动全套旧应用进程或跑全历史迁移链。本轮隔离 MySQL 后继 DDL 重跑通过。 |
| AC08 | QA1 已覆盖四个尺寸/主题组合的四页。QA2 在 1024×768、America/New_York、英文 Chrome 的保养页拖动首列 170→225 CSS px，翻页、查询、刷新、切到故障页再进入、重新加载后保持；点击重置、列布局完成后恢复 170。35 个动态字段使正文高度 1736、可视高度 618，内部滚动 1118，页脚上下边界保持 686/755。403 时模块显示英文错误并禁用新增；401 后跳转登录。英文页面另弹中文 403 提示，来自基线已有的公共 request.js:83，供 Owner 知悉。QA2 未在每个主题重复所有细分动作。 |
| AC01、AC04、AC09 | 延用 QA1 的路由、权限、字段隔离和来源证据；本轮模块注册、133 个前端测试、Vite 构建、后端聚焦及运行时 OpenAPI 全部通过。全局 Swagger 标签基线限制沿用 QA1。 |

### F3 · 新私有 API 接受合同外时间与纯日期

使用当前私有路由、合成管理员、SQLite 迁移后真实表及 FastAPI TestClient。故障表初始 0 条，POST `/api/v1/fault-logs` 携带合法 equipmentCode/faultName 和数字 `occurredAt=0`，HTTP 200 并提交 ID 1，时间为 `1970-01-01T08:00:00+08:00`。PUT 该 ID 传数字 `occurredAt=3600`，HTTP 200，随后独立 GET 确认已变为 `1970-01-01T09:00:00+08:00`。分别传私有列表 `startTime=0`、`endTime=0` 均 HTTP 200。私有保养列表 `startDate`、`endDate` 分别传 `0` 或 `2026-11-30T00:00:00Z` 四次均 HTTP 200。基线 list_maintenance_logs 没有这两个查询参数。定位见 [故障写入模型](../../backend/app/maintenance/schemas/records.py#L117) 和 [私有筛选模型](../../backend/app/maintenance/schemas/records.py#L233)。

复验要求覆盖新故障 POST/PUT 的发生及恢复时间、新故障与新保养筛选双端、合法偏移输入和合法纯日期。非法新增须保持行数，非法修改须保持原行；旧停机无偏移兼容、旧私有保养请求和响应另行回归。

### QA2 命令、环境与交接

- macOS，backend 下以 `UV_NO_CACHE=1 uv run --no-sync --frozen pytest --noconftest -q -p no:cacheprovider` 分别执行 `tests/test_maintenance_records.py`（5 passed）及 `tests_mysql/test_maintenance_records_mysql.py`（1 passed），退出 0。隔离 MySQL 实例、端口和 UUID 同 QA1。`uv run --no-sync --frozen alembic heads` 唯一 head 63ee9a7124d0。独立 HTTP 与旧模型复核使用同环境 `python -`，退出 0。
- frontend-js 下执行 `pnpm check:modules`、`pnpm test:modules`、`VITE_FRONTEND_MOCK_ENABLED=false VITE_API_BASE_URL=/api/v1 pnpm build --outDir /private/tmp/arch-maint-qa2-site` 均退出 0。Chrome 用 Node/Playwright 全量拦截，仅供应构建文件和合成接口。首次拖拽未将表头滚入可视区，第二次重置立即读取时 Element Plus 正在重建列；调整测量时机后完整拖拽/持久化/重置及错误态探针退出 0。`git diff --check` 退出 0。
- 正式工作树含待修复候选。Human Owner 最终验收待定。此次没有正式库、现场 SMA 或部署操作。QA2 已关闭浏览器、释放内存库、回收唯一 MySQL 合成 schema 并清理 /private/tmp/arch-maint-qa2-site。协调人持有 /private/tmp/arch-maint-001-mysql.8gKcbM 及对应服务，供 F3 修复后独立复验，最后由协调人关闭回收。

## QA3 · 2026-12-01 · qa_passed

正式工作树 HEAD 为 `2fb1e99`，验证对象为 tasks.md 末次 QA2 返工交接中的未提交候选。返工的 schema 与聚焦测试均在 r1 允许范围。QA1、QA2 原始退回记录保留。F1、F2 已在 QA2 关闭，本轮独立关闭 F3，交 Human Owner 最终验收。

| 检查 | QA3 证据 |
| --- | --- |
| F3、AC03、AC06 | 在 macOS 的 backend 目录执行 `TZ=America/New_York UV_NO_CACHE=1 PYTHONDONTWRITEBYTECODE=1 uv run --frozen --no-sync python -`，复用 SQLite 迁移夹具并自行构造 HTTP 请求。故障 POST、PUT 的 occurredAt 和 recoveredAt 分别传整数 17、字符串 17、纯日期、无偏移时刻，共 16 次均 HTTP 422，每次逐行比较故障表全部列，均保持原值及行数。故障 startTime、endTime 各传三种非法值，保养 startDate、endDate 各传数字字符串及有无偏移的时刻，共 12 次均 422。 |
| 合法边界与兼容 | 故障使用 -03:30 与 Z，等价起止端点命中同一条，更新两时刻后发生时间按 +08:00 返回。保养纯日期上下界相同命中旧 ID 11。旧私有停机 POST、PUT 接受无偏移时间，独立详情 GET 返回 08:01:59+08:00。探针退出 0。额外 SQLite 删除有日志的维保项 18 触发外键约束，原关联仍为 18，退出 0。 |
| AC02–07、AC09 | `UV_NO_CACHE=1 PYTHONDONTWRITEBYTECODE=1 uv run --no-sync --frozen pytest --noconftest -q -p no:cacheprovider tests/test_maintenance_records.py` 退出 0，6 passed，含公有时间反例、旧保养直接响应、三类记录、已发布 OpenAPI 与运行时对照。相同锁定环境运行 `alembic heads`，退出 0，唯一 head 为 63ee9a7124d0。根目录 `git diff --check` 退出 0。 |
| AC01、AC02、AC04、AC08、AC09 既有覆盖 | 采用上文 QA1、QA2 的菜单与权限、字段隔离、133 项前端测试、构建、浏览器四种尺寸/主题组合与专项交互证据，以及独立 MySQL 后继 DDL 与旧 ORM 读写切回证据。QA3 未重跑这些前端或 MySQL 检查。全局 Swagger 的 Quality - Defects 基线失败及英文页公共 403 提示限制仍见 QA2。 |

完整历史迁移链、全套旧应用进程切回和现场联调没有运行。目标环境的历史时间、旧调用方、权限、备份、迁移和切换仍待采用方核对和执行。该结论限于获批 r1 的隔离 QA，最终验收待 Human Owner。

QA3 已关闭 TestClient、释放内存 SQLite，无保留的自有临时资源。协调人管理的一次性 MySQL 实例和目录 `/private/tmp/arch-maint-001-mysql.8gKcbM` 可在此次交接后由协调人关闭并回收。

## QA4 · ARCH-MAINT-001 r1 · 验收前界面修正

**qa_passed，交 Human Owner 最终验收。** 本轮覆盖 R11、R12 和 AC08 的列表筛选、来源列与字段管理切换卡。独立复验正式工作树 HEAD `2fb1e99` 上的未提交候选。两页在 Git 中为新增未跟踪文件，无法通过 HEAD 单独还原 QA3 至 QA4 的逐行差异。直接核对完整 SFC、原型、接口调用与交接指纹，RecordsPage SHA-256 为 `fb121513588ab0d6dc0551b66eaa50b7ff2d23c891cb4cc18e306fdaa228afe7`，FieldsPage 为 `19fae4a2bd5ac021747b6cec80031d58fec9ce73770e3dae09454bdd637ee2a5`。

- macOS arm64、pnpm 11.11.0。在 frontend-js 执行 `pnpm check:modules`（10 组、34 路由）、`pnpm test:modules`（133/133）、`VITE_API_BASE_URL=/api/v1 VITE_FRONTEND_MOCK_ENABLED=false pnpm build --outDir /private/tmp/maintqa4.YrpzKB/site`，均退出 0。构建提示外部输出目录和 vendor chunk 大小。根目录 `git diff --check` 退出 0。
- `node /private/tmp/maintqa4.YrpzKB/check.cjs` 使用 Playwright 与独立 headless Chrome，拦截全部请求，提供临时生产构建与合成数据。覆盖 1440×900、1024×768 各自 light/dark 的三种列表与字段管理，共 16 组。沙箱首次启动 Chrome 遭 SIGABRT，获准运行后首次测量遇到表格仍在布局，待布局稳定后完整复测退出 0。
- 所有筛选字段标签在控件上方。对象输入的实际 input 宽 149.59–236 CSS px，日期区间宽 318.17–540.53 px。查询与重置右缘与表单内容边缘对齐，PC 为 x=1395，平板为 x=979。每组填写对象与来源 sma，查询 GET 保留对应 lineCode/equipmentCode/equipmentName 和 source 值，重置 GET 清除两项。
- 初始水平位置上逐一测量来源表头及实际 sma 单元格，宽均为 110 px。停机、故障、保养的右缘分别为 516、531、561 px。平板固定操作列左缘分别为 814、814、744 px，三页均完整可见。
- 四组字段切换卡高 60 px，三个选项同一行，依次点击故障、保养、停机均发出正确 recordType 的字段定义 GET。探针未观察到页面异常或写请求。源码平板规则仅在 768 < width < 1280 生效，QA4 未在手机视口独立实测。
- 后端、Swagger、弹窗、列宽持久化沿用 QA1–QA3 的对应证据。本轮只验证隔离浏览器和合成数据，真实开发服务登录后的效果由协调人与 Owner 查看。Human Owner 最终验收待记录。
- 资源收尾：已关闭独立 Chrome 并回收本轮临时构建、探针及所属目录。无保留临时资源。

## Human Owner 最终验收 · 2026-12-01 · 本机 dev

Human Owner 于 2026-12-01（Asia/Shanghai）在主会话确认：

> ARCH-MAINT-001 r1 本机 dev 最终验收通过

Verification 据此登记 `owner_accepted`，范围为已批准的 ARCH-MAINT-001 r1 在本机 dev 的最终验收。真实 dev 迁移与服务可用性见 [Development 记录](tasks.md#2026-12-01--human-owner-授权的本机-dev-采用)。

QA4 之后的筛选区、时间提示、分页及字段管理页头调整另按 DIRECT 完成自检，并由 Human Owner 查看。QA4 的独立验证证据对应上节所列候选指纹。真实外部系统及 SMA 联调、生产采用和发布均在此次本机验收范围之外。
