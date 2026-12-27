Task ID: ARCH-PW-010
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-010 r2 QA2 fixes → fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# Development

2026-12-27 按 [r1 批准记录](spec.md) 接手。HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377。保留工作树既有改动，实施前入口快照见 T/coordination/before，T 为仓库下的 .local/ARCH-PW-010。

1. 统一新站点选型与已登记目标核对。验证三平台、非法参数、旧 bind 和旧卷、占用与丢失拒绝。
2. 建库前先准备实际目标平台依赖，核对八个入口。验证失败脱敏、无站点残留、缓存和重试。
3. 同步双语指南，检查链接、Compose 和 Node 测试。按 AC05 只做下述 Mac 隔离实测，核对正式树与副本，向独立 Verification 交接。

## AC05 预登记

T/dev/site 作隔离副本，T/dev 保存本轮脚本与证据。只使用 Mac Docker Desktop 的 desktop-linux、linux/arm64，MySQL 8.4.6。独占回环端口 29711、29712（Python API、TS），29713、29714（C# API、JS），29715（独立库）。两个新建站点各自随机生成 pw<12hex>db 项目名 P，具体身份在执行 Compose 前写入各自 db.env。两个项目只使用各自 P-mysql、P_default、P_mysql_data，Dev 另用 P_web、P-backend-1、P-frontend-1、P_backend_logs、P_cs_private、P_cs_logs、去掉 db 后缀的 ID 加 -tls、-profiles、-evidence，镜像 ID-backend:initial 及 P-{python,typescript,csharp,javascript}:dev。仅任务隔离目录衍生的准备镜像和必要构建缓存、自动移除的一次性校验与初始化助手。既有数据库、其他项目和真实配置均排除。具体资源在实测后补录，终验及清退授权前保留。

AC05 隔离副本为避免共享地址池耗尽，两个 Compose 基础文件只在 T/dev/site 设 IPAM，Dev 内网 10.246.157.0/24、Web 10.246.158.0/24，独立库 10.246.159.0/24。准备缓存标签 pw-prepare-36b3279922fd7882:{maintenance,python,typescript}，任务独有，镜像层可共享。

## 2026-12-27 暂停记录，仍为 in_progress

按协调者要求暂停 r1，未作 developer_handoff。尚无 QA 结论。用户另提出的普通 Mac bind 与 lower_case_table_names=1 方案未在本批准范围内实施或实测。以下只描述暂停前的 r1 事实。

### 实施与自检进度

正式工作树中已改 deployment 下 dev.mjs、database-only.mjs、storage.mjs、sources.mjs、dev.test.mjs，新增 prepare.mjs 和 docker-compose.volume.yml。已接入仅首建的模式选择、私有登记、独占卷标签与使用者校验、外部卷挂载、准备及预构建镜像直接复用。原 bind 登记不带 mode 时仍按 bind 读取，旧 Dev 路径保持独立。已核对八个入口所用源、Dockerfile 和锁中的 URL。两套 pnpm 配置在冲突 npm_config_registry 下用 pnpm_config_registry 显式选择，两次 pnpm config get registry 均得到选定源。Python 锁共 1174 个阿里云 packages URL、80 个 simple URL，对应 Dockerfile 的官方源替换规则。未做官方源全量联网安装。

从 deployment 运行 node --test dev.test.mjs sources.test.mjs 显示 11/11 通过（早期阶段，尚未加入新负例，后续卷权限调整后未重跑）。Node 22.19.0，Compose v5.4.0。两套隔离副本的 docker compose config --format json 确认 mysql_data 为 external，实例化名称匹配，独立库与 Dev 网络分别独占。普通沙箱的套接字访问和端口探针失败，前者报 permission denied，后者报 EPERM。经审批使用本机 Docker Desktop 执行 AC05。只使用上述两站和确定身份的合成资源，未触及既有数据库。

### AC05 实测与修正

以下路径缩写 D = T/dev。实际运行目录 D/site/platform-world/deployment。独立副本使用合成 .env.dev 及预登记的 IPAM，未改正式模板网段。记录的临时脚本依赖本次特定资源和凭据，禁止直接重放写入。

- node sources.mjs prepare dev python-ts 成功，退出 0。D/prepare1.log 记录 desktop-linux linux/arm64，mysql:8.4.6 已有镜像 sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9，国内源维护镜像、Python Dev 与 TS 分别 15、5、4 个 BuildKit 缓存步骤。未清缓存，不作为真实冷下载证明。node dev.mjs create python-ts 与 status 退出 0，重复准备命中相同数量缓存。内置 MySQL 无公开端口，三服务 healthy，初始化收回迁移权限，见 D/create.log。
- node database-only.mjs create 29715 和 status 退出 0。D/dbcreate.log、D/db-before 记录 8.4.6、空业务 schema、专属挂载和回环。首次 rebuild 在校验阶段 docker run failed: 1，未重建。仅在该隔离实例只读核查，卷根为 1777、uid 999，mysql.sock 指向预期地址，镜像内无 flock。首建预检原已在空卷确认 0700，首次挂载后权限改变的具体底层原因未进一步独立复现。
- 修正 storage.mjs，只对新建、经项目、网络、身份和挂载核验的 pending volume 在首次登记 UUID 前收紧及复核 0700。Linux bind 的 flock 互斥检查移到宿主机，另有容器独占创建探针。未在 Linux 实测。为遵守两站上限，没有重新建站。两份真实首建用修正前代码。随后同步副本 storage.mjs、prepare.mjs，用 node D/check-seal.mjs 对本任务两份新建合成资源重新核对实际项目、UUID、容器挂载、卷和唯一使用者后单独调用同一 sealVolume 函数，退出 0，见 D/seal.log。不是修正后完整新建链的实测。此后独立库 node database-only.mjs rebuild、复查、stop、status 均退出 0。D/db-before 与 D/db-after 显示容器 ID 从 ee519b8dc64ef3bc46e09e579df91c0ae9f7d262ee783ff71ea716e2b4932137 换为 cdec1b56628004efb716981abd2a26aba1ee50ffdd3ab4fae1dedaaa7ccc9006，表数均为 0，端口、卷、网络、UUID 一致。
- node D/sample.mjs python 退出 0，重新核对隔离项目、API 端口和内网，仅向 Python 端提交一次 PW010-AC05-01。登录、auth/me、plans/upsert 和按单号读取均返回 200。node dev.mjs switch csharp-js、status、node D/sample.mjs csharp、node dev.mjs stop 和 status 均退出 0。C# 端重新登录、auth/me、按单号读取均 200，remark synthetic、priority 4、productionStatus new、createdAt 2026-12-27T12:38:30.972276+08:00 完全一致。两端库 UUID、77 张表、MySQL 容器、卷和网络一致。见 D/python.log、D/switch.log、D/csharp.log、D/sample.json。两个站点合计四个任务容器均已显示 exited。

### 暂停时资源与待办

Dev 项目 pw27961ffb10ecdb，UUID 025cf391-01af-11f2-b6da-166ed0888d3b，MySQL 容器 0d1e562f2f45ed0ee5e144c0951427871c30164d571d63c9634c3cedb1ee4cb6，内网 def8d4336f4566f629b4e1f7e52e8225e47189ee9cb28e2cd3b61fd25f63d1bc。独立项目 pwefc93fc97771db，UUID 0ceb7de0-01af-11f2-ad62-b6bd32b2387d，网络 54a23acccd66d6af66b8e74f9e2abcc4f8098d2c19accac332a232351b839410。各资源名按上方预登记的 P、ID 规则展开，Dev 当前组合为 C#-JS。原 Python-TS 应用容器随 switch 替换，独立库原容器随 rebuild 替换。一次性助手使用 --rm。任务卷、网络、镜像、已停容器、缓存和 D 下隔离副本、合成配置、脚本、证据暂保留，待后续复核与终验后按授权清退。未执行全局清理。

尚待补充三平台和两模式、错目标与新卷负例、准备故障与脱敏、实际构建输入及缓存验证，核实绑定探针、首装权限和诊断边界，更新双语手册和 CODE_INDEX，复核最终源码、差异、链接与资源清单。未做 Win11、方德 Linux 或普通 Mac bind 试验。按协调者指令暂停，等待后续通知。

## r2 预登记与实施计划

2026-12-27 按 [§6 批准记录与 §7 差异](spec.md) 恢复 STD。保留上方 r1 暂停事实，不操作其站点。R = T/r2。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交基线见 T/coordination/before 与 r1-paused.diff。先做新旧登记和实际挂载、互斥、权限、参数及 SQL 校验，补充模拟测试与映射审计，随后受控实测，最后同步双语指南、结构索引及快照。

新增 AC05 仅限 Mac 本机 Docker Desktop desktop-linux linux/arm64，普通目录 R/site 下 Dev 和独立库各一个，基于 mysql:8.4.6 固定镜像。仅在 R/site 副本设定专用 IPAM 10.246.160.0/24、10.246.161.0/24（Dev 内网及 Web）、10.246.162.0/24（独立库），回环 29811–29814（依次 Python、TS、C#、JS）和 29815（独立库）。各自随机生成 P = pw<12hex>db 并在 Compose 前登记于各自 db.env，保留各自 P-mysql、P_default、runtime/platform-world/{dev,database-only}/mysql，Dev 另用 P_web、P-backend-1、P-frontend-1、P_backend_logs、P_cs_private、P_cs_logs、P 去掉 db 后缀的 ID 加 -tls、-profiles、-evidence 以及 ID-backend:initial、P-{python,typescript,csharp,javascript}:dev。准备镜像标签按 R/site 路径、cn、linux/arm64 衍生。空目录探针及校验、初始化助手限 R 内和任务项目，--rm 自清。只检查排除挂载冲突必要的引擎元数据，不读取其他项目配置或数据。终验后协调者按登记定向清退。

## r2 开发交接 · 2026-12-27

正式工作树已整合，HEAD 仍为 4984dad28eb55418d1dd8ad8ee46803b5c005377，无本次提交。相对实施前 T/coordination/before 的 119 个候选文件，排除由 PM 更新的 spec.md，仅变更下方 20 个交付文件（含新增），以及本 tasks.md。未改业务实现、Dockerfile、依赖、数据库结构、旧站点、恢复演练或四份治理索引。未请求切换、发布、迁移或其他现场权限。

### 实施与自检

- AC01、AC02。dev.mjs、database-only.mjs 共用 bind.mjs 和 storage.mjs。受支持的本机环境首建默认 bind，同文件系统探针验证宿主和容器可见性、大小写行为、独占创建、空间、属主映射与 mysql 用户读写。站点及目录身份锁配合 Docker ps -a --no-trunc 的 ID 和挂载源列，排除别名、上下层和其他占用。只对目标核对实际对象，未逐个 inspect 其他项目。主客机文件锁不能保障互斥，禁止外部绕过入口并写。本机目录需独占，其他引擎、宿主进程或有权修改 Docker 状态者无法由入口完全约束。
- 新 bind 的 mode、目录标识、探针和大小写预期与旧登记分开。核对 Compose、真实容器参数、目录、网络、UUID、SQL 实值，init-db.mjs 在 Dev 首次业务初始化前再次检查。失败保留现场。新卷用外部独占卷和随机标签，老卷仍使用旧规则。补验首建卷首次健康登记才执行权限收紧，已登记、丢失、占用、身份错误均未执行。r1 的真实卷首建仍有上文所述限制。
- AC03、AC04。核对八入口默认 cn、显式 official、固定 URL、npm/pnpm、uv、APT、NuGet、.NET、GHCR、MCR 与 Docker Hub 的边界，未证实须改应用构建文件的选源绕行。check 仅宿主诊断。prepare 和 create 共用本机引擎、架构、实际应用上下文、Dockerfile、来源和 BuildKit 缓存校验。Dev 按镜像 ID 复用，独立库只准备 MySQL。桩测试模拟拉取、平台、构建失败，未进入站点登记或建库，故障解除后相同命令能继续到首建探针。错误按已识别原因、主机名、包和阶段提取，未透传原始下载错误。覆盖凭据、查询参数、摘要和 SDK 版本误判。未作官方源或八入口真实全量安装。
- 在正式 platform-world/deployment 设 PW006_TEST_DIR 指向 R 绝对路径，执行 node --test dev.test.mjs sources.test.mjs windows/checks.test.mjs，退出 0，53 项中 52 通过，1 项 Windows PowerShell 帮助与非法参数因缺少 pwsh 跳过。见 R/final.log。早期模拟桩有上下文重复声明和缺失依赖，已修正重跑。覆盖三平台、两种目录行为、两模式、实际 Compose 模型、回环、私有配置、旧登记、锁冲突、别名、权限、缺失或错误参数、网络、UUID、SQL 值及拒绝前未调用控制或写入。旧站点和失败分支均用合成样本。
- 运行 python3 -B R/audit.py（仓库根目录，R 替换为上方路径），退出 0。初次脚本误收 Schema.cs 数组后的字符串，改按右括号截取后重核。R/audit.log 和 R/tables.txt 显示 Python 88 个字面模型名，Alembic 98 次建表字面量共 92 个不同名称，均为小写。C# Models 76 个名称加 alembic_version 正好等于本次 Dev 实际 77 张表。read-columns.txt 的 51 张表均在其中。扫描 Python 应用与迁移字符串和 C# 源码中 FROM、JOIN、INSERT INTO、UPDATE、ALTER/CREATE/DROP TABLE 后已知表标识，分别匹配 4、153、93 次，未见大小写差异。未匹配模型的候选包含 SQL 关键字及普通文本。此静态抽查无法穷举运行时拼接 SQL，未证明其他数据库兼容。保持旧值 0 演练限制。
- AC06。双语安装、下载、Dev 和存储手册明确方德新机路径、可选准备、缓存、故障处理与旧站点恢复。node --check 核验 9 个 mjs、三个入口裸命令帮助、git diff --check 限交付文件、python3 -B R/finish.py 对新增行空白、276 个本地链接文件目标、构建文件和锁、快照的核对均退出 0。不含外网链接和页内锚点验证。

### AC05 实测

本机 Mac，Node 22.19.0、Docker Desktop 29.7.2 desktop-linux linux/arm64、Compose v5.4.0。仅用 R/site 中的合成配置与预登记网段和端口，未改正式树配置。R/copy.py 复制源码和示例，排除真实配置及无关目录，R/stage.py 加入隔离 IPAM、回环端口并同步入口。下述命令在隔离副本的 platform-world/deployment 运行，PW_SOURCE=cn，均退出 0。R 为绝对路径。未操作 r1 暂停站点。

1. node sources.mjs prepare dev python-ts，node dev.mjs create python-ts，node dev.mjs status。R/prepare.log、create.log。mysql:8.4.6 命中已有 sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9。两次维护、Python、TS 均分别命中 15、5、4 个 BuildKit 缓存步骤。内置库无宿主端口，三服务 healthy。没有冷下载证明。
2. node R/sample.mjs python 先核实项目、API 端口、内网、数据库身份与挂载。auth/login、auth/me、一次 plans/upsert、plans/by-taskno/PW010-R2-BIND 均 200。node dev.mjs switch csharp-js、status 后执行 node R/sample.mjs csharp，C# 重新登录和只读回查均 200。node dev.mjs stop、status、up csharp-js，C# 再核对。node dev.mjs rebuild csharp-js 重建应用后再核对，最后 stop、status。switch 与 rebuild 各命中 12 个 CACHED 步骤。三次 C# 读取和 Python 一致，taskNo PW010-R2-BIND，remark synthetic，priority 4，productionStatus new，createdAt 2026-12-27T13:03:55.103576+08:00。见 R/python.log、switch.log、dev-restart.log、dev-rebuild.log、sample.json，csharp.log、csharp-restart.log、csharp-rebuild.log 三份 SHA-256 均为 f87ca79cd27b42b76dc2a752b2e10273ceeeaba0e0ccb88038f09a277727db57。
3. node database-only.mjs create 29815、status、stop、up、rebuild、stop、status。首建、up、rebuild 后分别执行 node R/db-evidence.mjs，业务表 0，回环 127.0.0.1:29815。见 R/dbcreate.log、db-before、db-restart、db-after。前两份状态证据完全一致，原容器 64072e56648bef4dac26692f40b3cde455054912e964b3e21255c764f72c1b67，仅重建后更换为下方 ID。
4. 两站每次核对均是实际 bind 至 /var/lib/mysql，主机 501、容器 999 均 0700，容器显示 fakeowner，探针 insensitive，唯一大小写参数 --lower-case-table-names=1，SQL lower_case_table_names 与 lower_case_file_system 均为 1，版本 8.4.6。Dev 77 表，目录 16777230-115111261，UUID 7fc7d13d-01b2-11f2-a04c-caa6bdd3bdd6。独立库目录 16777230-115111664，UUID 8b0be2e1-01b2-11f2-a46f-c6871709cf45。各自目录、UUID 与网络保持一致。未使用存量数据库或业务样本。

### 交付快照与复核边界

R/handoff.diff 和 R/handoff.sha256 保存交付差异与正式源码摘要，shasum -a 256 -c R/handoff.sha256 全部 OK。清单 SHA-256 为 10b10b95d7bdb448fafcded07452848dd8cafadf957791b8f9fe24908d26689b。实测后只对运行文件中 bind.mjs 的 Windows 路径分隔符、sources.mjs 的 check 错误输出做小修，另补模拟与手册。Mac 使用的分隔符仍为 /，prepare 未变。原实测版本保留为 R/bind.mjs.ac05 与 R/sources.mjs.ac05，未为该差异重建站点。最终已将这两份更新同步至隔离副本，7 个运行脚本和 2 个新增 Compose 与正式树 cmp 一致。R/finish.py 记录同步前的差异核查。正式工作树无运行站点变更，Win11、方德 Linux 实机及真正无缓存联网首装待验。未做生产部署、跨模式恢复、存量库迁移、全局清理或离线包。提交 fresh-context Verification 独立复核本快照。

```text
d99b9de7e43bc5ad1bf840edcd0b71f5475517377061dcc00e9a2e079838486f  CODE_INDEX.md
b028b43a839592aecff3e34ffc3b2b2543113d431f19d34bf415db470186cf38  platform-world/deployment/bind.mjs
e70eac80f569954bfb9f8cfac00d611d6f6b471f4a090a7b5063189bfde2ea0a  platform-world/deployment/database-only.mjs
66898458d262df6b7275b54cb3193072adf544aad81632d095367baf2d416700  platform-world/deployment/dev.mjs
e5e9a7120ffac6db129070ad266044b9bd2cf9f1475e7b58e7665313ef2d297b  platform-world/deployment/dev.test.mjs
f755000d647a5c36ee8dc572c2672ae6491d45fc2d0089329cebc8e50d9cfe19  platform-world/deployment/docker-compose.bind-case.yml
129fef6bd462fad09d9615ca8e52e4ad1642f8cd031cc443fd2f5a8d09198e60  platform-world/deployment/docker-compose.volume.yml
72441567e754650f1b9c889a09043962d24f2b36a5dae327b310d8f83ff4eb0d  platform-world/deployment/init-db.mjs
17832eee3ef9207649cc4a0e8e12b49a61bfbc3434ae1106f646b2c5f3eca537  platform-world/deployment/install.md
aeb8916087b4e192d167030c4e0247977dc6c0ce6ee8a3542cbcdfcffca39047  platform-world/deployment/install.zh-CN.md
e3ba20b3d262f9399c9c285c0a924da853c0f7abcddad124f5c854db0fab2d2d  platform-world/deployment/linux-dev.md
4a3ab1d4d71f67c561ef5ca5a02f8f7837d9f1d3127b1a3dffa4c35f85832042  platform-world/deployment/linux-dev.zh-CN.md
9ab29e706f4ba72827de0a9ecd55ce82e1768d2204016cc422fccc5d012e857a  platform-world/deployment/prepare.mjs
9cfe6c2d024bbd8b315bf567a60697a342feac4b154c9bac2b235e682a9ab426  platform-world/deployment/sources.md
3052489e25b3a1ee600826ba1bb19c7c3345dd86c59728acbaa86f654d6c3ef6  platform-world/deployment/sources.mjs
33283c9e2b20e5e2079a22ee9638487438b1037ff3c0816b375ad81e6fb59649  platform-world/deployment/sources.test.mjs
3639ef90a0e105f657d0099eefc84897926a057340fb6e1ac3fe216240460428  platform-world/deployment/sources.zh-CN.md
e7dcef848c677534c6984c604cd803a35a7884b664b1cf9dd726642db5c6a2ac  platform-world/deployment/storage.md
4e389bbca27e07dc81e16dd5dbefc41a49b23821b92bb5da933bed35571aefd3  platform-world/deployment/storage.mjs
940d92e0e2f766c87fd81373d973edf0bff330200a4e3cc37ea4e2fbe56dadaa  platform-world/deployment/storage.zh-CN.md
```

### 临时资源收尾

已回收一次性 --rm 助手、空目录探针、测试临时目录、切换或重建替换的旧应用与独立库容器。两站专属标签复核 4 个容器均 Exited (0)。R/resources 的 SHA-256 为 67639373e784f8e5ddc8450b04d7e1cffe210ff664fcd20d4136c47d4b203fea。保留清单如下，镜像按标签核对，共享层禁止按 ID 强删。

```text
pw2d697e609be1db-frontend-1 c3189a87f5e0b1f6d069877c7194e5ae8a41e3eb6b2ced6aa5e3f6b1efd79068 Exited (0) 12 seconds ago
pw2d697e609be1db-backend-1 975897e08588d05f6b2ca548309847e8e26a4f9b29bc20c2cbddcb030df88361 Exited (0) 12 seconds ago
pw2d697e609be1db-mysql f0b620cc6f50b3e2924dc7055d19c87daf0132b76736fe22399b929097f80186 Exited (0) 11 seconds ago
pw2d697e609be1-evidence
pw2d697e609be1-profiles
pw2d697e609be1-tls
pw2d697e609be1db_backend_logs
pw2d697e609be1db_cs_logs
pw2d697e609be1db_cs_private
pw2d697e609be1db_default 4ee36cdf9db5
pw2d697e609be1db_web beec48ee1066
pwa43a9a2585a2db-mysql fd9c8060e1633c9749cc9a39147effe2ded33ae534502b7e21e2a0e152cac88e Exited (0) 3 minutes ago
pwa43a9a2585a2db_default 0982772d6a36
pw2d697e609be1-backend:initial 30144d1cfb6c 522MB
pw2d697e609be1db-csharp:dev fbfe295b1913 402MB
pw2d697e609be1db-python:dev 3c01c666b088 1.24GB
pw2d697e609be1db-javascript:dev a006bb305be1 685MB
pw2d697e609be1db-typescript:dev c95bfdf16e8d 737MB
pw-prepare-973f60284c96d72a:maintenance 30144d1cfb6c 522MB
pw-prepare-973f60284c96d72a:python 3c01c666b088 1.24GB
pw-prepare-973f60284c96d72a:typescript c95bfdf16e8d 737MB
```

两份 bind 数据目录分别为 R/site/runtime/platform-world/dev/mysql 和 R/site/runtime/platform-world/database-only/mysql。上述对象、R 下合成配置、源码副本、脚本、日志及证据保留至独立复核和 Owner 终验，随后由协调方核对依赖并按批准定向清退。r1 仍按原记录单列保留，清退按其授权。共享 mysql:8.4.6 和全局构建缓存不属于任务清单。

## r2 QA1 退回后定向开发交接 · 2026-12-27

接收 [QA1 F01、F02](checklist.md) 的 qa_failed，在同一已批准 Revision 返工。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。Q = T/r2-qa1-fix，本节命令在仓库根执行，Q、R 替换为相应路径。先核验原 R/handoff.sha256 的 20 项均一致。Q 下保留返工前四份源码与 tasks-before.md，未覆盖 QA1 或 AC05 证据。

- 先运行 node Q/repro.mjs，退出 0，Q/red.log 记录 Linux 两种带 Desktop 同名前缀的直接挂载，以及以 syntheticqa_mirror 命名卷映射同目录均误放行。多行 BuildKit 输出被误报为 registry.npmjs.org 且缺包名。修改后同一命令退出 0，Q/green.log 显示三项均已拒绝，诊断为 missing image or package · registry.npmmirror.com · vue。
- F01。bind.mjs 在按容器 ID 排除登记目标后，对挂载列表中出现的卷名去重。通过 volume inspect --format 只向入口返回已识别普通 local 标志或受支持的 type=none、bind/rbind 设备路径。其他驱动、无法识别的选项、缺失或不可核对的卷保守阻断，可能需要运维排除无关但无法判定的挂载。未投影完整卷、标签或原始选项，异常不外发路径和原始错误。设备路径和直接挂载共用真实路径、层级、别名、设备和 inode 校验。Linux 保留原路径和反斜杠，Desktop 映射根目录与子路径，Windows 统一盘符、分隔符，其余大小写按探针判断。未改原登记和旧卷入口。仅能核实当前引擎及当前可见挂载，仍需目录专用并避免外部并发写入。
- F02。prepare.mjs 先排除命令回显、警告和摘要干扰，优先读取 ERR_PNPM_FETCH 失败请求，原因识别前移除 URL 和哈希，仅提取主机名与受限包名。未识别的格式保留安全通用诊断。新增多行双源、作用域包、认证、限流、查询参数和脱敏检查。
- 在 platform-world/deployment 执行 `node --test --test-skip-pattern='uses only the private|auto-create missing| model$' dev.test.mjs sources.test.mjs`，退出 0，Q/test.log 17/17 通过。仅略过 8 项已有 Compose 模型，未联网或启站。首次新增用例发现 Desktop 前缀大小写、Windows 盘符规范化仍需修正，修正后全部重跑。覆盖 Linux 原前缀、Mac 与 Windows 映射、直接挂载与卷设备同路径/父子/链接别名、普通卷与未知来源。两类首建发生挂载冲突时准备及写入事件均为零，独立库 up、rebuild、stop、status 遇卷别名冲突未进入控制或变更，原 Dev 和旧卷/旧 bind 防误操作、准备失败后重试均通过。
- node Q/cli.mjs 在普通沙箱监听临时 Unix socket 首次 EPERM。获准后仅在 Q/s 运行合成 Docker API，隔离 HOME 和 DOCKER_CONFIG，同时显式指定 --host 和 DOCKER_HOST 为同一任务 socket。真实 Docker CLI 仅向此桩发送协商和合成挂载元数据请求，未访问真实引擎或真实卷。Q/cli.log 退出 0，验证 ps 格式和正式 Go 模板。普通 local 的 null、空选项通过，映射冲突的 bind、rbind、未知驱动、含敏感选项的 cifs、缺失设备均拒绝。
- python3 -B Q/verify.py、shasum -a 256 -c Q/handoff.sha256、限定文件的 git diff --check 退出 0。9 份 mjs 语法、276 个本地链接目标、变更行空白及 20 份源码摘要通过。Q/qa1-fix.diff 为本次返工差异，Q/handoff.diff 相对任务前基线。新清单 Q/handoff.sha256 摘要为 7d44984f9c6fe91205b8fd4b036f55a39a5009c01a8a94772c41d6fdb2f6c66e。上节交付清单除下列四项外全部沿用。

```text
117f37975efee787a08f27a950478db010ee228929855aa04aa62c4a04c55bc8  platform-world/deployment/bind.mjs
9a27b1226a3ad4913461c79579a5b8ab711bc9fc2669b7a0340c2b90b69a9fc8  platform-world/deployment/dev.test.mjs
2138280ea568f8ed12f6528ace0f1eb627cf0ee430a476897c3dd7a92e30c99c  platform-world/deployment/prepare.mjs
c43cff94cf8a52723dc0e3445b23da9eea34d9841842ea42e30a5b898ea81530  platform-world/deployment/sources.test.mjs
```

此次只改上述四份正式文件与 tasks.md。相对原 AC05，除上节已披露的路径分隔符与 check 输出差异外，另有 bind.mjs 挂载核验、prepare.mjs 下载诊断及对应离线测试改动。R/site 保持原交接快照，未重新实测，不将原实测解释为返工后全链路通过。未接触真实数据库、Docker 引擎、卷或站点。交给新 fresh-context Verification 复核，保留原跨平台、缓存和卷首建验证限制。

临时 Unix socket、合成 API、锁和模拟目录已回收。Q 下原快照、复现脚本、差异和日志留待复核，终验后按授权清退。T/dev、T/r2、T/coordination 与已停资源仍按前述登记保留，本次未操作。

## r2 QA2 退回后定向开发交接 · 2026-12-27

接收 [QA2 F01](checklist.md) 的 qa_failed，F02 沿用已关闭结果。正式树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交。X = T/r2-qa2-fix。返工前 shasum -a 256 -c Q/handoff.sha256 为 20/20。X 内的六份 mjs 和 tasks-before.md 保留返工前原件。未改 spec、checklist、索引或前两轮快照。

- 先从仓库根执行 node X/repro.mjs，退出 0 表示复现完成。内存中运行实际 validateMount，模拟 Linux 的 Dev、database-only 各自新旧 bind。28 组对照中 16 组判错，包括错误 Desktop 前缀放行、反斜杠原路径误拒和改写后的另一目录误认。修复后同一脚本退出 0，28 组均符合预期。见 X/red.log、green.log。
- 在 bind.mjs 统一 Compose 路径与目标挂载匹配，storage.mjs 对新旧 bind 均按本机平台核对实际 Mount.Source 与原登记和标签。Linux 仅接受原字符串，保留合法反斜杠字符和原有同名前缀。Desktop 使用相应的宿主路径映射，Windows 只对盘符及分隔符做路径格式转换。其他使用者的冲突排查继续识别目录别名与重叠。Dev、独立库和初始化助手的目录、配置、模型不再无条件转换 POSIX 反斜杠。
- 在 platform-world/deployment 执行 `node --test --test-skip-pattern='uses only the private|auto-create missing| model$' dev.test.mjs sources.test.mjs`，X/tests.log 18/18 通过，退出 0。Dev 的 up、switch、rebuild、stop、status、logs 和独立库的 up、rebuild、stop、status 分别覆盖两种 bind 登记、Linux 正确目录和错误 Desktop 前缀、Mac 两种合法前缀与错误目录。Dev 正向对照在首个只读助手调用拦截，独立库在配置解析或控制拦截。误挂载均在 UUID 读取、SQL、控制、应用日志与重建前拒绝。另测 POSIX 特殊字符、Windows 盘符与分隔符、两类 Desktop 映射。未重跑八项不变 Compose 模型。node Q/repro.mjs 退出 0，输出与 Q/green.log 完全一致，卷别名、Linux 其他写者与 F02 复现用例保持通过。
- 仓库根 python3 -B X/verify.py、shasum -a 256 -c X/handoff.sha256 和 git diff --check 限交付文件均退出 0。9 份 mjs 语法、276 个本地链接文件、变更行空白及 20 项摘要通过。X/qa2-fix.diff 相对 QA2 交接，X/handoff.diff 相对实施前，X/handoff.sha256 清单摘要 b89e51cdd454ccd2671762df0fd641a46ff85f433840a427ceb2312c9b67764f。相对 Q 只改下列六项与 tasks.md，其余十四项沿用上轮。

```text
9b75cf166b0a4bcbba2b5e02980f42ecaf5d235f3af12e85d7e8fb041c1ff8c9  platform-world/deployment/bind.mjs
f7a69c817343f6c99a80ae3a7fa33f9c1d2825010800e1a2a006538d0cf33898  platform-world/deployment/database-only.mjs
0cbfdb4d7cb1617c36176f23da7837bb92badae741d85d3dd91960e3565886ac  platform-world/deployment/dev.mjs
26e1c0e0a211dd94425e66d35a9e7b05107075e219bed07eb23f383a6d2f6b7c  platform-world/deployment/dev.test.mjs
681892cac8d67b5f348a547cd15dd0a922855953dc611ceecf6c1d95bd29b031  platform-world/deployment/init-db.mjs
8312409b528ee208ef2bef9291f855cbee68a87d51981c4118edaa591ebe1597  platform-world/deployment/storage.mjs
```

交新 fresh-context Verification 定向复核。此轮仅离线合成桩与静态核对，未访问 Docker 引擎、卷或数据库。AC05 保留原证据，未重跑。相对前次交接新增五份运行脚本的路径语义变更与一份测试，R/site 仍为首轮交接副本。先前卷首建、缓存、Win11 和方德实机限制不变。

本轮模拟目录和锁均已自清。X 下原文件、复现脚本、差异与日志暂留至独立复核和终验，之后按授权清退。T/dev、T/r2、T/coordination、Q 和登记的已停资源维持原状。
