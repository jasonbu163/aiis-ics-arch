# PW 存储、兼容性与恢复

**database-only 配置。** 获批新站用管理器的独立 `db.env` 或专用 private 叠加。基础 Compose 默认回读 `../backend-python/.env` 仅兼容非托管旧站。单独批准使用裸模板新建时，在 Compose 插值环境将 `PW_DB_ENV_FILE` 指向私有 `db.env` 绝对路径，只含 MySQL 初始化参数（库名、root 密码及按需获批的应用账号密码）和 TZ。不得传 JWT 或后端精简示例。bind、private、旧 prod 叠加清空 env_file，仅传明确的库参数。缺 root 不能作为新建依据。旧站保留容器、挂载和凭据，沿用原启动方式。

[English](storage.md) · [新机安装](install.zh-CN.md) · [国内源与官方源](sources.zh-CN.md) · [版本策略](../mysql-policy.json)

## 手工 Compose 首次构建与启动

按站点串行操作。准备参数文件不会检查 Docker。首次 build 和 up 前各核对一次：

1. 用 `docker context show` 核对目标。使用实际命令的全部参数在私密终端检查 `docker compose … config --format json` 的 name、容器名、网络、卷、挂载、端口和镜像。不得外传包含凭据的输出。name 必须与原参数文件的 COMPOSE_PROJECT_NAME 或原站明确登记的 -p 一致，排除 shell 覆盖。
2. 用 `docker ps -a`、`docker network ls`、`docker volume ls` 分别加 `--filter label=com.docker.compose.project=项目名`，再去掉过滤核对同名资源，含停机容器和孤立卷。用 `docker image ls` 核对专用标签。检查应用与另建的数据库两组，核对宿主端口及目录独占。
3. 只复用明确登记的外部依赖和刚刚核实归属的本次构建产物。裸 Compose 没有管理器的自动保护。冲突、无法核实或检查失败即停，返回原站入口或另选隔离轮次，禁止清理、覆盖或随机改名。

## 首次选型和复核

三平台全新 Dev、独立库默认 bind，可在 create 末尾显式写 `--storage bind`。仅全新 bind 在首次初始化确定 `--lower-case-table-names=1`，此后停启、切换、重建保持一致。表名统一小写，字段值仍按列排序规则比较。普通 Mac 无需另建磁盘镜像。入口在同一文件系统探测共享、独占创建、大小写、空间和 mysql 用户权限映射。独占目录不得供宿主 mysqld 或其他引擎使用。入口按站点和实际目录加锁并排查重叠挂载，不能阻止绕过入口的写入。主客机文件锁可能互不排斥。遇 .lock 先核对运行中的操作，不要强删。

若探测不通过，先修复共享与权限。仅在确认仍是全新空站点时可主动改选 `node dev.mjs create python-ts --storage volume`、`node dev.mjs create csharp-js --storage volume` 或 `node database-only.mjs create 3307 --storage volume`，不会自动回退。该项目独占的 PROJECT_mysql_data 位于引擎，和 bind 一样挂到 /var/lib/mysql。命名卷仍需单独备份，复制仓库无法保存卷内数据。

从部署目录查看自己的登记。独立库将 dev 换成 database-only。先核实项目，再用实际项目名替换 PROJECT，只有卷模式才用登记卷名替换 VOLUME 执行末行。

```sh
node -e "const {project,mode,data,uuid,lowerCaseTableNames}=require('../../runtime/platform-world/dev/storage.json'); console.log({project,mode,data,uuid,lowerCaseTableNames})"
docker inspect --format '{{json .Mounts}}' PROJECT-mysql
docker volume inspect --format '{{.Name}}' VOLUME
```

核对登记、实际挂载、容器参数、UUID、网络与 SQL 实值。没有 mode 的旧目录登记仍走原校验。旧 Dev 卷、原始 Compose、外置库和显式卷保留原参数。不得补写登记、修改启动值或混用 0 和 1 的物理目录。新 bind 仅按原目录、原身份和原策略恢复启动。下文旧演练要求值 0 和区分大小写的路径，不适用值 1。跨模式恢复、迁移须另批。

## 选入口

从 `platform-world/deployment` 操作。Node 22.19.0、pnpm 11.11.0、Git、Docker Compose 2.24.4+ 或 v5。Mac、Win11 使用 Docker Desktop 的 Linux 容器与 desktop-linux，Windows 用 PowerShell 7.4+，Linux 含方德 Debian 系使用本机 default Engine。构建默认国内源，当前终端可选 PW_SOURCE=official，Docker Hub 由引擎管理。保持锁文件和校验，不把选源或路径变量写进业务 env。

| 入口 | 首次与日常 |
| --- | --- |
| [Python-TS 源码](../../docs/python-typescript-development.zh-CN.md) | node sources.mjs install python-ts，uv 与 pnpm 使用项目锁。配置独立库应用账号，按手册启动。 |
| [C#-JS 源码](../../backend-csharp/README.zh-CN.md) | node sources.mjs install csharp-js，.NET SDK 按项目版本，配置独立密钥、TLS、来源和读写模式。 |
| [Python-TS Dev](dev.zh-CN.md) | 新建用 node dev.mjs create python-ts，内部 MySQL 不发布端口。 |
| [C#-JS Dev](dev.zh-CN.md) | 新建用 node dev.mjs create csharp-js，首装同样由 Python 初始化。两条 create 二选一。 |
| [Python-TS Prod](linux-prod.zh-CN.md) | 新主机接入已完整初始化的外置库时，直接用 `attach` 核对获批 UUID 和有效管理员。仅获批全新空库先用 `check`，再由 DBA 配合执行 `init-db`。初始化中断或归属不明即停。按站点执行 deploy 和 start。 |
| [C#-JS Prod](../windows/external.zh-CN.md) | 同一外置库分时使用，核对 CA、SAN、账号来源和权限。两套均可按 Windows 或 Linux 手册分端更新。 |
| [Windows x64 Native Prod](windows-csharp.zh-CN.md) | 保留自包含 ZIP、同源 Web、包外运行配置。停旧进程后切换已验目录，失败恢复原目录和配置。 |
| database-only | 确认全新且端口空闲后执行 node database-only.mjs create 3307。默认仅 127.0.0.1，按存储方式固定项目名，仅创建空 schema 和本地 root。由 DBA 单独配置来源受限的迁移及应用账号。 |

源码用 Ctrl+C 停止，按原锁文件重装或恢复已验代码。Dev 用 `node dev.mjs switch csharp-js` 或 `switch python-ts`，停止用 `node dev.mjs stop`，恢复用 `node dev.mjs up python-ts`，重建应用用 `node dev.mjs rebuild csharp-js`，按需替换组合。database-only 用 `node database-only.mjs status`、`stop`、`up` 或 `rebuild`。每次复核 storage.json、实际 bind 源或卷名、UUID、端口和已知样本。Prod 停写后按对应入口 update-web、update-backend 或 rollback，核对独立 API、匿名拒绝、登录、品牌权限和样本。回滚恢复上一整套应用，不降级数据库。切端重新登录，写结果未知时先对账。

## 持久资源

下表相对仓库根 runtime/platform-world。运维账号独占目录，备份由授权保管人加密异机保存。仅经确认退役、恢复验证及单独授权后清除。

| 资源 | 创建、访问及保留 |
| --- | --- |
| dev/mysql、database-only/mysql | 新建时各自独占，只有对应 mysqld 读写完整 /var/lib/mysql。杜绝共享、链接和跨版本挂接。 |
| dev、database-only 下的 db.env、storage.json | 启动器私有读写。保留镜像 ID、平台、网络、UUID、凭据。独立库 DBA 在容器内经本机 socket 管理，应用不得使用 root。 |
| dev 的 app.env、identity.txt、ready、pair、initial-admin.txt（仅随机密码）、migration.jsonl、ca.pem、csharp-keys.json | 首装与切换由入口管理，CA 和应用配置按需只读。初始密码仅用于首次改密。TLS 私钥在专属 -tls 卷，C# 配置和日志、Python 日志及迁移证据保留对应项目卷。不得单独恢复数据而丢失密钥、网络与账号。 |
| 源码与生产 | 源码 .env、User Secrets 及日志留在各自受限位置。生产使用包外站点目录，Linux 为 ~/.local/share/aiis/pw-external，Windows 为 %LOCALAPPDATA%/AIIS/PW-External。external.json 按组合记录当前和前一版本，版本目录保存静态文件、配置与来源摘要，后端只读配置并写 logs 或专属日志卷。保留既有上传目录及其 ACL，不新增上传。原生 ZIP 外单独保管 private 及可写日志。外置数据库文件始终由 DBA 管理。 |

缓存、node_modules、.venv 可重建。私有状态不得进 Git、构建上下文、ZIP、前端或普通日志。Git 忽略不能防止删除工作树或 git clean -fdx。不要执行 down -v。保留旧 .local/pw-dev 与原卷并使用 up。仅历史非托管命名卷按[原始 Compose 重启流程](database-only.zh-CN.md#已有-mysql-的停启)核对原项目与卷。禁止对旧站点调用 create、自动复制配置或从空目录接管。

旧 Dev 必须保留原 cs_private 卷的 runtime.json 和 ca.pem。切到 C# 前只读核对实例、账号、CA 和两份密钥。若缺失，保留当前组合，先恢复可信备份。旧站点从未创建 C# 配置时也会拒绝切换，需独立批准首次配置。新站点保留 csharp-keys.json，禁止重新生成以绕过缺失检查。

新旧 Dev 首装后均需保留原 MySQL 容器、镜像、内网、TLS 卷及原数据挂载（按原登记使用 bind 或命名卷）。启动器核验后只用 Compose start 启动原容器。容器缺失、其他容器占卷、站点链接、网络或身份不符、证书或凭据异常、JWT 密钥缺失时停止。保留当前组合，按已批准的对应操作停止冲突写者，从可信备份恢复原对象和私有文件。缺失项不能恢复时另行评估恢复方案，禁止用 Compose up 补建。

### 现有站点的控制与恢复

Dev 的 stop、status、logs 和独立库的 stop、status 先核对本地身份及实际对象，再按已核验的容器 ID 操作。Dev 的 status 显示服务名称、状态和运行时健康度。独立库的 status 不输出库名，报告状态，运行时还报告 SQL 核验结果，核验通过后显示健康度。logs 默认取前后端最后 50 行，尚无应用时仅取该站点 MySQL 日志。日志可能含敏感信息，限制查看权限。健康检查异常、空间不足或应用配置有误时，只要归属可确认，仍可诊断和停止。新建 bind 在首次登记 UUID 前标为 pending，只能在归属确定时诊断或停止。不要修改登记来跳过检查。

全新托管独立库使用 `node database-only.mjs create [PORT] [--storage volume|bind] [--database NAME]`，默认端口 3307、存储 bind、库名 `aiis_ics_architecture`。例如 `node database-only.mjs create 3307 --database plant_demo` 只初始化该业务空库。两个选项可交换顺序，各限一次。库名限 1–64 个 ASCII 小写字母、数字或下划线，以字母开头，禁用 `mysql`、`sys`、`information_schema` 和 `performance_schema`。终端历史可能留存库名。下划线在库级授权中可能匹配通配符，需另核权限范围。

只有 create 接受库名。启动器核对 `db.env`、`storage.json`、涉及的 Compose 渲染结果和实际容器。缺库名的旧托管登记仅认默认名，不回填。自选名站点须保留兼容工具。不要改登记或接管非托管 Compose 站点。工具不导入、不改名、不切换应用。

status 和 stop 不启动数据库，已停时明确 SQL 未核。运行中通过本机 socket 核对实际选中的库和 UUID。核验失败不能报就绪，pending 不得用 up 或 rebuild 接管。原已运行实例前检失败时保持原状。显式 stop 或本次新启动后核验失败时，即使 SQL 不可用，仍可按核定 ID 请求正常停机。核验与停机结果分别报告。身份冲突或停机未确认时转人工核实，不强停、不自动重试。

up 只启动原容器，rebuild 确认原对象、配置、网络、唯一挂载及回环端口一致后重建容器，保留原目录、端口和 UUID。停写并备份后再执行 rebuild，随后核对实际端口、UUID 和已知样本。改端口或轮换凭据需单独安排，直接修改 db.env 会阻止操作。缺容器、私有文件缺失或链接、身份或实际挂载不符时立即停止。先核对受信登记和已验证备份，恢复原私有文件、权限与对象再试。不能确认归属时，由获授权运维人员独立核实容器 ID 和挂载后处理，不用项目名猜测目标，不要执行 down -v、直接 up、改写 UUID 或重新初始化。

## 兼容性与失败处理

已完成登记的独立 bind 站点也可使用固定项目名 `aiis-ics-arch-database-only-bind`。新建默认同名，显式 `--storage volume` 使用 `aiis-ics-arch-database-only-volume`，独占 external 卷 `aiis-ics-arch-database-only-volume_mysql_data`。两者共用 runtime/platform-world/database-only 和站点锁，停机或换端口也不能再次 create。端口占用即停。旧随机名按原登记操作，后续命令不接受存储选项。共用 3307 时，旧命名卷项目 `aiis-ics-arch-database-only` 保持停机。先用 `node database-only.mjs status` 核登记，再用 `node database-only.mjs up` 或 `node database-only.mjs stop` 启停。禁止单改容器名或登记文件。

- 自管镜像精确固定 mysql:8.4.6，原始 Compose 保留字面版本并由测试校验。外置以 8.0.45 为基线。能连接只证明认证成功。Python 的 PyMySQL、aiomysql 与 C# MySql.Data 还需匹配认证、TLS 和权限，勿依赖旧认证插件。运行版本判定为 MySQL 8.0.17 起的 8.x，依据 utf8mb4_0900_bin。逐模块核对 JSON、强制 CHECK、生成列及索引，使用严格 SQL 模式、统一小写表名和 +08:00 上海会话。未逐补丁验证。
- 授权的空库入口为维护镜像中的 `python main.py --maintenance schema`，由 Dev 首装或外置站点 init-db 调用。直接运行 Alembic 不经过该助手。完整空库链需至少 8.0.29，因 [CREATE TRIGGER IF NOT EXISTS](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/news-8-0-29.html)。8.0.17–28 不能运行完整链。已有库按待执行迁移逐项审计，包含 da6c32f8a701 同样需 8.0.29，未知路径不推定兼容。核对 UUID、schema、端口、来源、partial_revokes=0 和 binlog 触发器策略，迁移后锁户、撤权并保留定义者的必要表级权限，参见[授权步骤](../windows/external.zh-CN.md)。日常不按全库 revision 限制模块。
- 新建前确认文件共享、大小写行为、锁语义、UID/GID 与可读写权限。私有目录 0700，Win11 限本人、SYSTEM、管理员。至少 1 GiB 空闲是探针下限，另预留增长和三份副本空间。新 bind 可用通过探测的普通 Mac 目录。Win11 与方德实机需另验。不要 chmod 777 或退回空卷。
- 缺目录、状态冲突、UUID 不符、卷占用或空间不足时先停止该项目，保留现场和原卷，找回原网络、镜像、凭据、授权和目录，排除错误挂载或恢复容量后再核验。迁移中断保留步骤证据，先由 DBA 核查已提交的 revision 和触发器。禁止自动重试或覆盖目标。

## 仅用于第一阶段合成演练

真实迁移必须在阶段一验收后另批。仅在另获授权的 Mac 上使用全新、区分大小写的 .local/ARCH-PW-009/case 目录和已审查的 Python 维护镜像 ID。从部署目录用后端 uv 环境的 Python 运行下列命令。将 IMAGE 替换为完整 sha256 ID，SOURCE 为第一步输出目录的 basename。再用 dev 布局独立执行一次。

```sh
python -B python-typescript/verify_empty_mysql.py --role dev --image IMAGE --scenario success --layout database-only
python -B python-typescript/rehearse_storage.py preflight SOURCE SOURCE-bind
python -B python-typescript/rehearse_storage.py rehearse SOURCE SOURCE-bind
```

若引擎默认地址池耗尽，先确认专属网段可用。合成测试可传 `--subnet 10.246.94.0/24` 或 `--subnet 10.246.95.0/24`，Dev 另预留 10.246.103.0/24。旧参数、失败步骤、缺失私有状态或错误 UUID 在启动前拒绝，核验原登记并从已核验备份恢复，禁止修改步骤文件伪造成功。

仅限登记的 8.4.6 已停源，输出脱敏清单。先核验独占和正常退出，再全量冷备、校验摘要、独立恢复，对照 UUID、版本、表定义、索引、计数、校验值、账号授权、触发器定义者和时区。仅使用登记的专属内部网络，不发布端口。恢复与候选使用 super_read_only，分别以应用账号核验匿名拒绝、管理员登录、Plan 样本与时间，并在读取后复查指纹。停候选后回到原挂载复核。失败保留原卷、private、cold.tar、cold.sha256 和登记文件，排查后使用全新后缀如 SOURCE-bind2 重做演练。任何新写入或结果未知都必须隔离两端，按业务键、提交时间和日志对账，明确权威来源和补偿后另批恢复，禁止直接回切。逻辑恢复产生新 UUID 时，先单独核实实例、账号、证书、定义者、数据和网络，获批重新登记后再开放。工具不支持真实库迁移或开放候选写入。

[部署总览](../README.zh-CN.md)

## Linux Desktop 恢复登记

[登录恢复](../linux-dev.zh-CN.md#linux-desktop-登录恢复)只使用原命名卷。保留原工作树下私有的 `runtime/platform-world/dev/`，原用户拥有，目录 700、文件 600。保护 `recovery.json` 的模式、意图和身份摘要，以及 `recovery-result.json` 的上海时间、阶段、已启动项和处置说明。禁用后保留记录。用户登录项在 XDG 配置目录的 autostart 下，按站点区分。

普通 Dev 启停允许仅引擎 ID 变化，保留原登记。首次启用恢复、显式恢复和登录恢复遇到此变化时才更新登记。原用户 Socket、平台、三容器及镜像、私网、挂载、端口、独占卷令牌、证书密钥和卷内 UUID 均须吻合。原库健康且在线 UUID、版本和挂载复核后，备份到 `engine.previous.json`，原子更新 `engine.json`。两份登记间中断时停止，人工核对。不要手改登记、回填旧 ID、删除卷或重跑 create。代码回退前先执行 `node dev.mjs recovery disable`，保留已核验登记、备份、容器和数据。
