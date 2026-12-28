Task ID: ARCH-PW-024
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1，交协调者同步索引并收尾任务资源
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与安装说明
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-022

# r1 独立验证

2026-12-28（上海时间），Verification 在 Development 交接后以 fresh context 独立读取[批准范围](spec.md)、[开发交接](tasks.md)、正式工作树、差异、核验脚本及测试输出。环境为 macOS arm64、Node 22.19.0、项目 Python 3.13.3。仅使用公开模板、隔离副本、合成配置与命令替身。

## 核验对象

- `git rev-parse HEAD` 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。候选已整合至正式工作树，尚未提交。`shasum -a 256` 核对 spec 为 `297db3002a28c7edc70e95de224bfea974fe5dcccee78afb1084d43a40e784e5`，tasks 为 `0f393e17c8d68f9fa965ff8245f9bb760e6200b5235600b489412a98ef6e8b5a`。
- 仓根 `python3 -B .local/ARCH-PW-024/audit.py` 与独立 `python3 -B -` 按 Git 公开文件清单重算，均退出 0。以包含 022、023 的开发前公开文件摘要为准，排除任务与协调索引，共 38 修改、2 删除，差异 SHA256 为 `5ad3fb2d085f437640f7193df2c7ee1e807905b97abfd82917dcb9c32525b0a8`。结合 `git diff` 与当前文件逐项核对，未将 HEAD 以来的前序变更计入本次。实施前只留摘要，无法由 Git 单独还原原未跟踪文件的全文。

## 按规格核验

| 场景 | 独立结果与依据 |
| --- | --- |
| 主力 Dev | 通过。[启动器](../../deployment/dev.mjs)和两套 Dev Compose 与基线一致。分别以两套创建，随后启动、重建、切至对端、启动、重建、切回，共 14 步。默认 bind，首次生成 db.env、app.env，依次调用配套库初始化、应用账号授权和 admin 创建。后续沿用相同库、JWT、C# 密钥和初始凭据，未再次调用初始化。Web/API 分别为 5191/8000 和 5190/18108，MySQL 无宿主发布。可选 .env.dev 只传绑定和 Python 授权。 |
| 主力 Prod | 通过。核对 Linux Bash 与 Windows PowerShell 参数及[共用分派](../../deployment/windows/external.mjs)。空库 check 后才可 init-db，已初始化库 attach 核 UUID 和有效管理员，拒绝反向混用与重复初始化。两套均可选，默认端口 18081/18108 和 18082/18109。核对 Python 私有 app.env、C# runtime.json 与 CA、Daily 和独立只读账号。两端授权默认空、省略保留、显式空数组撤权、越权子集拒绝。手工 TS 的 PW_ENV_FILE 指向唯一连接配置，PW_DB_NETWORK 选原外部网络，叠加后仅后端加入，未引入 MySQL 服务或初始化动作。 |
| Python + JS | 通过。仅移除组合目录下 docker-compose.dev.yml 和 .env.docker.dev.example。独立扫描非任务公开文档、脚本和模板，旧专属路径与启动命令命中 0。四种统一 Dev 动作均在引擎调用前拒绝 python-js。保留前端共享模板、Dockerfile 和旧权限比对。JS 模板的通用 8000 代理值由 C# Dev Compose 明确覆盖为 backend:18108。核验 Windows js 选择和 prepare 生成的生产路径、手工生产只读挂载、独立交付 Web/API 示例和本地镜像策略。 |
| 测试和说明 | 通过。四份指定测试保留 database-only、生产路径和挂载等混合断言。核对 13 对变更文档的命令、工作目录、授权与配置来源，历史说明和旧卷保护已区分。中文 linux-dev 第 13、17–26 行须按系统表先从仓根进入 platform-world/deployment，英文第 13 行统一说明该步骤。两版 13 个命令匹配，三个入口都在部署目录，直接跳过切目录会找不到脚本。 |

## 验证命令与限制

以下从仓根定义 `D=$PWD/.local/ARCH-PW-024`、`PY=$PWD/platform-world/backend-python/.venv/bin/python`。已审查交接脚本后独立执行。

- 仓根 `git diff --check`、`python3 -B "$D/links.py"`、`"$PY" -B "$D/guard.py"` 各退出 0。65 份文档、1,464 项相对引用、159 个锚点无失效，模板与 Compose 静态断言通过。
- 在 `platform-world/deployment` 执行 `node "$D/dev/lifecycle.mjs"`、`node "$D/dev/prod.mjs"`、`"$PY" -B "$D/dev/layout.py"` 各退出 0。另用 `node --input-type=module` 从标准输入执行独立内存用例，调用端口、角色、迁移比对与 C# runtime 逻辑。首次自制目标格式不合规，退出 1，按正式约束修正合成输入并保留反例后完整复跑退出 0。未改实现或测试。
- 仓根 `python3 -B "$D/clean.py"` 退出 0。隔离复制并比对 1,735 份公开文件，未带入旧文件或本机配置。Node dev.test.mjs 通过 14，过滤 8 个需 Docker CLI 的模型测试。windows/checks.test.mjs 通过 34，隔离 PATH 无 pwsh，跳过 1 个帮助与非法参数测试。Python unittest test_rehearse_storage 通过 20，pytest 指定 mapping 兼容测试通过 1，禁用插件发现产生 2 条 asyncio 配置警告。合计 69 通过。两份 Bash 语法、6 个 Node 语法及两份 Python 内存编译均通过。

## 结论与交接

**qa_passed**，r1 离线范围无阻断或待返工项。Human Owner 最终验收待定。未调用 Docker CLI、联网、启动服务、访问实库、读取本机真实 env 或归档。离线结果不证明已提交的新检出、目标机运行或数据库来源授权。实机部署、真实迁移和 022 的 MySQL 1130 补测仍需另批。

临时资源方面，隔离副本与夹具由检查脚本自动清理，独立内存用例未落盘。未新增持久临时资源。交接已有的 `.local/ARCH-PW-024/` 基线、脚本、输出和计时记录保留供复查，终验及证据持久化后由协调者定向清理。

## QA2 · r1 双语首启导语增量复核

2026-12-28（上海时间），独立 Verification 在[补充交接](tasks.md)后以 fresh context 复核正式工作树。**qa_passed**，无阻断或返工项，交 Human Owner 最终验收。上文保留 QA1 原始证据，以下为当前候选。环境为 macOS arm64、Python 3.9.6，命令从仓根执行，均退出 0。

- `git rev-parse HEAD` 与 QA1 相同。`shasum -a 256` 确认获批 spec 未变，补充交接 tasks 为 `ca238bf5c7711612592cc9bf3c88f5986ce7a5beccefdc4f03c9af69d364f586`，追加本节前清单为 `9eb12356ab5cdfd7e1ca2a256189cb13ac5e679c71ded6647beeed54d1d40195`。
- `python3 -B .local/ARCH-PW-024/audit.py` 与独立 `python3 -B -` 按 QA1 公开文件范围重算，38 修改、2 删除，差异 SHA256 为 `cb302691ab9b482437ff1fe5d00573ff894d388523856e4bf97034f71b200b34`。仅在内存中用 `qa1-docs.json` 两份原文替换对应输入，复现 QA1 的 `5ad3fb2d085f437640f7193df2c7ee1e807905b97abfd82917dcb9c32525b0a8`。该范围内其余文件内容未变。
- 对照[英文指南](../../deployment/linux-dev.md)和[中文指南](../../deployment/linux-dev.zh-CN.md)与 QA1 原文，仅第 13–15、23 行首启说明变化。两版均先从仓根执行 `cd platform-world/deployment`，首次只选对应系统脚本或 Node 命令创建一次。C# + JS 将组合参数替换为 `csharp-js`。已运行脚本时只执行第二行 `node dev.mjs status`。核对 dev.sh、dev.ps1 转发与 dev.mjs 参数规则，两版命令顺序一致，各 2 个 shell 代码块及 17 项本地链接均与 QA1 相同。
- `git diff --check` 通过。`python3 -B .local/ARCH-PW-024/links.py` 覆盖 65 份文档、1,464 项引用和 159 个锚点，0 问题。

正式工作树已整合，尚未提交。主力 Dev、Prod、Python + JS 兼容及其他测试沿用 QA1 结果和限制，本轮未重跑。未读取真实配置或使用 Docker、网络、服务、数据库。目标环境可用性未验证，现场及 022 补测仍需另批。

本轮无新增或回收的临时资源。`.local/ARCH-PW-024/` 中的 QA1 原文、基线、脚本、输出和计时记录供复查，待终验和证据持久化后由协调者清理。

## Human Owner 最终验收

2026-12-28（上海时间），Human Owner 确认 **`owner_accepted`**，原话如下。

> 可以，ARCH-PW-024 r1 验收通过。

终验覆盖 r1 退役旧 Python + JS 独立 Docker Dev、保留生产兼容入口及同步双语安装指引，以 QA2 候选和上述两轮离线验证为依据。登记前清单 SHA256 为 `655d763e647e6f15cc95b55caa01e49c2b1d7027a8f90ee17e2ec0e143bdc177`。本次仅记录决定，未追加运行测试。目标机部署、真实数据库操作与 ARCH-PW-022 的 MySQL 1130 补测均在本次验收范围外。

本次登记无新增或回收的临时资源。双语索引同步及 `.local/ARCH-PW-024/` 的定向清退交协调者在核对正式工作树和持久证据后执行。
