Task ID: ARCH-PW-006
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r3 C 离线实现及静态证据交接，缺件实测暂挂，r2 A+B 历史交接及终验继续保留
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Windows 单机统一部署与运维 r3 C，保留 r2 A+B
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner

## 执行范围

2026-12-23 按 [r2 第 5 节](spec.md) 批准记录执行 A+B。正式工作树基线 fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。保护并行任务，不读取真实 env、不访问 GitHub、3307、C# 或现场。C、D 未批准。

1. AC1 先实现入口、互斥、外部状态、配置验证和双语说明，静态与拒绝分支自检。
2. AC2 复用两组生产 Compose、database-only 私网、init-db.mjs 模板、verify_empty_mysql.py 的授权与收权机制。独立受限数据库和迁移窗口。
3. AC3 按前端分别核对默认与启用配置，记录 HTTP、浏览器与数据库证据。
4. AC4/5 单库停写备份、独立恢复、更新与回退、版本与资源证据核对。

## 开发资源与检查

- 目录为仓根 .local/ARCH-PW-006/dev/mac/python/{ts,js}/r1，回环端口依次 28661、28662。模拟状态为 site；每次创建前在该目录下登记随机标识、容器、卷、网络和挂载。验收前保留，交接前停服务，验收后按标识逐项清退。便携工具由协调会话管理。
- node -v、pnpm -v、docker context show 均 0，22.19.0、11.11.0、desktop-linux。沙箱直连 Docker 被拒，经授权 docker --context desktop-linux info --format '{{.OSType}}' 为 linux。定向 image inspect 本地 mysql:8.4.6、Nginx 及 Python 摘要存在，uv 精确镜像未列出，待核对离线构建路径。

## 实施和自检结果

### 文件及身份

- 正式源码已整合到上述 HEAD 上的未提交工作树。新增 platform-world/deployment/windows/ 下 pw.ps1、operations.mjs、common.mjs、build.mjs、application.mjs、application.yml、database.mjs、database.yml、backup.mjs、recover.mjs、checks.test.mjs、[README.md](../../deployment/windows/README.md)、[README.zh-CN.md](../../deployment/windows/README.zh-CN.md)。目录所有 13 文件按文件名排序，将“文件名:内容 SHA256 加换行”拼接后取 SHA256 为 0a509e143df92f02a7560a9188f406f2705b1f472027ddba9d4b3dc4c09843e4。
- 仅同步入口的文件为 CODE_INDEX.md，根、platform-world、其 deployment、deployment/python-typescript、backend-python、frontend-typescript、frontend-javascript 的 README.md / README.zh-CN.md，以及 platform-world/docs/python-typescript-operations.md / python-typescript-operations.zh-CN.md。并行 C#、JS 本地启动的其他差异不归本任务；未改 JS Vite、生产样例或业务代码。原生产 Compose 和 database-only 保持原样。复用 init-db.mjs 的模板派生、独占判断、最小授权及 verify_empty_mysql.py 的维护窗口做法，沿用 Python 维护入口。新入口没有调用旧助手的随机明文管理员输出流程。
- 实测命令以下用 D 表示仓根 .local/ARCH-PW-006/dev/mac/python、M 表示 .local/ARCH-PW-006/development/mac/python/shared/matrix，V 为 ts 或 js。开发在 macOS ARM64、Docker Desktop desktop-linux 本地 Unix 端点、Linux 容器执行。协调会话提供任务内 PowerShell 7.6.11。禁止 GitHub，原 ghcr.io/astral-sh/uv 精确镜像本机不可用。演练快照仅对 Dockerfile 的 COPY --from 来源改用协调会话校验过的 PyPI Linux ARM64 uv 0.7.8（wheel c058ee0f8c20b0942bd9f5c83a67b46577fa79f5691df8867b8e0f2d74cbadb1，任务镜像 pw006-coord-uv:0.7.8-arm64，ID sha256:b40778d4cfeafcaf61b9e0117d73baa4fee63355d03f62cf4ce8736c1c0c2b2f）。未验证原 GHCR 制品、Windows 或 x64。生产 Dockerfile 未改。
- D/snapshot.mjs 以 git ls-files 和本轮交接文件建立含空格、中文的可审计快照；每份 snapshot.json 保存 HEAD、原 Dockerfile SHA256 及逐文件摘要。模拟用户状态保存在快照外。D/run.sh 仅设置进程级便携 PowerShell、测试目录和假 VITE 地址、未知 VITE 键及 COMPOSE_FILE 覆盖，从权限受限的 stdin 输入合成密码。每轮实际均调用快照中 pw.ps1。生产 Windows 模式使用干净 Git 提交、实际 HEAD 确认、ACL 和 DPAPI。Mac 测试密钥为独立 0600 文件，不能代证 DPAPI。
- 入口裸跑、help、-Help、--help、-h 返回 0；C# + TS、C# + JS、非 install 选型、未知动作、非法前端均退出 1。设置 PW006_TEST_DIR 为 D/ts/r1 后运行 node --test platform-world/deployment/windows/checks.test.mjs，4/4、退出 0。含无副作用拒绝、配置错配、缺文件、错误 UUID、多库、权限不足、损坏备份。后三项数据库输入拒绝使用同一校验函数的合成错误输入，不另建错误库、不篡改真实授权；两版真实 migration-grants.txt 回放 checkRights 均 0。所有 mjs 的 node --check、两份新手册本地链接检查、受影响跟踪文件 git diff --check 均 0。两组“正式复核”快照的 11 个实现/测试文件与正式树逐字节相同。阶段内持续完善的内容按下列实际运行版本区分。

### AC2、AC4 执行与返工

每版以 node "$D/snapshot.mjs" "$V" r1 "<快照>" 建候选，bash "$D/run.sh" "$V" <动作> "<快照>" 调用，见 D/$V/r1/*.log。各操作以内部日志单独退出码为准。

1. 前置沙箱 pnpm 离线缺包，任务独立缓存从 npm 下载时 JS 部分连接重置。用已授权环境中的现有锁定缓存重跑，完整工作区 pnpm install --frozen-lockfile --offline 成功。首次误拒 .env.example，修正后 TS“部署 B” install=0；JS 初次 test:modules=1，缺并行新增未跟踪 local-business.mjs，纳入真实公开依赖和对应测试后 JS“部署 C” install=0。TS 走省略默认，JS 用 -Frontend js。两版 check:modules、test:modules、check:access --mode production、build 分别返回 0，TS build 含 typecheck。dist 未检出注入值、开发代理或应用秘密。两版均创建新卷、内网、不发布数据库和后端，40/40 migration.jsonl 到 e4122104c101，临时全局授权和撤权证据在各自 site。锁户后无会话、仅 USAGE 并真实拒登录，再授触发器最小表权限。事务内允许 append 并生成事件，更新/删除均 1644，回滚。bootstrap-users created 后再试 exists，密码摘要不变。日常容器无引导秘密。
2. 业务登录页面实测发现初始 22 字符口令超出 UI 的 20 字符上限。通过正式 PATCH 更新两个合成管理员为 18 字符，复验登录，入口调整为 12–20 字符。合成启用配置按各自实例生成后复制到 site/pending，update“更新 B”均 0。按真实 Python 加载器、独立配置和权限验证候选。D/negative.sh 两版重装均 1、模拟迁移源码变化均 1（旧服务保持）、同版同配置均 0 Unchanged；对真实备份副本翻转字节及使用错钥均拒绝。另执行 port 轮次安装，确认两版宿主端口冲突均 1；并发 start 首次沙箱检查 EPERM，获准重跑 concurrent2.log 两版均明确 Operation in progress，退出 1。
3. bash "$D/cycle.sh" "$V" 调用“更新 C”快照，两个 cycle.log 分别为运行中 backup 0，stop 0、重复 0，停机 backup 0，任务内 PATH 故障模拟拒绝 mysqldump 退出 67，入口 1、收权、原状态仍停；start 0、重复 0。故障模拟仅拒绝新候选的开放前登录探针（66），更新 1、停候选、原镜像与页面版本重新健康，实际回退。无注入再次 update 两版均 0。各轮备份均独立命名，未覆盖。假失败不等于现场断电。
4. bash "$D/interrupt.sh" "$V" 调用独立 interrupt/中断 A 的 install，仅在真实迁移首条 completed 后 docker stop -t 1 对应维护容器。两版维护进程 137，入口均 1，partial-migration.jsonl 各 1 行，确认锁户、零会话、撤权，原卷封存停机。未自动继续或清库。
5. 独立恢复第一轮使用切换前备份，77 表行数、触发器、登录、重启通过。补齐业务后，正式复核快照再次 start、stop、backup，各版均 0（final-*.log），核验实际私有卷文件哈希、原容器和 UUID、+08、停机备份及密钥。node platform-world/deployment/windows/recover.mjs <包> <登记摘要> <独占目录> APPROVED-NEW-INSTANCE 从标准输入取得本角色密钥与当时密码，restore2.log 两版均 0 verified-offline。按恢复实例子网重建锁定定义者和 DML 用户，检查列类型、排序、索引、约束、触发器、逐表行数、计划及实绩键/状态、用户名与角色，事务验证触发器正反例，登录和重启再验后停止。未切换原实例。最后增补的精确授权函数、恢复对账、阶段日志、私有文件摘要和旧实绩采用文件预检分别以实际命令与静态检查为限；未重新执行全量首次安装。旧实绩链未启用。

### AC3 实际证据

矩阵协作角色在 M 运行项目 Python -B registry.py、simulate.py，python3 -B routes.py、summary.py、classify.py，node --check browser.cjs、zsh pair.sh 各分组与补充核销均完成。两版各自独立执行 HTTP、浏览器、SQL 读回。每版公开 240 个方法路径中 238 成功、2 个 schema-maintenance 初始化及升级未授权访问返回 401，含 Integration 51/51，涉及 54 分组。289 总项另含 4 条退役 410、37 隐藏兼容及 8 文档方法。未执行两条维护写入。M/{ts,js}/operation-status.tsv 记录逐项日志，TS SHA256 5240d9607d33fad4ea7d2fe6a56c9fdc000d97f548ba6c48843ffb14ae44a2e3，JS 590c3d51acb0682f5d2e40acdc1fff3dc25004d4a7eb9ffcb9274d0df5ccc3bd。

- web2.tsv 默认各 34 页面、4 禁用重定向、1 旧链接；web3.tsv 启用各 36 页面和 3 跳转，均 39。主管和操作员另各 3 路径、导出 SPC CSV、退出失效和静态 404。页面无外部请求。任务/实绩、质量、维保、跨日班、价格与能耗、观测、PLC v2/v3、消费租约等见 off1、base2、base3、audit0、shared、roles、sources、observations、energy、known、moresamples、moreroles、moreoper6、moresuper6、finish3、final、supplement 日志。主业务键 PW006-TS / PW006-JS。SPC 以 DML 账号写 15 条测量前置，均值 1.0200。logs1 核两组各 514 行 stdout、落盘 TS 1025 / JS 1020 行 JSONL、0600、10m × 5、MySQL 8.4.6 时差 28800。
- base 的软删预期 404 实际为 200 inactive，经 GET 和 SQL 核实。维保未提供 duration 为 null，按 start/end、completed 再核。并发多一条合成维保样本，清理该样本后 final 均 0。冻结版次 PUT 409 后使用单独草稿 PUT 返回 200。补测后质量 valueSix=4、单价 1.5，既有小时 1.25 × 5 仍为 6.25。没有未知写入自动重放。

### AC5 资源和清退

D/{ts,js}/r1/inventory.json 由 node "$D/inventory.mjs" 定向 inspect，退出 0。TS 清单 SHA256 d0c990ff33125334d8e7194a48fd236b9c3b85624c6883b65fcea10720fac575，JS a48f359c23b6143c95de939d7d0427900beb01e822969dea73880f2733c27135。每版 12 个容器全部已停、11 个专属卷、8 个网络、5 个任务镜像标签；清单含容器 ID、项目、挂载、卷、网络和镜像 ID。基础镜像不归本轮清理。

| 项目 | TS | JS |
| --- | --- | --- |
| 安装 / 回环 | pw9ea798bf700e / 28661 | pw93b604e8954d / 28662 |
| UUID | b7e1fd28-fec7-11f1-ab97-66de939f46c2 | bacc5fbe-fec7-11f1-b72c-6e24910d151e |
| 首装 → 启用 → 失败候选 → 最终 | v81eb71ec49ab → v1e518bf43d94 → va5d7e3b6876e → v5e90c0d15ae1 | v54af0b885f0c → v319a7f6a0521 → v252863731b5a → v2a07702f9594 |
| 最终后端镜像 sha256 | f3c6de7f3e6142d73ffa08b5b9a96675b926d18bca4c83873a73f8fe9b7b4871 | d1341371ab907fd714d36786a433a51ff98361df420c6b53ab19eb41b3d44a5c |
| 最终备份 SHA256 | 69fb61138f10bbb5f3069a372a410b54ed4080d65212ae1984e9c1b6e7d0beb6 | 21c33939382d1df4366f9ba450993276141a88d4f2c8104137301ccda9cfa67c |
| 中断安装 | pw8951cdd07d76 | pwfa1861fa7145 |
| 恢复项目 1、2 | pwrestore08c4fa57ee39、pwrestore1393c3d86b7f | pwrestore65e53ad53f2c、pwrestorecb04dbe04ee4 |

## Developer handoff

ARCH-PW-006 r2 A+B，正式工作树及精确目录摘要见上。移交 fresh-context Verification。独立角色可参考 D/QA.md 和 M/QA.md，仅复制列明的脚本源码到其专属 qa/mac/python 目录，使用新实例、版本、凭据、目录及 28761/28762，不连接开发实例。构建、故障和启停均调用交付入口。Windows DPAPI、ACL、系统重启、原 GHCR、现场配置、目标部署和 C# 未测。内存转储上限、未实际造多库/错库/撤权失败等边界见上。当前目标现场不可据此上线。

已回收每次 --rm 的短期维护与校验容器、浏览器临时用户目录；未回收本轮登记的停机 Docker 资源、D 和 M 的快照、证据、合成数据、受限凭据、日志及构建缓存。保留供独立验证及 Owner 复核，终验并确认证据持久化后按两份 inventory.json 和角色目录逐项清退并核验。共享便携工具与 uv 镜像由协调会话统一清退，禁止全局清理。

## 2026-12-23 21:03（上海）开发资源提前清退

Human Owner 明确批准提前清退 PW-006 已停止的开发容器与无活动端点的专属开发网络。以下记录依据主会话的执行回执。主会话独占执行，Development 未重复操作或测试。

主会话在 desktop-linux 核对上述两份开发清单的 SHA256，逐项核对完整资源 ID、Compose 项目标识、容器已停且未绑定 3307、网络端点为空。按完整 ID 执行 `docker container rm` 和 `docker network rm`，未使用 force 或 `-v`。逐一回查已删除 ID 均不存在，退出码 0。

| 开发组合 | 已清退停机容器 | 已清退专属网络 | 保留卷（创建时间不变） | 保留镜像标签（ID 不变） |
| --- | ---: | ---: | ---: | ---: |
| Python + TS | 12 | 8 | 11 | 5 |
| Python + JS | 12 | 8 | 11 | 5 |

两份原清单保留为历史证据。终验后仅对仍保留的卷、任务镜像标签、备份、证据及其他专属资料按批准范围定向清退，不重复删除上述 24 个容器和 16 个网络。


## ARCH-PW-006 r3 C · 2026-12-23 上海

经 [r3 第 5 节](spec.md) 明确批准，基线 fb5498572c03d76dfaa472e4ac24d1aa53d76b6e 未提交工作树。r2 已验收，原临时目录和资源已按 [r2 终验回执](checklist.md) 回收。C1 先核组合、参数和旧状态，C2 用同一 C# 镜像按 JS、TS 顺序安装，C3 仅 JS 显式 Daily 一次合成维保写，TS ReadOnly，C4 分别核对运维、恢复和故障。根目录 .local/ARCH-PW-006/dev/mac/csharp/{js,ts}/r1，开发 Web 仅 28672、28671。独立 QA 使用 qa 和 28772、28771。仅允许本地离线材料，不操作原生资源、现用服务、真实配置及 Git。若材料不可核实，保留阻塞证据，不降级或联网。

### r3 C developer_handoff · 2026-12-23 23:57 上海

**正式工作树已整合，未提交。仅离线部分完成，缺件实测按 Owner 指示暂挂。** 基线仍为 fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，含此前未跟踪的 windows 目录和并行工作，禁止将 HEAD 视作本次交付。下文 W 为 platform-world/deployment/windows，D 为 .local/ARCH-PW-006/dev/mac/csharp，J 为 D/js/r1，T 为 D/ts/r1。独立交接以 W 全部 17 个直接子文件按文件名字典序拼接“文件名:小写 SHA256 + LF”所得 SHA256 为准，`886d80239807d5695eb05f8b443fa72f7ad28a571c588402915a159c7e20906b`，逐件见 J/windows.sha256。无另存的实施候选。旧的 application.yml、database.yml 保持原样。

- W/pw.ps1、operations.mjs、common.mjs、checks.test.mjs 处理安装选型、旧状态、模式、端口及运行参数隔离。W/build.mjs、application.mjs、新增 csharp.mjs、csharp.yml、images.example.json 复用 BE-021 生产 Compose、代理和模板，锁定同批本地应用与维护镜像、模式和单一发布端口。W/database.mjs、新增 database-tls.yml、backup.mjs、recover.mjs 接入独立证书、维护与初始化身份、限源授权、加密备份、独立恢复和重启读回。更新仅支持两镜像 ID 不变且依赖合同一致的候选。手册见 [中文](../../deployment/windows/README.zh-CN.md)和[英文](../../deployment/windows/README.md)，同步 deployment/README.md、README.zh-CN.md 与根 CODE_INDEX.md 的入口。未改上游镜像、源码、发布文件及其他角色记录。
- BE-021 已验收的是其历史隔离镜像。当前 PW-images.json 是站点外可信交付输入，审批提交和两个完整镜像 ID 的来源需与受控清单独立核对，不能用标签、样例、历史缓存或模拟元数据替代。当前只按缺清单的失败路径运行。Mac 演练应先核网络容量，按组合串行分配，J、T 分设 PW-images.json，两份同版。PW006_REHEARSAL 指向本轮的 site，安装用 pw.ps1 install -Backend csharp -Frontend js 或 ts。JS 标准输入依次 Daily、DAILY、受控管理员口令，TS 先空行选 ReadOnly 后给口令。核实临时授权与收权再业务验证，Mac 隔离专用操作员口令文件 operator.test 仅用于角色拒绝。严禁将秘密写入命令、日志或证据。

| 自检 | JS · 计划 Daily | TS · 计划 ReadOnly |
| --- | --- | --- |
| 正式前端输入与快照逐件复核 | 279 个，web.json SHA256 7955689eabe7aee2d6a6226cebe769533c2c85b4d1837d1a47ccf3369d21885e | 300 个，web.json SHA256 db6d176261bdf6ae59c69f8a7d0c774b873a0bd1fda4e6d5b2879245f26838d9 |
| 离线生产 dist 的 digest(manifest(dist)) | ea5acbe5d21381a235d3312b0ce4d7c90e917abdc07e2c9c8530c89cd3300b4e | ba7f13804c04729c1162d09d77d085f34affa4036673a26d07af67a03026592d |
| Compose 静态绑定及缺件拒绝 | 仅 127.0.0.1:28672，缺清单退出 1，site 未创建 | 仅 127.0.0.1:28671，缺清单退出 1，site 未创建 |
| 真实五项操作、认证、故障、恢复 | 暂挂，维保 POST 0 次 | 暂挂，未验证只读拒写 |

1. C1 在仓根以 `PW006_TEST_DIR="$PWD/$J" node --test "$W/checks.test.mjs"` 退出 0，7 通过、1 因无 pwsh 跳过，见 J/node.log。覆盖四种状态模拟（含 r2 形状）、混用拒绝、参数和默认值静态断言、错误提交、镜像角色互换、平台、运行目标、空权限和随机密钥、配置及损坏包负例。未运行真实 PowerShell 或接管现有站点。W 各 mjs 及演练脚本逐件 node --check、脚本内链接存在性和尾空白检查、git diff --check 指定相关索引和任务记录均 0。
2. C2 开发机 macOS arm64、Node 22.19.0、pnpm 11.11.0，`env -i PATH="$PATH" HOME="$HOME" COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_audit=false PNPM_DISABLE_SELF_UPDATE_CHECK=1 node "$D/web.mjs"` 调用正式 compileWeb，先 JS 后 TS；脚本归档到 J/web.mjs 并校正相对路径。仅拷公开输入，JS 包含工作树内两个新增 local-business 脚本和测试，不拷选择文件。JS 首轮 J/生产 A 遇 price-page.test.mjs 对 URL 编码路径误读，test:modules 退出 1，见 J/offline.log、test.log。只改临时构建路径为 source，重跑退出 0，见 J/offline2.log。两版各 pnpm install --frozen-lockfile --offline、check:modules、test:modules、check:access --mode production、build 含 TS 类型检查和 dist 扫描均 0。带中文或空格的真实安装路径仍有风险，未修改前端。
3. C2、C4 的局部静态验证。归档后复跑 `COMPOSE_DISABLE_ENV_FILE=1 node "$J/compose.mjs"` 退出 0，J/models.log。合成 ID 只用于 docker compose config --format json，检查两套 backend/web 网络、挂载、入口和独立 MySQL TLS 覆盖，未调用 up。分别 `node "$W/csharp.mjs" "$PWD/$J/site" "$(git rev-parse HEAD)"` 及 T 同式，均按预期 1。未进行任何拉取。无远端 Git、GitHub、NuGet、GHCR 或托管构建。
4. **仍受阻**。协调会话确认本机无 pwsh、BE-021 应用及 Python 维护镜像，缺离线 SDK 和 ASP.NET 基础镜像，历史 BuildKit 缓存无法保证无远端解析。不能据此认定 C1 真实入口、C2 安装/迁移/收权/证书/挂载/浏览器、C3 权限和单笔写入核对/退出/错 UUID 与证书拒绝、C4 五命令、备份恢复、日志脱敏、更新及失败回退通过。补齐可核验本地材料后按第 5 节继续，先 JS 后 TS，真实故障和增量对账保留。独立 Verification 仅在 qa 专属路径及端口复核，不接管开发资源，不把静态结果视为真实验收。未触碰现有服务、原生配置、旧库或非任务端口，Windows、现场与发布未执行。

**临时资源**。Node 负例临时目录已自动回收。J、T 保存两套公开源码快照、依赖、生产 dist、模型、失败路径、日志和脚本至补测及终验后按台账定向清退。未建容器、端口、网络、卷、镜像、数据库、用户、密钥或服务，无需停服。独立 QA 复用脚本须先调整副本目录、项目名与端口，禁直接运行开发脚本写入上述路径。

### r3 C · QA1 定向返工 developer_handoff · 2026-12-24 00:04 上海

根据 [QA1 退回记录](checklist.md)仅处理 C-QA1-01、C-QA1-02。正式未提交工作树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。W 中仅本轮修改 operations.mjs、database.mjs、backup.mjs、recover.mjs、checks.test.mjs 和 README.md、README.zh-CN.md。W 17 文件按上述同一算法新摘要 `c07993ffb6988e8152f3d44533820b5637cbf5a655d115a2f08e74c4916949d9`，逐件见 J/windows-qa1-fix.sha256，替代原交接摘要，原清单保留追溯。

- C-QA1-01。统一对迁移、初始化、备份和独立恢复临时身份核对 UUID、账号、锁户、撤权、零会话并以受限来源真实尝试登录，只有 MySQL 锁户 3118 可确认。普通转储失败且成功收权并证实锁户，才允许按旧状态恢复。未确认时停库并保留 backup 阶段，不开放 Web。中断后 stop 或 C# 恢复的相同输入只封存，校验原记录，锁户撤权后才在锁定状态换随机口令再试，失败不记 sealed。恢复路径限定本次授权的新实例、原包和 restore 阶段，核实原进程退出后只可封存，绝不继续导入或复用原库。
- C-QA1-02。解密恢复前只移除一个末尾 LF 或 CRLF，严格双行，保留管理员合法口令首尾空格。未改安装口令规则。
- 在 W 逐件 node --check 上述五个 mjs、`node --test --test-name-pattern='C4' checks.test.mjs` 均 0，三组通过。包括 LF/CRLF、普通及带空格口令、转储异常的 3118 对照、2002、1045、意外成功，以及三类中断成功与探针异常。首轮测试替身遗漏 process.env，修正后复跑通过。另以 node --input-type=module 在内存执行实际恢复封存分支，匹配、错包、原进程存在及拒登未证实四个对照均按预期，退出 0。W 尾空白检查及本记录 git diff --check 为 0。上述均为无服务模拟，独立 QA 可按新摘要定向复核。
- 离线前端和 Compose 复用原证据，未重跑。pwsh、两镜像及配套清单仍缺，真实 C1–C4 缺项继续暂挂，未进行真实登录或数据库操作。未使用远端或触碰既有服务。仅新增 J 下的摘要清单，连同原 J、T 资料保留至补测和终验后定向回收，无新增运行资源。

### r3 C · QA2 定向返工 developer_handoff · 2026-12-24 上海

仅修复 [C-QA2-01](checklist.md)。正式未提交工作树 W/database.mjs 对 SHOW GRANTS 完整回读作全等比较，仅允许单行 GRANT USAGE ON *.* TO 加预期 MySQL 反引号账号及来源。额外授权行、错误用户或来源、附加转授权均在拒登探针前失败，停写且不标记 sealed。W/checks.test.mjs 更新真实格式对照及负例。W 的 17 文件同算法交接摘要为 `ee6816b28b66c455e1c18674333633feef91c1ea5fde26451e177f4b4b3175fe`，替代前次交接，逐件见 J/windows-qa2-fix.sha256。

在 W 仅运行 `node --test --test-name-pattern='C4 backup failure|C4 interrupted grants' checks.test.mjs` 退出 0，两组无服务模拟通过。覆盖运行中 backup、update 残余 SELECT 不恢复入口，migration、bootstrap-csharp、backup 中断不封存，及仅预期 USAGE 的原正常对照。未运行其他检查，不代表真实 MySQL 实测。既有 pwsh 及镜像阻塞未解除。仅新增摘要清单，随原开发资料待补测和终验后清退，无新增运行资源。
