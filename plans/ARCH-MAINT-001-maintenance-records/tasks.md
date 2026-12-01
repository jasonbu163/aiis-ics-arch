Task ID: ARCH-MAINT-001
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r1 已整合至正式工作树，Development 自检完成，交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 维保管理 · Development

1. 迁移停机归属及现有表兼容 → 验证旧接口、模型映射和迁移前后数据。
2. 增加三类记录、独立配置与机器 API → 验证授权、来源、动态字段、时间及 OpenAPI。
3. 改造三类页面及字段管理 → 验证构建、路由、列宽、弹窗与双语。

## 实施与兼容

- 维保 manifest 挂载三类私有 CRUD、三类集成只读与新增以及两种字段配置入口。停机沿用 `/stop-records`、`auxiliary` 权限与旧业务错误信封。保养详情、创建和更新沿用直接记录形状。公有 API 使用独立 Bearer 及按记录类型分开的读、新增权限。来源由入口与凭据决定，正常编辑保留来源。
- 现有 `StopRecord` 移入维保模型。同一个类经旧辅助模型包与直接导入路径可读。报表的引用和依赖声明随归属切换，报表依旧禁用。三个记录模型没有新跨类关系。保养项关系仍用既有非空外键。
- Alembic `63ee9a7124d0` 接续 `2acfa1b798e4`。修订新增故障日志、独立字段定义和既有表的可空扩展列，旧行和旧时钟值不更新。正常读写没有固定全库 revision 校验。应用版本回退保留前向加法结构和数据。
- `frontend-js/src/app/maintenance` 使用统一 RecordsPage 分别渲染三类记录，使用各自列宽偏好、筛选和字段。FieldsPage 管理各自定义。保留 `AuxiliaryStop`、`/auxiliary/stop`、`auxiliary.stop` 及保养完成操作，辅助只保留班组导航。合并并移除被替代的重复列表和弹窗。
- `contracts/published/http-api/maintenance-records-v1/` 增加公有合同及合成示例，双语维护说明与代码索引已同步。机器凭据读取于维保自己的配置对象，环境示例默认空对象，未修改实际环境配置。网页业务列表额外返回本类启用的 `fieldDefinitions`，避免给业务用户开放管理员配置路由。

### 交付文件组

- 后端维保 `api/{__init__,routes,records,machine_auth}.py`、`crud/{async_maintenance,records}.py`、`services/{async_maintenance,records}.py`、`models/{__init__,maintenance,records,time}.py`、`schemas/records.py`、`record_domain.py`、manifest 与双语说明。
- 辅助的班组/停机拆分涉及 `api/`、`crud/async_auxiliary.py`、`services/async_auxiliary.py`、`models/auxiliary.py`、旧停机 schemas、manifest 与双语说明。报表包只调整停机模型引用与依赖。
- 前端维保 `RecordsPage.vue`、`FieldsPage.vue`、`records.js`、`api/records.js`、manifest 与中英文 locale。辅助调整 manifest、API 和 mock 的停机出口，删除被新页面替代的旧页面与孤立实现。
- 迁移位于 `backend/alembic/versions/20261201_1300_63ee9a7124d0_maintenance_records.py`。新增隔离回归 `backend/tests/test_maintenance_records.py` 和 `backend/tests_mysql/test_maintenance_records_mysql.py`，并调整 OpenAPI 预期的维保相关行及前端 registry / page-access 断言。
- 根代码索引、合同索引、后端与前端双语 README 和三份 backend env 示例各含相应维保说明。并行在途改动保留。

## Development 自检

| 检查 | 命令及结果 |
| --- | --- |
| SQLite 与运行时集成合同 | 在 `backend` 执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests/test_maintenance_records.py`，退出 0，4 通过。合成 SQLite 旧库运行后继 DDL，再经 FastAPI 验证三类回读、旧信封、多种机器授权、字段与来源隔离、非法来源与动态参数、两分钟边界、上海时间和 OpenAPI 对照。SQLite 复用标准驱动与测试会话桥。 |
| MySQL 8.4.6 | 使用协调人提供的、通过实例 UUID 和会话时区核对的本机一次性 MySQL，执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests_mysql/test_maintenance_records_mysql.py`，退出 0，1 通过。测试创建并回收自己的唯一合成 schema，在缩小的前驱形态上验证本后继 DDL、停机精度、主键和值、既有 FK、故障默认状态与时钟。未执行整个历史 Alembic 链。 |
| Alembic 图 | `UV_NO_CACHE=1 uv run --frozen --no-sync alembic heads` 退出 0，唯一 head 为 `63ee9a7124d0`。 |
| 前端注册与构建 | `pnpm check:modules`、`pnpm test:modules` 均退出 0，133 测试通过。用合成页面授权、同源 API 和关闭应用 mock 的配置执行 `pnpm build --outDir <本任务临时目录>/site --emptyOutDir` 退出 0。Vite 报告现有依赖包体积提示。 |
| 现有全局 Swagger 标签测试 | `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -m no_db tests/test_openapi_router_tags.py::test_openapi_contains_only_public_core_operation_tags` 的维保预期已同步，测试仍因缺少 `Quality - Defects` 失败，退出 1。协调人在原始 HEAD 隔离档案中复现同一失败。维保精确路径、标签和发布 schema 由新增测试单独通过。 |
| 文档和差异 | 核对发布合同两语言相对链接、示例和 OpenAPI，`git diff --check` 退出 0。 |
| 浏览器 | 在本机隔离 Chrome 中使用正式构建与 Playwright 可控 HTTP 响应，应用 mock 关闭。测试时区 America/New_York。1440×900、1024×768 各跑明暗两主题，三类列表和字段页均能加载。详情及新增／字段编辑弹窗页脚可达，遮罩取消期间无写请求。另在最后构建打开停机列表，等加载遮罩退场后真实拖动表头，重开验证列宽恢复，点击重置验证本机记录清除。隔离浏览器最终检查退出 0。 |

## developer_handoff

精确范围为 Human Owner 批准的 `ARCH-MAINT-001 r1`。上述实现位于正式交付工作树，基线 HEAD 为 `2fb1e99`，没有新 commit。当前验证是 Development 自检。交 Verification 通过本文件的实测路径独立验证，按 spec AC01–AC09 记录覆盖、差异和真实采用边界。

目标环境仍需历史时区与现有调用方核对、显式批准的库迁移和权限配置。现场 SMA、真实 dev/生产库、正式部署及服务切换本轮均未操作。完整历史 Alembic 链与正式采用可从独立环境另行核对。

已关闭自有浏览器与本机预览服务，清理自有测试构建、浏览器夹具、日志和 MySQL 合成 schema。协调人准备的一次性 MySQL 服务交其继续供独立 Verification 使用并清理。原有界面预览是批准时的设计参照，未修改。

## 2026-12-01 · QA1 返工与再次 developer_handoff

独立 Verification 已记录 `qa_failed`。本次在同一已批准 r1 上修正两项发现。

- **F1。** 在 `backend/app/maintenance/schemas/records.py` 对公有 POST 的必填和可选业务日期、时间以及列表双端筛选增加原始输入格式校验。纯日期必须是 `YYYY-MM-DD` 字符串。日历时刻必须是含明确偏移的 RFC 3339 字符串。数值、数字字符串、时间戳冒充纯日期、无偏移时刻和非法日历值均返回 422。续交底层校验实际日历和偏移。私有旧停机日期解析及响应 schema 沿用既有行为。以独立 `PublicFaultCreate` 类型挂载公有故障创建，维持私有故障请求类型。重新生成 `contracts/published/http-api/maintenance-records-v1/openapi.json`。确认发布路径集合与其他模型 schema 字节解析后内容一致，只切换对应请求模型定义。新增 SQLite HTTP 聚焦回归覆盖三类 POST 每个时间字段、GET 区间两端、拒绝后总行数不变和合法上海时间／纯日期查询。
- **F2。** `frontend-js/src/app/maintenance/views/RecordsPage.vue` 恢复完成保养的操作人必填。提交前复用现有修整与必填校验，日期仍必填。空白和纯空格留在对话框并提示。合法完成继续送既有 PUT，操作人修整首尾空白，状态恢复 `normal`。

| 自检 | 结果 |
| --- | --- |
| SQLite 与运行时 OpenAPI | 在 `backend` 执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests/test_maintenance_records.py`，5 passed，退出 0。包括新增 F1 的三类 POST 和双端 GET 反例、无新增行与合法边界。Alembic heads 同锁定环境，退出 0，仍为 `63ee9a7124d0`。 |
| MySQL | 在原专用实例凭据、端口、UUID 配置下执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests_mysql/test_maintenance_records_mysql.py`，1 passed，退出 0。仅使用该测试创建并清理的唯一合成 schema。 |
| 前端 | `pnpm check:modules`、`pnpm test:modules`（133 passed），以及 `VITE_FRONTEND_MOCK_ENABLED=false VITE_API_BASE_URL=/api/v1 pnpm build --outDir <本任务临时目录>/site` 均退出 0，仍仅有已知大 chunk 等构建提示。 |
| 隔离浏览器 | 本机 Chrome 加载上述正式构建，使用 Playwright 拦截接口，仅本机合成 HTTP 响应。1024×768、America/New_York。以初始操作人为空的保养日志执行空值保存、纯空格保存、取消、遮罩关闭、有效填写并保存。前四者合计零 PUT，有效保存只发送一次预期 PUT，操作人为 `TECH-01`、状态 `normal`、日期纯日期。浏览器退出 0。 |
| 文档和差异 | `git diff --check` 退出 0。发布 OpenAPI 运行时对照含于聚焦测试。 |

正式工作树包含返工，准许独立 QA2 按相同 r1 复验。尚未操作正式数据库、SMA 或部署。保留既有全局 Swagger 基线限制，完整历史迁移与正式采用边界仍见第一次交接。已关闭自有监听与浏览器并清理返工构建、日志与浏览器夹具，自有 MySQL 合成 schema 已回收。协调人持有独立 QA 继续使用的一次性实例。

## 2026-12-01 · QA2 返工与再次 developer_handoff

QA2 独立复验确认 F1、F2 已修复，并以 F3 退回新私有时间合同。本次在同一已批准 r1 上修改 `backend/app/maintenance/schemas/records.py` 与 `backend/tests/test_maintenance_records.py`。

- 私有故障 POST 和 PUT 的 `occurredAt`、`recoveredAt`，以及该列表新增的 `startTime`、`endTime`，复用严格带偏移 RFC 3339 校验。保养私有列表新增的 `startDate`、`endDate` 复用严格纯日期校验。旧私有停机请求沿用无偏移兼容，旧私有保养 CRUD 保留原解析和响应形状。运行时测试与发布 OpenAPI 内容一致，本次未重生成合同文件。
- 新增 HTTP 回归覆盖故障 POST/PUT 两个字段及查询两端，保养查询两端，整数和数字字符串、缺少偏移、串用日期和时刻以及非法日历。拒绝返回 422，故障总行数与原业务行完整值不变。合法跨偏移故障查询、恢复时间更新及合法保养日期等号筛选可用。回归验证旧保养创建、修改的输入和直接记录响应。既有测试继续覆盖旧停机和公有请求。

| 自检 | 结果 |
| --- | --- |
| SQLite、HTTP 和运行时 OpenAPI | 在 `backend` 执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests/test_maintenance_records.py`，6 passed，退出 0。 |
| Alembic | 同锁定环境执行 `alembic heads`，退出 0，唯一 head 仍为 `63ee9a7124d0`。 |
| MySQL | 原一次性 MySQL 8.4.6 的端口、UUID 与时区核对后，执行 `UV_NO_CACHE=1 uv run --frozen --no-sync pytest --noconftest -q -p no:cacheprovider tests_mysql/test_maintenance_records_mysql.py`，1 passed，退出 0。唯一合成 schema 已回收。 |
| 文档与范围 | `git diff --check` 退出 0。本次未触及前端、迁移源码、规格、QA 记录或已发布的合同文件。前端构建与浏览器证据见前一次交接。 |

返工已整合至正式工作树，交新的 fresh-context Verification 按同一 r1 做 QA3。没有正式数据库、SMA 或部署操作。除已回收的自有测试 schema 外，本轮无保留临时资源。一次性 MySQL 实例由协调人继续管理。

## 2026-12-01 · Human Owner 授权的本机 dev 采用

Human Owner 要求先核对并备份本机 dev、执行本次迁移并启动前后端，以便实际查看后决定最终验收。以下是协调人执行和观察到的事实，Development 据实补录。本节限定于已确认的本机 dev 目标，沿用此前 Development 交接与独立 Verification 记录。

### 目标、停写与备份

- 应用配置与维护配置均指向 `127.0.0.1:3307` 的 `industrial_level_2_system`。MySQL `8.4.6`，实例 UUID 为 `10169961-baed-11f1-86f7-ba04ff8d0c0b`，会话时间偏移为 `+480` 分钟。迁移前精确 revision 为 `2acfa1b798e4`。
- 已核实并优雅停止本工作树的 backend reloader 与 Vite。停写检查发现 72 张 InnoDB 基表，`maintenance`、`maintenance_logs`、`stop_records` 各 0 行。目标 schema 无事件，停写检查期间未见其他连接。
- 使用同一 MySQL 版本容器中的 `mysqldump` 和一致性导出参数生成目标库全量逻辑备份。备份位于被 Git 忽略且权限已保护的 `runtime/backups/arch-maint-001-r1-20261201-115936.9bFE3c/pre-migration.sql`，共 3,437,563 字节，SHA-256 为 `389ae673a838ca077779ca090684cce28aab57198ecf1b02f110ecd4b11efafd`。已核对文件字节、签名、72 张基表、导出完成标记与导出中的前驱 revision。备份已保留，未执行恢复。

### 迁移与启动

| 检查 | 执行与观察 |
| --- | --- |
| 精确迁移 | 在 `backend` 用锁定 uv Python 环境执行 Alembic `command.upgrade(Config('alembic.ini'), '63ee9a7124d0')`，以已核对的精确前驱作为执行条件，成功完成。 |
| 迁移后结构与数据 | 实例 UUID、会话偏移保持一致，精确 revision 为 `63ee9a7124d0`。共 74 张基表，即原 72 张加上 `fault_logs` 和 `maintenance_field_definitions`。核对了两张既有记录表新增的 5 列、保养日志到维保项的外键和相关新旧表的 0 行记录状态。 |
| 后端启动 | `uv run --frozen --no-sync python run.py` 后台监听 `127.0.0.1:8000`。Swagger 文档和 OpenAPI 请求返回 HTTP 200，OpenAPI 含预期维保路由和标签，公有三类记录的列表路径声明 GET 与 POST。 |
| 前端启动 | `pnpm dev --host 127.0.0.1 --port 5190 --strictPort` 后台监听 `127.0.0.1:5190`，网页入口返回 HTTP 200。四个维保私有 API 通过前端代理匿名请求均返回 HTTP 401。两服务的 PID 和日志位于 `runtime/arch-maint-001-dev.kSDuv3`。 |

本机 dev 已应用本次后继迁移并启动服务。Chrome 中实际业务页须由 Human Owner 登录后查看，尚未获得最终验收。机器授权尚未配置，本次没有写入业务记录或连接实际 SMA。此次操作只执行从已确认前驱到 r1 后继的一步迁移。完整历史迁移链、备份恢复和正式环境切换未执行。

原前后端进程已结束。保留本次启动的前后端及其运行日志供 Human Owner 实际查看，待查看完毕或收到停止指示时回收。保留已校验的迁移前备份作为恢复材料，按 Human Owner 指定的保留要求清理。

## 2026-12-01 · 本机查看后的界面返工与再次 developer_handoff

Human Owner 在最终验收前要求按已确认的原型整理三个列表的筛选区，确保来源列首屏可见，压缩字段管理上方留白。本轮沿用 ARCH-MAINT-001 r1 的 R11、R12 和 AC08，在正式工作树实施。

- `frontend-js/src/app/maintenance/views/RecordsPage.vue`。三个列表统一使用与计划页一致的顶部标签表单，给对象输入与时间区间留出可用宽度，查询和重置跟随表单换行。来源移至对象列后，仍使用同一列宽键。保留筛选字段、详情字段顺序、行操作和表格滚动。
- `frontend-js/src/app/maintenance/views/FieldsPage.vue`。去除切换卡片的重复标题，让切换卡片按内容高度布局，三类选项保持在同一行。
- 两页在共享应用外壳启用 1280 px 最小宽度的区间内按浏览器可视区限制卡片宽度。原小屏断点沿用共享布局。

### Development 自检

| 检查 | 命令或观察结果 |
| --- | --- |
| 模块合同与回归测试 | 在 `frontend-js` 执行 `pnpm check:modules`、`pnpm test:modules`，均退出 0。模块校验覆盖 10 个组、34 条路由，测试 133 项通过。 |
| 生产构建 | `VITE_API_BASE_URL=/api/v1 VITE_SUPERVISOR_PAGE_ACCESS_JSON='["auxiliary.stop","auxiliary.shift","maintenance.fault","maintenance.log"]' VITE_OPERATOR_PAGE_ACCESS_JSON='["auxiliary.stop"]' VITE_FRONTEND_MOCK_ENABLED=false pnpm build --outDir /private/tmp/arch-maint-layout.9ZkJDz/site --emptyOutDir` 退出 0，保留已有 vendor chunk 大小提示。 |
| 列表布局和筛选 | Playwright CLI `run-code --filename check.js` 驱动独立 headless Chrome，生产构建由一次性静态服务器提供，所有 API 在浏览器中拦截。覆盖 3 个列表 × 2 个视口（1440 × 900、1024 × 768）× 明暗主题，共 12 组。PC 筛选单行，平板两行。对象控件宽度 180–266 px，时间区间宽度 318–541 px。查询和重置均在视口内，每组输入、请求参数和重置均通过。 |
| 来源与行操作 | 各列表使用合成行 `source: sma`，来源表头和数据完整位于首屏，宽度 110 px。平板来源右缘最远 561 px，固定操作列最靠左 744 px。停机、故障各 3 个行操作，保养 4 个。预设停机产线/来源宽度 155/127 px，重开后按原键还原。 |
| 字段管理与窄屏 | 4 个尺寸/主题组合的切换卡片均高 60 px，距下一卡片 16 px。三选项同一行，点选会请求对应的定义。760 px 宽度冒烟检查中，三类列表和字段管理卡片均有 500 px 可用宽度。浏览器无页面错误和写请求。 |

`developer_handoff` · ARCH-MAINT-001 r1 · 正式工作树基于 `2fb1e99`，本轮未提交 Git。两个 SFC 的 SHA-256 分别为 `fb121513588ab0d6dc0551b66eaa50b7ff2d23c891cb4cc18e306fdaa228afe7` 和 `19fae4a2bd5ac021747b6cec80031d58fec9ce73770e3dae09454bdd637ee2a5`，供 fresh-context Verification 核对。自检覆盖本轮视觉和筛选调整，真实本机 dev 登录后的页面由 Human Owner 查看。本轮浏览器使用合成数据，无真实 DB 写入、接口或迁移变更。

隔离浏览器和一次性静态服务器已关闭，临时构建和测试文件已回收。先前由协调人启动的本机 dev 服务继续供复核，迁移前备份沿用上一节保留要求。

### 本机 dev 预览实测

2026-12-01 约 12:35（Asia/Shanghai），协调人在已登录的 Chrome（1470 × 741）打开本机前端 `http://127.0.0.1:5190`。Development 据协调人观察补录，两份 SFC 的 SHA-256 实测仍与上节交接一致。

- 在停机实绩 `/auxiliary/stop`、故障日志 `/maintenance/faults`、保养日志 `/maintenance/log` 逐页查看。三个筛选区均为顶部标签、桌面单行。来源表头在第二列完整可见，位于固定操作列之前。本机 dev 三个列表为空，来源数据单元格的验证见上节合成数据自检。
- 保养项名称/编码的输入内区实测 167 px，筛选项容器 197 px。输入 `DEV-UI-CHECK`，点击查询和重置，输入框恢复为空。
- 字段管理 `/maintenance/fields` 的切换卡高 60 px，距列表卡 16 px。点击「保养日志」后列表标题随之切换。复核结束时标签页停留在保养日志页面。

本次预览没有写请求、业务数据写入、迁移或运行配置变更。本机 dev 服务继续运行，等待 Human Owner 最终验收。
