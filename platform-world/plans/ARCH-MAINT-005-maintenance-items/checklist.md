Task ID: ARCH-MAINT-005
Revision: r4
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 于 2026-12-18 最终验收 ARCH-MAINT-005 r4 本机 dev 范围。QA3 保持 qa_passed，旧维保项兼容要求由 ARCH-MAINT-006 r1 取代。

## r4 Human Owner 最终验收（2026-12-18 上海时间）

主会话转达 Human Owner 对 ARCH-MAINT-005 r4 的明确终验决定及对非阻塞遗留事项的接受。按 [006 规格第 1 节](../ARCH-MAINT-006-retire-legacy-maintenance-items/spec.md) 分项登记。下方 QA 记录保留各轮当时的状态，本次未重跑独立 QA。

- **正式整合**。[开发交接](tasks.md) 记录了 31 个文件的整合、备份恢复和本机 dev 升级至 `f68a51bd2390`。QA3 后主会话已合入末尾空行补丁。本次在仓根用 `shasum -a 256` 核对正式 `platform-world/frontend-javascript/src/app/maintenance/api/records.js`，与 QA3 候选 `d78f32b80707d332920c5b402c0190a5468a364f3f096e1b9c5609cfc94bcc19` 一致。
- **网页手测**。006 切换后，Human Owner 在配置管理新建、改名、停用并重新启用 `motorLubrication`，在保养日志新增并修改 #1。核对 8 天与 7 天周期、下次保养日期、超期及清空周期后的显示，润滑脂型号和修改内容回显通过。
- **公共接口与故障留档**。主会话回查网页记录，并经分别授权新增同设备同项目的保养 #2 和故障 #3。保养 #1 保持不变，网页详情和筛选通过。故障四项人工留档沿用 r4 隔离互读证据，实际 dev 的两次写入和四种查询见 [006 终验记录](../ARCH-MAINT-006-retire-legacy-maintenance-items/checklist.md)。
- **兼容边界**。原 QA 证明 r4 当时支持旧维保项引用和删除保护。Human Owner 确认 006 r1 取代旧表、旧 ID、关联查询与保护、旧 CRUD 和兼容回归要求。当前 dev 按 006 合同使用设备编码、保养项目和日志 ID。SMA、第三方接入和上线另行处理。

**资源收尾**。主会话已执行并核实，45188 端口的 `preview4/serve.py` 正常退出，005 专属 Docker 资源、隔离副本、临时构建和缓存已回收。必要的差异文件和隔离日志已归档至 `.local/ARCH-MAINT-005/closeout-evidence.tar.gz` 并校验通过。保留 `.local/ARCH-MAINT-005/backups/20261218-114116/`、恢复材料及 QA 证据，后续处置另批。正式源码、dev 数据和配置及常驻服务保留。Verification 仅登记主会话结果，未重跑 QA，无新增临时资源。

## r4 QA3 文件末尾空行复核（2026-12-18 上海时间）

依据 [批准规格](spec.md) 和 [最新交接](tasks.md) 在 fresh context 复核。Darwin arm64，HEAD 91e0fd692dfa23f5585270d619714415dad4f328。D 为仓根 .local/ARCH-MAINT-005，P 为 platform-world/frontend-javascript/src/app/maintenance/api/records.js。无新增 QA blocker，B-R4-QA1-001 保持关闭。

- 仓根以 `python3 - "$D/repack4.py" --verify` 从标准输入执行脚本只读部分，内存跳过从 `with tempfile.` 到 `files=` 前的临时建库与试应用段，退出 0。未执行完整脚本或应用补丁。正式 31 文件匹配 D/handoff-r4 原 QA2 清单，原补丁 SHA256 d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1。按 D/base 和 D/src 重算的新全量补丁 SHA256 8e3f7d3566230e9883a0f5f9765739488fce5edbdb661439078424f24551ecf8，D/eof-only.patch SHA256 b43bfd16154b0818490e0498f768bc5fd92e637ae224f2c97a93250d99f26b16，与交接及磁盘一致。其余 30 项不变。
- 正式 P 执行 `git diff --check HEAD -- "$P"` 退出 2，复现第 21 行多余空行。独立字节断言正式 P 等于候选 P 再加一个 LF，1417 → 1416 字节，保留一个终止 LF。仓根 `git apply --check -p1 --whitespace=error "$D/eof-only.patch"`、`python3 "$D/check.py"`、`diff -qr "$D/dist4" "$D/dist4-eof"` 均退出 0。增量可应用，JSON 和双语键检查通过，两版产物完全一致。开发 build4-eof.log 显示构建成功及块大小提示，QA 未重建。
- D/src/platform-world/frontend-javascript 下以 `pnpm --config.verify-deps-before-run=false exec node` 分别执行 `--check src/app/maintenance/api/records.js` 和 `--test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs`，均退出 0，26 passed，0 skipped。依据字节差异与构建一致性沿用下方 r4 QA1 的浏览器、权限、登记、故障、日期、合同和后端证据及 QA2 的 MySQL 升降级与并发证据，未重跑。
- Human Owner 已授权本机 dev 迁移、整合与服务切换。只读复核 D/adopt 下 backup、restore、compare、trial、integrate、live、readback 日志。备份指纹与交接一致，恢复比对通过 78 表、761 列、数据和触发器。恢复库及本机 dev 均完成 a14c802e71b5 → f68a51bd2390，仅 maintenance_logs 结构改变，原数据匹配。切换后健康检查、19 个公共操作、五个前端路由、代理与双语资源通过，停机 6、故障 2、保养 0，GET 前后六表哈希一致。dev 故障仅配置 faultLevel，未写入四项示例。本轮未访问服务、Docker、数据库、真实环境文件或备份数据，目标状态取自切换时日志。

主会话仅需合入 D/eof-only.patch，按 D/sha.json 核对 31 项及正式树空白检查。无需重放迁移。最终验收归 Human Owner。

QA3 无临时资源。D 下归档、补丁、构建和隔离库等沿用交接保留至整合、验收与证据持久化后定向回收。真实备份 D/backups/20261218-114116/ 独立保护至确认无需恢复。常驻 8000 和 5190 不纳入清退。

## r4 QA2 历史

Status: qa_passed
Handoff: B-R4-QA1-001 已关闭。r4 隔离候选交 Human Owner 最终验收，正式源码未整合，目标未切换。

## r4 QA2 独立续验（2026-12-18 上海时间）

Human Owner 授权本任务专属隔离 MySQL 测试及验收后清理。收到 [Development 重新交接](tasks.md) 后以 fresh context 核对 [批准规格](spec.md)、迁移、锁与测试差异。Darwin arm64，HEAD 91e0fd692dfa23f5585270d619714415dad4f328。D 为仓根 .local/ARCH-MAINT-005。测试前后执行 `python3 "$D/pack.py" --verify`，退出 0，正式基线、补丁应用检查和 31 文件清单通过，SHA256 d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1。沿用下方同一候选 QA1 已通过的浏览器、后端、前端和合同证据，本轮未重跑。复核 D/db/r4/dev-test.log 的 1 passed，独立执行结果如下。

- 在 D/src/platform-world/backend-python 使用 QA1 同一后端环境，ARCH_MAINT_MYSQL_DATABASE=arch_maint005_qa，其余三项按 tasks.md 补验段设置，凭据只读自 D/db/r4/instance.env。通过 `uv run --offline --no-sync --locked python -` 和 PyMySQL 只读核验，首次沙箱拒绝连接（退出 1），获准后重试及测试后回查均退出 0。仅连接 127.0.0.1:49367，MySQL 8.4.6，UUID d8f41385-fa93-11f1-b316-226088aaa38e，库名匹配，+08:00，REPEATABLE-READ，测试前 SHOW TABLES 为空。
- `uv run --offline --no-sync --locked python -m pytest -q tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql -p no:cacheprovider --tb=short` 退出 0，1 passed in 1.00s。维保前序子集及版本夹具调用实际迁移函数，a14c802e71b5 → f68a51bd2390 → a14c802e71b5 → f68a51bd2390。CASCADE、孤立引用、equipmentCode 定义及存量 JSON equipment_code 键阻断升级。安全降级恢复非空和外键，孤立 ID、已有设备编码、空 ID 分别阻断降级。
- 双事务先锁 19 并写旧引用，删除等待后抛出 ReferencedMaintenanceError。先删 20 时引用写入等待，删除提交后返回 422。历史名称 Fixture 可查，FREE 零周期按 warning 过滤命中 1 条。回查版本 f68a51bd2390，日志无外键，maintenance_id 和 VARCHAR(64) equipment_code 可空，设备索引非唯一。#11 保留 18 且编码空，#12、#13 同码 D，#14 引用 19，#15 为 FREE，日期和下次日期均为 2026-12-18。维保项仅 18、19，孤立引用 0。

隔离候选验收项通过，无剩余 QA blocker。未做全库演练、真实库操作、应用整合或常驻服务切换，目标尚不能使用 r4。用户手工新增和主会话公共联测仍待目标就绪。最终验收待 Human Owner 决定。

测试连接已释放，无新增临时文件或服务。QA 库已非空，保留现场，不在原库重跑空库测试。D 及其 db/r4、专属容器 arch-maint-005-r4-mysql、卷 arch-maint-005-r4-data 和网络 arch-maint-005-r4-net 由协调者保留供复核，正式整合、验收及证据持久化后定向回收。本轮未操作 Docker。

## r4 QA1 历史

Status: qa_blocked
Handoff: 等待 Human Owner 决定隔离 MySQL 专项授权，独立 Verification 续验 B-R4-QA1-001。尚未进入最终验收。

# r4 QA1 独立验证

依据 [批准规格](spec.md) r4 及 r3、r2 未替代条款，在 [Development 交接](tasks.md) 后以 fresh context 验证。已执行项未发现可复现的实现失败。隔离候选未整合至正式源码，未切换服务或迁移目标库，正式环境尚不能使用 r4。

## 验收结果

| 范围 | 证据与结论 |
| --- | --- |
| 配置和权限 | Chrome 管理员在原 /maintenance/types 新增 lubrication，中文设备润滑，英文 Equipment lubrication。原 maintenance.types 和独立 maintenance.fields 保留 requiresAdmin。两页签、英文配置管理及项目回显通过。operator 直达配置页被转走，两个私有配置 GET 返回 403。停用后旧日志仍显示设备润滑，新建选项排除，公共 POST 422，恢复后四字段 POST 和 ID 回查通过。 |
| 快速登记和历史 | maintenance.log → /maintenance/log → 私有 logs → maintenance_logs。新增要求设备编码和项目，未见完成或一键更新操作，未请求维保项。#11 显示未登记。操作员同设备同项目连续新增 #12、#13，默认 2026-12-18 和 Dev，第二次改为 2026-01-02 和 Corrected。无周期隐藏派生信息，API 为 null/pending。零天按当日计算，编辑清空周期保留 note=Note，#12 内容仍为空。设备筛选、重置、详情和按 ID 确认删除 #13 通过。SQLite 随后公共新增复用了已删除的最大 ID 13。 |
| 故障人工留档 | 管理员测试夹具按 fault-fields.json 配置。网页 #1 输入 A、Overheat、Cleaned、Restored，公共 GET 的 operator、faultCause、correctiveAction、handlingResult 逐项一致。公共 POST fault-archive.json 生成 #2，网页详情逐项匹配。后端测试核对未新增停机记录。 |
| 兼容、合同和日期 | SQLite 通过设备直写无建档、空白与长度校验、旧 ID 有效及无效、保留旧引用及删除保护。19 个公共操作与示例、派生输入冲突、缺失、溢出、-1/0/7/8 天通过。午夜前后私有及公共列表、别名、设备/产线/任务查询按 warning 每页 1 条，总数 2，ID 顺序和空尾页正确。读取不改 updatedAt 和持久状态。独立 Chrome 零天 #14 跨上海午夜，列表和已打开详情各重发 GET，均从即将到期变为已超期。 |
| 迁移与并发 | SQLite 验证异常外键、孤立引用、定义与存量 JSON 冲突阻断，升级保留 (11,18)，无物理外键，列可空及非唯一索引，安全降级及有损回退阻断。源码中旧 ID 新增和维保项删除先锁同一父行，删除再锁读引用。MySQL 实际 DDL 和两种并发顺序待验。 |

## 环境和复核命令

- Darwin arm64，HEAD 91e0fd692dfa23f5585270d619714415dad4f328。D 为仓根 .local/ARCH-MAINT-005。仓根 `python3 "$D/pack.py" --verify` 首尾均报告 31 文件，D/base 与 D/src 差异、正式基线、sha.json 及 git apply --check 一致，SHA256 d839c4a77d460931548d3097c351268581fa413931fa58d9db744b488c2a0cc1。复核 CODE_INDEX 和切换回退说明。`python3 "$D/check.py"` 通过链接、JSON、双语键检查。
- 候选 backend-python 按 tasks.md 加载正式 .env.example、.venv、D/cache，TESTING=True、MYSQL_PORT=1、PYTHONDONTWRITEBYTECODE=1、PYTHONPATH=.。`uv run --offline --no-sync --locked python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider` 退出 0，34 passed，23.51 秒。相同环境标准输入只读执行 schema.py 的提取逻辑，断言与 openapi.json 一致，SCHEMA PASS 16 路径，退出 0。开发 tests-r4-1.log 另有 MySQL 1 skipped。
- 候选 frontend-javascript 执行 `pnpm --config.verify-deps-before-run=false exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs`，26 passed，0 failed。复核 ui4.log、build4.log 成功及块大小提示，使用交接 dist4，未独立重建。
- 初次向已启动测试应用添加中间件失败，改在标准输入用 ASGI 外层包装 serve4.py。沙箱拒绝监听及 Chrome 启动后获准在 127.0.0.1:45189 使用内存 SQLite 和无头 Chrome 1550×950。D 下 node 标准输入运行 browser4.cjs 换端口版本及独立跨日片段，均退出 0。Playwright 从 2026-12-01T15:59:30Z 推进 31000 ms，x-day 测试头将后端从 15:59:55Z 切至 16:00:00Z，MIDNIGHT PASS 14。仅模拟登录角色，未联真实认证。

## B-R4-QA1-001 与资源

缺 Human Owner 隔离 MySQL 专项授权。获准后核实独占空库 arch_maint005_qa、实例 UUID、端口、时区和凭据，按 tasks.md 执行 `tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql`，核对真实升降级、阻断、新旧读写和 REPEATABLE READ 下先写及先删两种顺序，再更新 verdict。未访问 8000、5190、45188、真实库或 Docker。用户手工新增和主会话公共联测待目标就绪。

QA Chrome 和内存库已释放，45189 服务 PID 12365 经授权 TERM 后 Application shutdown complete，退出 143。无 QA 遗留临时资源。D 下候选、补丁、历史、构建、日志及其他角色服务由协调者保留供续验、整合和预览，验收与证据持久化后定向回收。

---

## r3 历史验证

Task ID: ARCH-MAINT-005
Revision: r3
Status: qa_blocked
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 待决定隔离 MySQL 专项授权，独立 Verification 续验 B-R3-QA1-001。尚未进入最终验收。

# r3 QA1 独立验证

按 [批准规格](spec.md) r3 与仍生效的 r2 条款，在 [新交接](tasks.md) 后以 fresh context 复验。未发现可复现的实现失败。候选未整合，正式入口及目标库未切换，目标环境尚不能使用本功能。

## 验收结果

| 范围 | 结论及证据 |
| --- | --- |
| AC1 设备登记、历史与兼容 | SQLite 与 Chrome 通过。设备 FREE 无 ID、无类型，SQL 监听未见维保项查询或 JOIN。历史 #11 引用 18，列表补查 Feeder、FEED，按名称筛选可用。有效旧 ID 可写，未知 ID、空白、显式空值及超长拒绝，64 字符、重复编码和部分更新通过。引用中删除 409，删除日志后可删除维保项，随后旧 ID 写入 422。 |
| AC1 配置与合同 | maintenance.log → /maintenance/log → 私有 logs → maintenance_logs.equipment_code。原 /maintenance/types、maintenance.types 与 requiresAdmin 保留，字段管理独立。Chrome 中英文配置管理、停机及保养页签通过。测试管理员可进入，operator 直达返回登录页，两个私有配置 GET 均 403。网页停用 daily 后历史仍显示日常保养，新增选项和公共配置排除，公共 POST 422，恢复后 200。公开 19 操作示例、双语键及 OpenAPI 复核通过。 |
| AC2 计算与跨日 | -1、0、7、8 天、零周期、缺失、清空、溢出、派生冲突通过。固定上海午夜前后私有、公共、两别名、按设备/产线/任务的 warning 分页总数 2，逐页 ID 和空尾页正确，ID 读取不改 updatedAt 或持久状态。Chrome #12 列表和已打开详情跨日均由即将到期变已超期，改 8 天为 warning，完成后为 normal。 |
| AC3 迁移及并发 | 部分通过。SQLite 检查异常外键动作、孤立、定义与 JSON 冲突阻断，升级保留 (11,18)，无物理外键及 ORM 关系，可空列与非唯一索引正确。安全降级恢复外键与非空，孤立、空 ID 或设备编码阻止降级。源码中旧写入与删除先锁同一父行，删除锁读现存引用。MySQL DDL 与两种事务顺序未执行。 |
| AC4 交接 | 已核对差异、CODE_INDEX、启动顺序、备份和回退说明。未访问 8000、5190、Docker 或实际库。用户页面新增和主会话公共联测待目标就绪。 |

## 命令与环境

- Darwin arm64，HEAD 91e0fd692dfa23f5585270d619714415dad4f328。D 为仓根 .local/ARCH-MAINT-005。仓根 `python3 "$D/pack.py" --verify` 首尾通过，28 文件与正式基线、sha.json、git apply --check 一致，补丁 SHA256 5e8695656f5e5685016ed85befad2b58dea1206a33bff73ffa4341a38f28563c。`python3 "$D/check.py"` 退出 0。
- D/src/platform-world/backend-python 按 tasks.md 用正式 .venv、.env.example、D/cache、TESTING=True、MYSQL_PORT=1、PYTHONDONTWRITEBYTECODE=1。`uv run --offline --no-sync --locked python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider` 退出 0，33 passed，23.65 秒。开发 tests-r3-2.log 另有 MySQL 一项 skipped。以相同 Python 环境标准输入执行 schema.py 的只读提取部分并断言与 openapi.json 一致，Schema PASS。
- 候选 frontend-javascript 执行 `pnpm --config.verify-deps-before-run=false exec node --test tests/module-registry/page-access.test.mjs tests/module-registry/registry.test.mjs tests/maintenance-log.test.mjs`，25 passed，0 failed。复核 build3.log 成功及块大小提示，浏览器使用交接 dist3，未独立重建。
- 沙箱绑定拒绝后获准在 127.0.0.1:45179 用上述 Python 标准输入包装 serve3.py 内存 SQLite 夹具。以 node 标准输入运行 browser3.cjs 内存变体，Chrome 1550×950，时钟从 2026-12-01T15:59:35Z 快进 25500 ms，x-next-day 将服务时钟推进至 16:00Z。MIDNIGHT PASS 和 Browser passed，退出 0。新增、详情、修改、完成、筛选重置、历史完成和按 ID 确认删除均通过，保留 daily 和 note=Keep，无维保项请求或派生字段提交。另跑双角色直达检查退出 0。仅测试角色，未联真实鉴权。

## B-R3-QA1-001 与资源

缺专属隔离 MySQL 授权。获准后核实独占空库 arch_maint005_qa、实例 UUID、端口、时区与凭据，依 tasks.md 运行 tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql，核对实际升降级、异常阻断、新旧写入及 REPEATABLE READ 下先写和先删两种顺序，再更新 verdict。

QA Chrome 和内存库已释放，PID 1322 收到 TERM 后报告 Application shutdown complete，进程退出 143。无 QA 遗留临时资源。Development 的 D 与服务由协调者保留供续验及整合，验收和证据持久化后定向回收。

---

## r2 历史验证

Task ID: ARCH-MAINT-005
Revision: r2
Status: qa_blocked
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 待决定隔离 MySQL 专项授权，解除后由独立 Verification 续验 AC3。

# QA1 独立验证

依据 [批准规格](spec.md) 与 [Development 交接](tasks.md)，fresh context 在 developer_handoff 后独立验证。未发现可复现的实现失败。AC3 缺隔离 MySQL 证据，整体 qa_blocked。未进入最终验收，未整合、切换或验证正式环境。

## 验收审计

| 项目 | 结果 | 证据 |
| --- | --- | --- |
| AC1 登记、兼容、查询、权限和合同 | 隔离通过 | SQLite 私有及匿名集成写入，空白、null、65 字符、未知 ID、有效旧 ID 18、64 字符、同码多条。历史 #11 缺编码，完成保留 18。测试角色权限、业务码、分页、19 个操作示例及中英文资源通过。Chrome 详情、编辑、完成、查询重置及按 ID 删除通过。 |
| AC2 日期计算与跨日 | 隔离通过 | -1/0/7/8 天、零周期、缺失、部分清空、溢出、旧派生冲突、异常周期、午夜跨日与更新时间测试通过。SQL 按业务日筛选后计数及分页。浏览器列表与打开的详情同步变化。 |
| AC3 迁移 | qa_blocked | SQLite 验证定义及存量 JSON 冲突阻断、保留旧关联、可空列及非唯一索引、安全降级、设备编码或空外键阻止降级。未执行 MySQL。 |
| AC4 交接 | 已复核，目标待切换 | 核对任务、差异、命令、启动及备份恢复说明。正式树未接入候选。用户在目标页面自行新增与主会话公共 API 联测均未执行。 |

## 复核命令与独立证据

- macOS，HEAD 91e0fd692dfa23f5585270d619714415dad4f328，D 为仓根 .local/ARCH-MAINT-005。仓根执行 `python3 "$D/pack.py" --verify` 首尾均退出 0。D/base 对 D/src 共 25 文件，与 sha.json、正式工作树基线及 git apply --check 一致，补丁 SHA256 为 a129b58e240260381383e7eb66ee8ed65437cb74b7dfa9674d173fb5af8d22dd。核对维护页面、私有接口和集成路由到 maintenance_logs.equipment_code、迁移 f68a51bd2390 与 CODE_INDEX。仅 QA checklist 写入正式树。
- D/src/platform-world/backend-python 按 tasks.md 加载 .env.example、正式 .venv、D/cache，TESTING=True、MYSQL_PORT=1、PYTHONDONTWRITEBYTECODE=1。`uv run --offline --no-sync --locked python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider` 退出 0，30 passed，23.05 秒。复核 D/tests4.log 的 1 skipped 为开发未执行的 MySQL 项。
- 同一 uv 环境通过 python 标准输入运行独立断言，退出 0。按 D/schema.py 的提取逻辑内存比较 create_app(testing=True) 公开路径和组件与候选 openapi.json 相等，未写合同。SQLite isolated 夹具向公共 logs 写入设备、产线、任务均为 QA，lastDate 为 2026-11-30，cycleDays 分别为 null、0、1、8、9。固定上海 12 月 1 日 23:59:59 与 2 日 00:59:59，pending/overdue/warning/normal 总数依次为 1/1/2/1 与 1/2/2/0。私有和公共 logs、各自 maintenance-logs 别名、公共 logs 下 by-equipmentcode、by-linecode、by-taskno 逐状态 pageSize=1 校验总数、唯一 ID、行状态与尾后空页。另由 test_log_shanghai_midnight 覆盖 00:00:00、ID 读取、updatedAt 和持久状态不变。
- 仓根 `python3 "$D/check.py"` 和候选 frontend-javascript 的 `pnpm --config.verify-deps-before-run=false exec node --test tests/maintenance-log.test.mjs` 均退出 0，链接、JSON、双语键与 1 项日期单测通过。复核 D/build.log 成功及块大小提示。浏览器使用交接 dist，未独立重建。
- 同一后端环境以 python 标准输入复用 D/serve.py 的内存夹具，将 ASGI 包装在独立 127.0.0.1:45169。以 node 标准输入运行 D/browser.cjs 的内存变体，Chrome Playwright 时钟从 2026-12-01T15:59:35Z 快进 25500 ms，x-next-day 测试头使 RecordService 从 15:59:50Z 进入 16:00:00Z。零天 #12 列表与已打开详情均重发 GET，从即将到期变为已超期，输出 MIDNIGHT PASS。改 8 天仍为 warning，完成后 lastDate 更新至 12 月 2 日，剩余 8 天为 normal。初次冻结时钟导致控件超时，改用推进时钟。跨日脚本误将完成后预期也替换成 warning，后续断言退出 1，核对请求和日期确认 normal 正确。固定 12 月 2 日重跑完整浏览器流程退出 0，重复 DEMO-5 的 #13 与 #12 可区分，删除 #13 保留 #12，类型 daily 与 note=Keep 保持，无维保项请求，写入不带派生值，英文缺失值 Not recorded。使用测试角色，未联真实鉴权。

## 阻塞与资源

B-QA1-001 缺 Human Owner 对专属 MySQL 环境及必要操作的授权。授权后先核实独占空库 arch_maint005_qa、UUID、端口、上海时区和凭据来源，按 tasks.md 执行 tests_mysql/test_maintenance_records_mysql.py::test_log_equipment_mysql，复核实际 DDL、前序版本、冲突、新旧写入、外键与回退，再更新结论。未执行 Docker、真实库或 8000/5190 操作。

QA Chrome、内存 SQLite 与独立服务 PID 72996 已退出，服务 shutdown 完成且退出 0。无 QA 遗留临时资源。Development 的 D 目录与其测试服务由协调者按 tasks.md 管理，保留供续验与整合，验收及证据持久化后定向回收。
