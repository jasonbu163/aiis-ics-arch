Task ID: ARCH-PW-028
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-028 r1，仅离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 宿主机 Web 和 API 发布地址
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-027

# 三平台 Docker Dev 默认发布到全部 IPv4 网卡

Human Owner 原话「可以，那你直接通知一下总部署会话吧。Mac、Win11 和 Linux 的 Dev 统一默认用 0.0.0.0，允许通过 .env.dev 自行调整。启动脚本、Compose 配置、env 示例和中英文文档一起调整一下，不要扩大测试范围。」

本任务与 027 的项目命名独立，接手时核对共享文件的最新差异，保留 027 和其他任务的既有修改。

## 1. 当前入口与目标

macOS 和 Linux 的 dev.sh、Win11 的 dev.ps1 都向 [dev.mjs](../../deployment/dev.mjs) 透传参数。当前 create 调用 [freePorts](../../deployment/storage.mjs) 时回退到回环地址，[示例](../../deployment/.env.dev.example) 和两套 Compose 的四条 ports 映射也默认回环。启动器还会在仅更新 Python 权限时保留原发布设置。

| 组合 | Web 宿主端口 | API 宿主端口 | 两者默认发布地址 |
| --- | --- | --- | --- |
| [Python + TS](../../deployment/python-typescript/docker-compose.dev.yml) | 5191 | 8000 | `0.0.0.0` |
| [C# + JS](../../deployment/csharp-javascript/docker-compose.dev.yml) | 5190 | 18108 | `0.0.0.0` |

1. 三平台统一读取 `platform-world/deployment/.env.dev` 的 `DEV_BIND_IP`。显式非空值优先于示例、默认值和同名 shell 变量。支持 `0.0.0.0`、`127.0.0.1` 及本机指定网卡 IPv4。文件缺失、键缺失或空值按原回退语义采用新默认值。非法非空值应报错，禁止静默扩大到全部网卡。保留原四项端口覆盖和脚本参数。
2. create 预检两端口与最终传给 Compose 的宿主地址、端口一致。两套 Dev 的四条映射均使用 `${DEV_BIND_IP:-0.0.0.0}`。up、switch、rebuild 共用同一解析规则，不给已占用自身端口的启动路径新增空闲探测。保留原 Python 同组合仅更新角色权限时 `keepDevBindings` 的例外，未指定地址或端口时沿用已核实的实际绑定，明确填写地址时以配置为准。不得让示例默认值覆盖该例外。
3. 不改已存在的真实配置，不操作现有实例。说明升级后若未显式配置，后续用户执行常规 up、switch 或 rebuild 重新发布应用时可能扩大监听范围。只允许本机访问的用户应在下次启动前明确填入 `DEV_BIND_IP=127.0.0.1`。已有显式回环设置继续生效。

## 2. 风险与不变项

在示例和中英文启动说明中，在首次启动指引处提示全部 IPv4 网卡可能同时暴露 Vite 源码与 API。仅限可信内网，按需限制防火墙来源，避免公网访问。列明回环和单网卡配置方法、原配置保留及重新应用方式。本机可按绑定使用回环或该网卡 IP，其他机器使用可达的宿主机实际 IPv4 和发布端口。不要把 `0.0.0.0` 当作浏览器访问地址。网络可达性取决于现场条件。

只调整宿主发布地址。保留容器内监听、回环健康检查、代理、权限、认证、Dev 内置 MySQL 无宿主发布、database-only 的回环绑定及所有 Prod、宿主源码入口和 027 命名规则。不得改网络策略、防火墙、数据库、镜像构建或存储。

## 3. 允许修改和最小验收

获批后仅限 `platform-world/deployment/` 下的 dev.mjs、dev.test.mjs、.env.dev.example、python-typescript/docker-compose.dev.yml、csharp-javascript/docker-compose.dev.yml 和 linux-dev 英中说明。install、README、python-typescript/README、csharp-javascript/README 的英中对仅同步直接相关的 Docker Dev 入口提示和链接。dev.sh、dev.ps1 继续透传，公共 storage.mjs 和数据库 Compose 不改。按角色维护本任务 tasks.md、checklist.md 和 PW 双语 PLAN、plans 目录索引。

| 验收项 | 仅离线证据 |
| --- | --- |
| AC01 默认与覆盖 | 用合成配置和模拟调用核两套组合的默认地址、原端口、显式回环、指定网卡和端口覆盖。覆盖文件缺失、缺键、空值、无效输入与 shell 冲突，核对 create 预检参数和 Compose 入参一致。 |
| AC02 日常与隔离 | 复用共用路径及原权限更新用例核对 up、switch、rebuild 和仅更新权限时的绑定保留。静态核四条映射、示例和包装入口，确认 MySQL、健康检查及范围外入口保持原状。 |
| AC03 交付 | 只做定向 Node 语法和上述无 Docker 用例、双语文档链接与差异检查，记录命令、退出码、限制。不得运行会接触 Docker、真实配置、实际端口或数据库的测试。无需三平台重复试跑。 |

Development 和 fresh-context Verification 按 `project-governance`、`project-tooling` 和适用的 `docker-project-ops` 进行。临时材料如需创建仅在 `.local/ARCH-PW-028/`。禁止使用 Docker（含 compose config）、真实配置、服务启停、真实监听或远程访问、迁移、部署、清理现有资源及提交推送。仅证明离线配置一致性，不宣称实机发布或内网访问通过。超范围回 PM 修订。

## 4. 审批

Human Owner 原话「批准 ARCH-PW-028 r1，仅离线验证」。Development 实施并交接，独立 QA 后提交 Human Owner 最终验收。
