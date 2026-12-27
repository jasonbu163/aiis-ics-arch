Task ID: ARCH-PW-018
Revision: r3
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA2 → Human Owner 终验，保留 r2 QA1，不开放日常业务写入。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 两个独立库的识别、托管组改名与 Python + TS 日常选库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011, ARCH-PW-017

<a id="r2-qa1"></a>

# r2 QA1 · 2026-12-27

**qa_passed**。按 [r2 §1–6](spec.md#r2-review)、[首次交接](tasks.md#r2-first)和[补验交接](tasks.md#r2-supplement)独立复核。§6 批准改组、源码配置、日常账号及一次真实登录退出。Owner 自行注释保存远端配置，另批「批准补一次登录并完成原定的一次退出」。首次未完成的检查单独保留，只有补验成功窗用于判定列表和退出。无未决 QA 阻塞。

## 基线与方法

独立 fresh context，正式工作树 Darwin arm64、Node v22.19.0，HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`。spec.md SHA-256 `a9ee8650ea62adc3c0a606ebbf3987cf2b29f8e113531cfea89ccce3b62b75d3`，tasks.md SHA-256 `db44e1085f3db836a422312efe37a4d69687d66ef3e8e52948a4c59399f7375b`。限公开源码、交接及其七份脱敏回执。未读真实配置、私有资料、定位文件或日志链接，未访问浏览器、服务、Docker 或数据库，未重跑现场。

| 离线命令与核对 | 结果 |
| --- | --- |
| `git rev-parse HEAD`、`git status --short --untracked-files=all -- …`、`git diff`、`git diff --check`、`shasum -a 256` | 退出 0。PW 双语 PLAN 和目录均指向 r2 交接。三份交付文件在正式树，均未跟踪，普通 Git diff 不含其内容。 |
| `python3 -B -` 内存逆算差异、摘要和本地链接检查 | 退出 0。三份当前及逆算的修改前全文摘要逐一匹配交接表。管理器仅提取项目名规则并在取登记后调用，双语 storage 各增一段。七份普通文件回执摘要全符，改组前后 UUID 摘要相同，冷备摘要与改组记录相符。规格、交接和两份说明本地链接目标存在。 |
| 部署目录 `node --check database-only.mjs`、`node --input-type=module` | 退出 0。内存提取实际 validProject，随机名、完整固定名通过，空登记、卷、错项目、pending、缺网络或 UUID、近似名拒绝。checkOwners 注入合成他属子目录挂载，拒绝冲突。未调用管理器主流程。 |

## 按规格核对

| 条款 | 结果与依据（现场时间按上海时间） |
| --- | --- |
| §1–2 兼容与独占 | 通过。[管理器](../../deployment/database-only.mjs) create 仍生成随机名。固定名仅接受已登记的独立 bind。核 [registration 和 validateMount](../../deployment/storage.mjs) 及[锁和独占检查](../../deployment/bind.mjs)，项目、网络、目录、镜像、标签和 UUID 仍受约束。两文件登记不一致不能通过。 |
| §2 冷备和改组 | 通过。field/rename 前三项盘点或属性校验失败后，20:28:28 核 133591040 字节归档和原创建资料，20:29:25 再核未变才移除原停机 bind 容器。容器 ID 前缀 d7c66720 → 73c763e4，网络 da40bc4b → e95a0883。20:29:33 同 UUID、原库、挂载、大小写、时区、回环和登记核对通过。交接记录模式 1、3307、管理器 status/stop/up/status 成功，协调方确认 Desktop 新组 aiis-ics-arch-database-only-bind 已显示、原命名卷组停机。冷备按解包比对及复读核验，未做启动恢复演练。 |
| §3 日常账号与源码配置 | 通过。field/daily 记录来源核实、库名授权模式、四项 DML、身份及有效连接检查。交接列明精确 Host、转义下划线、仅 USAGE 与原库 SELECT/INSERT/UPDATE/DELETE，无活动角色、DDL 或转授。原位置私有配置保留可恢复字段，Python 使用日常账号、独立 JWT、无效 root 占位，禁用测试、初始化、其他库及旧模块绑定。TS 无库凭据，关模拟和演示。核 settings.py、两模块配置和 vite.config.ts 读取入口。配置值及文件保护依脱敏交接，未独立检查第三方备份。 |
| §4 首次及补验中止 | field/verification 20:34:09 路由断言失败，空的 200 标签不作成功证据，未执行退出。supplement/verification 20:36:24 本地记录路径错误，未进入登录。两个窗口分别于 20:34:13 和 20:36:27 停回。未见重复提交。 |
| §4 登录和列表 | 通过。confirm/verification 20:37:05 起复核日常连接与回环监听。两次路径未命中后等 Owner 返回，20:43:57 同源计划页命中，20:44:07 登录、计划字段配置、列表均为 200。默认无筛选、第一页 20 条，按创建时间及 ID 降序，总数、首条任务号、状态标签和上海秒精度创建及更新时间五项全符。与 [017 QA3](../ARCH-PW-017-python-ts-source-bind-verification/checklist.md#r1-qa3)、TaskPage.vue 和任务 async_records.py 一致。 |
| §4 一次退出与停回 | 通过。TS user.ts 在 finally 清会话，单看跳转不足。核 api/auth.ts 无刷新令牌请求体、后端 auth.py 的黑名单写入及 session_async.py 提交路径。20:44:07 记基线，20:44:33 回登录页、单次退出、HTTP 200 均真。独立连接见总数加一、最大 ID 增大、超过原最大 ID 恰一条、创建时间落窗四项全真。随后释放 5191、8000，确认无其他客户端，20:44:37 目标正常停止并释放 3307。 |

## 交接和限制

待 Human Owner 终验。交接结束时新旧库与两端均停，未开放持续业务写入。验证覆盖指定 Mac 的 Python + TS 默认计划读取和一次退出提交，未验证造单、更新、删除、C# 或其他模块。Owner 提及其他模块四组数据不可用，未判定原因。观测与 PLC Facts V2 未启用，使用前另核绑定。改组或恢复配置不能撤销已提交的安全记录。旧卷和改名前冷备缺该记录，恢复旧库须停写、对账并另批。

QA 无临时资源。现场已回收解包副本、临时配置写入文件、浏览器资料及应用进程。保留原命名卷组、卷网和配置供回退，保留新固定组、网络、原 bind 目录、登记、日常账号及源码配置。原随机组网络、仓外冷备和封存资料、`.local/ARCH-PW-018/r2/` 回执与链接待终验且确认无依赖后，由协调方按归属定向清理，链接仅删自身。

<a id="r3-qa2"></a>

# r3 QA2 · 2026-12-27

**qa_passed**。独立 fresh-context Verification 仅按 [r3 §7 及批准记录](spec.md#r3-review) 复核[本轮交接](tasks.md#r3-field)、公开源码和指定脱敏记录。四个默认页均有数据，未见阻塞，交 Human Owner 终验。[r2 QA1](#r2-qa1) 的改组、配置和一次退出提交结论保留。

## 版本与离线复核

正式工作树 Darwin arm64，HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`。核对的 SHA-256 如下。

| 输入 | 摘要 |
| --- | --- |
| spec.md | `f4210ec1a2f53c73ed1808ecfef2e141bcf0e336a92e66695f845099390070d2` |
| tasks.md | `1d27c050d26457c4c9fb7b3bf4a4e27d139a0d35e827b6b7ba256223018d3963` |
| 复核前 checklist.md | `f8cdee99208e165da1b110b06828e57b85c388a53f254908ee16d547bda9e3d4` |
| `.local/ARCH-PW-018/r3/field/events` | `6c974c0e81641b21c39e0f1e1a3fe3f7bf64d3b4f4fd8b26e48575b61551e645` |

- `git rev-parse HEAD`、`git status --short --untracked-files=all`、`git diff HEAD`、`git diff --check HEAD`、`shasum -a 256` 定向检查退出 0。三文件未跟踪，已按全文摘要核验。Python app、settings.py 与 TS src 相对 HEAD 无差异。双语 PW PLAN 和任务目录均列 r3 交接。
- `rg -n`、`sed -n` 对照模块解析、四份 manifest、页面加载、API 与后端路由。首次读取表计文件误用单项花括号，改用实际路径后读取成功。`python3 -B -` 仅在内存核摘要、三文件链接与锚点、QA1 原文、14 行事件和四组请求，退出 0。未重跑现场、编译或测试，未读真实配置、私有登记或日志链接，未访问浏览器、数据库或 Docker。

## 验收结果

**AC01 通过。** 20:52:34–43（上海时间），events 第 1–4 行与交接一致。原库停机，采集端及其他写入方保持停止。日常账号核回环 3307、新 UUID、库名、主体与时区。Python 原位置仅启用 `OBSERVATION_ENABLED` 和 `PLC_FACTS_V2_ENABLED`，更新 `PW_TARGET_JSON`。无档案或环境覆盖，两模块生效。原注释、权限及其余范围依交接保留。核 [观测解析](../../backend-python/app/equipment_observation/profile.py)和 [PLC 解析](../../backend-python/app/plc_facts/v2_config.py)，内联目标按原格式校验，无新增全库版本门槛。第 3 行首项 False 指内联管理员设备为空。[设备选项](../../backend-python/app/equipment_observation/services/reads.py)另合并可见登记来源，[表计目录](../../backend-python/app/equipment_observation/services/energy_meters.py)按库内定义和角色计算有效范围，后两项均真。没有补造设备或扩大授权的证据。

**AC02 通过。** events 第 5–10 行记录回环、一次登录 200 和四个默认页，Owner 登录后授权继续操作。核 TS 页面与 Python 路由，首轮共 25 项 GET 均为 200，四页 page 为真，empty、alert、busy 均为假。

| 上海时间与页面 | 首轮请求与首屏证据 |
| --- | --- |
| 20:54:41 过程监控 | 选项、默认上下文、history-curves 各 1。默认锚点触发曲线请求，页面按可绘制点过滤曲线组，chart 为真。 |
| 20:54:44 设备状态 | 选项、采样任务、latest-cards 各 1。任务与非空卡片列表满足显示条件，cards 为真。 |
| 20:54:47 能耗管理 | 选项、指标定义、曲线配置各 1，samples 和 summary 各 7。默认实时汇总依赖样本时间窗，chart 为真。未据此判定每条序列均有有效值。 |
| 20:54:51 采集数据 | 选项与 latest/browse 各 1。页面以返回的 items 填表，rows 为真。 |

**AC03 通过。** events 第 11–14 行记录 20:54:51 销毁隐私会话，依次释放 5191、8000，20:54:54 目标停回并释放 3307。交接记录未退出或刷新令牌，令牌过期前可能仍有效。当前交付为已配置且已停机。启用模块也可能开放上报入口，未授权日常业务写入、采集或旧库恢复。保留 r2 停写、冻结对账及另批回退条件。

仅证明该 Mac、管理员、Python + TS 四个默认页的首轮读取。现场身份、私有文件、浏览器操作及停止状态依同一份交接和脱敏证据复核，未独立复测或审计全量流量。无数据新鲜度、其他角色、写入或 C# 结论。

QA2 无临时资源。现场已回收独立浏览器资料和应用进程。保留新旧站点及 r2 回退材料。`.local/ARCH-PW-018/r3/field/` 的 events 与 logs 下两个输出链接供终验，验收后由协调方确认无依赖再定向清理，链接仅删自身。r2 保留项及清理条件见 QA1。
