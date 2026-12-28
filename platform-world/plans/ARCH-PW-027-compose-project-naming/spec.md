Task ID: ARCH-PW-027
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-027 r2，仅限离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW Docker Compose 项目分组命名
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-010, ARCH-PW-018, ARCH-PW-022, ARCH-PW-024, ARCH-PW-026

# 让 Docker Desktop 显示 PW 环境和任务

ARCH-PW-022 的隔离 Dev 在 Desktop 中仅显示随机组名，难以分辨用途。用户要求「可以，就按你建议的命名规则来，统一调整一下部署脚本。先让 PM 出个 spec 我看看。」本稿只定义新建规则和既有站点保护。022、026 仅作示例，均不在本次操作范围。

<a id="r2-review"></a>

## 1. 新建规则与操作

r2 按 Owner 指示「可以，那就按你的建议让 PM 调整一版 ARCH-PW-027 r2，独立数据库的 Volume 也统一命名，Win11 和 Linux 托管式 Prod 暂时不动。现有实例不要动，先给我看看方案。」仅修订方案。新建独立库按存储方式分组，已有实例维持原名、原登记和原操作入口。

项目名以实际 Compose project 为准，包括最终模型的 name、传入的 `-p` 或 `COMPOSE_PROJECT_NAME` 以及容器的 `com.docker.compose.project` 标签。只改容器显示名无法满足要求。

| 入口 | 新建日常项目 | 任务示例 |
| --- | --- | --- |
| 独立开发库，默认或显式 bind | `aiis-ics-arch-database-only-bind` | 本版不新增独立库任务参数 |
| 独立开发库，显式 `--storage volume` | `aiis-ics-arch-database-only-volume` | 同上 |
| Docker Dev，两套组合共用一组 | `aiis-ics-arch-dev` | `aiis-ics-arch-dev-pw022`、`aiis-ics-arch-dev-pw022-01` |
| 手工或脚本准备的单站 Prod 应用 | `aiis-ics-arch-prod` | `aiis-ics-arch-prod-pw026`、`aiis-ics-arch-prod-pw026-01` |
| 随单站 Prod 另建的私有 MySQL | `aiis-ics-arch-prod-db` | 应用项目名追加 `-db`，如 `aiis-ics-arch-prod-pw026-01-db` |

1. 建议仅在 `dev.mjs create PAIR` 和单站 `init-db.mjs prepare ts|js SITE` 接受可选 `--task ARCH-PW-022 [--round 01]`。完整任务号使用 `ARCH-PW-` 加三位非零正整数编号（001 至 999），映射为小写 `pwNNN`。轮次为 01 至 99，必须显式指定任务。拒绝缺值、重复、未知项、非法格式和单独轮次，退出非零且不产生副作用。与 Dev 原 `--storage` 选项兼容。无参沿用帮助。不得从分支、路径、当前任务或历史值猜测编号或自动递增。
2. 例如在部署目录使用 `node dev.mjs create python-ts --task ARCH-PW-022 --round 01` 或 `node init-db.mjs prepare ts SITE --task ARCH-PW-026`。准备命令仍只生成本地文件。手工 Prod 沿用私有参数文件的 `COMPOSE_PROJECT_NAME`，直接填表中完整应用名。复用外置库或已登记独立库的应用只指定应用组，不生成数据库组，不改原库和网络。
3. 命名在新建时确定，写回既有项目字段。Dev 的 up、switch、rebuild、stop、status、logs，独立库的 up、rebuild、stop、status，以及 Prod 初始化和后续启停均消费原站点记录或原参数文件。禁止在后续管理命令传入新命名参数改绑。轮次只区分已隔离的新站点，不改变一份工作树一个 Dev 的目录锁、端口和互斥规则，不提供多站点选择或并行调度。

## 2. 入口与兼容边界

- macOS、Win11、Linux 的 [Dev](../../deployment/dev.mjs) 共用 Node 控制器，`dev.sh`、`dev.ps1` 已透传参数。Python + TS 和 C# + JS 切换保持组名和同一内置库。当前 `id + 'db'` 同时用于项目和校验。[初始化](../../deployment/init-db.mjs) 的 prepare、init-dev、init 必须区分 Dev 与单站 Prod，分别核对项目、容器、网络、挂载及应用参数。Dev 不另启应用组。保留随机 `pw` 加 12 位十六进制 ID、对应业务库名、TLS、维护镜像和身份文件的现有含义。
- 三平台 [独立库](../../deployment/database-only.mjs) 当前 create 生成随机名，固定名仅允许 ARCH-PW-018 已完成登记的 bind。r2 仅在全新 create 时按解析出的存储方式生成对应固定名。默认仍为 bind，显式 `node database-only.mjs create --storage volume` 才选命名卷。默认库名、`--database` 和回环端口语义不变。旧手工项目 `aiis-ics-arch-database-only` 及其卷 `aiis-ics-arch-database-only_mysql_data` 继续由原 Compose 管理。
- Win11 [单站首装](../../deployment/windows.zh-CN.md) 的 db.env 和 compose.env 分别指定私有库、应用项目，PW_DB_NETWORK 指向实际私有库默认网络。Mac [手工 Python + TS Prod](../../deployment/python-typescript/README.zh-CN.md) 及通用手工 Python + JS 兼容生产入口同步新建示例。保留 YAML 原始回退名、既有自定义项目及显式 `-p` 入口。手工命令必须核对最终生效项目与原文件一致，禁止用新默认值覆盖原站参数。
- **本次排除 Win11 和 Linux 托管式 Prod**。Linux `linux-prod.sh` 与 Win11 `windows/external.ps1` 共用 external.mjs，Win11 `windows/pw.ps1` 还有内置库安装路径。[托管构建](../../deployment/windows/build.mjs) 按随机站点 ID 与版本生成应用项目，候选、双栈、回滚可能同时存在。上述入口和对应数据库、更新、恢复与回滚全部保持现状。standalone 交付包、手工 DBA 自定义栈、原生部署、已退役 Python + JS Dev 保持现状。

## 3. 防止误接管

1. 新建控制器应在创建登记或写入目标数据、构建覆盖同名标签、启动容器之前，核对有效 Docker context 中同项目的运行及已停容器、网络、卷、预期资源名与相关镜像标签。保留站点独占、端口、目录和挂载检查。复用外部依赖须符合原入口的明确约定。发现占用、检查失败或归属不明即停，提示原站入口或另选已隔离轮次，不自动接管、清理、回退随机名或覆盖登记。
2. 单站 prepare 维持离线。直接执行 Compose 的路径在首次构建和 up 前由操作者按文档核对当前 context、最终项目名和资源占用，遇冲突停止。说明裸 Compose 不具备管理器的自动保护，并发操作需串行。禁止将只生成文件或只核对 YAML 视为已确认资源空闲。
3. 已有随机项目、旧 `.local/pw-dev`、现行 runtime 登记、018 固定名和原有自定义站点均按原入口管理，不自动改写或扩大可接受格式。[存储登记](../../deployment/storage.mjs) 与 [挂载检查](../../deployment/bind.mjs) 继续核对适用的 UUID、网络 ID、镜像、卷 token、目录身份、唯一挂载、服务标签和成员。项目名相同不能证明归属。缺失、篡改、混用新旧字段、异常额外成员或环境变量覆盖导致最终模型不符时，拒绝变更。不得为命名修改业务数据、库名、密码或授权。

### 独立库的两种存储互斥

- 两种方式共用 `runtime/platform-world/database-only`、同一站点锁和默认 `127.0.0.1:3307`。已有站点即使停机或改用其他端口也拒绝再次 create。端口被占用即停，不自动换端口、停旧库、转换存储或启动第二套。后续命令只读原登记选择方式，不接受 `--storage`。
- 全新创建可在尚无登记时核对预期固定名，随后沿用 pending 到健康后登记 UUID 和网络 ID 的流程。已有固定名必须与 db.env 和 storage.json 的 project、明确的 mode、完整登记及实际挂载一致。不得靠后缀猜测模式或让缺失登记的站点进入创建流程。旧随机名继续按原规则处理，保留历史无 mode 的兼容边界。
- [Volume 覆盖文件](../../deployment/docker-compose.volume.yml) 的逻辑卷 mysql_data 保持 external，实际卷为 `aiis-ics-arch-database-only-volume_mysql_data`。新建先拒绝任何同名卷，包括无人使用的卷。沿用管理器预建本地卷、生成随机 token、核对卷标签 `pw.site` 和 `pw.token` 与登记一致的流程。挂载前核对无使用者，挂载后仅允许该项目的 MySQL 容器使用，计入已停容器。容器标签 `pw.mysql.volume` 与实际可写挂载到 `/var/lib/mysql` 的卷名及登记 data 一致。缺卷不补建，标签、token、所有者或挂载不符即停。不得混用 bind 的目录标识、路径标签或大小写启动参数。

## 4. 实施边界和验收

获批后 Development 仅可改 `platform-world/deployment/` 的 dev.mjs、init-db.mjs、database-only.mjs，必要的 storage.mjs、bind.mjs、共享命名辅助文件、dev.test.mjs 或定向命名测试，以及 README、storage、linux-dev、windows、python-typescript/README、python-javascript/README 的英中对和两个 Python 组合的 .env.prod.example。优先沿用现有 Compose 参数化，不改 YAML、托管版本控制器、真实配置或应用。核对 docker-compose.dev、database-only 及 bind/volume 覆盖、两套 Dev、两套 Python Prod 与 app-private 的有效引用。仅新增源码文件时同步 CODE_INDEX.md。依职责维护本任务 tasks.md、checklist.md 及 PW 双语 PLAN 和 plans 目录索引，保护并行改动。

| 验收项 | 最小离线证据 |
| --- | --- |
| AC01 命名与输入 | 合成参数表覆盖日常、两个不同任务、轮次、非法和重复参数、两种存储，核对最终名称与参数透传，非法输入无副作用。 |
| AC02 新建到日常 | 合成登记和模拟命令核对两套 Dev 的创建、切换、重建和控制，独立库新 bind 与显式 volume，单站 Prod 应用和私有库的项目、网络、容器及随机 ID 分离。检查手工示例与实际字段一致。 |
| AC03 兼容和拒绝 | 旧随机名、018 固定名和新固定卷名完整登记可用。合成同站二次创建、端口占用、固定名与模式交叉、未完成登记、已停同名项目、孤立同名卷或网络、缺卷、卷标签或 token 错误、额外使用者、冲突镜像、UUID 或挂载不符时拒绝变更。核对托管和自定义路径未被接管。 |
| AC04 交付 | 定向 Node 语法与无 Docker 单测、文档链接及差异检查，记录实际命令、退出码和限制。离线证据只证明命名和调用逻辑，Desktop 实显、三平台实机及业务运行未验证。 |

Development 和独立 Verification 按 `project-governance`、`project-tooling` 及 Docker 项目操作适用的 `docker-project-ops` 执行，接手前复核并行变更。仅用合成输入，临时材料限定在 `.local/ARCH-PW-027/`。r2 不授权读取真实配置、Docker 操作、连库、现有资源改名或清退、迁移、补测、部署、提交或推送。超出范围回 PM 修订。Development 交接后 fresh-context Verification 独立核对，最终验收归 Human Owner。

## 5. 审批

- r1 草案未获实施批准，原稿 SHA-256 为 `916a52cdf8a9d964a08d85a886dc1bf87bc23ed0641f55a483485a8710755e88`。原建议显式 volume 继续随机命名、托管 Prod 暂保留版本命名，两项当时均待审。
- r2 取代 r1。显式 volume 改为新建固定名，托管 Prod 明确排除。其余沿用 r1，包括任务号、轮次和单站 Prod 私有库后缀。
- Human Owner 已批准 r2，原话「批准 ARCH-PW-027 r2，按你的建议推进，控制好测试范围，只做离线验证。现有实例不要动，Win11 和 Linux 托管式 Prod 暂缓，完成后提交独立 QA。」
