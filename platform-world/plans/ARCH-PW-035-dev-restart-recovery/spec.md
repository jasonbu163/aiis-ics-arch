Task ID: ARCH-PW-035
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-PW-035 r1，交 Development 按 STD 实施与离线自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Linux Docker Desktop 已有 Python + TS Dev 命名卷站点的受控重启恢复和可选登录自启
Owner: Platform World
Related Task: ARCH-PW-033, ARCH-PW-034
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

# 方德 Linux 重启后恢复原 Dev 站点

## 目标与依据

用户希望在已登录成功的原站点上一次启用。以后重启机器、登录桌面，待 Docker Desktop 就绪后恢复原 MySQL、后端、前端。主动停止后保持停止。无需改登记文件、安装 Compose V1、再次建站或联网构建。

基线 `64e920a`。据用户现场回执，方德 V5.0-G240 x86_64、Docker Desktop 4.8.0、Engine 20.10.14、Compose 5.6.0、Node 22.19.0。由准备好的镜像首建 Python + TS 命名卷站点后，一次重启出现以下现象。

- Context、Socket、平台一致，Engine ID 改变。[引擎校验](../../deployment/lib/engine.mjs) 拒绝原站点。原卷、私网、数据库 UUID 均核对通过。
- 三个容器均退出 255，MySQL 无 OOM 和状态错误。[Dev 入口](../../deployment/dev.mjs) 只接受健康运行或正常退出的 MySQL。人工核验并更新登记、启动原库后，普通 up 和登录均恢复。单次观察不足以证明所有重启都会改 ID，也不能仅凭 255 认定正常关机。
- 旧版图形界面调用缺失的 docker-compose-v1。现有 up 可能构建缺失镜像并替换应用容器。登录恢复须单独执行，不依赖图形界面项目按钮或普通 up。

## R1　一次接入与操作约定

以下为拟新增接口，审批前不可执行。在 `platform-world/deployment` 操作。仅支持本机 Linux、同一用户的 `desktop-linux`、已完整登记且当前使用 Python + TS 的 Dev 命名卷站点，包括 ARCH-PW-034 已建站点。两个能力默认关闭。以站点私有登记为准，无需改 .env。

| 命令 | 应有行为 |
| --- | --- |
| `node dev.mjs recovery enable --auto-start` | 在原站点三个服务均健康、原引擎登记有效时，一次登记恢复基准并安装当前用户登录项。首次启用记为希望运行，不重建、不重启。 |
| `node dev.mjs recovery enable` | 仅启用手动恢复。已开启自启时撤销本工具的登录项，保留基准和停启意图。已登记站点切换模式不必启动服务。 |
| `node dev.mjs recover python-ts` | 显式恢复原三容器，允许解除主动停止。成功后记为希望运行，只有已开启自启才会在以后登录时恢复。 |
| `node dev.mjs stop` | 已接入站点在停止服务前持久记录希望停止，即使已停、Docker 暂不可用或停止失败，后续登录也不拉起。单独报告停止是否成功，身份异常不得操作容器。 |
| `node dev.mjs recovery status` | 可离线查看模式、停启意图、登录项是否有效和最近一次恢复结果，明确区分登记与实时容器状态。 |
| `node dev.mjs recovery disable` | 即使 Docker 不可用也能关闭两项能力、移除本工具所属登录项。保留站点和数据，不启停服务。 |

重复执行不得创建重复登录项、覆盖异常基准或清除主动停止。首次接入须在可信的原引擎上完成，未登记遇到 ID 变化时禁止自动认领。保留原 `up python-ts` 更新语义。已接入时，显式 up、rebuild、switch 成功进入 Python + TS 后，在原库身份不变、核实新应用属于本次操作且全部健康后更新应用登记和运行意图。更新中暂停登录恢复，失败或结果不明时禁止接管残留对象。切到 C# + JS 后暂停本功能，登录不得切回 Python。工具外的停止不作为用户意图来源。

## R2　只在原站点身份确证后接受 ID 变化

1. 在原站点互斥锁内校验私有文件的属主、权限、真实路径、完整性和一致性。初次登记固定用户、工作树、站点、引擎身份、项目、三容器完整 ID 及对应不可变镜像 ID、网络、挂载和端口。容器必须与项目模板及原登记匹配，防止将同名对象登记为可信。保留现有 [卷校验](../../deployment/lib/storage.mjs)、凭据、证书和应用设置校验。登录恢复与显式 recover 共用判断。
2. 严格检查本地 Desktop 类型、原用户 Socket、Context、平台及环境覆盖。候选引擎只允许 ID 一项变化。核验原项目成员、容器及镜像 ID、命令、卷名和归属令牌、卷独占、私网 ID 和网段、未发布 MySQL 端口、TLS 卷及 CA、证书和密钥配对、数据库文件、ready / identity / storage 与卷内 auto.cnf 的 UUID 一致性。核验应用网络、挂载、端口、配置来源及原维护镜像，禁止扩大监听范围。缺失、不一致、额外占用、同名替换、跨用户或远程端点一律停止。不得仅按名字、单一 UUID 或 255 放行。
3. 启动前完成可离线核实的全部检查。只读探测限已确认存在的原卷、本地已核验镜像、无网络、禁止拉取和自动补卷，结束清理探针。关键操作前重验引擎和目标，锁冲突、检查后被替换或身份再次变化立即停止。原有手动控制和其他平台不得全局忽略 Engine ID。
4. 只有原库健康且在线 UUID、版本、原挂载复核通过后，才可提交此次 Engine ID 变化。先备份原登记，私有权限、同目录原子替换，只改 ID，记录恢复结果。防止中断导致基准与登记分裂，失败可重入或停下提示核对。未通过验证不改原 ID。引擎未变不改写。不得在登录恢复时自动重新采集基准。

## R3　受控启动与停止条件

- 只按已验完整 ID 启动原容器。接受健康运行、正常退出 0 或退出 255，退出须无 OOM、无状态错误。255 只是允许尝试一次的条件。遇到其他退出码、异常状态、冲突或不健康则报告并停止。正在启动的原容器仅限时等待。已健康的服务跳过。
- 严格依次等待 MySQL 健康并在线核实身份、Python 后端健康、TS 前端健康。任一步失败不继续启动下游，不循环重启，不动先前运行的服务。报告已启动对象、失败阶段及人工处置提示。重复恢复健康站点不打断访问。
- 恢复路径零拉取、零构建、零依赖下载。禁止重新创建或替换应用、数据库、网络和卷，禁止初始化、显式迁移、重置账号、生成新密钥、切换组合或删除资源。保留原库自身正常启动时的崩溃恢复行为。缺镜像或容器时停止并提示按原站点排障。

## R4　登录触发与可撤销性

- 仅在用户明确开启时安装用户级 XDG 桌面登录项。依赖用户登录图形桌面且 Docker Desktop 已设置登录启动。不开机前服务、无 sudo、无全局配置或容器 restart 策略改动。绑定原用户和站点，使用已核实的 Node、Docker 与入口绝对路径，处理空格、特殊字符、非交互 PATH 和工作目录。路径失效给出重新登记指引，不依赖 shell 配置、临时环境或明文凭据。
- 登录时先检查开关和停启意图，限时等待原 Desktop 就绪，进入站点锁后再次核对，避免等待期间的 stop 或 disable 被覆盖。与手工操作串行，重复触发不重复启动。各阶段有明确超时和有界重试，仅重试就绪探测，不无限驻留。不得抢锁、清除未知锁或覆盖他人登录项。注销只操作可证明归属的项。安装部分失败可撤销，不留下误触发。
- 最近结果保存在站点私有目录，给出上海时间、阶段、结果、原因和下一步，限制记录大小。禁止输出密钥、密码、令牌、完整环境或原始 inspect。桌面登录自动执行工作树代码并恢复已有网络发布范围，启用前清楚提示可信工作树和可信内网要求。

## R5　Linux 简版与操作文档

[Linux 简版](../../deployment/linux-dev.zh-CN.md) 及英文版直接给出已有健康站点一次启用、重启登录后核验、主动停用、手动恢复、切回手动及完全注销的短命令和预期结果。保留原三平台导航和首装路径。区分登录与无人值守开机、普通 up 更新与原容器恢复。详解移入 Dev、存储和排障双语文档。覆盖 ID 漂移、255、图形界面找不到 Compose V1、超时、端口冲突、权限和身份拒绝。禁止引导手改登记、盲重跑 create、删卷或绕过校验。

## 验收与证据

| 编号 | 通过条件 |
| --- | --- |
| AC1 / R1、R4 | 已有健康站点单命令启用、重复启用、手动模式、离线查询和注销。登录先于 Docker 就绪仍能恢复。覆盖缺 PATH、路径带空格、启动超时、登录项冲突及重复登录。 |
| AC2 / R2、R3 | 用隔离 CLI 替身分别模拟仅 ID 变化、仅 255、二者同时发生、正常退出、部分健康和全部健康。验证顺序、在线 UUID、备份和原子更新、原容器与卷 ID 保持、零下载及禁止操作均未发生。 |
| AC3 / R2、R3 | 对每类身份不符、目标替换、卷缺失、UUID 或 TLS 异常、OOM、错误信息、其他退出码、健康超时、写入中断做负例。验证拒绝阶段、无越界操作、无敏感输出和后续可诊断。 |
| AC4 / R1、R4 | stop 后重新登录不启动，显式恢复成功后再次登录可启动。覆盖停止失败、等待时 stop 或注销、锁冲突、手工更新成功及失败、切换组合、过期登记。 |
| AC5 / R5、兼容性 | 默认关闭时 Mac、Windows、Linux 原生和 Linux Desktop 启停、两种存储、两套组合、旧站、准备镜像首建以及 database-only、Prod 保持原行为。非目标环境拒绝新增启用功能且不落盘。核对双语入口、命令、链接、帮助与实际一致。 |

Development 与 fresh-context Verification 分别完成隔离测试，使用临时 HOME、XDG 和 Docker 替身，不接触实际登录项。记录命令、退出码、环境、差异及未验项，含脚本语法、部署目录 `node --test tests/*.test.mjs windows/checks.test.mjs`、文档链接与 `git diff --check`。模拟通过不能替代实机结论。

**另批方德现场验收**：用户在原工作树启用，记录原三容器、卷、数据库 UUID 和已有样本。重启并登录后不点击项目启动按钮，检查三项健康、局域网登录和原样本，复核身份与实际 ID 变化。再经 stop 重启验证保持停止，显式恢复、关闭自启后核对撤销结果。未出现的故障组合标记未实测，不人为损坏原库。其他平台实机回归单列。

## 写入范围、风险与交接

- 以 `platform-world/deployment/` 为基准，限 `dev.mjs`、`lib/{engine,storage,bind,recovery,autostart}.mjs`、`windows/common.mjs` 的必要 Dev 专用支持、`tests/{dev,engine,prepared,recovery,autostart}.test.mjs`，以及 `linux-dev`、`README`、`docs/{dev,storage,troubleshooting}` 的英中 Markdown 对。按需维护已有 CODE_INDEX.md 对应条目。各角色只写本任务所属文件，主会话机械同步 PW 双语 PLAN 与 plans/README。
- 排除业务代码、对其他平台新增自启、bind 自动恢复、旧站接管、通用守护进程、引擎升级、Compose 模板变更及数据库结构变化。批准 r1 不授权真实 Docker 操作、部署、登录项写入、机器重启、写库、Git 提交或推送。临时材料限 `.local/ARCH-PW-035/`，注明归属和清退。
- 主要风险为误认同名站、异常关机后库损坏、自动执行未信任代码和意外开放服务。任一证据不足即停止。回退先注销本工具登录项、关闭功能，再还原本次代码，保留已核验的现行登记、备份、原容器与数据。旧 ID 只有在核实原引擎确实恢复时才可单独恢复，禁止自动回填。
- 按 aiis、project-governance、docker-project-ops、docker-expert、backend-script-tooling 及共享开发流程交接。精确批准后 Development 创建 tasks.md，developer_handoff 后由 fresh-context Verification 创建 checklist.md。范围、风险、验收或写入边界实质变化需 PM 新修订并重新批准。无人登录开机自启和其他组合扩展留待另案。

## 修订与批准记录

Human Owner 原文「批准 ARCH-PW-035 r1，按 STD 开始开发，注意不要影响现有 Mac、Windows 和 Linux 原生 Docker 的默认部署流程。」

r1 范围已批准。保留各平台默认流程，现场操作与最终验收仍按上述边界另行确认。
