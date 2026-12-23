Task ID: ARCH-PW-005
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r3 A+B 返工已交 fresh-context Verification，复验 F-R3-01 和镜像排除，C 未批准
Workflow Mode: STD

## r1 A+B 开发记录（dev_blocked，以下至 r2 标题均为历史）

基线 170186511a71172e9e88b63e895ea77324f19158，正式工作树，保留并行 BE028 等差异。仅开发自检。C 未授权。

- AC01 复现路径为 main.py --maintenance schema → bootstrap_or_migrate_schema。已有 alembic_version 零行与业务表时 versions=[] 仍进 upgrade，空库未预核身份即创建版本表，末次 e4122104c101 要求的 plc_facts_maintenance 也未传。预期全部非空拒绝，身份与权限及证据前置，空库完整升级。
- AC02 在 /app/app 下四个配置加载器的 backend.parent 为 /，故 /run/pw/*.json 全被 is_relative_to 拒绝。生产 Compose 默认发布后端、固定镜像名且无私有只读挂载，无法安全并行换配。
- 镜像首次 GHCR 获取匿名 token EOF，重试已解析固定 digest。构建在 apt 获取 gcc-14-aarch64-linux-gnu 时超时重试，运行包仅需锁定 wheel，改为校验固定基础镜像时区并禁用源码编译。

## AC01 阻塞，禁止沿用 r1 候选部署或重跑

实际迁移完成 19/40，唯一当前版本 da6c32f8a701，63 张表含版本表。第 20 份 d8f2a4c6b915 的 _target 在同镜像只读复查通过，_metadata_access 抛出 observation receipt migration requires global database object visibility。该文件 149–156 行和 c716ab3d90ef 第 77–95 行都明确要求全局 SELECT、SHOW VIEW、TRIGGER、EVENT。TRIGGER、EVENT 可跨库改对象。r1 限单库迁移，历史迁移不可改。未授予以上全局权限，未绕过，未续跑。当前候选预检仅接收全局 USAGE 加目标库 ALL，尚不能在首条 DDL 前识别这种历史依赖冲突。手册亦未解决此冲突。停在此处交 PM 决策，尚不能交 fresh Verification。

## 正式工作树与 DEV self-check

- 相对 platform-world，本人已整合 backend-python/{.env.docker.prod.example,Dockerfile,alembic/env.py,scripts/maintenance/bootstrap_or_migrate_schema.py,app/task/eligibility.py,app/equipment_observation/profile.py,app/plc_facts/consumption_config.py,app/plc_facts/v2_config.py}、deployment/python-typescript/{docker-compose.prod.yml,.env.prod.example} 及本 tasks.md。文档同事整合 deployment/{,python-typescript/}README{,.zh-CN}.md 与 docs/python-typescript-operations{,.zh-CN}.md。未提交。无历史迁移改动。工作树 git diff --check 对改动跟踪文件返回 0。git ls-files -z + tar 取 Python、部署及 TS 受控文件，更新候选后 cmp 核对改动 Python 文件未见差异，含基线时已存在的 BE028 跟踪差异，未动这些文件。尚无整包一致性结论。
- Mac arm64，desktop-linux，Compose v5.4.0。下述临时命令目录为仓根 .local/ARCH-PW-005/dev/r1。bash build.sh pre、retry 分别 1（GHCR EOF）、1（gcc 镜像源连接失败）。bash build.sh a、a2 各 0，使用 docker --context desktop-linux build -t pw005d-r1:<标识> platform-world/backend-python。a 首次维护返回 2，主程序模块预检拒绝 common.private_profile 新导入，已撤回辅助文件并在四处原位修复。a2 manifest list SHA256 a66803fbadc27d1bedf7a1bfa2fdfa7f57807ff39ca0fb5da20838fb4f3a32af。固定 Python、Nginx、uv digest 见模板。未验证 amd64。
- python3 setup.py 首次 1（网络不存在提示解析），更正并检查解析后的挂载和冲突后 0。使用 docker --context desktop-linux compose --project-directory "$PWD" --env-file "$PWD/stack.env" -p pw005d-r1，按顺序 -f 指定 platform-world/deployment 下 docker-compose.database-only.yml、docker-compose.database-only.prod.yml、python-typescript/docker-compose.prod.yml 和本地 overlay.yml，config --format json 后 up -d --wait mysql。resolved.json 脱敏摘要 2e8045e7f4349e564b0535e504ba7b2b660a2fb6da433bb179acd797fc25b4dc。MySQL 8.4.6 arm64 镜像 869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9，无宿主端口、无网关覆盖、专属内部网络，独立查得 UUID b34b12de-fe79-11f1-8fa2-ae5e10835db1、schema pw35930a852e95、mysql:3306、偏移 28800、migrator@% 单库授权、无表。专属实例 log_bin_trust_function_creators=ON。未启动业务端，写入已停止。未触碰 3307 或其他栈。
- python3 prep.py 0，私有合成输入写入独立 Linux 卷 UID 0 文件 0400，证据目录 0700。python3 migrate.py → compose run --rm --no-deps --env-from-file maint.env -v pw005d-r1-evidence:/evidence backend python main.py --maintenance schema 返回 2。日志 migration.log SHA256 43abb69ad218af79ef597a4b3f45d60d2809fbbfd4e68cb98a059b23d03c35f1。只读复查命令 compose run -T --rm --no-deps backend python - 核实上述异常，/run/pw 只读挂载下四个实际加载函数均返回真值，app.openapi() 导出成功；后续 routes JSON 解析 Extra data 导致整组退出 1，路由未核销。
- 文档与 TS 同事反馈。dev/docs 从基线 git archive 提取 TS，git diff --exit-code HEAD -- platform-world/frontend-typescript 为 0。Node 22.19.0、pnpm 11.11.0。pnpm install --offline --frozen-lockfile 1，常规联网失败，提权 pnpm install --frozen-lockfile --fetch-retries=1 为 0。按样例生成 env，显式双角色 plan.list、排班开启，pnpm check:modules、pnpm check:access --mode production、pnpm typecheck、pnpm test:modules、pnpm build 各 0，39 路由 11 组，164/164 测试，chunk 超 500 kB 警告。另用 business/inputs/role.env 生成 dist-a、dist-b、dist-off，各 check:access 和 build 0，manifest SHA256 依次 bcee7e0b5ef1c7c0061376026c6455c97ca02d04b1d75e3c63ac8004eef001ba、7272e9f068019328a82173119a18539e1c97c344dc94def307134c65f388d2f1、b5db1d781e479466c3343f80086ae2e5380239035461e3fda5f840bcc54ea10d。文档静态检查 Python pathlib+re，294 链接和 16 组双语命令一致。
- 业务同事 dev/business 下 python3 profiles.py、内存 compile(run.py)、node --check browser.cjs、node browser.cjs list 各 0。初次 py_compile 缓存路径受限。仅准备脚本和合成输入，未执行 SPC SQL。未完成 AC01 剩余负向验证、完整结构、用户初始化、AC02 负例及角色和 Web、AC03 业务实证、AC04 恢复演练、Windows 或现场测试。C 未执行。未启动 QA。

## 资源收尾

compose stop mysql 返回 0。docker ps -a 按项目标签及名称分别复核，均只剩 pw005d-r1-mysql Exited (0)。一次性维护、只读和复制容器已 --rm 回收。后台构建均已结束。Web 预留 127.0.0.1:18595，未启用。保留该停止容器、pw005d-r1_default 网络、pw005d-r1_mysql_data、pw005d-r1-profiles、pw005d-r1-evidence 卷，镜像 pw005d-r1:a 和 :a2；保留 .local/ARCH-PW-005/dev/{r1,docs,business}/ 下私有合成配置、快照、脚本、日志、依赖和 dist 供阻塞复核。禁止复用该半成品库、凭据或提交私有输入。待终验且证据持久化后依授权定向清退，保护其他任务和共享缓存。

## r2 A+B 开发

仅按第 9 节为独占全新实例授予临时全局权限。r1 不续迁。历史权限检查、触发器和迁移不改。

- 真实 API 首轮复现。重复 POST system/dictionaries（dictType=pwcolor）唯一键冲突返回 HTTP 500，回溯含参数；GET quality/spc/data 的 endDate 等于 15 点采样当日时结果 0 行，数据库 AVG=1.02。需将重复写入转为显式冲突、按自然日含末日筛选。生产日志新文件为 0644，改为新建 0600 并验证轮转。后端数据库异常不应输出 SQL 绑定参数。
- 正式工作树 HEAD 170186511a71172e9e88b63e895ea77324f19158，未提交。延续 r1 所列文件，另改 backend-python/{app/system/api/routes.py,app/quality/crud/async_quality.py,common/log.py,database/engine.py}，新增 backend-python/tests/test_pw_production.py 和 deployment/python-typescript/verify_empty_mysql.py，更新仓根 CODE_INDEX.md。并行 BE028 及其他任务变更未改动。r2 干净快照以受控文件加本批新增文件构建，最终同步 BE028 的 app/control_agent/services/async_authorization.py 后重新构建候选 1、2 并回测签发校验。下述路径以 .local/ARCH-PW-005/dev/ 为根。r2/source.sha256 覆盖 914 项非 MD 文件（含模块测试等），清单 SHA256 cc0cb99ce029096ae9a441f4739803f4b46f00d6cea500bb2f825008c4157ee2。与正式源码逐文件核对无差异。正式部署只使用源码和锁文件。r2/ 临时文件不纳入交付。
- 生产前端、后端均按各自锁文件。dev/docs 静态及三份 TS 构建结果见 r1 记录，TS 源码未改。r2 六份双语手册修正专属网络、DBA 管理连接、授权、收权和恢复指引，文档同事 pathlib/re/ast 检查 294 链接、22 组代码及内联 Python 语法通过。对照实测，Windows 拆分 Compose 项目并通过外部内部网连接，开发使用单项目叠加覆盖，二者同为仅 Web 使用附加网桥。git diff --check 对跟踪改动返回 0。verify_empty_mysql.py 裸执行只显示帮助。未在 Windows 实机执行。

### AC01 实测与安全窗口

1. 在 r2 目录执行 bash build.sh a、python3 setup.py、python3 prep.py、python3 window.py、python3 export.py、python3 launch.py，均 0。使用与 r1 同一模板顺序，覆盖 ports、extra_hosts、MYSQL_USER/PASSWORD 初始化项、MYSQL_ROOT_HOST=localhost、独立卷和镜像路径。先查 Docker context desktop-linux、镜像、占用和最终 config。DBA 容器内独立 socket 核查 MySQL 8.4.6、172.27.0.0/16 独占内部网、仅 mysql 网络端点、仅 4 系统库与 pw15d4078d8d65、4 个系统账号、无未知会话及业务对象。独立登记 0c0037fb-fe7b-11f1-8ce7-fa8de5838fac、3306、+28800。专属卷上设置 log_bin_trust_function_creators=ON，未操作现有实例。应用和迁移均无 root 密码。迁移操作号在临时配置沿用 PW005d-R1 字样，证据文件名 r1.json，实际为 r2 独立实例和新卷、不同 UUID；下轮请单独命名。
2. window.log。限定 migrator@172.27.0.0/255.255.0.0，锁定无权 → 目标库 CREATE,DROP,ALTER,INDEX,REFERENCES,LOCK TABLES,INSERT,UPDATE,DELETE，加直接全局 SELECT,SHOW VIEW,TRIGGER,EVENT → 解锁。生产镜像 python main.py --maintenance schema 独占连接逐步 upgrade，40/40 唯一 e4122104c101，77 表含版本表。acq_plc_facts_history.ingest_contract 为 ascii_bin 可空 varchar(16)。migration.log SHA256 69cda585e287b3139f77e462bffab2d57b0e9c013857ecf7b3f5ed9761f6e963。e8c6b2a4d019 持久证据 direction=upgrade，0 行，文件 0600。管理侧 finally 锁定、断连、撤权，复核无会话、无全局权限和库级授权。3 个触发器的定义者仅持 history 的 SELECT/TRIGGER、acq_consumption_activation 与 acq_consumption_streams 的 SELECT、acq_consumption_events 的 INSERT。锁户登录被拒。
3. 日常 pwapp 仅 SELECT,INSERT,UPDATE,DELETE。bootstrap-users 单次 env 开关，reset 关闭。created → exists，密文、角色和 active 无变化，日常容器无初始化密码。临时 SPA 栈本次由登录后 HTTP 建主管与操作员。DML 身份仅向空 quality_spc_measurements 插入 15 条原始测量（business2/spc.sql）。实际写入及消费触发器工作，history 更新、删除均返回 1644；重启及恢复后复核。
4. 正式 verify_empty_mysql.py --role dev --image sha256:<完整镜像ID> --scenario 每次使用新实例，独立预核，所有脚本退出 0。success 40 步，interrupt 第一份提交后停迁移容器 137，管理连接回收权限，wrong 错 UUID、denied 缺全局授权、missing 缺证据变量、busy 另一连接持 GET_LOCK 均返回 2，SHOW TABLES 空。extra 检出第二业务库，未授予任何迁移权限。已授权各组锁户后实测 3118。成功组与负例使用 b，busy 使用最终 candidate1。实际业务库以日常账号重跑入口退出 2（权限拒绝，未重新授予 DDL），head、表数未变。按 r2 禁止给非空库提权，未在带版本表零行、多头、未知版本、缺版本表等非空部署重授全局权。四类非空对象拒绝另有单测。未在半成品原地续迁。

### AC02 和 AC03

- r2/backend 实际使用 r2/platform-world/backend-python。首次 uv sync 因沙箱缓存退出 2，提权 uv sync --frozen --offline --no-install-project 0。最初 pytest 两失败（漏提取已跟踪 contracts、旧用例硬编码 /private/tmp），补入受控 contracts 后新增单测 Mock 不可迭代，修正后 TMPDIR 指向 r2，uv run --frozen --offline --no-sync python -m pytest -q -m no_db -k 'not business_runner_accepts_only_guarded_previous_and_successor' tests/test_pw_production.py tests/test_logging.py tests/test_plc_facts_v2.py tests/test_role_api_permission_startup.py 0，123 passed、1 上游 skip、1 deselected。后增 4 个非空对象用例，单独重跑 test_pw_production.py 11 passed。被排除旧用例要求 /private/tmp，与本任务临时路径规则冲突。
- 实测仅 internal 网络时容器健康但实际 inspect 80/tcp 为空，curl 7。单为 Nginx 加独立 web bridge，保持 MySQL 与 backend 仅接内部网络，inspect 仅 127.0.0.1:18595 → 80。curl 200。容器内服务根和 health 各 200。httpcheck.log 证实深链同 index，no-store，静态资源一年缓存，资源缺失及未知 API 404。b 镜像新日志 0600。生产 stdout 72 行、落盘 629 行逐条 JSON 解析，无合成用户、JWT 密钥、数据库及消费者密码。loads.py 在独立 Linux 只读负例卷测试四个加载器，每个关闭、缺失、畸形、超限、宽权限、非本 UID、链接、目录、越界、/app 拒绝且有效值通过。小阈值轮转保留正常和错误日志各 3 份，均 JSONL 和 0600。旧实绩采用链未重挂。
- API 来源为同镜像 export.py → openapi.json、routes.json。business2/audit.py 初次漏服务根和健康，修正后 0，240 公开操作、54 组、51 个 Integration 与索引对齐，另 4 退役 410、37 隐藏兼容、8 文档 GET/HEAD，共 289。business2/routes.tsv SHA256 ccd6b0a2eee4d8bab39a4924300dc90ea0d9a74204fdf49d41040611bbcbdfbc。仅合成输入；公开 Integration 无用户认证，必须由受控来源和网络隔离，未授权外网。
- 逐操作请求、状态、失败和恢复记录见 business2/{evidence.log,browser.log,ui.log,reread.log,expiry.log}。最初用户软删、排班和维保 HTTP 200 包裹 404/409 的断言不符；按实际合同分别检查业务码后重测。两个真实问题由 b 镜像修正，重复字典 409，TA1 当天 15 点平均 1.0200、sigma 0.0141、TC4 0。字典与条目增改关联查删，项目 PW5Project 三类查询；用户 4、5 为禁用软删。JWT、退出失效、权限直访、主管/操作员、控制授权 3 操作、schema status 和未授权维护拒绝、退役路径均执行，未调用有权补表。
- PW5-001 计划实绩共用 A5 与长度 12，priority 7，design 和 measured 分离，完工再省状态回 running。质检 1 reviewed；排班 PW5 三条，externalRef=pw-next 重放同 ID 3、异载荷 409，02:00 夜班；维保三组业务各留 1 行。PLC-A DB21 序号 10/12/11，v2、v3 与重放冲突，最新 12。消费工具七操作、双 ack 及租约超时 409。设备 1、监控 2、能耗 3 行，四卡片选 pwObs 得 97/98/99/100，设备范围外 403。pwMeter 100 → 108，用量 8 × 单价 0.75 独立核算 6。
- node browser.cjs roles、all、expired、503、off。真实浏览器 39 条含 3 跳转，另验 login、角色 10 路径、禁用项、SPC CSV。过期会话刷新回登录。后关前开时排班公开 503、私有业务 503 及错误界面，禁用 PLC 六 GET 均 503。switch.py both-off/front-off/restore 和业务脚本验证双关、前关后开、恢复。r2/api-restore.log 全模块读回。生产未设 dev 代理和 mock。页面覆盖不等同每个输入和按钮穷举，模拟设备和消费者不代表现场。

### AC04 恢复、回切及平台

- python3 httpcheck.py 0。PW5Unknown 只提交一次不读取响应，随后独立列表对账仅 1 笔。断库期间已登录计划 GET 503，保卷 start --wait 后用户、采集、计划均 200。check.py 以 DML 身份执行 business2/keycheck.sql 及拒写检查。fixed.txt、restarted.txt、restored.txt 逐字相同，SHA256 2d2a83ebd7866b6e298014ebb81fff6e05a4d50a09857171b10aceb5fc2f8db7。
- 停写后 backup.py 首次因客户端字符集退出 1，显式 utf8mb4 重跑 0。专属备份账号完成后撤权锁定。mysqldump --single-transaction --hex-blob --no-tablespaces --set-gtid-purged=OFF 生成私有 backup.sql SHA256 385a9711b1cd6786ca01fda6015f4f858877e403b20bcfbd23179790e4b82cfb。停源实例，独立新卷 UUID e113bf95-fe7c-11f1-93e8-866e15396a47，recover.py 以限制来源、仅目标库的非 root 账号导入后收权。SHOW CREATE 严格文本比对有 5 表显隐式 CHARACTER SET utf8mb4 差异，首次退出 1。仅归一化相同 utf8mb4_unicode_ci 的该标记后 reconcile() 0，77 表结构与逐表行数一致。另查询 information_schema.columns 共 750 列，类型、字符集、排序、默认值均相同。plan_dispatch_attempts.active_target_key 生成式中 claimed、exception 的 introducer 从 _utf8mb4 变 _ascii，列仍 ascii_bin；对原值、大小写变体、其他值及 NULL 共 5 组表达式比较一致。原始 source-columns.tsv 和 target-columns.tsv 保留。恢复后核对定义者、触发器权限、拒写、全模块 HTTP、三个角色，真实新写 PW5Restore 仅 1 条。停止恢复栈后启动源实例。未清空或复用 r1。
- 同源码构建两份，标签 org.opencontainers.image.version、公开 APP_VERSION 和 TS 名称不同。release.py back → second → back 各次重建后 inspect_release.py 与 business2/run.py restart 均 0。rollout.log 记录 candidate1（1.0.0）镜像 9d89db530ae1eac113502e44b60c238d6a8b8f618746621cdf007767bc6fe3da、index a7e4c75777f31a37301a5a9063f44d96ec82eedbe43a1d6fcc21eeaec52b3390；candidate2（2.0.0）镜像 4ecb46c6e872afa078a12e4094f4e339c5917d2bf60ad07e9fa9de0b506ca8fb、index 4574ac0e9c329aa4ec617e2c8aa68c089788d6bf9a3e452d09ab8e1fd87f3ac0。最终 control-latest.log 授权通过及游客 401。仅证明同 schema 替换，不证明旧系统兼容性。
- 原生 Mac arm64、Linux arm64，未模拟 amd64。Docker image inspect --platform linux/amd64 按固定索引查得 Python 00af38ae2ed3、Nginx 62223d644fa2、MySQL c296d65ee6ab 描述符 ID，Architecture 字段为空；在线 Docker Hub manifest inspect 未取到清单。uv 官方索引 imagetools inspect 明确 linux/amd64 05d3c6acac66。未在 amd64 执行构建，Windows 仍需实机核镜像和平台。未授权 C、真实库、设备、3307、现场部署或发布。

### 独立重演入口与限制

1. 正式脚本 deployment/python-typescript/verify_empty_mysql.py 只用于获批隔离验证。独立干净源码覆盖含未跟踪的获准新增项，对照 r2/source.sha256。使用新镜像名在 platform-world/backend-python 执行 docker --context desktop-linux build -t <新名> .，从 docker image inspect --format '{{.Id}}' 取完整 sha256:ID。在 clean snapshot 执行 python3 platform-world/deployment/python-typescript/verify_empty_mysql.py --role qa --image <ID> --scenario <场景>。场景 success、wrong、denied、missing、extra、interrupt、busy 每次新项目，脚本核对模板、网络、对象、会话、账号、授权和撤权，停止后保卷。它不启动 Web。失败先审资源台账，禁止续迁。
2. 完整运行业务用双语 Windows 指南的独占原则，另建 QA 专属项目。临时开发验证辅助代码只读参考，不是生产依赖。可在 .local/ARCH-PW-005/qa/ 下另建 r2、docs、business2。仅取 dev/r2 的 setup.py、overlay.yml、build.sh、prep.py、window.py、migrate.py、launch.py、export.py、check.py、switch.py、loads.py、httpcheck.py、backup.py、recover.py、back.py、restoredcheck.py、columns.py、release.py、inspect_release.py，以及 dev/business2 的 profiles.py、run.py、browser.cjs、spc.sql、keycheck.sql、audit.py 和公开 role.env。不得复制开发凭据、env、既有卷、激活配置、closed、uuid、subnet、数据库、dist 或镜像。对照代码替换全部项目名、18595 及操作标识为新值，重新检查空闲及 collision。若多层快照，校正 audit.py 的合同路径和 Playwright 路径。用本角色新密钥、权限文件、账号、锁定依赖和真实前端构建。相关辅助代码只用于减少重复录入，QA 必须自主核对每一项。
3. 人工先建受限目录和本角色 users.json（pwadmin、pwsuper、pwoper 的不同强密码不超过 20 位），business2/inputs 下角色权限 JSON，business2 中运行 profiles.py 生成新授权文件。r2/platform-world 放拟交付文件，docs/dist-a、dist-b、dist-off 用独立构建。先 setup.py，独立从本角色 DBA 侧登记 uuid 和 subnet 两文件（后者用 network/netmask），确认关闭其他写入，prep.py → window.py → 核实收权锁户 → export.py、launch.py。不要单独运行 migrate.py。browser 和 run 脚本从 business2 执行，按 accounts roles lifecycle projects dictionaries config production quality spc control schema unavailable、schedule maintenance sources facts prices energy equipment observations consume 顺序，浏览器 roles、all，之后 off/both-off/front-off/restore 各阶段的请求见前文。check.py <结果名>、httpcheck.py、backup.py、recover.py、restoredcheck.py <结果名>、back.py、release.py 与 inspect_release.py 依次核验。辅助脚本按具体运行环境检查路径、镜像与前置配置，切勿在开发目录直接启动。若中断先按正式手册独立管理侧撤权。所有阶段结果独立记录。

### developer_handoff 与资源

ARCH-PW-005 r2 A+B 交 fresh-context Verification 独立核验，正式改动已在当前未提交工作树。上述未覆盖项尤其非空多种异常版本实体、旧用例和 amd64 平台证据待独立复核，不给 QA 或最终验收结论。C 和现场均未做，当前开发临时端口不可用。保留现有并行差异。

已回收 --rm 的复制、初始化和只读容器。所有开发业务、维护和数据库服务已停。最终 compose stop 首次主 MySQL 退出 137，inspect 非 OOM；已单独 start --wait 复查 UUID、head、77 表、2 计划、迁移账户锁定，再 stop -t 120，Exited 0。开发主项目 pw005d-r2 保留 -backend-python、-frontend-typescript、-mysql，恢复项目 pw005d-r2-restore-mysql，网络 pw005d-r2_default、pw005d-r2_web，卷 pw005d-r2_mysql_data、pw005d-r2-restore_mysql_data、pw005d-r2-profiles、pw005d-r2-restore-profiles、pw005d-r2-evidence、pw005d-r2-bad-inputs，镜像 pw005d-r2:a、:b、:candidate1、:candidate2。独立脚本实例项目前缀 pw005-dev-，后缀 7babe0e879（中断）、a48d53a877（错目标）、ad67fd0776（授权不足）、bc8c95059a（缺证据）、c329bee3e6（额外库）、b8829d2a01（全链）、1920a88629（并发）。每项目 _default 网络、_mysql_data 卷、-mysql 容器；除额外库组外另有 -evidence 卷和 -migration 容器，并发组另有 -migration-lock。全部已退出，专属资源明细见 r2/.local/ARCH-PW-005/dev/<项目>/resources.json。保留 .local/ARCH-PW-005/dev/{r1,r2,business,business2,docs}/、前述 r1 资源和本轮专属现场用于证据与复核，终验且证据持久化后依授权定向清退。

## r3 A+B

r2 dist-a/assets/index-EUT3hQ3d.js 含 VITE_PROXY_TARGET 与开发地址，原因是 Vite 暴露整个 VITE_ 前缀，页面动态读取 import.meta.env。

### r3 变更及 DEV self-check

正式工作树 HEAD 170186511a71172e9e88b63e895ea77324f19158，未提交。相对 r2 增量为 platform-world/frontend-typescript/vite.config.ts、platform-world/deployment/python-typescript/README.md 和 README.zh-CN.md 及本 tasks.md。保留 r2 全部交付及历史证据，前述 r2 handoff 仅为历史。无共享模板、迁移、其他任务或 Git 写操作。

- 在 Vite build 阶段仅向客户端暴露 API、超时、Mock、角色页面权限、排班、名称、副标题和品牌参数。开发服务器保留原代理配置及环境加载机制。生产登录演示继续由原编译开关强制关闭。双语 Windows 覆盖已删除触发器信任启动参数。只允许本任务两轮 Mac 全新独占验证与同条件恢复实例首次创建使用；现场必须独立批准，binlog 开启而信任关闭时在授权和迁移前停止。
- 临时目录 .local/ARCH-PW-005/dev/r3。git ls-files -z platform-world/frontend-typescript 经 tar 取受控文件及工作树本次改动，逐一与正式源文件核对一致。Node 22.19.0、pnpm 11.11.0。当前 921 项清单 r3/source.sha256，摘要 056bf53ca424218f4c748ce640f350a268b8aabfd4d14dbc51cc22119cf96075。覆盖 r2 原 914 项（仅 vite.config.ts 字节变更）和 7 份入口文档。仓根执行 shasum -a 256 -c .local/ARCH-PW-005/dev/r3/source.sha256 复核。
- 快照前端目录 cp .env.example .env、cp .env.production.example .env.production，pnpm install --offline --frozen-lockfile。进程设置 VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","performance.list"]'、VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]'、VITE_SCHEDULING_ADOPTED=true。pnpm check:modules、pnpm check:access --mode production、pnpm build、VITE_PROXY_TARGET=http://r3-invalid-proxy.invalid:19876 pnpm build、pnpm typecheck、pnpm test:modules 均返回 0。39 路由、11 组、主管 2 页、操作员 1 页，164/164 测试通过。两次 dist 分别留作 default、inject，diff -qr 返回 0。每份 107 文件共 2,895,707 字节，逐文件 SHA256 排序清单摘要同为 61ed8e587537072bb53e9474007be591c01c448190bef5cb9d3dd5da7963dce9。
- 另开干净进程 VITE_SCHEDULING_ADOPTED=false VITE_SYSTEM_NAME_EN_US=PW-R3-Off VITE_REQUEST_TIMEOUT=18373 VITE_PROXY_TARGET=http://backend:8000 pnpm build 返回 0，留作 off，确认新名称、超时、/api/v1 进入产物。三份逐文件原始字节扫描均无 VITE_PROXY_TARGET、http://127.0.0.1:8000 或对应注入地址。重演时每次构建后在 dist 执行 rg -a -F -e VITE_PROXY_TARGET -e http://127.0.0.1:8000 -e r3-invalid-proxy.invalid -e http://backend:8000 .，预期无命中。仍有 chunk 超 500 kB 提示。通过 node --input-type=module 导入 vite.resolveConfig({},'serve','development') 断言 server.proxy['/api'].target 等于进程注入目标，返回 0，未对该目标发请求。README 双语 20 组代码围栏一致，git diff --check 对三份增量返回 0。
- 开发先前在 r1、r2 使用启动例外时没有单独取得事前确认，Owner 在 r3 接受已发生事实。配置来源 dev/r1/overlay.yml、dev/r2/overlay.yml、dev/r2/restore.yml 和验证脚本生成的独占 override.yml。r3 仅对 r2 主库、恢复库逐个原样启动复核，docker --context desktop-linux inspect 确认项目、原容器和镜像、停止状态、原卷 /var/lib/mysql、独占内部网络无其他端点、无端口和原 Cmd 为 --log-bin-trust-function-creators=ON 后才 start。健康后在管理 socket 只读 SELECT @@server_uuid,@@log_bin,@@log_bin_trust_function_creators,@@version。主库 0c0037fb-fe7b-11f1-8ce7-fa8de5838fac 与恢复库 e113bf95-fe7c-11f1-93e8-866e15396a47 均读得 1、1、8.4.6，证实撤权和重启未关闭此设置。各自 finally stop -t 120、inspect exited 0。未重启 r1 或其他故障样本。先前首次启动没有逐库留存两变量原始值，只有启动配置、迁移前置和触发器结果，不能补称曾直接采证。未做 SET GLOBAL 或持久变更。

### r3 developer_handoff

交 fresh-context Verification 独立复验 r3 A+B。按第 10 节在本角色新实例首次启动和重启后分别直接留存上述变量。正式 verify_empty_mysql.py 为 Mac 独占验证入口，七个场景仍适用；Windows 示例不继承 Mac 参数。完整复验按 r2 重演说明，改用 r3 源码清单和独立新建 dist，勿使用 r2 旧产物。r2 Web 与数据库整链结果只作历史证据，本增量未重启 Web 或重复业务写入。此前披露的非空多状态、旧测试与 amd64/Windows 限制仍在。尚无本版独立验证、终验、发布或现场可用结论，C 未批准。

资源收尾：r3 两次只读重启的专属实例已正常停服，无新建服务或卷。保留 .local/ARCH-PW-005/dev/r3/ 受控快照、安装依赖、日志、摘要与三份产物及以上各轮专属证据，供独立复查，终验及证据持久化后依授权定向清退。未清退既有卷或镜像。

## r3 同版返工

保留首次 QA 失败记录。字典长度、显式 null 和缺父键在 flush 产生 1406、1048、1452 并返回 500。生产镜像 COPY app 含禁用 dashboard 的固定模拟实现。

### r3 F-R3-01 developer_handoff

保留首次独立 QA 的 qa_failed 结论，等待 fresh-context Verification 重新核验。正式工作树基线 170186511a71172e9e88b63e895ea77324f19158，未提交。相对 r3 首次候选只改 backend-python 下 app/system/schemas/system_dict.py（请求模型传入值的列长度、不可空、signed INT 检查，不改时间或响应字段）、app/system/api/routes.py（条目插入以实际外键为准，仅 MySQL 1452 回滚并返回 422，避免先查后写的竞态）、Dockerfile.dockerignore（只排除 app/dashboard/mocks/dashboard.py）及 tests/test_pw_production.py。加本 tasks.md。旧清单 921 项对照只有以上 4 项实现和测试变化，正式与构建快照逐字节相同。最新仓根 shasum -a 256 -c .local/ARCH-PW-005/dev/r3/source-fix.sha256 返回 0，清单摘要 9ed37956eda8777f4daf80177ce15e922d4fc0bed729ab5f5f84ffd9acdfa426。git diff --check 跟踪改动 0。

- dev/r2/platform-world/backend-python 中以本任务 TMPDIR 和原锁定 uv 环境执行 .venv/bin/python -m pytest -q tests/test_pw_production.py，17 passed，退出 0。含 1062/1452 不混淆、模拟 flush 时父键已删除、可空与省略、各长度与整数边界。未对两笔真实并发事务做定时竞态注入。
- bash build.sh fix3 构建 0，镜像内容断言 1。普通 .dockerignore 被 Dockerfile.dockerignore 覆盖，已撤回普通文件差异。bash build.sh fix4 和 python3 fixstart.py 0。正式镜像 pw005d-r2:fix4，ID sha256:6f70d7ecbaa8537e9a17c8324b9e5a0b76a5611799bc72c42541e6b2be0eaa86。docker run --rm --network none 镜像内 test ! -e app/dashboard/mocks/dashboard.py、test -f app/dashboard/manifest.py、test -d app/dashboard/models、test ! -f .env 全通过。生产应用实际导出 app.openapi() 和 289 条 routes 与原 JSON 对象相等，dashboard/stats 404。
- 开发轮仅使用原 r2 主库。先验项目停止、回环空闲、独占内部网无端点、无发布、原镜像/卷/启动参数，再原配置 start --wait mysql 并核 UUID、版本、时区、head、锁定迁移账号、权限及零迁移连接和 pwapp 仅 DML。用 r3/default 与新镜像重建应用。未授权、迁移或访问其他库。python3 fixcheck.py 0，见 dev/r2/fixcheck.log。管理员真实 HTTP 38 个非法请求 422，包括首次 QA 六类、全部文本长度、不可空、sort 和 dictId 溢出、无效父键。重复类型 409，同值条目可重复，省略和 null 分开，中文 100 字、备注 500、状态 20、sort 两端通过。PUT 传 dictId 不改父键。拒绝后 GET 原记录不变，删父后 GET 和独立 SQL 确认清除本次样本。
- 旧 business2/run.py dictionaries roles restart 首次退出 1，因为旧脚本依赖已删 pwcolor。仅在临时 fixrun.py 恢复先创建新字典，再 python3 -B fixrun.py dictionaries roles restart 退出 0，证据 fixread2.log。复验仅针对受影响链路和整包一致性，未重跑迁移、恢复、整套浏览器和其他旧项，保留上轮证据及限制。建议独立验证使用最新清单、全新镜像、动态父键和单独复核镜像内容。未操作 QA 资源或 3307。无上线、人验或 QA 结论。

临时资源：--rm 镜像检查容器已回收。compose stop -t 120 frontend backend mysql 后 ps -a 三者均 exited 0。保留开发专属 pw005d-r2:fix3（失败候选）、:fix4、上述 dev/r2 和 dev/business2 复测脚本与证据及 dev/r3 新清单，连同既有资源待终验且证据持久化后定向清退。
