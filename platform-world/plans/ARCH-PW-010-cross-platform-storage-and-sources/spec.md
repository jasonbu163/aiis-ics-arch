Task ID: ARCH-PW-010
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 STD 实施 ARCH-PW-010 r2，依 §7 和 §6 批准记录执行 Mac AC05 隔离验证与定向清理
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 跨平台数据库存储与无代理部署
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# PW 跨平台部署入口、存储与无代理安装 · 第一阶段

## 1. 本次提交审核的决定

1. Mac、Win11 和 Linux 使用相同的 Dev 与 database-only 管理命令。新站点在 Mac、Win11 默认使用 Docker 命名卷，在适用的 Linux 上默认使用宿主机目录。用户可在首次创建时指定方式。已有站点始终沿用原登记。
2. 优先保障方德 Linux 新机无代理部署 Python-TS Dev。默认国内源，保留官方源。让两套 Dev 在首次建库前完成所需镜像和应用依赖准备，独立库只需准备 MySQL。其他入口沿用现有安装和构建流程，补齐实际发现的选源缺口。
3. 仅覆盖可访问所选源的联网环境。完全离线交付另立任务。复用上轮已验收证据，实际隔离验证需另获授权。本轮不接触任何现有数据库。

## 2. 基线与问题

[ARCH-PW-009 r1](../ARCH-PW-009-runtime-storage-mysql-compatibility/spec.md) 第一阶段已经 [Human Owner 验收](../ARCH-PW-009-runtime-storage-mysql-compatibility/checklist.md)。[开发记录](../ARCH-PW-009-runtime-storage-mysql-compatibility/tasks.md) 中的隔离站点已清退，不作为本任务运行依赖。起草时 HEAD 为 `4984dad`，工作树包含已验收的未提交改动。实施前按实际工作树核对基线并保护已有改动。

- [Dev](../../deployment/dev.mjs) 和 [独立库](../../deployment/database-only.mjs) 的新建路径目前要求 [bind 挂载](../../deployment/storage.mjs)。当前 Mac 项目卷不区分大小写。旧命名卷入口仍需保留。
- [下载源检查](../../deployment/sources.mjs) 探测宿主机 HTTPS。它不能验证 Docker 引擎实际拉取、指定架构的镜像或全部锁定依赖。当前 Dev 首次启动在初始化数据库后才构建前后端，网络失败可能留下半完成站点。
- 上轮已查八个入口的选源和锁，两份国内源安装记录成功。官方源未完整联网重装，未覆盖本次目标现场网络。保留 Win11 和方德 Linux 的实机待验标记。

## 3. 需求和操作约定

### R1　新建与已有站点

以下命令在 `platform-world/deployment` 下执行。方括号表示可选参数。保留 `dev.sh`、`dev.ps1` 转发及原参数用法。

| 用途 | 拟交付命令 | 数据归属 |
| --- | --- | --- |
| 首建 Dev，二选一 | `node dev.mjs create python-ts [--storage volume\|bind]` 或 `node dev.mjs create csharp-js [--storage volume\|bind]` | 同一 Dev 分时共用一个内置 MySQL，首次经原 Python 维护链初始化一次 |
| 首建独立库 | `node database-only.mjs create [PORT] [--storage volume\|bind]` | 独立实例，默认回环 3307，不自动建业务表 |
| 已有站点 | Dev 沿用 up、switch、rebuild、stop、status、logs，独立库沿用 up、rebuild、stop、status。旧独立库按原 Compose 说明管理 | 只认原身份及存储。运行命令不得改存储方式或补建丢失的库 |

- 仅对全新站点选型。Docker Desktop 的 Mac 和 Win11 默认 volume，本机 Linux Engine 默认 bind。按宿主机和受支持的引擎判断，避免把 Desktop 的 Linux 容器误判为 Linux 宿主。Linux bind 能力不足时在建库前停止，提示可在空站点显式选择 volume。显式 bind 必须通过原有大小写、权限、锁及空间等校验，失败不自动降级。未知或远程目标保持拒绝。
- 两种模式的站点登记和私有配置都在仓库 `runtime/platform-world/dev/` 或 `runtime/platform-world/database-only/`。bind 使用各自的 `mysql/`，volume 使用项目独占的命名卷。容器内均为 `/var/lib/mysql`。不得把命名卷描述为宿主机已备份的数据。无需新增业务 env 或要求 Mac 创建磁盘镜像。
- 首建记录模式、项目、实际卷名或路径、镜像、数据库身份与原有状态。新命名卷不走旧站点兼容分支。对既有 bind 登记、旧 Dev 的 `.local/pw-dev` 和旧独立库保持兼容，不自动接管、搬迁或改写。冲突、状态缺失、卷被占用、目标不符、未完成初始化均保留现场并提供恢复提示。错误目标不得被启动、重建、停止或读取日志。已确认归属的故障项目仍可诊断和停机。
- 沿用原端口、网络隔离、时区、账户权限、TLS、密钥和持久化约束。托管 MySQL 保持 8.4.6，外部 8.0.45 兼容策略不变。两套源码与 Prod 继续连接独立库，绝不因下载准备或应用启动触发业务库初始化。

### R2　国内源与官方源

按 [新机安装表](../../deployment/install.zh-CN.md) 的八种入口核对实际下载链。默认 `cn`，当前终端 `PW_SOURCE=official` 切换，`cn` 切回。保持项目锁、版本、镜像摘要和证书校验。不修改全局配置，不写真实 env，不内置代理，不静默跨源重试。

| 入口 | 必须核对的范围 |
| --- | --- |
| Python-TS、C#-JS 源码 | 两端前端 pnpm 与 npm，Python 的 uv 和 Python 包，C# 的 .NET 与 NuGet。依旧用 sources.mjs install |
| Python-TS、C#-JS Docker Dev | MySQL、维护镜像、前后端镜像及构建所需的 Docker Hub、GHCR、MCR、APT、Python、Node 和 NuGet 中适用项 |
| Python-TS、C#-JS Docker Prod | Win11、Linux 原部署入口实际使用的前端、后端、维护、Web 镜像及依赖。保留更新与回滚路径 |
| C#-JS Windows 原生包 | 构建机前端及 .NET 还原、发布的实际来源，保持既有源冲突修复 |
| database-only | 仅 MySQL 镜像及目标平台，避免要求无关的应用依赖 |

明确系统安装源、Git/Gitee、Docker Engine 镜像加速和应用包源各自的配置位置。Docker Hub 镜像加速仍由运维人员管理，切换 PW_SOURCE 不会改变引擎设置。核对锁文件中的固定 URL、包管理器配置优先级和构建阶段隐式下载，仅修复可复现的绕行。禁止改锁定依赖版本或关闭完整性检查。

### R3　检查与准备分开

- 保留八入口的 `node sources.mjs check ...`。只做轻量诊断，区分宿主可达、仓库要求认证、实际下载和缓存命中。裸入口仅帮助。不得通过 check 拉取镜像、创建项目、写入配置或操作数据库。
- 新增 `node sources.mjs prepare dev python-ts`、`node sources.mjs prepare dev csharp-js` 和 `node sources.mjs prepare database-only`。在实际目标引擎和架构准备所需镜像。Dev 要覆盖维护镜像及所选前后端的真实构建、锁定依赖安装，包含 C# 首装使用的 Python 维护镜像。独立库仅拉取或核实固定 MySQL 镜像。prepare 只允许必要的下载、构建和可识别的缓存，不创建站点、数据卷、应用服务或数据库，不读写现有站点私密配置。
- 正常 create 自动复用同一准备流程，用户无需多执行一条命令。先拒绝已有目标或冲突，再完成下载和构建准备，之后才允许创建数据库资源。准备失败不遗留阻碍同命令安全重试的站点登记。复用须匹配实际平台、选源与构建输入，允许使用现成构建缓存。已准备的内容应直接用于首装，避免初始化完成后才首次下载所需依赖。日常启停和诊断不强制联网。
- 失败返回非零状态，给出阶段、失败域名或镜像、架构、可识别的包和原因及处理建议。区分 DNS、TLS、超时、认证、限流、缺包和架构不符等可判定情形。不回显凭据、私有 URL 参数、环境全文或未经脱敏的错误输出。准备成功只代表本次目标和所选依赖可用，不承诺未来联网或离线重装。

### R4　操作手册

同步 Mac、Win11、Linux（含方德 Debian 系）双语安装、下载源、存储和受影响的部署说明。给出新机最短路径、可选准备命令、已有站点识别与安全恢复、查看卷或路径、源切换和失败重试。以 Linux Python-TS Dev 为主例，明确普通安装、缓存命中、真实冷启动和目标系统待验的差别。保留原平台支持范围。

## 4. 写入白名单和排除项

Development 仅可改 `platform-world/deployment/` 内直接相关的入口脚本、选源与存储辅助模块、Compose、对应测试和双语手册。仅在证实存在选源绕行或准备与实际构建不一致时，可改 `platform-world/{backend-python,backend-csharp,frontend-typescript,frontend-javascript}/` 中直接涉及的 Dockerfile、构建忽略规则及构建期选源脚本或配置。实际结构变化同步对应 CODE_INDEX。各角色只写本任务所属文档，协调方机械同步 PW 双语 PLAN 和任务目录。

不改业务源码、数据库结构、迁移链、依赖版本、真实配置和既有站点。排除数据迁移、跨存储转换、完整离线包、跨架构交付、新增 Mac Prod、全局 Docker 设置、现场部署、发布及 Git 推送。不得启动、查询、挂载、备份或清理现有 Mac database-only、Win11 数据库及其他项目。不得沿用 009 的运行授权。

## 5. 验收与验证上限

| 编号 | 通过条件 | 最小证据 |
| --- | --- | --- |
| AC01 | 两套 Dev 和独立库按 R1 选择，原命令可用，显式选型只限首建 | 表驱动覆盖三平台默认、显式选择、能力不足与非法组合。核对实际 Compose 挂载、回环和私有配置 |
| AC02 | 已有站点及重启、切换、重建保持原身份与数据。缺失或错配不误操作 | 沿用 009 的旧站点与 bind 样本合同，补新卷缺失、占用、错误项目和登记冲突的定向模拟。检查拒绝前无错误目标操作 |
| AC03 | 八入口都选择预期来源，诊断与准备结果含义正确 | 使用本地桩或配置解析核对 cn、official、锁和引擎设置边界。两套 Dev 和独立库分别检查准备清单、执行顺序及缓存复用 |
| AC04 | 准备失败发生在建库前，可修复后重试，错误可定位且脱敏 | 模拟宿主可达但引擎拉取失败、锁定依赖下载失败及架构不符。确认无建库、初始化、站点污染或秘密泄露 |
| AC05 | 新命名卷入口能用于实际运行 | 另获授权后仅在 Mac 建一个隔离 Dev 和一个隔离独立库。Python-TS Dev 国内源准备与首建一次，写入一个合成样本，切至 C#-JS 读取并复核 UUID。独立库核对无业务表及重建前后 UUID、卷和端口。记录真实下载与缓存命中 |
| AC06 | 手册可用，独立验证结论与证据一致 | 查双语链接与命令。fresh-context Verification 复核同一快照、准备顺序和隔离证据，仅复测受影响的分支 |

复用 009 未受影响的 MySQL 版本边界、迁移回滚、Prod 更新回滚及原生包证据。不重跑全矩阵、不清空全局缓存、不做八入口全量联网安装。若修改影响既有结论，仅补对应回归。Win11 和方德 Linux 实机另列待验，后续优先在方德新机验证国内源准备、默认 bind 首启和重启。缺少授权或网络受限时注明未验项，不以模拟替代实测。未解决的范围内失败只修复和复验相应问题，实质扩围须交 PM 新 Revision。

## 6. 风险、交接与批准历史

Docker Desktop 文件共享、目标架构缺镜像、镜像站同步延迟、现场 DNS 或证书策略均可能阻断部署。禁止通过静默换库、变更版本或跳过校验掩盖问题。新增构建缓存需说明占用和回收方法。

按 `aiis`、`project-governance` 和仓库 workflow 执行。Development 与 Verification 按变更面读取 `docker-expert`、`docker-project-ops`、`backend-script-tooling`、`backend-packaging`，必要时使用 `code-document-indexer`。保持 Node、pnpm、uv、.NET 和仓库锁定工具链。仅在 Human Owner 批准精确 Revision 后进入 Development。实际拉取、构建、启停、临时初始化和测试资源清理须明确授权，可与范围批准一并说明。隔离资源先登记再使用，临时文件限 `.local/ARCH-PW-010/`，终验后按授权逐项清退，禁止全局清理。

| Revision | 决定 | 状态 |
| --- | --- | --- |
| r1 | Human Owner 要求先起草第一阶段规格，后续离线包另议，保护现有数据库，控制验证范围。PM 提交审核。 | draft，待 Human Owner 审核 |
| r1 | 2026-12-27 Human Owner 原话「批准 ARCH-PW-010 r1，按 STD 流程推进，允许按 AC05 在 Mac 上做隔离验证，不要动现有数据库。」 | owner_approved，交 Development |
| r2 | 2026-12-27 Human Owner 要求先用 Mac 临时库小范围评估方案 B，若可行倾向三平台统一 bind。现有 database-only 不动，正式默认策略尚未批准变更。 | draft，待审核下列差异 |
| r2 | 2026-12-27 Human Owner 经另一会话转达原话「可以，那你直接通知一下总部署会话吧。批准 ARCH-PW-010 r2，按你的建议推进，允许在 Mac 上按 AC05 做隔离验证和清理，控制测试范围。现有的 database-only 先不要动，验收后再单独批准迁移，迁移完成后再进行 Linux 部署。」 | owner_approved，交 Development |

本次批准 §7 方案 B，三平台新站点默认 bind，全新 bind 固定值 1，保留显式 volume。Mac AC05 仅新增一个隔离 bind Dev 和一个隔离 bind 独立库，按 §7.3 限定范围验证并定向清理任务专属资源。现有 database-only 及其配置、卷和其他真实数据库均不接触。迁移待终验后单独批准，Linux 部署排在迁移完成后。本次不授权迁移、现场部署、其他现场操作或推送。下方保留送审原文，批准状态以本条为准。

## 7. r2 待审差异 · 方案 B

上方 §1–6 保留 r1 原文及批准历史。仅在 r2 获批后，下列差异替换 r1 中冲突的默认选型、大小写与锁校验及验证要求。其余命令、选源、建库前准备、白名单及排除项沿用 r1。不得据此修改、查询或迁移任何已有数据库。

### 7.1 评估结论与限制

2026-12-27 协调方按单独授权完成一次 Mac 小试。Docker Desktop 29.7.2、本地 linux/arm64、既有 mysql:8.4.6 镜像，单容器无网络、无发布端口，普通工作区新空目录读写挂载至 /var/lib/mysql。首次初始化及正常停启后，`@@lower_case_table_names=1`、`@@lower_case_file_system=1`、UUID 均保持一致。CaseProbe 落为 caseprobe，大小写表名都能读回同一条样本，`utf8mb4_0900_bin` 字段值仍区分大小写。容器和临时目录已定向清退。

宿主和容器目录均显示 0700，属主分别为 501 和 999，容器显示 fakeowner。mysqld 对 ibdata1 持有 POSIX 写锁时，宿主仍能取得并立即释放非阻塞共享锁，重启后结果相同。未启动第二写者。**主客机锁不能作为唯一互斥保障。** 此次仅证实该目录上的 MySQL 基本行为，未验证正式入口、应用全链路、异常恢复或其他平台，不计作 r1 Development、r2 AC05 或独立 QA。

### 7.2 拟变更的 R1 与 R4

1. Mac、Win11 Docker Desktop 和本机 Linux Engine 的全新 Dev、database-only 均默认 bind。按 [MySQL 8.4 标识符大小写规则](https://dev.mysql.com/doc/refman/8.4/en/identifier-case-sensitivity.html)，仅首次初始化全新 bind 时确定 `--lower-case-table-names=1`，以后每次启动、切换和重建均沿用该参数。建议保留首建显式 `--storage volume`，沿用 r1 卷策略。bind 不合格时建库前拒绝，用户可在空站点主动改选卷，禁止自动回退。旧卷、旧 bind、旧 Compose 和外置库沿用原值，不补写登记、不转换。
2. 针对目标引擎与同一文件系统的空探针目录，核对共享、实际读写、大小写行为、空间、权限映射和独占创建。新 bind 允许已识别的大小写敏感或不敏感目录，不能仅删除原检查。以规范化路径和实际目录身份串行化站点操作，检查已有容器实际挂载、路径别名与冲突，启动前复核归属。不得仅凭标签、跨主客机文件锁或表面 UID 判断。无法排除其他写者、权限不可验证或状态不明即拒绝。手册明确目录专用、禁止宿主 mysqld 或其他引擎并用，说明工具无法阻止绕过入口的外部写入。
3. 新 bind 登记预期值、目录身份与探测结果，核对 Compose、容器启动参数及 SQL 实际值和 UUID。首次确认应在业务初始化前，重启和重建应在应用接入前。冲突或缺失保留现场并阻断后续写入，不尝试换值重启。旧登记缺少新字段时严格走原校验。
4. 协调方只读抽查的 88 个 Python 模型、92 个 Alembic 建表字面名称均小写，未见仅大小写不同的冲突，C# [Schema.cs](../../backend-csharp/app/SchemaMaintenance/Schema.cs) 的 Models 数组 76 项也均小写且无碰撞。仍需核对实际映射、迁移、原生 SQL 与大小写冲突。现有 [恢复演练](../../deployment/python-typescript/rehearse_storage.py) 校验值 0、原启动参数及大小写敏感路径，保留原限制。新 bind 只允许按原策略原目录恢复启动，禁止将 0 与 1 的物理数据目录互换或复用旧演练。跨模式恢复和数据迁移另批。

### 7.3 有限验证及待决定项

- AC01–02 补三平台默认、显式卷、两类目录、并发与别名占用、权限不明、参数或实值不符、旧登记及错误恢复的定向模拟，核对拒绝后无误操作。旧库仅用合成样本。AC03–04、AC06 继续完成 [r1 暂停记录](tasks.md) 中的选源、缓存、失败脱敏、双语手册、索引与最终快照复核。r1 尚未交接，早期自检不能替代最终验证。
- AC05 保留 r1 两个已停卷站点的有限证据，包括权限修正后未完整重跑首建的限制。用定向测试补该分支，不扩建卷站点。**另获运行授权后**，仅在 Mac 新建一个隔离 bind Dev 和一个隔离 bind 独立库。沿用 r1 AC05 单样本、跨端读取及独立库空表、端口核查，追加正常停启、重建后的目录、参数、实际值、UUID 和数据一致性检查。复用缓存并标明来源，不再跑全矩阵。实测未获授权或保护不足时明确阻塞，不以小试或模拟代替。
- Win11 和方德 Linux 分别保留实机待验。未批准现场部署、跨平台可用性结论或离线包。r1 暂停资源按原登记保留，清退另依授权。
- 请 Human Owner 决定是否批准 r2 三平台默认 bind、全新 bind 固定值 1 及保留显式 volume。新增 Mac AC05 所需准备、构建、启停、临时初始化、合成读写与定向清退须明确授权。此次评估授权已用完，不继承 r1 的运行授权。
