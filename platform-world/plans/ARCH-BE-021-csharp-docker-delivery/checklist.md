Task ID: ARCH-BE-021
Revision: r3
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-BE-021 r3 A+B，主协调者已确认对应临时资源清退完成。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

## Human Owner 终验 · 2026-12-23 Asia/Shanghai

协调者转达 Human Owner 本人原话。

> 验收 ARCH-BE-020 r4、ARCH-BE-021 r3 A+B、ARCH-BE-017 r2 A，清退对应临时环境，保留 Windows 交付包。接下来准备原生启动换版和 Windows 实机验证方案，先给我看一下 spec。

本清单仅登记 ARCH-BE-021 r3 A+B 为 `owner_accepted`。沿用下列独立 QA 证据与限制，未重测。终验范围不包含原生启动换版、Windows 实机验证或现场部署。

**清退回执 · 2026-12-23**　主协调者核对 ID、标签、挂载和占用后，已定向清退 desktop-linux 上 be021-dev 和 be021-qa 的两个已停 MySQL 容器、两个专属数据库网络、10 个卷（含合成数据）、9 个镜像标签及仓根 `.local/ARCH-BE-021/` 全目录。按名称复查，两组容器、网络、卷和镜像均为零。未清理共享缓存，未探测 3307。下文临时资源清单保留 QA 交接时的状态。

## 独立验证 · 2026-12-23 Asia/Shanghai

fresh context，核对 [批准范围](spec.md) SHA256 e560e62b6c9afbb4e32b3293fb0bf2741d58d2799c0141feff77a7722d43838b 和 [开发交接](tasks.md) SHA256 86d03567ded60a485189981a4df2cfbd166289625267832cff0f74d3d07668c5，正式树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，含未提交及并行改动。仅本 checklist 和仓根 `.local/ARCH-BE-021/qa/` 作为 QA 记录和隔离工作区。

### AC2 预登记

仅本机 desktop-linux Unix socket，Engine 29.7.2 linux arm64、Compose v5.4.0。显式指定 context，按前缀筛查 docker ps -a、image ls、volume ls、network ls，按 IPAM 比对网段，socket.bind 仅核下列端口，均 0 无冲突。首次受限 socket 查询被拒 1，仅在授权环境继续。

- 专属 be021-qa-web 和 be021-qa-prod 两项目，分别 backend 与 web、各自 app 网络，分时使用 127.0.0.1 的 15190/28108 和 18082。镜像 be021-qa-api:r3d、be021-qa-maint:r3。专属临时容器 be021-qa-prep、be021-qa-once。
- 专属网络 be021-qa-db，172.30.232.0/28 internal。be021-qa-mysql 无宿主端口，新卷 be021-qa-{data,tls,evidence,private,logs}，owner=be021-qa。合成库 be021qa，管理身份仅库内使用。验证后停机、销毁临时凭据，终验后再按 ID 和挂载定向清退。

### AC1 · 通过

- 独立审阅正式树及 diff。Program、RuntimeStartup、ContainerStartup 分离部署入口和本机入口，部署显式读取受限 runtime.json，默认 ReadOnly。核对独立密钥、重复/混源拒绝、监听、VerifyFull、受限 CA、按连接验证身份和权限、上海时间、启用模块列、只读就绪检查、日常名单及生产隐藏文档。宿主回环和 Windows 分支仅静态及合成条件检查。双 Compose 不建库、不含维护服务，Nginx 只代理指定 API，写请求无代理重试，不回落到 Python。核过并行 017 的 Windows 分支由平台和入口条件隔离。无修改正式实现、测试或配置。
- 从正式树白名单独立生成构建上下文，165 个文件按相对路径、NUL、内容计算 SHA256 5b3f5e60d3f3ecd1a9aaee6aee801578d4f6a83df611a7e6cd821b23092208af，与交接一致。两语言部署与后端 README、代码索引相对链接、教程 shell 块 sh -n、git diff --check 均 0。
- macOS arm64，SDK 10.0.403，独立 HOME、TMPDIR 和本机依赖缓存。QA 隔离副本中 `dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config -p:NuGetAudit=false`、`dotnet build tests/AIIS.Backend.Tests -c Release --no-restore --disable-build-servers`、`dotnet test tests/AIIS.Backend.Tests -c Release --no-build --filter 'FullyQualifiedName~RuntimeStartupTests|FullyQualifiedName~ContainerStartupTests' --results-directory ../results` 均 0。工作负载提示，未做漏洞审计。编译 0 警告 0 错误，21/21 通过。其余配置回归参考 DEV 60/60。
- Node 22.19.0 / pnpm 11.11.0，从教程白名单取 JS 源与公开构建变量，纯净环境和合成哨兵。依次 pnpm install --offline --store-dir "$HOME/Library/pnpm/store" --frozen-lockfile、pnpm check:modules、pnpm check:access --mode production、pnpm build 均 0。39 路由、11 组，主管和操作员默认各 0 页，Vite 大分块提示。dist 未检出哨兵、开发代理地址和演示登录变量，按交接口径 SHA256 9408b7522923ff9f9df241aa9c4dced300735bcd438a5934d052d390db47ff6e。
- 仅复用经审阅的无凭据临时脚本逻辑，QA 副本加独立实例和网段 ID、登录拒绝码、触发器和真实文档断言。无 DEV 镜像、凭据、工作树或数据复用。首次并行命令因 PyPI TLS EOF 退出 1，JS 和 .NET 另行完成上述验证。curl 35 后纯净环境 python3 -B wheel.py 0。PyPI uv 0.7.8 arm64 wheel SHA256 c058ee0f8c20b0942bd9f5c83a67b46577fa79f5691df8867b8e0f2d74cbadb1，隔离 Python 维护 Dockerfile 及白名单仅替换 uv 输入。未访问 GHCR，未验证其镜像同一性。

### AC2 · 通过，构建及实例

- 以下使用 `docker --context desktop-linux`，仅受控环境与 COMPOSE_DISABLE_ENV_FILE=1，Compose 显式 -p 和单个 -f 文件。两模式 config --quiet、开发 build backend、docker build -t be021-qa-maint:r3 maint 均 0。共享 BuildKit 缓存，独立标签与镜像。API sha256:1a5a0984cf65e0164e2bd33181d2997df5136e89c61beee8bb0e5e1f08148458，维护 sha256:8f580a9016b027a25b71c1ce3d8f70ef8b1a76e87ebb808ce8084989573d567a。SDK 10.0.403 和 ASP.NET 10.0.14 基础摘要分别为 212fe4cb7462…、1a48394b6f29…，Nginx 1.27-alpine 为 65645c7bb6a0…，MySQL 8.4.6 为 869218921e61…。实测 uv 0.7.8，API 无 SDK，app UID 1654，root 镜像标记 0444、空证书目录 0555。按 Desktop 教程独占卷 private 和 logs，核对属主、Mountpoint 与权限 0700。
- `python3 -B init.py` 0。网络 ID 0f9f445407f773baad04e2b7f941e59a91e8df2b5ec9999e964bbff31fbd2c45，MySQL 容器 55ea1290b9dd9ad96006d928405506f42946c6d0af0d5d8e5c743a9bce58f671，UUID af83d4d2-feca-11f1-bf3f-06b09f5e5ce6，mysql:3306 无端口发布。重启专属空库前后 log_bin、log_bin_trust_function_creators 均为 1，后者持续至销毁。核对系统账号、四个系统库和唯一空库、无其他会话或容器、上海偏移 28800 秒、alembic history 40 项均 0。
- `python3 -B migrate.py` 0，管理侧核空对象、来源、USAGE、会话和实例。仅 migrate@172.30.232.0/28 窗口授目标库 CREATE/DROP/ALTER/INDEX/REFERENCES/LOCK TABLES/INSERT/UPDATE/DELETE 和全局 SELECT/SHOW VIEW/EVENT/TRIGGER。维护容器核身份、权限、链路和空库，`python main.py --maintenance schema` 一次 40/40 至 e4122104c101。finally 锁户，零会话，仅 USAGE，原凭据拒登 3118 后轮换。三触发器 acq006_history_immutable、expiry、append 定义者均为此锁定账号，最终仅保留 acq_plc_facts_history 的 SELECT/TRIGGER、acq_consumption_activation 和 acq_consumption_streams 的 SELECT、acq_consumption_events 的 INSERT。未写采集数据。
- `python3 -B bootstrap.py` 0。新 boot 仅限 users 表 SELECT/INSERT，bootstrap-users 一次建合成 admin、operator，禁重置。锁户、零会话、撤权并删除 boot。pwapp@172.30.232.0/28 REQUIRE SSL 仅 be021qa 单库 SELECT/INSERT/UPDATE/DELETE。
- 环境差异补登记。错 DNS 探针两次 1，开发 backend up 1，均在容器创建前，Docker 返回 all predefined address pools have been fully subnetted，不计作拒启证据。专属网络核对只余 DB。逐一比对现有 IPAM，宿主路由无更具体局域网路由，仅给原登记的两个应用网络 be021-qa-web_app 和 be021-qa-prod_app 分别预选 172.30.232.16/28 和 172.30.232.32/28，使用 owner=be021-qa、com.docker.compose.project=对应项目、com.docker.compose.network=app。分时预建，原单文件 Compose 不变，禁止改 daemon 或回收其他项目网络。

### AC3 · 通过

所有验证脚本在 QA 目录以 `python3 -B` 运行。因默认地址池耗尽，每次 up 前用 `appnet.py dev|prod` 核冲突并按上述标签和网段执行 docker network create，随后原 Compose 单文件 config --quiet、up -d --no-build --wait、down。每次 down 已移除对应应用网络。

| 检查 | 结果 |
| --- | --- |
| 错证书主机 | `wrongdns.py` 0。已实际创建容器，up 1，runtime_unavailable 阶段 connection，恢复正确值。 |
| 开发 | `website.py dev`、`audit.py dev` 均 0。后端 24a703f3ab0f 和 Web 89d46a89b2b2 healthy。127.0.0.1 的 15190 同源 /api/v1/health 200，28108 的 /ready、/docs/index.html、/openapi.json、/openapi/v1.json 均 200。两份文档解析同为 176 条路径，含计划、不含就绪。 |
| 生产模拟 | `website.py prod`、`business.py prod`、`layers.py`、`audit.py prod` 均 0。后端 d7f0e49060b4、Web 398fe8f283bc healthy，仅 Web 发布 127.0.0.1:18082。各阶段同一 API 镜像，仅后端联 DB 私网。除日志外只读挂载。首页与 /plan/list 刷新 200 且和 dist 首页逐字节一致，/ready、/docs、/openapi.json、缺失 JS 和 /api/not-found 均 404。 |
| 权限与提交 | 匿名 me 401，合成用户均登录 200。operator 读维保 403，admin 读 /api/v1/plans?page=1&pageSize=5 为 200。先核实例与无同业务标识，建立一次性提交标记，仅一次 POST /api/v1/maintenance/logs 200。id=1，设备 BE021-QA，详情 GET 与 SQL 一致。退出 200，原票 me 401。 |
| 错实例及恢复 | `wrong.py` 0，错误 UUID 使 up 1，runtime_unavailable 阶段 target_grants_auth_schema。down 后恢复原配置、同镜像、同 dist 和代理。生产三步均 0，后端 4f82cae1cc9f 和 Web 17f008c3aafb，重新登录回查 id=1 后退出及旧票 401。独立按 UUID 复查全表只有一行，id、设备和内容均一致，未补写。 |
| 产物与日志 | API 镜像配置及 9 层逐文件扫描，未命中合成密钥、密码、私钥样本或应用目录禁入文件。镜像历史、Web 日志及后端 stdout 和文件未检出应用秘密、Bearer、连接串密码或样本查询串。后端三轮 stdout 10、18、11 行，滚动文件累计 12、31、45 行，逐行可解析 JSON。缺少可选目录时有 catalog_unavailable。 |

### Verdict 与交接

**qa_passed**，ARCH-BE-021 r3 A+B 的 AC1、AC2、AC3 通过，当前无 blocker。核同正式树 165 项构建输入和 6 项部署文件，nginx.conf SHA256 655c7ccdd8aee1cff63edcb4524082eb0d09dc4f98e697854966551ef2517ab6，runtime.example.json SHA256 93312d5c3bb67b25712450c721d470f1a96f0eef368d4e1453650f2ed28a3a12。源码已整合未提交。现场未部署，当前 QA 站点已停止。本机默认地址池耗尽时，直接按教程自动建网不可用，本次按上述方式显式预建专属应用网络。

仅验证本机 Linux arm64 合成环境。页面刷新和 Swagger 验证用 HTTP 和真实文档解析，未做浏览器视觉或全页面测试。未作 Windows 实机、全量接口、旧任务复验、现场数据或设备测试。未访问现用 3307、5190、18108，未操作 GitHub、tag 或发布。独立结论只交 Human Owner 终验，其他任务状态不变。

### 临时资源

- `python3 -B stop.py` 0。核 pwapp 锁定、轮换和零会话，migrate 仍锁、boot 已删除。停止专属 MySQL，删除登录凭据、runtime.json、CA、服务证书及私钥和根密码文件，核私有与 TLS 卷为空。临时镜像导出、辅助容器、两项目容器和应用网络均已回收。独立 docker ps -a / network ls / volume ls / image ls 和 lsof 复查仅余下列 QA 资源，三个回环端口均无监听。
- 保留 `.local/ARCH-BE-021/qa/`、上述 ID 的 be021-qa-mysql（Exited 0）、be021-qa-db、be021-qa-{data,evidence,private,logs,tls} 五卷、be021-qa-api:r3d 与 be021-qa-maint:r3，供终验及差异核对。DEV 留存依 [开发记录](tasks.md)。Human Owner 终验后由协调者核 ID、标签、挂载及依赖，分别定向清退。保护共享基础镜像、缓存及其他任务。
