# Python + TS 运维与故障排查

[Windows 单机运维入口 · Python + TS / JS](../deployment/windows/README.zh-CN.md) 适用于新建独占实例。原手动部署流程独立保留，Windows 实机验证待完成。

[English](python-typescript-operations.md) · [本地开发](python-typescript-development.zh-CN.md) · [Docker](../deployment/python-typescript/README.zh-CN.md) · [独立交付](../deployment/standalone/python-typescript/README.zh-CN.md)

使用 [Windows 简版](../deployment/docs/windows.zh-CN.md#日常启停)时，先恢复该节的 `$site`、`@db` 和 `@c`。私有配置步骤中的 `$image` 和 `$vol` 分别取自 `compose.env` 的 `PW_BACKEND_IMAGE` 和 `PW_PRIVATE_VOLUME`。换卷时另取新卷名。

## 检查运行中的环境

先确认项目、版本、实际发布端口和目标库，在授权范围内检查。打开登录页只能证明静态页面可用。

| 环境 | 浏览器 | 健康检查 | Python 访问的数据库 |
| --- | --- | --- | --- |
| 宿主机开发 | `http://127.0.0.1:5191/login` | `http://127.0.0.1:8000/health` | `127.0.0.1:3307` |
| Docker 开发 | 同上，默认占用相同端口 | 直连后端 `/health` | `mysql:3306` |
| 源码生产部署 | `http://127.0.0.1:18081/login` | Web `/api/v1/health` | 私网 `mysql:3306` |
| 独立交付容器 Web | `http://127.0.0.1:18080/login` | Web `/api/v1/health` | 现场 `backend/.env` 指定的地址 |

1. 核对访问地址。使用 Nginx 时刷新深层路由，再请求 `/assets/` 下确定不存在的文件。前者应正常打开单页应用，后者应返回 404 和 `Cache-Control: no-store`。
2. 健康接口应返回 HTTP 200。容器 Nginx 模板将 `/api/v1/health` 转到 `/health`。Vite 环境直接检查后端健康地址。健康接口不查 MySQL。
3. 使用目标角色登录。对照 HTTP 状态、业务 `code` 和 `errorCode` 或 `error_code`。在获权模块核对一条已知记录、站点和时间范围。避免向共享库写入测试数据。
4. 已采用采集接入时，分别检查 PLC 和 DB 选项、实时列表、历史摘要、完整详情。管理员可另查来源配置。

## 定位故障

| 现象 | 下一步 |
| --- | --- |
| 拒绝连接或 502 | 检查进程和端口、Vite 的 `VITE_PROXY_TARGET` 或 Nginx 的 `backend:8000`。替换后端后复核上游解析。 |
| 登录后缺菜单 | 核对当前角色、实际构建中的页面授权和模块开关。开发改配置后重启 Vite，生产公开参数变化后重建静态文件。 |
| 401 或 403 | 401 先看当前登录地址和账号，403 核对权限与 PLC 范围。不得公开凭据。 |
| 健康正常但大量查询失败 | 从 **Python 所在环境**核对库身份、连通性、账号权限及适用迁移。检查容器是否覆盖了宿主机配置。 |
| 仅采集某页返回 503 | 按[读取依赖表](../backend-python/app/plc_facts/README.zh-CN.md#读取依赖)确定失败请求，再判断是否涉及迁移。 |
| 列表为空或响应格式异常 | 成功空集表示当前条件没有匹配项。查询失败时条数未知。检查筛选条件、过期时间、服务版本与响应完整性。 |
| 保存中断或回执矛盾 | 来源配置使用[核对来源登记](../../docs/acquisition-data-guide.zh-CN.md#网页异常恢复)，保留输入，避免重复提交。 |

[Mac、Win11、Linux 两套 Docker Dev 共用内置 MySQL](../deployment/linux-dev.zh-CN.md)

## 日志

宿主机开发先看 API 终端和 `backend-python/logs/api.log`、`api-error.log`，实际目录以日志配置为准。源码 Docker 环境从 `platform-world/deployment/` 选择对应的两条命令，沿用启动时的端口变量。

```sh
node dev.mjs status
node dev.mjs logs
```

```powershell
docker compose @c ps
docker compose @c logs --tail 50 backend frontend
```

独立交付检查 `logs/backend/` 和[现场命令](../deployment/standalone/python-typescript/README.zh-CN.md#离线启动)。按上海时间、请求路径和状态关联 `acquisition_read_failed`、`plc_facts_target_not_ready`，记录可用的操作、阶段和脱敏原因。反馈时排除令牌、数据库标识、原始 SQL、样本和完整配置。

## 更新与恢复

- **前端**。保留可用版本和构建参数，先发布新哈希资源，最后更新 `index.html`。保留旧资源供已打开的页面和回退使用。保持挂载目录本身不变。若已整体替换目录，按正确挂载重建 Web 容器。复查深层路由和缓存头。
- **后端或配置**。安全保存现有镜像标识及私有配置。核对 API 和结构兼容性，更新配套版本，检查代理并重复只读检查。独立包沿用 `--no-build --pull never`。替换挂载文件或变更映射时重建受影响服务。检查失败时恢复兼容的上一套版本。
- **数据库**。获批迁移前先备份，在隔离环境演练恢复。涉及采集表时按[采集维护手册](../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)操作。保护备份后的新增写入，兼容性不明时暂停切换并交维护人员核对。禁止用 `down -v`、修改版本行或覆盖现有数据来消除错误。

## 私有配置与准入

沿用[源码部署](../deployment/python-typescript/README.zh-CN.md#生产部署)变量，获准私有文件放入 `$site/profiles/`，每份不超过 1 MiB。应用统一使用主连接。启动前核对[免凭据路径](../deployment/README.zh-CN.md)。

| 宿主文件 → 容器 | 应用配置 | 检查点及失败表现 |
| --- | --- | --- |
| `task.json` → `/run/pw/task.json` | `TASK_INTEGRATION_ENABLED`, `TASK_INTEGRATION_PROFILE_FILE` | [get_profile](../backend-python/app/task/eligibility.py) 校验映射准入。失败时旧准入不可用，通用计划路由不据此关闭。 |
| `obs.json` → `/run/pw/obs.json` | `OBSERVATION_PROFILE_FILE` | 优先于 `OBSERVATION_SCOPES_JSON`，仅取业务范围与规则。非法配置阻断受影响操作。两项缺省不授旧权限，仍读取库内登记和表计角色。 |
| 采集 | 主连接 | 无需目标档案，仍核对来源、代次、业务目标和凭据。 |
| `consumers.json` → `/run/pw/consumers.json` | `ACQ_CONSUMPTION_CREDENTIALS_FILE` | [get_grants](../backend-python/app/plc_facts/consumption_config.py) 核摘要、消费者、PLC、DB 和动作。配置缺失或凭据不符时消费受阻。 |

Docker Desktop 映射 NTFS 权限可能过宽。只在新卷执行下列复制，空目录也可用。核对 UID 0、目录 700、文件 400、卷只读。拒绝链接、缺失、错误格式或越界。源码模式私有文件必须在仓外。

```powershell
docker run --rm --network none --mount "type=bind,src=$site/profiles,dst=/input,readonly" -v "${vol}:/out" $image sh -ec 'chmod 700 /out; for f in /input/*.json; do [ -e "$f" ] || continue; test -f "$f" && test ! -L "$f" || exit 1; install -m 400 "$f" /out/; done'
docker compose @c run --rm --no-deps backend sh -ec 'id -u; find /run/pw -exec stat -c "%u %a %n" {} +; grep " /run/pw ro," /proc/mounts'
```

历史 `PERFORMANCE_INTEGRATION_ENABLED=false`、`PERFORMANCE_INTEGRATION_EQUIPMENT_IDS_JSON=[]`、`PERFORMANCE_INTEGRATION_PRODUCER_IDS_JSON=[]`、`PERFORMANCE_INTEGRATION_STORAGE_PROFILE=unadopted`、`PERFORMANCE_INTEGRATION_ADOPTION_FILE` 为空。仅另批旧采用链才准备 `adoption.json` → `/run/pw/adoption.json` 并核对 `shanghai-v1`。通用实绩按[已注册路由](../backend-python/app/performance/api/routes.py)按单号写回查，省略 productionStatus 回到 running。

网页使用用户 JWT，消费使用独立服务凭据。按[接口清单](../../contracts/pw-api-index.zh-CN.md)逐方法核对公开写入，包括 Integration。来源键不能认证调用者。在可信入口按来源、路径和方法默认拒绝，仅放行已登记的上报端及获权客户端，限制本机访问，禁止绕过网关。未落实隔离时禁止现场开放。换配先停写，使用新卷、更新 `PW_PRIVATE_VOLUME` 并重建两服务。关闭时清空路径、关闭对应开关并换空卷。确认回退期结束且获批后仅删除已脱离的旧专属卷，清退受限暂存副本。

## 空库迁移核对

[入口](../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py)持独占锁逐个运行 Alembic，逐步期望 `completed`，忙、非空、权限不足、证据不可写或阶段失败均立即停止。下表 `D` 为 DBA 登记库名、`U` 为实例 UUID、`O` 为操作单号。历史变量由入口按已核实条件生成。禁止人工补确认或注入恢复值。

| 前缀或版本 | 目标与确认来源 |
| --- | --- |
| `ACQ_RETIREMENT`, `ACQ_FACTS`, `ACQ_REGISTRY` | D/U, `ACQ_FACTS_OPERATION_ID=O`. `7b9d1f3a5c7e` 实查 OLD_TABLES 全空后才设置 `ACQ_REGISTRY_R3_EMPTY_CONFIRMED=1`. |
| `TASK_CUTOVER`, `TASK_R2` | D/U/O, `TASK_R2_HISTORY_TIME_VERIFIED=Asia/Shanghai`. |
| `OBS_RETIREMENT`, `ACQ_CONSUMPTION`, `OBS_RECEIPT` | D/U, `WINDOW_CONFIRMED=D:U`. |
| `ACQ_TABLE_NAMES`, `ENERGY_PRICE_RETIRE` | D/U, `WINDOW_CONFIRMED` / `WRITE_WINDOW` = `D:U:down_revision` (`a1c307f8d2e4` / `6d2e8c4a1b70`). |
| `OBS_WRITE`, `QUALITY`, `ENERGY_WRITE`, `ENERGY_METER`, `ENERGY_CURVE`, `ENERGY_TASK_USAGE`, `ENERGY_SAMPLING_GROUP`, `MAINT_RETIRE` | D/U. |
| `ENERGY_PRICING` | D/U, `WRITE_WINDOW=D:U:UTC` (旧价格键，上海会话不变). |
| `ENERGY_CURVE_MULTI_METER` (`e8c6b2a4d019`) | D/U, `WINDOW_CONFIRMED=D:U:upgrade`, `EVIDENCE_FILE=/evidence/PW001.json`. |
| `e4122104c101` | `context.config.attributes['plc_facts_maintenance']` → `database=D`, `server_uuid=U`, `writes_paused=True`. |

`-x obs_r10_writers_quiesced=yes` / `-x scheduling_retire_target=D:U` 均依赖上述停写事实。

## 应用换版与恢复

保留原私有配置、镜像 ID、兼容的 Nginx 配置及不可变 dist 目录。另备候选配置，沿用项目和端口，指定唯一 PW_BACKEND_IMAGE 和独立 PW_DIST_DIR。核验摘要、结构兼容性后暂停所有写入。沿用部署目录和 PowerShell 参数。最后一段仅在获批回切时执行。

```powershell
$next = @('--env-file',"$site/candidate.env")
# Manual DBA installation only, instead of the line above:
# $next = @('-p',$p,'--env-file',"$site/candidate.env",'-f','python-typescript/docker-compose.prod.yml','-f',"$root/app-network.yml")
docker compose @next config --quiet
docker compose @c stop frontend backend
docker compose @next up -d --no-build --pull never --force-recreate --wait backend frontend
docker compose @next images
Invoke-RestMethod http://127.0.0.1:18081/api/v1/health
```

```powershell
docker compose @next stop frontend backend
docker compose @c up -d --no-build --pull never --force-recreate --wait backend frontend
docker compose @c images
```

开放前核对构建标识、镜像 ID、挂载、登录、授权、记录及上海时间。按请求和状态核对 JSONL 标准输出与受限日志文件，按 LOG_MAX_BYTES 和 LOG_BACKUP_COUNT 查轮转。回执未知先独立 GET 并按业务键对账，禁止自动补写。DBA 仅对新库做加密一致性备份并保留版本与校验和。仅在全新独占实例和空卷恢复，比对结构、行数、关键记录和获准的应用读写。单独保护备份后的新增写入，对账失败保持停写。

## 源码维护 MySQL

API 启动不会迁移数据库。Python 和 C# 共库时，结构变更统一使用配套版本的 Python Alembic 迁移链。

**Mac 隔离空库实测**。使用 Mac 源码和 uv 连接回环端口上的临时 MySQL 8.4.6。首次 `./db.sh status` 返回 `empty`，一次 `./db.sh init` 完成 40/40 步迁移，约 79 秒到达 `e4122104c101`。复核了 77 张表和 3 个触发器，确认迁移账号已锁定、临时授权已撤回。使用受限只读账号再次查询，返回 `at_target`。

这些数字仅描述当次版本和环境。测试使用临时内存存储，未验证重启后的数据持久性、远程 TLS、已有库升级或 Windows 原生完整初始化。其他环境按下列条件单独核实。

1. **先选库。** 请 DBA 从独立登记确认实例、库名、端口映射和来源。已有外置库直接复用，新库先由 DBA 建空 schema。宿主开发机可按[开发指南](python-typescript-development.zh-CN.md)另批准备 database-only，宿主端例如 `127.0.0.1:3307` 对应内部 3306。回环指执行机。Docker Dev 继续用原 dev.sh、dev.ps1 或 dev.mjs，内部服务 `mysql:3306` 只能从原私网访问。新站点用原部署器及配套维护镜像，旧站点按原 up。升级需另批同网、同版一次性进程。Prod 沿用[原部署器](../deployment/docs/prod.zh-CN.md)和认证策略，Mac 已批准的容器到宿主机示例为 `host.docker.internal:3307`。不自动改写地址、开放端口或切库。拉取前检查 Dev 热挂载及 reload 风险，勿直接覆盖运行目录。
2. **准备运维机。** Mac、Linux 或受支持 Windows 上预装匹配的 uv、同版源码、.python-version 对应 Python（当前 3.13）和平台包，按 pyproject.toml、uv.lock 用 `uv sync --locked` 单独备好 .venv。运行期缺项即停，不下载、不切系统 Python。Windows 10/11、Server 可按条件查询、首装账号和单步升级，原生完整 init 暂缓。请使用获准网络内有私有目录、硬链接及目录同步能力的 Mac/Linux 运维机。只有本机可达且没有可用入口时停止。无需 Node、Docker、WSL 或 API 密钥。
3. **连接。** 在 `platform-world/backend-python` 的受保护 .env 只需 MYSQL_HOST、MYSQL_PORT、MYSQL_DATABASE、MYSQL_USER、MYSQL_PASSWORD，或由受控进程提供完整五项以跳过文件。同名进程值优先，显式空值、测试模式、遗留恢复和首装开关均需排除。只在同一站点覆盖，覆盖目标时先核实提示再输入 `SAME-SITE`。非回环一律预配该 Python 信任的 CA，核对证书 DNS SAN 或 IP SAN。未知 CA、名称不符、无 TLS 或需额外客户端证书即停。钥匙串有证书不能证明解释器信任。
4. **按动作执行。** 在后端目录每次只选一个动作。裸调用或 help 仅显示帮助。在 deployment 可独立用 `./db.sh status`、`.\db.ps1 status` 或 `node db.mjs status`，将 status 换成已批准的动作。

```sh
uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py status
```

- **status** 用获准只读、应用、首装或窗口内维护身份。核对输出的目标、实际库、来源和服务器端口后输入 `YES`。仅查元数据及版本，empty、unknown、upgrade_candidate、at_target、unsupported 分别表示已判空、证据不足、候选升级、已到目标和不支持。单库 SELECT 能证实非空库缺版本表时报告 unsupported，权限不足时报告 unknown，由 DBA 核实可见性。受限首装身份可能仅能读到版本，无法确认采集结构时由 DBA 复核完成状态，无需扩大首装权限。不可见不能判空。连接成功不证明能写。
- **init** 仅限 MySQL 8.0.29 以上兼容 8.x 空库。**upgrade** 已到 e4122104c101 无需备份或写入，其他仅允许 MySQL 8.4 从 c716ab3d90ef 升一步。两项可临时输入 DBA 授权的账号与隐藏口令，留空用户名使用当前五项。账号仅限本次连接，严禁 root、跨库、授权转授、角色和通配来源。初始化需字面单库 SELECT、SHOW VIEW、TRIGGER、EVENT、CREATE、DROP、ALTER、INDEX、REFERENCES、LOCK TABLES、INSERT、UPDATE、DELETE。库名下划线按字面转义，单写 ALL 无法满足历史检查。核对 binlog 触发器策略。升级核对采集九表、索引与激活读取、历史表 TRIGGER、ALTER、CREATE、INSERT 及版本表 SELECT、UPDATE。
- **写前确认。** 按独立登记核对目标，停写、排空并阻止重连。初始化由 DBA 证明刚建空库、无例程及外部依赖且持续隔离。升级须停采集、消费、清理及直接写入，核对来源一致的备份及隔离恢复记录。输入 `YES /绝对路径/identity.txt`，工具核对既有部署登记的库名和实例 UUID，无需手抄。只有确无登记且有独立依据时才用 `YES NO-REGISTRATION`。其他格式的登记无法核实则停。锁只防并发维护。保存操作号、私有证据及逐步 completed 输出，临时目录可能被系统清理，须及时私下归档。首装 40 步，升级核对旧行标识及内容摘要和新增列 NULL。中断、漂移或未知版本按[采集手册](../backend-python/scripts/plc_facts_maintenance/README.zh-CN.md)另审。
- **收权和首装。** 成败都请 DBA 锁临时账号、结束会话、撤销临时授权，核对三个触发器定义、来源和 DEFINER。若为定义者，保留锁定账号及 acq_plc_facts_history 的 SELECT、TRIGGER，acq_consumption_activation 和 acq_consumption_streams 的 SELECT，acq_consumption_events 的 INSERT。未核实不放行业务。收权后按需用非 DDL、具备 users 的 SELECT、INSERT 与 alembic_version 的 SELECT 的应用或受限身份运行 **bootstrap-users**，与原部署器首装二选一。确认后输入 3–20 位英数字、点、下划线或连字符用户名，隐藏口令 12–20 字符、含英文字母及数字，至多 72 UTF-8 字节，无空白、引号、反斜线或控制字符。只创建首个管理员或确认同名有效管理员，失败只处理账号。旧 `main.py --maintenance schema` 和旧显式账号命令仍配原参数和镜像。
- **分机复核。** API 机只保留自身地址、应用账号及 JWT，启动方式不变。若应用账号仅限 API 机，Mac 收权后不再用维护账号，由获准位置执行首装、最终 status 或请 DBA 等价复核，不复制口令。Web 只配置 [HTTPS 同源代理](../deployment/frontend/nginx/nginx-native.conf) 的 /api/v1/ 上游，不配数据库密钥。维护 TLS 不改变 API 的信任能力，不能满足上线要求即停。另批恢复客户端、抽查登录读取后才放写。
- **失败。** 非零退出时按阶段和最后确认版本保留现场。DDL 可能隐式提交。禁止重试、stamp、自动降级或覆盖原库。无新写入时另批将备份恢复到独立目标，核对后切回配套应用和配置。已有新写入或结果不明时冻结对账，另审增量处理。
