Task ID: ARCH-PW-012
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 r1 开发，仅做定向离线验证，不接触现有 database-only，不执行迁移。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 托管 database-only 首建选定并持续核对业务库名
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011

# 新建独立库时保留原库名

## 1. 用户会看到的变化

拟在 `platform-world/deployment/` 提供以下用法。仅示意，名称为合成样例，本次不执行。

| 命令 | 预期效果 |
| --- | --- |
| `node database-only.mjs create 3307` | 仍建默认空库 `aiis_ics_architecture`，省略端口仍用 3307。 |
| `node database-only.mjs create 3307 --database plant_demo` | 全新站点只初始化指定业务空库。默认 bind，可按原规则显式选 `--storage volume`。 |
| `node database-only.mjs up`、`status`、`stop`、`rebuild` | 只认首次登记。均拒绝再传库名，包括同名。 |

保留原名可减少限定库名引用的改写。工具不会寻找旧库、导入数据、改名或切换应用。现有 Mac database-only 保持停止，其容器、卷、配置和凭据均不接触。

## 2. 依据与范围

[011 r4 §9](../ARCH-PW-011-mac-database-only-bind-migration/spec.md)、[末次交接](../ARCH-PW-011-mac-database-only-bind-migration/tasks.md)和 [QA8](../ARCH-PW-011-mac-database-only-bind-migration/checklist.md) 表明原名不同于默认值，符合小写子集，含下划线，未发现库名或表／视图名折叠冲突。原库已停回。3 个触发器的定义与权限待核，011 AC01 仍受阻。012 独立送审，不继承现场授权。

[管理器](../../deployment/database-only.mjs)写入并校验固定名，[Compose 覆盖文件](../../deployment/docker-compose.database-only.bind.yml)已接收 `MYSQL_DATABASE`。[存储登记](../../deployment/storage.mjs)先写 pending，核验后补 UUID 和网络。[bind 校验](../../deployment/bind.mjs)保留 [010 r2 §7](../ARCH-PW-010-cross-platform-storage-and-sources/spec.md) 的目录独占、大小写与旧站点保护。只扩展管理器及必要登记，不改 Compose。

## 3. 需求与失败处理

1. **R01 首建输入。** 仅 `create [PORT] [--storage volume|bind] [--database NAME]` 接受一次显式选名。两选项可换序。缺值、重复、未知参数或非法名称在引擎调用、准备和写盘前拒绝。仅允许完整 ASCII 串 `^[a-z][a-z0-9_]{0,63}$`，拒绝尾换行及 `mysql`、`sys`、`information_schema`、`performance_schema`。不裁剪、不转小写、不从环境继承。裸命令只显示帮助。
2. **R02 锁定。** 全新站点将同一值写入私有 `db.env` 的 `MYSQL_DATABASE` 和 `storage.json` 的 `database`，包括默认名。pending 到正式登记原样保留，未完成不得通过 up 或 rebuild 接管。旧托管登记缺该字段时仅允许原默认名，不回填。字段存在但无效、重复配置或各处不一致均拒绝。旧式非托管 Compose 不纳管。禁止覆盖已有站点、旁建默认库、自动修复或回退存储。
3. **R03 核对目标。** 全程核登记与实际容器唯一的同名环境项，涉及 Compose 时先核渲染模型。首次建容器后、已有容器操作前及启动或重建后各按可用对象核对。up 必须沿用原 ID。rebuild 的 `--force-recreate` 允许本次预期的新 ID，须重新核实独占归属并核对原 UUID，后续只认核定的新 ID。保留原项目、镜像、挂载、独占锁、网络、回环端口、UUID、版本、上海时间及大小写检查。新 bind 仍用模式 1，卷与旧 bind 沿用原策略。共享 Dev 不传新字段，登记格式和行为不变。
4. **R04 实际库。** 仅对已确认归属的运行实例，经当前核定的容器 ID 和本地 socket 做有时限的只读检查。用独立客户端参数选择校验后的库，在同一连接用固定查询核 `DATABASE()` 精确等于登记值及 UUID 一致，首建核验通过才完成登记。不得只看环境或健康状态。已有运行实例在 up／rebuild 前核，create／up／rebuild 成功前再核。停机实例只在获准启动后核。禁止拼接 SQL 或 shell 文本，值用参数，确需标识符时先校验再安全引用。只记录判定与阶段，错误不得回显输入、真实库名、原始 SQL 输出、环境、连接串或凭据。
5. **R05 安全停回。** status／stop 不为核验启库。已停时明确 SQL 未核。运行时尝试核对，缺库、不符、超时或无结果均不得报就绪、继续重建或确认登记。原已运行实例前检失败不擅停。明确 stop 或本次新建、新启、重建所得实例核验失败需停回时，须先确认独占归属、原有停机保护和当前 ID。仅 SQL 不可用或库名不符不妨碍安全停回。归属不明、UUID 冲突或意外换 ID 则不操作，转人工处置。独立库路径用 `docker stop --timeout -1` 定向正常停机，客户端限时等待并复核同一 ID 的退出状态，未证实正常退出则报告未确认。分别报告核验与停机结果，保留登记和数据，禁止强停、删除或自动重试。不改 Dev 停机策略。

## 4. 允许改动与不做事项

获批后 Development 仅可改 `platform-world/deployment/` 下的 `database-only.mjs`、`storage.mjs`（仅独立库登记所需）、`dev.test.mjs`（定向合成用例）、`sources.test.mjs`（仅必要夹具）及 `storage.md`、`storage.zh-CN.md`。同步命令帮助和双语说明。任务三文件按角色分阶段形成，索引由主会话同步。技术交接使用 `docker-project-ops`、`docker-expert`、`backend-arch` 与 `backend-script-tooling`，遵守 `aiis` 和 `project-governance`。

不改 Dev、Prod、应用、镜像、依赖或授权。库名含下划线时，库级授权可能按通配符匹配。另由 011 按实际授权语义处理转义并验证仅覆盖目标库。触发器、备份恢复、账号、原生 SQL、UUID 重新绑定、TLS、迁移、切换与回退均留给 011 另批。命令行可能留下历史，示例和证据只用合成名。多份登记一致性检查不保证抵御所有本地文件和容器同时被替换。

## 5. 最小验收与交接

| 验收 | 仅离线合成证据 |
| --- | --- |
| AC01 · R01–02 | 默认与含下划线自定义各一条，覆盖省略端口、显式卷、pending 转正式及旧登记兼容。表驱动拒绝非法／系统名、重复、非首建传参和已有站点，核无越界副作用。 |
| AC02 · R02–04 | 复用同一夹具模拟完整生命周期。分别替换登记、环境、模型或 SQL 结果，核拒绝时机和脱敏。覆盖缺字段的非默认名、UUID 偏差和 Dev 登记不变。 |
| AC03 · R03–05 | 模拟已停不启、前检失败不擅停、重建换 ID 复核原 UUID、意外漂移拒绝操作。模拟显式 stop 和新启后核验失败，核正常停回、超时未确认且不强杀。复核帮助与双语说明。 |

仅做改动文件语法、差异、文档链接和上述定向测试。先审导入与顶层副作用，沿用模拟调用，仅选离线子集，禁止整文件带入真实 Compose。禁止 Docker、真实 SQL、端口探测、访问已有站点或配置、启停服务及跨平台矩阵。若需临时文件仅用 `.local/ARCH-PW-012/`，记录归属与清退。离线结果不证明镜像初始化或迁移可用。确需隔离 Docker 实测时另提范围和批准。

开发回退仅撤回本任务源码与说明。旧版不能管理自选名站点，若将来已创建，保留数据及兼容工具，不改登记冒充默认名。范围或风险变化退回 PM 新修订。Development 在 `tasks.md` 记录命令、退出码、限制和交接，随后独立 fresh-context Verification 在 `checklist.md` 复核，QA 通过后交 Human Owner 终验。

## 6. 修订与批准

2026-12-27 · r1 · Human Owner 要求先看方案，控制测试范围，现有 database-only 暂不动，先不迁移。当前仅草案。待明确批准 ARCH-PW-012 r1 后方可开发并做上述离线验证。

2026-12-27 · r1 · Human Owner 批准原话「批准 ARCH-PW-012 r1，按你的建议推进，控制测试范围，只做离线验证。现有的 database-only 不要动，暂不执行迁移。」

送审稿 SHA-256 为 `5981a6aabe863969dcb65f7621becc9aeb11ce6f1174f592beabda08adcc2901`。范围已批准，交 Development。
