Task ID: ARCH-MAINT-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD

# 维保业务编码与 API 规范化开发交接

2026-12-16，已核对 [owner_approved r1](spec.md)。基于正式工作树 91e0fd692dfa23f5585270d619714415dad4f328 及既有未提交变更。开发和自检在仓根 `.local/ARCH-MAINT-004/src/` 的隔离副本完成。**尚未整合正式树**。8000 常驻热加载运行中，旧库缺少五列。当前不可切换或恢复手测。协调者已确认先验证隔离候选，等目标库专项授权和切换窗口再整合。

## 交付文件

下文 D 指仓根 `.local/ARCH-MAINT-004`。D/files.txt 完整列出 23 个文件，D/sha.json 记录正式树原文件及候选 SHA256，QA1 原补丁（已归档到 D/qa1-base/candidate.patch）的 SHA256 为 `cb41eb245092e486562cc3266794cd10984beb7283911d1d26f606a89c841a70`。正式树仅任务文档已落地。

- platform-world/backend-python/app/maintenance 下 models/{maintenance,records}.py、schemas/records.py、api/{routes,records}.py、双语 README。三类模型、输入输出、筛选、7 条业务查询、隐藏兼容入口、11 组 Swagger 标签。复用原 CRUD 过滤和授权。直接导入任务模块被 Registry 未声明依赖预检拒绝，因此按同一 ASCII 规则实现，测试对照 task_number。
- 同后端 alembic/versions/20261216_1200_a14c802e71b5_maintenance_codes.py、tests/test_maintenance_records.py。新增迁移在任何 DDL 前检查配置及历史 JSON 键，五个可空列各建非唯一索引。
- platform-world/frontend-javascript/src/app/maintenance 下 api/records.js、records.js、views/RecordsPage.vue、locales/{zh-CN,en-US}.json。保留 recordType 和历史菜单。三页读写、列表、筛选及详情使用顶层编码。
- contracts/published/http-api/maintenance-records-v1 下双语 README、openapi.json、examples/{stop,fault,maintenance}.json，另有 CODE_INDEX.md、platform-world/PLAN 双语索引。集成操作 18 个。

## DEV self-check

在仓根设置 `D=$PWD/.local/ARCH-MAINT-004`。后端目录为 `$D/src/platform-world/backend-python`，前端为同级 frontend-javascript。使用已安装项目锁定环境软链接，未安装项目依赖。

1. 后端 `set -a; source .env.example; TESTING=True; MYSQL_PORT=1; set +a`，再 `UV_CACHE_DIR="$D/uv" uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider`，退出 0，26 passed，D/tests.log。SQLite 测试涵盖历史记录、权限、别名、编码组合与分页、时间双闭、迁移冲突前置拦截及公开合同。相同环境执行 `python -m compileall -q app/maintenance alembic/versions/20261216*py tests/test_maintenance_records.py`（同 uv 前缀），退出 0。
2. 前端 `set -a; source .env.example; VITE_PROXY_TARGET=http://127.0.0.1:43963; set +a`，再 `pnpm --config.verify-deps-before-run=false build` 退出 0，D/build.log，含既有块大小提示。首次未载入示例配置时缺页权限，后端也曾缺测试配置，已在进程内补齐。
3. 专项授权的 Docker desktop-linux，arch-maint-004-r1-mysql，arch-maint-004-net、arch-maint-004-data，127.0.0.1:55410。D/db/inventory 由协调者维护。仅使用 arch_maint004_dev，核对 UUID、库名、空表集合和 UTC 偏移 480 分钟（@@session.time_zone 为 SYSTEM）。后端 `source "$D/env.sh"` 后执行 `uv run --no-sync --locked --offline python "$D/setup.py"`，退出 0。D/mysql.log 记录模拟旧记录、预置类型及自定义配置，b3a950e71c24 → a14c802e71b5 → b3a950e71c24 → a14c802e71b5，数据、空值及索引复核通过。脚本只接受空库，禁止在现存 dev 重跑。独立验证使用另行保留的 arch_maint004_qa，自行绑定该库，勿复用开发库写入。D/report.py 经同一环境 .venv/bin/python 执行，退出 0，MySQL 同日起点的报表查询保留 30 分钟旧记录。
4. 后端上述隔离环境运行 create_app(testing=True) + uvicorn 127.0.0.1:43963。前端上述环境 VITE_APP_PORT=43964，`pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 43964 --strictPort`。仓根 `node "$D/browser.mjs"` 与 `node "$D/swagger.mjs"` 各退出 0。Chrome 英文新增、编辑清空任务号、查询重置、详情、旧记录及状态、中文三页字段和类型、普通用户配置 403、正式 URL 及公开回查通过。Swagger 直接 CDN 不通，使用 npm 官方 swagger-ui-dist 5.17.14 同主版本静态资源仅浏览器内拦截 CDN，验证真实 /docs 的 11 个维保组、POST 示例、匿名 Try it out，未改项目 Swagger 服务。D/browser.log、D/swagger.log、D/backend.log、D/frontend.log 可查。
5. 仓根 `python3 "$D/check.py"` 与 `git apply --check "$D/candidate.patch"` 均退出 0，核对文件变动、增量空白及新 Markdown 链接。check.py 会重新生成基线与补丁，交接后不要重跑。

## 限制与下一步

首次 SQLite 报表测试发现历史空格格式记录与 T 格式同日起点按文本比较漏查，既有报表逻辑不在本次范围内。SQLite 改用跨日范围核对 ORM 历史映射，另用目标 MySQL 验证原同日查询。未验证实际常驻数据库、现场设备或交付部署。

Verification 应先核验 D/sha.json 和补丁，再独立复核。目标切换前须核对并备份目标库、取得专项授权。在可控切换窗口先应用本次迁移，再确认基线未漂移并在仓根执行 git apply --check 及 git apply，核对每个 candidate SHA 和运行入口。任一基线变化停止自动应用，保留他人改动。尚无目标库迁移、发布或回滚授权。D 下候选、临时脚本、隔离前后端及 MySQL 资源均保留供独立复核，待正式整合、验收及证据持久化后由协调者定向回收。

## QA1 返工后 developer_handoff · ARCH-MAINT-004 r1

保留 [QA1 失败记录](checklist.md)，原补丁、原摘要及首轮测试日志已归档 D/qa1-base。本轮仅在隔离候选修复 F-QA1-001、F-QA1-002。新的 D/candidate.patch SHA256 为 `9575a932ed2eeb3e7eeccaf7a4b9d482ad1c75966f2fee1a5770e12306771e1b`，23 个路径与原基线不变，更新 D/sha.json 候选摘要。正式源码未整合，未动常驻 dev 库。后续仅使用新候选复验。

- schemas/records.py 去掉默认停机示例中的自定义值。api/records.py 为 18 个公共操作加入真实业务语义的 200 示例、配置前提、可选类型及必填自定义值说明。保养依旧要求预先存在 maintenanceId。本次未放宽请求校验。
- 同步公开 openapi.json、示例及双语 README。tests/test_maintenance_records.py 检查全部公共 200 示例结构、日期和状态，逐条比较三个请求示例与发布文件，并在未设自定义字段、已存在维保项 18 的隔离库实际提交。
- 同上环境重跑两组 pytest，27 passed，退出 0。compileall、D/check.py、git apply --check 均通过。D/examples.mjs 经 node 执行退出 0，详见 D/examples.log 和 D/backend2.log。绑定 127.0.0.1:43983 的新候选后端使用 arch_maint004_dev。Chrome 实际核对 11 组、全部 18 个公共操作渲染的 200 示例与运行时 OpenAPI 一致，通过 Swagger UI 原样执行三个 POST 均 200，按线查询 200。沿用本地 Swagger 5 静态资源，主动拦截外部 favicon。前端及迁移代码无变动。43963 是首轮旧进程，禁止作为本轮复核入口，复验请使用独立端口和独立 QA 库。43983 随任务隔离资源在验收后定向清退。

## QA2 返工后 developer_handoff · ARCH-MAINT-004 r1

保留 [QA2 失败记录](checklist.md)。上一候选补丁、摘要和日志存 D/qa2-base。仅以最新 D/candidate.patch 为准，SHA256 `d6c3935a1740d129fde4b64e48b2aabad277ceb081706be759903c70b414f5b2`。D/sha.json 的 23 个原基线均未漂移，正式树未整合。

- F-QA2-001 生成 OpenAPI 时会消除示例中的 None，现将 api/records.py 的故障 GET 统一改为已处理、恢复时刻 2026-11-30T10:10:00+08:00。未改输出模型、校验或实际业务行为。发布 openapi.json 同步。tests/test_maintenance_records.py 对 18 项生成后的 200 示例递归核对 required、逐项调用对应输出模型验证、核对恢复时间顺序和状态。
- 同上环境执行 `uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -x -p no:cacheprovider`，首次测试映射未考虑 /api/v1 前缀，改为按应用实际挂载路由匹配，最终 27 passed，退出 0。compileall、D/check.py、git apply --check 均通过。
- 仅本轮 44003 是最新隔离开发后端。node D/examples.mjs 在 Chrome 实查 18 个渲染值、公开合同一致，三个默认请求原样 POST 均成功，D/examples.log、D/backend3.log。curl 只读获得 D/runtime3.json，复用 D/qa2/required.py 核对该运行时及发布合同，无缺键。未变动前端和迁移。交新上下文复验，待批准并整合之前不恢复常驻手测。44003 与早先隔离资源在验收后按约定清理。

## QA3 后本机 dev 采用 · 2026-12-16 上海时间

在 [独立复验 QA3](checklist.md) 后，协调者转交 Human Owner 明确授权「授权按上述范围迁移本机 dev 并切换」。本节取代前文关于未整合及常驻环境的状态。未执行任何真实业务数据写入、恢复、降级或发布。

- 正式后端目录使用 `PYTHONPATH=. UV_CACHE_DIR="$D/uv" uv run --locked --offline --no-sync python "$D/adopt/<script>.py"`，依次执行 check、backup、apply，整合后执行 readback，均退出 0。检查应用实际配置、容器 aiis-ics-arch-database-only-mysql、MySQL 8.4.6、127.0.0.1:3307、industrial_level_2_system、UUID 10169961-baed-11f1-86f7-ba04ff8d0c0b、偏移 +480 分钟。无历史自定义键冲突、无意外列或索引、无额外待迁移版本。
- D/backups/20261216-114830/pre-migration.sql 共 3,648,442 字节，SHA256 `865a4e20952aa72330602b60dcc40d79572ad36cdd1316531ab091ac468c05c7`。核对 78 张 InnoDB 表集合、导出完成标记、前驱版本、文件重读摘要。单独保留此目录供必要恢复，任务临时清退不得删除。
- 通过已核验候选 Alembic 目录只执行 b3a950e71c24 → a14c802e71b5。五列均为空且索引符合预期。停机 2 条、故障 2 条、保养日志 0 条、维保项 0 条、字段 2 条、类型 11 条，六张表全部既有列的行摘要与备份前一致。
- 再核验 SHA 及 `git apply --check` 后仓根 `git apply "$D/candidate.patch"` 成功。正式树全部 23 项 SHA 与 QA3 候选一致，git diff --check 退出 0。后续 PLAN 状态由协调者机械同步。无 Git 提交。
- 8000 /docs、/openapi.json 为 200，11 组、18 个公共操作及发布 schema 匹配。三个列表、7 条专用查询、旧保养列表和停机 ID 2 均 200。TEST-LINE-002 回读 completed、45 分钟，TEST-EQ-002 查询一条。5190 三个页面入口、实际 Vite 模块及代理转发按线查询均 200，已确认新版字段和正式 API 入口。仅执行只读 HTTP 回查，未登录或写入测试记录。证据 D/adopt/apply.log、D/adopt/readback.log。常驻 dev 可恢复手测，保养新增前请先准备已有维保项。隔离资源清退由协调者按验收边界处理。
