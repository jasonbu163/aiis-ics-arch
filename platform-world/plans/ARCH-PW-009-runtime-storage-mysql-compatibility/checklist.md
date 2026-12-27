Task ID: ARCH-PW-009
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收 ARCH-PW-009 r1 第一阶段，协调方按归属定向清理本任务临时资源。Win11、方德实机仍待验，真实迁移暂不执行
Workflow Mode: STD
Execution Mode: agent_team_same_session

# ARCH-PW-009 r1 独立验证

本轮于 2026-12-27 在 Mac arm64 的正式未提交工作树上独立开始。依据 [r1 规格](spec.md) 与 [Development 交接](tasks.md)。未继承 Development 的对话。仅在仓库根 `.local/ARCH-PW-009/`（以下称 T）登记回归测试自建、自清的随机临时目录（`PW006_TEST_DIR`、Python `TemporaryDirectory`），供合成输入及离线故障验证。Compose 只解析合成配置。本轮不启停已交接的资源，不访问现有 database-only、Win11 或任何其他项目。

## QA1 结论

**同一 r1 交付快照判定为 `qa_failed`。** 旧 Dev 密钥在重启时会被替换，演练会在拒绝未知启动参数前启动源库，恢复证据也没有覆盖可由原入口消费的旧布局。环境待验项单列。未授予 Human Owner 最终验收或真实迁移许可。

正式工作树 HEAD 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。交付清单 SHA256 为 `fc931227135ae6778056230ee5a09907216a1827571e411fe6804ec9ce525b11`，38 项全符。spec 和 tasks 的 SHA256 分别为 `797ffbcd78f8f853430adf61f059460a953020cd33bd275cc45e63d202b264a8`、`1c016acf0774d992bf4143cc37e3f80fee2d254478f81c57d38f74e2d67ff695`。核对 T/input、T/before 的 90 份基线摘要、当前 diff、未跟踪入口和交接清单，已记录的基线中未发现清单外内容变化。保留既有未提交输入，本轮只写本文件。

## 退回 Development

1. **F01 · AC02、03、05，旧 Dev 的 C# 密钥和故障前置检查。** [dev.mjs](../../deployment/dev.mjs) 121–138 行先移除应用、改写 pair，再生成 C# 配置。仅 `!legacy` 分支用保存的密钥覆盖 [runtime](../../deployment/windows/csharp.mjs) 106–116 行的两份随机值。旧站点每次 up、switch 或 rebuild 都将新随机值写回原 `cs_private/runtime.json`。独立用同一组合法合成 id、UUID、CIDR 和密码连续调用 runtime 两次，两项相等比较均为 false。新站点丢失 csharp-keys.json 时，旧应用也已被移除。要求在有副作用的切换前核实原私有状态，保留旧密钥或安全拒绝，验证原卷、重新登录及两份密钥摘要在切换前后一致，缺失时原组合和状态不变。
2. **F02 · AC03、04，样本和切换不能证明旧入口可用。** [verify_empty_mysql.py](../../deployment/python-typescript/verify_empty_mysql.py) 35–39、124、241–258 行的项目为 archpw009-*，库名为 pw 加 16 位十六进制，身份文件名为 identity，使用点分掩码。dev.mjs 51–53、116 需要 pw 加 12 位、同名加 db 的项目以及 identity.txt，C# runtime 需要 CIDR。核对 T/dev/archpw009-dev-316c8f2e34，缺 identity.txt 和完整旧版 C# 私有状态。当前两个演练只由 root 经 socket 在断网只读候选上比指纹，未用原入口恢复旧 Dev，也未在恢复副本证明应用用户登录、业务键与字段、权限和密钥可用。需在注册的合成环境补足两种旧布局，核验迁移前、独立还原、受控切换与回退。不得使用用户旧库。另须证明 Dev 和独立库同时存活且互不占用。
3. **F03 · AC04、05，源库启动前的拒绝条件不足。** [rehearse_storage.py](../../deployment/python-typescript/rehearse_storage.py) 75–79 行只检查步骤行数，131–147 行先 start 源、取基线、复制私有目录及冷备，到 156–159 行才拒绝未知 Cmd。通过 [现有测试夹具](../../deployment/python-typescript/test_rehearse_storage.py) RecoveryGuards.setUp，保持 Docker 全模拟，将 fingerprint 固定为同一摘要并将源 Cmd 设为单项 `--unexpected`。实际报 `unknown server settings` 时已创建目标、发出一次源 start 及一次 tar。将 steps.jsonl 换为 40 行 failed 后函数正常返回并发出两次源 start。对照组冷停退出码 1 被正确拒绝，源启动 0 次且目标不存在。须在预检阶段识别异常状态和不支持的启动参数，拒绝前不得启动源或调度拷贝。补测只读预检与正式执行、错误登记、源参数、缺目录和新增写入隔离，并保存拒绝状态及恢复步骤。
4. **F04 · AC01，区分运行实测和维护门槛。** [版本策略](../../deployment/mysql-policy.json) 及空库维护路径分开 8.0.17、8.0.29，与 [MySQL 8.0.29 发布说明](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/news-8-0-29.html) 的触发器语法一致。8.0.16、17 的现有证据只有排序规则数量、版本函数与完整迁移拒绝，尚缺日常模块在声明下限的代表性成功及下方写前拒绝。另见 [部署总览](../../deployment/README.zh-CN.md) 145–151 行裸 `alembic upgrade head`，其 [env.py](../../backend-python/alembic/env.py) 不经过空库助手。`da6c32f8a701` 131、234–236、154 行按运行下限检查，先执行表 DDL 再创建触发器。不能把助手的写前保护推及含该步的其他维护路径。应在获批入口明确限定并验证适用操作，给出受控方式和拒绝证据。不得更改历史迁移或抬高日常下限，若必须扩大写入范围则回 PM。
5. **F05 · AC03、07，双语操作说明。** [中文安装](../../deployment/install.zh-CN.md)及[英文安装](../../deployment/install.md)第 22 行均将 Node 列为 database-only 可选诊断工具，第 97 行新建和后续控制实际依赖 Node。部署总览中文 133–151 行将流程限定为旧卷，却在未确认原卷时直接使用可创建卷的 Compose up，另有 195 行起的安全重启流程。请统一新旧路径的前置条件、原卷缺失时的停止条件和交叉链接，避免旧站点按新建步骤得到空库。

## AC 核对

| AC | QA1 判断 | 已核实的结果及限制 |
| --- | --- | --- |
| 01 | 部分通过，F04 | 任务镜像的 8.4.6、8.0.45、8.0.29 维护容器均退出 0，各 40 步到 e4122104c101，日志有 admin created。8.0.28、17、16 维护容器均退出 2，单条 preflight 原因指向完整链要求，后者为 amd64 模拟。8.4.6 和 8.0.45 的互读证据见 AC02、06。 |
| 02 | 部分通过，F01 | 只读 inspect 确认 py、cs、final 为不同专属 bind，无 MySQL 宿主端口。T/{py,cs}-plan.log 与 -switch.log 有两向合成 Plan、401、登录 200、同键回读 200、new、+08:00 与重建后复读。原 py、cs 副本的 dev.mjs、storage.mjs 和 bind 模板与交付版不同，最终轮为 C# → Python → C#，UUID 479f25d9-01a0-11f2-94f9-1ad54541a58c。复验需在最终版覆盖两种首启和持久化。 |
| 03 | 未通过，F01、02、05 | independent 为独立路径、127.0.0.1 端口 29561，日志三次同 UUID 45f96e71-01a0-11f2-848d-02b2566f1f1f。分轮运行不能单独证明并存、旧入口恢复及状态冲突防护。 |
| 04 | 未通过，F02、03 | 实际重算两份 cold.tar 的 SHA256，均与 cold.sha256 相符。database-only 与 Dev 指纹前缀为 828981ac7b87、3409954ba433。两组 restore、candidate 均为独立 bind 并退出 0。T/triggers.log 两组触发器拒绝 1644，Dev 证书验证成功，仅覆盖另行探测的 restore。 |
| 05 | 未通过，F01、03 | 既有 9 项离线回归均通过。测试中的切换后变化为指纹模拟，无实际候选写入。额外故障注入发现拒绝过晚和无效步骤证据被接受。 |
| 06 | Mac 限定证据 | T/prod.log、prod-update.log、prod-api.mjs 记录两套分端更新、整套回滚、Web、独立 API、管理员、匿名 401 及两条 Plan 互读。Python 回滚至 v84fc218ab2db，C# 至 vfc998e8b746e。对比适配副本，站点、私网与 Git 核验不同，同一源码重新构建。旧配置和权限主要由离线测试覆盖。交叉 ZIP 510 项、CRC 正常，未见候选私有文件名。未验证原生执行、跨提交部署或现场权限。 |
| 07 | 部分通过，F05 | 八入口 cn 和 official 选源、锁、帮助、语法及本地文件链接核验通过。国内源两份安装记录退出 0。官方源仅配置和锁检查，未认定全量联网安装。 |
| 08 | 独立复核完成，整体验证未通过 | 已核对正式源码、交付摘要、隔离副本差异、运行证据与容器状态，未在已知缺陷下重启源或回放写入。Win11 与方德 Debian 系的 ACL、文件共享、大小写、首启、重建和目标入口仍待 Human Owner 另批全新隔离环境实测。 |

## 独立命令与环境

Mac Darwin arm64、Node v22.19.0、仓库后端 Python 环境及 T/source 的 uv 锁定环境。未通过当前机器运行目标操作系统。以下从仓库根执行，T 为上述目录绝对路径。

- `git rev-parse HEAD`、`git status --short`、`git diff --check`、`shasum -a 256 -c "$T/handoff.sha256"`、`git check-ignore runtime/platform-world/dev/mysql/auto.cnf` 均为 0。按清单逐个 Node `--check`、Python 内存 compile、21 个 Markdown 文件本地路径检查均为 0，未验证全部远程站点。
- 将 PATH 前置 T/tools，PW006_TEST_DIR 和 TMPDIR 指向 T。`node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs}` 退出 0，38/38，无跳过。`platform-world/backend-python/.venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py` 退出 0，9/9。F01、03 的独立内存探针退出 0，输出如上，Docker 调用全模拟。
- cmp 确认 T/source 的 test_pw_production.py、conftest.py、mysql_compat.py 和 bootstrap_or_migrate_schema.py 与交付相符。在该副本后端以测试标志、回环端口 1、占位凭据、临时日志目录和离线 uv 执行 `uv run --frozen --no-sync --env-file .env.example python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q -m no_db`，退出 0，25/25，未连接数据库。
- 核对 dev、database-only、init-db、sources、verify_empty_mysql、rehearse_storage 裸入口均显示帮助。以 Python hashlib、zipfile 核对两份冷备及 ZIP，退出 0。ZIP SHA256 为 `b588ee07d8213941b02e311d1de9cb67f8644a45565104fb60c9e811edc51698`。
- 初次 Docker 模板不支持 contains，修订后沙箱拒绝 socket。经授权使用 `docker --context desktop-linux container inspect --format`，仅按 T/stopped 与 T/resources 核对过的 45 个明确容器名读取状态、退出码、挂载和发布端口，退出 0，45 个均 exited。未枚举或探测常驻库。

## 交接和资源

请 Development 保留本轮失败记录，按 F01–F05 补齐实现和隔离证据，重新提供快照。真实迁移、Win11 和方德实测、发布及最终验收均未获本轮授权。正式源码已整合，目标环境可用性尚未确认。

QA 回归随机目录由测试自行回收，未新建 Docker 资源。T/uv 和 T/uv-af869c846abc8c79.lock 随任务保留。Development 已停的 45 个容器及登记的 39 卷、22 网络、18 个任务镜像标签、T 内的备份、合成状态和隔离副本保留供返工及复核。T/disk.sparseimage 挂载于 T/case，未强制卸载。待终验、证据持久化且无依赖后，由资源责任方按清单定向回收并正常卸载，不能在挂载中递归清理。

## QA2 · 2026-12-27 · 同 r1 第二次交接

**结论为 `qa_failed`，退回 Development。** QA1 原先报告的换钥、样本、未知启动参数、步骤证据、版本和文档问题均已针对性处理。新增离线故障注入发现，缺失或错配的旧 Dev 私有状态仍可通过演练，旧 Dev 启动还可能先启动错误实例或移除当前应用。F06、F07 影响 AC02–05。两项均为实现问题，未因目标实机待验而推迟判定。

独立 Verification（pw_qa2）在 fresh context 读取项目契约、workflow、完整 bundle、两次清单、diff、源码和隔离证据。正式工作树 HEAD 仍为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`，源码已整合，未提交。T 同上，R 为 T/r2，仅为第二轮目录名。spec 摘要同 QA1，tasks SHA256 为 `b535db61f835f1e132b2aa3d52bcbd80f42de3c7a1b27054f89755be50a07590`，R/handoff.sha256 的 SHA256 为 `2149cdc3ad0ea55f732c091ddb7c9bffa1c4619f10f26fadf1aa8908c1a86c5c`。38 项全符，与首轮路径相同，10 份内容更新。T/before 的 90 项中，清单外未见内容变化。QA1 原文件摘要为 `3bdbebc4454408ef3cfccbd3a95a060a5e3c338bfbf39233567367ac4726d6cd`，保留原判定与证据。

### 返工项与复现

**F06 · AC04、05 · 演练可接受无法按旧 Dev 入口恢复的配置。** [rehearse_storage.py](../../deployment/python-typescript/rehearse_storage.py) 97–123、168–176、206–239 行未要求站点 ca.pem。仅比较 TLS 卷与 C# 卷的 CA，并检查运行配置的 UUID、数据库、账号和两键不相等。未确认站点 CA 与卷相同、两键可用、访问模式及连接配置对应 app.env。复制配置后，Python 登录和数据库指纹不消费这组 C# 状态。[dev.mjs](../../deployment/dev.mjs) 76–105 行及 R/legacy.sh 却依赖这些文件和条件。

- 在 T 内用 Python `-B` 内存探针，按例独立 `TemporaryDirectory` 复制 T/dev/archpw009-dev-e8488ba840，重定向 BASE。以该登记的 ID、原启动参数、网段、挂载、冷停状态及 restore/cs/runtime.json 构造 inspect、docker 返回值，固定 fingerprint 和 application_probe 为成功。运行真实 `rehearse(source,target,True)` 及 `False`，统计 start、tar 和目标 private。未接触 Docker 或改写原样本。
- 完整样本通过。仅删站点 ca.pem、仅改为错误内容，或分别将 Runtime 的 SigningKeyBase64、ConnectionString、AccessMode 改成单字符 x，以上每项预检及正式分支均返回成功。正式分支模拟源 start 2 次、tar 1 次，删除 CA 时目标 private/ca.pem 确实缺失。对照中错误 ServerUuid、错误 network、缺 ready、目标目录已存在分别拒绝，start 和 tar 均为 0。删除 JWT_SECRET_KEY 也通过前置检查，实际应用登录未在故障样本上执行。
- 修复须在创建目标、启动源与打包前验证旧入口实际需要的私有文件及跨文件身份、证书和密钥，在还原、候选和回退阶段确认这些条件仍成立。补齐独立负例和完整样本正例。缺失或不符时停止，保留原卷，从可信备份恢复并核对，禁止重新生成或用不完整备份宣告成功。

**F07 · AC02、03、05 · 旧 Dev 实际启动对象和应用配置缺乏前置核验。** [dev.mjs](../../deployment/dev.mjs) 39–53、70–105、125–164 行旧分支仅检查预期命名卷的项目标签和其中的 auto.cnf、mysql.ibd。没有确认现存 MySQL 容器实际挂载该卷、镜像、来源网络及卷占用，随后执行 `up --no-recreate mysql`。实际 UUID 与版本在启动后才检查。旧站点根目录也未经过链接检查。另见 [settings.py](../../backend-python/settings.py) 181 行，Python 必需 JWT_SECRET_KEY，启动器对 app.env 只检查库名与密码格式。

- 用 `node --input-type=module` 和 `vm.runInNewContext` 在内存执行该文件的 main，使用合成 r2legacy 的原状态和还原配置，参数为 `up python-ts`。替换进程调用、容器查询及文件写入，以首次 save 为截断点。提供正确原卷及独立的错误容器挂载、错误镜像、其他占卷者或不同网络时，相应查询均未发生，流程发出模拟 up。另令实际 SQL 返回不同 UUID，先 up 后报 Dev database UUID changed。只移除 app.env 的 JWT_SECRET_KEY、或模拟旧站点目录为链接时，均到达模拟 rm 与 save。缺 C# 运行配置的对照在 up 前停止。此为控制流验证，没有启动错误实例、写库或删除应用。
- 修复须在有副作用的启动或切换前核对原目录、原配置及目标应用必需项、实际容器和原卷、镜像、网络来源与独占性。错误目标、未知占用、缺失状态须保留原组合和登记。补测拒绝时无 up、rm、改写 pair 或新建空库，并证明正常旧站点仍可启动、换端和复读。核验仅使用本任务隔离资源。

### AC 复核

| AC | QA2 判断 | 独立核对的证据及边界 |
| --- | --- | --- |
| 01 | F04 已处理，限定入口通过 | 8.4.6、8.0.45、8.0.29 各 40 步至 e4122104c101 和 admin created，8.0.28、17、16 均单条完整链预检拒绝，维护容器退出 2。R/min.py 和 min.log 证明 8.0.17 合成登记模块列表投影成功、8.0.16 读及注册 503 且无 DML。仅代表该模块。完整链写前保护只覆盖维护助手。裸 Alembic 不经过助手，已有库含 da6c32f8a701 需另批并由 DBA 在 DDL 前核验至少 8.0.29。 |
| 02 | F01 原换钥问题关闭，F07 待修 | R/py.log 和 cs.log 各一次 40 步和管理员引导、一次不同键的 Plan 写入，各五次匿名拒绝、登录成功和同键回读。核对 R/run.sh、cross.mjs 的角色、remark、new、+08:00 及缺钥拒绝、换端、重启、重建。R/legacy.log 与 negative.log 两键摘要各 6 次均一致，缺配置拒绝为 1，原应用仍可登录。 |
| 03 | F02 并存证据已补，F07 待修 | R/coexist 三个健康实例，两个 Dev 无发布端口，独立库仅 127.0.0.1 的 29615，UUID 与挂载各异。首轮 independent 三次同 UUID，脚本未变。原卷 pw531a2470d6b8db 和旧入口恢复、换端成功。 |
| 04 | F02 正例已补，F06 待修 | 实际重算 18fcccc294、e8488ba840 两份 cold.tar 摘要前缀 ae0e1e7eb6df、366148c8825a，均匹配。private 与合成源逐文件相同，旧 Dev 站点、两套恢复卷 CA 和 C# 配置一致。两组日志均有源、还原、候选、原挂载四次同时间的管理员与 PW009-COLD 验证，指纹涵盖表、索引、计数、校验值、授权及触发器定义者。两份 restore 另测触发拒绝 1644，Dev 证书验证成功。候选只读，双后端实测在原挂载。 |
| 05 | F03 原问题关闭，F06、F07 未过 | 15 项离线回归含失败及重复步骤、未知参数、错误登记、占用、空间、权限、中断、还原失败和模拟新增写入，均通过。新增探针发现上述遗漏。未真实填盘或在候选提交写入。 |
| 06 | 沿用同快照的 Mac 限定证据 | 复核 prod-update.log 两组合更新及回滚后双向读取 200，目标版本分别 v84fc218ab2db、vfc998e8b746e。交叉 ZIP 同 QA1 摘要，510 项，CRC 和私有文件名筛查通过。仅为适配副本同源码重建，未证实原生运行、跨提交更新或现场权限。 |
| 07 | F05 已处理 | 两语安装与部署说明已统一 Node 要求、旧卷核验及仅启动原容器的步骤。八入口选源和锁回归通过，国内安装记录均为 0，官方源只核对配置与锁。 |
| 08 | 已独立复核，整体未通过 | 三份隔离副本的 dev.mjs、storage.mjs、database-only.mjs 与正式版一致，Dev 模板仅指定任务 IPAM。未重放 Development 脚本或重复写入。Win11、方德 Linux 的 ACL、共享与大小写、首启、重建持久性及各适用入口仍待 Human Owner 另批全新隔离环境实测。 |

### QA2 命令、交接和资源

- Darwin arm64、Node v22.19.0。根目录执行 `git rev-parse HEAD`、`git status --short`、`git diff --check`、`shasum -a 256 -c "$R/handoff.sha256"`、`git check-ignore runtime/platform-world/dev/mysql/auto.cnf`，均退出 0。Python 内存检查清单、7 个 Node 语法、6 个 Python compile、21 个 Markdown 本地文件路径、冷备和 ZIP 均为 0。未逐项访问外部站点。
- PATH 前置 T/tools，TMPDIR 和 PW006_TEST_DIR 指向 T。根目录执行 `node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs}` 退出 0，38/38，无跳过。后端 .venv 的 Python 执行 `-B platform-world/deployment/python-typescript/test_rehearse_storage.py` 退出 0，15/15。QA1 所列六个裸入口均只显示帮助，退出 0。两组额外内存探针本身退出 0，接受与拒绝结果见 F06、F07。
- cmp 复核 QA1 所列四个后端文件，在 T/source 的后端目录用离线 uv、TESTING=True、回环端口 1、合成占位和 T 日志执行 `uv run --frozen --no-sync --env-file .env.example python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q -m no_db` 退出 0，25/25。
- 沙箱首次只读 inspect 因 socket 权限失败。获执行权限后逐名限定 R/stopped 中已核对的 64 个任务容器，`docker --context desktop-linux container inspect --format` 退出 0，64 个均 exited。新旧源和恢复容器挂载符合正例，MySQL 均退出 0。三组预期拒绝的维护容器退出 2，首轮临时 Prod 转发容器退出 137，不推定其正常关闭。未访问常驻 database-only、Win11 或其他项目。

Development 请保留两轮记录，按同 r1 返工后提供新快照，交新 fresh-context Verification。暂不能确认目标环境可用性。无 Human Owner 最终验收、目标实机、发布或真实迁移许可。

QA2 临时探针与回归随机目录已自清，未创建 Docker 资源。两轮 Development 登记的 64 个已停容器、卷、网络和镜像标签及 T 下工具缓存、证据、合成源、备份和隔离副本继续保留供返工复核。T/disk.sparseimage 仍挂载在 T/case。待终验、证据持久化和无依赖后由资源责任方逐项定向清退，正常卸载后再清理镜像文件。未强制卸载或全局清理。

## QA3 · 2026-12-27 · 同 r1 第三次交接

**结论为 `qa_failed`，退回 Development。** F06 的站点证书、C# 身份及密钥检查和 F07 的旧挂载、容器、网络与 JWT 等已补，原负例通过。应用配置预检仍漏掉必填项与类型错误。新 Dev 的 bind 路径也能接受错误的 CA 和来源。两类问题均能在不启动数据库的条件下复现，影响 AC02–05。

独立 Verification（pw_qa3）从 fresh context 核对契约、workflow、完整三文件、实现、差异及隔离记录。正式工作树 HEAD 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`，已整合未提交。T、R 同前，S 为 T/r3。spec 摘要不变，tasks 和 S/handoff.sha256 的 SHA256 分别为 `04d13ac3845685f2f50eebe8170c1023beb98981dc786fb03595067989575802`、`31d4d7c2e926f767d2f78c2aa767ce1968e239d5bb25cb0a2d67760b47133d3b`。38 项全符，与 R 同路径，7 项变化与交接吻合。T/before 的 90 份基线中未见交付范围外变化。QA2 原 checklist 摘要为 `57b5c51f76a5843f77ddbddd6e01b0f54f3eb371596d1d646d8e8019a909204c`。保留 QA1、QA2 结论及其证据。

### 返工与复验条件

**F08 · AC02–05 · Python 应用配置错误仍会先启动源库或移除应用。** [settings.py](../../backend-python/settings.py) 210 行的 API_V1_PREFIX 是 15 个必填字段之一。[路由注册](../../backend-python/core/registrar.py) 72 行使用该值，Dev 前端及 [演练探针](../../deployment/python-typescript/verify_empty_mysql.py) 固定使用 /api/v1。闭环还依赖已提供字段能通过 Settings 类型与取值检查。[dev.mjs](../../deployment/dev.mjs) 120–134、193–216 行和 [rehearse_storage.py](../../deployment/python-typescript/rehearse_storage.py) 150–171、252–274 行手工列举条件时漏掉该前缀。两份自动化测试的合成正例本身就没有 API_V1_PREFIX。

- 仓库后端 Python `-B` 在内存加载实际 Settings 类，跳过最后的全局实例化，清空继承环境并指定 `_env_file=None`。以 T/case/r2legacy 的合成 app.env 解析成功，前缀为 /api/v1。只移除 API_V1_PREFIX，报 missing。分别将 BACKEND_WORKERS 或 LOG_MAX_BYTES 改为 bad，均报 int_parsing。路由改成 /other 可以通过类型校验，却与前端和探针路径不符。
- `node --input-type=module` 用 dev.test.mjs 的旧站点模型和 vm.runInNewContext 执行 dev.mjs 的 main，模拟容器查询、同 UUID 和版本、构建已就绪，在 save 截断。补正确前缀的对照、缺前缀、/other、BACKEND_WORKERS=bad 四项均依次到达 config、start、rm、save pair。缺 JWT 或错误数据卷分别在任何 Compose 操作前拒绝。没有真实移除应用或写文件。
- Python `-B` 使用 test_rehearse_storage.py 的 RecoveryGuards 暂存夹具，Docker、指纹全模拟，应用探针位置调用上述真实 Settings 并比较路由。对照正式分支 start 2 次、tar 1 次。缺前缀、/other、错误 worker 值的 preflight 均正常返回，执行分支已创建目标且 start 1 次，到探针阶段才拒绝，tar 0 次。缺 JWT 时两入口均在创建目标和启动前拒绝。/other 为路径对照，未发送真实 HTTP。
- 请对齐实际生效配置，包括引号、环境覆盖、完整必填集合、已提供字段的类型和校验器、固定 API 路径。优先直接用受控的项目 Settings 离线校验或做等效契约对照，避免继续靠不完整的正例验证。至少覆盖逐项缺失、非法值及正常模板。故障必须在演练建目标和启动源前、Dev 启动和删除应用及改写 pair 前退出，保留原服务、原卷和证据。错误仅输出脱敏字段及类别。先恢复可信原配置，再复核登录、权限和样本。

**F09 · AC02、05 · 新 Dev 对已登记 bind 的核验弱于旧入口。** [dev.mjs](../../deployment/dev.mjs) 133–136 行对新站点仅检查 CA 文本包含 BEGIN CERTIFICATE 和 TLS 标签。旧站点才比较证书、TLS 挂载和网络。新站点在 182–199 行执行 [storage.mjs](../../deployment/storage.mjs) 的 bind 和 validateMount，后者 80–89 行仅要求项目、镜像及某个数据挂载匹配。215–225 行会移除现有组合、保存 pair 并覆写原 C# 私有配置及 CA。[C# 启动](../../backend-csharp/Configuration/RuntimeStartup.cs) 42 行读取该 CA，[数据库连接](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 67–68 行采用 VerifyFull。

- 在 Node vm 中只读加载 T/case/r2py 的合成站点配置，执行实际 main、bind、validateMount、runtime。文件写入、Docker、目录与容器内探针全部模拟。指定 up csharp-js，每例独立变更一项。把 ca.pem 换成带 PEM 首尾的无效文本、把 identity.txt 中原 CIDR 换为 10.246.200.0/24、让已存在实例多发布 3306、移除其实际 TLS 挂载，均能到达首次 up。模拟后续 SQL 正常返回时，四项与完整对照均依次到达 save storage.json、rm、save pair、create、写私有卷、up。无效 CA 原文确实进入写卷输入。错误镜像 ID 对照只到 config 即拒绝。模拟结果只证明控制流和提交的写入参数，未声称错误实例真能健康启动。
- 新 Dev 在有副作用的 up 或切换前也需核对实际容器、挂载、网络和账号来源、端口及 TLS 状态。核对站点 CA 与实际证书链、主机名、密钥的一致性。保留正常首建及获准重建路径。用错误 CA、来源、挂载及端口对照，证明拒绝时不启动错库、不删应用、不覆盖登记或私有卷。保留原组合，按授权恢复可信证书、网络和登记后复验两个方向的切换。

### AC 核对

| AC | QA3 结果 | 证据及限制 |
| --- | --- | --- |
| 01 | 限定入口通过 | 核对策略、Python 守卫和六套步骤。8.4.6、8.0.45、8.0.29 均 40 步至 e4122104c101 且 admin created。8.0.28、17、16 的 amd64 模拟均单条 preflight 拒绝，日志退出 2。R/min.py、min.log 记录 .17 登记模块读取投影成功、.16 读和注册 503 且无 DML。全链保护限空库助手，已有库含 da6c32f8a701 须另批并先核对 8.0.29 下限。 |
| 02 | 正例通过，F08、09 未过 | R/py、cs 两组各一次 40 步与管理员引导、不同键互读和重建。S/py-final、cs-final 均复读 200。S/final.log 的旧卷 C# → Python → C# 三次 401、登录及原 Plan 200，R/legacy.mjs 对照角色、字段、完整时间和两份密钥。最终轮未重做空库写入。 |
| 03 | 并存及重建通过，旧 Dev 受 F08 影响 | R/coexist 三个健康实例的 UUID、bind 不同。两个 Dev 无宿主端口，独立库仅 127.0.0.1:29615。首轮 independent 三次同 UUID。旧卷启动正例见 AC02。 |
| 04 | 冷迁移正例通过，F08 未过 | 独立库与 Dev 的 bind4 冷备摘要前缀 6cb2b875f32e10c1、e1b04219a20d4eee。四份 bind3/4 的 cold.tar 摘要及 private 逐文件核对相符。Dev 两阶段 CA、C# 配置一致。两份 S/*-4.log 各四次相同登录与样本时间、指纹与 R 一致，结构、索引、计数、授权、触发器和时区检查见脚本。触发拒绝 1644 沿用 R/triggers.log。独立库 bind3 仅还原，日志混行中止。新增环境条件后只对 bind5 做最终预检，未生成目标。 |
| 05 | 部分通过，F08、09 未过 | 17 个恢复测试与 Node 旧站点负例均通过，含路径、权限、空间、中断、错误目标及模拟新增写入。未在候选真实写入或填满磁盘。额外故障的退出点及恢复条件见上。 |
| 06 | 沿用 Mac 限定证据 | 外部库适配副本两端分端更新与回滚分别至 v84fc218ab2db、vfc998e8b746e，日志有双向读取 200。交叉 ZIP 与 QA1 摘要一致，510 项 CRC 正常，筛查未见所列私有配置、证书与密钥文件名。未做跨提交更新或原生运行。 |
| 07 | 静态和离线回归通过 | 八入口选源、锁、帮助、链接及自动化通过，国内安装记录均为 0。官方源仅核对配置及锁，未全量联网重装。 |
| 08 | 独立复核完成，整体失败 | 三份 r2 站点的 dev.mjs、storage.mjs、database-only.mjs 均与正式工作树相符。Mac 模拟不代表 Win11、方德 Debian 系的 ACL、共享、大小写、首启、重建持久性及目标入口，这些仍待 Human Owner 在另批的新隔离环境核验。 |

### QA3 命令、交接与资源

- Darwin arm64、Node v22.19.0。仓库根 `git rev-parse HEAD`、`git status --short`、`git diff --check`、`git check-ignore runtime/platform-world/dev/mysql/auto.cnf`、`shasum -a 256 -c "$S/handoff.sha256"` 均退出 0。Python 内存复核基线、7 个 Node --check、6 个 Python compile、21 份 Markdown 及 bundle 本地路径、冷备、ZIP 和三站点副本退出 0。六个裸入口只显示帮助。未访问外部链接。
- PATH 前置 T/tools，TMPDIR 和 PW006_TEST_DIR 指向 T。`node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs}` 退出 0，39/39。`platform-world/backend-python/.venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py` 退出 0，17/17。cmp 核对 QA2 所列后端文件和 settings.py，T/source 后端无 .env，清空继承环境后使用离线 uv、TESTING=True、127.0.0.1 端口 1、合成占位与 T 日志，执行 `uv run --frozen --no-sync --env-file .env.example python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q -m no_db` 退出 0，25/25。额外内存探针退出 0，具体被测行为见 F08、09。
- S/stopped 记录 71 个不同任务容器均 exited。首次只读 inspect 因 socket 权限退出 1。获执行权限后仅对 S/resources 中本轮新增的 7 个明确名称执行 `docker --context desktop-linux container inspect --format`，退出 0。均 exited 0，均为数据 bind，Dev 另有 TLS bind。前两轮其余容器本轮未重查。没有重放 Development 脚本、访问常驻 database-only、Win11 或其他项目。

请 Development 按 F08、09 统一核对后重新交接同一 r1。当前未确认目标环境可用性，尚未进入 Human Owner 最终验收，真实迁移与发布仍须另批。

QA3 离线测试随机目录已自清，未创建或启停 Docker 资源。T 下三轮隔离副本、合成样本、失败现场、证据、冷备、工具缓存和已登记容器、卷、网络及镜像保留供返工和复核。T/case 仍挂载。待终验、必要证据持久化且无依赖后由资源责任方定向回收，正常卸载后再清理稀疏镜像，禁止强制卸载和全局清理。

## QA4 · 2026-12-27 · 同 r1 第四次交接

**结论为 `qa_failed`，退回 Development。** F08、F09 原故障已得到针对性处理。独立复测发现独立库与新旧 Dev 的部分命令仍可能选错项目，独立库启动及重建也未充分核对原实例。此次未对任何真实或隔离实例发出故障操作。以下新增问题均通过离线模拟复现。

独立 Verification（pw_qa4）以 fresh context 核对项目契约、workflow、完整任务三文件、正式工作树、diff、交付清单及隔离证据。正式源码已整合未提交，HEAD 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。T 如前，U 为 T/r4。U/handoff.sha256 自身 SHA256 为 `411eee964a7bb88de86c04f0277eb1f91818b8c7260c1dbf7346dc157dd2818f`，39 项全符。相对第三轮更新 10 项，新增 validate_settings.py。T/before 的 90 项中清单外未见内容变化。spec 摘要同 QA1，tasks 和更新前 checklist 的 SHA256 分别为 `1693a05720e47d34dda1b7bfb3fe2380f3656828328503cbf9fc28ce33aa5c4e`、`84daace043d7b893034f617cc6556a3653ae987e056c950559bedcf2e8846d02`。前 3 轮失败记录保留。

### 退回项及复验条件

**F10 · AC02、03、05 · stop、status 与 logs 可能选错项目。** [database-only.mjs](../../deployment/database-only.mjs) 31–39 行按 db.env 中项目名格式直接执行 stop 或 ps，读取 storage.json 在其后。[dev.mjs](../../deployment/dev.mjs) 124–145、202–203 行也仅从 db.env 派生项目名，核验 identity.txt、ready、挂载和容器的分支只对启动类命令生效。两个入口都使用 pw 加 12 位十六进制再加 db 的项目名，格式正确不能证明资源归属。

- 仓库根 `node --input-type=module` 使用 vm.runInNewContext 执行两份入口的 main。只读 T/case 已登记站点，截获 Docker、Compose 和写入。独立库 r2py 原项目为 pw2688f26a7435db。仅在内存把 db.env 的 COMPOSE_PROJECT_NAME 改为同站 Dev 的 pwdf7542809697db，stop、status 分别发出该 Dev 项目的 compose -p … stop、ps。模拟缺 storage.json 也照常发出。项目错配时 up 与 rebuild 正确拒绝。
- 新 Dev r2py 和旧 Dev r2legacy 原先分别选 pwdf7542809697db 与 pw531a2470d6b8db。仅在内存替换 db.env 为同任务另一合成站点 r2cs 的 db.env，两个入口均对 pwe2a9c535a04bdb 发出 stop、ps 和 logs --tail 50 backend frontend，均未读本地 identity.txt、ready 或 storage.json。相同错配下 up、switch、rebuild 均在身份核对处拒绝。三类已有站点的 create 均拒绝。仅确认了提交的命令及目标，没有实际停服或读取另一站点日志。
- 请在控制或查询前按对应布局交叉核对本地登记和原对象归属。缺失、错配、链接或身份不明时不得对其他项目发出命令。保留可确认归属时的正常停机和诊断能力，包括故障与未完成首装的安全处理。用同任务多项目分别验证正确、错配与缺失输入，确认拒绝前未发错项目命令，原服务状态和文件不变。恢复可信原登记后再核对正常启停及日志。

**F11 · AC03、05 · 独立库可在原对象错配时继续 up 或强制重建。** [database-only.mjs](../../deployment/database-only.mjs) 29–47 行和 [storage.mjs](../../deployment/storage.mjs) 35–57、80–89 行核对镜像、登记网络和一个数据挂载，但没有确认容器实际连接该网络、唯一数据挂载、入口、回环端口及原配置一致。查询使用容器自己的凭据，最后打印的端口来自 db.env。私有 db.env 与 storage.json 也未拒绝文件链接。

- 同一 Node vm 使用 r2py 合成独立库原登记及实际 bind、validateMount 函数。模拟正确的镜像、网络对象、UUID 探针与成功的版本和时区查询，逐项改变输入。将 db.env 的端口从 29615 改为 29699，容器绑定保留 127.0.0.1 的 29615。up 发出 --no-recreate，随后调用 save 并报告 29699。仅改为不同的 64 位 root 密码也会走到 save，而 rebuild 发出 --force-recreate。后者在发出命令处截断，没有模拟新容器登录成功。
- 分别令实际 NetworkID 不符、实际 HostIp 为 0.0.0.0、Entrypoint 不同、另有覆盖 /var/lib/mysql/mysql 的嵌套读写挂载，或将 db.env、storage.json 分别模拟成指向外部的链接。每例 up 均发出启动并抵达保存登记，rebuild 均抵达强制重建。对照中仅替换主挂载源或移除 storage.json 时，两条命令均在 up 前拒绝。模拟只证明控制流，未实际发布端口、换凭据或覆盖挂载。
- 请在有副作用的操作前确认私有文件、配置、原对象及实际挂载和网络端口。分清正常授权的重建和状态错配，保留显式端口配置能力。启动后核对实际绑定再报告，故障不得强制替换、写回错误登记或声称可用。同步验证共享 storage.json 在 Dev 的链接边界。恢复可信配置与原对象后，复核并存、重启和重建后的实际端口、UUID、样本及未重复初始化。

### AC 复核

| AC | QA4 判断 | 独立核对的证据和限制 |
| --- | --- | --- |
| 01 | 限定入口通过 | 核对策略、版本守卫、六份步骤及日志。8.4.6、8.0.45、8.0.29 各 40 步至 e4122104c101 且 admin created。8.0.28、17、16 为 amd64 模拟，单条预检拒绝，退出 2。R/min.log 记录 .17 合成模块投影读取成功、.16 读及注册 503 且无 DML。全链保护限空库助手，已有库含 da6c32f8a701 的升级须另批并先核对 8.0.29 下限。 |
| 02 | F08、09 原负例通过，F10 未过 | U 两份 negative.log 共 12 次拒绝，均为退出 1，前后容器 ID、启动时间、站点和 C# 文件摘要不变。U/create.log 首启 Python 40 步一次引导，PW009-NEW-PY 换至 C# 仍为 new、2026-12-27T11:42:10.014325+08:00。U/py、cs、legacy 三组各三次 401、登录和原键 200。C# 首启、反向写读和重建沿用 R 的正例。 |
| 03 | 正例成立，F10、11 未过 | R/coexist 三个健康实例有独立 UUID 与 bind，仅独立库发布回环 29615。T/independent.log 三次同 UUID 45f96e71-01a0-11f2-848d-02b2566f1f1f。旧卷本轮 C# → Python → C# 登录及 PW009-COLD 成功。 |
| 04 | 合成只读演练通过 | 两个 bind6 冷备实算 SHA256 前缀为 116c533ba6d63466、44d4021fe90302cb，private 与源逐文件一致。Dev 两副本的 CA 和 C# 配置一致。两份 U/*-6.log 均有源、独立恢复、候选、回退四次相同登录及样本时间，指纹同 R。核对结构、索引、计数、校验值、授权、触发器与时间逻辑。触发拒绝 1644 沿用 R 记录。最后调整引号解析后仅执行 bind7 预检，两个目标均不存在。未开放候选写入。 |
| 05 | 原回归通过，F10、11 未过 | 19 项恢复测试含真实 Settings 必填字段、覆盖、非法值、路径、权限、空间、中断、恢复失败和模拟新增写入。额外将 Dev 双布局测试在内存分别切为 up、switch、rebuild，六组原故障均在启动和写入前拒绝。未真实填盘、损坏实例或在候选写入。 |
| 06 | Mac 限定证据 | T/prod-update.log 两套分端更新和回滚至 v84fc218ab2db、vfc998e8b746e，两端交叉读 200。交叉 ZIP 摘要与 QA1 相同，510 项 CRC 正常，私有文件名筛查未命中。沿用 Mac 适配副本同源码重建，未核验原生执行和跨提交部署。 |
| 07 | 静态及自动化回归通过 | 八入口选源、锁、帮助和双语本地链接已核对。国内源两份安装记录均为 0。官方源只验证选择及锁，未全量联网重装。 |
| 08 | 已独立复核，整体失败 | 四份任务站点的 dev.mjs、storage.mjs、database-only.mjs、validate_settings.py 均与正式交付相同。Win11 与方德 Debian 系的 ACL、文件共享、大小写、首启、重建持久性及适用入口仍待 Human Owner 在另获准的新隔离环境核验。 |

### QA4 命令、交接和资源

- Darwin arm64、Node v22.19.0。根目录 `git rev-parse HEAD`、`git status --short`、`git diff --check`、`git check-ignore runtime/platform-world/dev/mysql/auto.cnf`、`shasum -a 256 -c "$U/handoff.sha256"` 均退出 0。两份 bind6 中 `shasum -a 256 -c cold.sha256` 均退出 0。Python 内存核对基线、7 个 Node --check、7 个 Python compile、21 份 Markdown 与 bundle 本地路径、冷备私有文件、ZIP、四组副本退出 0。七个入口无参数均仅显示帮助。未逐一访问远程链接。
- PATH 前置 T/tools，TMPDIR 与 PW006_TEST_DIR 指向 T。根目录 `node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs}` 退出 0，40/40，未跳过。`platform-world/backend-python/.venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py` 退出 0，19/19。cmp 确认 T/source 后端 settings.py 及 QA1 四文件一致，无 .env。清空继承环境，离线 uv、TESTING=True、回环端口 1、合成占位和 T 日志，执行 `uv run --frozen --no-sync --env-file .env.example python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q -m no_db` 退出 0，25/25。新增内存探针退出 0，观察到的错误命令见 F10、11。
- U/stopped 记录 78 个不同任务容器均 exited。首次只读 inspect 因 socket 权限退出 1，获执行权限后仅对 U/resources 新增 7 个明确名称执行 `docker --context desktop-linux container inspect --format`，退出 0，均 exited 0。五个 MySQL 均为数据 bind 且无发布端口，新应用仅回环 29643、29644。未重查其他容器，未重放开发脚本，未访问现有 database-only、Win11 或其他项目。

请 Development 在 r1 内一并处理 F10、F11，保留历次结论，重新提供交接清单与隔离回归证据，交新的 fresh-context Verification。正式源码已整合，目标环境可用性未确认。本轮未进入 Human Owner 最终验收，不授权真实迁移、发布或目标机操作。

QA4 离线测试随机目录已自清，未创建、启停或清退 Docker 资源。T 下隔离站点、合成样本、工具缓存、冷备、失败现场、证据与登记的容器、卷、网络和镜像继续保留供返工及复核。T/disk.sparseimage 仍挂载于 T/case。终验、证据持久化且无依赖后，由资源责任方按登记逐项回收，正常卸载后再清理稀疏镜像。未强制卸载或全局清理。

## QA5 · 2026-12-27 · 同 r1 第五次交接

**第一阶段 Mac 隔离验证结论为 `qa_passed`。** F10、F11 的原故障已关闭，F01–F09 的适用回归与实测记录未见新增阻塞。保留 QA1–QA4 当时的失败结论。交 Human Owner 决定最终验收。Win11 和方德 Linux 实机仍待另批新隔离环境，目标机可用性未确认。现有 database-only、Win11 数据库和其他项目未访问。本轮未授权真实迁移、发布或部署。

独立 Verification（pw_qa5）从 fresh context 读取契约、workflow、完整三文件、实现、diff 与隔离证据。正式工作树已整合未提交，HEAD 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。T 同前，V 指 T/r5。V/handoff.sha256 自身 SHA256 为 `f62f1d9f5e09f0910959beeb4dcdb308fb050ed13db96d7a14091ece39b3ece9`，39 项匹配。相对 QA4 仅 database-only.mjs、dev.mjs、dev.test.mjs、storage.mjs 和 storage 双语两份变化。T/before 的 90 项中清单外未见变化。spec 摘要同 QA1，tasks 和更新前 checklist 的 SHA256 分别为 `85db65d3562d454c68b7e66d1e2974eaf04e4d71c9511f2acf3730c5383dacbc`、`1a1d23f8d9ec32111357441c7701d173e6e16b9f94e05f81370a280397412e21`。本轮只写 checklist。

### F10、F11 独立复验

- **F10 关闭。** [Dev](../../deployment/dev.mjs) 28–101、143–166 行与[独立库](../../deployment/database-only.mjs) 14–70 行先核验本地登记和实际对象，[控制操作](../../deployment/storage.mjs) 44–67 行按已验 ID 停机或取日志。用 Node vm 和 dev.test.mjs 合成模型执行真实 Dev main 与 control，替换进程、文件及容器查询。两个布局 × 三个命令 × 十种状态共 60 例。正常和健康异常的 stop 均按前端、后端、MySQL 的 ID 顺序执行，logs 只取两应用 ID，status 仅列三者。错误应用镜像、额外成员、错服务或项目标签、缺 ready 或 identity、错 CIDR 或 UUID 均无控制和输出。此组模拟 storage 登记，文件链接及真实站点拒绝另见下方。
- **F11 关闭。** [独立库](../../deployment/database-only.mjs) 71–97 行与[存储核验](../../deployment/storage.mjs) 69–133 行在启动和重建前比对登记、原实例与模型，启动后核对实际端口、版本、时区和 UUID。另用 Node vm 执行实际 main、privateText、registration、bind、validateMount、control，模拟文件元数据、Docker 查询和 UUID 探针，拦截 save 与控制。四命令 × 十五种状态共 60 例。正常 up 只 start、rebuild 才强制重建，已有登记未改写。错网络、UUID、挂载、命令、密码、绑定地址、端口或项目，以及 db.env 链接和 storage.json 硬链接均无启动、控制或保存。pending、同路径其他登记及模型端口冲突阻止启动和重建，归属明确时仍能停机和查状态。未实际替换挂载或对外开放端口。
- 核对 V/negative.py、negative-final.log 和 cycle、final、clean 日志。Development 实际注入 Dev 60 例、独立库 24 例，全部退出 1，无标准输出。按组复位后私有文件摘要及四项目容器 ID、状态、启动时间不变。恢复可信文件后两套 Dev 均可诊断、登录、读原样本并停止。独立库重建前后样本与身份见 AC03。故障恢复沿用[原登记和备份核对步骤](../../deployment/storage.zh-CN.md#现有站点的控制与恢复)，不猜项目名、不补建未知实例。

### 验收审计

| AC | QA5 结果 | 证据与边界 |
| --- | --- | --- |
| 01 | 限定入口通过 | 复核策略、版本守卫和六份步骤。8.4.6、8.0.45、8.0.29 各 40 步至 e4122104c101，admin created。8.0.28、17、16 为 amd64 模拟，均单条 preflight 拒绝、退出 2。R/min.py 与 min.log 证明 .17 登记模块投影读取成功，.16 读与注册 503 且无 DML。此下限仅有代表模块实证。完整链保护限空库助手，裸 Alembic 不经过助手，已有库涉及 da6c32f8a701 须另批并在 DDL 前核对 8.0.29。 |
| 02 | Mac 合成样本通过 | 核对 R/py、cs 两组合首启各引导一次、PW009-PY 和 PW009-CS 反向读写、停启和重建。U/create、py、cs、legacy 的首启与双向切换及 V/cycle、final 复读涵盖匿名 401、admin 登录及同键 200、角色、备注、new 和 +08:00。旧卷两把密钥摘要保留。第五轮复用站点，未重新首装两套 Dev。 |
| 03 | Mac 合成样本通过 | R/coexist 三个健康实例的挂载和 UUID 分离。V/cycle 与 final 的独立库在回环 29615，重启仍为 0903702e2708，重建为 0c9f8ba55715。三次读到 UUID 9e6b0c77-01a2-11f2-9da4-eafcc19cc033 和单行 PW009-DB、9、2026-12-27 11:52:15。两套 Dev 不发布数据库端口。V/clean 新建 29655 再启动仍为 4165c9be-01a9-11f2-89dd-62f92fe6eac1。旧 Dev 原卷仍能启动，旧独立卷回退见 AC04。 |
| 04 | 只读演练通过 | 独立库、Dev 的 bind6 冷备摘要前缀分别为 116c533ba6d63466、44d4021fe90302cb，private 与源逐文件一致，Dev 两副本证书和 C# 配置一致。U 两份 *-6.log 各四次相同应用登录和样本时间，含独立恢复、候选及原挂载回退。复核指纹覆盖结构、索引、行数、校验值、授权、定义者及时间。触发拒绝 1644 来自 R 的两份独立恢复探针。最后调整引号解析后为 bind7 预检。候选未开放业务写入。 |
| 05 | 通过，含模拟 | 19 项恢复回归、F10 和 F11 负例及各轮证据覆盖路径、权限、空间、占用、错误目标、迁移中断、恢复失败和新增写入隔离。失败保留源和备份，换全新目标复验。结果未知或目标已写先隔离并按键、时间、日志对账，另批恢复。未真实填盘、破坏实例或向候选写入。 |
| 06 | Mac 限定通过 | T/prod-update.log 两套外库组合分端更新、整套回滚至 v84fc218ab2db 与 vfc998e8b746e，Web、独立 API、登录、跨端 Plan 读取 200。旧配置与权限结合离线测试。交叉 ZIP 与 QA1 摘要相同，510 项 CRC 正常，私有文件名筛查未命中。适配副本同源码重建，未证实跨提交升级、原生执行或现场权限。 |
| 07 | 静态及回归通过 | 八入口选源、锁、帮助、双语本地文件链接及自动化通过。两份国内源安装退出记录为 0，官方源仅检查选择与锁。未全量联网重装或逐项访问外链。 |
| 08 | 独立 QA 完成，实机待验 | r2py、r2legacy、r2cs、r5db 的三个运行脚本均与正式版一致。隔离副本使用任务 IPAM 和端口。各轮实测分列，本轮未重放迁移或写入。Win11、方德 Debian 系的 ACL、共享、大小写、首启、重建持久性和各适用入口待 Human Owner 另批全新隔离环境实测。 |

### QA5 命令、交接和资源

- Darwin arm64、Node v22.19.0。仓库根 `git rev-parse HEAD`、`git status --short`、`git diff --check`、`git check-ignore runtime/platform-world/dev/mysql/auto.cnf`、`shasum -a 256 -c "$V/handoff.sha256"` 和两个 bind6 目录内 `shasum -a 256 -c cold.sha256` 均退出 0。两清单 diff 退出 1 表示上述六项变化。Python 内存复核基线、7 个 Node --check、7 个 Python compile、21 份 Markdown 和 bundle 本地路径、隔离副本、私有快照、步骤及 ZIP 退出 0。七个裸入口均显示帮助。
- PATH 前置 T/tools，TMPDIR、PW006_TEST_DIR 指向 T。根目录 `node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs}` 退出 0，41/41，无跳过。`platform-world/backend-python/.venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py` 退出 0，19/19。上述两次 `node --input-type=module` 内存复验各退出 0。cmp 核对 QA4 所列五个后端文件一致。T/source 后端无 .env，清空继承环境、离线 uv、TESTING=True、127.0.0.1 端口 1、合成占位和 T 日志，执行 `uv run --frozen --no-sync --env-file .env.example python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q -m no_db` 退出 0，25/25。
- V/stopped 记录 79 个不同任务容器均 exited。首次只读 inspect 因沙箱 socket 权限失败，获执行权限后按 V 日志仅对 pw917f2ebd67d9db、pw2688f26a7435db、pwdf7542809697db、pw531a2470d6b8db 的四个 -mysql 容器执行 `docker --context desktop-linux container inspect --format`，退出 0。四个均 exited 0，两个独立库为 bind 且仅回环，新旧 Dev 分别为 bind 和 volume，均无数据库发布端口。未重查其余容器。

Mac 默认不区分大小写的工作区不能直接用于新 bind，须使用满足条件的文件系统。日常控制依赖可信登记、原容器及独占运维，无法排除绕过入口的并发替换。待 Human Owner 最终验收，真实迁移仍须在第一阶段终验后另行明确批准。

QA5 离线回归随机目录已自清，未创建、启停或清退 Docker 资源。T 的日志、工具缓存、合成站点、冷备、失败现场和已登记容器、卷、网络及镜像保留供验收复核。T/disk.sparseimage 仍挂载于 T/case。终验、证据持久化并确认无依赖后，由资源责任方按清单定向回收，正常卸载后再清理镜像文件。未强制卸载或全局清理。

## Human Owner 最终验收 · ARCH-PW-009 r1 第一阶段

Human Owner 原文

> 验收 ARCH-PW-009 r1 第一阶段。把这次产生的临时容器、卷、网络和镜像都清理干净，现有的 database-only 和其他项目不要动。真实数据库迁移暂不执行。

第一阶段状态为 `owner_accepted`。QA5 的 `qa_passed` 及其 Mac 隔离验证范围保持不变。Win11、方德 Linux 实机仍待验，真实数据库迁移暂不执行，后续须另批。

协调方按登记核对归属，定向清理本任务产生的临时容器、卷、网络及专属镜像和标签，保护现有 database-only 和其他项目。此处仅登记验收决定和清理授权，实际清理结果由协调方另行核对报告。此次登记无临时资源。
