Task ID: ARCH-PW-009
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-009 r1 → fresh-context Verification，正式未提交工作树，见末节摘要与限制
Workflow Mode: STD
Execution Mode: agent_team_same_session

# Development

正式工作树 4984dad28eb55418d1dd8ad8ee46803b5c005377。接手有 114 行 git status，保留既有修改及未跟踪 dev.mjs、共享模板、sources、Windows 和手册等输入。详见 .local/ARCH-PW-009/input 和 before。范围按 spec §7，禁止接触常驻实例。

隔离预登记（Mac arm64）仅 .local/ARCH-PW-009/，mysql:8.4.6、8.0.45、8.0.29、8.0.28、8.0.17、8.0.16，任务专用 archpw009-dev-<随机十六进制> 前缀容器、网络、维护镜像和卷，不开放宿主端口。执行前生成逐项登记。

补充预登记。仅在本任务 case/ 下挂载用户态稀疏镜像 disk.sparseimage（Case-sensitive APFS），目录 py、cs、db。每组独有 db.env 生成 pw<12hex> 标识，在 Docker 调用前落盘，项目 <id>db，容器 -mysql、-backend-1、-frontend-1，网络 _default、_web，卷 _backend_logs、_cs_private、_cs_logs、<id>-tls、-profiles、-evidence 及组合模板声明的依赖卷。镜像 <id>-backend:initial、<project>-{python,typescript,csharp,javascript}:dev。仅回环地址，py 与 cs 分别用 29511–29514 和 29521–29524，db 用 29531。所有隔离实测仅限本记录下的随机身份。

AC06 外置库模拟预登记。仅 .local/ARCH-PW-009/{prod,site}、archpw009-dev-0f1047840f4e-prod 前缀的 8.0.45、TLS 卷、数据卷、内网和同源 TCP 转发容器，回环 29541–29544。site 下保留生成的 external.json、每个候选版本、网络及卷记录。构建使用固定 Nginx 摘要和两端锁文件，独立网络，无宿主数据库端口。

回归预登记 case/{final,independent} 使用上述随机 Dev 和 database-only 命名规则，回环 29551–29554、29561。仅复用本任务的 8.0.16、8.0.17 合成实例做只读排序规则边界检查。

仅对上述两份已独立还原且已完成只读回退的 restore 副本做触发器拒绝复查。容器名为对应 SOURCE-bind[2]-probe，network none，复查后停止，不再将这两份 restore 副本用于回切。保留原始冷备和未开放写入的 candidate。

## DEV self-check

Development 为本会话 pw_development。以下 T 为仓库根 .local/ARCH-PW-009。除明确失败、被测拒绝和环境限制外，列明脚本和检查退出 0。Mac arm64、Docker Desktop Engine 29.7.2、Node 22.19.0、pnpm 11.11.0、.NET 10.0.403、Python 3.13.3。所有运行只对任务专属环境，未访问任何常驻数据库。正式仓库未运行实际 create、up 或迁移。

### AC01

- 参照 [MySQL 8.0.29 发布说明](https://dev.mysql.com/doc/relnotes/mysql/8.0/en/news-8-0-29.html) 和 da6c32f8a701 的 CREATE TRIGGER IF NOT EXISTS。保持运行 MySQL 8.x >=8.0.17，完整链入口另验 8.0.29。历史迁移和 C# FactStore 保持原样。版本与能力见 [存储手册](../../deployment/storage.zh-CN.md)。未对任意部分升级路径或所有补丁作兼容承诺。
- docker build -t archpw009-dev-0f1047840f4e platform-world/backend-python，维护镜像 sha256:cd6ad85a364c91ca7b3ee25b93e9c73f085f106b8d15dc584a10a3b39d76d1db。脚本位于 deployment/python-typescript，使用 backend-python/.venv/bin/python -B verify_empty_mysql.py --role dev --image 上述ID --version 版本 --scenario success。8.4.6、8.0.45、8.0.29 各 40 步到 e4122104c101，迁移用户锁定、撤权、必要定义者授权及 admin created。对应 T/run-版本.log，T/dev/archpw009-dev-后缀 下 resources.json 和 steps.jsonl。8.0.28/17/16 的原生 arm64 pull 退出 1，无匹配架构，改用 docker pull --platform linux/amd64 mysql:版本 模拟，--scenario minimum，均 preflight 退出 2、full_chain_requires_mysql_8_0_29_trigger_if_not_exists、零业务表，验证器退出 0。T/bounds.sh 对 8.0.16、8.0.17 同任务实例只读检查 utf8mb4_0900_bin 存在数为 0、1。此下限验证了排序规则和应用判定，没有在 8.0.17 跑完整业务。
- 镜像 ID 按版本、平台列出，另见 T/resources。

```text
8.4.6  b1ad8248d8 arm64 869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9
8.0.45 652b01f9f0 arm64 4af1f8815716546f5b12410f7621f37f93db8dd11a184706ef59111930b8c2ff
8.0.29 306893cbdc arm64 152cf187a3efc56afb0b3877b4d21e231d1d6eb828ca9221056590b0ac834c75
8.0.28 6a77bcc0b4 amd64 fc77d54cacef90ad3d75964837fad0f2a9a368b69e7d799665a3f4e90e600c2d
8.0.17 6dc875ce3d amd64 6d95fa56e008425121e24d2c01b76ebbf51ca1df0bafb1edbe1a46937f4a149d
8.0.16 8491ef9373 amd64 5d11283aee9b73509b737785e0ad79a2d9abf51f4abf3f221702a8add0e36bf2
```

### AC02–03

- 默认 Mac 工作区大小写探针拒绝，不回落卷。hdiutil create -size 8g -type SPARSE -fs "Case-sensitive APFS" -volname ARCHPW009 "$T/disk" 后以 -nobrowse -mountpoint "$T/case" 挂载，初试 APFSX 参数不受支持。使用 git ls-files -co --exclude-standard 选取工程文件与示例，tar 复制至隔离目录。新建单命令 create 避免状态丢失的 up 自动建空库。旧 Dev 原入口需原卷、原私有状态与 UUID，独立旧库保留原始 Compose，不探测用户环境。
- 分别于 case/py、case/cs 执行 node dev.mjs create python-ts 或 csharp-js，隔离内部 MySQL 未发布端口，登记 UUID 7e0208fe-019e-11f2-acaf-966687cf82da、7e020903-019e-11f2-94e0-ba999867c552。T/cross.mjs 分别检查匿名 401、admin 登录与角色、POST plans/upsert 后 GET plans/by-taskno，switch 对端、stop、up、rebuild、再读、stop。PW009-PY、PW009-CS 的业务键、remark、new 状态及 +08:00 创建时间一致，原密码仍可登录。T/{py,cs}.log、*-plan.log、*-switch.log。初试字典 POST Python 200/重复 409，C# 日常边界拒绝 403，改用双方均授权的 Plan。初次断言按原大小写失败，核对服务端规范化后仅重读，未重放写入。
- 首轮独立库 devuser 自动授权已移除，最终新库仅 root@localhost、空 schema。初次重启预检发现 Mac virtiofs 呈现 uid 0 和标准 mysql.sock 链接，修正为限定文件系统与精确链接。最终版 case/independent 执行 node database-only.mjs create 29561、stop、up、rebuild、stop 均成功，UUID 45f96e71-01a0-11f2-848d-02b2566f1f1f，见 independent.log。case/final 从 C# 首启、切换 Python、再切 C#，UUID 479f25d9-01a0-11f2-94f9-1ad54541a58c，C# 密钥摘要不变，见 final.log。后两项与前两项分轮覆盖，未把每一组合的全部交互在最终轮再跑一次。未用真实旧站点。

### AC04–05

- 同版源 b1ad8248d8 为 database-only，316c8f2e34 为追加 --layout dev 的共享旧卷与 TLS、合成私有文件。部署目录使用 python -B python-typescript/rehearse_storage.py rehearse SOURCE SOURCE-bind[2]，SOURCE 为 archpw009-dev-加后缀。初次 binary 列 UTF-8 解码失败，保留首个目标，改在容器内计算摘要，database-only 第二次用 -bind2。源冷备、独立 restore、断网 super_read_only candidate、停止候选、原挂载回退均 0。核验 UUID、时间、大小写、表和索引 DDL、行数及 CHECKSUM、用户与定义者，见 T/archpw009-dev-*.log。两份基线摘要依次为 828981ac7b87d2b203d01d044686789849a558f99131911daa71493855431f28、3409954ba433d2fc0fd69ca9db84b3eb11667fe16136927718c36b0895923489。
- T/probe.py 对两份独立 restore 复核 UUID、未授权触发写 1644、历史表仍为空，Dev 证书链及 mysql 主机名校验成功，见 triggers.log。未在离线候选上开启业务写入、运行应用登录或复刻完整旧版 Dev 启动器。仅原环境和新部署实际验证 API 登录及样本互读。失败后不自动清理或恢复写入。
- python -B python-typescript/test_rehearse_storage.py 9/9，T/negative.log。真实临时目录、受控模拟 Docker：错误目标、非空、链接、缺登记、权限、容量、运行中源、拷贝中断、恢复或切换后差异均拒绝，断言无误回切。未真实填满磁盘、注入破坏或在候选提交新写。

### AC06–07

- T/fixture.mjs create 新建 8.0.45 同任务外置库、私网与固定来源 TCP 转发，TLS 证书针对 mysql，UUID c8977ea9-019f-11f2-80a7-7e8116cf6b57。T/prod 的 external.mjs 仅为 Mac 适配副本，替换平台站点/私网入口和 Git 核验，T/external-test.mjs 以文件摘要检查同源快照 2b9ec51d612c16527150a41e9a50d1f647aab747，不是 Git 提交。其余 check、init-db、deploy、start、update-web、update-backend、rollback、stop 使用原逻辑。独立迁移后 fixture.mjs revoke 锁户收权。每轮 T/prod-api.mjs 复查 Web、独立 API、401、管理员、Plan 状态/时间/关键字段。Python 写 C# 读 PW009-PROD-PY，反向 PW009-PROD-CS，最终 head e4122104c101、plan_main 两行。Python vf5be1a963ba5 → v84fc218ab2db → v1694e180cb59 → v84fc218ab2db，C# v7b2c47bc18a3 → vfc998e8b746e → v760636632052 → vfc998e8b746e，见 T/prod.log、prod-update.log、update.sh。此为同一快照重新构建和回滚，未在实际 Linux/Windows 跨提交部署。
- T/source 隔离副本 node sources.mjs install python-ts 与 csharp-js 均 0，国内源真实安装，Docker 拉取和部分缓存构建。使用专属 DOTNET_CLI_HOME、NUGET_PACKAGES、pnpm_config_store_dir、UV_CACHE_DIR。原机无 pwsh，dotnet tool install PowerShell --version 7.6.0 --tool-path "$T/tools" --configfile "$PWD/platform-world/backend-csharp/NuGet.Config" 后，在副本 pwsh -NoProfile -NonInteractive -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId dev009，核验 510 文件，ZIP SHA256 B588EE07D8213941B02E311D1DE9CB67F8644A45565104FB60C9E811EDC51698。仅交叉打包，未运行 Windows。官方源只核对选择和锁，不宣称全量实际下载。
- PATH 加 T/tools，PW006_TEST_DIR 指向 T，node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs} 38/38，见 test2.log。case/py 中 uv run --frozen --no-sync python -B -m pytest -p no:cacheprovider tests/test_pw_production.py -q 首次缺配置退出 4，使用示例和不可达占位目标后 25/25 no_db，见 pytest.log。T/audit.py 逐文件 Node 语法、Python compile、Markdown 本地链接及 SHA256，git diff --check 均 0。dev、database-only、init-db、sources、verify_empty_mysql、rehearse_storage 无参数帮助 0。忽略规则命中 runtime。Dev、Prod 各自构建、前端模块和权限检查见对应日志。

## developer_handoff · ARCH-PW-009 r1

正式源码已整合于上述 HEAD 的未提交工作树。Development 仅写此 tasks.md 与下面 38 文件。T/handoff.sha256 自身 SHA256 为 fc931227135ae6778056230ee5a09907216a1827571e411fe6804ec9ce525b11。根目录 shasum -a 256 -c .local/ARCH-PW-009/handoff.sha256。fresh-context Verification 请独立复核同一快照和风险，另起登记的 QA 样本，禁止直接运行指向 Dev 资源的临时脚本。验收与发布均未授权。Win11、方德 Linux 挂载 ACL、启动重建、已有站点及原生实机须另验，真实迁移另批。宿主目录不区分大小写或 Docker 文件共享不满足要求时，默认新建不可用，沿用旧路径。共享检查依赖受控启动器标签和独占运维，无法排除绕过入口的外部进程竞态。模拟的旧 Dev 私有状态与完整历史站点仍有差距。

```text
e0b540a11a39d6bbd49d1deb182d1b2ef800276bb166fce6378fe4f2d5acb4f0  CODE_INDEX.md
878970cb4296c9bc6c2e7af4ada315d4d6b750fe5fa9fc5150459530f43101b3  platform-world/backend-python/common/mysql_compat.py
5299f2d9cc75df467b017e3e86df48590c204c3ec4fd7196f9bb4cd8479c1607  platform-world/backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py
e62902e02f06c744b0f89565e636e698f4e9c478ce2fe11deb87b1c9662a69f6  platform-world/backend-python/tests/test_pw_production.py
ab7e2080f14b097fcb3c72969bbdbba95a6da82c9992ea0d4542f70051f811ac  platform-world/deployment/README.md
097f4623d71775a7862c2f7328b90a36212b10a4521a952daf3839d5ae4e1749  platform-world/deployment/README.zh-CN.md
2983e012c2a75a62fbd23114e6b71bbe3c5985b6234aad0e05a80185a18cf0cd  platform-world/deployment/csharp-javascript/README.md
a1f82b9a8576520bc5d954f5a716fd8d4ca9e1100beb43fd8efb1538ebebe857  platform-world/deployment/csharp-javascript/README.zh-CN.md
02499a7184598104c9844dbebd7d56ee7af160895e4f88daff31a84e6eaf8da3  platform-world/deployment/database-only.mjs
dc6b0a5d6299daadc11dede359a1a0717bbbec280cf5161cb79c7f86f3c8cdde  platform-world/deployment/dev.mjs
c121c108290925baa8a56cbbfdc8312fd67a13e6dd4aaae6ac0eac8b231ffad0  platform-world/deployment/dev.test.mjs
917b6b57be8207456f76aaf742cc8b524d75adf5aec5f41575afee301f977d0a  platform-world/deployment/docker-compose.bind.yml
dda7c2d9cc64cf0de92d73547f52456cd4b6b62a7043dbef1c94fb6095f63478  platform-world/deployment/docker-compose.database-only.bind.yml
3ffdca6ccaa8763a5bb9e230c2a405150a07986cfc4c6d4b084f14b3845b5378  platform-world/deployment/init-db.mjs
b12967f6cdf51e0e4e7c23aaa157793c835f5d3bc25be51acb781e36d8e4da4e  platform-world/deployment/install.md
cd298bb04e0c8861f82ef04942a5a5d0a23b1a8cdb0d4900fe40335a2d3a0ed9  platform-world/deployment/install.zh-CN.md
d39d50d99bdfe6ec8c5d25ca0a9634218d30d3f3e00df7330c9773ba28a3e76d  platform-world/deployment/linux-dev.md
f951e76bee20a7b08f8667605e42acf48d5118d0fcb90253cc289ddad241abdc  platform-world/deployment/linux-dev.zh-CN.md
3fa241605b4fd01c514e734fb14563d90f17ae32cbe96bdbc07ef8dea2e52b9f  platform-world/deployment/linux-prod.md
ddc35d1bbd4b2870eb962bac98f38042d36f50ff7261d263d296254973a0c69b  platform-world/deployment/linux-prod.zh-CN.md
4dc5177aad1925ca19f4a44c4fbf535f2841ce9d3c1b6a82e4f876959569fb73  platform-world/deployment/mysql-policy.json
18b5a9d9836ca2e61d081fa20f6312fb6f0c55f57dd5c3ab599c91c3ac942b1d  platform-world/deployment/python-typescript/README.md
f6cf1fea72916cfcc6cb0a35292d4e7277ff679a006491a2d041d4748472cea8  platform-world/deployment/python-typescript/README.zh-CN.md
9060361466fc509f526c30c754f3a1e6a15d4ce153a170f1a93555e03a5c19be  platform-world/deployment/python-typescript/rehearse_storage.py
5dfae467c101e3651ebbcea41792f79e25d67f2b7043cb95e10db50e0819affc  platform-world/deployment/python-typescript/test_rehearse_storage.py
399f9247c2f70e810423ce74bed0f63273fcdea07d4afa7da9d3af9503d86897  platform-world/deployment/python-typescript/verify_empty_mysql.py
6f2f7a78410f2d1f8d319fc131e86e97e5909d79ca9283dc379e343d22950b6a  platform-world/deployment/storage.md
19d2993697753d67c8521bc2f9875ea9560d5e4f94c5fea25d82d3fb72d24c28  platform-world/deployment/storage.mjs
dcf860ecea18a9f528a276856bf17c37ff97d4557aa8b3cebddad54d4f29b6c5  platform-world/deployment/storage.zh-CN.md
079552541ebd6569656a40117f050417b3fd51d6dd53f4b6d9acbc3ef5adcf6c  platform-world/deployment/windows-csharp.md
98897f4f481313589ed8b317bec6a225a0f0ca2a5b40e29c7cc53d62c21b9b21  platform-world/deployment/windows-csharp.zh-CN.md
1962acaa49cf2e7b84979ccaf36d05fec66f48e2d9686260bde623cef216d21b  platform-world/deployment/windows/common.mjs
f4d06dcaf04f5010959cda90cc04a0784491ef207396831417f09b220947fb65  platform-world/deployment/windows/database.mjs
50afb8361923fa159b4bcf24ee7f5d16f43b0b046c486579ad9c9144a3d3b46c  platform-world/deployment/windows/external.md
8a5ae29537584ec78141ae9695a85e0a653502a16bf55358442e100a6e211968  platform-world/deployment/windows/external.zh-CN.md
d22d8348e64f0d4353a1f7a65421fc087328fc031a003fe253a04fdf6e459ded  platform-world/deployment/windows/pw.ps1
ff42fc2b877c05a959476bbf5b274d511323fae0afd02a29fb69c501e6df3292  platform-world/docs/python-typescript-development.md
a7435e991a909b7987a24dc759510e10ec660729f579fb9080e508a03c58e313  platform-world/docs/python-typescript-development.zh-CN.md
```

### 临时资源收尾

45 个登记容器均 exited，T/stopped 与 T/resources 保存逐项名称、39 个卷、22 个网络、18 个任务镜像标签及 MySQL ID，另有公用只读镜像缓存。临时 --rm 助手、负例目录已回收，未清理原卷和备份。T 整体留作复核，包括隔离源码、工具、缓存、证据、合成私有文件、冷备、交叉包和站点。T/disk.sparseimage 仅挂 T/case，正常 hdiutil detach 报资源忙 16，lsof 显示虚拟化进程只读句柄。不停止共享引擎、不强制卸载。待终验、证据持久化和复核无依赖后，逐项核对登记归属，定向回收本任务容器和网络、卷、专属镜像，正常卸载稀疏镜像后再清退 T。禁止在挂载中递归清理、全局 prune 或删除其他任务资源。

## QA1 退回后同 r1 返工登记

以 checklist.md F01–F05 为准，不修改 QA1 结论。T/r2 仅用于本轮，旧快照 T/handoff.sha256 原样保留。case/r2py、case/r2cs 以及 case/r2legacy 仅复制允许源码与示例，新 Dev 项目、卷、网络和镜像命名规则沿用前述登记，端口分别 29611–14、29621–24、29631–34，独立库在 r2py 使用 29615。旧布局仅本轮 verify_empty_mysql.py 创建，按 archpw009-dev-<随机十六进制> 文件夹登记，Dev 真实项目 pw<12hex>db 及对应专属 TLS、私有卷、应用和内网。冷迁移只用此次登记的两个源，目标为 case/SOURCE-bind[数字]。版本下限仅使用本任务已登记的 8.0.16/17 隔离容器及新合成 schema 夹具，不连接其他环境。全部证据和脚本保留在 T 内。

Docker 自动池已满。失败项目 pw1dad50ad79dedb、pwf5b2793d94acdb、pwd3e225e17eefdb 不重放，保留 case/r2*-pool 与 r2/*-pool.log。新副本仅追加 IPAM，内部 10.246.91.0/24–10.246.96.0/24，web 10.246.101.0/24–10.246.103.0/24，不改引擎。进入旧布局演练以独立显式 --subnet 传递 10.246.94.0/24 和 10.246.95.0/24。

追加登记仅供触发行为复核的 archpw009-dev-{18fcccc294,e8488ba840}-bind-probe，network none。回退完成后只挂对应独立 restore，不开放 candidate，不复用 probe 副本做回切。

### 同 r1 第二轮 DEV self-check

QA1 的 qa_failed 和 F01–F05 保留在 checklist.md，原交接文本 T/r2/tasks-qa1.md SHA256 1c016acf0774d992bf4143cc37e3f80fee2d254478f81c57d38f74e2d67ff695。以下均为 Mac 隔离复测。T/r2 缩写 R，脚本使用本轮专属 ID、写入合成数据，禁止直接重放。复验请新登记目录、网段、项目、合成凭据和端口。

- F01、AC02。dev.mjs 在移除应用和改写 pair 前检查私有状态，读取已登记旧 cs_private 中的原配置与 CA，核对身份、连接和原两份密钥。新布局两个组合都查密钥文件。T 下 sh r2/run.sh py 和 cs 均退出 0。分别 create python-ts 与 csharp-js，完成各 40 步且只引导一次，写入 PW009-PY 和 PW009-CS，临时移开密钥文件后 switch 退出 1，pair 不变，原组合仍可登录和读取。复位后换端、stop/up、rebuild、stop。每次校验匿名 401、admin 登录 200、角色、同键 remark、new 和 +08:00。见 R/{py,cs}.log、cross.mjs。R/coexist 是同一时段三个 healthy 的 inspect 与查询，Dev UUID a66edace-01a2-11f2-a13d-76c6f8cabcb4 和 9f92557c-01a2-11f2-871a-fedfd4104846 无宿主映射。独立库 node database-only.mjs create 29615 退出 0，UUID 9e6b0c77-01a2-11f2-9da4-eafcc19cc033，仅 127.0.0.1。三个 bind 来源各异。
- F02、AC03/04。后端 .venv/bin/python -B 运行 deployment/python-typescript/verify_empty_mysql.py --role dev --image sha256:cd6ad85a364c91ca7b3ee25b93e9c73f085f106b8d15dc584a10a3b39d76d1db --scenario success --layout dev 或 database-only，分别追加 --subnet 10.246.94.0/24、10.246.95.0/24，均退出 0。登记 SOURCE 分别 archpw009-dev-e8488ba840、archpw009-dev-18fcccc294，旧 Dev 使用 pw531a2470d6b8db、原卷、CIDR、identity.txt、ready、pair、migration.jsonl、TLS 和 C# runtime。两者只在首装创建 PW009-COLD。相同 Python 运行 rehearse_storage.py preflight SOURCE SOURCE-bind 和 rehearse SOURCE SOURCE-bind 均退出 0。初次 Dev 预检因镜像不带 cmp 退出失败，在启动前改用 shell 比较再验。R/SOURCE.log 原库、restore、candidate 和原挂载回退均通过真实 FastAPI ASGI 及应用账号登录、角色和 Plan 样本校验，时间分别 2026-12-27T11:10:50.469736+08:00、2026-12-27T11:10:50.848142+08:00。指纹前缀 03b1be3dc4ff、037e0cd17ffb，包含结构、索引、数据计数及校验值、授权和触发器，独立重算 cold.sha256 均 OK。R/probe.py 退出 0，两个 restore 的保护触发器均拒绝 1644，历史表 0 行，Dev 证书与主机名校验通过，见 R/triggers.log。
- F01/02 旧入口。T 下 sh r2/legacy.sh 退出 0。从冷备 private 恢复应用文件到 case/r2legacy/.local/pw-dev，原卷 up csharp-js、switch python-ts、rebuild csharp-js、stop/up csharp-js、stop。R/legacy.mjs 逐次核对原 UUID、两份密钥摘要与还原文件一致，四轮 HTTP 401、登录和读取 200，核对角色、键、remark、priority、状态和完整创建时间。sh r2/negative.sh 退出 0，暂移合成卷 runtime.json 后切换退出 1，原 pair、后端容器 ID 不变，复位后原登录和业务样本通过。见同名日志。实际双后端运行在旧挂载，独立 bind 恢复和候选使用受限只读 API 探针及 C# 文件比对，未开放候选业务写入。
- F03、AC05。rehearse_storage.py 在创建目标或启动源前核对源登记、镜像和命令、入口、网络、冷停、UUID 与私有状态，静态解析 Alembic 单线图并逐条比较完整 completed 记录。后端 .venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py 退出 0，15/15，见 R/test.log。未知参数、入口、错误源、失败及重复步骤、缺失目标父目录覆盖 preflight 和 rehearse，拒绝时目标不存在，start、tar 调用均 0。其余模拟覆盖目标占用、权限、链接、登记、活跃写者、空间、拷贝中断、还原失败和新增写入。最后两项确认只启动一次源，停候选，不回切。新增写入为模拟摘要变化。按 storage 双语说明恢复原登记和文件、隔离写者或补容量，保留现场换新后缀演练。出现写入或结果未知时两侧隔离，按键、时间与日志对账，另批补偿和恢复。
- F04、AC01。python3 -B T/r2/min.py 退出 0，登记的 8.0.16、17 各建单模块合成夹具。调用实际 async_source_registry，.16 读及注册均 503，SQL 事件无 DML 且行数不变，.17 列表与投影读取通过，见 R/min.log。未推及全模块。沿用首轮完整链 8.0.28 预检拒绝与 .29 成功。仅空库维护助手有该入口保护。直接 Alembic 不经过助手，移除部署总览裸升级命令，已有库含 da6c32f8a701 必须另批且 DBA 在 DDL 前人工核对至少 8.0.29，没有改历史迁移。
- F05、AC07。README、install、storage 双语同步 Node 必需、旧卷和 UUID 确认、仅启动原容器、缺失即停、维护版本与恢复步骤。正式工作树 node --test platform-world/deployment/{dev.test.mjs,sources.test.mjs,windows/checks.test.mjs} 退出 0，38/38，环境同首轮，R/node.log。python3 -B R/audit.py 静态编译、Node 语法、相对文件链接检查退出 0，仅沿用 init-db.mjs 文件末尾空行提示。git diff --check -- platform-world/deployment 退出 0。AC06 沿用首轮 8.0.45 Prod 与原生包实测，本轮未改 Prod 入口。

### developer_handoff · ARCH-PW-009 r1 · QA1 返工后

正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，未提交，已整合。原 38 文件清单路径不变，本轮只更新 deployment 下 dev.mjs、python-typescript/{verify_empty_mysql,rehearse_storage,test_rehearse_storage}.py、README/install/storage 各中英文两份，另写本 tasks.md。R/handoff.sha256 自身 SHA256 2149cdc3ad0ea55f732c091ddb7c9bffa1c4619f10f26fadf1aa8908c1a86c5c。根目录 shasum -a 256 -c .local/ARCH-PW-009/r2/handoff.sha256 全部 OK。三副本 dev.mjs、storage.mjs、database-only.mjs 与正式版 cmp 一致。测试副本仅为端口选用隔离配置，docker-compose.dev.yml 和 r2py 的 docker-compose.database-only.yml 另指定上述 IPAM，正式模板未添加测试网段。请 fresh-context Verification 从该快照独立复验。旧样本为按旧状态合同构造的合成站点，不代表用户真实站点。首轮平台、网络、文件系统和授权限制仍适用。未探测真实数据库，真实迁移、Win11、方德实机、最终验收和发布均待另行处理。

### 本轮临时资源收尾

R/resources 新增 19 个容器、22 个卷、8 个网络和 16 个任务镜像标签。R/stopped 合并两轮 Development 逐项核验 64 个容器均 exited。临时 --rm 助手已回收，缺失文件演练均已复位。T 包含两轮证据、隔离副本、合成数据、已挂载 T/case 和工具缓存，随登记的 Docker 资源保留供独立复验。终验后证据持久化、确认无依赖后按首轮规则逐个清退，正常卸载后方可清理镜像文件，禁止强退或全局清理。

## QA2 退回后同 r1 返工登记

仅复用 T/r2 已登记合成源及 case/r2legacy、r2py、r2cs 站点。T/r3 记录命令与证据。两源追加隔离目标 SOURCE-bind3，各自仅创建同名 -restore、-candidate 及无端口 --rm 校验助手。出现不确定结果保留现场，不重放写入。

追加登记两个 SOURCE-bind4 及 -restore、-candidate。bind3 独立库的只读恢复中 HTTP 成功输出与异步日志相连，结果比对拒绝，已自动停恢复端，未启动候选。改用一次写出完整独立结果行后新建目标复验，不覆盖旧目标。

SOURCE-bind5 仅供最终预检，不创建目录或容器。

### 同 r1 第三轮 DEV self-check

保留 QA2 的 qa_failed。T/r3 记作 S。前轮 tasks.md 留在 S/tasks-qa2.md，SHA256 b535db61f835f1e132b2aa3d52bcbd80f42de3c7a1b27054f89755be50a07590。未更改 spec.md、checklist.md 或前轮快照。

- F06、AC04/05。rehearse_storage.py 在创建目标前检查启动对象、环境、网络 ID、读写挂载、卷驱动和选项。对站点私有目录逐文件计算摘要，核验 Python 必填项、JWT、数据库连接与权限模式。Dev 仅以只读挂载检查站点、TLS 和 cs_private 三处 CA，OpenSSL 校验证书链、mysql 主机名及叶证书与私钥配对，C# 原配置核验身份、Daily、连接和两项独立规范 Base64 32 字节密钥。在源启动、打包、恢复和候选验证前后以及原卷回退前复核私有状态，摘要仅在进程内比较。
- 使用第二轮 SOURCE 和相同命令格式，执行 preflight 和 rehearse。S/SOURCE.log 的 Dev bind3 回退成功，独立库 bind3 因认证输出与日志混行在恢复后停止，日志所示时间相同，未开放写入、未启动候选。verify_empty_mysql.py 仅将结果行改为单次写出并加独立换行。两库改用 bind4 后分别退出 0，S/SOURCE-4.log 均有源、还原、候选和回退四次相同的管理员及 Plan 验证，指纹与第二轮一致。四个 bind3、bind4 目录重新执行 shasum -a 256 -c cold.sha256 均成功。随后补齐 app.env 的 APP_NAME、APP_VERSION、DEBUG、JWT 算法及有效期、空 root 设置、MySQL 主库与时区等前置条件。最终版针对同两源再次 preflight 到 bind5，均成功且目标不存在，见 S/final.log。完整 bind4 回退在这些额外前置条件加入前完成，后续步骤未改。
- F07、AC02/03/05。dev.mjs 以原 init-db.mjs prepare、init-dev、原 Compose、settings.py 和 runtime 的实际输出为依据，支持原带引号模板和演练文件。检查目录、私有文件、Python 必填环境、身份登记、镜像、入口、命令、MySQL 服务标签、启动参数和状态、实际读写卷与 TLS 挂载、原卷独占、内部网络 ID 与 CIDR、证书和原 UUID。只对已存在同 ID 的 MySQL 执行 Compose start --wait。卷或容器缺失时不创建替代物。恢复条件见双语 storage 说明，保持原组合，按授权排除占用、恢复可信对象后再核验。旧 Python 站点从未配置 C# 时仍禁止自动生成新身份。
- Mac 隔离实测 T 下 sh r3/legacy.sh 退出 0，原 C# up、切到 Python、重建 C#、stop/up、stop，R/legacy.mjs 比对两把密钥、管理员登录、401/200、Plan 和时间四次一致。两个新布局 sh r3/up.sh py 和 cs 退出 0，各复读对端样本并停止。追加前述环境前置条件后，再次使用相同站点和 S/final.sh、S/up.sh 复查。仅使用前轮指定 IPAM 的副本，未重建库或提交新业务写入。
- 运行第二轮相同 Node 命令 39/39，后端 .venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py 17/17，均退出 0，S/node.log、S/test.log。Node 内存沙箱无 Docker 和写权限，完整对照抵达 Compose config，链接、JWT、必填项、错误有效期、挂载、镜像、命令、占用、来源、网络、CA、发布端口和服务配置错误均在任何 Compose 和写操作前拒绝。恢复脚本的离线 Dev 正例通过预检，CA 缺失或错误、任一 C# 身份/模式/连接/密钥错误及同钥、缺 JWT 均在预检与执行阶段拒绝，目标不存在，start 和 tar 调用均 0。中间 18 项版本的冗余逐字段用例已合并到完整流程。S/audit.py 编译、Node 语法和相对链接检查通过，仅沿用首轮末尾空行提示。git diff --check -- platform-world/deployment 退出 0。其他 AC 证据及限制沿用前两轮。

### developer_handoff · ARCH-PW-009 r1 · QA2 返工后

正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，已整合、未提交。上轮 38 个路径不变。本轮仅更新 deployment 下 dev.mjs、dev.test.mjs、python-typescript/{verify_empty_mysql,rehearse_storage,test_rehearse_storage}.py 和 storage 双语两份，另写本 tasks.md。S/handoff.sha256 自身 SHA256 31d4d7c2e926f767d2f78c2aa767ce1968e239d5bb25cb0a2d67760b47133d3b。根目录 shasum -a 256 -c .local/ARCH-PW-009/r3/handoff.sha256 全部 OK。旧站点与两个新站点 dev.mjs 分别 cmp 一致。最终 S/final.sh、S/up.sh py 和 cs 均退出 0，见 S/final.log、S/py-final.log、S/cs-final.log。旧卷 C# → Python → C# 三次登录和原样本 200，密钥一致，两个新站点均可重新登录并读取对端样本。请 fresh-context Verification 独立复验本快照。旧站点仍为隔离合成复刻，检查依赖独占运维，不能消除外部进程并发替换对象的风险。未接触现有 database-only 或 Win11。真实迁移、目标实机验证、验收和发布未获授权。

### 本轮临时资源收尾

S/resources 新增 7 个测试容器，无新增持久网络或命名卷。S/stopped 合并三轮 Development 逐项检查 71 个容器均 exited。临时助手及离线测试目录已自清。T 下的脚本、隔离副本、证据、冷备和失败现场及已登记 Docker 资源保留至终验、证据持久化和复验无依赖后定向回收。T/case 仍挂载，正常卸载后再清理镜像文件，不停止共享引擎或强制卸载。

## QA3 退回后同 r1 返工登记

T/r4 仅用于本轮验证。复用前轮 T/case/r2py、r2cs、r2legacy 与已登记两源，SOURCE-bind6 验证预检及恢复、各自仅追加 -restore 和 -candidate。--rm 只读校验助手均无端口、network none。仅操作本任务合成数据。

追加登记 T/case/r4new 首建回归。仅复制第二轮任务副本 platform-world 源码与示例，内网 10.246.97.0/24，Web 10.246.107.0/24，回环 29641–44。由 create 生成 pw<12hex>db，项目镜像、应用容器、MySQL 及对应卷与网络沿用前述登记规则。

SOURCE-bind7 只读预检登记，不创建目标。

### 同 r1 第四轮 DEV self-check

保留 QA3 的 qa_failed 和此前各轮事实，T/r4 记作 U。U/tasks-qa3.md SHA256 04d13ac3845685f2f50eebe8170c1023beb98981dc786fb03595067989575802。未修改 spec 或 checklist。

- F08、AC02–05。新增 deployment/python-typescript/validate_settings.py，在已登记维护镜像里通过 --network none、--read-only、--pull=never、只读 app.env 与 stdin 运行，清除继承环境，先加载真实 Settings 再验证 Compose 解析的 Python 覆盖项，校验 /api/v1、数据库身份、时区、引导关闭和权限模式。Dev 使用源码挂载的 settings.py，恢复使用该维护镜像中实际探针消费的 settings.py。恢复探针改用只读 /app/.env，校验和使用一致。脚本不加载 main、不连接数据库、异常仅保留字段和类别或通用错误。新站点首次校验在构建维护镜像后、准备 MySQL 和证书前。已登记站点在启动库、复制前端文件或替换应用前检查。恢复预检和正式执行均在创建目标和启动源前检查。
- F09、AC02/05。dev.mjs 对新旧站点共用实际容器与证书核验。新 bind 另核原 storage.json、路径标签和实际来源，数据库端口禁发布，确认镜像、入口、参数、身份、账号来源、私网、TLS 卷与 CA、证书链及密钥配对。已有 C# 私有卷时核对配置、CA 与原两份密钥。已有站点仅 start 核验的原 MySQL 容器，不补建、不重写 storage.json。缺失原容器或登记维护镜像须先恢复原对象，不能恢复时另行评估，禁止直接 Compose up 或重新初始化。双语 storage 和 linux-dev 已同步。
- 同第三轮 Node 套件 40/40，后端 .venv/bin/python -B platform-world/deployment/python-typescript/test_rehearse_storage.py 19/19，退出 0，U/node.log、U/final.log。Python 夹具复制项目 settings.py 至任务临时目录，从 model_fields 枚举 15 个必填字段逐一删除，另测错误前缀、非法整数、worker 为 0、带引号正常模板和环境覆盖，执行真实校验脚本。模拟故障的预检与正式分支拒绝时无目标、无 start 或 tar。Node 双布局模拟错误证书、CIDR、镜像、端口、移除 TLS 挂载及其他不匹配，断言不会 start、up、rm 或写入。错误挂载和发布端口使用模拟，未对实际容器改挂载或开放端口。
- 实际隔离拒绝。T 下 python3 -B r4/negative.py r2py 和 r2legacy 各退出 0。停机状态逐项暂改合成文件并在 finally 还原，缺 API_V1_PREFIX、/other、BACKEND_WORKERS=0、LOG_MAX_BYTES=bad、无效 PEM、不同 CIDR 共 12 次 switch 均退出 1。逐次确认三容器 ID、退出状态和 StartedAt、站点文件与 cs_private 中 runtime 和 CA 摘要一致，见 U/*-negative.log。此后 sh r4/legacy.sh 在旧卷 C# → Python → C# 三次登录和原样本、密钥核对成功。sh r3/up.sh py 恢复新站点并复读成功。两者均退出 0，见 U/legacy.log、restored.log。
- 实际双向切换。T 下 sh r4/check.sh py 和 cs 各退出 0，分别 C# → Python → C#、Python → C# → Python，逐次登录、401/200、原业务键 PW009-PY、PW009-CS、备注、状态、时间和对端回读成功。另执行 sh r4/create.sh 退出 0，项目 pwb151d7039294db、UUID 34945c12-01a7-11f2-ac7f-e2812ade05f7。node dev.mjs create python-ts 单命令完成 40 步及 admin 引导。Python 写 PW009-NEW-PY，切到 C# 登录回读相同业务键、备注、new、2026-12-27T11:42:10.014325+08:00。见 U/{py,cs,create}.log，数据库不发布端口，应用端口仅回环。
- 两个前轮合成源按同样的 Python 命令 preflight 和 rehearse SOURCE SOURCE-bind6 分别退出 0。原卷、恢复、候选和回退四次登录及样本时间一致，两个 cold.sha256 重算通过，见 U/SOURCE-6.log。随后将恢复的 app.env 身份字段解析改用后端锁内 dotenv_values(interpolate=False)，支持原模板引号，完善脱敏错误。最终版两个源 preflight 到 SOURCE-bind7 均退出 0 且无目标，见 U/SOURCE-7.log。带引号模板的模拟恢复预检和真实 Settings 同样成功。bind6 完整回退在此解析调整前完成，实际探针和恢复流程未再修改。
- python3 -B U/audit.py 静态编译、Node 语法及相对链接核验通过，保留原 init-db.mjs 末行提示。git diff --check -- platform-world/deployment CODE_INDEX.md 退出 0。四份测试副本 dev.mjs、storage.mjs 和 validate_settings.py 与交付版 cmp 一致。隔离副本仅使用专属端口与显式 IPAM，正式模板未引入测试网段。

### developer_handoff · ARCH-PW-009 r1 · QA3 返工后

HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377 未提交正式工作树，已整合。范围为前轮 38 个文件加 deployment/python-typescript/validate_settings.py。本轮另更新 CODE_INDEX.md、deployment 下 dev.mjs、dev.test.mjs、python-typescript/{verify_empty_mysql,rehearse_storage,test_rehearse_storage}.py、linux-dev 和 storage 双语各两份及本 tasks.md。U/handoff.sha256 自身 SHA256 411eee964a7bb88de86c04f0277eb1f91818b8c7260c1dbf7346dc157dd2818f。根目录 shasum -a 256 -c .local/ARCH-PW-009/r4/handoff.sha256 全部 39 文件 OK。请 fresh-context Verification 复核该快照。首装回归本轮从 Python 组合启动，C# 首装沿用此前实测。仅 Mac 隔离复测，维护镜像和原 MySQL 容器需保留，仍依赖独占运维，不能排除恶意并发替换。未访问任何真实库。Win11、方德实机、真实迁移、发布和终验均待另行处理。

### 本轮临时资源收尾

U/resources 新增 7 个容器、6 个命名卷、2 个网络和 5 个镜像标签。U/stopped 按四轮登记逐个核对，78 个 Development 容器均 exited。临时 --rm 助手及离线临时目录已回收，临时故障文件均复位。T、已登记 Docker 资源与挂在 T/case 的稀疏镜像保留供独立复验。终验后证据持久化、确认无依赖再按登记逐个清退，正常卸载后再清理镜像文件，禁止强制卸载或全局清理。

## QA4 退回后同 r1 返工登记

T/r5 仅用于本轮测试。复用 T/case/r2py 的独立库、Dev，r2legacy 原卷 Dev，r2cs 作为同任务错配对照。仅对 r2py 的独立库按现有模板重建原项目 MySQL，原挂载和网络保留。用合成 PW009 样本核验持久性。不新增独立项目，不访问其他环境。

追加登记仅用于首装新登记与故障诊断验证的 T/case/r5db，从隔离副本复制部署来源，专属显式 IPAM 10.246.98.0/24，回环 29655。项目 pw<12hex>db、同项目 -mysql、_default 及专属 bind，不使用其他实例。

### 同 r1 第五轮 DEV self-check

保留 QA4 的 qa_failed 及历史记录。T/r5 记作 V，V/tasks-qa4.md 的 SHA256 为 1693a05720e47d34dda1b7bfb3fe2380f3656828328503cbf9fc28ce33aa5c4e。未修改 spec 或 checklist。

- F10、AC02/03/05。新旧 Dev 和独立库将控制与诊断放在数据库身份和实际对象核对之后，按已验证的容器 ID 停机或取日志，status 仅输出核验对象的名称、状态及运行时健康度。Dev 检查 identity、ready、pair、项目成员、服务与镜像。新布局还检查两种目录及登记、数据来源、网络、实际挂载及 UUID。独立库不再从未经核验的 db.env 选择控制项目。应用配置错误、健康异常和空间不足不直接阻断已知归属的诊断。首装未写入 UUID 前新登记显式 pending，只允许有同一对象归属证据时诊断或停机。身份不明或原容器缺失时保留现场，从可信备份恢复原配置、权限和对象，再核对端口、UUID、授权和样本。无法核实时另行安排恢复。
- F11、AC03/05。独立库交叉检查私有普通文件、项目、原始配置、容器标签、镜像、入口、命令、唯一 bind、网络对象与实际端点、回环发布和启动状态。排除额外项目对象，解析实际 Compose 模型后才允许操作。up 仅 start 原容器，rebuild 仅在原对象和配置无误后显式替换，不替代端口变更或凭据轮换。启动后以实际容器 ID 核验版本、UUID、时区及实际回环端口，只在首次登记 UUID 时保存 storage.json，已有登记不再覆盖。新旧 Dev 在应用替换前检查当前成员，包装入口 dev.sh、dev.ps1 直接委托 dev.mjs。复核 init-db.mjs 对共享挂载检查的调用及 Windows 独立状态入口的 identity 检查。未操作真实环境。
- T 下 python3 -B r5/sample.py seed 只在独立库 pw2688f26a7435db 精确检查原登记、空 schema、UUID、挂载、29615 和网络后手工建立一张合成探针表并写一行。此动作与库的自动启动分离。sh r5/launch.sh r2py 和 r2legacy 分别启用 C# 并核对登录、权限、原 Plan 和 status、logs。V/seed.log、r2py.log、r2legacy.log 均退出 0。
- T 下 python3 -B r5/negative.py 在两个 Dev 和独立库同时运行时做 84 次故障注入。覆盖错项目 db.env、文件链接、缺 identity、ready 链接、缺失或链接 storage.json、独立库错误密码和端口。两种 Dev 逐个调用 stop/status/logs/up/switch/rebuild，独立库调用 stop/status/up/rebuild。每项退出 1，无标准输出。每组在 finally 复位合成文件并核对全部站点私有文件摘要和四项目容器 ID、状态、StartedAt 一致。V/negative.log 和最终版复跑 V/negative-final.log 均退出 0。未向其他项目发出控制或日志请求。
- sh r5/cycle.sh 退出 0。独立库 stop/status/up 保持容器 ID 前缀 0903702e2708，显式 rebuild 后为 0c9f8ba55715。三次回读均为 127.0.0.1 的 29615、UUID 9e6b0c77-01a2-11f2-9da4-eafcc19cc033、PW009-DB、9、2026-12-27 11:52:15，只有一行。同一时段两个 Dev 健康、无 MySQL 发布端口，均可登录读取原样本。sh r5/final.sh 退出 0，实际复验故障恢复后停独立库不影响 Dev，分别核对应用日志、匿名 401、登录与样本 200、stop 后状态与日志。日志内容重定向丢弃，仅记录退出结果。见 V/cycle.log、final.log。
- sh r5/clean.sh 退出 0。全新独立库 pw917f2ebd67d9db 使用 create 29655、status、stop、status、up、stop，实测两次均为 127.0.0.1 的 29655 和 UUID 4165c9be-01a9-11f2-89dd-62f92fe6eac1，见 V/clean.log。未对该库做业务初始化。
- 同第四轮 Node 命令退出 0，41/41。自动化模拟额外覆盖非法入口与命令、实际或配置的端口变化、网络 ID、嵌套挂载、额外项目成员、错项目与缺登记、健康异常和首装中断的控制边界。未真实开放非回环端口、替换为错误镜像或破坏运行时挂载。后端 .venv 的 Python -B 运行 test_rehearse_storage.py 退出 0，19/19。V/node.log、test.log。python3 -B V/audit.py 检查语法和相对链接通过，原 init-db.mjs 末行空行提示保留。git diff --check -- platform-world/deployment 退出 0。未更改恢复演练、版本策略或 Prod 入口，其他 AC 沿用前轮证据。

### developer_handoff · ARCH-PW-009 r1 · QA4 返工后

正式工作树 HEAD 4984dad28eb55418d1dd8ad8ee46803b5c005377，已整合，未提交。39 路径未变。本轮仅更新 deployment 下 database-only.mjs、dev.mjs、dev.test.mjs、storage.mjs、storage.md 和 storage.zh-CN.md 以及本 tasks.md。V/handoff.sha256 自身 SHA256 f62f1d9f5e09f0910959beeb4dcdb308fb050ed13db96d7a14091ece39b3ece9。根目录 shasum -a 256 -c .local/ARCH-PW-009/r5/handoff.sha256 全部 39 项 OK，r2py、r2legacy、r2cs 和 r5db 副本三份运行脚本分别 cmp 一致。仅在隔离副本指定 IPAM 和端口。请 fresh-context Verification 独立复核。日常控制依赖原容器与可信登记，不能阻止绕过入口的并发替换。Mac 合成环境之外的真实库、Win11、方德、实际迁移、发布和终验仍待另行处理。

### 本轮临时资源收尾

V/resources 新增 1 个独立库容器和 1 个网络，无新增命名卷。前轮独立库原容器由限定 rebuild 替换，仍沿用同一名称、原 bind 和网络。V/stopped 按五轮登记逐一复核 79 个 Development 容器全部 exited。临时助手、离线测试目录已回收，临时故障配置均复位。T、登记资源、合成探针数据与 T/case 挂载保留至终验、证据持久化和复核无依赖后逐个清退，正常卸载后再清理镜像文件，不强制卸载或全局清理。
