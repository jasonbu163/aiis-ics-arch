Task ID: ARCH-PW-005
Revision: r3
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-PW-005 r3 A+B，主协调会话已清退本任务临时资源并复核无残留。3307 开发库保持不动，C 未批准
Workflow Mode: STD

# r3 A+B 独立复验

2026-12-23，fresh-context Verification。依据 [spec](spec.md) 全文及第 9、10 节、[Development 交接](tasks.md) 最后一节。未批准 C。复核根契约、模块入口、工作树改动、新文件、开发证据与正式生产入口。项目契约文件只有本清单由 QA 写入。仅在仓根 `.local/ARCH-PW-005/qa/r3/`（下称 Q）存放隔离运行资料。未操作开发库、旧栈、其他角色资源、现场、Git refs、JS 或 C#。

## 失败与开发复测要求

### F-R3-01　字典和条目无效输入触发 HTTP 500（AC03、AC04）

真实 Nginx 转发、管理员 JWT、`/api/v1` 前缀。请求及响应见 Q 下 `business2/{negative,dict-audit}.log`，错误见 `logs/api-error.log`，SQL 绑定值隐藏。应返回能区别输入问题的 4xx，并保持原记录。实际统一为 HTTP 500、业务码 500。不能把通用服务器错误当作业务拒绝。

| 操作 | 实际输入 | 证据 |
| --- | --- | --- |
| POST /system/dictionary-items | 先 GET `?dict_id=999999` 为零行，提交 `{"dictId":999999,"label":"QaMissingParent","value":"missing"}` | MySQL 1452，复查仍零行，换 999997 重现。应明确拒绝无有效父字典的关联 |
| POST /system/dictionaries、PUT /system/dictionaries/4 | 新增用 dictType=qa_d3，dictName 为 101 个 x。修改仅传 101 个 y 的 dictName | 两次均为 1406。应拒绝超出 100 字符上限的值 |
| POST /system/dictionary-items | dictId=4 存在，label 为 101 个 x，value=x | 1406。应拒绝超长标签 |
| PUT /system/dictionary-items/4、PUT /system/dictionaries/4 | 分别显式传 `{"label":null}`、`{"dictName":null}` | 两次均为 1048。应区分省略和对非空列传 null |

定位 `backend-python/app/system/api/routes.py` 的 create_dict_item（163–170 行）、create_dict 及两处更新，`schemas/system_dict.py` 与 `models/system_dict.py` 字段边界。复测还应覆盖相同模型的全部长度、不可空字段、无效父键、正常更新及 1062 只映射重复字典。保留成功路径与现有合同，不改表或历史迁移。

对照组：父表 qa_d1、qa_d2 创建 200，重复 dictType 409，缺必填项或 dictId 类型不合法 422，更新或删除不存在的条目 404。相同条目两次均 200，库内无对应唯一约束。PUT 条目时附带另一父键或无效父键不改变原关联，更新 schema 未定义 dictId。删除有两个关联条目的父字典 200，复查两条均移除。未擅自要求新增条目唯一性或改父键功能。

## 环境、候选和命令

- 正式未提交工作树 HEAD `170186511a71172e9e88b63e895ea77324f19158`，没有移除并行差异。仓根 `shasum -a 256 -c .local/ARCH-PW-005/dev/r3/source.sha256` 921 项匹配，清单 SHA256 `056bf53ca424218f4c748ce640f350a268b8aabfd4d14dbc51cc22119cf96075`。逐文件独立复制正式来源、补入跟踪的 contracts 和说明文件，未使用旧产物或真实配置。范围内跟踪文件 `git diff --check` 为 0。旧 QA 准备工作与开发自检未计入本轮。
- Mac arm64，Docker Desktop 本地 unix socket、desktop-linux、Compose 5.4.0、Linux arm64，Node 22.19.0、pnpm 11.11.0。以下无特别说明命令退出 0。Q 内 QA 辅助步骤以交接列明的开发脚本为输入审查后独立配置，修正干净库必需的字典、班组、字段、排班版本及维保类型创建前置，另行生成凭据、消费者 UUID、采样编号、项目、挂载、端口及配置。临时验证驱动不属于交付依赖。
- `docker --context desktop-linux build --label org.opencontainers.image.version=<candidate1 或 candidate2> -t pw005q-r3:<同标签> platform-world/backend-python` 两次成功。ID 分别为 `00c640f43ee781a8cb5f81738eae50759a5fc6b5d91f97fbbd6fdc4d09148493` 和 `bc3b1fe2391954b0c7588b40984bc685f67f0c0bef62d8459e102af44117109d`。生产镜像默认 `python main.py`，无宿主 .env、tests 和本轮合成输入。另见下文镜像内容核对。
- Q 的 Python 目录 `uv sync --offline --frozen --no-install-project`，首次 pytest 缺样例配置退出 4。复制 `.env.docker.prod.example` 为快照内 .env 后 `uv run --frozen --offline --no-sync python -m pytest -q -m no_db -k 'not business_runner_accepts_only_guarded_previous_and_successor' tests/test_pw_production.py tests/test_logging.py tests/test_plc_facts_v2.py tests/test_role_api_permission_startup.py` 返回 0，127 通过、1 跳过、1 因硬编码外部临时位置排除。该套件仅用 no_db。在线实测用镜像内 3.11，宿主单测用 uv 3.13 环境。

## AC01　初始化和权限窗口

- `python3 setup.py` 使用 database-only、database-only.prod、python-typescript/docker-compose.prod、Q/overlay.yml 依次合并。显式 `--context desktop-linux compose --project-directory "$PWD" --env-file "$PWD/stack.env" -p pw005q-r3`，config JSON 排除碰撞及越界挂载后 `up --pull never -d --wait mysql`。MySQL 8.4.6 arm64 ID 869218921e61，独立 socket 登记随机 pwe2acf52c0a90、UUID 37ead072-fe80-11f1-bb1a-4e3cf65ec0c2、mysql:3306、偏移 28800、192.168.112.0/255.255.240.0。仅四系统库与空业务库，四个初始账号，无其他会话和网络端点。启动参数仅来自 QA 专属首次创建覆盖。主库首次和保卷重启 `@@log_bin`、`@@log_bin_trust_function_creators` 均为 1，未动态修改参数。
- `python3 prep.py`、`python3 window.py`。独立管理侧先建来源受限锁户 migrator，仅 USAGE，窗口内目标库 CREATE、DROP、ALTER、INDEX、REFERENCES、LOCK TABLES、INSERT、UPDATE、DELETE 及临时全局 SELECT、SHOW VIEW、TRIGGER、EVENT。独占停写，镜像内 `python main.py --maintenance schema` 40/40，自 d4e6f8a0b2c4 至唯一 e4122104c101。检查入口中历史条件、登记身份、GET_LOCK、旧表空集后确认、上海设置、末步维护属性。操作号 QA005-R3，能源证据 /evidence/qa3.json UID 0、0600、175 字节，SHA256 `e9beafd64b7e3b591fc40ec80c411c48bed85f0fb13d236ac23d19fa1067cff6`。管理侧 finally 锁户、断连、撤权并确认零会话。无有效全局或库级权，仅保留 history 的 SELECT/TRIGGER、activation 和 streams 的 SELECT、events 的 INSERT。3 个触发器定义者一致。
- `python3 launch.py` 先核锁户拒绝、权限及结构，再授 pwapp 单库 SELECT/INSERT/UPDATE/DELETE。两次镜像 `--maintenance bootstrap-users` 得 created 和 exists，密文、角色和 active 未改。日常容器初始化关闭、无初始化口令、无 root 或迁移凭据。再次停写后以 DML 账号重跑 schema 退出 2、migration_grants，版本和 77 表未变。没有向非空库再次授全局权限。缺版本表、空版本行、未知版本及多头均被同一对象检查覆盖，验证了对应代码与非空对象单测，未在实体异常版本库上逐一重授或续迁。
- 生产镜像用 `import_model_packages()`、Alembic `compare_metadata` 打开类型、默认值检查。76 张 ORM 表均存在，另有 alembic_version。750 列，history.ingest_contract 为可空 varchar(16) ascii_bin。无缺表、缺列、类型或索引变更建议。Q/meta.log 有 66 组差异，按每组首项为 17 条注释、47 条默认值、2 条可空性。含时间默认值表达方式差异，maintenance_logs/stop_records.updated_at 实表 NOT NULL DEFAULT now()、模型可空，observation_metric_slot_bindings.list_visible 实表无默认值、模型声明 0。历史迁移和模型未改，此轮实际写读均成功，不能声称 ORM 与实库逐项完全相同。
- 正式 `deployment/python-typescript/verify_empty_mysql.py` 以 QA 角色和 candidate1 完整 ID 调用原 validate/verify，外部管理观察器补采首启、撤权及原配置重启值。Q/scenarios.log 七组均完成，均为独立项目、新卷、无发布。授权组验证锁定登录 3118、无残留会话、无全局权限。每实例首启和重启均为 8.4.6、3306、28800、二进制日志与信任值 1/1。

| 场景 | 项目前缀 pw005-qa- 后缀 | 结果 |
| --- | --- | --- |
| wrong | 03b650557e | 错 UUID 退出 2，零表 |
| denied | 0033feb423 | 仅库级权，退出 2，零表 |
| missing | 9586ad8e86 | 缺证据变量，退出 2，零表 |
| extra | 4bb9d5d93f | 发现额外库，授权前停止 |
| busy | 35e270f66a | 第二连接持锁，退出 2，busy，零表 |
| interrupt | e3fa1a3603 | 第一份提交后中断，退出 137，撤权后保留现场 |
| success | e55f64fc10 | 40 步成功到 head，退出 0，撤权锁户 |

## AC02　生产装配、配置和角色

- Q 的 TS 目录按样例新建 .env、.env.production。`pnpm install --offline --frozen-lockfile`、`pnpm check:modules`、`pnpm check:access --mode production`、`pnpm typecheck`、`pnpm test:modules`、`pnpm build` 均 0，39 条路由、11 组，164/164 通过。存在大于 500 kB 的 chunk 提示。生产组合不使用独立前端 Dockerfile，其 ARG/ENV 已静态比对，正式交付为本地 dist 与 Nginx。
- S2 复验通过。A 为 PW-QA-3A，另做相同配置并从进程注入 `VITE_PROXY_TARGET=http://qa-r3-injected.invalid:18983`。初次 `diff -qr` 为 1，剔除资源文件名哈希后只有主 JS 字节差异，首次差异在混淆变量名。两种环境原样复建后，`diff -qr docs/dist-repeat docs/dist-again` 和 `diff -qr docs/dist-a docs/dist-again` 均 0。对 a、inject、repeat、again、b 和 off 各 107 个文件逐字节搜索，VITE_PROXY_TARGET、注入域名、http://127.0.0.1:8000 和 http://backend:8000 均零命中。开发模式 Vite resolveConfig 能读取注入值，未向它发送请求。未承诺每次构建字节恒定。
- 主管页面 plan.list、performance.list，操作员 plan.list。API_PERMISSION_MODE=actions，主管 plan.write、performance.read，操作员 plan.read。默认 legacy 为模块键，未沿用其授权作为 actions 结果。双空列表检查为 0，越级及授权 monitor.observations.admin 各为 1。system.user 在 manifest 无 requiresAdmin 标记，页面配置检查允许，当前未授予，后端 users 对两角色 403。直接 URL、过期令牌 401、浏览器回 /login 均已验证。排班双开、后关前开（公开 HTTP 503、登录态 HTTP 200/code 503，界面明确提示失败）、双关、前关后开、再双开均测，关闭前端时旧书签不进入排班。
- `python3 loads.py` 对 task、obs、plc、consumer 四个加载器各跑关闭、缺失、畸形、超限、权限过宽、错误 UID、链接、目录、越界与应用目录等拒绝路径，有效配置通过。Linux 卷目录 0700、文件 0400、UID 0、挂载只读，恢复库换卷及 UUID 后重建服务。实绩旧采用链关闭，通用实绩按注册入口核验。未把 Task 旧配置加载视为通用路由开关。
- `python3 httpcheck.py` 根和深链一致，index no-store，静态资源 max-age=31536000，资源缺失与未知 API 404。仅 Web 127.0.0.1:18983→80，后端和库无发布。日志抽检 stdout 45 行、当时落盘 api 938 行与错误 14 行逐行 JSON 可解析，0600。轮转普通与错误各 3 份。合成密码、JWT 密钥及消费者凭据未检出，500 回溯能定位到约束和错误码。
- **镜像内容核对。** 以 `docker run --rm --network none pw005q-r3:candidate1` 检查，Dockerfile 的 COPY app 携带 `/app/app/dashboard/mocks/dashboard.py` 第 45、56 行的固定诊断响应 125.8 和 [125,132,…]。按第 2 节产物排除测试数据要求交开发核销。该文件属于既有禁用模块源码，实际 dashboard 路由 404，BACKEND_MOCK_ENABLED=false，未发现诊断值用于生产业务或本轮 QA 数据入镜像。此项与 F-R3-01 独立。

## AC03　业务矩阵

执行 Q 的 `python3 export.py`、`business2/` 下 `python3 audit.py`，与 API 索引的 54 组计数及 51 个 Integration 方法路径对齐。镜像 289 项中 240 公开（含根和健康）、37 隐藏兼容、4 退役、8 文档方法。完整逐方法清单 `business2/routes.tsv` SHA256 `ccd6b0a2eee4d8bab39a4924300dc90ea0d9a74204fdf49d41040611bbcbdfbc`。未按 289 项全部做业务写入。

主矩阵 `python3 run.py accounts roles lifecycle projects dictionaries config production quality spc control schema unavailable schedule maintenance sources facts prices energy equipment observations consume` 21 组退出 0，扩展字典失败另见 F-R3-01。Chrome 真浏览器 `node browser.cjs roles` 和 `all` 各 0，主管和操作员共 10 条直访，管理员 39 条含 3 个跳转和另测登录、禁用页面。逐页查询、切换或滚动、刷新与实际请求见 browser.log。未穷举所有按钮。下表默认管理员 JWT 及无用户 JWT 的公开 Integration，成功通常为 HTTP 200，错误同时核业务码。独立回查采用 `python3 run.py restart`、`python3 check.py before`、重启和恢复的相同业务键报告。

| 范围 | 主要实证 |
| --- | --- |
| 用户 | 管理员创建主管与操作员。临时用户改密后旧密码 401，刷新、注销后 me 401，改角色、禁用、软删，原三账号重启后可按原授权登录 |
| 字典与项目 | 字典、条目增改查删、关联、重复类型 409，游客 401。无效输入失败。QA5Project 创建、详情、列表、统计成功 |
| 计划与实绩 | 共享与本地字段三份配置，主管写 QA5-001、Integration 更新优先级 7，非法 20 返回 422。完工后省略状态回 running，独立 GET 两组接口核 A5、长度 12、design 与 measured 本地隔离。操作员直写 403。时间带 +08:00 |
| 质量 | 结构化检测 3→1，再 reviewed=true，多入口查回。仅对无公开写入口的 SPC 由 pwapp 插入 15 条原始测量。TA1 均值 1.0200、sigma 0.0141，TC4 空，浏览器导出 CSV 含第 15 条，旧链接转列表 |
| 排班 | 两班组、字段、版本、班次、启用、生效、冻结拒绝、日历及网页和集成两单。externalRef 同请求同 ID，变更载荷 409，次日 02:00 命中跨日夜班 |
| 维保 | 类型重复 409，无效引用和非法状态 422。配置字段，停机、故障、维保各经增改删与删除后 404，集成新建后按业务键和时间查回，各保留 1 条 |
| 采集与消费 | 登记、改源，PLC-A DB21，v2/v3 依次 10、12、11，重复和冲突 409 区分，最新保持 12，历史合同正确。关 PLC 后六 GET 均 503，恢复后逐项成功。独立凭据贯通七操作，JWT 替代 401，越权 403，重复 ack 一致，租约过期 409 |
| 设备与监控 | 设备、指标、绑定、写来源和配置，latest 1 条、history 2 条。真实设备四卡 97/99/98/100，监控曲线、任务候选、历史与编辑查回，隔离来源无串数，未登记来源和越界设备 403，两角色管理操作 403 |
| 能源 | 单价时段 0.75，表计、来源、采样组、曲线、定义和三次上报 100/104/108，最新和历史、按单用量查回，独立核算 8 × 0.75 = 6 |
| 其他入口 | 根、健康、控制范围/签发/验证，仅合成身份，游客验证 401。schema 仅 status 和匿名 initialize/upgrade 401。旧派发、补计划等四项 410，禁用与旧入口 404 或未注册。来源键无认证作用，开放 Integration 前须按方法、路径和可信来源隔离 |

## AC04　停写、恢复与回切

- 模拟 QA5Unknown 仅提交一次、不读响应，独立 GET 对账仅一笔。断库时计划 GET 503，原卷恢复后三项读回 200。七组故障和主栈均已核身份，未自动补写。关闭再重建后端与 Web，重启后的授权及模块读回通过。
- `python3 backup.py` 先停前后端，确认无应用连接，专属备份账号用毕锁定撤权。实际 backup.sql SHA256 `6a80bf8823f4fda4698383278741724c59bc44327f39c6fbf17fc83f26c4f407`（含文件末尾换行）。停止源库，独占同一空网络另建恢复项目及空卷。Q/recover.py 经 QA 外层核对容器、镜像、网络、账号、会话、空库和启动参数；仅目标库导入，finally 收权、锁定，实测 3118。恢复 UUID 384aff3b-fe81-11f1-a862-5e39009d304a，首次及重启两个变量均为 1。Q/restore.yml 仅供本轮 Mac 例外。
- 逐表核 77 份 SHOW CREATE 与行数。performance_main、plan_action_events、plan_dispatch_attempts、plan_main、task_field_definitions 仅等价 utf8mb4 显式标注差异。columns.py 对比 750 列，仅 active_target_key 生成式字面量前缀 _utf8mb4→_ascii，列仍 ascii_bin。两实例对 claimed、CLAIMED、exception、released、NULL 比较等价。恢复后全模块读回和新写 QA5Restore 一笔。before.txt、reboot.txt、restored.txt 字节一致，SHA256 `f982c2bc60c309860b83095ce4d563e474ce28361c2a7b6382a24851b5ead355`。两种受保护 history 写操作均被 1644 拒绝。
- `python3 back.py` 后 `python3 release.py` 依次 back、second、back，各次 `python3 inspect_release.py <模式>` 及 `python3 run.py restart` 均 0。镜像标签、API 1.0.0→2.0.0→1.0.0 与首页摘要 4d0c5f3a55e1→6813e5bc8ca2→4d0c5f3a55e1 一致。仅验证同一 schema 的候选切换。完成上述快照比对后又分别在主库、恢复库经真实 v2 新增一笔不同 ID 的迟到序号 9，触发事件均 4→5，最新仍 12，消费者状态 running。见 final-check.log，后续重验须计入新增样本。
- Linux/amd64 固定镜像描述符经 `docker image inspect --platform linux/amd64` 的 Descriptor.platform 核对，MySQL c296d65ee6ab、Nginx 62223d644fa2、Python 00af38ae2ed3。uv 本地未缓存对应平台，经 `docker buildx imagetools inspect` 固定索引核实 05d3c6acac66。没有模拟 amd64 或 Windows 实机执行。双语 Python + TS 部署及运维分别 20、5 个围栏块一致，部署总入口差异为翻译注释，六份说明共 132 个本地链接路径存在。静态核对 PowerShell 顺序、停写收权、只读卷和回退。Windows 示例未继承 Mac 信任参数，binlog 开且信任关闭须先停，现场策略另批。

## 结论与再次交接

**qa_failed**。F-R3-01 已在正式候选复现，交 Development 修复、补回归及复核镜像内容，按同一批准范围重新交接。其余已验证结果保留。未给予 Human Owner 最终验收，未发布、未部署，当前目标不可用。C、Windows 实机、真实业务及现场接入均未执行。

后续仅涉及字典或镜像内容时，可按本单授权在已撤权的 QA 主实例做 DML 复测。先独立核对新交接源码、全新镜像 ID、项目和已停资源，确认原恢复库停止、内部网络空闲、原卷与原 Cmd 相符，18983 回环无占用。Q 内使用 `from setup import dc, check` 所封装的固定 Compose 参数。仅 `dc('start','--wait','mysql')` 后核 UUID、版本、head、锁户零会话、当前授权和原主库私有卷。更新 QA 专属运行输入中的 PW_BACKEND_IMAGE 至新候选，经 check() 后 `dc('up','--no-build','--pull','never','--force-recreate','-d','--wait','backend','frontend')`。勿直接 start 旧后端，末次容器曾挂载恢复卷。禁止重跑 setup、window、launch 或向已有库授迁移权限。

在 Q/business2 用 `python3 run.py dictionaries roles restart`、`node browser.cjs roles`、`node browser.cjs all` 及上文 F-R3-01 样例复测，另以 Q 中 `python3 check.py <新结果名>` 核业务键。重验时为新字典动态取 ID。样本如已跨日或超过 120 分钟，应按本轮 2026-12-23 11:25 上海时间调整 QA 查询区间及 SPC 日期，或按批准范围另建样本。禁止直接重放整组初建脚本。交接前停止本次服务并复查。

## 临时资源收尾

一次性 --rm 容器已退出并回收。Q/final-check.log 的 docker ps -a 复核本轮 18 个保留容器全部退出，两个业务端和主、恢复 MySQL 均 Exited (0)。故障组迁移退出 2、中断和占锁容器退出 137 属演练结果。未执行删除、清卷或全局清理。

保留 Q（含受限输入、合成备份、构建与证据）、pw005q-r3 的 -backend-python、-frontend-typescript、-mysql、-restore-mysql，网络 _default、_web，卷 _mysql_data、-restore_mysql_data、-profiles、-restore-profiles、-evidence、-bad-inputs，镜像 :candidate1、:candidate2。七组各保留表中项目的 _default 网络、_mysql_data 卷及 -mysql，除 extra 外另有 -migration、-evidence，并发组另有 -migration-lock。明细在 Q/.local/ARCH-PW-005/qa/ 各项目 resources.json。早前 qa/{r2,business2,docs} 和 pw005q-r2:c1、:c2 未复用或清退。保留供返工和复查，终验且证据持久化后按授权定向回收。

## r3 A+B 同版返工独立复验（2026-12-23，上海时间）

**qa_passed**。本次 fresh-context Verification 接收 [r3 F-R3-01 developer_handoff](tasks.md#r3-f-r3-01-developer_handoff)，按 [规格](spec.md) 第 6、9、10 节复核受影响链路和整包一致性。F-R3-01 六个失败样例均已返回 HTTP 422，镜像中的固定诊断实现已排除。前文为首次 QA 的历史结论，未覆盖其失败证据。当前无 A+B 实现阻塞，交 Human Owner 最终验收。

### 候选与隔离复核

- 正式工作树 HEAD 仍为 `170186511a71172e9e88b63e895ea77324f19158`，已整合，未提交。仓根 `shasum -a 256 -c .local/ARCH-PW-005/dev/r3/source-fix.sha256` 首尾复核 921/921，清单 SHA256 `9ed37956eda8777f4daf80177ce15e922d4fc0bed729ab5f5f84ffd9acdfa426`。对比首次清单及源码，仅 Dockerfile.dockerignore、app/system/api/routes.py、app/system/schemas/system_dict.py、tests/test_pw_production.py 四项变化。核对模型、写入、回滚、生产排除和回归测试。相关跟踪文件 `git diff --check` 通过，未动并行差异。下称 X 为 Q/recheck1，除注明外命令均退出 0。
- Mac arm64、desktop-linux 本地 Unix socket、Linux arm64、Compose 5.4.0。先 inspect 复核主库及恢复库、前后端均 exited 0，数据库原镜像 869218921e61、独立原卷、原启动参数、无发布，内部网络 192.168.112.0/20 与 Web 网络均空，回环 18983 空闲。旧后端挂有恢复配置，未直接启动。仅 `dc('start','--wait','mysql')` 原样启动 QA 主实例。独立管理 socket 只读核验 UUID 37ead072-fe80-11f1-bb1a-4e3cf65ec0c2、8.4.6、3306、28800、binlog 和信任值 1/1、唯一业务库 pwe2acf52c0a90、e4122104c101、77 表和 3 触发器。启动应用前无其他业务会话，migrator 锁定、零连接，授权与原 closed 一致，pwapp 仅单库四项 DML。恢复库全程停机，无授权、DDL、动态调整或重新迁移。
- `docker --context desktop-linux build --label org.opencontainers.image.version=<标签> -t pw005q-r3:<标签> platform-world/backend-python`，两次均先确认新标签未占用。按清单独立复制的 recheck1 镜像 ID `d41b865e1a7e7b86d7ae12af45ae5567c143a1ff6728b095b57cf955d90b5e0d`。初比旧镜像脚本退出 1，定位到清单还未列出 COPY app 内的六份跟踪说明，即 MODULE_CONTRACT、auxiliary/PLAN、equipment/PLAN 的双语文件。再从正式工作树取全部跟踪后端文件和新增获批测试构建 recheck2，X/full.sha256 共 662 项，复核 662/662，清单 SHA256 `b690145cbbdd28bc9e54e7f156b2354dfbb3ba8607a26d4506c8558fb137e01d`。
- 完整候选 recheck2 镜像 ID `a692ff6ca47f0942d168a46c827a970fb2dc46c438707ec2ff8110a0726abfc8`。用 `docker run --rm --network none` 枚举 /app 下除 .venv 外的文件并逐个比正式快照。recheck1 的 482 项全部相同，recheck2 仅额外含上述六份说明，488 项全匹配。与首次 QA candidate1 的 489 项相比只删除 app/dashboard/mocks/dashboard.py、改动两个字典源码。无 .env、tests，dashboard manifest 和 models 保留，实际 stats 404。X/image2.sha256 清单摘要 `27d0c671e61d3df3de47249fe836aab9acad804e2ee8754efec8175d1ef31823`。

### AC01–04 复验结果

- X 中执行 `uv sync --offline --frozen --no-install-project`，用生产样例和上文相同四文件 no_db pytest 命令，CPython 3.13.3 下 133 通过、1 跳过、1 同前排除。生产镜像仍为 Python 3.11。首次沙箱内 pnpm 离线安装退出 1，允许访问本机缓存后以原冻结锁离线安装成功。Node 22.19.0、pnpm 11.11.0，`pnpm check:modules`、`pnpm check:access --mode production`、`pnpm typecheck`、`pnpm test:modules`、`pnpm build` 均通过，39 路由、11 组、主管 2 页、操作员 1 页、164/164 测试。保留大块提示。
- S2 再验。正向排班、两种语言站名 PW-QA-3A 的生产构建和注入 `VITE_PROXY_TARGET=http://qa-r3-recheck.invalid:18983` 构建各 107 文件，`diff -qr` 为 0。另以原中文默认名称重建，和上轮 dist-a 文件名哈希有差异，去掉 JS 文件名哈希后首处差异为压缩变量名，不宣称跨次构建逐字节恒定。三份扫描均无代理键、注入域名及两种旧地址。X/dist 实际部署，两个后端候选均逐个 HTTP 读取并与本次 107 个文件完全匹配，X/served.sha256 摘要 `dfe2c86c0b5a6cf84bb697c622743d8d88d094baf142d0bb13ac0c6b6fec874e`。首页、深链 no-store，静态资源一年缓存，缺失资源和未知 API 均 404。
- Q 下 `PYTHONPATH="$PWD" python3 -Bu recheck1/start.py`，切换时先停前后端，再用 start2.py。使用 Q/setup.py 固定 Compose 参数，检查最终配置后 `up --no-build --pull never --force-recreate -d --wait backend frontend`。两次均核实际 ID、主库 profiles 只读卷、四个 0400 文件、配置开关与空的初始化及 root 密码，只有 Nginx 发布 127.0.0.1:18983。两镜像内用 `dc exec -T backend python -` 导出 app.openapi() 和路由。OpenAPI 对象与上轮相等，289 项方法、路径与公开性相同，差异仅为四个文档入口的 GET/HEAD 枚举顺序。X/business2 的 `python3 audit.py` 核 240 公开操作、54 组、51 个 Integration，差集为空。
- **F-R3-01 关闭。** Q 下 `PYTHONPATH="$PWD" python3 -Bu recheck1/dict.py` 直连真实 Nginx，两个镜像各 79 次请求，均为 51 个 422、19 个 200、4 个 403、2 个 401、2 个 404、1 个 409。缺父键 999999、创建和修改 101 字名称、创建 101 字标签、更新 label 与 dictName 显式 null 均 422。扩展创建及修改的全部长度上限与越界、非空、sort 及 dictId 整数溢出、删除后再关联、兼容路由、角色拒绝。重复类型 409，同值条目允许重复，PUT 附 dictId 未移动关联。非法写入后独立 GET 前后相等。以 pwapp 查询实库，第二轮父 10、条目 17/18，字符数 50/100/500/20 与 100/100/500/20、sort 两端 -2147483648 和 2147483647 正确，省略保留、允许清空的两列为 NULL。经 API 删父后 GET 与库内均为 0/0。证据 X/dict.log、dict2.log。并发删除用模拟 flush 和真实已删父键分别验证，未安排两事务定时竞态。
- 两次 `python3 -B run.py dictionaries roles restart unavailable` 和 `python3 -B check.py recheck1/keys[2]` 均通过。X/keys.txt 和 keys2.txt 逐字相同，SHA256 `4a0a55f7dd6f678967f545c1afa513f2d7ea1e7ea043cfed32da59d92eec6186`。与原 before.txt 只差上轮已登记的 qa5-9-source，latest 仍为 12，事件数 5，两次保护写拒绝 1644。复核三角色、项目、计划和实绩、质检、排班、维保、采集、设备、监控和能源。另查控制范围、维护 status、独立消费者 running，均 200。recheck1 上 `node browser.cjs roles`、`node browser.cjs all` 通过，Chrome 实测两角色 10 条直访、管理员 39 条、禁用页、四卡 97/99/98/100 和 SPC CSV。recheck2 复用同一 dist，重做 HTTP 和数据检查，未重复浏览器遍历。
- X/pre-switch.log、post-switch.log、finish.log。两次健康均正常，stdout 分别 531、187 行，末次累计 api.log 723 行逐行 JSON 解析，文件 0600，api-error.log 空，未检出检查的合成密码、JWT 密钥或消费者凭据。复核锁户与撤权仍有效。原 AC01 七场景、初始化、AC02 配置故障与权限矩阵、AC03 初建和 AC04 备份恢复及回切沿用上轮独立实证，核对 scenarios.log、recover.log、rollout.log、final-check.log 和备份摘要。未再开维护窗口或启动恢复实例。前述 ORM 差异、旧用例排除、无实体异常版本库逐例重授、平台与网络限制仍保留。

### 交接与资源收尾

仅确认本次正式未提交源码在 Mac 隔离环境的 r3 A+B 结果。未执行 C、amd64 模拟、Windows 实机、真实业务、现场接入、Git 写入或发布。未触碰 3307、旧栈及开发轮资源。目标环境未部署，QA 回环入口已停止。Windows 仍须按手册核对同版提交、全新独占目标和现场独立授权，特别是 binlog 开启且信任关闭时须在授权和迁移前停止。Human Owner 尚未最终验收。

一次性镜像检查容器已随 --rm 回收。最后 `dc stop -t 120 frontend backend mysql` 后 inspect 复核前后端、主库和一直停机的恢复库均 exited 0，两个 QA 网络无端点。前述既有保留项继续保留，本轮另保留 X 下快照、依赖、日志和摘要，镜像 `pw005q-r3:recheck1`、`pw005q-r3:recheck2`，同名业务容器已重建为后一候选及本次 dist。用于终验复核，终验且证据持久化后依授权定向清退。

## Human Owner 最终验收

**owner_accepted**。主协调会话转交 Human Owner 的明确决定，原文如下。

> ARCH-PW-005 r3 A+B 验收通过，清理所有任务临时资源，3307 开发库保持不动。

终验范围为本单 r3 A+B 的正式源码、Mac 隔离验证及 Windows 新项目源码部署手册。前文的首次 `qa_failed`、返工复验 `qa_passed` 和当时待验状态保留为历史记录。C 未批准，未执行 Windows 实机验收、现场接入、上线或发布。

已核对本清单和 [Development 记录](tasks.md) 内的持久化证据。正式源码基线、921 项清单与 662 项完整后端清单摘要、最终镜像 ID 和文件摘要、107 份前端文件的实测摘要、迁移撤权及恢复、业务回读、失败复现与复验结果、平台限制均已写入任务记录。临时路径仅用于追溯当时操作，验收结论不依赖保留临时副本、配置、备份或日志。

### 最终资源清退记录

依据主协调会话回传的执行结果，清退前已核对正式交付清单 921/921 项和 QA 完整后端构建输入 662/662 项，均无漂移。主协调会话在 `desktop-linux` 对照本任务台账和资源 ID，定向删除 37 个已停止容器、41 个专属卷、19 个无端点网络和 14 个镜像标签，未强制删除，未执行 prune。

按任务名称复查容器、卷、网络和镜像均无残留，无容器挂载本任务目录。`.local/ARCH-PW-005/` 已删除，18595 和 18983 均无监听。本任务临时资源已全部清退。未触及 3307 开发库或其他项目，共用基础镜像和共享缓存保持不动。前文各轮资源保留记录仅反映当时的交接状态。
