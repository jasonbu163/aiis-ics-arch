Task ID: ARCH-SCHEDULING-002
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: 开发整合与自检已完成，交独立 Verification 复核

# 排班管理正式 dev 整合

## 已交付源码

- 依照 [获批规格](spec.md) 执行。正式源码为现有 `main` 工作树，HEAD `545f008615558b08d7e686dad4d96f2da3da7507`，变更尚未提交。
- 采用 001 r2 经过 Owner 验收的补丁，原 SHA-256 为 `0209a943edaf3c98f7d0f5a8356aa043193087810f7e5f6bd09bfefe195ed541`。002 补丁路径为 `.local/ARCH-SCHEDULING-002/ARCH-SCHEDULING-002-r1.patch`，SHA-256 为 `02660c8cff0721205e3638afe942abaf1953ffc992a94c7e5edab114d34e2d9e`。
- 002 补丁与原补丁的唯一内容差异是 `ca43e5c82ad1` 的前置改为 `e8c6b2a4d019`。前后端排班模块、旧辅助过渡、示例开关、回填脚本、公开合同、测试和相关文档共 57 个路径。隔离副本从正式 dev 未提交工作树复制前后端和合同。文档补丁按原段落增量应用，保留现有能耗、维保和前端 Day.js、共享主题改动。
- 验证后逐项比较 57 个路径的正式树初始内容，执行 `git apply --check --whitespace=error` 并一次应用。 `shasum -a 256 -c .local/ARCH-SCHEDULING-002/evidence/candidate-files.sha256` 核对 57 个文件均与已测候选一致，退出 0。路径见 `evidence/target-files.txt`，校验结果见 `evidence/formal-consistency.log`。前后状态见 `evidence/initial-status.txt` 与 `evidence/final-status.txt`。

## 开发自检

| 范围 | 实际验证 |
| --- | --- |
| 正式 diff 和结构 | `git diff --check` 退出 0。提交范围内 Python AST、JSON 与排班文档相对链接检查通过。通过正式 Alembic 源码的 `ScriptDirectory.get_heads()` 得到唯一 head `ca43e5c82ad1`，父节点 `e8c6b2a4d019`。 |
| 空库和增量升级 | 002 独享 MySQL 8.4.6。任务内 `run-scoped.py` 配合 `rehearse-upgrade.py` 确认回环端口、schema、UUID 和东八区，`full` 从空库升级到 head，`rehearsal` 先到能耗 revision，加入合成旧数据后从该 revision 升到 head。两库实际 `alembic_version` 为 `ca43e5c82ad1`，存在六张排班表。证据为 `migration-empty-to-head.log`、`migration-empty-to-energy.log`、`migration-energy-to-head.log`、`heads-and-tables.txt`。对能耗曲线配置、维保记录和字段等五表做升级前后的 SQL dump，`cmp` 退出 0。这是合成库结构与演练记录的对比。001 曾独立验证新模块在无关 Alembic revision 上运行。002 保留相同运行时源码。 |
| 旧数据迁移 | `python -m scripts.scheduling_migration.main` 在 `rehearsal` 依次运行只读预检、明确目标和备份引用后的回填、同参数重跑，三次均退出 0。输入和映射为 4 班组、2 规则、2 条同日记录和 4 条明细。异常报告含 1 个非法时间定义和 2 条同时有效的旧规则。重跑归为已迁移 4/2/2，仍核对 4 条明细，旧三表 dump 比对一致。历史时区按未知保留，未转换。报告 `backfill-{dry,apply,reapply}.json` 有逐旧 ID 明细。 |
| 接口 | `python -B -m pytest --noconftest -q -p no:cacheprovider tests/test_scheduling_contract.py tests/test_scheduling_openapi.py` 为 6 通过。将原任务 MySQL 测试的隔离地址和 schema 断言换成 002 专属 `full` 后运行，1 通过。覆盖 6 路并发幂等、冲突、跨日、私有角色和采用开关。 `live-setup.py` 从真实 18322 入口覆盖六项免凭据 API、私有读权限、旧读和旧写暂停，以及日期筛选分页。旧写拒绝沿用原有的 HTTP 200 业务码 409。 |
| 前端 | `pnpm --config.verify-deps-before-run=false build` 退出 0，有 bundle 大小提示。 `pnpm --config.verify-deps-before-run=false test:modules` 141 通过。Playwright Chrome 用生产构建预览 15392 + 后端 18322，验证日历悬停和点击、记录筛选与分页、配置四页签长版次列、漏填定位、亮色中文及暗色英文，截图 `browser-*.png`。日期双提示按 Owner 确认保留。 |
| 停用与快照 | Owner 手测 14 使用 001，TEST-STOP #8 当天生效并停用，`cancelled_before_effective = 0`，原 #27 的三班次和生产目标 100/120/80 保留，12 月 16 日凌晨匹配原夜班。002 复验实际激活第 3 版次并通过 UI 写入 #4，详情读回后从当天停用。有效配置 `version=null`、`shifts=[]`，保存按钮禁用，新建私有端点业务码 409、公有端点 HTTP 409，均为 `scheduling.no_version`。凌晨 02:00 查询仍能匹配 #4 夜班。第一次浏览器脚本的私有 HTTP 409 断言因既有信封使用 HTTP 200 失败，调整复验断言，保留两次日志和原实际记录。 |
| 正式入口 | 只读访问当前 8000 OpenAPI 和 5190 前端，均 200。OpenAPI 已随现有开发热重载读取新路由。正式工作树的真实 `.env` 文件未改，示例中的采用和暂停开关均为 false。后端 8000 绑定回环，Vite 5190 监听所有地址且代理 `/api`，因此是否打开免凭据公有 API 要在正式采用前核查 Vite 上游可达性和预期调用方。 |

## 带测入口与待采用事项

- 整合源码隔离预览为 [配置管理](http://127.0.0.1:15392/scheduling/config)、[记录页](http://127.0.0.1:15392/scheduling/records)、[排班看板](http://127.0.0.1:15392/scheduling/calendar)。后端为 `127.0.0.1:18322`。本机凭据文件为 `.local/ARCH-SCHEDULING-002/qa-accounts.json`，使用 `admin` 键，账号 `schedule_admin`。2026-12-16 无有效版次，可另建带测版次，例如 `OWNER-R1`，新增班组或使用合成甲组，配置白班及次日夜班，生效后按当日新增并从列表详情核对。该步保留给 Owner。
- 正式库快照沿用协调者在 PM 阶段的只读结果。唯一 revision `e8c6b2a4d019`，旧三表各 0 行，尚无新排班表。本轮未运行正式迁移及回填，也未切换采用开关或主动重启服务。正式入口待另行授权迁移、复核实际旧数据和调用方、确认备份和可恢复路径、停旧写及启用。隔离数据仅用于演练。
- 回退预案为先停新写，保留新旧表，对账切换后新增记录，再由 Owner 决定恢复旧写。排班迁移不提供会删新表的 downgrade。

## 临时资源

- 保留 `.local/ARCH-SCHEDULING-002/` 的隔离候选、补丁、证据、凭据和运行进程。原 001 容器与原手测入口保留。
- 002 独享容器、卷、网络同名 `arch-scheduling-002-r1`，Docker context `desktop-linux`。MySQL 镜像 `mysql:8.4.6`，映射 `127.0.0.1:13327`，实例 UUID `9678d92e-f83b-11f1-a238-2acede234612`，schema `scheduling_002_full`、`scheduling_002_rehearsal`。使用容器初始化的本地演练管理员执行完整历史链，应用使用各自 schema 账号。
- 初次尝试在 001 容器内创建了两个同名的 002 schema 与各自库内账号，既有迁移账号没有对应 DDL 权限。自动审批拒绝实例级扩大权限，保留这两项待单独清退，迁移演练改用以上独享容器。未扩大 001 的账户权限，未修改其既有业务库内容。没有回收资源。独立 QA、Owner 手测与后续正式采用需要保留，等待单独清退授权。

## 正式 dev 采用

2026-12-15 上海时间，Owner 单独批准正式 dev 数据库备份、迁移、停旧写、开关切换、必要重启和回归。以下是 Development 实际执行记录。原 handoff 中的只读限制和待采用状态对应此前阶段。

- 采用前在正式 dev `127.0.0.1:3307` 的只读事务复核 MySQL 8.4.6、库 `industrial_level_2_system`、实例指纹 `ac2319a3fdc8`。现有唯一 revision 为 `e8c6b2a4d019`，74 张 InnoDB 表，3 个触发器，旧班组、旧规则、旧排班表均为 0 行，未出现其他活跃库命令。代码中已知旧调用方是既有辅助排班页面及过渡 API。工作窗口内未观察到 5190 的远端连接。数据库端口 3307 原来由 Docker 向宿主机所有地址发布，本次保留其现有配置。
- 用正式 MySQL 容器自带的 8.4.6 `mysqldump` 生成一致性备份 `.local/ARCH-SCHEDULING-002/adoption/formal-dev-e8c6b2a4d019.sql.gz`，仅当前本机账号可读。确认 74 个表定义、预期 revision、压缩校验与完整结束标记。SHA-256 为 `e9ed55b6001619e1003b741fd4616c9d010c33b50f6648603e22393acfd55605`。首次宿主机客户端查询了 8.4.6 无法提供的 `INFORMATION_SCHEMA.LIBRARIES`。失败的压缩文件标记为 incomplete，保留待清退，未被迁移脚本接受。正式快照未做恢复导入。
- 正式后端先设 `SCHEDULING_LEGACY_WRITES_PAUSED=true`、`SCHEDULING_ADOPTED=false`，按原 `run.py` 开发入口重启。真实公共接口返回 HTTP 503，登录后的旧读返回 200，使用不存在的 ID 触发旧写保护得到 `auxiliary.conflict`。复查旧表仍为空。备份摘要和目标身份校验通过后，执行正式 Alembic 从 `e8c6b2a4d019` 到 `ca43e5c82ad1`，新增六张表及默认「工作内容」字段。迁移退出 0，唯一版本已落库。旧三表保持 0 行，跳过回填。
- 先将正式 Vite 重启在 `127.0.0.1:5190`，确认其 API 代理在开关关闭时返回 503，并确认后端 8000 同样仅监听 `127.0.0.1`。随后打开后端 `SCHEDULING_ADOPTED=true` 和前端 `VITE_SCHEDULING_ADOPTED=true`。后端复用原开发启动入口重启，Vite 按原机制读取 `.env` 热更新。两个端口保持回环监听。旧写暂停开关持续为 true。仅正式本地配置的上述键发生变更，原副本保存在任务私有目录。后续正式前端仍应使用 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 5190 --strictPort`。项目 Vite 默认监听所有地址，在此开关状态下直接按默认方式启动会扩大 API 代理的可达范围。
- 正式 8000 与前端代理的公共班组接口返回 200。私有记录无登录返回 401，管理员读排班记录、班组、版次均为 0，字段为 1。旧读仍返回 200，旧写仍返回 `auxiliary.conflict`。Chrome 实际访问配置管理、数据管理、排班看板、能耗配置及维保记录，均正常渲染且无页面异常。采用完成后只读复核 MySQL 会话偏移为 +08:00，五张业务数据表均空，只存在 1 条初始化字段。没有创建正式示例班组、版次或排班。
- [正式配置管理](http://127.0.0.1:5190/scheduling/config) 可供 Owner 手测。首先在「班组」新建正式要用的班组，再新建版次并配置班次，选定业务日发布。新增排班后通过同日列表和详情核对。需要回退时，应先关闭新链路写入，保留旧表和新表并检查切换期间是否有新数据，再决定恢复旧写的时点。禁止通过普通 downgrade 删除排班表。
- 采用日志、前后只读报告、两份原始环境配置、备份与校验证据在 `.local/ARCH-SCHEDULING-002/adoption/`。001 与 002 隔离目录、服务、容器、卷和网络继续保留，无清退。正式采用后的 Owner 创建复验与资源清退等待各自明确决定。
