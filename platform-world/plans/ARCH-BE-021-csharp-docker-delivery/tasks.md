Task ID: ARCH-BE-021
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-021 r3 A+B 正式工作树已整合、DEV 自检完成，交 fresh-context Verification 按 §3 独立验证，待 Human Owner 终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

[批准规格](spec.md) SHA-256 e560e62b6c9afbb4e32b3293fb0bf2741d58d2799c0141feff77a7722d43838b，正式工作树基于 fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。已核 020 r4 原生入口、模块与权限，保留其 QA 和待验收状态。DEV 先 A 无库构建与配置，后 B 专属合成验证，隔离路径 `.local/ARCH-BE-021/dev/`。不触碰日常环境、其他组合、GitHub 或发布。

## B 资源登记

仅 desktop-linux，项目 be021-dev-web、be021-dev-prod 分时使用 127.0.0.1 的 15190/28108 与 18082，各自应用网络，数据库私网 be021-dev-db，独占新卷 be021-dev-data、MySQL be021-dev-mysql 无宿主端口，维护与应用镜像 be021-dev-maint:r3、be021-dev-api:r3。实际 ID 在使用时核对。验证后停进程及销毁秘密，终验后按 ID 定向清退，保留共享镜像与缓存。

## A · JS、镜像与部署入口

- 写入 `backend-csharp/{Dockerfile,.dockerignore}`，`deployment/csharp-javascript/{docker-compose.dev.yml,docker-compose.prod.yml,nginx.conf,runtime.example.json,README.md,README.zh-CN.md}`，仅追加 `deployment/README{,.zh-CN}.md` 链接。两模式同一后端，Web 只读 dist，同源独立网络。仅后端接入站点私网。保留 020 热更新与原端口。SDK 10.0.403、ASP.NET 10.0.14、只读标记、专属健康命令，配置示例默认 ReadOnly、无实值。未改 JS、Python 或锁。
- 仓根 `.local/ARCH-BE-021/dev/js-clean` 从正式树复制教程的 JS 白名单，Node v22.19.0、pnpm 11.11.0。默认 store 离线缺包、联网 ENOTFOUND、沙箱内缓存索引访问失败（各 1）。改用已授权缓存，在隔离目录 `env -i PATH="$PATH" HOME="$HOME" BE021_PRIVATE=be021SyntheticNeedle sh ../build.sh`，仅教程公开参数，`pnpm install --offline --store-dir "$HOME/Library/pnpm/store" --frozen-lockfile`、`pnpm check:modules`、`pnpm check:access --mode production`、`pnpm build` 各 0。39 路由、11 分组、两角色默认 0 页，Vite 大分块提示。Python 逐文件核同源码，扫描 dist 无哨兵、代理目标、开发端口或演示登录变量（0），按路径排序拼接相对 js-clean 路径、NUL、内容的 SHA256 为 9408b7522923ff9f9df241aa9c4dced300735bcd438a5934d052d390db47ff6e。Python 双语相对链接和 JSON 解析、git diff --check 均 0。

## A · 公共 C# 入口

- `backend-csharp/{Program.cs,AIIS.Backend.Api.csproj,Configuration/{RuntimeStartup,ContainerStartup,LocalQuerySettings,SharedDevStartup,TaskModules}.cs,Common/Errors/LocalBusinessBoundary.cs,Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs,app/{Observation/Profile,Acquisition/Endpoint}.cs,tests/AIIS.Backend.Tests/Configuration/{RuntimeStartupTests,ContainerStartupTests}.cs,README.md,README.zh-CN.md,CODE_INDEX.md}`。A 隔离副本 dev/core/src，macOS arm64 SDK 10.0.403，合成 HOME、DOTNET_CLI_HOME、TMPDIR，NUGET_PACKAGES 指本机缓存。令牌、授权、数据库身份、模式和监听均由服务端约束。
- `dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config -p:NuGetAudit=false` 0，离线不评估漏洞，CSSM/工作负载提示。修正 Windows nullable 警告后 `dotnet build tests/AIIS.Backend.Tests -c Release --no-restore --disable-build-servers` 0，0 警告 0 错误。`dotnet test tests/AIIS.Backend.Tests -c Release --no-build --filter 'FullyQualifiedName~Configuration' --results-directory ../results` 沙箱 VSTest 通信拒绝 1，获放行后 60/60，0。补齐副本 TaskSchemas.json 后 `dotnet publish AIIS.Backend.Api.csproj -c Release --no-restore --disable-build-servers -o ../publish` 0，核对 Common/app 全部 JSON 和 read-columns.txt 一致。Python 双语 README 各 15、CODE_INDEX 216 链接与 git diff --check 0。A 无库，不验证 Windows 实机。
- 核同 199 项（相对路径排序 path+NUL+SHA256 二进制）摘要 cd204081074bc061a5965fa8ca7aaad272ade5835db3041780cb48346cd631c5，Program.cs e7b665759a8c9ccbc34ba6f0e7d12bca75b4db78d3173a5df080c216770e0820。B 取 017 Windows 增量前的正式树快照 dev/platform-world，避免并行变更。

## B · DEV 分时验证

仅 desktop-linux 本机 Unix socket。预登记校验无占用，Docker Engine/CLI 29.7.2 linux/arm64，Compose v5.4.0，`sh .local/ARCH-BE-021/dev/preflight.sh` 0（两套 config --quiet、授权端口、资源名）。本地 MySQL 8.4.6 sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9、Nginx 1.27-alpine sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10。B 增记 be021-dev-evidence 独占证据卷、be021-dev-uv:0.7.8 本地基础镜像引用、be021-dev 前缀的一次性探测及维护容器。

- 只读镜像及权限探针：Docker Desktop 直接挂载 macOS 的 0700 目录在 Linux 视为 UID 0，chown 后仍 0。为保持 app UID 和权限，另登记本任务独占新卷 be021-dev-private、be021-dev-logs（仅模拟私有文件和脱敏日志），先核实 Mountpoint 后测试只读挂载，不放宽校验。
- 另登记 be021-dev-tls 卷，仅自有 MySQL 合成私钥、证书和初始化凭据。私有卷通过本地 Docker daemon 核自己 label 和 Mountpoint，仅由 Docker 挂载。宿主不访问虚拟机文件。

- dev build backend 0（按教程 dev 函数，冻结目录 dev/platform-world/deployment/csharp-javascript），NuGet TLS 短暂 EOF 后客户端恢复成功。SDK 10.0.403 sha256:212fe4cb74627d5adf9817a4088906ae3edff1bd853bb27565d4b46731efe61e，ASP.NET 10.0.14 sha256:1a48394b6f29d3a32c79d9edecd4abda0ecbe8776d567dbfc4590ed6979c740c，API sha256:7a8d7c303ebe04ae4d776fc80940244e08d9bd8a8fc0436d0e5c3e0bc0726a69。无 SDK、app UID 1654、root 标记 0444，发布合同和 read-columns.txt 可读。因禁 GitHub，隔离维护副本只替换 Dockerfile 的 uv COPY 输入及相应白名单，PyPI HTTPS 元数据核对 uv 0.7.8 manylinux_2_17_aarch64 wheel sha256:c058ee0f8c20b0942bd9f5c83a67b46577fa79f5691df8867b8e0f2d74cbadb1（初选多匹配 1，限定后 0），未实际创建 be021-dev-uv 标签。正式 Python 代码和锁未改；不主张 GHCR 镜像同一。docker build -t be021-dev-maint:r3 maint 0，sha256:0d9a84306a688a0722961046671aea841920b6e0dc0cf075498c06cf5e62f702。
- dev 下 python3 -B init.py 0，独占网络 f03c48a31be6644553a7ed350be43bb9edb31dd9a7707a569c248ab617dc3f43，内部 172.30.231.0/28。MySQL e87f6d9f9b03a83a042f5e22ab23e66b82ebbe7aa1a94b7e1850eb2f9ef12751，UUID 1195efa5-fec8-11f1-9474-9a9d8182e20f，无发布端口，be021dev，3306，上海偏移 28800 秒，触发器参数 ON 持续到销毁。独立管理核系统库、空对象、无并发连接及迁移源，alembic history 0，共 40 条。初次 python3 -B migrate.py 的维护容器在 settings 导入失败 1（缺 APP_NAME、APP_VERSION、DEBUG、JWT_ALGORITHM、ACCESS_TOKEN_EXPIRE_MINUTES、REFRESH_TOKEN_EXPIRE_DAYS、API_V1_PREFIX），未进迁移，finally 锁户、0 会话、USAGE，导入失败也影响拒登探针，独立再核 0 表、锁定、轮换、拒登 3118。补公开键后双维护模块导入 0，核表、触发器、事件、例程全空，原独占实例同一初始化窗口、原迁移身份首次进入 DDL。未对部分迁移续跑。
- 增记 be021-dev-diag:r3 为隔离连接诊断临时镜像，仅记录异常类型、调用位置和关键词，配置及凭据不进镜像。
- `python3 -B -c 'from migrate import migrate; migrate(locked=True)'` 0，实际 `python main.py --maintenance schema` 0，40/40 至 e4122104c101。全局 SELECT、SHOW VIEW、EVENT、TRIGGER 和目标库 DDL/DML 已全部撤销，拒登、无会话，锁定 migrate 仅定义者保留 acq_plc_facts_history 的 SELECT、TRIGGER，acq_consumption_streams 和 acq_consumption_activation 的 SELECT，acq_consumption_events 的 INSERT。三触发器 append、expiry、immutable 均属此账号。未进行现场采集或触发器写入。python3 -B bootstrap.py 0，单次 bootstrap-users 0，仅全新合成 admin、operator，未重置。boot 临时用户已收权删除，pwapp 指定 /28 来源、REQUIRE SSL、仅单库 SELECT/INSERT/UPDATE/DELETE。
- 首次开发 up 退出 1，connection 拒启。PyMySQL 校验证书链、主机与身份 0，临时诊断镜像记录 Oracle 驱动 SslPemCertificateValidator.VerifyEmptyOrWhitespaceSslConnectionOption，未输出原异常。dev down 后，使用原镜像、同一私有卷，保留 VerifyFull、SslCa 并设置进程私有 SSL_CERT_FILE、SSL_CERT_DIR，确认 backend_started，be021-dev-trust 已停并移除。镜像内固定此两项，登记 be021-dev-api:r3b 同时纳入 017 已整合 Windows 入口，Linux 容器短路该分支。
- r3b 镜像 b63c57f693c7d66c9b9b477c675248b37abe1aa76be07f2d8f48ae4ec377dcf7 错 DNS 连接拒启 1，正确主机启动与代理健康 200。验证脚本误用旧匿名服务 alive，断言 1，按实际 Service 公开响应改核 healthy。最终登记 be021-dev-api:r3c，SSL_CERT_DIR 独立 root 0555 空目录，进一步限制信任来源，复核最终版。
- 增记 be021-dev-openapi:r3。开发站点 Swagger HTML 200，OpenAPI 请求 503，临时隔离诊断只捕获异常类型、缺失文件名、方法名，未修改正式异常处理。
- be021-dev-openapi 临时应用仅接内网，宿主探针 URLError 后在容器回环核实 UnauthorizedAccessException，Performance 合同原文件为 0600。仅镜像内公开发布文件统一可读，登记 be021-dev-api:r3d。

## 最终候选和 Development 自检

- B 仅本机 desktop-linux。以本任务 `dev/platform-world` 路径运行教程同一 dev/prod 函数（`docker --context desktop-linux compose -p be021-dev-web|be021-dev-prod -f <单文件>`，分时，禁隐式环境文件）。`dev build backend` 0，最终镜像 `be021-dev-api:r3d` sha256:caa1216569ffad81ed323b1b0144e2885a302a93739269529b2779aa0546bd8e。Linux 锁定 CA 信任来源，SSL_CERT_FILE 为只读私有 ca.pem，SSL_CERT_DIR 为 root 0555 的空目录，保留 VerifyFull。r3c 错证书主机与错 UUID 分别拒启 1，开发就绪与 UI 200，文档 503 的原因及修复见上；r3d 在 r3c 上仅调整镜像内公开资源权限。未调低 TLS、绕过授权或操作系统信任库。驱动 MySql.Data 26.10.0 在系统链和主机名均匹配时直接接受，其他情况走 PEM 路径并要求额外参数；仅 SslCa 不能证明 Windows 可用或独占信任。Windows 应先由现场确认证书信任前提，未在此任务验证。core/inspect 临时诊断最初默认目录拒写、文件指令不适配后，`dotnet run --project inspect --no-restore -- ServerCheckValidation ValidateCertificate get_SslCa set_SslCa` 0。
- `python3 -B website.py dev` 0，config --quiet、up -d --no-build --wait 0，后端 b639c4bc12e8、Web 50437d39b518，127.0.0.1:15190 同源 health 为 healthy，28108 的 ready、docs/index.html、openapi/v1.json 200。`python3 -B audit.py dev` 0，JSONL 9 行、累计 69 行落盘，down 0。未执行浏览器全页面或 Swagger 交互。
- `python3 -B website.py prod`、`python3 -B business.py prod`、`python3 -B audit.py prod` 各 0。后端 c94abe5ddf68 未发布端口，Web ecdbb8d97855 仅 127.0.0.1:18082，后端与开发为同一镜像，只有后端连专属 DB 私网。首页和 /plan/list 刷新 200 且逐字节等于 dist 首页；ready、docs、openapi.json、缺失 JS 和非业务 API 404。匿名 me 401，两用户登录 200，受限 GET 维保 403，管理员计划分页 200。写前建立不可重复标识，仅一次 POST /api/v1/maintenance/logs 200，id=1，按 UUID 核 SQL 与详情 GET 均一致。退出 200 后原票 me 401。stdout 19 行和累计落盘 89 行 JSONL。临时脚本只做 HTTP 与 SQL 断言，无页面视觉验收。
- 同一套资源停应用后 `python3 -B wrong.py` 0（错误实例启动 1、预期拒绝，finally down 并恢复正确配置），再按生产三命令各 0，后端 23e405d2403f、Web 0160f047b82a，核同镜像、同库原行 id=1、只回查不补写，再次退出验证 401。stdout 11 行与累计落盘 103 行 JSONL。日志与镜像历史未检出合成密码、密钥、票据前缀和样本查询参数。`python3 -B layers.py` 0，docker save 临时归档逐层解析 9 层与镜像配置，未检出测试秘密、应用目录禁入文件；归档已回收。
- 正式树 B 构建上下文共 165 文件，按英文相对路径排序逐项拼接路径、NUL 和原字节的 SHA256 为 5b3f5e60d3f3ecd1a9aaee6aee801578d4f6a83df611a7e6cd821b23092208af。逐文件核同最终正式树，已含并行 017 的 Program.cs 和 Configuration/WindowsWebHost.cs，WindowsWebHost.Packaged 由 Windows 限制，Use 由非容器条件限制，本轮未写 017 增量。双 Compose、代理与模板同正式树。Python 检查两种语言的教程链接及 sh -n、git diff --check 均 0。只改本任务所属文件，未提交，不操作 GitHub、tag 或发布。未连接 3307、不切换日常入口，不代表生产环境已部署。

## fresh-context Verification 复现提示

独立从正式树读规格和实现，按 QA 前缀另建专属资源。可先审阅 DEV 临时脚本的无凭据逻辑，只复制下列脚本到全新 `.local/ARCH-BE-021/qa/`，不得复制其余数据、日志、状态、工作树或复用 DEV 镜像。每个脚本以所在目录 dev 或 qa 推导专属前缀，qa 预设 172.30.232.0/28，先核无冲突。以下为复现次序，QA 独立核对后执行。

1. 以本机 Unix socket 的 desktop-linux 核端口与前缀无占用，按教程用独立源建 `qa/js-clean/dist`，将当前正式树白名单放在 `qa/platform-world/{backend-csharp,deployment/csharp-javascript}`，按 dev Compose 构建 `be021-qa-api:r3d`。另按教程新建 `be021-qa-private`、`be021-qa-logs`，两卷 label 均为 `owner=be021-qa`，确认属主和权限。上述目录名称仅为临时脚本约定。
2. 独立将现有 Python 生产 Dockerfile 及其白名单源码置于 `qa/maint`，排除全部环境文件、私有输入与缓存。禁请求 GHCR。可执行 `python3 -B wheel.py` 从 PyPI 验同版 arm64 工具，临时 Dockerfile 仅将原 uv COPY 替换成 `COPY uv uvx /bin/`，临时 Dockerfile.dockerignore 末尾放行 !uv 和 !uvx，构建独立 be021-qa-maint:r3。按规格核版本、迁移链、空对象和窗口，先登记资源。不要使用 DEV 的 env.sh、预检脚本或诊断镜像。
3. 读 `common.py` 后在 qa 目录分别用 `python3 -B` 调用 `init.py`、`migrate.py`（默认新账号，已补齐公共配置，不走 DEV 首次异常分支）、`bootstrap.py`。核每步结果，失败先独立收权，不续跑部分迁移。审查 `wrongdns.py` 和 `wrong.py` 的预期拒绝，再依次执行 `website.py dev`、`audit.py dev`、`website.py prod`、`business.py prod`、`layers.py`、`audit.py prod`。复原同一组合再执行生产三步，保留 write-started、rid，禁重复业务提交。最后 `stop.py`，中断则核身份后人工定向收权及停机。脚本不是产品或验收替代品，按实测证据独立判定。

## 临时资源

`python3 -B stop.py` 0，pwapp 锁定且轮换、无会话，迁移账号仍锁、boot 已删除。已停止 MySQL 并删除本轮测试登录密码、runtime.json、证书与私钥、根密码文件，应用项目 down、辅助容器移除。紧接的端口 bind 一度 EADDRINUSE，独立 lsof 无监听，三个端口连接均拒绝；Docker 仅 be021-dev-mysql Exited (0)。保留网络 be021-dev-db、该停止容器、be021-dev-{data,evidence,logs,private,tls} 五个独占卷、be021-dev-api:r3/r3b/r3c/r3d、be021-dev-{diag,openapi,maint}:r3 及仓根 `.local/ARCH-BE-021/dev/`，供差异、收权和复现证据复核。Human Owner 终验后核实 ID、卷标、挂载和依赖再按任务定向清退。基础镜像、共享 BuildKit 缓存和其他任务保留，不执行 prune。
