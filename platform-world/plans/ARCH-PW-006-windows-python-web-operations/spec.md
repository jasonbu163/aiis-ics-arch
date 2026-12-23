Task ID: ARCH-PW-006
Revision: r2
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 待 Human Owner 审阅 r2 A+B，尚未授权实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Windows 单机四组合统一部署与运维，首期交付 Python + TS 和 Python + JS
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-005, ARCH-PW-003, ARCH-BE-021, ARCH-BE-028

# Windows 单机部署与运维

**四种组合共用一个 PowerShell 入口。本次只提请审阅 A+B，先交付 Python + TS 和 Python + JS。** C# 两组待后端就绪后另批接入。Windows 实机按组合独立验收，Python 无需等待 C#。

### 首次安装选一行

目标语法为 `.\pw.ps1 install [-Backend python|csharp] [-Frontend ts|js]`。省略参数时分别默认 python、ts。以下是规划用法，脚本尚未实施。

建议以 Windows 11 Pro / Enterprise x64 为实机验证基线，不按系统版别额外设限。需预装 PowerShell 7.4+、Git、Docker Desktop（Linux 容器、Compose 支持 `--env-from-file`、`!reset` 和 `!override`）、Node 22.19.0 和 pnpm 11.11.0。脚本检查并调用构建工具，宿主机无需安装 Python 或手动运行 pnpm。由操作人从 GitHub 取得已确认提交的干净源码，在 PowerShell 进入该版本目录。

```powershell
Set-Location C:\src\aiis-ics-arch\platform-world\deployment\windows
.\pw.ps1 install                             # Python + TS，默认
.\pw.ps1 install -Frontend js                # Python + JS
.\pw.ps1 install -Backend csharp -Frontend js # C# + JS，待 C
.\pw.ps1 install -Backend csharp -Frontend ts # C# + TS，待 C
```

核对新建资源与临时授权提示，确认已有的安装授权，按提示安全设置首位管理员密码。成功后打开 **http://127.0.0.1:18081**，用提示的管理员账号登录。无需手写 env、YAML、SQL 或逐项执行 Docker 命令。未提供站点私有资料时，结果单列基础服务可用和采集、观测等未启用项。

### 日常运维无需重复选型

四个命令从安装状态读取前后端组合和当前版本。更新时从指定新提交的对应目录执行。

```powershell
.\pw.ps1 start
.\pw.ps1 stop
.\pw.ps1 update
.\pw.ps1 backup
```

## 1. 需要批准的范围

[ARCH-PW-005 r3 A+B](../ARCH-PW-005-python-ts-production-readiness/checklist.md) 已终验 Mac 隔离实测和 TS 手册。其 [验证程序](../../deployment/python-typescript/verify_empty_mysql.py) 固定使用 desktop-linux，检查本机 Unix 端点并使用临时资源和专用参数。这里复用已验证的生产入口与隔离原则，Windows、JS 和本次权限均需独立确认。

| 阶段 | 拟交付范围与批准边界 |
| --- | --- |
| A 共用入口和双语手册 | 定义四组合的参数、配置、状态、五项操作和验收合同，实现共用脚本、帮助、预检、错误处理与文档。允许锁文件依赖、构建、静态检查和无服务模拟。Mac 缺 pwsh 时可在明确授权后从官方来源获取并校验便携 PowerShell 7.4+，限任务目录，禁全局安装或改执行策略。A 不启动 Docker 或连库。 |
| B Python 两组合，依赖 A | 实现 Python + TS 和 Python + JS 的完整部署与运维。Development 与独立 Verification 各自在 Mac 通过脚本运行本机 Linux 容器，分组合实测安装、启停、更新、备份恢复及业务。包含下述建库、临时授权、触发器参数、收权和清退。 |
| C C# 两组合，另批 | 具备下述证据后再接入 C#，分别实测 C# + JS、C# + TS 的五项操作、业务和恢复。不得以 Python 验证替代。 |
| D Windows 实机，按组合另批 | 每组完成对应的 B 或 C 后即可单独进入 D。在指定的干净 Windows 测试机上按该组合复验。Python 两组可先走 D 和后续上线审批，均不依赖 C。无实机或授权时交付步骤并标待验。 |

### C# 接入条件

[ARCH-BE-021 r2](../ARCH-BE-021-csharp-docker-delivery/spec.md) 仍是针对旧匿名 Plan 三接口的容器草案。无需先交付该旧切片，其启动结果也不能证明当前后端生产就绪。[ARCH-BE-028 r4](../ARCH-BE-028-csharp-full-api-parity/tasks.md) 仍在实施，240 项 API 装配后仍有回滚修复、清退与全量验证工作，尚未交接。两项工作独立保留。

进入 C 前需核对同版 C# 可复现的 Linux 生产镜像、原生配置与日志、健康检查、业务及 API 兼容结果、管理员初始化、认证和角色授权、共库读写与 JS/TS 联调证据。届时按实际成果明确接入文件、版本、风险与授权。A+B 不制作 C# 镜像、修改 C# 文件或运行其联调。

### 共用数据边界

每个环境只选一个前端和一个在线业务后端，共用同一 MySQL 业务库和同一组表。仅在获批的结构初始化窗口使用一次性 Python Alembic 维护容器，结束后退出并收权。C# 仅映射已有结构，不建库、建表或迁移。禁止双写、切换后端补写、结果未知自动重试或默认切换。另批切换后须重新登录。

本次 A+B 不含 C、D。各阶段都排除现场部署、真实数据、真实配置和设备、Git 写入与发布。旧栈、已有业务库和 3307 开发库连探测也不做。

## 2. 操作合同

### R1 统一入口和状态

- 裸跑和帮助只显示用法，不读配置、不创建目录、不探测服务。非法选项、组合不符或缺少必需状态时明确失败。仅 install 接受 -Backend 和 -Frontend。A+B 请求 csharp 时在参数解析后立即提示“C# 尚未就绪”，非零退出，不读配置、不写状态、不探测 Docker、不构建或触库，也不回落到 Python。拒绝通过重装或日常命令改换组合。
- 首次检查本机 Docker 上下文、Linux 平台、Compose 合并能力、依赖和锁文件、提交与源码完整性、端口、空间和目录权限。拒绝远端 Docker、占用和未识别资源。显式选择所有文件、项目名、镜像、路径和网络，检查最终配置，隔离进程环境、开发 env 与 Compose 默认值。不自动拉取或改写源码。
- 默认在工作树外 `%LOCALAPPDATA%\AIIS\PW` 按当前用户持久保存受限配置、状态、日志、备份、迁移证据和按版本区分的运行文件。记录安装标识、后端、前端、提交、镜像 ID、dist/配置摘要、项目、网络、卷、实例身份和操作阶段。保留当前及上一可用版本，私密值与状态分开。新窗口或重启后只需同用户和入口，启停、备份及回退不依赖旧源码目录、临时变量、在线重构或重新输入数据库口令。
- 五项操作互斥，原子更新状态，逐步记录并核对实际资源。成功返回 0 和可验证结果，失败非零并显示失败阶段、保留状态及下一条安全操作。重复操作不重置账号、密钥或数据。状态丢失、损坏、过期锁或资源不符先核实，禁止猜测接管。进程被杀后先完成必要的隔离和收权。

### R2 构建和生产装配（B 的 Python 两组）

- [TS 生产组合](../../deployment/python-typescript/docker-compose.prod.yml) 已支持独立镜像、外置 env、日志、dist 和只读私有卷。[JS 旧组合](../../deployment/python-javascript/docker-compose.prod.yml) 固定镜像和仓内路径，默认发布后端 8000，缺私有卷。Windows 统一使用安全装配和按前端选择的覆盖文件，保留两版原手动入口。仅 Nginx 发布回环地址，移除宿主网关回退。两版按各自 nginx.conf 将 /api/v1 同源代理到 Python backend:8000，健康路径映射 /health。后端只通过独占内部网络访问 MySQL。
- 分别用各自锁文件和 pnpm 11.11.0 冻结安装，执行模块检查、模块测试、生产模式 check:access、build，TS 含 typecheck。使用 Python 生产 Dockerfile 和锁文件。JS 当前缺独立生产样例及 TS 的构建 envPrefix 限制，补齐公开参数白名单与样例，禁 Mock、演示账号、调试及开发代理残留。向环境注入假代理、C# 地址和无关 VITE 值，验证产物和实际请求均无污染。禁止把后端配置交给 Vite。
- 安装自动生成独立随机数据库及应用秘密、最小权限配置和公开构建参数，默认仅管理员可管理，额外角色不得默认扩大权限。页面授权按各版 manifest 校验，操作员为主管子集，Python actions 权限单独校验。排班两端开关一致。可选集成默认关闭，手册列明排班、任务/实绩、观测、采集和消费者的实际启用条件、来源限制、配置位置与更新办法。沿用[私有配置边界](../../docs/python-typescript-operations.zh-CN.md)，按需从受限目录写入专属 Linux 卷，核实 UID、权限与只读 /run/pw，坏配置拒绝。加载旧文件不能证明路由已启用。后续启用时，操作人按手册把获准的配置和私有文件放入 `%LOCALAPPDATA%\AIIS\PW\pending`，执行 `.\pw.ps1 update`。按文件清单校验后将其纳入独立候选，成功才生效，失败保留原配置。
- Windows 私密目录限制 ACL，拒绝越界链接。口令使用安全输入，秘密不进参数、历史、明文输出、报告、镜像层、前端、状态清单或普通日志。生产服务日志按 JSONL 检查轮转与脱敏，时间按 Asia/Shanghai。保留独立受保护的恢复密钥和管理员凭据保管说明。

### R3 install 只初始化全新独占实例

1. 从 database-only 基础及生产模板叠加专属覆盖，新建 MySQL 8.4.6、内部网络和全新空卷，不发布数据库端口，不使用模板自动授予的宽权限应用账号。管理侧独立登记实例 UUID、库名、容器和卷。迁移端复核地址、身份、版本、上海时区、权限、空对象、会话和停写事实。仅允许系统库及唯一目标库。错库、多库、未知连接或证据不足在授予临时权限和迁移 DDL 前拒绝。
2. 明示历史迁移所需风险。仅在获批的新独占实例和同等恢复实例创建时允许启动参数 `--log-bin-trust-function-creators=ON`，它会持续放宽实例限制，重启仍生效。不得动态修改、写入共享默认值或沿用 PW-005 的批准。现场须另有明确目标和参数授权，缺少授权即停。分别记录实际值和重启结果。
3. 管理身份留在数据库管理侧。仅首次迁移窗口给限定来源的一次性非 root 账号必要目标库权限及直接全局 SELECT、SHOW VIEW、TRIGGER、EVENT。无 ALL、GRANT OPTION 或额外角色。核权后用一次性维护容器调用 Python 生产镜像 `python main.py --maintenance schema`，按[迁移条件](../../docs/python-typescript-operations.zh-CN.md#空库迁移核对)逐步运行唯一 Alembic 链并持久保存证据。禁止伪造确认、stamp、补表、改历史迁移或跳步。
4. 成败、中断和超时均须独立管理侧终止会话、锁户、撤全局和冗余权限并验证不可登录。保留触发器 DEFINER 所需最小对象权限。失联保持隔离，恢复后先收权。未核实收权、结构和触发器行为不得上线。半迁移保留证据、封存原卷，另行确认换新空卷或恢复，禁止清库和自动续迁。
5. 日常仅用单库非 root 最小 DML。B 通过 `--maintenance bootstrap-users` 一次性建管理员，禁重置，关闭开关、清除初始化秘密、重建日常容器。仅在状态和证据证明已完成步骤时安全重入。核验登录、授权、服务及数据库就绪后报告成功。

### R4 start 与 stop

start 核对身份和版本后依次启动原数据库、所选后端、Nginx，限时检查容器健康、同源 API、数据库读通和实际页面版本。stop 先阻止新请求并排空写入，再停 Web、所选后端和专属数据库，核对停止。已达目标时幂等成功。禁止删卷、自动建库、隐式迁移、替换配置或影响其他项目。

### R5 backup 与恢复

- 明确维护窗口，停入口与写入者，确认无写连接。已停机时只临时启动已核验数据库。用受限临时身份做一致性逻辑备份，含结构、数据和触发器，结束收权。配套保存恢复所需配置、私有资料、版本、授权重建说明和摘要。首次生成备份密钥，使用当前用户受保护的密钥存储，另行安全保管可恢复副本，日常备份免重复输入。密钥不可用即停，不静默换钥。备份加密后校验解密、完整性及非空后才原子标记完成，输出位置、时间、版本和校验值。失败不覆盖旧备份。安全时恢复原启停状态，否则保持停写并告警。
- 手册提供独立恢复步骤，不新增日常命令。只向另建独占空实例恢复，先验密钥与摘要，重建受限账号和 DEFINER，核对表结构、逐表行数、业务键、权限、触发器、登录和读写，重启复查。损坏包或错密钥拒绝导入。禁止覆盖原库。明确同机备份风险、外部安全保管及备份后新增数据的人工对账。

### R6 update 与回退

操作人从 GitHub 将指定提交取到新目录，从该目录执行 update。脚本按自身路径定位源码，读取并显示完整 HEAD 提交号，核对操作人确认的目标和干净工作树，记录交付文件摘要。新旧源码、构建目录和运行文件分离，不覆盖在用文件。仅隔离演练可用正式工作树中拟交付文件的两份可区分快照，按基线提交、差异和逐文件摘要核验候选，不创建 Git refs 或提交，不冒充已发布版本。

先构建独立候选，核对所选前后端、运行文件、配置、依赖表列、类型、索引、约束、触发器与数据语义。需要迁移、无法证明旧版兼容或配置缺失时保留原服务并拒绝切换。禁止仅凭全库 revision 判断兼容性，禁止自动升降库。相同版本和配置重复更新无变化。受控配置变化也可走同一流程。

切换前停写，执行 R5 且保持停写，备份失败不得切换。保留原状态、镜像、dist、Nginx 和私有配置。候选在开放前验健康、登录、权限与样本读回，通过后原子切换并恢复原启停状态。失败仅在同库仍兼容且无未决写入时回退原版并复验，更新仍返回失败。无可回退版本、回执不明或对账失败保持停写并说明恢复路径。无自动补写、双写或回灌旧备份。

## 3. 验收矩阵

A 核对四组选型合同。B 按 Python + TS、Python + JS 分列记录。后续 C 按 C# + JS、C# + TS 分列，D 按获批组合复验 AC2 至 AC5。各角色、平台和组合独立使用资源。运行实测必须调用交付入口，禁止靠额外手工步骤补齐脚本功能。

| 编号 | 验收证据 |
| --- | --- |
| AC1 A | 四种显式组合与省略参数默认值、两种 C# 请求无副作用拒绝、状态持久化及禁止跨组合切换，PowerShell 语法、无副作用帮助、参数与退出码、模拟故障和中断、路径含空格和中文、环境污染、双语手册标明四组状态并核对链接。无 pwsh 不得声称脚本已运行。 |
| AC2 B/C/D | 各版构建与产物扫描通过。干净交付快照按手册分别安装，错目标、额外库、端口碰撞、权限不足、迁移中断和并发均安全拒绝。核实授权前后、触发器允许及拒绝、管理员重复初始化不改密、私有卷权限、跨窗口启停和重复安装。D 增验 Windows 路径、ACL、Docker Desktop 及系统重启后原数据保持。 |
| AC3 B/C/D | 分别以默认配置和合成启用配置，按实际路由、Registry 与 [PW-005 AC03](../ARCH-PW-005-python-ts-production-readiness/spec.md#5-ac03-全模块业务矩阵) 逐项映射。所有启用页面做浏览器操作，启用 API 走真实 HTTP，写后独立 GET 与库内业务键核对。覆盖角色越权、登录失效、深链、静态资源 404、API 错误、开关错配、私有文件缺失、时间与日志。缺失及禁用项列差异，不以另一版代验。 |
| AC4 B/C/D | 运行和停机备份、损坏包拒绝、独立恢复、两个可区分候选成功更新、备份失败、候选不健康、结构不兼容、回退与重启。核对数据、镜像、版本、配置及启停状态。验证失败后下一步可按手册完成。 |
| AC5 A/B/C/D | 差异、交付清单、脱敏和资源归属可复核。按实际批准阶段报告通过、失败、阻塞及未测项。无 Windows 测试或真实现场证据须明确标注。 |

## 4. A+B 文件范围和交接

- 相对 platform-world，A 新增 `deployment/windows/` 下的 pw.ps1、必要内部辅助文件、覆盖模板、无秘密样例、测试和 README.md / README.zh-CN.md。B 在同一目录实现 Python 两组合。两份生产 Compose、database-only 模板和 Python 维护程序作为输入，保持既有入口。限于 JS 生产参数隔离可修改 `frontend-javascript/vite.config.js`、新增 `.env.production.example` 及对应测试。禁止改业务、开发行为、迁移、公共合同、standalone、C#、AW、其他任务或覆盖并行变更。超出范围先回 PM。
- A 双语同步根与 PW README、deployment README、deployment/python-typescript README、docs/python-typescript-operations、两版前端及 backend-python README 中相关入口，按需更新所属 CODE_INDEX。B 回填两组实测差异。Windows 手册为操作正文，列明前提、工作目录、输入与预期结果、备份恢复、更新失败、停机影响、安全边界和验证状态。保留原手动路径并区分 Windows Server。PW PLAN 及 plans/README 双语索引由协调会话同步。
- C、D 不继承本次写入或运行授权。B 仅在获批本地上下文允许定向 inspect、config、pull/build、创建、启停、重建、执行、查看脱敏日志、空库迁移、合成读写、故障中断和恢复。临时文件统一仓根 `.local/ARCH-PW-006/<角色>/<平台>/<后端>/<前端>/<轮次>/`，模拟外部状态放在该目录内交付快照之外。提前登记端口、容器、镜像、网络、卷和挂载。禁远程上下文、全局清理、down -v 和覆盖既有资源。交接前停临时服务，终验并保存证据后按批准范围逐项清退专属资源并核对。
- Development 及独立 Verification 按 aiis、project-governance、backend-packaging、backend-script-tooling、backend-arch、Docker 项目运维和浏览器验证规范执行，涉及前端构建和结构索引分别使用 frontend-ui、code-document-indexer。Development 在 tasks.md 记录正式源码一致性、实际命令、退出码、版本、资源和自检，developer_handoff 后由 fresh-context Verification 独立复验并记录 checklist.md。交接均列已清退、保留原因和清理时点。最终验收归 Human Owner。

## 5. 修订和待定项

- r1 为未批准的 Python 两组合草案，曾将 Windows 验收称作 C。已由本版整体替代，未据此实施。
- r2 将四组合并入同一操作合同，当前只提交 A+B 审阅，尚未取得开发批准。C 专指后续 C# 接入，D 专指各组合 Windows 实机验收。自动升库、跨组合切换、定时备份、外网开放、旧库接管和离线分发均不在本版。

建议批准用语（待本人确认）

> 批准 ARCH-PW-006 r2 A+B，交付共用入口、双语手册和 Python + TS、Python + JS。授权任务内便携 pwsh、开发与独立 QA 在 Mac 分组合隔离演练、专属空库迁移临时全局 SELECT、SHOW VIEW、TRIGGER、EVENT 及收权、新建专属及恢复实例的 log-bin-trust-function-creators=ON、合成读写与备份恢复、终验后定向清退。C、D 和现场另批。
