Task ID: ARCH-BE-027
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 双语配置指南与六处入口独立静态验证通过，交 Human Owner 最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW Python 与 C# 后端配置对照说明
Owner: Platform World

# ARCH-BE-027 r1 独立验证

**结论为 `qa_passed`。** AC1–AC3 均通过，无阻塞或返工项。范围仅限文档与索引。Human Owner 最终验收待定。

## 验证对象与环境

在 Development 交接后以独立新上下文复核正式工作树。Human Owner 批准原话为「批准 ARCH-BE-027 r1，仅文档与索引」。基线为 HEAD `170186511a71172e9e88b63e895ea77324f19158` 加 [Development 交接](tasks.md)逐项列出的八份未提交文档。正式树已整合，可直接查阅[中文指南](../../docs/backend-configuration-guide.zh-CN.md)与[英文指南](../../docs/backend-configuration-guide.md)。

- [规格](spec.md)为 `owner_approved`，SHA-256 为 `0533b389b6057c9067975f50cacabd21b78e9b42ddfb58a5a3419b0fa451a376`。
- [实施记录](tasks.md)为 `developer_handoff`，SHA-256 为 `7e6dd40f6f2582cd3eb78fad0ca814b149189fbe15fc5cf8314933cd98215ed7`。
- 本机 Darwin arm64，zsh，Git 2.50.1，Python 3.9.6 仅作 Markdown 文本处理。依根契约、STD、project-governance、aiis、backend-arch 与冻结程序配置约定审阅。QA 仅创建本文件。

## 验收记录

| 验收项 | 独立核对与结果 |
| --- | --- |
| AC1 启动与来源 | 通过。对照 Python `settings.py:17–26,132–134,187–208`、三份后端示例、八份 Compose 文件及两份前端示例。确认源码与冻结路径、进程覆盖、插值与注入、生产叠加清空开发 env_file、只读挂载及独立包内外层区别。JS 5190、TS 5191 的示例代理均指向 Python 8000。 |
| AC1 模式与字段 | 通过。对照 C# 工程 ID、启动 profile、appsettings、Program、Configuration 下的 ConfigurationSources、StartupConfiguration、UserStartup、SharedDevStartup、TaskModules 及 SharedDatabase。默认 User 关闭会拒启，18108 与 health 仅说明监听与存活。普通配置优先级、历史 Plan、024 独立认证、SharedDev 的单来源 Store、专属 User Secrets、五字段及实例限制均一致。两把密钥须独立、不同且各至少 32 解码字节。Python 模板 legacy 与 C# actions 分开核权。两端业务时间工具和 SharedDatabase 会话校验对应上海时间与 +08:00。 |
| AC1 账号与密码 | 通过。对照 025 公开 r4 草案第 2–3 条与 026 r2 隔离约束。四项初筛仅涉及主机、端口、库、账号，另批且来源明确方可执行。不得从文件取密码。后续如需应用口令由本人在本机私下无回显输入，管理密码、应用登录密码和 JWT 密钥均不能替用。开发共用账号须核实匹配身份、来源、角色与有效授权。禁用退出写入并复核审计，应用只读不能保证数据库强制只读。 |
| AC2 文档与链接 | 通过。八份 SHA-256 全部匹配。六份 README 各仅增加一个同语言链接与一个空行。双语各 27 个相对链接和六处入口共 60 处均可解析。逐行对照语义与代码片段，未见真实凭据、连接串或账号值。PW 与 C# 的双语 PLAN 和任务目录共八处索引在交接时均指向有效记录，由协调者更新。 |
| AC3 操作边界 | 通过。仅静态核对公开文件和差异，未读取真实配置、凭据、025 本地状态或数据。未运行项目、测试程序、服务、容器或 Compose 解析，未连库、改权、修改 025、切换或发布。文档保留 Alembic 独占共享结构变更、禁止双写、失败换端补写及结果未知时自动重试等边界。 |

三个纸面案例均能得出明确的停止条件。宿主机进程覆盖 MYSQL_PORT 时，不可按文件推断目标。TS 开发容器经宿主机发布端口，JS 经同栈 mysql:3306，须先辨明实例。025 的开发与验证分别用 3325、3326，026 分别用 3327、3328，专属库和账号不混用。验证误指开发端口或环境变量重复提供 SharedDev 键即停。

## 命令与限制

下列核对在 `platform-world/` 完成，退出码均为 0。

- `git rev-parse HEAD`、`shasum -a 256 plans/ARCH-BE-027-*/{spec,tasks}.md` 与 `shasum -a 256 -c <(grep -E '^[0-9a-f]{64}  ' plans/ARCH-BE-027-*/tasks.md)` 核对版本及候选，八项均为 OK。
- `git status --short -- docs backend-csharp backend-python plans/ARCH-BE-027*`，以及 `git diff --check HEAD -- {backend-python,backend-csharp,docs}/README*.md` 和同范围 `git diff -U0`、`git diff --numstat`，确认六处共增加 12 行。两份未跟踪指南另行直接读取。
- 用 `cat`、`rg -n`、`sed -n` 回查上述公开来源。用 `python3 -B -` 通过标准输入静态读取 Markdown，按文档所在目录解析链接，比较同语言入口、规范化语言后缀的链接顺序和逐行行内代码多重集，检查行尾空白及敏感字段赋值。每版 45 行，22 行含 85 个代码片段，各有相同的一个 MySQL 外链。另按任务号筛选八处索引并核对相对路径，全部通过。

未联网验证外链，未验证真实账号能否复用、运行配置是否生效或目标环境是否可用。025 r4 C1.1 仍为草案，真实 3307 接入、写入、切换与部署不在本次验收范围。回退可单独撤销两份指南与六处入口增量，保留并行差异和任务记录。

## Human Owner 最终验收

待 Human Owner 审阅 ARCH-BE-027 r1 双语指南及入口。未代作终验。

无临时资源。
