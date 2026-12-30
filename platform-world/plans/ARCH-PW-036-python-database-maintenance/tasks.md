Task ID: ARCH-PW-036
Revision: r4
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，ARCH-PW-036 r4 A，QA1 F01–F03 返工后正式工作树，待 QA2 离线复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 源码远程维护 MySQL、按操作核验权限和分机部署兼容
Owner: Platform World
Related Task: ARCH-PW-022, ARCH-PW-023, ARCH-PW-029
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# ARCH-PW-036 r4 A

按 [spec](spec.md) 已登记批准，仅实施 A。先核查原入口及锁定驱动，再实现维护和薄入口，最后执行 AC01–10 离线自检。

## 正式交付与变更清单

已在 `/Users/jason/Desktop/DreamCode/aiis-ics-arch` main 正式工作树直接整合，基线 `49b8d835fb757141b6fe7b1d05cbdae4f802edd9`，未提交。没有改 spec、checklist、PLAN、plans/README 或历史 revision。PM 和协调方的规格及导航变化另计。以下路径相对仓库，文档对均包含 .md 与 .zh-CN.md。

- `platform-world/backend-python/` 下修改 `main.py`、`settings.py`、`scripts/maintenance/bootstrap_or_migrate_schema.py`、`scripts/maintenance/ensure_admin_user.py`，新增 `scripts/maintenance/db.py`、`scripts/maintenance/db_connection.py`、`scripts/maintenance/test_db_offline.py`。主入口显式分派新动作，保留旧 schema 及旧账号流程。新连接只交给显式维护，模型导入使用进程内不可用占位目标及临时随机密钥，原应用导入仍完整校验设置。空库复用逐版升级及旧表实查，存量只支持指定一步。
- `platform-world/deployment/` 新增 `db.sh`、`db.ps1`、`db.mjs`、`tests/db.test.mjs`。三个入口独立调用同一离线 uv 命令，不启动容器。
- 修改 `CODE_INDEX.md` 和 `platform-world/` 下的 `backend-python/README`、`deployment/README`、`docs/python-typescript-development`、`docs/python-typescript-operations` 四对说明。操作步骤见[中文](../../docs/python-typescript-operations.zh-CN.md#源码维护-mysql)和[英文](../../docs/python-typescript-operations.md#source-mysql-maintenance)。
- 本文件 `platform-world/plans/ARCH-PW-036-python-database-maintenance/tasks.md`。

## DEV self-check

在 Mac 本机 `platform-world/backend-python`，只用现有 .venv 和 uv，未安装依赖。导出 `UV_CACHE_DIR=$PWD/../../.local/ARCH-PW-036/dev/cache`、`UV_OFFLINE=1`、`PYTHONDONTWRITEBYTECODE=1`，以下 Python 命令均用 `uv run --offline --no-sync --no-python-downloads python -B`。默认 uv 缓存访问曾报 Operation not permitted，改用任务缓存后可执行。禁止普通 pytest 自动加载 tests/conftest，禁止访问 .env、服务和数据库。

1. `uv run --offline --no-sync --no-python-downloads python -B -m unittest scripts.maintenance.test_db_offline` 退出 0，11 项通过。合成目标、假连接、模拟权限与 Alembic command.upgrade。单独执行真实 alembic/env.py 模块导入，拦截迁移执行并断言采用注入连接。加载真实脚本图，40 步、旧表检查、非空拒绝、忙锁、证据失败、中断、前驱单步、已到目标、异常版本及管理员创建和冲突均定向核对。含错登记、取消、权限范围、单库 ALL 历史拒绝、禁用重置、暂缓 Windows 原生完整初始化、非完整链模拟及 TLS 握手替身。使用锁定 PyMySQL 1.1.2 原认证方法和假 socket，证书拒绝由 wrap_socket 替身抛出，缺 TLS 能力时认证包为零。AC01–04、07–10。
2. 同一套用例核对 main:app、旧镜像只用 settings 的合成进程和缺 JWT 拒绝，模拟登录、用户读写、当前实绩上报、采集写入与时钟，检查 SQL 未读 UUID。采集布局、登记和消费事件等部分依赖为替身。旧实绩包直接导入因已有 ProcessSpeed 缺失而失败，未改旧包，改为按文件隔离调用原同步探针，仍读 UUID。实际注册路由用 async_workflow，不经旧包。AC06。Windows 首次模拟全局替换 os.name 干扰 Mac pathlib，已改为模拟 win32 平台分派。没有运行 Windows 或旧镜像。
3. `node --test ../deployment/tests/db.test.mjs` 退出 0，2 项通过。以假 uv 验证 shell 和 Node 的工作目录、动作、帮助、非法参数、退出码和缺失环境。初次同时缺 uv 及 .venv 的断言混淆了两种缺项，已分别验证。PowerShell 无本机 pwsh，仅静态检查。AC05、08。
4. `uv run --offline --no-sync --no-python-downloads python -B scripts/maintenance/db.py help`、`node --check ../deployment/db.mjs`、`sh -n ../deployment/db.sh`、`git diff --check`、`git diff --exit-code 49b8d83 -- alembic/versions` 均退出 0。相同 uv 前缀内联调用 compile 检查 7 个变更 Python 文件，逐项解析 git diff 新增 Markdown 链接并核对文件及标题，22 项，退出 0。AC04、07。

## Developer handoff

交 fresh-context Verification 独立复核同一工作树 ARCH-PW-036 r4 A 的上述清单和 AC01–10。建议重点关注握手前拦截、映射和独立登记比对、权限及历史解析、锁内实查、维护导入与旧应用的隔离。已登记站点写前应提供受保护的现有 identity.txt，其他登记格式停止另审。前驱核对旧行数、主键、来源和样本标识及 content_hash 摘要，不能代替可恢复备份。停写、无例程证明、独立登记与备份核实仍依赖 DBA 和操作者真实确认。无 QA 结论或 Owner 终验。

尚无实机使用证明。未触碰真实配置、现有数据库或部署实例，未联网、启动服务、运行 Docker、建测试库、执行 DDL、迁移或收权。未批准 B1/B2，Windows 原生完整 init 拒绝。PowerShell、Windows、Linux、远程证书和联通、文件系统持久性及完整数据库效果均待独立批准。旧版部署继续配原镜像和命令。

临时资源：已回收单测私有证据、合成登记、假 uv 和脚本副本。保留 `.local/ARCH-PW-036/dev/cache/` 及 `.local/ARCH-PW-036/dev/unittest.log` 供独立离线复核，验收且证据持久化后由协调方定向清退。未触及协调方 notifier。

## QA1 返工与第二次 developer_handoff

保留上轮开发证据及 [QA1 原始记录](checklist.md)。本轮按 ARCH-PW-036 r4 A 仅处理 F01–F03，直接整合在同一正式工作树 main `49b8d835fb757141b6fe7b1d05cbdae4f802edd9`，未提交。相对第一次 developer_handoff 仅以下六个文件变化。

- F01，`platform-world/backend-python/scripts/maintenance/db_connection.py` 的首装历史兼容检查按 c716 原始授权文本拆出作用域和权限。双空格令历史脚本无法识别作用域时，在取得锁和执行 DDL 前拒绝。原严格入口和历史脚本不变。
- F02，同一权限模块及 `platform-world/backend-python/scripts/maintenance/db.py` 对受限首装核对 users SELECT、INSERT 及 alembic_version SELECT。先验权限，再读单一目标版本，锁内复核，不再要求查询采集表元数据。不更改已有账号或提升权限。同步 `platform-world/docs/python-typescript-operations.md`、`platform-world/docs/python-typescript-operations.zh-CN.md`。
- F03，以上 db.py 和操作说明区分已证实缺版本表的非空库（unsupported）和权限不足无法判定（unknown）。仅明确字面单库直授、无活动角色及部分撤销时采用完整表可见性，判空还需独立确认其他对象可见。
- 对应定向断言位于 `platform-world/backend-python/scripts/maintenance/test_db_offline.py`。本文件记录二次交接。

DEV self-check 延续上轮 Mac 环境、任务内 uv 缓存、无库替身及防护。后端目录用 zsh 执行 `uv run --offline --no-sync --no-python-downloads python -B -m unittest scripts.maintenance.test_db_offline.Maintenance.{test_grants,test_admin,test_status_and_noop,test_init_and_stop,test_upgrade}` 退出 0，5/5。对同一条双空格授权同时断言新入口前置拒绝及原 c716.dependencies 只读解析拒绝。验证受限账号缺版本表权限的提示、最小表级授权可首装、原同名账号处理、两种缺版本表结果、初始化及升级路径。未扩大测试。后端目录 `git diff --check`、`git diff --exit-code 49b8d83 -- alembic/versions` 均退出 0。

现交新的 fresh-context Verification 做 QA2。沿用上次未触达部分的边界。未接触真实配置、数据库、Docker、服务或部署实例，未执行实际 DDL，未验证真实授权状态。Windows 原生完整 init 仍暂缓。测试副本已自动回收，新增保留 `.local/ARCH-PW-036/dev/rework.log` 供复核，与前述开发缓存及日志一并在终验、证据持久化后由协调方定向清退。未触及 QA 或 notifier 资源。

本次 QA2 交接还包括 F02/F03 的收权后复查。在同一份受限首装授权下，status 读到目标版本但看不到 ingest_contract 且无全库可见性证明时，显示实际版本、unknown 和 DBA 复核提示，不能宣告已完成。upgrade 仍拒绝该矛盾状态。已在上述同一批文件内修改并用相同五项命令复核，退出 0，5/5，两个 git 检查退出 0。补充日志 `.local/ARCH-PW-036/dev/rework-status.log` 同期保留和定向清退。
