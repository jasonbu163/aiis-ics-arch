Task ID: ARCH-PW-006
Revision: r3
Status: qa_blocked
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: 2026-12-24 r3 C QA3 关闭 C-QA2-01 离线缺陷，缺便携 pwsh、两镜像及配套清单，待补 C1–C4 实测。r2 A+B 已终验并清退
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Windows 单机统一部署与运维 r3 C，保留 r2 A+B
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# ARCH-PW-006 r2 A+B 独立验证

2026-12-23，依据 [批准规格第 5 节](spec.md) 和 [Development 交接](tasks.md) 在新上下文复核。交付工作树 HEAD 为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`，含未提交内容。[Windows 入口目录](../../deployment/windows/) 13 个文件按交接算法复算 SHA256 为 `0a509e143df92f02a7560a9188f406f2705b1f472027ddba9d4b3dc4c09843e4`。核对源码、双语入口、CODE_INDEX 和局部 diff。并行 JS 本地启动相关公开依赖按当前工作树纳入，其他任务差异不归本结论。

## 环境和命令约定

- macOS arm64、PowerShell 7.6.11 便携版、Node 22.19.0、pnpm 11.11.0、Docker Desktop 本机 Unix 端点 desktop-linux、Linux aarch64、Compose 5.4.0、MySQL 8.4.6。沙箱首次访问 Docker 被拒，后续按批准范围仅在获准的本地环境执行。
- Q 为仓根 `.local/ARCH-PW-006/qa/mac/python`，M 为 Q/shared/matrix，V 为 ts、js，H 为 Q/V/r1。仅复用两份 QA.md 指定的辅助脚本源码，换为独立目录、密钥、浏览器、端口、网络、卷、实例和合成数据。Q/run.sh 以标准输入调用候选内 pw.ps1，注入假代理、C# 地址、无关 VITE 和 COMPOSE_FILE。未修改交付实现。
- `node "$Q/snapshot.mjs" "$V" r1 "部署 A"` 分组清点 982 / 962 个文件。与正式树逐文件比对，Dockerfile 仅将 uv COPY 来源替换为本地 PyPI ARM64 0.7.8 演练镜像，ID 为 `sha256:b40778d4cfeafcaf61b9e0117d73baa4fee63355d03f62cf4ce8736c1c0c2b2f`。未验证原 GHCR 制品。两组初始 snapshot.json 的 SHA256 分别为 `65deab193d6fcc0fa817f23746bf3893fa3c594e8744a34d6d243a1566a4e36d` 和 `1654e110e799d47d108566262fd1624897925f80debdadbc00e344e3426724fd`。

## AC1 和 AC2

- `node --check` 逐一检查交付 mjs，各 0。设置 PW006_TEST_DIR 后首次 `node --test platform-world/deployment/windows/checks.test.mjs` 因子进程 PATH 未含便携 pwsh 返回 1，补入便携目录后 4/4、退出 0。裸跑和帮助返回 0，非 install 选型、未知动作和两种 C# 请求返回 1，拒绝前未访问配置、Docker 或产生目录。错 UUID、额外库及缺权限通过交付校验函数的合成输入拒绝，未创建多库或越权。双语手册 16 处本地链接及锚点检查和入口文档 `git diff --check` 均 0。
- `bash "$Q/run.sh" "$V" install "部署 A"` 均 0。TS 默认，JS 显式 -Frontend js。两组冻结离线安装、模块检查及测试、生产权限、构建和产物扫描通过，TS 含类型检查。并发 start 沙箱首次返回 EPERM，获准环境下两组均 1 并明确 Operation in progress。独立 port 轮次复用已占端口均 1，明确 Loopback port occupied。
- 各组 migration.jsonl 为 40 项 completed，末项 e4122104c101。交付入口执行真实授权、撤权、拒登、触发器事务正反例与管理员重复初始化不改密检查。另用 checkRights 回放各自 migration-grants.txt 并定向核实实例、结构、SHOW GRANTS。两库各 77 表，migrator 锁定，仅保留 4 张表的定义者权限，pwapp 仅目标库 SELECT、INSERT、UPDATE、DELETE。无数据库或后端宿主端口。

| 组合 | 回环端口 | 安装标识 | 实例 UUID | 首装版本 |
| --- | --- | --- | --- | --- |
| Python + TS | 28761 | pwf7ed6db74bea | 24530869-feca-11f1-b57a-e2efbf4b5540 | ve5c430c8babc |
| Python + JS | 28762 | pwdd800b320191 | 1ce002ad-feca-11f1-a3d0-469c055b4d8a | vb302d7f3c1b3 |

## AC3 默认配置和启用配置

1. 在 M 用项目 `backend-python/.venv/bin/python -B` 跑 registry.py 和 simulate.py，另执行 `python3 -B routes.py` 和 `node --check browser.cjs`，均 0。实际 Python Registry 共 289 个方法路径，公开 240 项、54 分组，Integration 51 项，与 API 索引组数一致。两版各 39 条前端路径。合成私有文件分别按实际加载器和交付设置校验，开关错配及缺文件被拒。
2. 两版分别完成 `zsh pair.sh` 的 off1、base、base2、base3、audit0、web2、logs0 及 `python3 -B shared.py "$V"`，均 0。先验项目标签、Web 回环端口和数据库 UUID。按 [PW-005 第 5 节](../ARCH-PW-005-python-ts-production-readiness/spec.md) 独立核对 HTTP、Chrome 临时上下文和 SQL。默认每版 34 页、4 个禁用排班跳转及 1 个兼容跳转，页面无外部请求和脚本异常。检查静态文件及 API 404、登出和刷新失效 401、4 条退役 410、6 个采集查询关闭时 503、角色与用户、字典、项目、停机故障维保、计划、实绩、质量、能价和合成授权。SPC 仅用日常 DML 准备 15 条测量，统计均值 1.0200。PW006-TS 与 PW006-JS 均经独立 GET 和 SQL 确认，实绩省略状态恢复 running，后续完工；共享字段 S2，计划 P 和实绩 F 分离。默认 stdout 和落盘 JSONL 分别为 TS 458、JS 468 行。
3. 以各自 UUID 和库名运行 profile.py，独立 pending 启用排班、有限页面和 API 权限、任务、观测、采集与消费，保持旧实绩接入关闭。`bash "$Q/run.sh" "$V" update "更新 B"` 使用与 A 相同的代码和不同配置。JS 返回 0，切换至 v5447e555c38a，原版保留。TS 两次均在 Docker 创建候选网络时退出 1，未发生业务切换。首次并行测试将 TS 的旧态 running 误当更新成功，TS 角色检查仅执行登录和 GET，读计划返回 403，未发起排班写入。JS 已生效的排班写入没有重放。
4. JS 分开跑 roles、sources、observations、energy、known.py、moremaintenance、moresamples、moreroles、moreoper6、moresuper6、web3、expired、final、logs1、supplement，各 0。summary 和 classify 发现尚缺一个 GET，补查 scheduling/effective-config 并与实际版本核对后重算。JS 的 operation-status.tsv SHA256 为 `875a3a3b3e7b923c5c286297756b80ab9367b4af1b1c9ef479b487564bc18984`。238 项成功，含 51/51 Integration，另 2 项维护写入仅做无凭据拒绝，均 401。4 条退役、37 条隐藏兼容、8 条文档方法独列。禁用 dashboard、aiis_demo、hr、reports 不计成功。
5. JS 启用后 36 页、3 跳转，主管和操作员各测 3 条路径，SPC 导出 CSV 921 字节。登录失效、角色 403、跨日班及冲突、PLC v2/v3 重放与迟到、消费确认和租约过期、设备与监控数据隔离、价格和已知能耗 5 均通过。独立回读计划优先级 8、质量值 4、排班 2 行。启用后抽查 stdout 515 行及落盘 1005 行 JSONL，文件 0600，Docker 10m × 5，MySQL 时差 28800 秒。未访问现场或真实身份。

## AC4 启停、更新和恢复

- `bash "$Q/daily.sh" "$V"` 和 `bash "$Q/lane-negative.sh" "$V"` 各 0，均通过 pw.ps1。两组运行中备份 0、stop 两次 0、停机备份 0。限定进程的 Docker 包装只拒绝 mysqldump（67），入口返回 1，撤权后仍停机。start 两次均 0。重装 1，隔离快照迁移目录加入无执行内容的标记后 update 1（Backend contract changed），原版保持，原配置原版本 update 0（Unchanged）。`python3 -B run.py "$V" audit readback` 各 0，重启后计划、实绩、质量、停机故障维保及原业务键仍在。
- 已核两组包内 77 张表的计数清单、各 1 个计划和实绩、各 4 条用户记录。用真实备份的错密钥和翻转字节副本运行 `node platform-world/deployment/windows/recover.mjs <包> <登记摘要> <独占新目录> APPROVED-NEW-INSTANCE`，均 1，未创建目标目录或数据库。另检查解密函数拒绝损坏和错钥。停机备份 SHA256 为 TS `1bca063f684d64e09fff0001cd8245bd621573abf9a842eb463c6400794e8872`、JS `dfbed67deff38b0f3207d7356fdbd219efc8249e9c3f28ddf587ed11f9728756`。独立恢复正向尚未执行。

## QA1 首次结论和交接（历史，见末节续验）

| 标准 | Python + TS | Python + JS |
| --- | --- | --- |
| AC1 | pass，共用入口、拒绝分支、持久化和手册 | pass，同一入口，显式 JS |
| AC2 | blocked，缺真实迁移中断 | blocked，缺真实迁移中断 |
| AC3 | blocked，默认通过，尚缺启用态 | pass，默认及启用态 |
| AC4 | blocked，缺成功切换、候选故障回退与独立恢复 | blocked，已完成配置更新，缺第二候选、故障回退与独立恢复 |
| AC5 | pass，交付范围、差异、脱敏和资源已登记 | pass，交付范围、差异、脱敏和资源已登记 |

**Verdict 为 qa_blocked。** TS 候选 vbfeeed2bb631 和 v2640bf3e7671 未进入切换，原配置、数据及权限保持。Compose 配置解析 0，首次入口显示 `Failed at running docker compose failed: 1 . Keep state. See README recovery.`，只指明 Compose 失败及恢复后的状态，未显示底层原因。确认未创建候选容器、网络或发生业务写入后再用相同交付入口，进程包装仅保留已知无敏感信息的错误，取得 `all predefined address pools have been fully subnetted`，重试仍为 1。记录见 H/update-B.log、update-B-retry.log、compose-cause.log。本轮 5 个已建网络均有依赖，含 JS 回退版本。

解除条件为本机 Docker 可分配足够的隔离子网。按当前路径预计还需要 9 个，未改 Docker 全局设置、候选网络或其他任务资源。保留 QA1 证据后仅续验受阻项。TS 从 H/held-pending 恢复独立配置，按原入口完成更新，核对实际版本再单独运行 TS 的角色、排班及余下启用矩阵。JS 不重放。两组按交付入口验证中断、更新 C、候选失败与回退、独立恢复和重启。更新 C 在各自隔离副本仅修改公开英文名称样例并重算清单，未动正式源码。Development 已有的同类自检不代替本轮独立运行。

正式工作树已整合，A+B 未通过完整独立验收。Human Owner 终验待定。未访问 GitHub、GHCR、已有库、3307、真实设备或 C#，未运行 Windows 实机、DPAPI、ACL、系统重启及现场验证。Mac 仅用独立受限密钥文件。C、D、现场、发布不在本次范围。

## AC5 首次资源收尾（历史）

两组均检查 state、history、应用及操作日志未发现本轮管理员口令、数据库口令、JWT 秘密和恢复密钥。定向 SQL 核实 migrator、backup 均锁定，migrator 无额外全局权限。`bash "$Q/run.sh" "$V" stop "更新 B"` 分别 0，`node "$Q/inventory.mjs"` 返回 0，8 个容器全部停机。临时校验容器随 --rm 退出，浏览器临时会话已关闭。两组清单均在 H/inventory.json，含项目、挂载、容器、镜像、网络与卷。

| 组合 | 容器 / 卷 / 网络 / 镜像标签 | inventory.json SHA256 |
| --- | --- | --- |
| TS | 3 / 5 / 2 / 3 | `faf0cb1dfe6799c73a28539e62875af263f9162883ca162f7afe48c4f930e471` |
| JS | 5 / 4 / 3 / 2 | `ef0618bf2533fbc9159383371ab1f0e911d565e1448965106d106000b2ee223c` |

保留 Q 下两组快照、试验配置、受限凭据、备份、台账、日志和 M 的辅助程序与证据，以及表中停机资源，用于解除阻塞后复验和 Owner 核对。终验并持久化必要证据后按各自最终清单定向清退。共享 pwsh 和 uv 替代镜像由协调会话管理。本轮未移除持久 Docker 资源。

## QA1 续验 · 2026-12-23

Human Owner 批准提前定向清退 Development 停机容器和网络后，协调会话报告已释放 16 个网络。QA 未处置开发资源。续验前核对 HEAD、spec、tasks、交付目录 13 项摘要及原有 QA 两组台账，确认未变。Docker 返回的挂载排列顺序不同，排序后全部容器 ID、项目、挂载、卷、网络和镜像一致。原台账另存 H/inventory-before.json。继续使用原 QA 资源和受控快照。未重放两组默认业务写入或 JS 启用态业务写入。

- AC2 两组分别运行 `bash "$Q/interrupt.sh" "$V"`，脚本 0。在独立新库收到真实迁移 completed 记录后仅停止本轮维护容器，进程 137，安装入口 1。TS 的 pwb87434208f70db 留存 2 条完成记录，JS 的 pw3d34401b9f8bdb 留存 1 条。均输出 migrator locked, no sessions, USAGE only，验原容器和项目身份、网络隔离及停机状态。未续迁、清库或重启封存库。
- AC4 JS 直接使用上轮停机包及登记摘要，经标准输入传递恢复密钥和备份时管理员口令。交付 recover.mjs 退出 0，恢复项目 pwrestoref003c6beab34 的新 UUID 为 570f6895-fed1-11f1-afe7-d22aa2eb641f，结果 verified-offline。
- AC3 TS 原版通过 pw.ps1 start 启动。恢复 H/held-pending 后用原快照更新 B，返回 0，核对前版 ve5c430c8babc、现版 v0ff3f85019ab、实际 UUID 和启用配置后移出 pending。仅在 TS 运行 `zsh only-ts.sh` 的 roles2、sources、observations、energy、moremaintenance、moresamples、moreroles、moreoper6、moresuper6、web3、expired、final、logs1，另跑 known.py，均 0。因跨小时，将新合成电表的两个采样时刻选在已有计价小时内，未重写原价格。20:44:55 至 20:45:55 的已知用量为 5。浏览器 36 页、3 跳转、主管和操作员各 3 路径、CSV 921 字节。stdout 500 行和落盘 1178 行 JSONL，0600，时差 28800 秒。
- TS 的 supplement 首次返回 1。M/ts/supplement.log 第 37–46 行显示 PATCH /auth/me 返回 200，紧随其后的 GET 返回 200，但姓名断言未通过，未保留当次响应姓名。其余 12 组通过。未重放 PATCH，随后独立 SQL、操作员重新登录后的 GET /auth/me、管理员 GET /users/2 一致为 Operator Six。按 AC3 写后独立读取及库内核对通过，保留首次断言异常，不保证响应后立即可见，未推断根因。另补排班 effective-config GET 及质量值 4、计划优先级 8、排班 2 行核对。运行 `python3 -B classify-ts.py` 后，M/ts/operation-status.tsv 的 SHA256 为 `a44514bd364ed382174db5981d0963c083d3ac64445ee9a06159a6f60968bec5`。238 项成功，含 Integration 51/51，2 项维护操作拒绝 401，4 项退役和 45 项隐藏兼容及文档独列。
- AC4 两组分别运行 `bash "$Q/refuse.sh" "$V"`、`bash "$Q/adopt.sh" "$V"`，各 0。前者限定进程模拟候选登录探针退出 66，pw.ps1 update 返回 1。逐项比对 H/before-switch.json，旧版本、配置、镜像、UUID 不变，旧版容器恢复就绪，候选停止。后者无注入，pw.ps1 update 返回 0，新 dist 摘要不同、配置摘要不变、原版留存停机。两次切换后独立 `python3 -B run.py "$V" audit readback` 均 0，PW006-TS 和 PW006-JS 的计划、实绩、质量、停机故障维保原数据保持。按各自登记摘要核对两组切换前备份与原版本。
- AC4 TS 用成功切换前已包含启用态业务数据的备份（SHA256 为 `87fad9d8015ee6274a765dc65397354ad000182e4599bcbc3701bdfd2c6bd347`）按相同恢复步骤返回 0。恢复项目 pwrestoreafdd83cec8c4，新 UUID 为 2b308fbb-fed2-11f1-808a-3aebff10147b。两组均为新空实例，真实重建受限身份及触发器定义者，核对 77 表计数、结构和触发器、业务键及用户角色、事务读写与拒绝、登录、重启前后复验，均 verified-offline 后停机。未替换原库。

| 组合 | 启用版 → 故障候选 → 成功版 | 成功版 Python 镜像 ID（SHA256） | dist 摘要（SHA256） |
| --- | --- | --- | --- |
| TS | v0ff3f85019ab → vd2704e76ec1e → v5f0a3e556993 | `cfa0d1cebf30615d62e11a57ae5c40601a2f18496ccefe0203f3fa719b263d76` | `13e143fdfa7261adb79260ed709a21abcec748a6e3906a5ae0e0c86807a6f45e` |
| JS | v5447e555c38a → v30cdea7c653e → vf642177f29d3 | `b641d08f633ef0bcb30536b6815eb40a6f117308930ba51004662e28896e4b9f` | `7f76a45ceaa8869b7d1685ba5669df62ac073d5876a37de79957013a6c494e01` |

## r2 A+B 独立 QA 交接记录

**ARCH-PW-006 r2 A+B，qa_passed。** AC1 复用本轮已通过的共用入口验证，AC2 两组完成正常安装和中断，AC3 两组均完成默认和启用态，AC4 两组均完成启停、备份、独立恢复、更新及失败回退，AC5 核对交付差异、脱敏和资源。首次地址池阻塞已解除，保留 TS 一次即时姓名读回异常。未改动交付实现，正式树整合状态和本机 uv 替代边界不变。未验证原 GHCR 镜像、Windows 实机及现场，不能据此上线。C、D、现场与发布另批。交接时等待 Human Owner 终验，实际决定见末节。

交接前复核确认 [tasks.md](tasks.md) 仅追加开发资源提前清退记录，原 13318 字节摘要与首轮一致，spec.md 和交付目录摘要不变。续验后清单、日志脱敏抽检、文件链接和摘要复核均通过。

### QA 交接时的资源台账

两组 pw.ps1 stop 均 0。`node "$Q/inventory.mjs"` 定向检查返回 0，22 个容器全部停止，28761、28762 无监听。临时自删容器和浏览器会话已退出。当前 H/inventory.json 替代首次清单用于清退，含所有持久资源，TS 包含两个早期失败候选的卷及镜像标签。

| 组合 | 容器 / 卷 / 网络 / 镜像标签 | 最终 inventory.json SHA256 |
| --- | --- | --- |
| TS | 11 / 12 / 7 / 7 | `8cfab4b312b3ae3d139364cf07ef555d7fc252b02a5b7a21da4d711d382b98cc` |
| JS | 11 / 10 / 7 / 5 | `d87834526601bffa3175bb47aaa2be80926f8a398867919976dab14d465dc2c7` |

保留 Q 下快照、配置、合成凭据、证据与备份及上述停机资源供 Owner 复核。待终验并持久化必要证据后按最终清单定向清退。未清理其他任务、共享工具和基础镜像。

## 2026-12-23 · Human Owner 最终验收

**ARCH-PW-006 r2 A+B 已由 Human Owner 终验，状态为 `owner_accepted`。** 项目总控会话 `01a1a441-38ff-7942-9d15-13537a819355` 转达原话节选如下。

> 验收通过 ARCH-BE-020 r5 和 ARCH-PW-006 r2 A+B，保留现有原生启动环境和配置，清退剩余临时资源，保护3307。

本记录仅适用于 ARCH-PW-006 r2 A+B 的统一 PowerShell 入口、双语手册及 Python + TS、Python + JS 两组 Mac 隔离演练。保留首次 Docker 地址池阻塞、TS 一次即时读回异常和本地同版本 uv 替代的证据与限制。原 GHCR 制品、Windows 实机和现场均未验证。C# 统一接入仅获准准备 r3 C 规格供审阅，不含实施或验收。Windows 实机、GitHub 和推 Tag 继续暂缓。

主会话负责按台账定向清退剩余任务临时资源，保护现有原生启动环境、配置和 3307。

### r2 A+B 最终清退回执

以下依据主会话于 2026-12-23 23:42（上海时间）前后的执行回执登记。Verification 未重复测试或操作资源。主会话确认正式 windows/ 目录 13 个文件的组合摘要仍为 `0a509e143df92f02a7560a9188f406f2705b1f472027ddba9d4b3dc4c09843e4`，并核实 [tasks.md](tasks.md) 和本清单已保存必要证据。

主会话在 desktop-linux 核对开发、QA 两组共四份最终台账的 SHA256，逐项核实完整 ID、归属、挂载、状态、网络端点、卷创建时间、镜像 ID 和外部依赖。仅对清单中的对象执行 `docker container rm`、`docker network rm`、`docker volume rm` 和 `docker image rm`，均退出 0，未使用强制删除或全局清理。

| 本次清退对象 | 数量 |
| --- | ---: |
| QA 停机容器 | 22 |
| QA 专属网络 | 14 |
| 开发及 QA 专属卷 | 44 |
| 任务镜像标签，含专属 uv | 23 |

回查本次对象和[上次提前清退](tasks.md)的 24 个开发容器、16 个开发网络均无残留，无外部挂载。仓根 `.local/ARCH-PW-006/` 下的 dev、development、qa、coordinator 目录已回收，退出 0，包含便携工具、合成凭据、快照和临时备份。上文临时路径和资源清单仅作历史追溯。协调计时文件由主会话在结束时另行清理。未操作原生环境、配置、3307、5190 或 18108。

## ARCH-PW-006 r3 C · QA1 独立验证 · 2026-12-24 上海

**结论为 `qa_failed`，C4 有两项可离线复现的缺陷，退回 Development。** 其余需要 PowerShell 或实际镜像的检查受阻。按 [r3 规格第 3–5 节](spec.md)和 [23:57 开发交接](tasks.md)在新上下文中核对。r2 A+B 终验与清退不变。[BE-021 r3 A+B](../ARCH-BE-021-csharp-docker-delivery/checklist.md) 仅提供生产入口、运行配置及历史隔离结果。

### 正式树与定向检查

- macOS arm64，Node 22.19.0，Docker Compose 5.4.0。W 为 `platform-world/deployment/windows`，Q 为仓根 `.local/ARCH-PW-006/qa/mac/csharp`。核过 HEAD `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`、局部 git status、diff、双语入口与 CODE_INDEX。交付含未跟踪文件，已在正式树。用 Node 按交接算法复算 W 的 17 项，逐件等于开发清单，组合 SHA256 为 `886d80239807d5695eb05f8b443fa72f7ad28a571c588402915a159c7e20906b`。限定路径 `git diff --check`、双语手册各 11 处本地链接和锚点检查均 0。
- **C1 部分通过**。W 的 mjs 逐件 `node --check` 均 0。`PW006_TEST_DIR="$PWD/$Q/js/r1" node --test "$W/checks.test.mjs"` 退出 0，7 通过，1 因无 pwsh 跳过。覆盖四种合成状态、旧 Python 结构、模式与组合错配、提交、平台、镜像角色、配置和损坏包负例。默认值、参数隔离和帮助次序仅源码断言。两组无清单路径运行 `node "$W/csharp.mjs" "$PWD/$Q/<前端>/r1/site" "$(git rev-parse HEAD)"` 均按预期退出 1，未创建 site。
- **C2 部分通过**。复用开发离线构建输出，未重装依赖。独立 Node 内联核对两份 web.json 的每项与源树、快照字节，按 `digest(manifest(dist))` 重算并扫描页面、脚本、样式，未命中开发代理或注入标识。QA 初次辅助过滤错拒公开 .env.example，调整只允许公开样例后退出 0。保留开发首轮 JS 的 `price-page.test.mjs:20` 取 URL pathname 导致中文与空格路径 ENOENT 的限制，成功证据仅覆盖 source 目录。
- **C2 合成编排**。用隔离环境、禁默认 env、指向不存在的 Q 下 socket、合成镜像和配置，运行 `docker compose --env-file /dev/null -p <专属项目> -f … config --format json`。应用叠加 BE-021 prod 与 W/csharp.yml，数据库叠加 database-only、其 prod、W/database.yml 和 W/database-tls.yml。两组共四次均 0。各仅 Web 一个回环端口，backend 连接 app 与数据库私网，生产变量三项，私有卷只读、日志可写，数据库无发布、TLS 卷只读，未实绑端口。

| 组合与预定模式 | 公开输入数 / dist 文件数 | dist SHA256 | 合成回环端口 |
| --- | --- | --- | --- |
| C# + JS Daily | 279 / 106 | `ea5acbe5d21381a235d3312b0ce4d7c90e917abdc07e2c9c8530c89cd3300b4e` | 28772 |
| C# + TS ReadOnly | 300 / 107 | `ba7f13804c04729c1162d09d77d085f34affa4036673a26d07af67a03026592d` | 28771 |

### 退回 Development 的 C4 缺陷

1. **C-QA1-01 · 拒登未证实仍恢复流量**。在 `node --experimental-vm-modules --input-type=module` 内存中加载原 [operations.mjs](../../deployment/windows/operations.mjs) 与 [backup.mjs](../../deployment/windows/backup.mjs)，模拟文件、Docker、SQL 和启停。初态为运行中的 C#，转储及撤权成功，仅使 backup.mjs 第 55–59 行拒登探针抛错。记录为 `halt → backup → revoke → 拒登检查失败 → revoke → start → running`，模拟入口退出 1，复现断言退出 0。operations.mjs 第 175–183 行仅重复 SQL 收权，未复核拒登就恢复服务。第 119–124 行中断封存路径也只做 SQL 收权，不能据此声称已验拒登。按 §3.1，收权证据不足时应保持隔离并标明未核实项，普通备份故障在确认收权后仍可恢复原状态。需要补失败和对照分支的无服务回归。
2. **C-QA1-02 · 恢复改变合法口令**。[recover.mjs](../../deployment/windows/recover.mjs) 第 19 行先对整段标准输入 trim 再分行。内存执行原解析语句，输入合成密钥行和末尾一空格的 13 字符合成口令，LF、CRLF 两种行尾都解析成 12 字符，复现断言退出 0。安装允许此值，Python bootstrap 哈希及 C# 登录按原文校验。第 99 行因而向认证传错口令。恢复应保留口令内容，并覆盖带尾空格和普通口令两种输入。未连接真实库或尝试登录。

### 未执行项与交接

本机 `command -v pwsh` 退出 1。交接记录确认缺可核验的本地 BE-021 应用与 Python 维护镜像及配套清单，未复查 Docker 实例、联网或尝试构建。仅本地材料限制继续有效。返工重新交接后由独立 QA 定向复核两项缺陷，保留上述可复用证据。待任务内便携 pwsh 与同批可核验镜像、清单齐备，按规格预查容量，先 JS 后 TS，各自用专属隔离资源补以下缺项。

- C1 实际 PowerShell 帮助、参数与环境隔离。C2 两组实际安装、迁移和收权、证书和挂载、浏览器、健康及认证授权。
- C3 两组均受阻。JS 维保 POST 0 次，未验 GET、SQL 和退出失效。TS 未验拒写。两组均未运行错误身份或证书拒启。
- C4 两组均未运行跨窗口启停、真实备份和独立恢复、重启读回、候选切换及失败回退、运行日志和脱敏核验。无现场可用结论，r3 C 未交 Human Owner 终验。未接触原生服务、私有配置、3307、5190、18108、Windows、远端或发布。

**临时资源**。Node 测试子目录已自清。仅保留 Q/js/r1 空目录供续验，开发快照与证据按 [开发台账](tasks.md)保留至补测和终验后定向清退。本轮没有新建容器、服务、网络、端口、镜像、卷、数据库或持久凭据。

## ARCH-PW-006 r3 C · QA2 定向复验 · 2026-12-24 上海

**结论为 `qa_failed`。** [00:04 返工交接](tasks.md)中两项原始问题的离线复验通过。关联失败对照发现 C-QA2-01，收权结果仍可能误判，退 Development。依据 [r3 第 3–5 节](spec.md)及双语手册第 80 行，临时身份应同时满足锁户、零会话、仅 USAGE 和实际拒登。保留 QA1 原结论与有效证据。

### C4 离线证据

- 新上下文，macOS arm64、Node 22.19.0，W、Q 沿用上节。正式树 HEAD 仍为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。W 未跟踪，不能用 Git 差异替代清单。核对局部 git status、diff、开发两版清单及正式文件。Node 按交接算法独立复算 17 件与 windows-qa1-fix.sha256 逐件一致，组合 SHA256 为 `c07993ffb6988e8152f3d44533820b5637cbf5a655d115a2f08e74c4916949d9`。较 QA1 仅变更双语手册及下列五件。W 下对 operations、database、backup、recover、checks.test 的 mjs 逐件 `node --check`，以及 `node --test --test-name-pattern='C4' checks.test.mjs` 均退出 0，3 组通过。
- **C-QA1-01 原场景通过**。W 内 `node --experimental-vm-modules --input-type=module` 在内存加载正式 operations、backup 与 database 的 revoke，替代文件、Docker、SQL、服务及进程。运行态 backup 与 update 两条路径分别模拟转储成功后拒登探针抛错、返回 1045、账号未锁、仍有会话，均停库并保持 backup，未触发 start。转储异常且收权结果仅 USAGE、锁户拒登 3118 时恢复原运行态。模拟入口均为 1，复验断言退出 0。迁移、初始化、备份中断后 stop 均在探针异常时停库且不记 sealed，成功对照按撤权、锁态换密、探针、停库、封存顺序。另以 `node --input-type=module` 运行 recover.mjs 的中断分支，匹配时仅封存，错包和原进程仍在时不操作，收权抛错不封存，四项断言退出 0。
- **C-QA1-02 通过**。直接调用 [backup.mjs](../../deployment/windows/backup.mjs) 第 39–43 行 recoveryInput，LF、CRLF 分隔，末尾无换行或 LF、CRLF，普通及首尾含空格的口令 24 项逐字一致，另 5 项空行、多行、空字符等错误输入拒绝。断言退出 0。核对 [recover.mjs](../../deployment/windows/recover.mjs) 从 read(0) 到 authenticate 传递原值。未执行真实认证。

### C-QA2-01 · 关联失败路径，收权结果仍有权限却放行

[database.mjs](../../deployment/windows/database.mjs) 第 97–98 行只比较首个 ` TO ` 前的内容，忽略其余授权行。上述 VM 中固定 UUID 匹配、唯一账号、零会话、锁定 Y 和拒登 3118。让 REVOKE 返回成功，但 SHOW GRANTS 回读如下两行，模拟回执与实际授权不一致。

```sql
GRANT USAGE ON *.* TO `backup`@`localhost`
GRANT SELECT ON `pw123456789abc`.* TO `backup`@`localhost`
```

运行态 backup、update 遇转储失败均观测到 `revoke → probe → USAGE only → start → running`。另按相同方式换为对应账号和来源，migration、bootstrap-csharp、backup 三个中断窗口执行 stop 均写入 sealed。模拟入口均为 1，五个复现断言退出 0。此处证明脚本会接受矛盾回执，未声称真实 MySQL 已发生残权。应核完整授权结果，发现额外授权时保持隔离、不恢复流量、不记封存成功。返工后仅复核此项和仅 USAGE 的正常对照。

### 阻塞和资源

沿用 QA1 前端和编排证据。未重复构建或运行容器。`command -v pwsh` 退出 1，开发交接仍缺本地 BE-021 应用、Python 维护镜像及配套清单。C1–C4 实测缺项和解除条件沿用上节，JS 合成 POST 仍为 0 次。未接触现有服务、配置、指定受保护端口或远端。正式树已整合，未交 r3 C 终验，无 Windows 或现场可用结论。

本轮无新增临时资源。QA1 的 Q/js/r1 空目录和开发台账中的资料继续保留供补测和终验，之后按台账定向清退。

## ARCH-PW-006 r3 C · QA3 定向复验 · 2026-12-24 上海

**整体结论为 `qa_blocked`。C-QA2-01 离线复验通过。** 按 [r3 第 3–5 节](spec.md)及 [QA2 返工交接](tasks.md)，仅复核授权回读和相关备份、中断路径。QA1、QA2 历史与已通过证据保留，r2 A+B 终验不变。

- 新上下文，macOS arm64，Node 22.19.0。局部 `git status --short --untracked-files=all`、`git diff` 和 `git rev-parse HEAD` 确认 W 已在正式工作树，仍未跟踪，基线为 `fb5498572c03d76dfaa472e4ac24d1aa53d76b6e`。仓根 `node --input-type=module` 按开发算法重算 17 件，与 J/windows-qa2-fix.sha256 逐件一致，组合 SHA256 为 `ee6816b28b66c455e1c18674333633feef91c1ea5fde26451e177f4b4b3175fe`，退出 0。J 为 `.local/ARCH-PW-006/dev/mac/csharp/js/r1`。两版清单 `diff -u` 仅 [database.mjs](../../deployment/windows/database.mjs) 和 [checks.test.mjs](../../deployment/windows/checks.test.mjs) 有差异。
- C4 在 W 运行 `node --input-type=module`，内存提取正式 revoke 函数，替代 SQL 和登录探针。第 97–98 行对 SHOW GRANTS 完整回读作全等比较。backup@localhost、migrator 和 bootstrap 各自限定来源的单行 USAGE 均进入锁态换密和探针。分别附加第二行 SELECT、改账号、改来源、附加 WITH GRANT OPTION，12 例均在换密及探针前拒绝。3 个正例、12 个反例断言通过，退出 0。
- W 内 `node --test --test-name-pattern='C4 backup failure|C4 interrupted grants' checks.test.mjs` 退出 0，2/2 通过。转储失败且回读残留 SELECT 时，运行态 backup、update 保持 backup 阶段并停库，不重启入口。migration、bootstrap-csharp、backup 三个中断窗口均停库且不记 sealed。单行正确 USAGE 且模拟 3118 的对照分别恢复原运行态或完成封存。以上均为无服务模拟。

**阻塞与交接。** `command -v pwsh` 退出 1。按交接仍缺本地可核验的 BE-021 应用镜像、Python 维护镜像及同批清单。未查询 Docker 或任何服务，未联网，未接触现有配置、受保护端口、Windows 或现场。沿用 QA1 的 C1–C4 缺项，材料齐备后仅补实际入口和两组独立隔离演练，先 JS Daily 后 TS ReadOnly。JS 合成 POST 仍为 0 次。r3 C 暂不交终验，目标环境可用性未证实。

本轮无新增或回收的临时资源。Q/js/r1 和开发台账所列资料仍供补测与终验核查，终验且必要证据持久化后定向清退。
