Task ID: ARCH-PW-036
Revision: r4
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-PW-036 r4 A 离线交付，协调方收尾本次临时资源，B1/B2 暂缓
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 源码远程维护 MySQL、按操作核验权限和分机部署兼容
Owner: Platform World
Related Task: ARCH-PW-022, ARCH-PW-023, ARCH-PW-029
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# ARCH-PW-036 r4 A 独立离线验证

## QA1 · 2026-12-29

**qa_failed**。既有定向测试通过，补充核对发现历史授权预检与真实解析结果不一致，受限首装所需权限在指南中缺项，status 也未区分可证实缺表和权限不足。仅退回 r4 A 实现及对应说明。Human Owner 尚未终验。

### 依据与环境

独立 Verification 在 fresh context 接受 [r4 A 批准规格](spec.md) 和 [Development 交接](tasks.md)。正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，main，HEAD `49b8d835fb757141b6fe7b1d05cbdae4f802edd9`，实现已整合未提交。核对根契约、工作流、相关 README/PLAN、diff、未跟踪入口与测试，开发记录及 `.local/ARCH-PW-036/dev/unittest.log` 末尾为 11 项 OK。变更为交接所列后端、薄入口、定向测试、四对说明、索引及任务记录。部署器、历史版本、业务 API、C#、前端、Compose 无修改。本轮仅写本清单。

Mac Darwin arm64，uv 0.7.8，已有 Python 3.13.3，Node v22.19.0。未读取真实配置或凭据，未访问网络、数据库、部署实例、Docker 或服务，未加载 tests/conftest.py。未执行真实迁移、收权、部署或推送。

### 可复现的失败

1. **F01 · AC02、AC10 · 首条 DDL 前未拦截历史不兼容授权。** [db_connection.py](../../backend-python/scripts/maintenance/db_connection.py) 第 160–188 行正则允许多个空白，历史兼容预判只拆权限，未按历史逻辑复核作用域。沿用 test_db_offline 的 DIRECT、SCOPE、USER 和 USAGE，合成 `f"GRANT {DIRECT} ON  {SCOPE} TO {USER}"`（ON 后两空格）。`permissions(fake, row, "init")` 通过。在同一假连接设置匹配的 pw_empty_bootstrap 和 MAINT_RETIRE 目标，用实际脚本图倒数第二项 [c716ab3d90ef](../../backend-python/alembic/versions/20261218_1200_c716ab3d90ef_retire_maintenance_items.py) 的 dependencies 仅做只读解析，第 82–92 行保留作用域前导空格，报 `Insufficient privileges for cross-schema dependency audit`。原套件用 fake.apply 替代每一步，未发现此差异。实际风险是到第 39 步才暴露异常，之前的 DDL 可能已经提交。请在新入口首条 DDL 前按历史对原字符串的识别条件阻断，保留原授权与历史文件。仅复核原始授权语义，不需运行迁移。
2. **F02 · AC04、AC10 · 受限首装指引不满足实际读取要求。** [中文](../../docs/python-typescript-operations.zh-CN.md#源码维护-mysql)及[英文](../../docs/python-typescript-operations.md#source-mysql-maintenance)要求非 DDL 身份对 users 有 SELECT、INSERT。[db_connection.py](../../backend-python/scripts/maintenance/db_connection.py) 第 175–179 行也接受仅此表级授权。模拟已到 HEAD 的实例，仅向该身份显示 users，`bootstrap-users` 退出 2，报 `finish schema first`，未创建账号。[db.py](../../backend-python/scripts/maintenance/db.py) 第 283–306 行先要求读取 alembic_version 和历史表 ingest_contract 元数据，第 241 行锁内复查版本。当前测试用整个库的 SELECT、INSERT，覆盖不到受限身份。请对齐所需最小可见性、错误提示及双语指南，保留结构完成保障。不得用额外 DDL 或无关全库权限解决。
3. **F03 · AC01、AC03 · status 对缺失和不可见给出同一结果。** [db.py](../../backend-python/scripts/maintenance/db.py) 第 67–83、290–303 行。沿用完整单库 DIRECT（含 SELECT，无角色或部分撤销），已存在 users、缺 alembic_version。对照只可见 users 的表级 SELECT，两个 status 均退出 0，均为 `current=missing-or-invisible, status=unknown`，未据可见性区分已证实非空无版本与权限不足。R2 要求两者分别报告，R3 将前者列为不支持。请保留无法证明时的保守结果，在可证明时给出明确原因和下一步。两种情况下均未写入。

### 命令和结果

| 检查 | 结果 |
| --- | --- |
| 根目录 `git status --short -uall`、`git diff`、`git diff --check`、`git diff --exit-code 49b8d835fb -- platform-world/backend-python/alembic/versions` | 均退出 0，另逐项读取未跟踪文件，无新历史版本 |
| backend-python 下 `uv run --offline --no-sync --no-python-downloads python -B -`，内联导入 scripts.maintenance.test_db_offline 为 suite，设 suite.LOCAL 为 QA 目录后执行 `unittest.main(module=suite, verbosity=2)` | 退出 0，11/11，12.985 秒。清空业务环境，TMPDIR 设为任务 qa 绝对路径，UV_CACHE_DIR 指向其 cache，禁写字节码，审计钩子拒绝打开 .env、socket.connect 和 getaddrinfo。使用原合成配置和替身 |
| 根目录 `node --input-type=module` 导入 deployment/tests/db.test.mjs，进程内仅将 mkdirSync 和 mkdtempSync 的 dev 临时前缀重定向至 qa，`node --check platform-world/deployment/db.mjs`、`sh -n platform-world/deployment/db.sh` | 均退出 0，2/2。sh 和 Node 运行假 uv，PowerShell 仅检查脚本内容 |
| 同一 uv 前缀内联读取变更及未跟踪文件，compile 检查 7 个 Python 文件，核对新增 Markdown 相对链接和片段（含 spec、tasks），检查未跟踪文件行尾 | 退出 0，60 个链接通过，无多余行尾空白 |
| 同一 uv 前缀及防护，以 Maintenance.setUp、Database 和 Rows 复核 F01–F03，结束执行 doCleanups | 探针均退出 0，复现以上偏差。命令成功表示复现成功，业务结论为失败 |

### Acceptance Audit

| 验收项 | 结果 | 证据及边界 |
| --- | --- | --- |
| AC01 | 失败 | 五项独立、测试与非 MySQL 拒绝、空覆盖、旧输入冲突、取消、UUID 错登记及 main 分派通过。端口映射由显示的双端口和来源供操作者确认。status 见 F03 |
| AC02 | 失败 | 假连接核验锁、旧表实查、40 步顺序、非空、忙锁、证据错误及中断。历史授权前置有 F01 |
| AC03 | 失败 | 单前驱只调目标一步，拒绝旧版、未知、已有列、错误登记、未确认及不支持版本。目标无操作无锁无 UUID。九表、激活、索引及触发器由原 e4122104c101 检查，未实际跑 DDL。非空无版本报告有 F03 |
| AC04 | 失败 | 旧 schema 严格输入、逐版输出及旧显式账号合同保留，同名非管理员或禁用拒绝。分机、收权、回退说明与链接已核。受限首装见 F02 |
| AC05 | 通过 | 独立快捷入口转发四动作、参数、工作目录、退出码，缺 uv 或虚拟环境拒绝，Python 帮助和错误参数不加载目标。合成口令未出现在失败输出 |
| AC06 | 通过 | 真实注册路由与假 SQL 记录覆盖启动、登录、用户读写、实绩、采集写入。结合 runtime_now 和连接源码核对日常路径，status、首装和无操作无 server_uuid。旧显式探针与迁移保留。采集部分依赖由替身承担 |
| AC07 | 通过 | 模拟 8.0.45 已到目标，版本目录零改动。合成 mysql 私网配置、settings 无新增维护依赖、JWT 仍必需、main:app 与原 schema 校验通过。未运行旧镜像或接入现场 |
| AC08 | 通过 | 静态分派及 win32 替身验证完整 init 前拒绝并提示 Mac/Linux，status、单步升级可调，首装不经 POSIX 证据检查。未作分系统实测 |
| AC09 | 通过 | 锁定驱动实际认证方法配合假 socket。域名、IP、CA 和名称失败、无 TLS 能力时零认证发送。四动作和临时换账号共用连接，注入 Alembic 原连接，未实测远程信任 |
| AC10 | 失败 | 额外单库权、单库 ALL 历史阻断、转义下划线、角色与跨库拒绝、收权和三触发器权限提示已核。F01、F02 待返工 |

### 交接与资源

请 Development 在 r4 A 内修正 F01–F03 并记录最小离线自检，重新 developer_handoff 后由新 fresh-context Verification 复核。B1/B2 暂缓，真实远程 TLS、Windows 原生完整初始化、实际 DDL、文件持久性、收权、现场可用性均未验证，也不属于此次失败条件。Human Owner 最终验收待后续独立 QA。

测试夹具已自动回收合成登记、证据、假 uv 及入口副本。保留 `.local/ARCH-PW-036/qa/` 下 uv 缓存、锁文件及 xcrun_db 工具缓存、Development 的 `.local/ARCH-PW-036/dev/` 缓存及日志供返工复查。正式证据已记于本清单和 tasks，验收且无依赖后由协调方定向清退。未操作 notifier 或其他资源。

## QA2 · 2026-12-29

**qa_passed，仅 ARCH-PW-036 r4 A 离线范围。** 依据 [r4 A 规格](spec.md) 与 [第二次开发交接](tasks.md)，新的 fresh-context Verification 复核并关闭 F01–F03。QA1 的失败和有效证据保留。无 A 阶段剩余阻塞，提交 Human Owner 终验。

### 候选与命令

正式工作树与 QA1 相同，main `49b8d835fb757141b6fe7b1d05cbdae4f802edd9`，改动已整合未提交。核对 diff、未跟踪实现、原 c716 历史解析及双语操作说明。开发日志 unittest、rework、rework-status 分别为 11、5、5 项 OK。用 `shasum -a 256` 核对本轮测试前后内容一致，依次为 db.py、db_connection.py、test_db_offline.py、python-typescript-operations 英文及中文，摘要前 12 位为 `f14e125cb088`、`124d3a98bd8d`、`f71ad6a3f62c`、`e34fb08946d3`、`4fc90e503693`。

- Mac Darwin arm64，uv 0.7.8，项目 .venv Python 3.13.3。后端目录以 `env -i` 隔离环境，保留 PATH，HOME、TMPDIR 和测试模块 LOCAL 指向仓库 `.local/ARCH-PW-036/qa2/`，UV_CACHE_DIR 指向其 cache，UV_OFFLINE 和 PYTHONDONTWRITEBYTECODE 均为 1。内联 Python 审计钩子拒绝打开 .env、app.env、网络连接、DNS、SQLite 连接及启动子进程。未加载 tests/conftest。
- `uv run --offline --no-sync --no-python-downloads python -B -` 内联用 unittest.TestSuite 执行 `scripts.maintenance.test_db_offline.Maintenance` 的 test_grants、test_admin、test_status_and_noop、test_init_and_stop、test_upgrade。退出 0，5/5 通过，0.782 秒。仅模拟迁移调用。
- 同前缀内联用 Maintenance.setUp、Database、invoke、模拟 Session 和 doCleanups 独立断言下表的 JSONL 字段、调用次序和无写入分支。退出 0。另对 3 个返工 Python 文件作内存 compile 和行尾检查，双语操作页新增章节 8 个相对链接目标均存在。根目录 `git diff --check`、`git diff --exit-code 49b8d835fb -- platform-world/backend-python/alembic/versions` 均退出 0，历史目录无未跟踪文件。

### 验收复核

| 项目 | 实测结果 |
| --- | --- |
| F01 · AC02、AC10 通过 | 原样复核 ON 后两空格的单库直授。历史 dependencies 只读解析拒绝，新 init 返回 2，明确报告 c716ab3d90ef 需显式授权。未取锁、读 UUID、提交或执行任何一步。兼容授权下模拟 40 步顺序通过。 |
| F02 · AC04、AC10 通过 | 仅 users SELECT、INSERT 时返回 2，明确缺 alembic_version SELECT，未读版本或取锁。只补该表 SELECT 后，在单一目标版本上，先查授权和版本，取锁后复查身份、授权和版本，模拟新建一次管理员并释放锁。没有查询采集表。同名有效、禁用和角色不符分支符合预期。中英文均说明这两张表的最小授权。 |
| F03 · AC01、AC03 通过 | 同为只列出 users，字面单库直授含 SELECT 时返回 missing-version-table 和 unsupported，表级 SELECT 时返回 missing-or-invisible 和 unknown，各有不同 DBA 提示。两次 status 均返回 0，无锁、写入或 UUID。 |
| F02/F03 收权后 · AC03、AC06 通过 | 同一最小首装身份能读 e4122104c101 但看不到 ingest_contract 时，status 报实际版本、unknown 和 DBA 复核提示，无 at_target。末条 completed 仅指命令结束。upgrade 在同一条件下返回 2，未取锁或迁移。完整可见目标的无操作和前驱单步模拟仍通过。 |

结合 QA1 未受影响的证据，AC01–AC10 在 A 的离线范围内均通过。复用 AC05、AC07–AC09 和 AC06 日常调用链等未变部分，不重跑部署或跨平台矩阵。PowerShell 仍为静态检查。未读取真实配置，未联网、操作数据库、Docker、服务或部署实例。实际远程 TLS、主机联通、授权与收权、DDL、文件持久性及现场可用性均未实证。Windows 原生完整 init 继续拒绝，B1/B2 未批准。此次结论不授权迁移、切换、部署或推送。

### 资源

夹具自动回收 QA2 合成登记和模拟证据目录。保留 `.local/ARCH-PW-036/qa2/` 的 uv 缓存及锁文件，连同前述 qa、dev 缓存和日志供验收复查。必要结果已记入本清单，终验且无依赖后由协调方定向清退。未清理其他资源。

## Human Owner 终验 · 2026-12-29

**owner_accepted，仅 ARCH-PW-036 r4 A 离线交付。** 协调会话转达 Human Owner 原话如下。

> 验收 ARCH-PW-036 r4 A，清理本次临时资源。接下来按你的建议，用 Mac 上的隔离空库实际验证一次初始化流程，控制好测试范围，现有的 database-only 和其他项目不要动。

沿用 QA2 结论及上述实测限制，保留 QA1 失败和返工记录。Windows 原生完整初始化 B1/B2 仍暂缓。协调方按归属清理本次临时资源。另批的 Mac 隔离空库单次初始化验证独立记录，不计入本次终验证据。
