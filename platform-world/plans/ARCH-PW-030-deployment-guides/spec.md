Task ID: ARCH-PW-030
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-030 r1，仅离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与双语使用手册第一阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-027, ARCH-PW-028, ARCH-PW-029

# PW 部署文档与使用手册整理（第一阶段）

## 目标和依据

用户要求先审阅方案，中英文同步整理，暂时不动部署脚本和现有实例。[部署总览](../../deployment/README.zh-CN.md)同时承担选型、参数、源码验证、旧库操作和现场交付。现有 [linux-dev](../../deployment/linux-dev.zh-CN.md) 实际覆盖三平台。第一阶段让读者从总览按“我现在要做什么”找到正确入口，分清首次创建、已有环境日常操作和异常停手条件。所有步骤按当前正式工作树可支持的行为编写。

## R01 文件范围和内容去向

下表路径均相对 `platform-world/deployment/`，省略配对后缀 `.md`、`.zh-CN.md`。盘点现有 16 对（含总览），只在有内容迁移、纠错或导航需要时改动。新增 5 对普通 Markdown，保持现有目录布局。表中“新增”均已纳入本次批准范围。

| 入口 | 现有内容如何处理 |
| --- | --- |
| README | 保留组合表、适用平台、首次或已有环境分流、风险提示、旧章节定位和双语切换。长步骤移至下列唯一主文，首页直接链接对应节。 |
| install | 复用三平台工具安装、方德新机、无代理准备，按源码、Docker 和已有机器给出下一步。 |
| dev（新增）、linux-dev | 三平台 Docker Dev 统一以 dev 为主文，承接原首次启动、配置更新、日常操作及旧环境。linux-dev 两版原路径均保留对应章节与明确跳转，移除重复命令。 |
| database-only（新增） | 承接总览的宿主机源码与独立库、前置条件、命令起点、验证顺序、可选集成边界及旧 MySQL 停启。区分已有外置库、管理器和历史裸 Compose。源码验证按适用条件独立成节，不强制建本地库。 |
| prod（新增）、linux-prod、windows、windows-csharp、windows/README、windows/external、windows/shared | prod 负责按平台、应用组合、数据库归属、新建或接入及交付方式选路。分别复用 Linux 托管、Windows 单站、原生包、安装运维、外置库、分时共库专页。不要混用相似命令。 |
| python-typescript/README、csharp-javascript/README、python-javascript/README、standalone/python-typescript/README | 保留组合专属内容，包括 Mac 已登记 bind 接入、手工 Prod 和独立包。总览中 JS 兼容交付的构建、组装、离线操作、更新及运维移至 python-javascript/README。保留 Python + JS 源码与兼容生产边界，不恢复其 Docker Dev。 |
| configuration（新增） | 承接总览的配置表、升级前检查、首装管理员规则、项目命名参数。各手册只在操作位置点明必填项和风险，链接详细规则。 |
| storage、permissions、sources | 分别承接存储选型、项目归属与手工 Compose 检查、恢复边界，应用和数据库权限差异，国内源与官方源、代理及建库前准备。保留各自适用条件。 |
| troubleshooting（新增） | 汇总分散在总览和手册的故障判断，按现象给出首查项、预期、停止条件和返回原手册的路径。运行期专题复用现有 PW 运维文档。 |

除表列文档，仅允许各角色按 STD 维护本任务三文件，主会话机械同步 PW 的 PLAN 和 plans/README 双语索引。禁止改仓库入口及其他模块、其他任务记录、脚本、测试、配置或示例、Compose、镜像、业务源码和目录结构。禁止读取真实环境文件、凭据、运行目录或现场状态。禁止联网探测、运行部署命令、构建、Docker、数据库、服务启停、资源变更、清理、提交和发布。发现实现差异需改代码时单列报告。

## R02 使用路径与配置

1. 按场景写清适用平台及组合、工作目录、Shell、准备条件、修改位置、命令、成功信号、如何再次启动或停止、何时中止。可复用同一命令时仅标出平台差异。区分首次创建、日常启动、切换、重建和恢复。说明源码按配置选库、Dev 两组合分时共用内置 MySQL 且不发布数据库端口、Prod 按入口选库。不得暗示自动切库、双写或共用登录态。
2. 配置表按入口逐项列出谁生成、谁填写、插值文件与应用实际读取文件、同名覆盖顺序、缺失或空值、默认值、生效时点、敏感项处理。至少覆盖源码 Python 与 C#、前端构建值、Dev 的 `.env.dev` 与生成文件、独立库 `db.env` 与旧入口、单站 `compose.env`、组合 `.env.prod` 和 `PW_ENV_FILE`、托管外置库。用脚本、公开示例与 Compose 逐项核对，不能把源码进程环境覆盖规则推广到所有入口。只用占位值。
3. 依照 [PW 当前记录](../../PLAN.zh-CN.md) 与相应 bundle 复核以下已终验变更，区分离线证据、特定机器实测与待验条件。不得把某一平台、脚本验收或本文档核对推广成全平台部署成功。
   - ARCH-PW-027 r2。列出新建的日常名、支持任务号与轮次的入口及限制。旧随机名、固定名、自定义名和 018 登记实例沿用原身份。项目名不能替代目录、挂载、UUID 与资源归属核对。
   - ARCH-PW-028 r1。两套 Dev 前后端缺省发布到全部 IPv4 网卡，说明可信内网、升级重发风险、文件优先、回环或指定网卡覆盖、浏览器访问地址和权限单独更新例外。
   - ARCH-PW-029 r1。分清 Dev create 未填密码的随机回退与保存位置、单站 Prod init 必填、托管交互取密、源码维护入口。区分应用管理员和 MySQL 账号，说明成功后清空输入、首次改密和日常启动不重置。

## R03 旧站保护及故障处理

先辨别新空站与已有站。说明 bind 和 volume 选择只适用于相应新建入口。路径、登记、端口、项目名、版本或数据归属不符时保留现场。明确普通停止保留哪些资源，恢复、迁移、清退需另行核定目标、授权、备份与回退。遇到未知写入先停写对账。禁止将重新初始化、删除卷、全局清理或反复重试列为通用修复。

至少覆盖下载失败、端口占用或内网不可达、项目冲突、挂载异常、数据库未就绪、初始化中断、登录失败与权限拒绝。区分应用、网络与数据库问题，不以单一 HTTP 状态推断数据缺失。日志示例脱敏，不要求公开完整配置。

## R04 双语与旧链接

逐对同步入口、命令、参数、警告、验证限制和返回导航。实施前从仓库 Markdown 及源码中的文档引用盘点入站路径与片段，包括根 README、PW、docs、其他模块及历史记录。保留现有路径，迁出章节保留原语言标题或可解析的旧锚点并指向对应新节。例如 `#deployment-combinations`、`#sequence`、`#python-and-typescript` 和中文 `#部署组合`、`#顺序`、`#python-与-typescript`。兼顾未收录的外部书签，禁止仅重定向到无定位的首页。外站链接只核对文字和目标，不声称在线可达。

## 最小离线验收

- AC01（R01、R02）列出 16 对旧文档去向和新增 5 对。由两种首页均可直接选择安装、Dev、独立库与源码、Prod、配置、存储、权限、源和排障。逐条核对长步骤只有一份对应语言的主文，无孤立入口。
- AC02（R02、R03）只读对照公开源码和示例，抽查新建 Dev 到日常切换、已有独立库配源码、单站 Prod 与托管外置库分流。核对上述三项已验收规则、数据保护及失败停点。记录文件依据和未实测限制，不执行手册命令。
- AC03（R04）离线核对中英配对、改动文档相对链接及片段、既有入站链接与迁出章节旧锚点。记录检查范围、失效项和既存问题，受影响入口无断链或错误跳转。
- AC04（全部）核对差异和新增文件清单、空白及敏感信息，保护并行工作。仅做上述静态核对，记录实际命令、退出码、限制和资源情况，不追加运行测试或平台矩阵。

## 风险、交接与审批

风险为重复维护、旧链接失效和把新建步骤用于旧库。用单一主文、兼容锚点和操作前分流控制。回退仅撤销本任务文档增量，保留既有及并行修改，不操作运行环境。

Owner 已批准新增五对文档及 linux-dev 兼容方案。后续脚本统一、目录迁移、实机补验和实例整理均不在本阶段。Development 按 aiis、project-governance 及涉及部署入口的 backend-script-tooling 只读核对实现，记录 tasks.md 并交接。fresh-context Verification 独立核对同一版本与差异，在 checklist.md 给出结论，再交 Owner 终验。范围实质变化重新提审。

Human Owner 对 r1 的范围批准原话如下。

> 批准 ARCH-PW-030 r1，按你的建议推进第一阶段，中英文文档同步整理，保持现有启动命令和路径不变。只做离线验证，不要动部署脚本和现有实例，完成后提交独立 QA。
