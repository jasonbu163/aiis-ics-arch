Task ID: ARCH-PW-005
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-005 r3 A+B，交 Development 清理 S2 后重新交接独立 Verification，C 未批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python + TypeScript 全模块生产部署整改与隔离实证
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Depends On: None
Related Task: ARCH-PW-003, ARCH-PW-004, ARCH-FE-016, ARCH-BE-028

# Mac 全模块生产验证与 Windows 新项目源码部署

**Owner 已确定按新项目交付。当前 Mac 完成整改与独立验证 → Owner 自行通过 GitHub 同步 → Windows 拉取同一提交、本机构建 Linux 生产镜像并使用全新空库。旧栈、旧库不碰、不盘点、不迁移，不作为前置。** Windows 现场只交付操作指引，本单不接触现场。既有部署模板、开发库页面可用及过去单模块 QA 均不折抵本次验证。

## 1. 审批选项

| 阶段 | 获批后可做 | 停止条件 |
| --- | --- | --- |
| A 整改 | 第 2 节内源码、模板、双语手册、合成测试及无服务检查。允许用锁文件安装依赖、uv 与 pnpm 静态检查、单测和本地构建 | 单批 A 时禁 Docker、启动业务服务及连接数据库，只报静态结果 |
| B 隔离实测 | 含 A。两角色各自按第 3–5 节建专属栈、显式迁移、建账号及读写合成数据、备份恢复、故障演练 | 全模块通过后交付可复现源码与 Windows 指南，未通过不得推荐部署 |
| C 可选旁路回归 | 含 A+B。按第 6 节制作本地候选并在全新隔离环境复验 | 不对外发布。独立离线包不作为首次源码部署前置 |

**已批准 A+B，C 未批准。** Development 与 fresh-context Verification 各自从 database-only 生产模板独立建立专属空库，执行第 2–6 节 A+B 的隔离与验证要求。部分完成只出阶段结论。

## 2. 变更边界与安全条件

路径相对 `platform-world/`。仅修复本单可复现的交付阻塞，先记症状、实际调用与失败用例，再作最小修改。

- Python 可改 `backend-python/` 的 Dockerfile、构建排除项、生产配置样例、main/settings、`scripts/maintenance/`、必要的维护依赖和 Alembic 环境接线、common/core/database 中直接相关的配置、鉴权接线与日志、下表已装配模块的配置和运行兼容问题及对应 tests。保留历史迁移、公共 API、权限语义、业务规则和表结构。需要新迁移、改历史、改协议或新增业务时停该项，回 PM 新修订。
- TS 可改 `frontend-typescript/` 生产构建、公开样例、Nginx、路由与权限装配、下表页面及 API 调用中的交付缺陷、对称中英文和对应测试。可改 `deployment/python-typescript/` 生产组合、`deployment/standalone/python-typescript/` 模板、配套隔离验证与打包脚本、相关 README 和 `docs/python-typescript-*` 双语指南，结构变化同步所属 CODE_INDEX。共用数据库模板仅作输入，隔离覆盖另设。禁止改 JS、C#、AW、其他任务、公共合同、生产配置及 Git refs。保留并行差异，遇重叠先协调。
- B/C 只允许在确认的本地 Docker context 使用 inspect、config、ps、pull/build、create、up、run、exec、logs、stop/start/restart、定向重建和 down（保卷），C 另准 save/load 和任务专用镜像标签。仅拉取所需固定依赖，禁止覆盖已有标签、推送、全局 prune、停改他人服务和 `down -v`。B/C 包含对已登记临时故障样本的受控中断及恢复。禁读真实 env、私有 profile 和现场数据，禁触碰 3307（包括探测、连接、备份、迁移）、现有库卷、开发栈、旧 Windows 栈、设备和真实上报。
- 统一使用仓根 `.local/ARCH-PW-005/<dev或qa>/<轮次>/`。启动前登记 context、项目名、镜像 ID/架构、端口、容器、卷、网络、挂载、用途和清退条件。显式指定 Compose 项目、文件和合成 env，检查最终解析结果并脱敏。覆盖固定镜像名、容器名、默认端口、日志和配置路径。独占内部网络，MySQL 8.4.6 不发布端口，仅 Web 按需绑定空闲回环端口。禁止 host 网络、宿主网关回退和共享卷。发现碰撞、来源不明、已有卷或意外挂载即停，不复用。
- 安装、构建和验证从仅含拟经 GitHub 交付文件的干净快照开始，使用随附锁文件，按随附样例重新生成配置并显式传入变量。禁止依赖 Mac 本地忽略文件、既有构建产物或未纳入交付的脚本。记录基线、未提交差异及文件摘要。隔离改动须回到正式工作树核对后再交接。镜像、dist 和交付包禁止包含密钥、真实配置、测试宿主和测试数据。日志与报告仅保留必要的脱敏证据，可记录合成样本标识、关键断言和结果，禁止泄露凭据及私有配置。

## 3. AC01 空库初始化与首次登录

1. Development 和 Verification 各建全新实例和空卷。先从专属 MySQL 侧独立登记随机 schema、实例 UUID、服务身份，再由交付镜像以预期值核对实际连接的地址、端口、`DATABASE()`、`@@server_uuid`、版本、账号与授权、上海时间偏移、对象清单。任一不符、不可见、非空或写入未隔离，在首条 DDL（含版本表）前拒绝。不得以刚连到的库自动回填预期身份。以第二个专属测试目标证明错库零变更。建库管理、单库迁移、日常非 root 最小 DML 权限分离，应用不得持有 root、DDL 或跨库权限。
2. 交付可直接操作的受限初始化入口，基于生产镜像 `python main.py --maintenance schema` 和 `scripts/maintenance/bootstrap_or_migrate_schema.py`。预检完整依赖和证据目录，独占防并发，再由 Python Alembic 逐步升级。本次静态基线为 40 份迁移，单根 `d4e6f8a0b2c4` 至 `e4122104c101`，执行前复核图。逐项列明历史 ACQ、TASK、OBS、ENERGY 等迁移的目标、operation ID、窗口、时区和确认输入来源。仅在实查空集后允许 `ACQ_REGISTRY_R3_EMPTY_CONFIRMED`。为 `e8c6b2a4d019` 提供私有绝对路径 `ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE` 并持久保存核对证据。为末次迁移显式传递 `context.config.attributes['plc_facts_maintenance']` 的 database、server_uuid、writes_paused，必须有停写事实。不得伪造确认、跳步、stamp、create_all、调用 schema-maintenance 补表或靠测试注入补齐入口。
3. 核对唯一 head、所有启用模块的表列、类型、索引、约束、默认值和时间语义，含采集 ingest_contract。检查启动与重启无隐式建表。重跑空库入口必须无变更并明确拒绝非空，包括已有业务表但版本表缺失或零行、未知版本、多头、半成品。实测中断、证据缺失、并发与权限不足。MySQL DDL 可能部分提交，失败即停写、保留原证据和现场，换新空卷重演或在另一专属空库恢复核对，禁止自动续跑和原地清库。
4. 结构通过后，在已核验目标用同镜像 `python main.py --maintenance bootstrap-users` 临时开启 ADMIN_BOOTSTRAP_ENABLED，指定合成账号和强密码，RESET_PASSWORD 关闭。验证首次 created、再次 exists 且不改密不提权，关闭开关、清空初始化密码、撤换维护凭据并重建容器。用真实登录创建主管、操作员，重启后复查账号、权限和原密码行为。交付逐步命令、输入来源、预期输出、失败停止点及恢复方式，干净环境照手册即可完成。

## 4. AC02 生产装配与私有配置

- 用 [生产组合](../../deployment/python-typescript/docker-compose.prod.yml) 的 Python Dockerfile、`python main.py`、正式 TS dist 和 Nginx。生产禁 reload、调试、前后端 Mock、登录演示与开发代理。按锁定 Node/pnpm 检查 typecheck、模块、production access、测试及 build。验证真实构建继承顺序、Docker 构建参数、`/api/v1` 同源转发、深链刷新、资源 404 与缓存、API 错误不回 SPA。生产 stdout 与落盘为 JSONL，核对权限、轮转、错误可定位且无敏感值。
- 正向构建 `VITE_SCHEDULING_ADOPTED=true` 对应 Python `SCHEDULING_ADOPTED=true`。另验双关和两种错配、旧书签与 503。明确 VITE_SUPERVISOR_PAGE_ACCESS_JSON、VITE_OPERATOR_PAGE_ACCESS_JSON 及 `API_PERMISSION_MODE=actions` 下两角色 API 权限 JSON，操作员页面为主管子集。验空列表、错误授权被拒、管理员专页、直接 URL 与绕过菜单直接调用、未登录和过期会话。记录 legacy 默认差异。按实际认证合同分别验用户 JWT、消费者凭据、公开 Integration，禁止把来源键当鉴权。未认证写入口须列明网络隔离与允许来源，未受控暴露阻断现场采用。
- 修复以下四个加载器在 `/app` 下把 `/` 当仓库根，误拒全部外置文件的问题。源码运行仍拒仓内私有文件，容器仅准显式受控的外置只读路径（如 `/run/pw/`），拒应用目录、越界链接、目录、缺失、畸形、超限及权限不合规文件。实测关闭、正确、错误配置和重建换配。Windows NTFS 经 Docker Desktop 挂载若映射宽权限，须提供受限 Linux 卷或等效安全复制流程，验证 UID、模式、只读与清退。禁止放宽消费者文件的组及其他用户权限检查。

| Python 文件与配置 | 验证边界 |
| --- | --- |
| app/task/eligibility.py · TASK_INTEGRATION_ENABLED / TASK_INTEGRATION_PROFILE_FILE | 验加载器本身。当前通用任务路由不据此推断开关生效，不恢复旧映射 |
| app/equipment_observation/profile.py · OBSERVATION_ENABLED / OBSERVATION_PROFILE_FILE | 验实际设备、监控、能耗读写范围和目标校验 |
| app/plc_facts/v2_config.py · PLC_FACTS_V2_ENABLED / PLC_FACTS_V2_PROFILE_FILE | 验来源登记、v2/v3、消费依赖与浏览的独立条件 |
| app/plc_facts/consumption_config.py · ACQ_CONSUMPTION_CREDENTIALS_FILE | 验消费者身份、动作、错误凭据及文件权限，不能替代网页登录 |

另核 `PERFORMANCE_INTEGRATION_ENABLED`、设备/生产者、存储模式及 ADOPTION_FILE 的旧采用链，按实际注册的 `app/performance/api/routes.py` 验通用接口，禁止以加载旧配置代替实绩操作或强行重挂历史入口。逐项交付宿主路径、容器路径、变量、默认值、调用点、启停和失败症状。

## 5. AC03 全模块业务矩阵

以实际 TS manifest、路由守卫、Python Registry、显式 router 和运行镜像的路由清单对照 [API 索引](../../../contracts/pw-api-index.zh-CN.md)。按方法和路径列出启用、隐藏兼容、退役和禁用项，新增或漏项说明归属。每个启用页面在真实浏览器操作，每组后台能力用真实 HTTP 跑通。写入经正式入口，再用独立 GET、页面刷新和库内业务键核对。只读页面通过所属写入口制造可预测数据。每组记录角色、样本、状态码、关键字段、失败断言及重启结果。禁用项验不可用，不计成功业务数。

| TS 路由（相对站点根）或后台能力 | 最少业务实证，API 相对 /api/v1 |
| --- | --- |
| login、system/user | auth 登录、me、刷新、登出及失效，users 新建、改密、修改角色、禁用与删除，验证拒绝及状态保持 |
| system/dictionaries、dictionary-items 与 project（API） | 字典及条目增改查删、关联和冲突，project 创建、列表、详情、统计。逐项记录实际鉴权 |
| plan/list、plan/shared-fields、plan/local-fields | task-field-configs 配置共享及本地字段，plans 与 integration/plans 创建、更新、按 taskNo 查回，验证输入约束 |
| performance/list、performance/shared-fields、performance/local-fields | 同单核共享字段及本地隔离。performances 与 integration/performances 写入、局部更新、完工、分别读回计划与实绩，验证省略 productionStatus 回到 running 和其他省略值保留 |
| quality/list、local-fields、spc（均在 quality 下） | field-config、results 及 Integration 按 taskNo 提交结构化检测项、更新、查询，SPC 数据、筛选、统计与导出。quality/control/:id 仅验旧链接跳转和授权 |
| scheduling/calendar、records、config（同前缀） | teams、versions、shifts、fields、records、calendar、effective-config、current-shift 及 Integration，配置生效、跨日班、冲突、冻结与历史查询。验 scheduling 根和 auxiliary/shift 跳转 |
| auxiliary/stop、maintenance/faults、log、fields、types（后四页同 maintenance 前缀） | maintenance 的 field-configs、type-configs、stop-records、fault-logs、maintenance-logs 及 Integration，配置、建改查删、时间边界、类型引用和非法状态 |
| acquisition-data/realtime、history、sources（同前缀） | admin/acquisition-sources 登记、修改，integration/plc-facts 的 v2 与 v3 capabilities、samples，验证重放、冲突、最新与迟到历史、选项、详情和来源。复测六个 GET 独立失败与恢复 |
| acquisition-consumers（API） | 创建、运行状态、租约、状态查询、next、pending、ack 七操作贯通，验越权、过期租约与重复确认 |
| equipment/production-parameters、drive、temperature、cleaning、observations/admin、observations/data（同前缀） | equipment 配置设备、写来源、指标绑定，integration/observations 定义、上报、latest，验证任务关联、实时值、数据管理及范围拒绝 |
| monitor/temperature、drive、cleaning、observations/admin、observations/data（同前缀） | monitor 独立验配置、样本管理、历史筛选、任务候选、曲线与设备隔离，不以设备页面代验 |
| auxiliary/price、monitor/consumption、energy/observations/admin、energy/observations/data | energy/pricing 配价和时段命中，表计、来源、采样组、曲线组、能耗样本及 integration/energy 定义、上报、最新和历史，核算已知用量与价格 |
| 服务、control-agent、schema-maintenance（API） | 根信息与健康，授权范围、签发、校验三操作只用合成身份，禁发现场指令。维护仅查 status，initialize、upgrade 仅做无副作用拒绝验证 |

逐项核销边界。auxiliary 只有兼容声明。TS dashboard、aiis_demo 与 Python dashboard、aiis_demo、hr、reports 保持禁用。旧 monitor 历史、PLC DB-block raw/latest、PLC facts v1、旧机器事件和补计划动作维持退役。旧 CA 直库快照、旧任务及实绩映射不恢复。无公开写入口的只读统计须说明数据准备来源，必要时仅向专属库插入可审计合成前置样本，禁止直接填入待验结果。

## 6. AC04 恢复与 AC05 可选 Standalone 回归

- B 每轮都在保卷条件下重启 MySQL、重建后端及 Web，核对各模块已存样本、上海时间、权限和日志。隔离模拟断库、缺文件、无权、错误输入和提交结果未知，验证错误不伪装为空、无自动补写、恢复后对账且无重复。备份合成库并在另一空卷恢复，核对结构、行数、关键记录和真实应用读写。用同一已验证源码生成两份与同一 schema 兼容的构建，通过不同的公开构建标识区分，记录差异及摘要。演练停写、替换、核验和回切，确认实际运行版本与数据一致。新项目无需历史版本，演练仅证明应用替换与回切流程。首次现场上线无前版时按第 7 节停新端恢复。
- B 须记录 Mac 实际芯片和运行平台，核验 Windows x64 目标所需 Linux/amd64 基础镜像与构建配置，报告原生、模拟及未验证项。Mac 通过不等于 Windows 实机通过。
- C 以全模块通过的精确候选制作 [Standalone](../../deployment/standalone/python-typescript/README.zh-CN.md)，包含 Python 与 Web 镜像归档、同版 dist、Nginx、Compose、占位配置、初始化与回退手册、架构、版本及校验清单。MySQL 外置。按 Windows x64 + Docker Desktop/WSL2 Linux 容器规划 `linux/amd64`，核对实际镜像平台、摘要、离线 load 和资源映射。默认只发布 Web。无源码、无构建、无外网、禁止 pull，在独立目录用新库从零重复 AC01–04 和全表业务。QA 用本人环境复验 Development 原包并比对哈希。宿主架构、模拟执行、原生 Windows、现场网络与人验分别报告，ARM 单跑不能证明 amd64。
- 失败须保留脱敏复现记录。缺镜像、架构、权限或证据列 blocked，实际错误列 failed。禁止以本地测试宿主、mock、菜单、健康检查或单个管理员操作替代。修改候选后重新核对受影响链路及整包一致性，重交 fresh QA。

## 7. Windows 新项目源码部署（交付手册，真实操作另批）

1. **Mac 确认源码。** 两轮验证通过后列明已验证文件清单、摘要和未提交差异。Owner 自行审阅、提交并通过 GitHub 同步，记录包含全部已验改动的完整 commit SHA。严禁提交私有 env、凭据、profile、数据库、日志、dist 或镜像。本单不执行 Git 写操作，不假定当前远端 main 已包含候选。
2. **Windows 取同版。** 在独立新目录拉取，核对 `git rev-parse HEAD`、工作树及交付文件与已验版本相符。核对 Docker Desktop/WSL2 的 Linux 容器模式、CPU、Compose、Node 和 pnpm 版本。确认目标架构（x64 对应 linux/amd64）与固定 Nginx 镜像。此步只准备环境，完成下一步配置后再构建。使用新项目名、独立目录和空闲端口，冲突时换新资源，禁止停改原栈。不要求从 Mac 传镜像、离线包或配置。
3. **新库和私有配置。** 另批后 DBA 可在 Windows 已安装且兼容的同一 MySQL 实例或另给 IP 的实例上新建独立空 schema 与专用账号。宿主 MySQL 用 `host.docker.internal` 与实际监听端口，远端用获准 DNS/IP 与端口，容器内 localhost 不指向宿主。核对来源授权、监听、防火墙、TLS 和时区，仅授权新库。由 Windows 端从样例重新创建生产配置和所需私有文件，生成新密钥，检查挂载权限，明确并核对 TS 的 VITE 公开参数、排班和角色设置。配置完成后，在 Windows 本机按目标架构从源码构建 Python 生产镜像及 TS dist，核对构建结果及 Nginx 挂载。旧库仅保留备查，不连接、不导入、不升级、不 stamp、不纳入备份恢复演练。
4. **另批后验收。** 按 AC01 先核新库身份与空库，再迁移、建账号、关初始化、启生产服务并复核角色与业务。仅用新项目数据，故障时停新端、封存并核对新写入，仅恢复新项目已验证的兼容版本与备份。首次无可回退版本则停服排障，不转投旧端、不双写。手册须给出 PowerShell 工作目录、按顺序可执行的命令、填写值、预期输出与失败停止点，现场指导每次只推进已具备条件的一步。

## 8. 交接与审批记录

Development 按 aiis、project-governance、backend-arch、backend-packaging、backend-script-tooling、frontend-ui、interface-lineage-audit 及适用的 Docker、浏览器验证规范执行，涉及文案与结构时用 i18n-workflow、code-document-indexer。完成后在 tasks.md 记录命令、退出码、逐项证据、资源账、正式源码一致性、目标可用性及 developer_handoff。fresh-context Verification 读取完整任务和具体差异，独立复验并在 checklist.md 记录逐项结论与遗漏。QA 通过后仍待 Human Owner 终验，未经批准禁止现场操作、上线和发布。

交接前停本轮临时服务，保留受控证据与待验资源。终验且证据已持久化后依授权逐项清退任务容器、网络、卷、专属镜像及临时目录，复核无残留，保护共享缓存和待交付候选。每次报告列出已回收与保留项、原因和清理时点。范围、风险或权限实质变化需新 Revision。

**Human Owner 已批准 r1 A+B 范围。** 原文如下。

> 批准 ARCH-PW-005 r1 A+B，授权 Mac 上两轮专属 Docker、空库迁移、合成读写及终验后定向清退。不要影响现有的 3307 开发库，C# 那边继续独立开发。

交 Development 实施。C 未批准。尚无实施、QA、Windows 实机或现场验收结论。

## 9. ARCH-PW-005 r2 已批准修订（A+B）

**r2 全文为上文 r1 A+B 加本节替换条款。** 第 1、8 节批准记录仅属 r1。其余范围和验收不变。r1 新库迁移受阻，原授权无法覆盖全局权限，暂停该链路。保留 r1 失败卷、日志、迁移证据和 Development 记录，不在原实例上补权、续跑或清库。

### 修订依据和风险

据 Development 交接，正式镜像在隔离空库执行到 `d8f2a4c6b915` 时，单库权限未通过跨库检查。静态复核迁移链，发现该步和后续 `c716ab3d90ef` 均直接检查 `SHOW GRANTS` 中 `*.*` 上的 SELECT、SHOW VIEW、TRIGGER、EVENT。后者还拒绝部分撤权记录，校验目标库 ALTER、DROP、INDEX、CREATE、INSERT、UPDATE 等权限和会话时区。另有多步检查跨库对象依赖，`4e6a8b0d2f14` 核对授权，`da6c32f8a701` 创建采集保护触发器。未发现第三处同样的显式四项全局授权检查。实际全链仍待验证。

这些权限可读取实例内其他数据、管理触发器和事件，风险超过只读元数据查询。独占实例、受限窗口、撤权复核和触发器实测均为放行前提。不得削弱历史迁移检查或修改已发布迁移。

### 替换第 2 节和 AC01 的单库迁移权限条款

1. 两轮各自在原角色范围内从 database-only 生产模板新建专属 MySQL 8.4.6 实例和新空卷重演，不增加第三轮角色。迁移前由独立管理连接核对登记的实例、UUID、空目标库、全部 schema、账户、会话及网络，除系统库和唯一目标库外不得存在任何库。仅限本轮内部隔离网络，不发布数据库端口，关闭日常应用及其他写入者，独占至撤权完成。发现额外库、未知访问、非空或无法独立证明身份立即拒绝授权和 DDL。
2. 管理身份仅负责建库、账户与权限管理和核验。生产镜像使用非 root、限定来源的一次性迁移账号。只在目标库必要迁移权限之外临时增加上述四项直接全局权限，仅限此次从零到 head 的维护窗口。禁止 ALL、GRANT OPTION、额外角色、其他全局权限或 root 执行迁移、业务、账号初始化。管理员凭据不得进入应用或迁移容器。记录授权前、授权后和收回后的脱敏权限差异，首条 DDL 前再次核验。若还需扩权或修改实例安全策略，停止并回 PM。
3. 成功、失败、超时和中断都须结束迁移连接、锁定账号、撤销四项全局权限和多余库级权限，核实无遗留会话、无有效全局权限且不能再登录。独立管理侧负责异常收尾，实例失联时保持隔离，恢复可控后先清权再做其他操作。无撤权证据即阻塞，不启动日常服务。失败保留现场，禁止半成品续迁。
4. 核对实际触发器及 DEFINER。若迁移账号为定义者，保留锁定身份和触发器运行所需的最小目标对象权限，不删除定义者或残留通用 DDL。用非 root 最小 DML 身份验证正常采集、消费和受保护写操作拒绝，重启及恢复后复查。撤权核验合格后方可按 AC01 初始化账号、启动日常服务。两角色分别提供成功与中断收权、错目标预拒、最小权限及触发器行为证据。额外业务库情形只能在授权前验证拒绝，不得给该实例全局授权。

### 替换第 7 节第 3 步的实例选择和授权条件

Windows 指南优先使用全新独占的 database-only 实例。已有 MySQL 服务或另给 IP 只有在可证明实例全新、独占且符合上述全部隔离条件时才可采用本流程。共享、旧有业务实例即使另建空 schema 也禁止授予上述全局权限，应另建专属实例。Windows 仅交付手册，实际操作另批。C、3307、旧栈、真实库、设备、C#、JS、Git 写入和发布边界不变。

### 批准与衔接

**Human Owner 已批准 r2 A+B。** 原文如下。

> 批准 ARCH-PW-005 r2 A+B，按第 9 节执行，C 不批

交 Development 同步 tasks 主版本，保留 r1 阻塞证据并按第 9 节在全新专属实例上恢复。独立 Verification 只接收同版正式交接。C 未批准，尚未最终验收。

## 10. ARCH-PW-005 r3 已批准修订（A+B）

**r3 沿用 r2 A+B，仅对第 9 节的实例安全策略增加以下一项例外。**

### 已发生的开发轮事实

Development 在 r1、r2 各自新建的 Mac 专属 MySQL 实例及 r2 隔离恢复实例的启动配置中使用了 `--log-bin-trust-function-creators=ON`，以便在启用二进制日志时由非 root 迁移账号创建 `da6c32f8a701` 的采集保护触发器。database-only 基础和生产模板未设该参数，开发轮通过专属覆盖配置加入，交付验证脚本及手册示例也包含该设置。现有记录未显示修改已有实例。

该参数放宽实例对函数和触发器创建的限制，在任务实例生命周期内持续生效，按原配置重启仍生效，迁移账号撤权不会关闭它。**使用前未就此参数单独取得 Human Owner 确认。** Human Owner 在 r3 接受已记录的开发轮使用事实，该决定不追溯为事前授权。

### 已批准边界及验收

仅限第 9 节两轮 Mac 隔离验证各自全新独占的 MySQL 8.4.6 实例及同条件恢复实例，在首次创建时使用上述启动参数，随本任务实例清退而结束。不得在已有实例动态修改或持久化该变量，不得改共享模板默认值、扩大账号权限或放宽其他安全策略。保留第 9 节所有身份、网络、停写、撤权、锁户、触发器及恢复验证要求。分别记录启动配置来源、实际变量值、重启后状态及清退情况。手册明确标注仅适用本任务隔离验证，Windows 现场使用另批。C 仍未批准。

**Human Owner 已批准 r3 A+B。** 原文如下。

> 批准 ARCH-PW-005 r3 A+B，接受已记录的开发轮使用事实，按第 10 节继续，C 不批。把 TS 生产构建残留也清理好，完成独立 QA，不要影响现有的 3307 开发库。

S2 的 TS 生产 dist 残留清理属于第 2 节及 AC02 原范围。Development 清理并复核生产构建后按 r3 重新交接，由 fresh-context Verification 独立复验。全程隔离 3307 开发库。C 未批准，独立 QA 与最终验收待完成。
