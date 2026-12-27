Task ID: ARCH-PW-015
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Human Owner，待审 ARCH-PW-015 r1。仅授权拟案，尚未批准实施。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Linux 与 Windows 外置 MySQL 生产部署脚本的站点配置与最小权限预检
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-014

# 外置 MySQL 部署脚本通用化

建议首次登记站点时指定库名和各用途账号，后续部署、更新和回滚沿用登记值。保留旧命令和默认名称。应用权限按目标库和实际权限集合核对，首装维护仍走现有 Python 严格检查。安排在 Linux 部署前另行审定，不阻塞 ARCH-PW-013 或 ARCH-PW-011 的 Mac 迁移准备、审批及执行。

## 1. 现状与边界

- [Linux Bash](../../deployment/linux-prod.sh) 和 [Win11 PowerShell](../../deployment/windows/external.ps1) 负责参数、私有目录及口令输入。两者都调用 [external.mjs](../../deployment/windows/external.mjs)。主机和端口已有入口，库名与账号却固定在提示、模板检查、探测、维护、只读判断和连接串中。[csharp.mjs](../../deployment/windows/csharp.mjs) 还按固定用户名复核外置运行配置。
- [Python](../../backend-python/settings.py) 从部署生成的环境配置取目标。[C# Prod](../../backend-csharp/Configuration/RuntimeStartup.cs) 读取 runtime.json 和 CA，[连接校验](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 当前另查授权文本。授权检查简化归 014。015 只输出既有字段，保留现有来源要求。脚本接受的等价授权若仍被部署版 C# 拒绝，须报告版本差异，禁止绕过、自动改权或宣称可上线。
- 现探测把 SHOW GRANTS 按 ` TO ` 截断，既依赖固定两行及顺序格式，又丢失受权者与授权后缀。只改库名替换会遗漏越权。脚本的应用账号检查与 [Python 首装维护检查](../../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py) 分开，后者保留独立的目标、空库、临时授权及迁移链约束。

## 2. r1 范围

1. **首次登记。** 仅 check / attach 可选传入库名、应用、维护、只读用户名。Bash 采用 `--database`、`--app-user`、`--migration-user`、`--reader-user`，PowerShell 对应 `-Database`、`-AppUser`、`-MigrationUser`、`-ReaderUser`。缺省分别沿用 `pw_ics`、`pw_ics_app`、`pw_ics_mig`、`pw_ics_ro`。仅使用相应动作所需凭据。首版取两端与维护入口支持的交集，库名 1–48、用户名 1–32 个 ASCII 字母、数字或下划线，拒绝系统库、root、角色间同名、空值、重复参数和注入字符。保留大小写，不插入可执行代码或直接拼接 SQL。口令继续掩码输入和标准输入传递。
2. **目标固定。** 首次成功后将非密名称与主机、端口、UUID、实际应用账号及来源绑定到私有 external.json。配置、探测、动态提示、`INIT <实际库名>`、维护预期值、base.env / app.env、C# 连接串及 Runtime 身份须一致。复核 DATABASE()、@@server_uuid、CURRENT_USER() 与受限来源，保留版本和上海时钟检查。旧格式仅对原默认名称且现存配置一致的站点作兼容读取，不自动改写。新格式缺项或已有目标冲突时拒绝相关部署动作，保留状态查看和安全停机。禁止通过更新、回滚或重跑 check 换库、换账号或提升只读权限。
3. **按阶段分权。** check 用应用账号探测，不能凭可见表为空授权写库。attach 仅接入已初始化且给定 UUID 匹配、满足现有结构和管理员条件的库，不执行初始化。init-db 仍须另批、停写、DBA 在场、确认空库，临时维护账号只交既有 Python 维护入口。保留迁移证据、锁定收权及触发器 DEFINER 核对，bootstrap 仅沿用登记的迁移成功状态与应用账号。部分执行或结果未知立即停下，保留证据，不重试。日常部署不使用维护账号，不加全库 revision 门槛。
4. **应用授权。** 在已有探测点核对完整授权记录，按明确用途选择规则。Python 与 C# Daily 只接受目标单库 SELECT、INSERT、UPDATE、DELETE，C# ReadOnly 独立账号只接受该库 SELECT。允许无附加权利的全局 USAGE，允许等价的顺序、空白及分行。逐条核对受权者、对象范围、字面库名和后缀，正确处理下划线转义。缺权、ALL、跨库、全局实权、DDL、转授权、通配扩大范围、角色继承不明、部分撤销语义不明、读取失败或无法完整识别均拒绝并提示 DBA 复核。禁止试写、自动补权或在日志回显授权原文、凭据及连接串。
5. **信任与失败。** 保持站点目录保护、锁、单组合运行和切换恢复。C# 保留受限 IPv4 来源、站点 CA 摘要与 VerifyFull，证书链或目标名称不符即停止。普通 Python 探测及维护未统一使用该 CA，限既有受信网络，不承诺同等 TLS 验证。若现场要求全链路证书校验，单独评估后再接入。错误按阶段脱敏，返回非零，不自动换端或回退到本地库。

## 3. 获批后的白名单与离线验收

仅限 `platform-world/deployment/` 下的 `linux-prod.sh`、`windows/external.ps1`、`windows/external.mjs`、`windows/csharp.mjs` 的外置分支、`windows/checks.test.mjs`，以及 `linux-prod.md`、`windows/external.md` 和各自中文 pair。双语手册需区分示例名和实际名，说明授权中库名转义、旧站点与收权步骤。保持现有示例默认值。排除其他安装入口、Dev、database-only、后端与网络改造、真实配置、数据迁移、部署、推送和实机联调。

| 验收项 | 仅用合成输入、模拟维护输出与静态检查 |
| --- | --- |
| AC01 入口与配置 | 对照双端参数和默认值，合成自定义库及账号，核对 Python、C# Daily 和 ReadOnly 输出、维护目标及确认词。非法输入在外部动作前失败。 |
| AC02 授权 | 等价顺序与分行通过。覆盖只读多写权、错误受权者、未转义通配、WITH GRANT OPTION、跨库、缺权和未知输出，均拒绝且无秘密泄漏。 |
| AC03 生命周期 | 模拟旧站点沿用、目标或 CA 不符、attach 不迁移、首装失败停下和更新回滚不改绑定。核对两套手册与入口一致。 |

Development 按 `aiis`、`backend-script-tooling` 及 `backend-arch` 核对接口，按 `project-governance` 留存证据。仅做定向 Node 离线用例、脚本语法和文档检查。缺少 PowerShell 时标明未验。禁止调用 Docker、联网、连库或启动应用。临时文件如需使用仅放仓根 `.local/ARCH-PW-015/`，按项目契约登记与收尾。

## 4. 审批与交接

当前仅 PM 草案。Human Owner 明确批准 ARCH-PW-015 r1 后，Development 才创建同目录 tasks.md，提交精确差异和自检。独立 Verification 在 developer_handoff 后以新上下文创建 checklist.md，分列脚本、应用版本差异及未做的实机验证，交 Human Owner 终验。范围变化退回 PM 修订，不承接其他任务批准。
