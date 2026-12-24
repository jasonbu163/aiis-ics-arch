Task ID: ARCH-BE-028
Revision: r6
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r6 返工交接，保留 r5 QA1 失败证据，待 fresh Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 全量 API 复刻与双前端隔离联调
Owner: Platform World

# Development 记录

## r1 历史实施

已核 [批准规格](spec.md) SHA256 a37eb0946901fffe459e7d1954612dcd32e648eeb5b29135e7d8bbca42a64d51。正式树 HEAD 170186511a71172e9e88b63e895ea77324f19158。shasum -a 256 与 grep '^|PW' 核对 022 文件及行摘要符合 §2。保留原有未提交差异。主开发负责环境、装配和证据，dev028performance 负责 C，dev028foundation 负责 D 中除 PW212、213 的其余项。

1. §2、5 冻结与基线，核对锁、迁移、合同和 A+B。
2. 按批次先对照再复刻，累计回归，按 §4 顺序退出旧实现。
3. 复验 §6 全矩阵与正式候选，按 §7 交接。

## DEV 资源预登记

仅 .local/ARCH-BE-028/dev/。status、pre.diff、list、manifest 记录 git status --short、git diff HEAD -- platform-world、git ls-files 选取的四端与共用合同公开文件及逐文件 SHA256。1345 项 manifest 摘要 e56343536cb20b5eaa0d1f62e228c94c943f7df7016e7308c8a5490bc9efd1bf，pre.diff 摘要 320d8cf813885a26ce45bdd3ef5fa5001f00d41ed2c5639f093721b4f5edcaf5。macOS xargs 不支持 -d，改 tr + xargs -0 成功。

沙箱 Docker socket 拒绝后经授权 docker image inspect mysql:8.4、ps -a、volume ls、network ls 及 lsof -nP 检查，本轮 be028-dev / be028-dev-data / be028-dev-net 和回环 3329、18128、18028、5228、5229 空闲。镜像 mysql@sha256:d36d39a64cd12a5c1cc9e6aa2bfb5f8d4c81a2f6586e0a04a9ae13939db02209。保留本轮资源供复查，终验后定向清退。无 QA 或真实环境操作。

## DEV 迁移前检查

- docker network create、volume create、run -d（固定摘要、回环 3329、+08:00、skip-log-bin、skip-name-resolve）均 0。容器 c7cd7594805e3af4406922b38c897a94354759a5b131539da2d0249ec0c9286b，VM PID 29335，网络 60863add8efa00de2c28c129faf1cdb9daa866541c5c7732c7b4f1cf1a2f034e，网关 172.25.0.1。仅 be028-dev-data 挂载 /var/lib/mysql 及临时只读管理凭证文件。docker exec 本机 socket 管理员确认 8.4.10，UUID 2bae3da5-fe73-11f1-b49d-4ae1280bbe5f，+08:00，STRICT_TRANS_TABLES。CREATE DATABASE be028_dev utf8mb4_0900_ai_ci 后表数 0。尚无业务服务、写者或历史。
- .local/ARCH-BE-028/dev/src 为冻结公开副本。uv 0.7.8，Python 3.13.3。全量联网下载慢，离线全量缺 pyinstaller、构建缺 hatchling。按锁复制公开依赖至私有缓存后 uv sync --frozen --offline --no-dev --no-install-project 完成，venv/bin/alembic heads 退出 0，唯一 e4122104c101。40 个 versions/*.py 按相对路径排序逐项 shasum -a256 后再摘要 0e505d00145e09fe6d78198c417767d43889e36abb43dbe785933bdd5596d61b。计划仅本库迁移账号执行 base 至该 head 正向表、列、索引、约束、触发器、历史表退役、版本与种子 DML，按冻结迁移核验目标及停写窗口。无 stamp、恢复跳过或补表。
- SDK 10.0.403，pnpm 11.11.0。dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config 遇 NuGet TLS EOF，curl 访问锁定 bcrypt 包退出 35，公开缓存缺 10 项。待恢复。

### 首次迁移中止及复位条件

连接预检 1130 验证来源 172.25.0.1。迁移身份 be028_dev_migrate 仅该来源、转义下划线的单一库 DML、DDL、触发器、索引、引用、临时表及锁。venv/bin/python migrate.py 以冻结 Alembic command.upgrade 运行，5f7a9c1e3b25 _target:185–186 抛 RuntimeError（管道末项退出 0，未单独捕获 Python 退出码）。停止写入。docker exec 只读核账确认初始 UUID、69 表、4e6a8b0d2f14、时差 28800，实际 8.4.10 不满足精确 8.4.6。检索其余迁移无其他精确补丁要求。保留 migration.log，不续写、不改迁移。§5 返工仅重置本轮无依赖容器和卷，网络不变。docker image inspect mysql:8.4.6 已确认 mysql@sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9。重建仍用同名同端口及上述正向 SQL 范围。

核定唯一容器、卷和网络后已回收首次容器与卷，重新生成独立凭证及同名空卷，原网络保留。重建后 inspect 初次取 bind.Name 报错 1，更正字段后退出 0，容器 f5a0964dccbcbdb384ea0a2c9814ce4fd69a91e30f2475ad3c86deae54c6c91e，VM PID 31010，UUID 0025c78e-fe74-11f1-9e0d-feed04aa1abc，挂载路径同前，8.4.6、28800 秒，只有系统库。下一步为该实例 be028_dev 空库执行上述原链。

### 8.4.6 权限阻塞

- 联网隔离 uv sync --frozen、dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config 重试后均完成（组合会话 0）。主会话另备 coordinator-nuget 官方锁定包，本地隔离缓存补充还原成功。
- 8.4.6 部署同一限定来源迁移身份后，set -o pipefail 执行 venv/bin/python migrate.py，退出 1。d8f2a4c6b915 升级行 418 调用 _metadata_access，在该步 DDL 前拒绝缺少全局 SELECT、SHOW VIEW、TRIGGER、EVENT。c716ab3d90ef 第 76–94 行亦要求该组全局权限。全局 SELECT 可见系统表，TRIGGER、EVENT 具跨库写权。未提权、未重发或绕过，迁移与依赖项停写。
- docker exec 只读核账退出 0。UUID 0025c78e-fe74-11f1-9e0d-feed04aa1abc，+08:00，da6c32f8a701，63 表，metric_ingest_receipts 尚在。仅 4 系统库与本库，无应用、夹具、其他用户账号、事件或业务请求。迁移身份仅库内授权及全局 USAGE，3 个触发器 definer 属迁移身份。仅 Docker 监听 127.0.0.1:3329，无后端前端监听。本轮保留 migration846.log，待明确权限边界。
- venv/bin/python contract.py 禁止 socket.connect，调用冻结 main.app.openapi()、app.routes，退出 0。按 path_format 归一化三条 :path 转换器，排除文档四路，实挂公开与 022 方法、路径、首 Tag、operationId 双向差集空，无重复。240 项、54 组，189 常规、20 组 51 项 Integration、41 隐藏。实际 SQL、HTTP、JS 反向、页面均未完成。

主会话转达 PM 对 §5 主体的澄清。第二条授权专属迁移身份完成冻结链，第三条禁止全局与 DDL 的主体为 PW 应用身份。继续前仅允许 da6c32f8a701 → d8f2a4c6b915、f68a51bd2390 → c716ab3d90ef 两个单步最小窗口临时授予上述四项。每步前复核唯一实例、版本、无应用连接和业务数据，原链检查结构，结束立即撤销并核验实际权限，禁止全局转授及跨库写入。中间和最终步骤回归单库权限。应用身份无此例外。

### 迁移完成和结构初检

首次调用窗口脚本自动审查超时，重试获准。venv/bin/python window.py 0 2 退出 0，按 da6c32f8a701 续到 d8f2a4c6b915 并撤回四项，单库迁至 f68a51bd2390。window.py 2 4 首次在授予前退出 1，核实 7cb6e40f3d19 中三条 energy_price_items 预置价格，列入允许的迁移种子，未重放写入。重新检查 78 表后 2 4 退出 0，c716ab3d90ef 窗口结束，单库至 e4122104c101。两次均 finally 撤四项、比对 trigger/event 未变、查无连接和新连接核对 CURRENT_USER、CURRENT_ROLE、SHOW GRANTS、information_schema.user_privileges，无剩余全局权限。compare.py 退出 0，随后 ALTER USER ACCOUNT LOCK 成功，保留 definer，账号无登录能力。

实际 77 表为 76 个模型表与 alembic_version，列名双向差集空。Alembic compare_metadata 含默认值、注释和可空性共 66 组差异。maintenance_logs 和 stop_records 的 updated_at 在库内非空、模型允许空，app/maintenance/services/records.py 逐笔赋上海时间，未发现传空路径，G 批仍须实测。无偷补结构。证据 stages01.log、stages23.log、stages23b.log、compare.out。

旧 auth-check、persistent-auth-check、be026_http、be026-browser、run-mysql-tests 存在其他目标、子进程或写入，未直接运行。隔离 src 下 Configuration/SharedDevStartup.cs、Infrastructure/Persistence/SharedDatabase.cs、tests/AIIS.Backend.Tests/Contracts/TaskHostTests.cs 初步候选。dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source 本轮 coordinator-nuget -p:NuGetAudit=false、dotnet build tests/AIIS.Backend.Tests -c Release --no-restore 均 0，0 警告。dotnet test tests/AIIS.Backend.Tests -c Release --no-build --no-restore 按 FullyQualifiedName 筛选 IsolationTargetsNeverInterchange、RoleProjection、SharedDevTests、ModuleMetadataRejectsInvalidComposition，首次沙箱 socket 拒绝 1，提权重跑 9/9，退出 0。

### 账号授权预登记

单库 be028_dev，来源 172.25.0.1，独立密码。S/I/U 表示查、增、改。先只发 Python 探测所需交集。无 DELETE、全局、转授或 DDL。各专项结束收回额外授权。

| PW | 账号 | 对象与允许操作 |
| --- | --- | --- |
| 229、232–234 | 两端 | users S、token_blacklist S，退出专测另开 I |
| 154–160、223–228 | 两端 | task_field_config_state SU、task_field_definitions SIU、task_field_config_versions SI、task_field_config_uses SI、plan_main SIU、performance_main 和 plan_dispatch_attempts S，锁读先核对 |
| 161、163、164 | Python | projects SI、project_tasks S、project_milestones S |
| 215–218、220–222 | Python | sys_dicts、sys_dict_items SIU |
| 230、236、237、239、240 | Python | users SIU |
| 以上专项合成准备及回查 | be028_dev_fixture | users SI、token_blacklist、projects、project_tasks、project_milestones、sys_dicts、sys_dict_items S |
| 175 | Python、夹具 | quality_spc_measurements 分别 S、SI，限合成测点 |

### Python 时间实测与局部暂停

accounts.py 退出 0，按预登记建限定来源夹具及 py 账号，核 USER/CURRENT_USER、库、UUID、严格模式、时区、SHOW GRANTS，越权 SELECT plan_main 各 1142。夹具生成三个合成用户和一条 SPC 测点。probe.py Asia/Shanghai、probe.py UTC 分别 0，冻结 Python 以 127.0.0.1:18028、关闭 mock、独立密钥运行，PID 64634、64809，均已结束。样本 0fc6e78cdf、3876430702。两轮 PW232 登录成功。PW161、163、164、215–218、220–222、230、236、237、239、240 及 175 每轮 16/16 HTTP 200，非空业务时间均无偏移。PW164 输入 2026-12-21T13:20:05+08:00，响应 2026-12-21T13:20:05，PW175 存储 2026-12-23 10:06:01，返回 2026-12-23T10:06:01。证据 first-probe.out、utc-probe.out、foundation/d028_*.jsonl。按 §2 暂停上述 16 项，待 PM 处理实质合同冲突。未改基准。

三件无库配置候选已核冻结前像摘要后整合至正式树。A+B 下轮先回收 py 专项附加授权，再按上表启用 B 和 web。夹具加 B 七表 S、performance_main 和 task_field_config_uses I，仅合成计划关联样本。先测两端 performance_main FOR UPDATE，若 1142 才发单库 LOCK TABLES。

### r1 实质差异与 A+B 恢复点

- 临时 abgrant.py 退出 0，Python 专项回收后按表发两端权限，两账号 FOR UPDATE 均先复现 1142，再按限定库增加 LOCK TABLES，锁读回滚成功，performance_main UPDATE 拒绝。me.py UTC、Asia/Shanghai 分别 0，PID 65776、65848 均结束。PW229 原库 users.created_at 为 2026-12-23 10:06:01，两个 Python 宿主 GET /api/v1/auth/me 均 HTTP 200，createdAt 值为 2026-12-23T10:06:01。双端复验同一用户 C# 为 2026-12-23T10:06:01+08:00，沿用 AuthService.Me → BusinessTime.ProfileTime。证据 me.out、ab1.out。加前述 16 项，目前 17 项实质时间冲突，按 §2 暂停其对齐，未归为通过。
- PW164 外部时区专项，前置脚本首次缺 PYTHONPATH 退出 1，未触库。补齐后仅增 py 对 projects 的 SI，finally 已撤回并复核。proj.py 两轮退出 0，UTC PID 67330 样本 BE028Zafd3f9e3e0，Asia/Shanghai PID 67391 样本 BE028Zbd80c02c2c，均已结束。POST /api/v1/project/create 输入 startDate=2026-12-21T05:20:05Z、endDate=2026-12-21T07:20:05+00:00。两轮均 HTTP 200，响应和 SQL projects.start_date、end_date 同日 05:20:05、07:20:05，无偏移且未换算成上海 13:20:05、15:20:05。证据 zprobe.out。禁止整体平移历史数据。本轮未更改 Python、前端、合同或数据库结构。
- ab.py me negative actions fields plans readback 退出 0。提取冻结 be026_http.py 中无顶层启动的用例函数，隔离新目标和新样本，校验数据库 UUID、进程实际 PID 与监听，SQL 仅夹具。18028 PID 66842 和 18128 PID 66910，均已结束并删除当轮 User Secrets。030C047D25 轮，双 OpenAPI JSON 一致，17 路径；请求数按 Python/C# 为 me 4/4（时间冲突单列）、negative 61/60、actions 57/57、fields 171/170、plans 137/135、readback 28/28。计划 taskNo 双向回查和字段版本 21，L1 4 条，覆盖精度、区间、冲突及历史引用的一部分。未完成故障、并发、全部会话与页面矩阵。

sessionexec.py 退出 0，样本 29624566B6，PID 67960、68031 均结束。专项两端仅追加 token_blacklist INSERT，finally 撤销并重核。PW232 登录、PW234 本端换发与拒绝异端、PW233 带 refreshToken 退出，Python 和 C# 各增加两条撤销记录，原 access 与 refresh 均拒绝。未证明自然到期及故障。下阶段预查原版前端 PW175、176 和 236。Python 临时增加 quality_spc_measurements S，users 已有 S，C# 仅验证原有登录与 me 及页面缺口，无新增写权。

### 四组早期浏览器抽查

dev028foundation 在 foundation/ui/locked/{js,ts} 隔离副本执行 pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts，锁和缓存逐项核对，pnpm build 及 TS vue-tsc --noEmit 均 0，仅大 chunk 警告。与 src 冻结前端 diff -qr 排除 node_modules 和 dist 均 0。首次 dev 自动复查依赖将尝试移除模块目录，pnpm 因无 TTY 拒绝，未处理目录。复用已核锁安装，pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort --port 5229 或 5228。开发 VITE 代理单目标，关闭 mock、演示登录和自动开窗。使用本机 Chrome 与本轮 Playwright 非持久上下文，未改响应。

- ab.py ui 退出 0，F9969387D5 轮，双端 PID 69446、69507，Vite 监听 PID 69551、69913、70058、70178，先后 TS→Python、JS→C#、TS→C#、JS→Python。每组独立 UTC 和 Asia/Shanghai 上下文，真实登录与 auth/me 均 200。C# 当前候选 users、quality/spc/data、quality/spc/stats 三路 404，尚无新路径页面证明。
- TS 初次选取自账号被原页面过滤，换 supervisor 后 64DE8254B6 轮复测，退出 0，PID 70352、70405、70450。两轮所属进程均停止。SQL users.created_at（supervisor）和 quality_spc_measurements.measured_at（BE028SPC）均 2026-12-23 10:06:01。Python GET 三路均 200。两个浏览器时区，TS 用户列表 8 单元格、SPC 7 单元格，时间均为短横线。JS 同样本同列均显示 10:06:01。证据 ui2.out、ui3.out。仅抽查，未完成 §6。
- C 批准备，PW148–153 两应用账号在 B 基础上临时增加 performance_main INSERT、UPDATE，计划与字段沿用 B 的已有权限，夹具仅回查。结束回收新增两项。独立候选 performance/candidate-c.sha256 已校验 9 件，尚未正式整合。

### C 接线与可恢复检查点

- r2 待批增量出现后，head -119 spec.md | shasum -a256 仍为开头所列 r1 摘要。本节仅 r1。dev028performance 在 performance/src 完成 C 候选，9 件清单 performance/candidate-c.sha256 的摘要为 a524a10c01f1e909f805729a66ebd6c1888bfac40462515682ec995205bdbe9f。主开发核对后在 src/platform-world/backend-csharp 接入。Release 编译和 MSTest 先 14/14，补充 PerformanceRequiresFullApiAndPlans 两例后 dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false 退出 0、0 警告；dotnet test tests/AIIS.Backend.Tests -c Release --no-build --no-restore --filter 'FullyQualifiedName~Performance|FullyQualifiedName~IsolationTargetsNeverInterchange|FullyQualifiedName~RoleProjection|FullyQualifiedName~SharedDevTests|FullyQualifiedName~ModuleMetadataRejectsInvalidComposition' 退出 0，16/16。
- cexec.py 使用 performance/c_cases.py，退出 0。PID 70938、70991 已结束，临时 User Secrets 已删除。PW148–153 双向 52/51 个 Python/C# 请求，样本 BE028-C-0C3B0C6BF3-18028、BE028-C-0C3B0C6BF3-18128 和各自 -O 无同号计划。验证输入权限、集成、by-task、supplement-plan 410、重复、同号同步、上下界、完成单省略 productionStatus 后重开及保留非更新字段、人工清空。SQL 4 条均 running，字段版本 22，同号计划同步 running、槽 76 双方为 0、首次完成时间仍为上海 2026-12-15 02:00:00.123456、remark 仍为 first，两个 -O 无计划。两账号已复核 performance_main 恢复单表 SELECT。c1.out、csql.out、cs-schema.json 保留，两个 C# JSON 入口相等，六个公开实绩方法路径、Tag、operationId 与 Python 一致，其他 schema 细节及完整回归待核。
- 正式树已整合 Configuration/{SharedDevStartup,TaskModules}.cs、Infrastructure/Persistence/SharedDatabase.cs、Common/Errors/TaskFailure.cs、Common/Serialization/TaskOpenApi.cs、app/Plan/Workflow/{Domain,Validators}.cs、app/Performance/{Contract.json,Endpoints.cs,Input.cs,ModuleManifest.cs,OpenApi.cs,PerformanceRules.cs,PerformanceService.cs,PerformanceStore.cs}、tests/AIIS.Backend.Tests/{Contracts/TaskHostTests.cs,Performance/PerformanceTests.cs}。上述 17 件与已测隔离副本逐项 cmp 退出 0，另同步 CODE_INDEX.md，链接无缺项。18 件清单 abc.sha256 摘要 d977439ca193b8eee1044aec68f02c9088f5b4dc7c6d448fc712144742764947。git diff --check 退出 0。未提交。生产入口仍未切换，实绩开关默认关闭，只有目标精确匹配且启用 Task 和 PlanWorkflow 才能显式注册。
- D 仅 dev028foundation 私有候选 foundation/candidate，checkpoint2.sha256 摘要 d1e691fe2ec19a8630d86cfe00921ce8bbde9a61d0a362949c8fc19d34ea51b8，PW162、214、219、231、235、238 及关联隐藏项，独立无库 16/16，TestOnlyPermission.cs 不可整合。E 仅 performance/src 私有候选，candidate-e.sha256 摘要 01c8e07315482d36df1ceb4c752e25c4e5776c0fcccbbc6c727cd626cdd1adb7，独立候选 C/E 无库 11/11，e_cases.py 未运行。上述均需真实共享权限、接线、隔离 SQL HTTP 与页面验证，未进入正式树。未运行旧工具或启动 QA。
- 恢复时先核对 r1 与已批准增量、manifest 和 abc.sha256，保护并行工作。实测计划及实绩已生成样本，不可重发。需按本轮 UUID、容器 ID、挂载和授权核对后使用独立新样本，后续正式交接仍需完成 §2–7 全量证据与旧实现退出。

补核：foundation/tests-loopback.log 16/16 后补充一例，tests-loopback2.log 17/17。D、E 的 checkpoint2.sha256 与 candidate-e.sha256 定位项均已 shasum -a256 -c，无误。52 份 DEV 日志、输出和探针 JSONL 按本轮真实生成的合成口令及 JWT 格式扫描，无命中。当前 C# 文档与 Python 公开子集按路径、方法、Tag、operationId、是否鉴权、参数位置和必填、响应状态集合及请求体有无粗核，PW229、232–234 的 C# 文档多列实际 401、503，PW213 仍为 GetServiceHealth 而 Python 为 health_check_health_get，PW212 尚无 C# 路径。保留后续详细对齐事项。任务内部仍是 implementation_in_progress，无独立交接。

## r2 接续实施

PM 已登记 Human Owner 对 §8 完整增量的范围批准，当前 spec SHA256 37ad9c07f20bc596488732c6db79994b78d0acddb31802f67a49f3a504b45f8a。r1 记录保留。复核 docker inspect、port、ps -a --filter volume、lsof 及只读实例查询均退出 0：同一登记容器 f5a0964d、PID 31010、原网络与卷、仅 127.0.0.1:3329，UUID 0025c78e-fe74-11f1-9e0d-feed04aa1abc，8.4.6、+08:00、e4122104c101、77 表，无业务连接，其余四口空闲。连续同一 DEV 轮。dev028foundation 负责 Python §8 原子改动和直接测试，JS 按实测后再决定，主开发独占 DB、进程、浏览器与集成。原版前端、Python、清单均独立保留。

### R1、R2 Python 与前端基准验证

1. 原版补验。2C1FF447D3 轮 ab.py ui 退出 0，PID 75134、75187、75231、75374 均停。oldcsv.out 对照 supervisor 与 BE028SPC，UTC 和上海中英文原始 10:06:01 无偏移，原 TS 用户、SPC 及 CSV 均为短横线，原 JS 同表及 CSV 显示 10:06:01。登录票据未进入证据。
2. foundation/r2/python.sha256 摘要 20f00dbd4b5a3b12ffa9d6ff892be02de16b1a08cb2a04fb41360f994eb4a055，六项实现与一项直接测试。首版导入非公开 storage_time，main.app 预检拒绝，未绕过，改为公共 to_storage_time。隔离 r2/backend-python 复验 contract.py，openapi.json 与原版 cmp 一致，SHA256 c0c03a5686178635981e87c3274c4effe6822758046b50778093cfb88c1f449c，240/54、51/20、隐藏 41。原始测试与注册输出见 foundation/r2/test。不同 Linux/macOS 时区名不作为业务时间依据，本轮实机为 macOS。
3. 原 JS 修复门槛。r2/ab.py ui 6DDD61387E 轮退出 0，PID 76052、76098、76156、76285 已停，r2/pre-js.out。先 TS 后 JS 接修正 Python。SQL 同一上海事件 2026-12-23 10:06:01，接口 10:06:01+08:00。在 UTC 浏览器，原 JS 用户、SPC 和 CSV 两种语言均偏到 02:06:01；上海均为 10:06:01。原 TS 两区两页与 CSV 正确。故仅修正 JS 用户、SPC 两页格式化。
4. r2/granttime.py UTC Asia/Shanghai Asia/Tokyo 退出 0，前述 Python 时间专项权限按单表加授并 finally 收回。三个同轮独立样本 47adf04e19、8ec9143e80、7a333453fc，PID 77089、77227、77285 均止。main.configure_timezone 读取 settings.TZ 后调用 tzset，实际进程偏移依次 0、28800、32400 秒，SQL 实例与夹具会话 +08:00。r2/time1.out、py<样本>.log、foundation/d028_<样本>.jsonl。17 项每轮有效业务时间均 +08:00。PW164 测 Z、+00:00、+08:00、-06:00、+13:00、无偏移、跨日、两组小数、空与缺省，SQL DATETIME(0) 按实际秒精度回读及 161、163 一致，非法 422，Z 输入正确转换成 13:20:05、15:20:05，原误写两行不变。另查项目统计和字典类型正式、隐藏读取。非空时间完整 SQL 逐笔和全权限矩阵仍待补齐。
5. foundation/r2/js.sha256 摘要 dfaa2d978d4b5c0d519d246623e0971e6e4854c9b9dc0b54c0bcc6164b17617d。night.py 经夹具新增 BE028NIGHT 合成用户和异常测点，SQL 均为 2026-12-23 00:05:06。r2/ab.py ui E4B570D9A2 轮退出 0，PID 77824、77869、77945、78104 已停，r2/night1.out。修正 JS 和原 TS 对修正 Python，UTC、上海、东京独立上下文和中英文，24/24 用户及 SPC 行原始 +08:00、页面均显示上海当日 00:05:06，12/12 SPC 原始及异常双表与下载 CSV 同秒。用户无匹配和 SPC 空筛选合计 24 项，空态与网络 200。未假设上述结果替代 C# 同组验证。

### r2 基准与 D–G 轮次预登记

- 正式树 Python、JS 已按两份清单逐件整合。r2/ref.sha256 覆盖 1233 件 Python、TS、JS、合同，摘要 8a8dc0497c8eef8e640ee043f7cbcecdaa28f0c63c563c62441a6f79e8f9ddc5，r2/ref.diff 留存相对 HEAD 差异，新测试单独纳入哈希。与实测候选一致。
- 仅上述专属实例 be028_dev，py 与 web 应用按轮次增授下述差量，单端时只给该端。每次前后校验实例和新连接授权，进程停止后 finally 撤回。S/I/U/D 对应 SELECT/INSERT/UPDATE/DELETE，D 仅删新建可删除样本，沿用已有锁授权。
- D 161–164 projects SI、project_tasks 与 project_milestones S，214–222 sys_dicts 和 sys_dict_items SIUD，230/231、235–240 users IU（原有 S，软删），212/213 无库。E 177–208 scheduling_versions、scheduling_shifts、scheduling_teams、scheduling_fields、scheduling_main、scheduling_assignments SIU。F 165–167 quality_field_config SU，168–174 另 quality_main SIU，175/176 quality_spc_measurements S。G 091–101 fault_logs、105–115 maintenance_logs、116–125 stop_records SIUD，102–104 maintenance_field_definitions、126–129 maintenance_type_definitions SIU。先执行 F Python 对照。

### D–G 首轮隔离自检

- F Python 先行。r2/grants.py fpy 退出 0，样本 C73AC1F17218028，Python 81423，C# 81474 未操作质量，仅宿主启动，foundation/r2/Q028C73AC1F17218028.jsonl。
- 候选位于 dev/src/platform-world/backend-csharp。按 foundation/r2/{d,f}.sha256、performance/candidate-{e,g}.sha256 核验后取列表，未带权限桩。新增 app/Service，Program、Configuration/{StartupConfiguration,UserStartup,SharedDevStartup,TaskModules}、Common 的 Auth/UserPermissions、Serialization/TaskOpenApi、Errors/{BusinessRoutes,AuthenticationBoundary,TaskFailure}、app/User/ModuleManifest 接线。dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false 两次 0 错 0 警告。未整合该批 C# 正式树。
- 以下均用本轮隔离解释器调用 r2/grants.py 加批次参数，在每轮 18028、18128 单独登录，临时权限 finally 新连接逐字复核恢复，相关服务已停。D 参数 d，8B4F793380，82998/83037，d1.out，212/213 两端名称、版本、说明、docs、health、healthy 与毫秒时间，另各 30 次正式与别名探针成功。E 先 r2/ab.py eoff 无增权 4C577DC6DF，83773/83842，私有与公开未采用拒绝。再 e，FCD668CC4F，83918/84033，e1.out，两个方向 2027-03-23/25，版本 1/3，手工与集成记录 1–4。F 参数 f，E3362F8DA8，84157/84221，f1.out，两端独立质量样本。G 参数 g，6C6002B683，84324/84365，g1.out，两个方向故障、保养、停机分别 id 1、3。上述均退出 0。r2/diff.py 比较此轮 C# 未开 Performance 的 123 项，按方法路径无多出，Tag、operationId、security 有无差异均 0。仍需双向与 SQL 逐项证据、负例、并发、故障和四组全页面、累计回归，不能据此交接。
- I 预约仅本轮 py 先行。066–090、130–147 按登记、配置、槽位、卡片与曲线、快照、历史及 147 幂等收据回填，observation_write_sources、observation_metric_configs、observation_metric_groups、observation_metric_slot_bindings、equipment_card_configs、monitor_curve_group_configs、equipment_main、monitor_main、observation_ingest_receipts 各 SIU，无 D。仅 dev/private/py 下合成配置，限定实例 UUID 和库名，回收方式同上。
- D 追加 r2/grants.py dcross，样本 D4DD6AB5D5，86302/86388，退出 0。foundation/r2/crossDD4DD6AB5D5.jsonl，双向跨端错票与无票拒绝，五组非本地偏移及空时间、非法 422、项目写后跨端读，父子删除、同名、软删、资料越权与在途身份降权。r2/ab.py uiweb E229BB0CE2，84764/84818，Vite 84829/84876 及 85362/85386。r2/uiweb1.out 退出 0，TS、JS 分别登录 C#，UTC、上海、东京浏览器中英用户、SPC 日期及原始值匹配 24/24，CSV 12/12。进程已停、收回 SPC 单表 S。
- I 先行。dev/private/{py,web}/profile.json 各自合成 DEV028、M028，py 使用自己的副本。r2/grants.py ipy，EE3D56E659，86914/87062，Python 端 43 项含两目标重复，foundation/r2/IEE3D56E65918028.jsonl，退出 0，两进程停，py 已撤回差量。web 未执行 I。
- K 协议时间先行核对。仅 py 临时授权 control_agent_gate_tokens SIU（PW021 签发、回读，020 查验和 use_count、last_used_at 更新），沿用 users S；019 无额外权限。仅合成账号，SQL 仅投影 id、日历、状态和次数，不输出 token 或摘要，不发送设备指令。按前述 finally 回收。PW020 协议 Z 与 PW021 实际返回及 SQL 分开记录。
- §2 暂停 PW021 和关联 PW020 过期处理，已上报。r2/grants.py kpy 68630FC80D，88074/88131，退出 0，py 授权撤回，两进程停止。r2/kpy1.out + foundation/r2/K68630FC80D18028.jsonl。PW019 回自测域，PW021 低权限 403、零时长 422，admin 给合成 supervisor 签发 1 小时。Python HTTP expiresAt 实际 2026-12-23T03:34:27 无偏移，与公开 control-agent-authorization-verify 示例 Z 不同。SQL id 1 active，expires_at=03:34:27、last_used_at=02:34:27，与 created_at 及 updated_at=10:34:26、NOW()=10:34:26、UTC_TIMESTAMP()=02:34:26、会话 +08:00 跨口径。UTC 生成和比较，DATETIME(0) 小数舍入。PW020 无票 401、错票 invalid_token、错身份 operator_mismatch、错域 scope_not_allowed，连续两个自测允许，次数 2，短期决定 02:39:26.743258Z 和 02:39:26.746241Z 符合协议 Z。未发现场命令。§8 不含 K，不自行改变协议或旧票语义。其他模块继续。

- r2/unit1.log 退出 0。Release 后 dotnet test tests/AIIS.Backend.Tests --no-restore --no-build -c Release，FullyQualifiedName~ 以 | 合并 FullApiModuleTests、PerformanceTests、FoundationTests、SchedulingTests、QualityTests、RecordTests、SessionTests、IsolationTargetsNeverInterchange、RoleProjection、SharedDevTests、ModuleMetadataRejectsInvalidComposition、PerformanceRequiresFullApiAndPlans。隔离无库 72/72。r2/grants.py fcross BEF08A3102 89839/89931 已停，跨端配置、错票、重复版本及结果双向回查 id 7、8，退出 0，授权撤回。
- PW209–211 预登记。py/web 原有应用连接 SHOW FULL TABLES 各可见 9 张，未满足无缺表条件前不执行动作。r2/lcols.py 按迁移比对过的 76 模型取差集 67，按端分别仅在状态与零创建验证窗口拟增授以下单列 SELECT（列级可见性，不取业务值），无全局、DDL、授权转授。alembic_version 非模型，单独由专属管理身份核实表清单，不通过 revision 决定运行。
  - SELECT(consumer_id)，acq_consumer_operations、acq_consumers。
  - SELECT(created_at)，acq_consumer_deliveries、acq_plc_source_registry、energy_meters、energy_price_item_hours、energy_write_sources、observation_write_sources。
  - SELECT(enabled)，energy_curve_group_configs、energy_metric_configs、energy_price_items、energy_sampling_groups、equipment_card_configs、maintenance_type_definitions、monitor_curve_group_configs、observation_metric_groups、observation_metric_slot_bindings。
  - SELECT(id)，acq_consumption_activation、acq_plc_facts_history、applicants、attendances、control_agent_gate_tokens、daily_production_stats、departments、downtime_records、employees、energy_consumption_main、energy_ingest_receipts、energy_price_hour_meta、equipment_main、fault_logs、maintenance_field_definitions、maintenance_logs、monitor_main、observation_ingest_receipts、plan_action_events、production_status_records、project_milestones、project_tasks、projection_mapping_audit_events、projection_mapping_bindings、projection_mapping_revisions、projection_mapping_sets、projection_runtime_audit_events、projection_runtime_cursors、projects、quality_defect_records、quality_field_config、quality_grade_stats、quality_inspections、quality_main、quality_spc_measurements、recruitments、scheduling_assignments、scheduling_fields、scheduling_main、scheduling_shifts、scheduling_teams、scheduling_versions、stop_records、sys_dict_items、sys_dicts、temperature_zone_records。
  - SELECT(metric_key)，observation_metric_configs。
  - SELECT(plc_id)，acq_consumption_events、acq_consumption_streams、acq_plc_facts_latest。
- H 核定差量。PW001–007 消费 acq_consumers、acq_consumer_deliveries SIU、acq_consumer_operations SI、acq_consumption_activation 与 acq_consumption_events S、acq_consumption_streams SIU，并核登记与事实。PW008–015 acq_plc_source_registry S、acq_plc_facts_history SI、acq_plc_facts_latest SIU，触发器追加事件不授应用直接写事件。PW016–018 acq_plc_source_registry SIU，本轮探针不执行 remove，不增授 D。两端独立 SHA-256 凭证文件，Bearer 只驻内存，合成来源和消费 UUID，无设备。仅在本轮差量窗口赋权，finally 按前述收回。
- PM 确认 L 单列最小权限可行。r2/l.py 退出 0，先验无其他业务连接、77 张表，py/web 分别 9→76，无 DDL，两端集合均与模型逐项相等。FCE6833480，91925/91991 已停止，r2/lpy1.out、l-FCE6833480.jsonl。仅 Python 依次 status、initialize、upgrade、status 的 operator/supervisor/admin 共 12 请求，各为 403/403/200，无缺失、创建为空，管理员逐次对照仍 77 张。两端各回到 9 表且 grants 逐字相等。C# L 待测。
- H 接入 performance/candidate-h.sha256，Release 0 错 0 警告。r2/grants.py h 82B2547110，93249/93300 已停，h1.out 退出 0。两向各两合成来源、v2、消费租约和待确认投递、目标写入及确认、v3 缺 fullSample 拒绝及显式读取成功。每端凭证文件已删，差量权限已撤。待补 512/1024、竞态、断连及 SQL 等回查。
- A–H 页面巡检预登记。启用上述模块与排班，使用 A+B 已有基线，按该轮页面实际依赖仅增授前述 D、E、F、G、H 表清单中未有的 S，覆盖用户、排班、质量、维护、采集页面的只读加载。无新增业务写授权。Vite 5229/5228 依次 TS→Python、JS→C#、TS→C#、JS→Python，每组独立 Chrome 上下文重新登录，先 admin、排班开、actions。其他组合及交互后补。不开 I/J 页面，不对未知模块伪造响应。

### §2 轮间漂移核查

r2/ref.sha256 重核 7 件不同，r2/native-check/delta.sha256 摘要 583c1a4915bf1ac62e6aa657ca0fa26c92c12c7f462eb7d55d5be372f5ad4b3e。均为平行变更，仅保存必要公开副本，未覆写正式文件。以下路径相对 platform-world/backend-python。

- Dockerfile 调整 apt 与 uv --no-build。两轮仅起 MySQL 容器，不构建 Python 镜像，原生 uv 锁及解释器不变。
- scripts/maintenance/bootstrap_or_migrate_schema.py 改为专项新库维护入口，两轮均不调用。alembic/env.py 新增仅显式 connection 属性存在时的连接复用分支。本轮 migrate.py 和逐段入口用 Alembic command.upgrade，仅注入 plc_facts_maintenance 和审批窗口，不传 connection，原生路径仍 run_async_migrations。迁移版本文件未漂移，不重跑已完成链。QA 必须另核实其输入、版本清单及同等前置条件。
- app/task/eligibility.py 的 get_project_profile，app/equipment_observation/profile.py 的读取配置，app/plc_facts/v2_config.py 的 load_profile、app/plc_facts/consumption_config.py 的 get_grants 增加 /app 部署挂载限制及路径错误处理。两轮原生均不在 /app，不走容器私有挂载，冻结有效配置位于专属副本之外且仅所有者可读，不改变该正常路径。异常路径与部署入口不主张等价。r2/native-check 独立导入比对首次未带 database 包失败，补入原冻结目录后 contract.py 退出 0，240/54、51/20、41，OpenAPI 及实挂隐藏列表与原版逐字一致。当前运行中保留原冻结快照，后续以正式工作树最终复核版本作全量回归，另计此差异，不合并平行部署工作；若发现业务差异则按 §2 暂停。
- A–H 页面第一次四组。r2/grants.py pages 9F069707BD，Python 94770、C# 94823，依次 TS→Python 94826/94859、JS→C# 95379/95410、TS→C# 95761/95794、JS→Python 96102/96140，退出 0，全部已停并撤权。r2/routes-{ts,js}.json 按 13 manifest 的 path 汇总各 40 条。r2/pages1.out、summary.py 各组 31 次入口（登录、25 个路径及额外动态、根、关闭页和未知路径），admin 中文 actions，实际 328 次 API 均 200，无页面异常或可见错误。动态 7 与 999999 均按原页面直接跳质量列表，缺 id 回计划列表；隐藏 shift 转排班日历；禁用 demo、dashboard 和未知路径回计划列表。只证明该组加载与跳转，未代表全部交互。此轮 C# 开放 147 项，diff.py 按方法路径、operationId、Tag、security 有无对 240 项基准，未发现多出或不一致。

## r3 接续实施

已核对 Owner 批准后 [spec.md §9](spec.md) SHA-256 89640b8ec83b940f2f2efbf679b32d84b845b4ac764a42b009cf361a208bf712。保留 r1、r2 各项事实和暂停时证据。按 §9 恢复 K 过期处理，以协议 UTC 还原回读标记，独立于上海业务及审计时间。仍只用同一 DEV 资源，未启动 QA。K 复测时两应用按 PW019–021 上述 S/I/U 差量，专属临界夹具仅该表 SI 插入独立合成票，不覆盖原记录。后续复测保留 §4、§6 全量要求。
- A–H 预整合。按清单限定 dotnet format whitespace 两工程 --no-restore --include，Release 编译 0 警告错误，unit2.log 在 unit1 上增加 FactTests 与 Acquisition 安装门禁，共 77/77。r2/ah-before-format.sha256 摘要 20d2bdb786192265ca60af59bbc798ca472cee5abc5dc74b843488b2e8663223。观察到两个 Service 操作运行返回 200、文档生成 204，修正后复查；原 A 文档另含 401、503，比 Python 自动文档多出的鉴权失败响应仍需核对。
- r2/grants.py hedges，5B42CF3F1B，968/1053，退出 0。对前轮两独立消费者新发本轮隔离凭证，交叉拒票、错域、媒体类型、超限、重复键、历史半开和闭区间、反向、v3 详情缺 fullSample、租约并发 200/409 各一、跨端状态、续租、释放、过期租约拒绝，均通过，已销毁服务凭证及停进程撤权。Service 文档两项改显式 200，实测文档两处为 200，已启用 147 项键、分组、operationId、认证有无匹配。
- 正式树 A–H 本次增量 r2/ah.sha256 80 件，清单摘要 7568246192231559d6323446f3d48b3771701ced087ea8a75e8fb195c16d7395。r2/sync.py sync 仅允许原初快照、此前已整合 abc 或同摘要目标，复制后逐件核对，另更新 CODE_INDEX.md，git diff --check -- platform-world/backend-csharp 退出 0。后续批次仍在候选。保留 r2/backend-python 原始 K 路径和 7 项漂移前像，另建 r3/backend-python 取已审漂移后的正式输入和 §9 补丁。
- r3 冻结首次发现并行 bootstrap_or_migrate_schema.py 又变更授权核查，未调用该工具，单独保存冻结，不影响本轮直接 command.upgrade。r3/ref.sha256 1234 件，摘要 2d9d246a4faed6c54c29b95c21c0b91d32c06755cc168402cd8a4f73936ba55f。r3/contract.py 240/54、51/20、41，cmp 原 OpenAPI、隐藏列表均一致。PW021 Python 前像 f3b0a18e62fcc4fac80fda61d91e5df227ed43f836696518f5dad7544098e728，修正版 b7684533458dc3f816c5f37ee5e3bdddb1b7069afe84a9ef8bae1594f15924c6，新增 tests/test_be028_gate_token_time.py 9417ab93f72666882fc340f22f90bfc6ea448ea7bb69a45d05b4b1525546ba51。两项已由 foundation 逐件整合，正式树冻结复核通过。
- r3/grants.py kpy UTC 9C27903BF1、上海 D7B89AE87A 退出 0（2783/2829、2914/2987），实际有效偏移 0、28800 秒。r3/grants.py k 首次双端 3B38A197FE（3682/3749）Python 颁发双向查验成功，但 C# 时长 0 应 422 实际 503，停写撤权。r3/k1-ledger.out 仅 fixture 临时 S 回查 id 10–13 次数 0、4、2、0，无 C# 额外签发，撤回 S。错误引用的 JsonElement 随文档释放，集成候选改为 JsonSerializer.DeserializeAsync<JsonElement> 保留请求输入的生存期。均用新样本再测。
- L r3/l.py 针对 C#，A685A658FF（4713/4760），服务停止及双方 76→9、原授权复核恢复，管理员前后 77 一致。r2/l-A685A658FF.jsonl 对 r2/l-FCE6833480.jsonl 的 12 行仅四个 admin 响应 timestamp 不同。零创建、无缺表，两种非管理角色均 403。
- J 按单端 py 后双端分别临时单表差量。022–041 配置 energy_meters、energy_sampling_groups、energy_write_sources、energy_metric_configs、energy_curve_group_configs SIU，来源仅软删；042–056 读取上述配置，energy_consumption_main SIU（056 新增，051 复核）、energy_ingest_receipts SIU（056 补入结果标识）；057–065 energy_price_items、energy_price_hour_meta、energy_price_item_hours SIU。沿用锁，仅本轮专属数据。授权回收同前。
- r3/grants.py k 两次新样本通过。99F5031EE2（5785/5826，TZ UTC），FFEC9DCBD2（5977/6038，TZ Asia/Shanghai），Python 日志实际偏移 0/28800，.NET 随进程 TZ 注入。foundation/r3/K<样本>.jsonl。每轮双方各签 2、1、12h，0/13 拒绝，HTTP Z 与读取 DATETIME(0) 逐秒相等，落库按请求前后包络加时长并允许列舍入 0.5 秒。核 PW019、无票、错票、错域、错身份、低权、同票连续使用、跨端使用与次数、last_used_at、独立 300s 决定，单轮 12 次允许。夹具近界独立票到期前双方允许、到期后双方拒绝；精确等值和跨日舍入由候选中 GateBoundaryTests 的确定时刻测试补证。无额外指令，进程停止，py/web/fixture 全部回原授权。
- r3/grants.py jpy 退出 0，A18C5AA81C（6492/6549），Python 单端 J 初始对照成功，含四兼容查询、无效批、两包写入、审核、价格与历史。进程已停，py 原授权恢复。
- I 批轮到双向阶段。web 同 py 采用既有 066–090、130–147 九表 SIU 明细，两端分别使用独立 profile。r3 本轮页面巡检仅在 A–H 已登记 S 的基础上加上述 I、J 展示所需表 S，含用户自身资料访问，预期无额外业务写面。合成样本 SQL 复核给 fixture 临时仅 I 九表及 J 十表 S，后续按窗口立即撤回。
- 完整路由首次候选 366B4BFE00，10065/10100 已停。PW020 服务端正确独立处理门禁票，但文档未标示。增加独立 ControlAgentGateBearer，并保留 acquisition consumer 专属方案，原 HTTPBearer 对普通会话映射到 JWTBearerAuth。r3/ab.py all E3A4B306B7（11911/11984）退出 0，all2.schema.json 比 python，182 路径 240 操作按键、英文 Tag、operationId 和 security 有无无差集。未因此推定参数与响应一致。
- I 首轮 D81D40A32A（10212/10293），py 成功，C# PW089 503 停写。r3/ledger.py D81D40A32A 只读核账，组、指标各 1，槽位 0。迁移中 list_visible NOT NULL 无服务器默认值，Python ORM 创建时写 False，已改为 C# 在新建时显式 false。foundation/r3/i2.sha256 复核后再测。r3/grants.py i 1B4E588520（12103/12157）两端通过，icross D9A9F1502F（12404/12456）双向和 fixture 只读验证退出 0，含 409 引用和停用拒绝。J 参数 j 316FC68899（11151/11270），Python→C# 及反向脚本通过。以上进程已停，授权差量恢复。D–H 之后尚未整合 I–L。
- 全量文档进一步递归检查。performance/contract-diff-240.json 记录 all2 时 25 个操作的数字 const 有 46 处被 OpenAPI 库序列化成字符串。仅在 Acquisition、Scheduling、Energy、Observation 的本地合同改成等效数字单值 enum；用户认证补四项本地合同，对根、健康补成功描述。r3/check-cs 副本 dotnet restore tests/AIIS.Backend.Tests --locked-mode --source 本轮 coordinator-nuget --source 本轮 home/localnuget -p:NuGetAudit=false、dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false 退出 0，0 警告错误。实际文档仍待复验。
- r3/fullunit1.log，Release 锁定副本无库测试在 unit2 上增加 EnergyTests、ObservationTests、ScopeTests、GateBoundaryTests、SchemaTests，包含新增的装配测试，93/93，退出 0。r3 页面轮 F4EA9F5E26 自 13249/后端配对进程开始，逐组合全路径 admin，尚未完成动作矩阵。
- 只读核账夹具预登记。PW148–153 plan_main、performance_main 原有 S；PW177–208 追加上列 E 六表 S，PW091–129 上列 G 五表 S，001–018 上列 H 除 activation 外八表 S，PW022–065 上列 J 十表 S。核准 fixture 现有权限无重叠，仅按原样本查询，不读取票据及敏感字段，分批撤回。与页面加载并行时仅对独立 fixture 连接操作。
- r3/reconcile.py C E G H J 退出 0。ledger1.out 五批两向各有一组业务键及终态复核，原授权恢复。补 D 仅现有 S，F 仅在前述质量记录与配置两表给 fixture 增授 S，I 沿用九表临时 S，分批撤销后复核。
- r3/ledgerdfi.py D F I 退出 0，ledger2.out 两向各样本 6/6 复核，差量已撤。r3/denied.py 13249 13331 F4EA9F5E26 对当前明确安全要求的 180 项分别两端无票及错票，360 对。340 对状态、错误键、身份 detail 与挑战头相同，20 对差异定位 PW016–018 无票 detail、020 空模型与无门禁的验证顺序、质量组挑战头、229/233 旧认证 detail。按 Python 现状修复，全量模式独立于旧模式。
- 追加边界轮权限预登记。CEGHJ 轮对两端授权 148–153 performance_main IU，E 同上，G 仅 S 用于查询及非法输入（若预检漏过，拒绝实际写），H PW017 原登记表 D 仅本次新来源 expected+confirmDelete 物理删除，其他同上，J 仅 057–065 三表 SIU。DFI 负例对两个后端仅给前述 D/F/I 只读差量，无效输入或不存在键不授额外写入。验完各轮恢复原授权。
- 全路径页面 r3/grants.py pages，F4EA9F5E26，Python/C# 13249/13331，TS→py 13336/13370，JS→web 14305/14343，TS→web 15675/15722，JS→py 17532/17571。每组每语言独立浏览器登录，含排班，仅 actions 的 admin。r3/summary.py 对 pages1.out 四组各 92 次入口，1152 次 API 均 200，未见页面异常。进程全部已停，差量已撤。该组为页面加载和直达，仍需按钮、其他角色与模式。
- r3/ab.py security CBAA0199C1，19257/19324 已停。denied-CBAA0199C1.jsonl 对 180 个有认证要求的操作实发无票和错票，358 对 401、2 对 422，状态、错误键、身份 detail、挑战头一致。本轮 all3.schema.json 与 Python 240 项逐方法路径、Tag、operationId、认证要求一致。递归复核 performance/contract-diff-all3.schema.json，284 处 required:false 与缺省、12 处 additionalProperties:true 与缺省、28 处类型顺序、46 处单值数字 enum 和 const，PW020 为专用 HTTP Bearer 名称。未据此判定运行全部通过。
- r3/grants.py negdfi 6C9094E23C 19521/19598，68 对仅 PW219 无 DELETE 时不存在项返回 503、预期 404。改为同父级 SELECT FOR UPDATE 判不存在。r3/grants.py bounds 37853DE9CD 20009/20098，首次错误假设实绩集成按号路由会拒绝 query taskNo，实际按 path 回 200；Python app/performance/api/routes.py 仅私有同名重复参数 422，已纠正探针。均停并撤回差量，待只读核账和新样本复验。
- 页面动作预约。仅先 TS→py 的全授权 admin 合成样本，D/F/I 按上表仅给 users IU、quality_field_config U、quality_main IU，其他各表仅 S；C/E/G/H/J 仅按 UI 可达操作分批，实绩单独样本使用上列性能授权。禁止动非本次相关记录。§4 各快照的登录、过期、Swagger 和计划页仅沿用 A+B 身份及基线授权，临时凭证不留日志，四组顺序、端口与上表一致。
- r3/bounds1-ledger.out 核实 B37853DE9CD0 已完成、字典项 -1 不存在。r3/grants.py negdfi 8F273412DC（21769/21833）68/68 所选对照相同。r3/grants.py bounds B7E2951374（22388/22437）退出 0，两端实绩半开及查询差异、排班同名竞争、维护非法输入、来源同版本竞争及本样本物理删除、512/1024 边界、超限、冲突、补报、能价重复与批次原子性通过。各进程停止、权限恢复。

### r3 §4 清退前回归（进行中）

- 008、024 均保留。以包含 J 增量三件的 DEV 候选生成 stage0/files、stage0/src、stage0/SHA256 共 219 件显式输入（清单 SHA256 79a24531812d6b95d0654f620298476404dce3fba917f181d81d86b1b20e11f9）。仅收录工程、锁、配置模板、模块、测试及入口，排除已有输出。在空目录 shasum -a256 -c ../SHA256，dotnet restore tests/AIIS.Backend.Tests --locked-mode --source "$D/coordinator-nuget" --source "$D/home/localnuget" -p:NuGetAudit=false，dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false，dotnet publish AIIS.Backend.Api.csproj -c Release --no-restore -o "$D/stage0/publish" 及定向 dotnet test tests/AIIS.Backend.Tests --no-restore --no-build -c Release 均 exit 0，0 警告 0 错误、所选 93/93。发布目录文件名未见测试、SQL、密钥或环境文件，资源及引用审计待做。
- BE028_STAGE=stage0 BE028_RUN=1 r3/ab.py expiry 仅从新 publish 启动 C#。72E1A9F5A9（Python 57627、C# 57689），四组 operator 登录/查询成功，stage0/expiry1.out 进入 906 秒真实等待。阶段未通过前不得移除 008。失败先停后继，核对摘要与并行变更，仅对本步差异按前一已验输入逐件恢复。候选恢复及 QA 重建使用独立空目录，不覆盖正式树或重建旧库。
- J 增量原定 grants.py j 首次自动审批超时未执行，改用 r3/active.py j，核实上述 PID、专属 UUID、合成账号和新样本后复用两进程，仅原十表增量授权及 finally 回收。UI 动作增量仅当前目标端，D/F 按前条，I 配置仅 observation_write_sources、observation_metric_groups、observation_metric_configs、observation_metric_slot_bindings、equipment_card_configs、monitor_curve_group_configs SIU，equipment_main、monitor_main、observation_ingest_receipts S。admin 仅操作本次新样本。无跨端重投。
- r3/active.py j FB5C21FF09（r3/j2.out）在上述已核验的两进程内复验 J0/J1 成功，双端权限恢复。r3/prepare.py sync 逐件核对前像后整合 44 件至正式 backend-csharp，r3/to-l.sha256 自身 42ae8b2dc5f80513d6bba38946b852c05087c130b8d5f52e2fe5f0dd4bc9016e，具体包括 app/{Observation,Energy,ControlAgent,SchemaMaintenance}、四模块测试、app/User/Contract.json、权限、错误、装配及合同修订。正式树对 stage0/SHA256 219/219 相同，git diff --check -- platform-world/backend-csharp 通过。同步新增 CODE_INDEX 项。
- stage0/ 消费阶段。r3/ui1.out（TS→Python PID 60788，E869D84578）用户 14 新增、调整、禁用和恢复已确认，重置弹窗有两个禁用输入，定位超时，未提交重置。SQL 核账号与状态后改为 :enabled 及全新样本 6C6DC4B8C3（61790，r3/ui2.out），16 路由用户、质量和观测交互实际跑过，exit 0、权限恢复，仅 TS→Python 中文管理员，未计其他组合。r3/bphase.py BE9C87CAAA（stage0/b1.out，exit 0，442+438 请求）actions 权限、反例、配置单删/批删/旧版、双向计划写读和实绩保护、分页通过，回查前后 11 条实绩摘要一致、0 派工。计划页运行前 fixture 查三类历史槽均未用 1–60，计划无 BE28G 前缀。
- Swagger 初查 swagger1–4.out 中额外的并发 GET 与页面自身请求有 503，分组定位超时也独立保留。排除浏览器后，r3/schema_parallel.py 交替请求本轮文档两个入口，串行 2/2 正常，并发 8 个出现 3 个 503（stage0/schema-parallel1.out）。停止后继清退，保留清退前快照。专属临时 stage0diag 只在 OpenAPI 失败时输出异常类与方法名，无正文、栈参数、凭据或业务数据。诊断与修复后必须重验。
- 026 AC4 复验登记。PW223–228、154–160 与任务字段 Integration，按 §4、§5 仅本轮合成行。应用授权不变，配置单例及实绩锁沿用本轮 web 的只读 FOR UPDATE 事务，观测仅本轮专属管理员以 performance_schema.data_lock_waits 联 data_locks 聚合 be028_dev 锁等待，不取业务正文。夹具仅额外 task_field_config_versions IUD、task_field_definitions U、plan_main ID、plan_dispatch_attempts ID，以模拟缺历史/错数量/身份漂移/无 uses 旧槽/派工。限脚本本次新建版本、名称、业务键与 ID，逐项保存前像、finally 复位并核对。临时权限结束后撤回，新连接复核。不得在有其他写入时运行。
- stage0/pages1.out 484 行，be028-browser.cjs dev pages 1 退出 0。TS→Python、JS→C#、TS→C#、JS→Python 四组按序，BE28G1R1–BE28G4R1 独立样本，1–20 槽。admin 字段新增、编辑、同版本竞争、单删、两类批删、已用拒删、可见/隐藏与动态编辑，三角色计划页、越权及直达通过。r3/lockphase.py CF723B6CC3（stage0/lock1.out）退出 0，配置竞争、删除与首次引用、同号写、实绩锁等待者分别 2、2、2、1，终态断言通过。Swagger 默认单次请求 swagger5.out 返回 200，DOM 实际按 operations-virtual__item 虚拟化（dom6.out），旧按整组 DOM 筛选会超时，改为沿页面滚动核对公开 ID。首次默认单链启动命令自动审查超时后重试。
- r3/histphase.py 样本 1C6010264F，版本 96/97。stage0/hist1.out 五项模拟各回滚前像相同，五个授权窗口各新连验证原权限，批删拒绝后修订未变，退出 0。r3/bsql.py 首次按未补零槽取值 KeyError，无写入；核 Domain.Slot 使用 D2 后仅重读，stage0/browsersql2.out 四组 A/S 共 8 行任务、edited 备注、alpha、12.34567、时间先后和版本引用各 1 一致。
- Swagger7 真实滚动计数 54/240，登录后因三种鉴权弹窗有多个关闭按钮导致定位失败，未投计划写。swagger8.out 全程依赖 UI 自身文档请求，逐一核 240 operationId、54 组，Try it out 登录、JWT 授权、字段读取、计划 SWAGGER-BE28G2R8 新增和回读、无效优先级 422、清除授权后 401 和匿名 Integration 读取 200 通过。默认链路与并发失败分列，后继清退仍阻断。
- 下一轮四组合全角色只读路由核验按上列 D–J 逐表仅加 S，actions 和 legacy 两种模式，排班开关各一。TS→Python 交互仅专属样本 C/E/G/H/J，原 S 加 scheduling_versions、maintenance_field_definitions、maintenance_type_definitions、acq_plc_source_registry、energy_sampling_groups IU，配置实际行为需再核对。授权与工作进程仅本轮，退出即撤。专属退出验证沿用两端 token_blacklist I 单用例窗口。
- stage0/pure.log 补充从 stage0/src 出发的 dotnet test tests/AIIS.Backend.Tests -c Release --no-build --no-restore --filter 'FullyQualifiedName~WorkflowTests|FullyQualifiedName~FieldTests|FullyQualifiedName~LoggingTests|FullyQualifiedName~InputTests|FullyQualifiedName~StartupAddressTests|FullyQualifiedName~NativeConfigurationTests|FullyQualifiedName~FirstInstallRequiresTwoIndependentInventories' 68/68，exit 0。使用本轮单独 TMPDIR，未执旧端口、Compose 或旧进程脚本。stage0 的空输出、工作目录和脚本清单均暂存本轮，正式验收后按核账回收。
- stage0/expiry1.out 四组 906 秒均回到登录页，auth/me 401、localStorage 清票，停止所属 PID。stage0diag 仅在隔离发布副本加临时异常类和方法名观测（25537D534F，74767/74844，schema_parallel1.out），12 个并发响应中 3 次 503 均为 KeyNotFoundException → Dictionary.get_Item → FoundationContract.Apply → ModuleManifest.Describe，另 1 次 200 内容不一致。该方法解析当前请求的本地契约，按 route、method 查当前生成文档索引。证据能证明该处查找失败，不能据此断言具体库内根因。诊断副本未并入。
- stage0b/ 清退前修复重建。Program.cs 为别名改写后的 /openapi GET 子树使用本宿主单个 SemaphoreSlim；等待接受 RequestAborted，等待成功后才进入 try/finally 并释放，业务路径绕开。stage0b/SHA256 清单 f16580b06f2145b17fb4e67f7de60d5f15ba4dc587f78cae9f893af75cc852be，219/219 与正式树一致，另补可复用 tests/scripts/be028-openapi.cjs（supplement.sha256，f4d29dd6a84c4b0d19544a266ff84f7018280192a725b8416df283061a601ef9）和 CODE_INDEX。空目录同前锁定还原、Release 编译、publish、单测 93/93 与 68/68 均 exit 0。
- CB07446EE4，75674/75729 仅本轮新发布副本。在 schema-expiry.out，8 路并发 36 次交替两个 OpenAPI 入口、可匹配大小写和尾斜线，全部状态 200、182 路径且 JSON 全等。node tests/scripts/be028-openapi.cjs dev 75729（仓库根使用完整路径）再次完整比较 24 次、6 次客户端取消、health 可用，退出 0。stage0b/verified/ 下 PID 双验后 bphase.py 2098E5ECA7、lockphase.py DB0DA95550、histphase.py D9AC363E64 均 exit 0，同前 442+438、2/2/2/1 等待、五项夹具前像恢复。
- 清退前故障与恢复登记。r3/process_checks.py 只在 18128 空闲时使用随机模拟单来源标记和隔离 APPDATA，检查 User、User+Task、User+Task+PlanWorkflow 以及错误组合；无数据库写。r3/fault_cases.py 对本轮印证 UUID 后短暂模拟错误实例、无严格模式、全局 +00:00（仅在没有本轮业务连接时，finally 恢复核对）、撤 web 既有 plan_main SIU、users S、task_field_config_uses I、plan_dispatch_attempts S，逐项 finally 恢复原 grant。结构缺失只用受限可见性。断连仅锁本轮 task_field_config_state 单例，按已知阻塞者、库、表和 web 账号唯一核对实际等待者两次，再由本轮专属管理员定向 KILL CONNECTION。任何不确定结果先回查，不重放。仅 stage0b/injection 临时副本由 r3/build-fault.sh 在核准快照上注入事务提交前、后与成功日志首行 IOException，patch SHA256 6d577f3f9ccdb111521909a4a109b072589a740ec8814ab16b0cb6d0cbafccb3。每种用例独立样本，正式文件无模拟开关。
- C/E/G/H/J 隐藏旧台账及匿名边界复核，沿前表 E/H/J 只读、G 三张台账 SIUD、两配置表 S，旧台账删除仅本轮新行、删除前对端核业务键与 ID。重用已验对应进程和新样本，退出回收。
- stage0b/pages.out、bsql.out、swagger.out 顺序均 exit 0。四组 BE28G1R2 至 BE28G4R2、槽 21–40，8 键对应 id、动态值、时间关系及版本引用 SQL 一致。SWAGGER-BE28G2R9 真浏览器滚动核对 54/240、登录、授权、读写计划、拒绝与匿名回查。alias1.out 928CCF1D15，G 三类台账隐藏方法、对端核 ID 与旧集成路径、C/E/H/J 所选匿名反例两向通过，临时授权已撤。
- 真实 admin 中文 TS→Python C/E/G/H/J。uiCEG1.out BDEB5F89BC，C/E 到排班新版本 5 新增和更新已确认，G 过滤未等查询完成中止。只读核对上次版本 5 键及修改值后，uiCEG2.out 794762B33D 从故障台账续验，等待真实筛选响应后空态正确，校验后取消误定位错误摘要，无提交。uiCEG3.out 7D12D59260 修正定位，三台账浏览、取消和本地校验通过，字段大写首字母被本地拦住，无提交；uiCEG4.out D9B6880BE0 改小写首字母新样本，自字段管理继续至能源配置，exit 0，授权恢复。前面已成功业务写无重发。
- JS→C# D/F/I 中文 706156817B（dfiJSWeb1.out）用户、质量、组、卡片、来源及新增指标成功，编辑指标按钮在 loading 时点击未投 PATCH。metric-ledger1.out 查询不存在的 m.enabled 报 1054，去除该列后只读 metric-ledger2.out 已核 TS→Python 与 JS→C# 两组独立指标外键及组启用状态。dfiJSWeb2.out 既有日志排他打开失败，未启动。改新日志名并等待两个 GET、核精确指标和组、等待 loading 结束，dfiJSWeb3.out（端口进程 86677/86701）仅从该新行未执行的编辑继续，PATCH、槽位、曲线及后续数据页完成，exit 0，授权恢复。当前未覆盖全角色、语言及所有行为。
- r3/scan.py 初查阶段 92 份本轮双端进程日志、1 份 JSONL 5648 行可解析，未检出已知合成密钥、JWT、bcrypt 及所列驱动标记。故障注入后需重扫。
- stage0b/output.sha256（78 件，清单摘要 ec1a40382181826ee2d2f80706ebddda95ab5fb0b47a3f90680fe0b2a0f30efa）通过 r3/output_check.py 文件、引用名称、已知合成密钥和 008/024/共享符号检查。初版曾以 AIIS.Backend.Tests 文本拒绝，查明唯一一处对应项目 InternalsVisibleTo 声明，改核测试程序集本体、依赖名和专属类型。此时 008 与独立认证仍在产物，仅验正式路由不启用匿名入口。TS→C# DFI 中文管理员 55E3BECAE5 及 JS→Python 05F20EA615 退出 0，仍以漂移前冻结输入为准。

### 第二次并行漂移（r3 §2，受影响链路暂停）

- r3/ref.sha256 1234 件重算，保留旧 r3/backend-python、foundation/ui/locked/ts；新七件逐件取公开源码保存 r3/drift2/changes.sha256（清单 SHA256 9b4606fe99fa88e8846cac6bb12f66e913793a814d69c6cb5a18660a8df78bc9），未覆盖并行 ARCH-PW-005 r3 A+B。对方 developer_handoff 不视作终验。以下均相对 platform-world。
- backend-python/app/quality/crud/async_quality.py 的 list_spc_measurements 对 ISO 纯日期上界从 <= 当日零点改为 < 次日，时间戳等保留原分支。app/quality/api/routes.py、services/async_quality.py 均传 endDate，PW175 与 176 共用此查询，C# app/Quality/Spc.cs 当前 <=。暂停该两项语义对齐与页面结论。
- backend-python/app/system/api/routes.py 在父重复 1062、子外键 1452 时回滚后分别 HTTP 409、422。app/system/schemas/system_dict.py 新增 4 个写模型的传入字段校验，文本宽度、可空性和有符号 INT 边界改变，关联 PW217、218、221、222 及对应旧别名。暂停该四项语义对齐；不改并行源，不据此切换基准。
- backend-python/Dockerfile.dockerignore 新排除 dashboard 模拟文件，不走本轮原生入口；common/log.py 调整新目录/文件权限，database/engine.py 增加 hide_parameters，分别影响日志行为与异常参数展示；frontend-typescript/vite.config.ts 仅生产 build 收窄 envPrefix，dev 路径不变，须复验构建。冻结后端和前端的先前运行证据不直接证明以上新实现。迁移版本和上述授权目标未变。
- PM 复核 ARCH-PW-005 r3 并行改动为已有合同实现缺陷修正，沿用 r3 §2，不改公共合同，不越 Python 写面。按正式树再取同集合 1234 件，r3/current/ref.sha256 SHA256 af140da8307f52099cd56cb2b5db8119729063120356b04e8c29430be43a988c。REF028=current 指向 r3/current/backend-python，本轮隔离 uv 锁环境导入主模块与 main.app.openapi() 成功，182 路径和逐操作、schema 与旧冻结相同；运行边界须另证。新 TS 隔离副本 r3/drift2/ts 使用本轮独立离线 pnpm store，--frozen-lockfile --offline --trust-lockfile --ignore-scripts、pnpm exec vue-tsc --noEmit 通过。首次 pnpm build 缺 VITE_SUPERVISOR_PAGE_ACCESS_JSON 提前拒绝，补 supervisor/operator 各仅 plan.list 及排班开关后成功，仅大块提示。
- JS→C# C/E/G/H/J 中文管理员，cegJSWeb1.out B7CD3DB80B 共享字段本地筛选无 GET，误等远端请求超时，无写。cegJSWeb2.out 70284213C1，按是否实际远端筛选分开，新样本跑到能源配置退出 0。TS→C# 55E3BECAE5、JS→Python 05F20EA615 的 D/F/I 动作回查待对照 SQL；原冻结上的 SPC 结果不替代后续新冻结。

### r3 清退前复测续记（仍为 implementation_in_progress）

- stage0b 返工历史。schema-expiry.out 四组合 906 秒到期、401 回登录成功。r3/step.sh 首次 Bash 空参数提前失败，修正后 process/session/legacyB/deniedB 的 -2.out 退出 0，覆盖 15 个进程情形、刷新、双向错票、各两次撤销和拒绝、两模式各 57+57 请求。mismatch/fault/strict/timezone/before/after/audit 的 -3.out 均退出 0。F36B89F4AE 仅断开核准等待者 3833，KILL 和 PRIV 两样本计划及引用均 0，用户、计划、字段引用、派工权限及严格模式、时区复位。私有注入的 FAULTBEFORE86BF2714EC 503 未知、计划及引用 0，FAULTAFTER5425B8F678 503 未知、均 1，FAULTAUDIT59B4B59683 200、均 1。该阶段旧证据不代替 stage0d。
- PW-005 新冻结。Python B989E40AF0 六组日期边界后 bad 触发 MySQL 严格模式 1525，私有 Python 日志含 SQL 文本、参数被隐藏。174BE02C2F 正常分支 48 项通过；stage0c E99DF1116F 两端仅归一四次独立样本键后 48 项相等。B76D0D212E bad 分支 Python 500、C# 503。stage0d 定向修正 app/Quality/Spc.cs、app/System/{DataEndpoints,DictionaryData,DictionaryInput}.cs、tests/AIIS.Backend.Tests/Foundation/DictionaryAndSpcTests.cs，仅在 SPC 读取映射 1525。800EF7418C data/stats 两端固定脱敏 500 一致。8513895DFB 脚本局部变量未绑定于写前失败，修脚本后 FCFF74B46A 新样本 48/48，含字典别名、输入、409/422 和日期。
- stage0d/zspc-current.out UTC 中文和上海英文，四版组合 8 次 2026-12-23 日期选择、显示、下载 CSV 均含当日两点，均值 5.2778。uedit-current2.out 按既有样本 6C6DC4B8C3、706156817B、55E3BECAE5、05F20EA615 精确核键和 ID 后各单 POST，再刷新读回。ui-ledger-DFI.out 四样本每组九表持久及编辑标记核对。CEGHJ 首次回查来源 bytes 比较失败，按 UTF-8 严格解码后 ui-ledger-CEGHJ.out 两组合共 10 条逐项通过。临时授权已回收。
- stage0d/SHA256 摘要 34a4c14f2d47be6182db357b439e267dceb3efad94ad73172235050d24e4dac9，正式树 222 件核对。Release 空目录锁定还原、编译和 publish 成功，unit.log 105/105、pure.log 68/68。r3/output_check.py stage0d 核 78 文件、程序集和排除项，输出摘要 9a8355acbdf4ec7b49a59429bb1f4511c8c203ac65a63502c69b2804feac6c07。r3/build-fault.sh 私有注入 patch 摘要 6d577f3f9ccdb111521909a4a109b072589a740ec8814ab16b0cb6d0cbafccb3，独立编译通过。后续沿用前述故障窗口及应用最小权限，只用新样本。
- REF028=current，BE028_STAGE=stage0d，r3/ab.py schema_parallel expiry 已验 182 路径、并发文档 36 次零错，四组合会话等待中。r3/stage_scripts.py 复核 3029、3078 及库身份。bphase.py 7C1BFC2105 动作权限和 B 442+438、回读总数 16、分页及保护断言通过。lockphase.py 初选 65–66 已占用，C194EF6280 写前被拒。只查各 scope 独立槽位，改用空闲 63–64。lockphase.py 1 样本 0048149066 真实等待 2/2/2/1，histphase.py 1 样本 604B40C951 历史、回查和复位通过。尚未开始退出 008。
- 本步及后续同一回归脚本仅在 session 窗口沿用 PW239/240 各应用 users 增量 I/U（基础 S），PW234 token_blacklist 增量 I。两端各自创建一位独立合成主管，对端登录，原端降为操作员及停用，核错端、422→403→401 和退出后计划拒绝。限定独立合成键，不改三位基础样本。逐项 finally 撤回和新连接复核。四组合各语言新增样本 UI 交互继续用前述目标单端 x/u 权限，先核 PID 和库身份，再按权限执行，串行复位。
- stage0d/pages.out 四组合各 admin、supervisor、operator，BE28G1R3–BE28G4R3、槽 41–60。bsql.out 8 个新建后编辑的任务号与 SQL 动态字段、使用记录吻合。swagger.out 54 组、240 操作，Try it out 登录和授权、字段、SWAGGER-BE28G2R10 单端新建与回读、422、清票和匿名均通过。三个脚本均 exit 0。正式并发脚本首次从隔离源码根执行因非仓根在 PID 校验前拒绝。正式仓根 node platform-world/backend-csharp/tests/scripts/be028-openapi.cjs dev 3078 再验 24 文档、6 取消、54/240 通过。
- r3/scan.py 132 份进程日志、C# JSONL 7571 行未检出合成口令、密钥、JWT、哈希。全量严格驱动文本筛查有差异，定位到原 Python 控制台 18028-B76D0D212E、B989E40AF0、800EF7418C 的 SPC 无效日期，记录驱动异常及 SQL 模板，参数已隐藏。C# 无此输出。probe005_bad2.py 对两端 data/stats 四个 500 的完整字段、固定中文 message/detail、timestamp、code 均有断言，对外未泄露 SQL。未改越出 §8/9 范围的 Python 日志。私有日志留本轮核查，终验后定向回收。
- stage0d/*-x.out 补 C/E/G/H/J 管理员页面交互。TS→C# 中文 1A28FA512D、JS→Python 中文 28993A1749，四组合英文 63C6E7789F、ACA7A797EA、CE2EA79280、FD4C001892。逐组独立样本和浏览器上下文，单目标 Vite，按 x 权限增量核对后回收，六次均 exit 0。r3/current_ledger.py 逐表临时 SELECT 按键核排班版本、维保字段、维保类型、采集来源、能源采样组，x-ledger.out 30/30 一致，已复核 fixture 授权。此处仅证明运行日志中发生的动作，未替代完整角色或其他批次。
- stage0d 清退前门槛自检。schema-expiry.out 四组 906s 后 me 401、清票回登录，exit 0。tests/AIIS.Backend.AuthHost 锁定还原 Release 编译，r3/host023.py 静态提取 auth-check.mjs 无库部分，仅 18128 并校验 PID，node ../023.mjs dev 过 5 负配置、两模式四组、签名、注销、重放及跨用户拒绝。VSTest Release 筛选 HealthyProcessDoesNotGuaranteeLogin 单项（TestServer 失败替身，health 200、登录 503，不连库）、旧 008 仅 TestServer 入口筛选 EnabledRoutesAndStrictFailuresDoNotNeedDatabase、BothRoutesDescribeTheSameAnonymousOperations、UnsupportedMediaHasUnifiedEnvelopeWithoutChangingRouting 3/3 通过，未启旧库或旧端口。
- r3/step.sh process legacyB deniedB mismatch fault strict timezone before after audit session（ROUND028=1）全 exit 0。15 进程、legacy 和 denied 各 57+57、目标错误、权限失败、锁等待中仅终止本轮专属连接 4816、严格模式、时区恢复成功。PRIV/KILL 9AB3D5E6A2 计划及引用均 0。私有注入 BEFORE86746EF72B，AFTERC0FC3C1CE1，AUDITEABB29375A 分别 503/503/200、计划及引用各 0/1/1，字段槽 14–16 版本 254/255/256。未注入发布副本双向再读本轮及 stage0b 六键与 SQL 一致。跨端刷新拒绝、各端退出追加 2 并拒绝计划/字段、原端降权和停用后对端旧票 422→403→401（S02891FFF5F3B5、S0287508812311），均通过且增量授权回收。正式树 222 文件与 current/ref 基线复核一致。按 §4 仅开始 008，024 仍保留。

### r3 §4 仅退出 008 的中间快照

- 保存 stage0d/src，r3/exit008.py 按前像一致性在本轮候选移除 30 件，保留 Workflow、ExactDecimal、ApiResponse、独立 024。stage1-failed-build 首次 CS0117 为旧 StartupAddressTests 仍引用 ValidateNative，改为使用实际 UserStartup.RejectAnonymousPlan 验空、非法和 true，保留 false 兼容。端口断言按共享目标精确匹配、拒绝重复/省略/歧义，保留公共小数和时间。stage1 全新 192 文件 SHA256 清单 4f217a3e906c7897213528bcfe5eed3698f4fcf7d070bfe3dd17ad6942e3c80c，空输出 locked restore、Release build、publish、unit.log 105/105、pure.log 64/64、023 独立宿主构建及 024 TestServer 故障单项通过。产物 77 件 8eeb449772cc27bd31c2a1a2e47c42fd0596ec619b54069302946b5d29abd9c4 无旧 Plan 类型、资源和卫星文件，024 存在。保留质量 SPC 的独立 coil_no，按 plans.coil_no 和旧实体/契约区分。
- D90CC475A1，21947/21990，182 路径，36 次并发与 24+6 独立文档脚本再过。205A365891 双向 B 442+438、68928F26BF 竞争 2/2/2/1、D4ECAE821D 历史夹具均通过。排序全量核对的两个查询显式 pageSize=100，分页用例仍每页 2。浏览器计划永久字段使用独立槽，已删除未引用的临时字段仅以新名称再次验证单删与批删。
- 后续页面深度动作只用单端应用账号和独立新键，PW148–153 performance_main 追加 IU、原 plan_main SIU 及既有任务配置授权，PW091–101、105–125 三日志表 SIUD、两定义表 S，排班六表 S 和 scheduling_teams 追加 I（先复核锁所需 U），合成记录仅本轮新建、按 ID 和业务键回查与改删。结束撤增量，核原授权。
- stage1/pages.out 四组计划通过、bsql.out 8 键，swagger.out SWAGGER-BE28G2R11 54/240 及实际授权写和回查成功。023 宿主构建、024 503 单测通过。管理员 D/F/I 英文四组合 7131879678、D5F03A380E、10552A62C4、769665A0FB 均完成，dfi-ledger.out 每组 9 表核对（含质量编辑）通过。上述为中间记录，不能代替修正版复测。
- **§6 发现 G 缺陷，停止后续写入，未退出 024。** stage1/ts-py-zh-z.out B4A375B420 实绩编辑、故障/维保/停机三台账新建改删、排班团队回查完成。js-web-zh-z.out D347D2F6FF 完成实绩和故障后，维保新增未填周期，POST logs 返回 503。未重发。两样本按任务号查实绩各一条已改备注且无同号计划，三类台账各 0，团队各 1/0，授权恢复。另对同表同连接策略仅以不存在类型代码执行 SELECT ... FOR UPDATE 并回滚，S 与 S/U 均成功，随即收回。定位 RecordService.Output 直接索引可能缺失的 lastDate/cycleDays，而预期为空、pending。保留 stage1 完整故障前像和日志，正式代码仍为 stage0d，008 退出后文档候选已在正式树，待修复后归并。仅取新独立样本，不补写。
- PM 复核此次 G 为 r3 实现缺陷。按 §4 以 stage0d 重新取前像，只改变 app/Maintenance/RecordService.cs 和 tests/AIIS.Backend.Tests/Maintenance/RecordTests.cs，缺省属性从已补空的 result 取，保留明确值与协议。Development 无库先复现 KeyNotFoundException（1 失败 4 通过），补省略任意一项/两项、显式空及完整输入后 5/5。stage0e/SHA256 1eae96c9c09972fefe1e3071d569f8d2d08d34ab9796763cfd8d48d9637c1596，独立 locked restore、Release build 和 publish 成功，78 件输出 d765322f2ca9ab5704c330402b7176ef22c751c01f805d45d4a360907367d060，VSTest 106/106、68/68、008 隔离 TestServer 3/3、024 故障 1/1，023 编译与独立私有注入构建通过。
- 使用原 DEV 轮，不复用失败数据。按当前定义和 task_field_config_uses 历史版本查重，R5/R6/R7 计划竞争槽分别 69/70、76/77、78/84，历史槽 69/70、73/74、79/84 均未写过。R5 计划四组永久字段 93/95/97/99，隐藏槽 94/96/98/100。R6、R7 使用旧临时批删字段已释放、无任何历史业务引用且当前定义空的槽，各用全新独立名称，R6 2/7/12/17、隐藏 3/8/13/18，R7 22/27/32/37、隐藏 23/28/33/38；另有对应临时删除字段。保留失败 stage1 另存 stage1-G-failed，008 差异仅在 stage0e 门槛后叠加。授权策略和故障窗口同前。
- stage1-G-failed 原真实到期四组 906 秒已结束，未以旧结果充当新候选。stage0e 50DB136729，35359/35410，B 9832574D05 双端 442+438、0A50753A87 锁等待 2/2/2/1、F909105EF7 历史和文档 36 + 24/6 均通过。中英文四组深度 UI 全部复测通过，各单端新样本 39E09EF6BC、19521DBA5E、497C39BCD5、F8D00C0918、D6DF66DEF0、AFAB2D40E7、15F4EF8437、0B9AD7E0A4。stage0e/*-z.out、deep-ledger.out 实绩备注且无计划，三台账保存、回查、更新、回查、仅删新行后各 0，团队 active，8/8。后续 G 周期边界只临时授予应用 maintenance_logs SI、maintenance_field_definitions/maintenance_type_definitions S，夹具对 maintenance_logs S，原样复核并撤回。
- E/J 深度配置按上述授权清单仅单应用增量，排班六表与能源表计、采样组、指标、曲线、写来源 S，scheduling_fields、energy_meters、energy_write_sources 追加 IU。合成新键 ux + 十位 HEX + F/M/S。来源禁用后仅软删该新键。夹具对三表仅 S 回查，均需还原。
- stage0e/pages.out 计划四组、8 键 bsql、SWAGGER-BE28G2R12 通过。G 补充 FBF5CC6C03 两端各单次提交均省略、仅日期、仅周期、显式空和完整，10 例均经对端读取及 SQL 核账，pending/overdue 符合预期，应用和夹具授权复位。
- **PW041 问题单独停判。** stage0e/ts-py-zh-v.out，C8C30A64C7 排班字段和能源表计更新符合 SQL。能源来源登记遗漏 energy_ingest_receipts 的来源碰撞查询 SELECT，原 Python 页面一笔 503，先停写，按键 uxC8C30A64C7S 两次新连接只读核实一行已启用未删，保留不重发。stage0e/order/order.py 使用冻结 main.app、无库 ASGI、禁止套接字外连、替身 session 和合成 DBAPIError，实际 503 equipment_observation.not_ready，enter/add/flush/receipt-select-failure/dependency-commit/close/exit。服务 commit 未达，路由已转响应，get_db 认为正常结束。对应 app/equipment_observation/services/energy_write_sources.py:38–48、api/routes.py:75–89、database/session_async.py:35–41。对照设备来源 services/write_sources.py:88–104 显式捕获并回滚。
- 已报主会话与 PM。§5 仅以独立合成键在 C# 单端模拟同样 PW041 缺权，应用只增 energy_write_sources SI，独立夹具 S 核前后行数，无补写。正常权限对照使用分别新样本，另加 energy_ingest_receipts 的 SELECT(id,producer_id,target) 仅核先决身份。仅限本轮专属实例，两端逐次复位。未改 Python。
- stage0e/missing041.out，PW041 独立新键 P041E3BF3736EF54 预查无行，C# 缺查询权时 503 equipment_observation.not_ready，夹具 SQL 0。normal041.out 仅增三列 SELECT 且先验实际可见性，Python P0418F2E8435BE70、C# P0417379FB7AA795 各 200 和一条已启用未删。read041.out 再经两端各增 energy_write_sources S 访问 PW028 列表 200，原 Python 异常键仍见、C# 异常键两端都不见，成功两键均可见，夹具三行 created_at=updated_at，已撤销全部增量并核原授权。PW041 是否整改等 Owner 精确批准。保留失败键与原源码，不重发、不补写。
- 独立复核 PW031 仅旧 profile 表计首次编辑的种子分支。stage0e/order/meter.py 人工替身强制成功 seed 后的 SELECT 抛 DBAPIError，ASGI 503、调用 dependency-commit。此为模拟，未写库、未实证正常 SIU 权限可达，不作为实际故障。其余 equipment/energy registered_ingest 写后异常有 rollback，组及曲线 create 的 flush 之后无同类读取。保持 §10 未批写面不动。新 PW-005 owner_accepted 后重核 r3/current/ref.sha256 1234 文件无漂移。
- 暂停 PW041 后仅 E/J 排班字段及表计中英文 8 组合新样本，stage0e/*-t.out，A8FED8D075、474E139328、E60D7E06DB、426D9AD4C9、D456C75470、D590C5F445、9F033FDDDD、2F3EDC12C3。t-ledger.out 16 条各一行且更新值完全符合，结束复核原授权。未访问来源写路径。
- stage0e §4.1/4.4 重验通过。四组 906 秒真实到期、独立 023 认证矩阵、15 进程、legacy/denied 每组各 57+57、mismatch 拒绝，FBDABFF9E2 权限及专属等待连接 5999 断开均 0 残留，strict/timezone 复位。BEFORE7447A987B0 / AFTERA6830E8820 / AUDITDEF4210B1E 计划和引用 0/1/1，字段槽 18/19/20 与版本 409/410/411，未注入发布副本双向回查通过。S028CC208882C3、S0286091698C07 两向降权和禁用 422→403→401，退出/刷新和撤销到账、权限还原通过。stage0e/023.out、*-1.out 退出 0。此门槛只证 §4，PW041 的异常原子性单独待审。开始仅叠加 008 差异。
- 008 清退恢复点（未整合）。stage1-G-failed 保留原失败证据。以 stage0e 为基底逐件核对旧 30 删除、8 修改后重建 stage1/src，192 件 SHA256 清单摘要 0ea435a094afb98619f8a2336af749e3981463d9198cf2d239e518e08a0af17e，锁定还原、Release 编译及发布至私有目录，未启动。PW041 故障仍待决，暂缓 008 正式清退，未动 024。
- 协作者提前写入的 008 双语 README 和 CODE_INDEX 清退段已按 dev/manifest 与 src 冻结前像恢复，保留前置未提交内容及 028 新索引。stage1/docs/008.patch 摘要 e69cc5d2c01b64de1fe5e3fc392d9e7352a4eaba2cf6c4e0d3792f14a0c102ef，git apply --check 与三文档 git diff --check 退出 0，仅在该阶段验过后考虑应用。
- stage0e actions 开排班三角色中英文菜单、直达、刷新只读组 204EF0DE10 正在执行，r3/grants.py roles，首组 TS/Python 退出 0，其他组合未判定。输出 foundation/r3/roles-204EF0DE10-*，不包含已暂停写操作。
- stage0e 再核。分别在正式 backend-csharp、stage0e/src 对 stage0e/SHA256、stage0e/publish 对 output.sha256 执行 shasum -a256 -c，222/222、222/222、78/78，退出 0，结果 tree-current-check、tree-src-check、tree-out-check。源清单 1eae96c9c09972fefe1e3071d569f8d2d08d34ab9796763cfd8d48d9637c1596，三项 csproj、对应三份锁、Directory.Packages.props、NuGet.Config、global.json 均在内。产物清单 d765322f2ca9ab5704c330402b7176ef22c751c01f805d45d4a360907367d060；当前 r3/current/ref.sha256 为 af140da8307f52099cd56cb2b5db8119729063120356b04e8c29430be43a988c。PW-005 已验收后复核 1234 件未漂移，未将其验收扩大至本单。
- 204EF0DE10 actions 开排班四组合三角色双语各 530 行，四次退出 0，py/web restored。登录 6、菜单集合 6、菜单点击 124、直达 270、刷新 124。r3/rolecheck.py 与 roledirect.py 对照（stage0e/{rolecompare,directcompare}.out），均无角色、菜单集合、路由、接口状态或错误提示失败，直达/刷新/登录的按钮、行数、权限、请求集合一致。菜单点击后部分 SPA 表格和控件仍在加载，例主管中文 monitor/temperature 点击时 TS/PY 尚无 API 事件、沿用 20 行，直达刷新均正确 0 行。该部分不作控件完成结论，后续加等待复测。
- 深度交互只读增补，stage0e/depth-ac-{1..4}.out。A798BE8C82 用户空筛选及 SPC 下拉断言失败，等待空列表渲染并点选择器后，E2D9C677DF 两语言主管/操作员各 12/1 个 CEGHJ 适用页及 DFI 查询过，管理员质量空新增后的关闭超时。错误摘要中的定位按钮也在 footer 内，排除该按钮再测 56B2E2F08C，管理员进入设备配置页，翻页 DOM 行数断言失败。该表未给每个 tr 设置 data-row-key，按真实 ant-table-row 计数。5CDC93E906 管理员中文 TS/Python 单组配置页增补 52 条退出 0。前三批浏览器失败退出 2 均保留，四批 py/web 临时授权均已恢复。以上均为脚本适配，未调整正式页面及 API。四组合仍待完整验证。

## r4 接续实施

- r4 批准版 SHA256 581248fa889102e1df6b34e8109106bb8e9e88dad4abf7b321b973e544034fb5，已核 §10 原话及 §1–9 延续范围，r3 证据均保留。仅新增 Python create 历史查询失败 rollback 和直接单测。原失败键 uxC8C30A64C7S 禁改、删、重发、上报及换端。stage1 仍隔离，未清退 008、024。
- 043B40C29D 配置表选择器未兼容质量表，浏览器失败，授权已恢复。按 data-row-key 与真实 ant-table-row 两类行计数后，74AF668B62 TS→Python、JS→C# 各 778 行三角色中英退出 0，后两组合继续。该组无 PW041 业务写。
- r4 预登记。§10.3 PW028、041 双端最小 energy_write_sources S/I，035、022 变更另 U。首次故障明确无 energy_ingest_receipts SELECT，正常只加 SELECT(id,producer_id,target)，PW042 加 energy_meters/energy_metric_configs S。能源来源页面初始加载另需 energy_sampling_groups、energy_curve_group_configs S。四组双语管理员分别独立建立新来源、编辑、停用及软删，禁止对已有行操作。每阶段核归属、授权、finally 撤回并以新连接复核。独立 fixture 仅按键及存储身份 SELECT energy_write_sources、energy_ingest_receipts；经 PM 澄清 §5 允许在两个全新历史身份、来源含软删及回执均未占用时，仅 fixture 临时 INSERT(target,producer_id,event_id,request_digest,outcome) 于 energy_ingest_receipts，每端一个合成回执，准备后撤回再测。禁覆盖、更新、删除或真实采样。原失败键不进入请求。
- 74AF668B62 四组合各 778 行，r3/depthcheck.py 确认每组双语管理员、主管、操作员在 CEGHJ 适用页分别 38、24、2 次完成，另含 DFI 匿名入口、真实动态 ID、空筛选、分页、配置控件、切换刷新、取消。全部退出 0，py/web restored。stage0e/depthcompare.out 仅见实时采集刷新中异步行数有差异，未据此判定完整等价，最终快照须等待实际响应和渲染复核。
- r4 旧版 r3/current 原样封存至 r3/pre-r4，1234 件按原摘要复核，r4/ref.sha256 新基准 1235 件摘要 78458a89371cba2bb929af32ef4f7c264cf84223cee1af2d60b6addf7b79f9a7。r4/backend-python 与工作副本 r3/current/backend-python diff -qr 退出 0。performance/pw041-{before,after}.log 的 uv run --offline --locked --no-sync python -B -m unittest tests.test_be028_energy_write_source_rollback 修前失败（未 rollback）、修后通过。集成重测 unittest discover('tests') 误将 tests/app 遮蔽 app，改为按模块加载，r4/direct2.log 1/1 通过。核原异常对象、add→flush→execute→rollback 次序及无 commit。仅限 create 历史身份 execute 异常，保持 api/routes.py 的 503 翻译与 database/session_async.py 成功退出逻辑。r4/contract.py 实载 main.app，修前后 OpenAPI JSON 解析后完全一致，240/54/51、隐藏 41，0 缺失、重复或差异。
- r3/ab041.py pw041、PHASES028='missing normal duplicate history disable enable delete'，r4/pw041-api1.out，样本 02664139B6，原生端口 18028、18128。P041+样本+端口+M/N/H 各自独立。写端仅本步 I 或 U 与 S，读端 S，正常登记及冲突才给写端回执三列 S。14 次单向阶段均完成，28 次 PW041 与 PW042 成对核验。缺列权限双方 503 equipment_observation.not_ready，双端 PW028 未显示，独立 SQL 来源与回执 0/0。正常来源 1/0，重复键 409 保持不变；历史身份夹具逐次经 0/0、准备 0/1、撤 INSERT 后 409 仍 0/1，逐列比对回执不变。两端新正常键分别禁用、启用、软删，对端查指标按状态 200 或 403 source_not_enabled，删除后均一行禁用有删除时间、无回执。逐阶段与夹具 finally 撤回临时权限，重新连接复核原授权通过。无采样和旧键重发。
- r4/pw041-ui1.out 用 PHASES028=ui 启真实服务和隔离 Vite，TS/Python 757028D338、0B889C95D7，JS/C# 9B67447441、476A076A27，TS/C# CE3EB133B0、4FEB978E73，JS/Python BCBB14F66F、312AD6D7FF，均中文及英文各一次。PW041 创建→编辑与回查→停用→软删、刷新列表不可见，各有独立 SQL 唯一一行，编辑名、存储身份、禁用和删除状态符合，0 回执，八次恢复权限，退出 0。按旧 1234 件和两件获批差异核后整合正式 Python，r4/ref.sha256 的 1235 件全部匹配，git diff --check 通过。
- §10.3 第 3 项复核。r4/tree-check 222、out-check 78 全部仍匹配 stage0e 同一 SHA256、output.sha256，无 C# 或构建输入差异。仅 energy_write_sources.create 的历史查询异常处理及一个测试改变。stage0e/restore.log、build.log、publish.log、unit.log 106、pure.log 68、auth503.log 1、008-local.log 3、authhost 与 023 进程全为独立 C# 或测试宿主；process、schema-expiry、mismatch、session 验证启动、文档、令牌及 906 秒到期，未调用来源登记。bphase、lockphase、histphase、legacyB、deniedB、fault、strict、timezone、before、after、audit、bsql、四组计划页面、Swagger 仅涉及身份、Task、Plan、只读实绩保护与文档。G 缺省回归只写保养。以上均未进入 PW041，沿用同一 stage0e 已过 §4.1/4.4 的逐项结果；受影响链路按上两条重验。无沿用 stage0d 或失败 stage1。进入隔离 stage1 §4.2 重新空输出核验，暂未正式清退。
- stage1 清退 008 复测，保留 stage1-pre-r4，重新取 192 件源清单 0ea435a094afb98619f8a2336af749e3981463d9198cf2d239e518e08a0af17e 到新空输出，r3/integrate.py stage1 的 38 项与原清退清单 cmp 一致。dotnet restore tests/AIIS.Backend.Tests --locked-mode 用两私有包源 -p:NuGetAudit=false，dotnet build -c Release --no-restore、dotnet publish AIIS.Backend.Api.csproj -c Release --no-restore 均成功，编译 0 警告错误。单元筛选 106、纯回归 64、登录故障 1 过，023 宿主及隔离故障副本已重建。r3/output_check.py stage1 查 77 件摘要 6001c7069a398579bb6ae5d96eb92ddd1bb6c68553e4da4d746edf2317d84867，无 008 符号及夹具，024 仍在。
- stage1 r3/ab.py schema_parallel expiry，18028 PID 82301 与 18128 PID 82358，36 并发无错误，24 文档与 6 取消，B 442/438，9A5472BD56 锁 2/2/2/1，历史通过。be028-browser.cjs dev pages 6 四组均通过及 bsql 独立回查，swagger 13 SWAGGER-BE28G2R13 通过。optional.out 2C2CA82384 十项双向 G 缺省、单日期、单周期、空及显式全通过。中英四组 *-z.out，6B4AF7E207、809C41A12C、928CCBC35C、D7F6D73DE7、03E5D5493E、BB9BFE663E、F59B307857、78F89376AC，逐组撤权，r3/deepledger.py stage1 8 核 C 修改备注且无误补计划、E 班组启用、G 三台账修改删除后零残留。实到期、进程与故障等尚待，未整合。
- stage1 仅刷新采集最新数据页面静稳补测。临时对应端 SELECT acq_plc_source_registry、acq_plc_facts_history、acq_plc_facts_latest，核 options 实际读三表、latest/browse 读来源与最新；按先前分组核验、撤权，不登记来源、不访问 PLC。
- stage1/realtime.out 等待 latest/browse 的 200 与 DOM 稳定后，四组合中文英文、管理员主管共 16 进入、16 手动刷新，32/32 响应和行数均为 4，未再出现差异。源码 realtime/index.vue 在加载初期先清空 rows，证实原瞬态计数不能作为最终画面。四次已恢复授权。
- stage1 登出边界补测预登记。仅 py 端临时 INSERT token_blacklist，TS 管理员只登出本次新登录，先取消后实际提交，已撤销浏览器状态仅内存使用，逐页新建独立上下文重访，检查 401 和清状态，严禁修改其他票据。
- F2FF77CE8E TS/Python 中文管理员真实登出成功，38 个已启用画面全部 /auth/me 401 回登录，授权已恢复。同条件按 JS/C#、TS/C#、JS/Python 顺序补测，各组合仅对应端 token_blacklist INSERT，一次独立登录退出，逐次撤权。
- JS/C# 补测 18EB15739D 取消后实际退出 503，浏览器退出 2，授权已撤。r3/ab.py:36 仅 session 启动 AllowLogoutInsert，当前 expiry 进程 false，SharedAccounts.Revoke 在 SQL 前拒绝，非会话失效成功。独立 fixture 核 created_at 秒窗 1798003983..1798004002 新增 0，未重发或换端。复测改用独立登录退出进程，须在其启用时另验。
- 该核账误用 ledger.read 临时增量助手处理 fixture 已有 token_blacklist S，重复 GRANT 后 finally REVOKE 误撤原授权，原样比对报错即时停止。依据上文初始权限表及 r3/accounts.py，核 UUID、来源与缺项后仅恢复 be028_dev_fixture@172.25.0.1 的该表 SELECT，新连接 SHOW GRANTS 16 项，与撤后集合差严格只有此项；复查上述时间窗仍 0。未改应用或他人授权。r3/ledger.py 在 GRANT 前新增已授权表拒绝，避免再误撤。保留失败及修复事实，未将额外失效页计入 §4 成功。
- stage1 §4.2 收口。四组 expired login verified，023 独立宿主签名、跨账号和重放通过，15 进程、legacyB/deniedB 各 57+57，mismatch 拒绝，故障 FAULTKILLDA667680B6 0 行、strict 与 timezone 已恢复，BEFORE111231B92F 0、AFTERFDD9ECE9D8 1、AUDITC4E724035A 1 且正式程序集回查；session 退出 0，授权已恢复。0E9C661C6C 用新账号会话和已启用 AllowLogoutInsert 的专属启动重测 JS/C# 38/38 已撤票均 401 回登录，恢复 web 权限。整合 stage1/apply 38 项与 docs/008.patch、正式树 192 件 shasum -c 通过和 git diff --check 通过。stage1/src 与 stage1-pre-r4 及前像保留，开始 work2 退出 024。已通知文档负责人仅备候选。
- stage2/src 新空目录退 024，仅删 Infrastructure/Persistence/AuthDatabase.cs、Maintenance/Auth/{001.sql,AuthMaintenance.cs}、app/User/PersistentAccounts.cs、tests/scripts/persistent-auth-check.mjs。改 API csproj、Configuration/UserStartup.cs、Program.cs、appsettings.json、PersistentTests.cs 及 auth-check.mjs。保留共享模式独立秘密校验及显式拒绝旧签名和库键。正式注册缺共享目标拒绝；023 仅测试宿主。187 件摘要 d6735ee9a6a34dd699b4cecd62a41ed8799cb93127115305e6ffb6b91ab8a64c。空输出同 stage1 锁定还原和 Release 构建 0 警告错误，应用输出 77 件 781110a87cdc2bb3d12d6e38d145f3919a5a3b5f544298def861a33c1493239a，无 008/024 残留。单元 106、纯回归 63、新增缺共享配置不回落 1、健康但登录故障 1 均过。auth-schema check/apply 001、auth-admin init、auth-revocations prune、附前置参数的旧命令均返回 1、无控制台输出。stage2 18028/698、18128/747，36 并发，文档 24+6 取消，B 442/438、5AF3833E6C 锁 2/2/2/1 及历史过。
- stage2 实到期等待期间，计划页结束后串行按前述逐批最小应用与夹具授权复验无关分组。stage2/verified 下将 r3/grants.py 对应批次接至已验证 PID、实例、回环与发布根的两个本轮进程，逐批核账撤权，不与 B 的写断言混用，不重放。开关、H 凭据或 L 维护等需专属进程的批次仍分开。
- stage2 四组合计划页 7 和 Swagger SWAGGER-BE28G2R14 及独立 SQL 回查通过。stage2/verified/round.sh 首次 C 3B1A706ED9 客户端缺内存凭据句柄，未登录即中止，已撤权；改为从本轮专属登录夹具初始化后换新样本。C 7DEF38C76E、D 13BB1ACB8A、E BC81089BBA、F A920C30C5B、G F252F0B20D、I 4941EBFBE5、J 6763C48F5D，逐批 full-*-ledger.out 两方向均符合。K C61041C7AE 回查、dcross 33E1FB6744、fcross C5B44CDD6B、icross 8FEB1B1717、bounds 27A3E2AB0D、negdfi C99CB4103A、w 215531DB91、zbad C1F28640B4 退出 0；无效日期两端 data/stats 脱敏 500。待 H、L 与补单项。
- 三份无密源码重建输入见 dev/r4/rebuild，索引 r4/rebuild.sha256 摘要 56aa81d04285ed4974bbf3f7255289e0832147439d071449264dbab278b586c8。已在 DEV source-only 复制 stage2 后用 GIT_CEILING_DIRECTORIES 指向任务 DEV 根，git apply --no-index -p2 --check 然后应用 stage2-stage1.patch，再应用 stage1-stage0e.patch，逐步 shasum -a256 -c 及 diff -qr 匹配 192、222 项。初次未设 ceiling 时 git 将子目录外补丁跳过，摘要比对拦截，故重建脚本显式设置。仅在正式交接后由 Verification 独立审阅运行 dev/r4/rebuild_qa.py ARCH-BE-028 r4 qa-source-only，脚本摘要 0cae8f638a53d8b69f1b38f96129da5c9ae3161016cf877d73d3ad6b98810b5f。该入口只从已交付正式树取公开源码和两份恢复差异，目标必须是由 QA 自建的 .local/ARCH-BE-028/qa 下全新 source-only 子目录，无参数仅帮助。DEV 未操作 QA 环境。重建后按 stage0e→stage1→stage2 顺序独立空输出重建、实测，不能使用 DEV 构建产物、数据、账号或验收结果。环境准备另参考 dev/foundation/r4/qa-guide.md。
- stage2/verified/checkall.sh 退出 0，deep-ledger.out 四组合双语 8 组实绩编辑、无补计划、班组与台账 SQL 全过；bounds-ledger.out 使用 27A3E2AB0D，两方向各 5 批核账。DF03092679 验 G 日期周期组合共 10 组，F5FD22728F 验 18 个台账隐藏入口及 CEGHJ 对外边界。C37896298E 用 r4 当前 OpenAPI 对 180 个有安全要求的操作逐项无票和无效票比对，360 对中 358 对 401、2 对 422，状态、适用详情、错误码、挑战头均相同。逐批及最终授权均复核。
- stage2 §4.3、§4.4 完成。906 秒实际等待后四组过，023 独立宿主、r3/formal.py 对 tests/scripts/auth-check.mjs formal dev 合成隔离 User Secrets 的正式 Release 无库入口、15 项进程均过。legacy 与拒绝各 57+57、mismatch、FAULTKILL71C7820CCA 0、strict、timezone、BEFORE497230C93D 0、AFTERA7C6D71766 1、AUDITAEAFBC30F1 1，正式程序回查、session 通过，两端撤权。r3/integrate.py stage2 apply，5 删除 6 修改，正式树 187/187、git diff --check 成功。13 件双语运行入口与索引含 CODE_INDEX 已整合，performance/docs024/before.sha256 清单摘要 837dd2f514c220f4506dcf75c25e6b4f1c202bb46905fbf3dfd95ea342b1d84f，after.sha256 摘要 268835c7b8d1f54edf2b577c64c15f9e554d333bf1ad08c4ef2b0104fdf49664。协作者核三次 13/13，524 本地链接、JSON 示例、围栏与索引均过，范围外配置指南的历史用语已在入口标注。
- stage2 r3/roundfinal.sh H L eoff 通过。H 10DC86FA60 两向 v2/v3、消费者和租约并发、回执与 SQL 核账，独立随机票据。L 4EDEB5F566、2F2751DDB2 每端先核 77 表和 76 模型，逐表临时最小列授权至可见 76，status→initialize→upgrade→status 均管理员 200、其余角色 403，仅确认零缺失零创建，无 DDL，撤回可见 9 并复核。eoff 80499F29BB 过。页面矩阵从 1798005696 执行，r3/grants_quiet.py roles，按 actions 开关、legacy 开关分批，四个代理组合串行，每组合内三角色两种语言使用六个非持久只读浏览器上下文，单独登录，无跨端票据复用，SPA 结合请求完成及页面静稳再读取。
- r4/matrix.py combine 校验后 stage2/pw-240.csv 240 行，SHA256 5086b81284a894ad655347dc2fc4a00df7b390c21a9d8400214626e25ae92a4f。A/B 17，D/F/I/K/L 84（foundation/stage2-matrix.csv 497dacdbea3f9b3320d78fdbbae09ad25758aef91bfa398c8c7c09a5ad4b33c0），C/E/G/H/J 139（performance/stage2-matrix.csv 343bef6c17e10a136666fefe5be56d8e8ec3eae369c2f76bba6d80546a1cb740）。每行含 PW、批、method/path、operationId、样本、断言、HTTP、SQL、授权、合同及局限；区分逐操作响应、批次断言、合并核账与逐列未查，不代替页面。performance/finalcheck.py stage2.schema.json 递归比对 240，缺省 required:false 284、additionalProperties:true 12、类型集合顺序 28、数值 const 与单项 enum 46 对，PW020 同为 Bearer、C# 专名 ControlAgentGateBearer。
- 正式 13 件文档再验与 after.sha256 13/13 相同。r4/ref.sha256 对比 1235 项，6 个 contracts 变动逐项符合文档前后像，另三模块 README 双语、JS pnpm-workspace.yaml 和 vite.config.js 并行漂移，无页面、锁或 API 差异，不推定任务归属。JS 新增 core-js:false（原隔离安装同样未运行依赖脚本），只有 build 采用 envPrefix 白名单，serve 显式 VITE_ 与原默认相同；保留原冻结运行证据。stage2/formal-ref.sha256 新摘要 77eb8e6e3a39029b5bbbfcd887c9a360e0d778e323370db03ce308b532bfba84。sh stage2/new-js.sh 对全新副本 pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts 私有 store、pnpm build 均 0，模块契约与打包成功、块大小告警。后续增补深度页使用该新副本。
- AB41F3CFC8 actions 排班开四组合 2120 条各 530，直接访问 270、菜单 124、刷新 124、登录与菜单集合各 6。rolecheck.py 核权限及路由相同。TS→C# 英文管理员设备配置、能源和主管 SPC 的部分菜单渲染或请求归属有时序差异，保留原记录，等细查。QA 重建与用例顺序导航 dev/r4/qa-run-order.md 摘要 5d892a45c191e765480fa64eb6e247f6a4bacda60075b2a13bf5f3bfaa06537d，仅正式交接后使用。此前 UI 的临时权限增补仍逐组仅当前目标。u 使用 users IU、质量配置 SU 与质量记录 SIU、配置来源组卡槽曲线 SIU，其余记录 S；x 用排班版本、维护字段类型、PLC 来源、能源采样组 SIU，关联查询 S；v 仅排班字段和表计 SIU，关联 S；field 仅排班字段 SIU，相关排班 S；seed 按 PW087–090、147 及设备和监控记录回查，I 对应表 SIU 不含卡片曲线；user 仅 users IU，quality 仅 quality_main SIU、quality_field_config S。各阶段夹具依照前述逐表只读回查，旧有 S 不重复授予，逐组关闭并撤销核对。退出写仅沿用既有 token_blacklist I 窗口。未触发前不算通过。

## r5 接续实施

- 核准 spec 摘要 b84f47e9d9c54b89a6944c25bbed1ca333d06f83dfd60b96bd4c6bc334b02d49。§11 仅变更后续独立验证范围和通过条件。开发仍完成 r4 既定全部验证，前述候选、失败记录及恢复链不变。仅因改版不重跑相同输入。历史 r4/qa-run-order.md 和 foundation/r4/qa-guide.md 的三阶段重演、四组合完整复跑等旧 QA 范围不再作为调度依据，改按 §11。QA 未启动。
- stage2/quiet-*-1.out 四批全 0，AB41F3CFC8、8EE75D05BE、8C94BF558F、C0D2F0A650 依次为 actions 开关、legacy 开关，各四组。间隔 504、511、553、527 秒。16 组 8288 行含独立登录与菜单集合。performance/stage2_pages.py 重建 JS 与 TS 各 40 项，stage2-pages.csv 摘要 70eda1dc46700dd9b83ed7321bb4c01a652a66080070a409db04fb6e102aee23，stage2-page-events.csv 14866 行 f7799604cfbc955c26f33dcc33e037df4efc4ee9e77ec3aefad2b5188f0f63d2、stage2-page-visits.csv 8008 行 f006567bfea87a5586f1aec5dfa1109645db9cc08d496bf3063039a1512a9ea9，包含早先实绩和台账专项。role_audit.py 比对角色、菜单和落点。dev/r4/menucheck.py 据四组实测差异和同组刷新差异列定向异步补测清单，保留原始请求与到达时序。
- 角色矩阵菜单定向归因。r3/grants_menuf.py roles 分别用 67CE4A1017、53277EB380、991456F52E、1437C4FEC5，前述顺序 5、3、9、15 个动作。逐个菜单点击时绑定 request、response、requestfinished、失败与跨页检查；等业务请求全部归属本页且完成、无 loading、可见行与按钮稳定至少 1.2 秒。对照同版本、同端、同权限、同语言及开关的独立刷新去掉 auth/me。32/32 实际落点、业务请求、行数与按钮一致，无警告错误，含 TS 连接 C# 英文设备、监控能耗跨页、单价、主管 SPC 与排班关实时记录；之前窗口少 3 summary 等未复现于等待完成的该页。保留原失败时序，不把上一页在途请求算为下一页能力。四批 0，恢复权限。
- r5 独立复验导航 dev/r5/qa.md，摘要 5f4c4def1c3970773df7a208aadde3cbdd38e1f84f1af4fd73da919859617652。QA 仅在交接后按 §11 独立全验最终 240 等，用户票自然到期一轮，JS 接 C# 完整业务主线及明确的另三组合条件，按差异追加验证。历史证据复核及触发条件见 §11.4，旧快照恢复脚本中的 r4 只指源码版本。
- r3/grants_depthf.py roles 先 actions 12906307A6 后 legacy 3C9C9CE34E，排班开、两端四组合各三角色双语，786×4、790×4，共 6304 条。匿名、动态有效与缺失和无权、只读页面适用控件、翻页筛选、详情、字段和弹窗取消、空态、导出、页签等，深度脚本全部 0。depthcheck.py 唯一跨组合行数差异出现在 scheduling/records 快速翻页时，旧日志保留，页码在数据请求完成前变化。用 r3/grants_paging.py roles 定向新样本 920C5EC77C、39DFF42E35，两模式、四组、双语、管理员和主管，按真实 GET page 及全部有序 id 等待 tbody 的 data-row-key 完全匹配，首→次→首，96/96 次均为总数 8、页 1 五条、页 2 三条，分页无交叠且返回一致，全部 0。其他动作按角色语言路由核计数一致。后端降权首试 E1916EE81F 在探针 import 时发现引号语法错误，未进浏览器，已撤权，修复临时入口并 py_compile。
- r3/grants_deniedf.py roles 66595C83E8、488EE7A7CE 退出 0。浏览器 supervisor 双语保留菜单，后端仅 plan.read 或 legacy plan，四组每模式 168 个直达，各 152 个拒绝与可见错误、16 个采集例外，另 8 登录。r3/grants_revokedf.py roles BD907700FB、1EB166D322 退出 0，actions/legacy 各四组合 24 组真实登录、取消、退出，注销串行，旧的已撤销浏览器状态只在内存，按页新建上下文，核 auth/me 401、清身份、回登录。每模式 528 个适用页面。分批撤回并复核。
- 串行页面 stage2/lanes-actions-1.out，TS→Python 中文 admin 2ADFF2A806 对用户、质量配置和结果、观测管理写入，逐键 SQL 核账通过。2EBFFE2C03 新样本的 7 次登记与采样均 200，临时探针误将无 row-key 的数据表当作有该属性，只有 GET，未写备注。确认两表各 id=11、均无备注且两个槽未显示，沿原样本只做尚未发生的控件动作，备注、历史审核、显示与列序持久化回查并通过 SQL，未重复采样。8CA663EE61 登记来源时页面子集精简 S 漏掉 Python crud/async_source_registry.py generation_exists 和 C# Acquisition/Registry.cs 同用的 acq_plc_facts_history 与 acq_plc_facts_latest 两表 S，Python 单次 503 停止并撤权。后续 x 恢复已登记两表 S 查世代冲突，先核原合成来源身份、版本、字段及类型，禁止重发和换端。首次定向核账自动审批超时，按提示原样再核一次。
- 原受限核账重试获准，8CA663EE61 登记零行，版本、字段、类型均已保存并按键核对。下一独立键 35EE365CC4 仍 503，停写。另外原因为 Python register → ensure_ready → async_v2.target_now 写前完整结构可见性，先后两次记录缺 history 和 acq_consumption_streams；C# FactStore.Verify 同样取完整 Layout 并核 activation。新批次必须先只读核 35EE365CC4 及前三项成功保存，再恢复前述 x 已验证的 H 全组九表 S（仅 registry 另 IU，未扩大），按 Layout 严格集合核对。两个键均不重发。
- 35EE365CC4 来源零行、三项先前提交已核账。首次新键 9DC598CA7A 完整通过，前置验证 Layout 精确九表，以及来源、排班版本、字段、类型、采样组共五项 SQL。恢复动作未写历史键。对两次 503 保留为验证端临时收窄权限所致的拒绝，未将其当作正常成功。7E2807CD09 表计、字段和主管 67AC91C832 字段均创建修改后回查成功。
- §2 隐藏路径以 r4/hidden.json 排序，零起计。0–2、5–6、10–11、16–17、19–20、24、26、30、33、36–38 为 G 18 条；3–4、21–23、34–35、39–40 为 D 9 条；7–9、25 为 J 4 条；12、31 为 C 2 条；13、27–28、32 为 B 4 条；14–15、18、29 为 F 4 条。合计 41，B 3 与 C 1 条旧写入口 410；对应 stage2 alias、full-D/J/C/F、bphase 样本。每条都仍为隐藏，不计入公开 240。

### 最终候选逐项核验登记

按 022 的相同 PW 号、方法、路径和 operationId 对照。下列样本、SQL 与边界代码只用于本表。脚本和日志路径以 DEV 专属目录为根，清退后以本表、上述关键观察与 022 冻结清单为准。批次终态只说明所列业务键及字段核账；鉴权、跨端、页面、故障和别名分别见专项，不能反推每项都做过同一类注入。PW020 的 schema review 已按本文专名映射闭合。

|样本|内容|
|---|---|
|S1|B9314C839F / 5AF3833E6C / G1–4R7|
|S2|FEDCDDA1D8|
|S3|stage2/C=7DEF38C76E|
|S4|stage2/C=7DEF38C76E;bounds=27A3E2AB0D|
|S5|stage2/C=7DEF38C76E;bounds=27A3E2AB0D;alias=F5FD22728F|
|S6|stage2/E=BC81089BBA|
|S7|stage2/E=BC81089BBA;alias=F5FD22728F|
|S8|stage2/E=BC81089BBA;bounds=27A3E2AB0D|
|S9|stage2/E=BC81089BBA;eoff=80499F29BB|
|S10|stage2/G=F252F0B20D|
|S11|stage2/G=F252F0B20D;alias=F5FD22728F|
|S12|stage2/G=F252F0B20D;alias=F5FD22728F;optional=DF03092679|
|S13|stage2/G=F252F0B20D;bounds=27A3E2AB0D|
|S14|stage2/G=F252F0B20D;bounds=27A3E2AB0D;alias=F5FD22728F|
|S15|stage2/H=10DC86FA60|
|S16|stage2/H=10DC86FA60;alias=F5FD22728F|
|S17|stage2/H=10DC86FA60;bounds=27A3E2AB0D|
|S18|stage2/J=6763C48F5D|
|S19|stage2/J=6763C48F5D;alias=F5FD22728F|
|S20|stage2/J=6763C48F5D;alias=F5FD22728F;r4专项=02664139B6|
|S21|stage2/J=6763C48F5D;bounds=27A3E2AB0D|
|S22|stage2/J=6763C48F5D;bounds=27A3E2AB0D;alias=F5FD22728F|
|S23|stage2/J=6763C48F5D;r4专项=02664139B6|
|S24|stage2/full-D.out 13BB1ACB8A|
|S25|stage2/full-D.out 13BB1ACB8A + full-negdfi C99CB4103A|
|S26|stage2/full-D.out 13BB1ACB8A + full-negdfi C99CB4103A + full-dcross 33E1FB6744|
|S27|stage2/full-D.out 13BB1ACB8A + full-negdfi C99CB4103A + full-dcross 33E1FB6744 + full-w 215531DB91|
|S28|stage2/full-D.out 13BB1ACB8A + full-negdfi C99CB4103A + full-w 215531DB91|
|S29|stage2/full-F.out A920C30C5B|
|S30|stage2/full-F.out A920C30C5B + full-fcross C5B44CDD6B|
|S31|stage2/full-F.out A920C30C5B + full-negdfi C99CB4103A|
|S32|stage2/full-F.out A920C30C5B + full-negdfi C99CB4103A + full-fcross C5B44CDD6B|
|S33|stage2/full-F.out A920C30C5B + full-negdfi C99CB4103A + full-w 215531DB91 + full-zbad C1F28640B4|
|S34|stage2/full-F.out A920C30C5B + full-w 215531DB91 + full-zbad C1F28640B4|
|S35|stage2/full-I.out 4941EBFBE5 + full-icross 8FEB1B1717|
|S36|stage2/full-I.out 4941EBFBE5 + full-negdfi C99CB4103A|
|S37|stage2/full-I.out 4941EBFBE5 + full-negdfi C99CB4103A + full-icross 8FEB1B1717|
|S38|stage2/full-K.out C61041C7AE|
|S39|stage2/full-L.out 4EDEB5F566/2F2751DDB2|

|核账|内容|
|---|---|
|Q1|HTTP 身份结果，未读敏感字段|
|Q2|r3/gate.py + probe_k.py 到期 UTC、使用次数、last_used_at|
|Q3|r3/l.py 结构集合 76，可见性与授权恢复|
|Q4|stage2/full-C-ledger.out:1-2 双向批次终态 performance/reconcile.py:31-38 计划、实绩、孤立行及槽值|
|Q5|stage2/full-C-ledger.out:1-2 双向批次终态 performance/reconcile.py:31-38 计划、实绩、孤立行及槽值；stage2/bounds-ledger.out 批次边界终态|
|Q6|stage2/full-D-ledger.out foundation/reconcile.py 双样本 父子删除后计数 0|
|Q7|stage2/full-D-ledger.out foundation/reconcile.py 双样本 用户 ID、姓名、角色、停用|
|Q8|stage2/full-D-ledger.out foundation/reconcile.py 双样本 项目 ID 与四个日期|
|Q9|stage2/full-E-ledger.out:1-2 双向批次终态 performance/reconcile.py:40-51 版本、班次、班组、分配、字段|
|Q10|stage2/full-E-ledger.out:1-2 双向批次终态 performance/reconcile.py:40-51 版本、班次、班组、分配、字段；stage2/bounds-ledger.out 批次边界终态|
|Q11|stage2/full-F-ledger.out foundation/reconcile.py 双样本 SPC 测点值、时间和标记|
|Q12|stage2/full-F-ledger.out foundation/reconcile.py 双样本 结果业务键、items 和创建更新时间|
|Q13|stage2/full-F-ledger.out foundation/reconcile.py 双样本 配置字段名|
|Q14|stage2/full-G-ledger.out:1-2 双向批次终态 performance/reconcile.py:53-60 定义、三台账来源及时间|
|Q15|stage2/full-G-ledger.out:1-2 双向批次终态 performance/reconcile.py:53-60 定义、三台账来源及时间；stage2/bounds-ledger.out 批次边界终态|
|Q16|stage2/full-G-ledger.out:1-2 双向批次终态 performance/reconcile.py:53-60 定义、三台账来源及时间；stage2/optional.out:2-11 按键先零后唯一、状态、日期、来源|
|Q17|stage2/full-H-ledger.out:1-2 双向批次终态 performance/reconcile.py:62-73 登记、历史、最新、投递和游标|
|Q18|stage2/full-H-ledger.out:1-2 双向批次终态 performance/reconcile.py:62-73 登记、历史、最新、投递和游标；stage2/bounds-ledger.out 批次边界终态|
|Q19|stage2/full-I-ledger.out foundation/reconcile.py 双样本 底层快照、历史、备注、采样时间与回执|
|Q20|stage2/full-I-ledger.out foundation/reconcile.py 双样本 来源身份、停用、软删|
|Q21|stage2/full-I-ledger.out foundation/reconcile.py 双样本 组、指标、槽、卡片与曲线配置|
|Q22|stage2/full-J-ledger.out:1-2 双向批次终态 performance/reconcile.py:75-91 来源、表计、配置、采样回执和小时价|
|Q23|stage2/full-J-ledger.out:1-2 双向批次终态 performance/reconcile.py:75-91 来源、表计、配置、采样回执和小时价；r4/pw041-api1.out accounted 来源与回执|
|Q24|stage2/full-J-ledger.out:1-2 双向批次终态 performance/reconcile.py:75-91 来源、表计、配置、采样回执和小时价；stage2/bounds-ledger.out 批次边界终态|
|Q25|stage2/session-1.out 用户角色及停用、退出每端撤销增量 2；登录及刷新不据此推断单独写库|
|Q26|stage2/{lockphase,histphase,bsql}.out + bphase.out SQL，按业务链读回|
|Q27|不涉及业务持久化|

|边界|内容|
|---|---|
|G1|schema review 待单列核对；仅合成授权，无现场命令|
|G2|中间值经 HTTP 回查|
|G3|仅列所引样本，页面另表|
|G4|仅合成授权，无现场命令|
|G5|无逐请求原文归档；页面、会话、故障及并发仅按专项记录，不由批次推断|
|G6|无逐请求原文归档；页面、会话、故障及并发仅按专项记录，不由批次推断；§10 专项独立于末轮普通样本|
|G7|无逐请求原文归档；页面、会话、故障及并发仅按专项记录，不由批次推断；§10 专项独立于末轮普通样本；无现场接入|
|G8|无逐请求原文归档；页面、会话、故障及并发仅按专项记录，不由批次推断；合成来源，无真实设备投递|
|G9|无逐请求原文归档；页面、会话、故障及并发仅按专项记录，不由批次推断；无现场接入|
|G10|未另模拟依赖故障|
|G11|未执行真实缺表 DDL|
|G12|未显式断言 HTTP 状态|
|G13|未独立 SQL 核本人资料或密码|
|G14|未独立复算聚合|
|G15|未逐字段独立重算查询或展示投影|
|G16|页面、角色及开关以独立 UI 记录为准，未逐项模拟所有依赖异常|

|编号|批|方法及路径|样本|断言与结果|核账|边界|
|---|---|---|---|---|---|---|
|PW001|H|`GET /api/v1/acquisition-consumers/{consumerId}`|S15|performance/h_cases.py:45,58,62,85,89,126-127,155-161 初始 idle、运行、跨端 pending 与确认游标|Q17|G5|
|PW002|H|`GET /api/v1/acquisition-consumers/{consumerId}/next`|S15|performance/h_cases.py:59,77-78,90,93-94,128,157-160 暂停拒绝、无租约与陈旧租约、空、v3 fullSample|Q17|G8|
|PW003|H|`POST /api/v1/acquisition-consumers/{consumerId}/lease`|S15|performance/h_cases.py:75,95,145-161 申请续租释放、双方独立并发争用|Q17|G8|
|PW004|H|`POST /api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}/ack`|S15|performance/h_cases.py:88-89 同笔回执确认，跨端游标|Q17|G8|
|PW005|H|`PUT /api/v1/acquisition-consumers/{consumerId}`|S15|performance/h_cases.py:56-58 now 起点并初始暂停|Q17|G8|
|PW006|H|`PUT /api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}`|S15|performance/h_cases.py:79-85 目标身份、摘要、配置、跨端 pending|Q17|G8|
|PW007|H|`PUT /api/v1/acquisition-consumers/{consumerId}/run-state`|S15|performance/h_cases.py:61-62 暂停转运行，跨端状态|Q17|G8|
|PW008|H|`GET /api/v1/acquisition-data/history`|S17|performance/h_cases.py:70-74,133-141 历史时间戳、半开/含端、相等与反向；performance/boundary_cases.py 迟报保留历史|Q18|G5|
|PW009|H|`GET /api/v1/acquisition-data/history/{id}`|S17|performance/h_cases.py:72,142-143 常规详情、v3 缺 fullSample 冲突及补参；performance/boundary_cases.py fullSample点数|Q18|G5|
|PW010|H|`GET /api/v1/acquisition-data/latest`|S17|performance/h_cases.py:67,87 来源与目标表计点值回查；performance/boundary_cases.py 迟报不覆盖、删除来源拒绝|Q18|G5|
|PW011|H|`GET /api/v1/acquisition-data/latest/browse`|S17|performance/h_cases.py:69 分页总数；performance/boundary_cases.py 最新点数|Q18|G5|
|PW012|H|`GET /api/v1/acquisition-data/options`|S15|performance/h_cases.py:68 已登记 PLC 选项|Q17|G5|
|PW013|H|`GET /api/v1/integration/plc-facts/v3/capabilities`|S16|performance/h_cases.py:46 v3 上限探测；performance/alias_cases.py 集成异常或免用户票据|Q17|G5|
|PW014|H|`POST /api/v1/integration/plc-facts/samples`|S17|performance/h_cases.py:48,66,86,129-131 无效正文、媒体、超长、源和绑定目标投递；performance/boundary_cases.py 512/513点、内容冲突、迟报|Q18|G8|
|PW015|H|`POST /api/v1/integration/plc-facts/v3/samples`|S17|performance/h_cases.py:47,91-94 无效正文、正常投递、消费游标不推进；performance/boundary_cases.py 1024/1025点、内容冲突|Q18|G8|
|PW016|H|`GET /api/v1/admin/acquisition-sources`|S15|performance/h_cases.py:43-44,50-51 匿名及主管拒绝、管理员回查|Q17|G5|
|PW017|H|`PATCH /api/v1/admin/acquisition-sources`|S17|performance/h_cases.py:52-53 登记后 CAS 改为 external；performance/boundary_cases.py 同版本接管200/409和删除|Q18|G5|
|PW018|H|`POST /api/v1/admin/acquisition-sources`|S17|performance/h_cases.py:49-54 源和目标独立登记；performance/boundary_cases.py 合成来源登记|Q18|G5|
|PW019|K|`GET /api/v1/control-agent/action-scopes`|S38|默认 authorization.self_test，唯一范围与 registryVersion|Q27|G4|
|PW020|K|`POST /api/v1/control-agent/authorization/verify`|S38|双端验票、错票和到期，decision/allowed/failClosed，允许时 approvalId 与 300 秒有效期，拒绝无审批|Q2|G1|
|PW021|K|`POST /api/v1/control-agent/gate-tokens`|S38|操作员拒绝，时长 0/13 越界，签发仅 self_test、整秒 UTC 与 SQL 一致|Q2|G4|
|PW022|J|`DELETE /api/v1/energy/write-sources/{sourceKey}`|S23|performance/j_cases.py:104-105 已用来源软删除及发现拒绝；performance/pw041_cases.py 仅删除自建来源，列表不可见|Q23|G6|
|PW023|J|`GET /api/v1/energy/curve-configs`|S18|performance/j_cases.py:45,73 单表计曲线回查|Q22|G5|
|PW024|J|`GET /api/v1/energy/curve-configs-v2`|S18|performance/j_cases.py:73 逐项表计曲线回查|Q22|G5|
|PW025|J|`GET /api/v1/energy/meters`|S18|performance/j_cases.py:43,48 表计目录|Q22|G5|
|PW026|J|`GET /api/v1/energy/metric-configs`|S18|performance/j_cases.py:60 指标及可见性|Q22|G5|
|PW027|J|`GET /api/v1/energy/sampling-groups`|S18|performance/j_cases.py:44,52 采样组|Q22|G5|
|PW028|J|`GET /api/v1/energy/write-sources`|S23|performance/j_cases.py:55 来源列表；performance/pw041_cases.py 各阶段双端来源可见性|Q23|G6|
|PW029|J|`PATCH /api/v1/energy/curve-configs-v2/{curveGroupKey}`|S18|performance/j_cases.py:72-73 v2 曲线标题|Q22|G5|
|PW030|J|`PATCH /api/v1/energy/curve-configs/{curveGroupKey}`|S18|performance/j_cases.py:72-73 v1 曲线标题|Q22|G5|
|PW031|J|`PATCH /api/v1/energy/meters`|S18|performance/j_cases.py:48 表计名称|Q22|G5|
|PW032|J|`PATCH /api/v1/energy/metric-configs`|S18|performance/j_cases.py:58,103 指标按查询键更新及已用单位冲突|Q22|G5|
|PW033|J|`PATCH /api/v1/energy/metric-configs/{meter_id}/{group_key}/{metric_key}`|S18|performance/j_cases.py:59-60 路径更新列表可见性|Q22|G5|
|PW034|J|`PATCH /api/v1/energy/sampling-groups`|S18|performance/j_cases.py:52 组改名|Q22|G5|
|PW035|J|`PATCH /api/v1/energy/write-sources/{sourceKey}`|S23|performance/j_cases.py:55 来源改名；performance/pw041_cases.py 停用再启用并对端回查|Q23|G6|
|PW036|J|`POST /api/v1/energy/curve-configs`|S18|performance/j_cases.py:64-74 v1 曲线|Q22|G5|
|PW037|J|`POST /api/v1/energy/curve-configs-v2`|S18|performance/j_cases.py:64-74 v2 曲线|Q22|G5|
|PW038|J|`POST /api/v1/energy/meters`|S18|performance/j_cases.py:47-49 表计读范围|Q22|G5|
|PW039|J|`POST /api/v1/energy/metric-configs`|S18|performance/j_cases.py:57-61 累积指标配置|Q22|G5|
|PW040|J|`POST /api/v1/energy/sampling-groups`|S18|performance/j_cases.py:51-52 采样组创建|Q22|G5|
|PW041|J|`POST /api/v1/energy/write-sources`|S23|performance/j_cases.py:54-55 写入来源创建；performance/pw041_cases.py 缺权503、正常200、重复和历史冲突409|Q23|G7|
|PW042|J|`GET /api/v1/integration/energy/consumption/metric-definitions`|S20|performance/j_cases.py:62-63,105 匿名指标发现、停用拒绝；performance/alias_cases.py 集成异常或免用户票据；performance/pw041_cases.py 启用时指标发现，缺失/停用/删除403|Q23|G6|
|PW043|J|`GET /api/v1/energy/admin/consumption-samples`|S18|performance/j_cases.py:98-100 后台时间窗、分页|Q22|G5|
|PW044|J|`GET /api/v1/energy/consumption/curve-configs`|S18|performance/j_cases.py:74 单表计启用读取|Q22|G5|
|PW045|J|`GET /api/v1/energy/consumption/curve-configs-v2`|S18|performance/j_cases.py:74 v2 启用读取|Q22|G5|
|PW046|J|`GET /api/v1/energy/consumption/definitions`|S18|performance/j_cases.py:61 已授权指标定义|Q22|G5|
|PW047|J|`GET /api/v1/energy/consumption/latest-target`|S18|performance/j_cases.py:92 最新采样时刻|Q22|G5|
|PW048|J|`GET /api/v1/energy/consumption/options`|S18|performance/j_cases.py:49 可读表计过滤|Q22|G5|
|PW049|J|`GET /api/v1/energy/consumption/samples`|S18|performance/j_cases.py:102 样本与审核后回查|Q22|G5|
|PW050|J|`GET /api/v1/energy/consumption/summary`|S18|performance/j_cases.py:93 连续性阈值、累积差 3|Q22|G5|
|PW051|J|`PATCH /api/v1/energy/admin/consumption-samples/{identity}`|S18|performance/j_cases.py:101-102 按记录 ID 写审核|Q22|G5|
|PW052|J|`GET /api/v1/integration/energy/consumption/latest`|S19|performance/j_cases.py:83,87 无效批无残留、最新值、旧别名；performance/alias_cases.py 集成异常或免用户票据|Q22|G5|
|PW053|J|`GET /api/v1/integration/energy/consumption/samples`|S19|performance/j_cases.py:89-91 闭区间及旧别名；performance/alias_cases.py 集成异常或免用户票据|Q22|G5|
|PW054|J|`GET /api/v1/integration/energy/consumption/task-usage`|S19|performance/j_cases.py:94-96 任务用量 3 与旧别名；performance/alias_cases.py 集成异常或免用户票据|Q22|G5|
|PW055|J|`GET /api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}`|S19|performance/j_cases.py:94-97 路径任务号、重复参数拒绝；performance/alias_cases.py 集成异常或免用户票据|Q22|G5|
|PW056|J|`POST /api/v1/integration/energy/consumption/registered-samples`|S19|performance/j_cases.py:82-86 无效包拒绝、两包入库含旧别名；performance/alias_cases.py 集成异常或免用户票据|Q22|G9|
|PW057|J|`GET /api/v1/energy/pricing/current`|S18|performance/j_cases.py:117 Web 当前价|Q22|G5|
|PW058|J|`GET /api/v1/energy/pricing/hours`|S18|performance/j_cases.py:115-116 Web 日期历史|Q22|G5|
|PW059|J|`GET /api/v1/energy/pricing/items`|S21|performance/j_cases.py:108 项目目录；performance/boundary_cases.py 胜者回读|Q24|G5|
|PW060|J|`PATCH /api/v1/energy/pricing/items/{itemKey}`|S21|performance/j_cases.py:108 项目改名；performance/boundary_cases.py 已用单位变更422|Q24|G5|
|PW061|J|`POST /api/v1/energy/pricing/hours`|S18|performance/j_cases.py:109-113 价格精度、时区换算|Q22|G5|
|PW062|J|`POST /api/v1/energy/pricing/items`|S21|performance/j_cases.py:107-108 建项目；performance/boundary_cases.py 同键并发200/409|Q24|G5|
|PW063|J|`GET /api/v1/integration/energy/pricing/current`|S22|performance/j_cases.py:117 匿名最新价；performance/boundary_cases.py 混合失败无残价；performance/alias_cases.py 集成异常或免用户票据|Q24|G5|
|PW064|J|`GET /api/v1/integration/energy/pricing/hours`|S19|performance/j_cases.py:115-116 匿名小时历史；performance/alias_cases.py 集成异常或免用户票据|Q22|G5|
|PW065|J|`POST /api/v1/integration/energy/pricing/hours`|S22|performance/j_cases.py:110-113 匿名历史小时写入；performance/boundary_cases.py 无效项目批拒绝及最大精度；performance/alias_cases.py 集成异常或免用户票据|Q24|G5|
|PW066|I|`DELETE /api/v1/equipment/write-sources/{sourceKey}`|S35|来源软删，正例 HTTP 200 并留存响应；补充跨端或权限探针|Q20|G3|
|PW067|I|`GET /api/v1/equipment/admin/latest-snapshots`|S36|/api/v1/equipment/admin/latest-snapshots，正例 HTTP 200 并留存响应；无效或空态参数 page=0，双端状态/业务码/detail/message 一致|Q19|G15|
|PW068|I|`GET /api/v1/equipment/admin/latest-snapshots/by-taskno/{taskNo}`|S36|/api/v1/equipment/admin/latest-snapshots/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW069|I|`GET /api/v1/equipment/admin/latest-snapshots/{record_id}`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW070|I|`GET /api/v1/equipment/card-configs`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 pageKey=absent，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G15|
|PW071|I|`GET /api/v1/equipment/latest-cards`|S36|/api/v1/equipment/latest-cards，正例 HTTP 200 并留存响应；无效或空态参数 ，双端状态/业务码/detail/message 一致|Q19|G15|
|PW072|I|`GET /api/v1/equipment/latest-cards/by-taskno/{taskNo}`|S36|/api/v1/equipment/latest-cards/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW073|I|`GET /api/v1/equipment/metric-configs`|S35|跨端核匹配记录，正例 HTTP 200 并留存响应；补充跨端或权限探针|Q21|G3|
|PW074|I|`GET /api/v1/equipment/metric-groups`|S35|跨端核匹配记录，正例 HTTP 200 并留存响应；补充跨端或权限探针|Q21|G3|
|PW075|I|`GET /api/v1/equipment/metric-slot-bindings`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 target=X，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW076|I|`GET /api/v1/equipment/observation-list-columns`|S36|/api/v1/equipment/observation-list-columns，正例 HTTP 200 并留存响应；无效或空态参数 target=X，双端状态/业务码/detail/message 一致|Q21|G15|
|PW077|I|`GET /api/v1/equipment/observation-options`|S36|来源映射设备 ID，正例 HTTP 200 并留存响应；无效或空态参数 includeDeleted=invalid，双端状态/业务码/detail/message 一致|Q20|G15|
|PW078|I|`GET /api/v1/equipment/sampled-tasks`|S36|/api/v1/equipment/sampled-tasks，正例 HTTP 200 并留存响应；无效或空态参数 ，双端状态/业务码/detail/message 一致|Q19|G15|
|PW079|I|`GET /api/v1/equipment/write-sources`|S35|跨端核匹配记录，正例 HTTP 200 并留存响应；补充跨端或权限探针|Q20|G3|
|PW080|I|`PATCH /api/v1/equipment/admin/latest-snapshots/{record_id}`|S37|快照备注跨端回读，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW081|I|`PATCH /api/v1/equipment/card-configs/{key}`|S36|卡片顺序11，正例 HTTP 200 并留存响应；无效或空态参数 {'sortOrder': 1}，双端状态/业务码/detail/message 一致|Q21|G3|
|PW082|I|`PATCH /api/v1/equipment/metric-configs/{metric_key}`|S37|指标精度3，正例 HTTP 200 并留存响应；无效或空态参数 {'decimals': 3}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW083|I|`PATCH /api/v1/equipment/metric-groups/{key}`|S36|组顺序20，正例 HTTP 200 并留存响应；无效或空态参数 {'sortOrder': 1}，双端状态/业务码/detail/message 一致|Q21|G3|
|PW084|I|`PATCH /api/v1/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}`|S36|槽显示与顺序10，正例 HTTP 200 并留存响应；无效或空态参数 {'enabled': False}，双端状态/业务码/detail/message 一致|Q21|G3|
|PW085|I|`PATCH /api/v1/equipment/write-sources/{sourceKey}`|S37|来源重命名，正例 HTTP 200 并留存响应；无效或空态参数 {'enabled': False}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q20|G3|
|PW086|I|`POST /api/v1/equipment/card-configs`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW087|I|`POST /api/v1/equipment/metric-configs`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW088|I|`POST /api/v1/equipment/metric-groups`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW089|I|`POST /api/v1/equipment/metric-slot-bindings`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW090|I|`POST /api/v1/equipment/write-sources`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q20|G3|
|PW091|G|`DELETE /api/v1/maintenance/fault-logs/{id}`|S11|performance/g_cases.py:104-106 删除新建 Web 故障；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW092|G|`GET /api/v1/maintenance/fault-logs`|S11|performance/g_cases.py:48-49,97 列表与鉴权；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW093|G|`GET /api/v1/maintenance/fault-logs/{id}`|S11|performance/g_cases.py:84,103-106 详情及删除后 404；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW094|G|`POST /api/v1/maintenance/fault-logs`|S11|performance/g_cases.py:98-100 Web 新建；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW095|G|`PUT /api/v1/maintenance/fault-logs/{id}`|S11|performance/g_cases.py:101-103 更新扩展布尔值；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW096|G|`GET /api/v1/integration/maintenance/fault-logs`|S14|performance/g_cases.py:96 按任务筛选；performance/boundary_cases.py 非法分页422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW097|G|`GET /api/v1/integration/maintenance/fault-logs/by-equipmentcode/{equipmentCode}`|S11|performance/g_cases.py:93-95 设备及相等时间；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW098|G|`GET /api/v1/integration/maintenance/fault-logs/by-linecode/{lineCode}`|S11|performance/g_cases.py:93-95 产线及相等时间；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW099|G|`GET /api/v1/integration/maintenance/fault-logs/by-taskno/{taskNo}`|S14|performance/g_cases.py:93-95 任务及相等时间；performance/boundary_cases.py 失败前后零行；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW100|G|`GET /api/v1/integration/maintenance/fault-logs/{id}`|S11|performance/g_cases.py:83-85 跨端详情；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW101|G|`POST /api/v1/integration/maintenance/fault-logs`|S14|performance/g_cases.py:79-85 故障入库、禁止来源覆盖及类型错误；performance/boundary_cases.py 未定义扩展项422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW102|G|`GET /api/v1/maintenance/field-configs`|S10|performance/g_cases.py:50-51,56 字段列表及非管理员拒绝|Q14|G5|
|PW103|G|`PUT /api/v1/maintenance/field-configs`|S10|performance/g_cases.py:55-58 三类定义覆盖、删除保护|Q14|G5|
|PW104|G|`GET /api/v1/integration/maintenance/field-configs`|S13|performance/g_cases.py:57 可写字段发现；performance/boundary_cases.py 非法类型422|Q15|G5|
|PW105|G|`DELETE /api/v1/maintenance/logs/{id}`|S11|performance/g_cases.py:104-106 删除新建 Web 保养；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW106|G|`GET /api/v1/maintenance/logs`|S11|performance/g_cases.py:48-49,97 列表与鉴权；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW107|G|`GET /api/v1/maintenance/logs/{id}`|S12|performance/g_cases.py:84,103-106 详情及删除后 404；performance/alias_cases.py 旧路径/集成边界（同资源关联）；r3/goptional.py 缺省、单字段、显式空与有效周期，双向10条|Q16|G5|
|PW108|G|`POST /api/v1/maintenance/logs`|S12|performance/g_cases.py:98-100 Web 新建并直返；performance/alias_cases.py 旧路径/集成边界（同资源关联）；r3/goptional.py 缺省、单字段、显式空与有效周期，双向10条|Q16|G5|
|PW109|G|`PUT /api/v1/maintenance/logs/{id}`|S11|performance/g_cases.py:101-103 更新扩展布尔值；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW110|G|`GET /api/v1/integration/maintenance/logs`|S14|performance/g_cases.py:90,96 按任务筛选；performance/boundary_cases.py 非法分页422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW111|G|`GET /api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}`|S11|performance/g_cases.py:93-95 设备及相等日期；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW112|G|`GET /api/v1/integration/maintenance/logs/by-linecode/{lineCode}`|S11|performance/g_cases.py:93-95 产线及相等日期；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW113|G|`GET /api/v1/integration/maintenance/logs/by-taskno/{taskNo}`|S14|performance/g_cases.py:93-95 任务及相等日期；performance/boundary_cases.py 失败前后零行；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW114|G|`GET /api/v1/integration/maintenance/logs/{id}`|S11|performance/g_cases.py:83-90 详情、旧入口、下次保养日；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW115|G|`POST /api/v1/integration/maintenance/logs`|S14|performance/g_cases.py:79-90 保养入库、禁止来源覆盖及类型错误；performance/boundary_cases.py 未定义扩展项422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW116|G|`DELETE /api/v1/maintenance/stop-records/{id}`|S11|performance/g_cases.py:104-105 删除新建 Web 停机；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW117|G|`GET /api/v1/maintenance/stop-records`|S11|performance/g_cases.py:48-49,97 列表与鉴权；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW118|G|`GET /api/v1/maintenance/stop-records/{id}`|S11|performance/g_cases.py:84,103-105 详情及删除后 auxiliary.not_found；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW119|G|`POST /api/v1/maintenance/stop-records`|S11|performance/g_cases.py:98-100 Web 新建；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW120|G|`PUT /api/v1/maintenance/stop-records/{id}`|S11|performance/g_cases.py:101-103 更新扩展布尔值；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW121|G|`GET /api/v1/integration/maintenance/stop-records`|S14|performance/g_cases.py:96 按任务筛选；performance/boundary_cases.py 非法分页422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW122|G|`GET /api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}`|S11|performance/g_cases.py:93-95 产线及相等时间；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW123|G|`GET /api/v1/integration/maintenance/stop-records/by-taskno/{taskNo}`|S14|performance/g_cases.py:93-95 任务及相等时间；performance/boundary_cases.py 失败前后零行；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW124|G|`GET /api/v1/integration/maintenance/stop-records/{id}`|S11|performance/g_cases.py:83-85 跨端详情；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q14|G5|
|PW125|G|`POST /api/v1/integration/maintenance/stop-records`|S14|performance/g_cases.py:79-85 停机入库、禁止来源覆盖及类型错误；performance/boundary_cases.py 未定义扩展项422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW126|G|`GET /api/v1/maintenance/type-configs`|S10|performance/g_cases.py:63,67 类型列表|Q14|G5|
|PW127|G|`POST /api/v1/maintenance/type-configs`|S10|performance/g_cases.py:64-65 重复类型冲突|Q14|G5|
|PW128|G|`PUT /api/v1/maintenance/type-configs/{code}`|S10|performance/g_cases.py:66-67 类型标签修改|Q14|G5|
|PW129|G|`GET /api/v1/integration/maintenance/type-configs`|S14|performance/g_cases.py:68 启用类型发现；performance/boundary_cases.py 非法类型422；performance/alias_cases.py 旧路径/集成边界（同资源关联）|Q15|G5|
|PW130|I|`GET /api/v1/monitor/admin/history-samples`|S36|/api/v1/monitor/admin/history-samples，正例 HTTP 200 并留存响应；无效或空态参数 pageSize=101，双端状态/业务码/detail/message 一致|Q19|G15|
|PW131|I|`GET /api/v1/monitor/admin/history-samples/by-taskno/{taskNo}`|S36|/api/v1/monitor/admin/history-samples/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW132|I|`GET /api/v1/monitor/admin/history-samples/{record_id}`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW133|I|`GET /api/v1/monitor/curve-configs`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 category=absent，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G15|
|PW134|I|`GET /api/v1/monitor/history-curves`|S36|/api/v1/monitor/history-curves，正例 HTTP 200 并留存响应；无效或空态参数 ，双端状态/业务码/detail/message 一致|Q19|G15|
|PW135|I|`GET /api/v1/monitor/history-curves/by-taskno/{taskNo}`|S36|/api/v1/monitor/history-curves/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW136|I|`GET /api/v1/monitor/history-default-context`|S36|/api/v1/monitor/history-default-context，正例 HTTP 200 并留存响应；无效或空态参数 category=X，双端状态/业务码/detail/message 一致|Q19|G15|
|PW137|I|`GET /api/v1/monitor/history-default-context/by-taskno/{taskNo}`|S36|/api/v1/monitor/history-default-context/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW138|I|`GET /api/v1/monitor/history-samples`|S36|/api/v1/monitor/history-samples，正例 HTTP 200 并留存响应；无效或空态参数 from=bad，双端状态/业务码/detail/message 一致|Q19|G15|
|PW139|I|`GET /api/v1/monitor/history-samples/by-taskno/{taskNo}`|S36|/api/v1/monitor/history-samples/by-taskno/{taskNo}，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致|Q19|G15|
|PW140|I|`GET /api/v1/monitor/observation-options`|S36|/api/v1/monitor/observation-options，正例 HTTP 200 并留存响应；无效或空态参数 includeDeleted=invalid，双端状态/业务码/detail/message 一致|Q20|G15|
|PW141|I|`PATCH /api/v1/monitor/admin/history-samples/{record_id}`|S37|历史备注跨端回读，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW142|I|`PATCH /api/v1/monitor/curve-configs/{key}`|S36|曲线组顺序11，正例 HTTP 200 并留存响应；无效或空态参数 {'sortOrder': 1}，双端状态/业务码/detail/message 一致|Q21|G3|
|PW143|I|`POST /api/v1/monitor/curve-configs`|S37|跨端核匹配记录，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q21|G3|
|PW144|I|`GET /api/v1/integration/observations/metric-definitions`|S36|/api/v1/integration/observations/metric-definitions，正例 HTTP 200 并留存响应；无效或空态参数 sourceKey=absent&target=latest，双端状态/业务码/detail/message 一致|Q21|G15|
|PW145|I|`GET /api/v1/integration/observations/latest`|S37|/api/v1/integration/observations/latest，正例 HTTP 200 并留存响应；无效或空态参数 sourceKey=absent&target=latest，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G15|
|PW146|I|`GET /api/v1/integration/observations/latest/by-taskno/{taskNo}`|S37|按任务号比对原始指标，正例 HTTP 200 并留存响应；无效或空态参数 taskNo=A，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW147|I|`POST /api/v1/integration/observations`|S37|两目标采样、同包重放回执一致、改值409与空任务422，正例 HTTP 200 并留存响应；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q19|G3|
|PW148|C|`GET /api/v1/performances`|S4|performance/c_cases.py:34,41,59-62 无权、分页及相等时间上界；performance/boundary_cases.py 倒序默认空、含端422|Q5|G5|
|PW149|C|`GET /api/v1/performances/by-taskno/{taskNo}`|S4|performance/c_cases.py:38-39,57,69,73,78-83 任务号详情及冲突参数；performance/boundary_cases.py 重复任务号参数422|Q5|G5|
|PW150|C|`GET /api/v1/performances/{id}`|S3|performance/c_cases.py:40,57 ID 联查、路径错误|Q4|G5|
|PW151|C|`POST /api/v1/performances/upsert`|S3|performance/c_cases.py:35-37,70-75 手工字段、清空、越权及无计划；旧 supplement-plan 410 属关联退役路径|Q4|G5|
|PW152|C|`GET /api/v1/integration/performances/by-taskno/{taskNo}`|S5|performance/c_cases.py:46,58 新旧入口、无计划标识；performance/boundary_cases.py 冲突查询仍按路径键；performance/alias_cases.py 集成异常或免用户票据|Q5|G5|
|PW153|C|`POST /api/v1/integration/performances/upsert`|S5|performance/c_cases.py:44-45,51-56,63-69,76-84 缺省 running 重开、同步、幂等、字段非法；performance/boundary_cases.py 无计划完成；performance/alias_cases.py 集成异常或免用户票据|Q5|G5|
|PW154|B|`GET /api/v1/plans`|S1|私有列表双端分页排序、角色和时区|Q26|G16|
|PW155|B|`GET /api/v1/plans/by-taskno/{taskNo}`|S1|按任务号查询、跨端回查和未命中|Q26|G16|
|PW156|B|`GET /api/v1/plans/{id}`|S1|按 ID 查询及详情状态|Q26|G16|
|PW157|B|`POST /api/v1/plans/upsert`|S1|创建、部分更新、未变、精度和字段保护，实绩同步与提交故障|Q26|G16|
|PW158|B|`GET /api/v1/integration/plans`|S1|无票及坏票列表、页序及反向核账|Q26|G16|
|PW159|B|`GET /api/v1/integration/plans/by-taskno/{taskNo}`|S1|匿名按任务号及未命中 404|Q26|G16|
|PW160|B|`POST /api/v1/integration/plans/upsert`|S1|匿名创建、更新、回补已有计划及锁保护|Q26|G16|
|PW161|D|`GET /api/v1/project/list`|S26|按列表匹配项目 ID、时间偏移；无效或空态参数 skip=invalid，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q8|G3|
|PW162|D|`GET /api/v1/project/stats/overview`|S24|total&gt;=1 及 total/active/completed/avgProgress 四键|Q8|G14|
|PW163|D|`GET /api/v1/project/{project_id}`|S26|详情 ID 与时间、跨端读取；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q8|G3|
|PW164|D|`POST /api/v1/project/create`|S26|创建项目及不同偏移时间跨端读，坏时间 422；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q8|G3|
|PW165|F|`GET /api/v1/quality/field-config`|S30|两端配置相等，变更后重读；补充跨端或权限探针|Q13|G3|
|PW166|F|`PUT /api/v1/quality/field-config`|S32|修订递增，旧版 409，跨端读一致；无效或空态参数 {'revision': 0, 'definitions': []}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q13|G3|
|PW167|F|`GET /api/v1/integration/quality/field-config`|S29|仅返回启用字段，新字段存在|Q13|G10|
|PW168|F|`GET /api/v1/quality/results`|S32|taskNo 与相等上界默认半开 0、显式包含 1；无效或空态参数 pageSize=101，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW169|F|`GET /api/v1/quality/results/by-taskno/{taskNo}`|S32|任务号回读值 2，跨端结果一致；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW170|F|`POST /api/v1/quality/results`|S32|新增 201、重复任务 409、对端回读；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW171|F|`POST /api/v1/quality/results/upsert`|S32|精度错误 422，更新与 unchanged；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW172|F|`GET /api/v1/integration/quality/results`|S31|按任务号命中 1；无效或空态参数 pageSize=101，双端状态/业务码/detail/message 一致|Q12|G3|
|PW173|F|`GET /api/v1/integration/quality/results/by-taskno/{taskNo}`|S32|回读 1.2345 和跨端布尔更新；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW174|F|`POST /api/v1/integration/quality/results/upsert`|S32|created/unchanged、目标冲突 409 与跨端更新；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q12|G3|
|PW175|F|`GET /api/v1/quality/spc/data`|S34|测点按自然日、紧凑日期、时间戳及溢出上界，两端结果逐项比，非法日期脱敏 500；foundation/r3/probe005_bad2.py|Q11|G3|
|PW176|F|`GET /api/v1/quality/spc/stats`|S33|对应样本统计、空均值与 subgroupSize=1 拒绝，非法日期脱敏 500；无效或空态参数 subgroupSize=1，双端状态/业务码/detail/message 一致；foundation/r3/probe005_bad2.py|Q11|G3|
|PW177|E|`GET /api/v1/scheduling/calendar`|S6|performance/e_cases.py:91,163-164 按月日历、非法月份|Q9|G5|
|PW178|E|`GET /api/v1/scheduling/effective-config`|S6|performance/e_cases.py:134-136 生效版本回查|Q9|G5|
|PW179|E|`GET /api/v1/integration/scheduling/effective-config`|S7|performance/e_cases.py:108,135-136 集成生效字段投影；performance/alias_cases.py 集成异常或免用户票据|Q9|G5|
|PW180|E|`GET /api/v1/scheduling/fields`|S6|performance/e_cases.py:106 字段列表|Q9|G5|
|PW181|E|`PATCH /api/v1/scheduling/fields/{id}/enabled`|S6|performance/e_cases.py:107-108 禁用后集成不可见|Q9|G5|
|PW182|E|`POST /api/v1/scheduling/fields`|S6|performance/e_cases.py:104-106 数字字段|Q9|G5|
|PW183|E|`PUT /api/v1/scheduling/fields/{id}`|S6|performance/e_cases.py:109-110,147 列表显示、非法多行和引用改名拒绝|Q9|G5|
|PW184|E|`GET /api/v1/scheduling/records`|S9|performance/e_cases.py:78-80,84-86,161-162 授权、页大小、反向日期及来源；performance/e_cases.py:53-58 未采用业务码503|Q9|G5|
|PW185|E|`GET /api/v1/scheduling/records/{id}`|S6|performance/e_cases.py:87-88,142,144-146 手工详情、非法 ID|Q9|G5|
|PW186|E|`PATCH /api/v1/scheduling/records/{id}/fields`|S6|performance/e_cases.py:143-146 记录与班次字段|Q9|G5|
|PW187|E|`POST /api/v1/scheduling/records`|S9|performance/e_cases.py:82,140-142 主管写及操作员拒绝；performance/e_cases.py:53-58 未采用业务码503|Q9|G5|
|PW188|E|`GET /api/v1/integration/scheduling/records`|S9|performance/e_cases.py:84-86,159-160 集成筛选、非法分页和日期；performance/e_cases.py:53-58 未采用业务码503|Q9|G5|
|PW189|E|`GET /api/v1/integration/scheduling/records/{id}`|S6|performance/e_cases.py:87-88,153-158 集成脱敏及非法 ID|Q9|G5|
|PW190|E|`POST /api/v1/integration/scheduling/records`|S9|performance/e_cases.py:89,149-158 旧版冲突、创建、跨端重放和冲突；performance/e_cases.py:53-58 未采用业务码503|Q9|G5|
|PW191|E|`GET /api/v1/scheduling/versions/{id}/shifts`|S6|performance/e_cases.py:122 版次班次快照|Q9|G5|
|PW192|E|`PATCH /api/v1/scheduling/shifts/{id}/enabled`|S6|performance/e_cases.py:120,126 禁用、冻结版本拒绝|Q9|G5|
|PW193|E|`POST /api/v1/scheduling/versions/{id}/shifts`|S6|performance/e_cases.py:117-118,123 跨日及非法偏移|Q9|G5|
|PW194|E|`PUT /api/v1/scheduling/shifts/{id}`|S6|performance/e_cases.py:121-122 排序更新|Q9|G5|
|PW195|E|`GET /api/v1/integration/scheduling/current-shift`|S7|performance/e_cases.py:90,165-168 跨日时点、UTC、末端排除、无偏移拒绝；performance/alias_cases.py 集成异常或免用户票据|Q9|G5|
|PW196|E|`GET /api/v1/scheduling/teams`|S6|performance/e_cases.py:101 班组列表|Q9|G5|
|PW197|E|`GET /api/v1/scheduling/teams/{id}`|S8|performance/e_cases.py:96 班组详情；performance/boundary_cases.py 并发胜者回读|Q10|G5|
|PW198|E|`PATCH /api/v1/scheduling/teams/{id}/status`|S6|performance/e_cases.py:98-99 停用后集成不可见|Q9|G5|
|PW199|E|`POST /api/v1/scheduling/teams`|S8|performance/e_cases.py:93-97 新增、重复冲突；performance/boundary_cases.py 并发业务码200/409|Q10|G5|
|PW200|E|`PUT /api/v1/scheduling/teams/{id}`|S6|performance/e_cases.py:100-102 成员人数更新|Q9|G5|
|PW201|E|`GET /api/v1/integration/scheduling/teams`|S7|performance/e_cases.py:99,102 手机号脱敏；performance/alias_cases.py 集成异常或免用户票据|Q9|G5|
|PW202|E|`GET /api/v1/scheduling/versions`|S6|performance/e_cases.py:81,83 版本列表及操作员拒绝|Q9|G5|
|PW203|E|`GET /api/v1/scheduling/versions/{id}`|S6|performance/e_cases.py:113,125,133 草稿、待生效、停用|Q9|G5|
|PW204|E|`POST /api/v1/scheduling/versions`|S6|performance/e_cases.py:111-113 新建草稿|Q9|G5|
|PW205|E|`POST /api/v1/scheduling/versions/{id}/activate`|S6|performance/e_cases.py:115,124-125,130-131 空班次、同日冲突、成功|Q9|G5|
|PW206|E|`POST /api/v1/scheduling/versions/{id}/copy`|S6|performance/e_cases.py:127-128 带两班次复制|Q9|G5|
|PW207|E|`POST /api/v1/scheduling/versions/{id}/disable`|S6|performance/e_cases.py:132-133 生效前取消|Q9|G5|
|PW208|E|`PUT /api/v1/scheduling/versions/{id}`|S6|performance/e_cases.py:114 草稿改名|Q9|G5|
|PW209|L|`GET /api/v1/schema-maintenance/status`|S39|管理员核 76 表集合与身份、无缺表，普通角色 403|Q3|G11|
|PW210|L|`POST /api/v1/schema-maintenance/initialize`|S39|initialize 已齐表 created/missing 为空，非管理 403|Q3|G11|
|PW211|L|`POST /api/v1/schema-maintenance/upgrade`|S39|upgrade 已齐表 created/missing 为空，非管理 403|Q3|G11|
|PW212|D|`GET /`|S24|匿名 JSON name BE028、version 1.0.0|Q27|G12|
|PW213|D|`GET /health`|S24|匿名 JSON healthy、version 1.0.0|Q27|G12|
|PW214|D|`DELETE /api/v1/system/dictionaries/{id}`|S27|字典删除 data=null，跨端子项清空；无效或空态参数 None，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW215|D|`GET /api/v1/system/dictionaries`|S26|按类型筛父项 ID 与创建更新时间；无效或空态参数 page=invalid，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW216|D|`GET /api/v1/system/dictionaries/type/{dict_type}`|S27|按类型取子项，删除后 404；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW217|D|`POST /api/v1/system/dictionaries`|S27|父写入长度、显式空值、重复 409；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW218|D|`PUT /api/v1/system/dictionaries/{id}`|S28|父局部修改，空值、列长及 description 可清空；无效或空态参数 {}，双端状态/业务码/detail/message 一致|Q6|G2|
|PW219|D|`DELETE /api/v1/system/dictionary-items/{id}`|S28|删子项 data=null；无效或空态参数 None，双端状态/业务码/detail/message 一致|Q6|G2|
|PW220|D|`GET /api/v1/system/dictionary-items`|S26|按父 ID 取子项并核 ID 与创建时间；无效或空态参数 dict_id=bad，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW221|D|`POST /api/v1/system/dictionary-items`|S27|子写入列长、空值、signed INT、无父 422；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q6|G2|
|PW222|D|`PUT /api/v1/system/dictionary-items/{id}`|S28|子排序上下限、空值、列长与 remark 清空；无效或空态参数 {}，双端状态/业务码/detail/message 一致|Q6|G2|
|PW223|B|`GET /api/v1/task-field-configs`|S1|字段可见性及配置版本跨端回读|Q26|G16|
|PW224|B|`POST /api/v1/task-field-configs/batch-delete`|S1|共享批量删除校验、原子性及回传顺序|Q26|G16|
|PW225|B|`POST /api/v1/task-field-configs/delete`|S1|单字段删除、角色拒绝及对端回读|Q26|G16|
|PW226|B|`POST /api/v1/task-field-configs/local/batch-delete`|S1|本地批量删除范围、原子性及回传顺序|Q26|G16|
|PW227|B|`PUT /api/v1/task-field-configs`|S1|字段创建、配置冲突、仅显示变更、空操作及引用|Q26|G16|
|PW228|B|`GET /api/v1/integration/task-field-configs`|S1|匿名集成读及无效票仍可读|Q26|G16|
|PW229|A|`GET /api/v1/auth/me`|S2|登录后资料、对端票 401、角色即时更新及停用，退出后拒绝|Q25|G16|
|PW230|D|`PATCH /api/v1/auth/me`|S26|本人更新后另一端读姓名，越权 role 未生效；无效或空态参数 {'name': []}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q1|G13|
|PW231|D|`PATCH /api/v1/auth/me/password`|S25|重置后独立登录改本人密码，requiresRelogin；无效或空态参数 {}，双端状态/业务码/detail/message 一致|Q1|G13|
|PW232|A|`POST /api/v1/auth/login`|S2|两端登录与独立签发，停用后拒绝，401/503|Q25|G16|
|PW233|A|`POST /api/v1/auth/logout`|S2|本端退出并同时撤销 access 和 refresh，已撤销票据均 401|Q25|G16|
|PW234|A|`POST /api/v1/auth/refresh`|S2|本端换发、跨端错票及撤销后拒绝，失效回登录独立页测|Q25|G16|
|PW235|D|`DELETE /api/v1/users/{user_id}`|S26|停用后旧票 401、对端状态 inactive；无效或空态参数 None，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q7|G3|
|PW236|D|`GET /api/v1/users`|S26|按用户名匹配 ID 和时间；无效或空态参数 page=bad，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q7|G3|
|PW237|D|`GET /api/v1/users/{user_id}`|S26|用户详情跨端相等、降级和停用后读；无效或空态参数 ，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q7|G3|
|PW238|D|`PATCH /api/v1/users/{user_id}/password`|S25|重置后 requiresRelogin，合成身份登录验证；无效或空态参数 {}，双端状态/业务码/detail/message 一致|Q1|G13|
|PW239|D|`POST /api/v1/users`|S26|新增、重名与创建 admin 的业务拒绝；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q7|G3|
|PW240|D|`PUT /api/v1/users/{user_id}`|S26|编辑姓名、降级后另一端现有票身份即时改变；无效或空态参数 {}，双端状态/业务码/detail/message 一致；补充跨端或权限探针|Q7|G3|

### 最终整合与串行增补

- dev/stage2/lanes-actions-{1…7}.out 合计 40 个不同组合、语言、角色、场景均经 verified 及未复用样本。四组合每种语言管理员用户/质量/设备及监控配置（u），来源及实时/历史采样与备注、审核和列设置（seed），排班版本、维保字段类型、采集来源、采样组（x），排班字段和表计（v）；主管排班字段（field）。每次通过真实页面提交，seed 前置用同端授权 API 创建新记录，按新编号及业务键交叉回查。逐组恢复应用权限及夹具查询。未将前次失败样本用于其他端。
- TS→C# zh AAAE531AF3 到创建指标时，新增组已超过虚拟选择器首屏，原选择器超时；查询确认用户、质量、组、卡片和来源状态，指标、槽和曲线都不存在。首次尝试滚动后点仍超时，无新增提交。第二次改用键盘逐个选择到唯一新键再回车，复核仍未写后仅续办指标、槽与曲线，SQL 全部一致。en 7F4D74C7E5 已新增组，编辑时筛选加载未完成，只有 GET。回查该组未编辑、其余新键不存在且用户质量已完成；补等可交互按钮后从该条编辑继续，全部核账。没有自动重放。后续两组语言均完成。
- 本轮未做 Git 操作。复查时正式树外部 HEAD 已推进到 712482ea192763bcdd908fc472008bee47a55845。比对 r1 初始 manifest 和 stage2 公开输入，r5/files.py 产出 r5/changes.tsv，201 条含 C# 140 件现行实现与测试、35 项删除、Python 11 件、JS 2 件、文档 13 件。摘要 ddae9535c5fe11c3686b9f38f0dc0dbfa2a4893da3895630e43992a817f94f37。初稿错用开发副本作前像，已改用冻结 manifest；system_dict.py 与 r2 早期候选的差异为上述 PW-005 已核实现，以 r3/current/backend-python 最终运行前像核对，未覆盖并行变动。复查 r5/service-audit.out 187、ref-audit.out 1235、doc-audit.out 13 全部一致（不同清单有重叠，不相加）。
- 最终独立状态补查。r5/status-check.out 核同轮 PID 31041、31073、唯一回环监听、cwd 和 stage2/publish，直接 GET / 与 /health 各两端 HTTP 200，版本及 name、健康状态断言都通过，补上表 PW212、213 的单独状态检查。PW230、231 增补顶栏适用操作，按前述 PW239 创建专属用户时只在本端 users 既有 S 加 IU，夹具以原 S 查该合成用户名是否占用并核新行，密码仅经内存管道传递，不记录。固定账号仅取消，另用全新操作员核资料编辑、口令重置与清状态，登录验证用该新用户，禁止改动已有账号。

### 写入组与实际核账样本

按前述 u、seed、x、v、field 顺序为 actions 的五组管理或主管场景，后三列为 legacy 主管用户、主管质量、操作员质量。每键均有独立撤权及 SQL 回查。

|组合与语言|管理配置|设备监控记录|排班维保采集能源|字段表计|主管字段|主管用户|主管质量|操作员质量|
|---|---|---|---|---|---|---|---|---|
|ts-py-zh|2ADFF2A806|2EBFFE2C03|9DC598CA7A|7E2807CD09|67AC91C832|6DE96A8A1F|BC6ACBCAD2|9BE4CBC0D1|
|ts-py-en|80C8C9B6B2|D46F68A723|6FB1ED01D0|A423AEA895|C807243687|AFBD0F3706|D1E13648F7|1701D1B9A5|
|js-web-zh|C6DE990C14|29EB665B89|53DAE8417A|53B52E32BF|E7CB717287|2942A11C4D|664A071092|914C0A8618|
|js-web-en|61CE5C3001|DA14BAF61D|8F1E39969A|D1B8198B64|AD737DDB01|E3E5FD5404|84F076848C|ADE29DF9E6|
|ts-web-zh|AAAE531AF3|17145EF4C3|3F1A6DEC49|6C3288F23E|6365C7FB81|11D6FC1628|CC369CFF7A|8B6340D996|
|ts-web-en|7F4D74C7E5|C37EA52DD0|964098B263|896BF6B17C|854DCC6159|F86210CEB3|40CE513821|CEFD7F5801|
|js-py-zh|83E17DF0E6|9E97CE2045|341B737E32|EB94388B43|3401D57A60|975D0AAA8F|E832C4CC26|D7DD5DAB6F|
|js-py-en|D5DD2FA541|DB545A2ED9|1E94408ADC|F028A93628|A554898363|5A84D41D21|DF84245847|C359A80815|
- r3/grants_extra.py roles 私有内存动态操作员，stage2/extra-1.out、对应 profile JSONL，四组合中英各独立，24 个上下文。固定 admin 与 supervisor 资料和密码两弹窗仅取消，8 个新用户资料校验、提交及重载，口令不一致前端拒绝，单次有效提交要求重新登录、清本地会话，新密码直接登录、身份和 SQL 姓名角色一致。退出 0，逐组已撤权。legacy 24 组额外用户与质量写入见前表。
- 反向静态核对发现补动作。price 仅增改本轮新项目，items SIU、两小时表 S，新小时暂不提交；metric 用 meters、sampling_groups、metric_configs、curve_group_configs SIU；两者使用能源配置页所需五表 S（含来源），已有来源 8 组不重做。acq 仅为本次独立标识登记与修改，原 H 九表 S 及 registry IU，用于目标结构与冲突核对。schedule 以 2029-03-01 起每组间隔十日、后续新样本另加偏移，先查指定日及次日未有生效版本或记录，再新建团队、班次、版本、排班并仅编辑本轮同键，按场景使用 scheduling_fields S，其余五表 SIU。夹具仅上述按需读取。禁止接管他人、反馈到设备、修改历史记录与重放异常写入。
- 额外界面动作。extra-2 TS→Python zh 新建编辑单价项目 5EEE08E07D、采集来源 AA8D50D002 已完成，指标 12DBD00CCA 表计、采样组创建后虚拟选项选择超时，未提交指标与曲线。逐项 SQL 复核后改用可见焦点行匹配新键再确认，仅续办指标和曲线。extra-3 首次班次开关 1EA3905E9E 从开到关成功，界面尚未刷新时下一步断言失败而停止；查 draft 未生效且班次已关，团队已改，保留原状。改为等待 aria-checked 与服务器确认一致。extra-4 先核前例及指标全组，再用独立新版本 651A133824 首组排班通过，包括班次两向开关、激活、复制、记录填写和编辑、取消待生效版本，核数据库 disabled_from=effective_from 且取消标志置位，其他组合按序新样本。
- 额外 PW061 仅每组已核对新建的单价项目，上海昨日分别 00 至 07 整点，小时元表、明细表均先确认空且项目无价格。临时授权 energy_price_items S，energy_price_hour_meta 与 energy_price_item_hours SIU；不修改既有项目与历史。PW051 对应本轮新表计组指标，按新来源键和新任务号确认无既有行与回执；按 PW041、PW042 及已登记 J 补来源 SI、回执 SIU、消费 SI、指标 SU、表计和组 S。单次合成上报后限本人新样本审核消费 SU，复核回执和备注状态。PW047、134 仅按 I/J 原有只读窗口。夹具仍仅对应表 S。

### r5 §11.1 追加实测和冻结

- stage2/extra-5.out 剩余七组按序退出 0，连同前述首组，两个前端、两个后端、两种语言共 8 组单价项目新增及修改、采集来源登记及变更、表计组指标曲线配置、排班主线均完成。样本按下表定位，限同端单次提交及独立核账。来源登记没有设备通信。
- r3/grants_closing.py roles 主调度使用 stage2、当前已修 Python 与真实单目标代理。extra-6 首个能耗种子写入后，小时日期单元尚未挂载，提交前停止。extra-7 的夹具核账发现任务号本应规范为大写，按实际存储另查 UX12DBD00CCA 共一行 ID 15，状态与备注空。只纠正核账与等待，不重新播种。extra-8 首组 PW061、051 均 200，随后手动查询控件定位超时。以隔离 venv 调用 performance/r5_ledger.read 和 r3/review5.read 独立回读同键及 ID 15 均 0。extra-9 点击选择器外框再填写，PW047 为 200，第二个时间输入框尚未激活导致超时。extra-10 逐个聚焦两个日期框后只续查 PW134，温度、传动、清洗均 200。所有失败证据保留，未重发已提交写入。

|组合与语言|项目/小时价|来源|指标/审核|排班|
|---|---|---|---|---|
|ts-py-zh|5EEE08E07D|AA8D50D002|12DBD00CCA|651A133824|
|ts-py-en|E1644D62D7|C89336177E|BF8A3D9B11|311E127989|
|js-web-zh|EE9F7D5E04|2939B0646D|8E75698E5F|0834D50B6C|
|js-web-en|8AB4877321|4CA3CF9669|E5EBBEA26E|6DC7E53C65|
|ts-web-zh|DD508707F1|28C72D3F30|4DC7F099DD|B530A0183B|
|ts-web-en|63D21ADB5D|D57BB8F408|4D94B65844|B49D2A2803|
|js-py-zh|E70E93312E|FC468A4383|3DDC995839|2A7AD146C3|
|js-py-en|5C56DA3E2A|97FC9B7435|FB735B3D9A|E249DDB37D|

- stage2/extra-11.out 最后 7/7 独立组合退出 0，PW061 上海 2026-12-22 01 至 07 整点和 PW051 ID 16–22 分别完成单项价格、审核与独立夹具回查。PW047 手动查询和 PW134 三类历史曲线全部通过。两侧权限恢复。前述首组加本次合计 8 组，未重置任何异常样本。
- venv/bin/python performance/reverse_final.py 退出 0。162 份实测记录，r5/reverse.csv SHA256 c5c7f21e98b94017742e43bf074ff76658f627284a1ce9a7498079ec305d9592。JS/TS 各 179 静态调用点，152 个常规方法路径匹配，37 常规与 51 Integration 未匹配。四组合每组各 134 个不同 PW 有网络方法、路径、状态记录，未识别请求 0。另 6 项凭动作、方法状态及核账定位，PW022、035、041 见 r4/pw041-ui1.out，PW031、182、183 见 lanes 的表计、字段动作与上表样本。PW010、214–222、234、237 只见封装，按 API 客户端实测，不计作页面成功。41 条隐藏及 34 个反向额外键在公式内均未观测调用。父步骤与子步骤可能共同记录一次请求，不以状态出现次数计算独立提交。样本耗时以本轮实际日志为准，最后 7 组串行约 4 分钟。仅在同一代理内并发隔离只读上下文，写操作逐项串行。

### 交付文件清单

依据 r5/changes.tsv 按相对目录归组。removed 表示删除，其他为正式树实存文件。清单与正文之外另有本任务 tasks.md。工作树有并行提交，清单记录交付核对边界，不将并行内容归功于本任务。

- present `./` `README.md`、`README.zh-CN.md`
- present `contracts/` `pw-api-index.md`、`pw-api-index.zh-CN.md`、`pw-api-integration-guide.md`、`pw-api-integration-guide.zh-CN.md`、`pw-api-standard.md`、`pw-api-standard.zh-CN.md`
- present `platform-world/` `README.md`、`README.zh-CN.md`
- present `platform-world/backend-csharp/` `AIIS.Backend.Api.csproj`、`CODE_INDEX.md`、`Program.cs`、`README.md`、`README.zh-CN.md`、`appsettings.json`
- present `platform-world/backend-csharp/Common/Auth/` `UserPermissions.cs`
- present `platform-world/backend-csharp/Common/Contracts/` `ApiResponse.cs`
- present `platform-world/backend-csharp/Common/Errors/` `AuthenticationBoundary.cs`、`BusinessRoutes.cs`、`TaskFailure.cs`
- removed `platform-world/backend-csharp/Common/Errors/` `DatabaseErrors.cs`、`ErrorBoundary.cs`、`PlanException.cs`
- present `platform-world/backend-csharp/Common/Serialization/` `TaskOpenApi.cs`
- removed `platform-world/backend-csharp/Common/Serialization/` `CreatePlanJson.cs`、`PlanOpenApi.cs`、`PlanOpenApiExamples.cs`、`PlanOpenApiText.resx`、`PlanOpenApiText.zh-CN.resx`
- present `platform-world/backend-csharp/Configuration/` `SharedDevStartup.cs`、`StartupConfiguration.cs`、`TaskModules.cs`、`UserStartup.cs`
- removed `platform-world/backend-csharp/Configuration/` `BackendOptions.cs`
- present `platform-world/backend-csharp/Infrastructure/Persistence/` `SharedDatabase.cs`
- removed `platform-world/backend-csharp/Infrastructure/Persistence/` `AuthDatabase.cs`、`PlanDbContext.cs`
- removed `platform-world/backend-csharp/Maintenance/Auth/` `001.sql`、`AuthMaintenance.cs`
- present `platform-world/backend-csharp/app/Acquisition/` `ConsumerActions.cs`、`ConsumerIdentity.cs`、`ConsumerState.cs`、`Contract.json`、`Endpoint.cs`、`FactStore.cs`、`Layout.json`、`ModuleManifest.cs`、`OpenApi.cs`、`Queries.cs`、`Registry.cs`、`Rules.cs`、`SampleStore.cs`
- present `platform-world/backend-csharp/app/ControlAgent/` `Contract.json`、`Gate.cs`、`ModuleManifest.cs`、`Scopes.cs`
- present `platform-world/backend-csharp/app/Energy/` `Catalog.cs`、`Configuration.cs`、`Contract.json`、`Endpoint.cs`、`EnergyStore.cs`、`Ingest.cs`、`Input.cs`、`ModuleManifest.cs`、`OpenApi.cs`、`Pricing.cs`、`Reads.cs`、`Statistics.cs`、`Values.cs`
- present `platform-world/backend-csharp/app/Maintenance/` `ConfigurationStore.cs`、`Contract.json`、`Inputs.cs`、`ModuleManifest.cs`、`OpenApi.cs`、`Operations.cs`、`RecordEndpoint.cs`、`RecordKind.cs`、`RecordService.cs`、`RecordStore.cs`
- present `platform-world/backend-csharp/app/Observation/` `Configuration.cs`、`Contract.json`、`Display.cs`、`Endpoints.cs`、`Ingest.cs`、`ModuleManifest.cs`、`Profile.cs`、`Read.cs`、`Service.cs`、`Sources.cs`
- present `platform-world/backend-csharp/app/Performance/` `Contract.json`、`Endpoints.cs`、`Input.cs`、`ModuleManifest.cs`、`OpenApi.cs`、`PerformanceRules.cs`、`PerformanceService.cs`、`PerformanceStore.cs`
- removed `platform-world/backend-csharp/app/Plan/` `ModuleManifest.cs`
- removed `platform-world/backend-csharp/app/Plan/Contracts/` `CreatePlanIn.cs`、`PlanOut.cs`、`PlanQueryIn.cs`
- removed `platform-world/backend-csharp/app/Plan/Domain/` `PlanRules.cs`
- removed `platform-world/backend-csharp/app/Plan/Endpoints/` `CreatePlanEndpoint.cs`、`GetPlanEndpoint.cs`、`ListPlansEndpoint.cs`
- removed `platform-world/backend-csharp/app/Plan/Persistence/` `PlanEntity.cs`、`PlanEntityConfiguration.cs`、`PlanQueries.cs`
- removed `platform-world/backend-csharp/app/Plan/Services/` `PlanService.cs`
- removed `platform-world/backend-csharp/app/Plan/Validators/` `CreatePlanValidator.cs`
- present `platform-world/backend-csharp/app/Plan/Workflow/` `Domain.cs`、`Validators.cs`
- present `platform-world/backend-csharp/app/Project/` `Contract.json`、`DataEndpoints.cs`、`ModuleManifest.cs`、`Overview.cs`、`ProjectData.cs`
- present `platform-world/backend-csharp/app/Quality/` `Contract.json`、`Endpoints.cs`、`ModuleManifest.cs`、`QualityService.cs`、`Rules.cs`、`Spc.cs`
- present `platform-world/backend-csharp/app/Scheduling/` `ConfigurationService.cs`、`Contract.json`、`Contracts.cs`、`ModuleManifest.cs`、`OpenApi.cs`、`Operations.cs`、`RecordRules.cs`、`RecordService.cs`、`RecordStore.cs`、`Requests.cs`、`ScheduleStore.cs`、`SchedulingEndpoint.cs`、`SchedulingService.cs`、`Validation.cs`
- present `platform-world/backend-csharp/app/SchemaMaintenance/` `Contract.json`、`ModuleManifest.cs`、`Schema.cs`
- present `platform-world/backend-csharp/app/Service/` `ModuleManifest.cs`
- present `platform-world/backend-csharp/app/System/` `Contract.json`、`DataEndpoints.cs`、`DictionaryData.cs`、`DictionaryInput.cs`、`DictionaryRemoval.cs`、`ModuleManifest.cs`
- present `platform-world/backend-csharp/app/User/` `Contract.json`、`ModuleManifest.cs`
- removed `platform-world/backend-csharp/app/User/` `PersistentAccounts.cs`
- present `platform-world/backend-csharp/app/User/Management/` `Contract.json`、`DataEndpoints.cs`、`Endpoints.cs`、`FoundationEndpoint.cs`、`FoundationInput.cs`、`FoundationStore.cs`、`ModuleManifest.cs`、`UserChanges.cs`、`UserData.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Acquisition/` `FactTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/` `PersistentTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/` `NativeConfigurationTests.cs`、`StartupAddressTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/` `FullApiModuleTests.cs`、`HttpTests.cs`、`TaskHostTests.cs`
- removed `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Contracts/` `SwaggerUiTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/ControlAgent/` `ScopeTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Domain/` `InputTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Energy/` `EnergyTests.cs`
- removed `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Fixtures/` `ApiFactory.cs`、`MySqlFixture.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Foundation/` `DictionaryAndSpcTests.cs`、`FoundationTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Maintenance/` `RecordTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Observation/` `ObservationTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Performance/` `PerformanceTests.cs`
- removed `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Persistence/` `MySqlTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Quality/` `QualityTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/Scheduling/` `SchedulingTests.cs`
- present `platform-world/backend-csharp/tests/AIIS.Backend.Tests/SchemaMaintenance/` `SchemaTests.cs`
- removed `platform-world/backend-csharp/tests/infra/` `mysql.compose.yml`、`plans.sql`
- present `platform-world/backend-csharp/tests/scripts/` `auth-check.mjs`、`be028-openapi.cjs`
- removed `platform-world/backend-csharp/tests/scripts/` `persistent-auth-check.mjs`、`run-mysql-tests.sh`
- present `platform-world/backend-python/app/control_agent/services/` `async_authorization.py`
- present `platform-world/backend-python/app/equipment_observation/services/` `energy_write_sources.py`
- present `platform-world/backend-python/app/project/schemas/` `project_in.py`、`project_out.py`
- present `platform-world/backend-python/app/quality/schemas/` `quality_out.py`
- present `platform-world/backend-python/app/system/schemas/` `system_dict.py`
- present `platform-world/backend-python/app/user/api/v1/` `auth.py`、`users.py`
- present `platform-world/backend-python/tests/` `test_be028_business_time.py`、`test_be028_energy_write_source_rollback.py`、`test_be028_gate_token_time.py`
- present `platform-world/frontend-javascript/src/app/quality/views/spc/` `index.vue`
- present `platform-world/frontend-javascript/src/app/system/views/user/` `index.vue`

## developer_handoff · ARCH-BE-028 r5

- 规格 SHA256 b84f47e9d9c54b89a6944c25bbed1ca333d06f83dfd60b96bd4c6bc334b02d49。交付为 aiis-ics-arch 正式本地工作树，复核时 HEAD 712482ea192763bcdd908fc472008bee47a55845，本角色未创建提交。已整合并比对实际构建、启动及发布目录入口。r5 仅调整独立验证范围，沿用未变的 r4 最终 stage2 自检及退役前后复验，追加证据如上。没有将历史 QA 或中间快照视作本次终验。
- 最终 venv/bin/python r5/files.py、shasum -a256 -c 对 stage2/formal-ref.sha256、从 backend-csharp 对 stage2/SHA256、正式树对 performance/docs024/after.sha256，退出均 0，1235、187、13 项全同。stage2/SHA256 本身 d6735ee9a6a34dd699b4cecd62a41ed8799cb93127115305e6ffb6b91ab8a64c。git diff --check 限上述清单和本记录，退出 0。逐项详细命令、失败、重测、阶段恢复和样本见正文，stage2/pw-240.csv SHA256 5086b81284a894ad655347dc2fc4a00df7b390c21a9d8400214626e25ae92a4f。54 组 240 项含 51 Integration。公开接口与隐藏路径、认证与故障、共库和页面动作取证各按对应表，未将每个批次核账当作每个请求独立核遍所有列。
- DEV 自检收口，交由主会话启动 fresh-context Verification。只以 r5 §11 及保留条款为准。先读本记录和 dev/r5/qa.md，新增定位说明 dev/r5/supplements.md SHA256 256611d96a3f0102d6de0204715f1faef9f8ebac314930377434b20a46bafcb5。QA 自建新资源、从正式工作树独立构建，禁止复用开发凭据、业务行、运行环境或直接执行旧调度器。最终 API 全验，浏览器按表抽验，历史快照按条件触发。独立验证对未抽测组合仍存在遗漏风险。Python 无效日期原版私有控制台异常与 C# 脱敏记录差异保留，对外错误无 SQL，不传播私有日志。未接入目标环境、未做真实迁移或设备操作、未切流、部署、发布、推送或执行 Windows 原生验证。无本单 QA 结论或 Owner 终验。
- §5 收尾。r5/retire_dev.py 首次挂载路径断言遇 Docker Desktop 的 /host_mnt 前缀，未作修改。定向 inspect 确认源文件后精确匹配前缀，复跑退出 0。复核 UUID、三身份新连接及 grants；py、web、fixture、migrate 限定来源账号已锁定并复核，保留迁移 definer。业务进程、代理及浏览器已退，临时 User Secrets 与消费授权文件已清，已停登记的 be028-dev 容器，销毁开发轮 rootkey、migkey、fixturekey、pykey、webkey 与 access.json。3329、18028、18128、5228、5229 无监听。r5/retire2.out 摘要 fbf4b05412e85f4a1099a6908ce2e4a6877335df7c73999baaf5b6df3736b1ab。
- 留存 .local/ARCH-BE-028/dev/ 的隔离源码、快照、工具、依赖、构建与私有证据，以及已停容器 f5a0964dccbcbdb384ea0a2c9814ce4fd69a91e30f2475ad3c86deae54c6c91e、be028-dev-data、be028-dev-net，仅供追溯、差异复核及按需重建。未创建分支或工作树。统一终验且复核交付与证据后核 ID、挂载及依赖定向清退。不得直接重启旧环境。

## r5 QA1 正式退回 · Development 返工第一轮

- checklist.md 仅核读，SHA256 bec2fd78b2d57354bf3a2b91626f83f5f79b6e1e2812105be04560cd41021107。原交接 f13b0e4837c389d3242661245d58bdd2d0685a4b7d75adc13752bb5335e5be47 及失败和恢复链完整保留。规格未变，历史退役复核承接，不重复删除。QA 环境已停，返工独占 dev/fix1/，不访问 QA 目录或实例。原正式树 HEAD 712482ea192763bcdd908fc472008bee47a55845。
- 预登记 F01–04 同源复查。主开发负责共用解析、登录、B、中间件、环境、集成及取证。同角色开发在独立候选处理 D/F/I/K/L 及 C/E/G/H/J。保护敏感信息和业务自有错误。先比前像，最小权限与业务授权分别核查，修正后复验最终候选及认证真实到期。
- §5 PM 确认返工重置。仅按首轮完整 ID、卷挂载和网络 ID 核实已停无依赖的 be028-dev、be028-dev-data 与 be028-dev-net。保留独占网络，定向重置旧容器与旧合成卷，不重新启动旧容器。仍用冻结 8.4.6 镜像 869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9，回环 3329、18028、18128、5228、5229，新凭据与 UUID，原限定应用及夹具身份。新空 be028_dev 按原 40 件正向链至 e4122104c101，沿用前述单库迁移范围与两个逐段临时窗口，原表授权按实际批次重算。首批 PW229、232、234 两应用仅 users/token_blacklist S；夹具 users SI，合成登录准备后撤增量。
- 接主会话 Owner 方向，F02 PW161、215 和 sys-dict 暂停，等待 PM r6 精确批准，未按旧 500 实施。其余按 r5。旧 DEV ID、卷创建时间 2026-12-23T01:55:59Z 和唯一使用者、挂载、网络空闲、冻结镜像、无端口监听逐项吻合。fix1/reset.py 退出 0。旧容器及合成卷已定向重置，原网络独占。新 ID a342e7ac4c558113f202865c4ff42b7a8776cf618b023aa9496641f8b4d7e55d，PID 17669，UUID 85df6adb-feab-11f1-ad90-5a0c0bf6c7ff，原网关 172.25.0.1，8.4.6 +08:00 strict，root@localhost，初始仅系统库。管理只读挂载 fix1/rootkey，卷 be028-dev-data。首轮快照保留。

### r6 §12 已批准，接续 F01–04
- 已核 spec SHA256 8ab91b44f6569318d7cdad86bcd57a2e2b03827fd84bca8dcbf22bf33fbdf8cb。以 §12 的 SQL 前 422 取代 F02 旧负分页异常，不改 PW220。原 187+1235 件清单逐件核同，Python 正向链 40 件。fix1/boot.py、step.py da6c32f8a701、window.py 0 4（独立段完成后撤临时权限并新连接复核）、compare.py、迁移身份锁定与 r3/accounts.py 均退出 0。76 模型、77 实表、额外 alembic_version、0 缺表及列差异，66 组差异同前。新账号扩权前 plan_main 读均拒绝。r3/faults.py raw1 单端 Python 实测 PID 90246 已停，原始缺权、未采纳排班时的坏 JSON、认证多错和项目日期见脱敏 raw1.jsonl。排班未采纳的 503 不能用作缺 SELECT 的结论。
- F01、03、04 和 §12 侧重授权与故障分层。首轮应用仅 users、token_blacklist S，第二轮在此上按用例增加 projects、project_tasks、project_milestones、sys_dicts、sys_dict_items、quality_spc_measurements、quality_field_config、quality_main、equipment_main、monitor_main、observation_write_sources、observation_metric_slot_bindings、observation_metric_configs S。§12 新增合成行仅经 PW164、217 独立写端临授对应表 INSERT，事后撤回，夹具只按需 S。两端项目和字典列表授权前后验证。专属管理 socket 只读 performance_schema 的本 schema 目标 SELECT 聚合计数，不取 SQL 文本、参数或用户数据，合法请求正对照。按语义确认错误、总数、原分页和排序及锁，私有日志不公开原始异常。
- Python 新候选 dev/fix1/r3/current/backend-python，两路由局部校验与 tests/test_be028_negative_pagination.py。隔离 venv/bin/python 经 configure.setup 合成配置后 unittest.main(module=None,argv=['test','tests.test_be028_negative_pagination']) 2/2，main.app.openapi() 重算，skip、limit、page_size 的 minimum=0，page 保持无下界。未修改 PW220、共享框架或其他 Python 源。首个 r3/ab.py fixbase fixpython all 启两端，样本 10C0CCBECD，Python 实库确认 24 条鉴权和最小权限测试、空表分页及 109 条基础输入。第一版公共层已纠正认证及质量坏 JSON，独立模块整合前仍复现 F04、PW020 与日期问题。首轮原失败保留于 fix1/step1.out 及配套 JSONL。
- F04 排班启用，故障只有 users 与 token_blacklist S，正常对照按既有批次仅 S 读取 energy_price_items、energy_price_hour_meta、energy_price_item_hours、fault_logs、maintenance_logs、stop_records、maintenance_field_definitions、scheduling_main、scheduling_assignments、scheduling_teams、scheduling_fields。均在 finally 中撤回、三身份复核。只读计数不启用数据库日志。
- step2.out 私有复制器文件名遮蔽标准库 copy，未起服务，改名 sync_sources.py。首版整合样本 8101666B73（step3）253 对异常、24 对最小权限、66 对空表分页，diffcheck.py 逐条核对零差异，含目标查询计数、授权与格式原因。脚本误用 B 的 timestamp 断言后停止，PW164 夹具只读确认唯一样本 PG8101666B73 ID 1，2026-01-01 10:00+15:00 仅转换一次保存 03:00。step4 样本 3203E2C054 仅补尚未提交的字典，脚本误以为 SysDictResponse 有 code，按键核定 PG3203E2C054 ID 1 一条，保留两行不重发。另按原始 98 个 POST/PUT/PATCH 入口发送坏 JSON，排除无业务体的维护与退出；发现 032、033、039 和 051 差异，交同角色增补。此类失败均 finally 撤权。
- step5.out 样本 6E2210C8F0，新编译含 Energy 4 入口修复；fixboth fixall fixread fixceg all 退出 0。253 对错误全同，含坏 JSON 12 种形状、Unicode/多行、别名、缺项和 null、多错、日期、19 条受限 GET 与 PW010。98 对坏 JSON 扩测全同。另 24 对分页权限、66 对有行分页及 SQL 计数一致，109 对 foundation 跨模块专项、76 对最小权限和 76 对补权、24 对能源坏 JSON 全过。最终 fixture 键、回查和限制按下文。无权和无票为 403、401，鉴权先于分页。
- §4 终版回归预登记，按前述 B 及各批次表授权重算执行。基础应用 users、token_blacklist、performance_main、plan_dispatch_attempts 为 S，plan_main、task_field_definitions SIU，task_field_config_state SU、task_field_config_versions/uses SI。仅实际验证 performance_main 锁不足时按前轮已核最小限定 schema LOCK TABLES，禁止扩大 DML。夹具上述表 S，performance_main、task_field_config_uses 仅测试准备另 I。夹具另对 projects、project_tasks、project_milestones、字典两表、quality_spc_measurements S，测点合成时临时 I。退出专项仅应用 token_blacklist I 和 users IU，按需恢复。继续使用正文逐项列明的业务表权限窗口、独立样本与只读核账。前端副本只从 dev 先前经锁定验证的源码及依赖重建到 fix1，再核正式入口。

### r6 返工集成与边界复核

- fix1 首版集成（下称 interim）执行 finalbuild.sh 两项目锁定还原、Release 编译与发布、dotnet test 排除 MySQL 225/225，023 回环 18128 独立成功。输出 77 件清单 bd95f3744f6fdf0aa3fe6811d2d0594b9e3726e01a90af4e13bea38f8de64b91。performance/audit_schema.py 对照 182 路径、240 操作、54 组、51 Integration、310 引用对，默认值省略、单值枚举及 PW020 独立 bearer 名称沿用前版，未新增差异。报告 751aa9aaeb88539faa0063361f56499ad846faa7c3ab3b559c5fda13792bc57c。
- 同一双端进程样本 46125A353E，文档六路径并发 36 次成功，B 双向 442/438 请求、锁 2/2/2/1、历史回查与还原、四组合计划页及八行 SQL、Swagger UI SWAGGER-BE28G2R7 均通过。首轮诊断将头行误计为门槛，按实际 ok 行核完。JS/TS 锁定离线编译，非 TTY 的 pnpm 自动检查阻止 TS 类型检查，改为已锁定安装上 pnpm --config.verify-deps-before-run=false exec vue-tsc --noEmit 成功。
- SPC 仅两条本轮测点标识 BE028NIGHT/BE028SPC，撤夹具插入。HTTP、SQL 逐批 C 0732844766、D BFC4B7DF93、E C821A52467、F 9E62DE9F32、G EDEC2A0157、I DE53912668、J E3A6C01191，通过 K、dcross/fcross/icross。negdfi 首次缺清单，下一轮防覆盖停在请求前，按新键完成 negdfi、w、zbad、bounds、readbounds、optional 和 alias。EE8E91CF8C 两种未授权状态对照累计 358 对 401、2 对 422，一致。§4 历史 008/024 原锁定快照、未变控制页与未受影响动作承接上述 r5 原证据。
- 发现合法超长分页原 long 溢出，三入口单独修正为共享整数词法、任意精度计算，常规参数绑定，超过 unsigned bigint 只传标准化无符号十进制数字，按该情形归类 1064。PW020 摘要字段输入错误不回显。八件前像核对，foundation/wide.sha256 摘要 3ad8e2cfe840aba6edc96e6e9cd32aedb0bff3c14010c68c47030f733dfa2d7c，wide_build.sh 与 output_check.py 成功，发布 77 件 4c50bf1a83924b41bed729891dabe45a0e290393904bc7d4c271b8c3350b4b3d。没有修改到期、其他页面处理和签发链路。保留上轮正常请求与初始空表、完整罕见错误证据，追加三入口及变更项对照。

### r6 正式整合记录

- 用户要求避免过度 QA。按已批准 §11、§12 及各项变更影响，未变的业务动作、旧中间快照、预置环境和到期链只承接已核实证据，避免重复执行。四组合真实浏览器 906 秒后四次 auth/me 401、退登录和会话清理均完成，interim/schema-expiry.out。其后才归档 interim，切换 wide 至 fix1/stage2。辅助脚本仅 DEV 临时用，未进交付。
- 最终 stage2/SHA256 191 件 7b30a1f467e6c8c3541d4d830b0275b5e03bfdd8d1e53bc4f065534e86e81053。bash prepare.sh 前置核四端口空闲，shasum -a256 -c、dotnet test tests/AIIS.Backend.Tests -c Release --no-build --no-restore --filter 'TestCategory!=MySQL' 228/228、node ../023.mjs dev（隔离化原测试端口 18128）、bash r3/build-fault.sh 均退出 0。后者仅专用副本注入，补丁 SHA 6d577f3f9ccdb111521909a4a109b072589a740ec8814ab16b0cb6d0cbafccb3，交付不含注入。Python 按原 uv 冻结环境合成配置执行 unittest discover 匹配 test_be028*.py 共 8/8。
- r3/ab.py verywide fixread focus all 退出 0，样本 5A23C2A454。三入口各七对超宽整数，去 JSON 键序后 HTTP、分页长度和总数、422 错误全等；超过 MySQL 可表达范围的合法正整数仍按既有脱敏 500，负数 422；大页码配 0 长度成功。另核 PW020 两种摘要键超长 422 均不回显。diffcheck.py 核 24 对权限、66 对有行分页与 SELECT 增量零差异，foundation/check.py 109 对一致。空表对照承接 8101666B73，未清空或改写旧样本。Chrome 真实 JS 5228 → C# 18128 登录、用户、质量列表、SPC 数据及统计、实绩和计划列表均实际 200、DOM 与路由相符，撤回三个质量表临时 S。
- 工作树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，未提交。先核 r5 formal-ref 1235 及文档 13 件零漂移，再用 fix1/integrate.py check、install、verify 逐件比对。fix1/desired.sha256 增量 32 件 97300927ba5eb75fd45ff14d47a49cf24516dca623da9f21dfeda2a2445af6d5，fix1/ref.py 合并旧清单、文档和 C# 源，1434 件 fix1/final-ref.sha256 摘要 08b640ce1a1b14a78566f0e004deb48a2e7da534dd37df7c7caebeb256391189，13 件文档的本地链接检查、git diff --check 通过。未更改其他 Python 文件、前端、迁移、依赖或外部环境。
- 返工正式增量（路径相对仓根，SHA256 先列，沿用上文不变的 r5 文件）：

```text
173ac287684f58e17d3fe16730718f957dca696dd8fc59206ebd07d9a53d0bda  platform-world/backend-csharp/Common/Errors/ApiInput.cs
75faeca30a8c77c014c63d2fa7473490b2551b92376e305e2f03e342faeea90b  platform-world/backend-csharp/Common/Errors/AuthenticationBoundary.cs
46fa096c52bec27f202b159d97a4f0f1807fa7562f647879ae113978e59b7ec9  platform-world/backend-csharp/Common/Errors/TaskFailure.cs
045164af3adf035ccaf1ff10c38d8feed50e1089bd1673233db646182dcb2991  platform-world/backend-csharp/app/Acquisition/Endpoint.cs
d1f0822da310129d5bb146c45a3d36853f447b559ac9e2a752056ebef517cec3  platform-world/backend-csharp/app/ControlAgent/Gate.cs
ab91aea3cab928bcf93c4fca3904e8b10e63f164eb070c25764ad8b75949d720  platform-world/backend-csharp/app/Energy/Endpoint.cs
99aa698dea6e717d195eba3d410c2ce0fbe6063b5f65949460da102d1e6009a3  platform-world/backend-csharp/app/Energy/Input.cs
b2f70bc95e2f0117ba230439d6623e21e5d9fb3817aea280b5524c1ba821ad5a  platform-world/backend-csharp/app/Maintenance/Inputs.cs
53690b33309f7ecf59f23025d4df166e32a3265f902452a130b43853b40c4dc7  platform-world/backend-csharp/app/Maintenance/RecordEndpoint.cs
9ea9668197ff319cd3970475df2a7bd56df94a03ecb5982f6f93575671ee8a09  platform-world/backend-csharp/app/Observation/Endpoints.cs
58a6ba386f261665b7997e94c75d60910247e160884f060997ed1bc964c75981  platform-world/backend-csharp/app/Project/Contract.json
752eecb338dc2bed6947e09593e47d2fe3afec1a2ff342aae002bb137ff74374  platform-world/backend-csharp/app/Project/DataEndpoints.cs
f40125e06b6d7bb445551b1f27df9ace565d76c69b5ef5369e98c8cc90d5ed13  platform-world/backend-csharp/app/Project/ProjectData.cs
5011891b810f9e4bcc73a816aa3dbbeeff1e61ac87860b0b19adc58b511882ee  platform-world/backend-csharp/app/Quality/Endpoints.cs
7a9e9e73014a29b4919e770b49b4131bbffbdcb2b6c405ac217c7abe27bdd0ac  platform-world/backend-csharp/app/Quality/Spc.cs
aa6525a3dc1083fdcd1c0cfab5c07cdf20907d4b147a9188f38a43bb2a7b34f3  platform-world/backend-csharp/app/Scheduling/SchedulingEndpoint.cs
b07a826e53569d5c75598a24bc6b80204c4ccbe6dc55b6beb31f955a57454b66  platform-world/backend-csharp/app/Scheduling/Validation.cs
b7e0582a3baac7c63def1c582969393290b4937c2c3438671328af053e6a1575  platform-world/backend-csharp/app/System/Contract.json
98f2b3ccceda5b90ba5d2400964701f9fae06d6076abbce475ad4b964d7a1164  platform-world/backend-csharp/app/System/DataEndpoints.cs
048b366ac2e1f23e6d02e7d37667fe36c885cb9b7c488062ab2890728fefaf57  platform-world/backend-csharp/app/System/DictionaryData.cs
c59c8abbc2c9b184e1aeeb2ffa122bc726d594daca5c55e4c813c3eaf0c3b0a3  platform-world/backend-csharp/app/User/Endpoints.cs
a12ffbc1e9f302add5585cde8db28948c2e941b34c172a49b316357ad2731c6b  platform-world/backend-csharp/app/User/Management/DataEndpoints.cs
f71607cdb723068c5798026b0008b90bbd28375e98576e6a0bedbedf0d582e89  platform-world/backend-csharp/app/User/Management/Endpoints.cs
adb571246d6d1b9d521e4a0535af5b273004b8df9337fc7ccfd4964c957bcdf7  platform-world/backend-csharp/app/User/Management/FoundationEndpoint.cs
ee80ff0db0bb64864981989de1f8c556bd9717f3529acad8a1a4003a33da0aa0  platform-world/backend-csharp/app/User/Management/FoundationInput.cs
baf78463e9c9ebba07a68cac95efa366dff05dce53b0711e6d1dc8597b398e88  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/RequestValidationTests.cs
639e71a7cdc9bc01cb924d570e7357db440afaea71e68f0b52b1ee090a48df69  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Energy/ParityInputRegressionTests.cs
5fe94504ac1deca9e63855b4aa4f4d603b6726e43ff8bcb96f57a17d615da095  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Foundation/RepairFoundationValidationTests.cs
f04d9a744e548558f33466a56ac08e3d7c5c8b769d0ef7dccf384440ebf5bdb2  platform-world/backend-python/app/project/api/routes.py
97eb3bb67aa5ea2a2819fd52983381b1771ef9ab046d39e1cfa2ae081443a933  platform-world/backend-python/app/system/api/routes.py
641483e7b75da124c9de3bf63cd9925a99fa85bfd9e29ec06222f12eb888af6c  platform-world/backend-python/tests/test_be028_negative_pagination.py
f4bf358036e4ff04ce959f191b1d5cf9f4d0199fa8b964d21dc9413fc117028d  platform-world/backend-csharp/CODE_INDEX.md
```

### r6 最终候选自检与资源

- fix1/r3/step.sh process legacyB deniedB mismatch fault strict timezone before after audit session（bash，ROUND028=1）退出 0。进程缺项、错标记等拒启，legacyB 和 deniedB 均双端各 57 次；身份不符拒绝、缺权和本轮锁等待断连均按新键核账无残留，严格模式与时区恢复。独立故障副本提交前、后、审计样本 FAULTBEFORE2BD99C0F2B、FAULTAFTER3F8195D9CE、FAULTAUDITFBA1C16BFC，正式程序集回读 0、1、1。会话 88901D1276 两端登录、刷新、退出、即时降权与禁用生效。真实退出后原票各 6 次三入口正负页均 401 且单一 Bearer 挑战，目标 SELECT 计数增量 0。四组合自然到期另见上文。
- bash fix1/r3/roundfinal.sh H L eoff 退出 0。H C01DE034FA 两向 HTTP、边界与 SQL；L 430CEC1119、A77CEF24E2 分别核管理员实际 77 表、两侧 76 模型零缺失，权限无 DDL，status、initialize、upgrade、status 均按角色，零创建，撤列级读取后两端各可见 9 表。关闭排班 B5E98C8671 的限定模块导出 90 路径，最后一次 cs-schema.json 是此配置，不可拿它比对全量。全量 182 路径双文档一致来自 step6、H、L，逐项合同参考 performance/schema-r6.json，最后增量未改 OpenAPI。历史批次与后续增量的统计各自独立。
- F01 有效词法、声明顺序、独立字段错误按上述 HTTP 及直接测试完成。F02 原 500/503 不再作为交付目标，依 r6 §12 统一 SQL 前 422，保留长度 0、原成功表示、非目标边界。F03 校验位置、聚合、日期及敏感输入处理按 253、98、109、24 和专项结果。F04 受限 19 个错误与补权后 15 个 200、4 个详情 404 分列，PW010 先验输入；未一概转换未识别依赖异常。上述为 Development 自检。比较限已列状态、选定错误字段、业务结果及受影响范围，未宣称任意输入逐字节等同。
- 自动审批拒绝沿用测试 HOME 执行停服与销钥。改为原生 HOME 下核实名为 jason 的当前用户，再以绝对路径执行 fix1/r3/retire.py，退出 0。核 UUID 与完整容器 ID、网络、专属卷及挂载、账号授权和空闲端口。锁 py、web、fixture、migrate，停止 a342e7ac4c558113f202865c4ff42b7a8776cf618b023aa9496641f8b4d7e55d，删除六件私有密钥及登录材料和两份经目标核验的 profile，临时 User Secrets、消费授权文件、前后端进程和浏览器已退，3329、5228、5229、18028、18128 全释放。无常驻环境改动。
- 留存本任务 .local/ARCH-BE-028/dev/（含 fix1、冻结前像、依赖、测试与私有取证），已停 be028-dev、be028-dev-data 和 be028-dev-net。只为追溯、独立差异核查和条件重建，统一终验后按 §5 复核当前归属、证据、挂载与无依赖后定向回收。禁止复用、直接重启或把私有日志交付为公开材料。

## developer_handoff · ARCH-BE-028 r6

- 交接正式未提交工作树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，批准 spec SHA256 8ab91b44f6569318d7cdad86bcd57a2e2b03827fd84bca8dcbf22bf33fbdf8cb。QA1 原 checklist bec2fd78b2d57354bf3a2b91626f83f5f79b6e1e2812105be04560cd41021107 原样保留。正式 1434 件末次 shasum -a256 -c 全通过。完整范围为先前 r5 交付叠加本节列明增量。未发布、未接真实库或切换服务。
- 请新上下文 Verification 以 §11、§12 和本候选为准，独立资源独立样本。参考 .local/ARCH-BE-028/dev/fix1/qa.md（58bf7260e1d5c9784317668aa55b875b2f40558d149da7abceabe2dff98f1b85）提取无副作用断言，禁止直接运行 DEV 脚本。按 §11 核 240 全量清单与规定页面和风险抽测，以及 §12 三入口和 F01–04 新旧差异。原版中间快照与未变页面已核证据按 §11 条件承接，不要求无差异整套回放。QA 仍须独立给出结果，终验由 Human Owner 决定。
