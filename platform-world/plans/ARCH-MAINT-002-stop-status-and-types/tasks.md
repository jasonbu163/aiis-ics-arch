Task ID: ARCH-MAINT-002
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Spec: [已批准 r1](spec.md)

# Development 记录

正式源码已整合到 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` 工作树，HEAD `91e0fd692dfa23f5585270d619714415dad4f328`，未提交。任务开始时工作树已有维保免认证、列序和表单反馈改动。此次在现行入口增量开发，部分文件的完整 Git diff 因此含早前变更。结构索引由协调人维护。

## 实施与实际文件

- 停机新增与修改按最终时间存状态。私有读取、公开读取和私有状态分页筛选都按结束时间判定。保存时间区间之前拒绝倒置输入，历史倒置记录仍可读。网页只读显示有效时间对应的状态，停机时长沿用原口径。
- 停机和保养类型采用一张配置表。类别和编码相互隔离，编码在同类按大小写无关查重，业务值匹配精确编码。日常保养历史 `routine` 与「日常保养」统一读取为 `daily`，两套历史字面仍可查。已存在的兼容别名按原语义保留，例如 `quality_issue`，同名配置返回 409。停用与未配置历史类型可随原记录保留，前端保存其余字段时省略未变的类型。
- 常驻实例采用前保留现有台账的列表与详情读路径。类型表缺失时私有列表返回空选项，配置接口及设置新类型的写入返回 503。其他数据库错误按既有异常链处理。类型模块能力取决于实际数据表。

| 目录 | 文件 |
| --- | --- |
| `platform-world/backend-python/app/maintenance/` | `api/records.py`、`crud/records.py`、`crud/async_type_configs.py`、`manifest.py`、`models/__init__.py`、`models/type_configs.py`、`record_domain.py`、`schemas/records.py`、`schemas/type_configs.py`、`services/records.py`、`services/async_type_configs.py`、`README.md`、`README.zh-CN.md` |
| `platform-world/backend-python/` | `alembic/versions/20261215_1600_b3a950e71c24_maintenance_type_definitions.py`、`tests/test_maintenance_records.py` |
| `platform-world/frontend-javascript/src/app/maintenance/` | `api/records.js`、`locales/en-US.json`、`locales/zh-CN.json`、`manifest.js`、`records.js`、`views/RecordsPage.vue`、`views/TypesPage.vue` |
| `platform-world/frontend-javascript/` | `README.md`、`README.zh-CN.md`、`tests/module-registry/page-access.test.mjs`、`tests/module-registry/registry.test.mjs` |
| `contracts/published/http-api/maintenance-records-v1/` | `README.md`、`README.zh-CN.md`、`openapi.json`、`examples/stop.json`、`examples/maintenance.json` |
| 当前任务 | `tasks.md` |

31 个实现与合同文件的按路径排序 SHA-256 清单为 `.local/ARCH-MAINT-002/dev/source.sha256`，清单自身 SHA-256 为 `1f0a86b64201cca8bb6798c964e1e5a24013829a0ec20721ed7fb71018c88bce`。在仓库根目录运行 `shasum -a 256 -c .local/ARCH-MAINT-002/dev/source.sha256` 可核对交接版本。

## DEV self-check

| 检查 | 命令与实际结果 |
| --- | --- |
| 后端锁定环境 | 后端目录以 `UV_CACHE_DIR=../../.local/ARCH-MAINT-002/uv uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_module_registry.py tests/test_core_migration_baseline.py` 运行，19 passed，退出 0。覆盖私人和公有写入、存量不一致停机状态、读时原状态与审计保留、结束时间省略/显式空、反例、分页、类型管理权限及两类同码隔离、默认双语项、大小写冲突和原值再编辑，以及公有 OpenAPI 与正式应用一致。初次收集抓到模块公共导入和错误码格式问题，已修复并重跑。最后一次完整聚焦回归前，多带了一个仓内不存在的测试路径，pytest 退出 4，已替换为实际迁移基线测试并通过上列命令。 |
| 编译和迁移 head | 同一锁定环境执行 `python -m compileall -q app/maintenance alembic/versions/20261215_1600_b3a950e71c24_maintenance_type_definitions.py tests/test_maintenance_records.py` 退出 0，字节码输出落入任务目录。执行 `python -m alembic heads` 退出 0，仅 `b3a950e71c24`。 |
| MySQL 加法迁移 | 后端目录载入专用配置 `.local/ARCH-MAINT-002/dev/env.sh` 后执行 `uv run --locked --offline python ../../.local/ARCH-MAINT-002/dev/setup_mysql.py`，退出 0。先确认 127.0.0.1:43862、schema、server UUID 与会话时区，再用任务独占 schema 建立旧维保模型及合成记录，stamp 精确父版本 `d8d7570f46c3` 后执行真实 Alembic upgrade。逐列核对 `TEST-LINE-001` 与旧 `routine` 保养样本一致，并核对 10 条默认项、顺序和新版本。协调人此前曾尝试空库全历史重放，在旧采集退役 `3d5f7a9c1e23` 停止。此后使用专用旧结构样本测试本任务后继。测试没有覆盖此前无关迁移的全链空库重放。 |
| MySQL API 与兼容版本 | 同环境执行 `uv run --locked --offline python ../../.local/ARCH-MAINT-002/dev/mysql_http.py`，退出 0。临时后继 `f8f30002abcd` 只增加无关表，revision 推进后使用正在运行的正式源码入口验证两类类型创建和 409、精确编码及非 ASCII 校验、匿名发现→新增→回查、停用后拒绝新写并保留历史，再启用。临时 revision 已降回 `b3a950e71c24`。验证本任务的 schema downgrade 提示保留表和业务数据，版本及配置行保持。旧应用构建未实际启动。 |
| 前端 | 前端目录 `pnpm check:modules` 退出 0，39 个路由。 `pnpm test:modules` 退出 0，138 passed。 `pnpm build --outDir ../../.local/ARCH-MAINT-002/dist --emptyOutDir` 退出 0，Vite 报告既有大包体积提示。 |
| 浏览器及运行时 OpenAPI | `node .local/ARCH-MAINT-002/dev/browser.mjs` 退出 0。使用实际 PW 前端 43864、FastAPI 43863 和隔离 MySQL，Chrome 视口 1536×980，浏览器时区 America/Los_Angeles。核对英文日间、中文夜间、类型上卡切换与下卡数据，网页新增/停用类型，日志网页选择现有维保项与启用类型、新建及回读，普通用户配置 API 403。核对旧停机 30 分钟、网页新建前只读状态随时间变化、反例提示、编辑清空与详情回查，以及匿名同类发现编码后 POST/GET。现场数据与现场 SMA 联调均未执行。公开文档对照了实时 OpenAPI。截图落在任务临时路径。 |
| 差异与文档 | `git diff --check` 退出 0，新增和修改的相对链接与示例 JSON 可解析。扩大到全部前端 README 的链接扫描发现两语原有 `FIELD_SETTINGS_GUIDE.zh-CN.md` 链接失效，已通过 HEAD 对照，超出维保任务范围。 |

## 采用现状

常驻后端 8000 已随现有服务热更新暴露类型接口，公有类型查询当前实测 HTTP 503。常驻 5190 仍是现有正式源码 Vite 入口。常驻 dev 库、服务配置及业务数据未经本任务迁移或写入。采用前需审核集成方历史写入码、为所需合法码配置或调整调用方，获授权后再迁移至 `b3a950e71c24`。如果常驻库尚未到达精确父版本，先按各迁移自己的前置与审批边界核对。应用回退应保留已建立类型和业务数据，早期网页可能仅显示新增类型的原码。

## 精确交接与临时资源

- 交接给主会话协调人启动 fresh-context Verification，使用已批准 [ARCH-MAINT-002 r1](spec.md)、上述正式工作树与文件清单。本记录为 DEV self-check。
- 保留 `.local/ARCH-MAINT-002/dev/` 下临时脚本、日志、截图和文件校验清单，以及 `.local/ARCH-MAINT-002/dist/`、`.local/ARCH-MAINT-002/uv/`、`.local/ARCH-MAINT-002/pycache/`，供 Verification 复现；验收后按项目流程清退。
- 保留协调人启动的 Docker context `desktop-linux` 任务容器 `arch-maint-002-r1-mysql`，环回 43862，Docker `bridge`，`tmpfs /var/lib/mysql`，无持久卷。任务 schema 为 `arch_maint002_dev`。协调人负责 `.local/ARCH-MAINT-002/db/` 和独占容器的后续清退。供独立复测的 43863、43864 环回服务也暂保留。未使用新增 worktree 或分支。
- 已回收临时无关迁移表和单次运行的 Chrome 进程。现有常驻容器和服务保持用户控制。

## QA 后本机 dev 采用 · 2026-12-15 上海时间

本节记录协调人在[独立验证](checklist.md)后执行的本机采用。Human Owner 另行授权「授权，QA 通过后按上述范围迁移本机 dev」。前文「采用现状」为 Development 交接时的记录。

- 协调人核对目标为 `127.0.0.1:3307` 的 `industrial_level_2_system`，MySQL 8.4.6，服务器 UUID `10169961-baed-11f1-86f7-ba04ff8d0c0b`。MySQL 时区配置为 `SYSTEM`，实际偏移 UTC+480 分钟。目标库当时有 1 种停机业务类型码、0 种保养业务类型码，已存类型码均可识别。
- 迁移前用 `.local/ARCH-MAINT-002/adopt/backup.py` 在容器内执行 `mysqldump`，备份 77 张 InnoDB 表，并核对表集合、导出结束标记与前驱 revision。备份为 `.local/ARCH-MAINT-002/backups/20261215-173105/pre-migration.sql`，共 3,465,785 字节，SHA-256 为 `b4d1cfc36623d57d27846eca4bf2b6e9d20e27c5ac9bfd8a96a4e99b2958030b`。文件单独保留，任务临时资源清退时继续保留。
- `.local/ARCH-MAINT-002/adopt/apply.py` 复核目标后，Alembic 一步从 `d8d7570f46c3` 升级到 `b3a950e71c24`。升级后共有 78 张表，五张既有维保表的摘要与迁移前一致。
- 常驻后端两类类型的集成 GET 均返回 HTTP 200，分别得到 6 条停机类型和 4 条保养类型。Swagger 已显示 `Maintenance - Type Configs`。停机列表及详情回读 `TEST-LINE-001`（ID 1）为 `completed`，时长仍为 30 分钟。前端 `127.0.0.1:5190/maintenance/types` 返回 HTTP 200。
- 本次采用未执行备份恢复或写入真实业务记录。Human Owner 最终验收待记录。
