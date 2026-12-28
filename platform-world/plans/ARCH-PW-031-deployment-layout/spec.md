Task ID: ARCH-PW-031
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-031 r1 的 2A 和 2B，2C 另批
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-030

# PW 部署目录第二阶段整理

沿用 [030 已验收手册](../ARCH-PW-030-deployment-guides/spec.md)的内容和操作顺序。让使用者从[部署总览](../../deployment/README.zh-CN.md)找到操作入口，让维护者在固定子目录找手册、测试与共享实现。2A、2B 已一并获批，按顺序分两组差异交付，一次独立复核。

## R01 不变项

以下短路径相对 `platform-world/deployment/`。根目录保留 `dev.sh`、`dev.ps1`、`dev.mjs`、`database-only.mjs`、`init-db.mjs`、`linux-prod.sh`、`sources.mjs`。保留原工作目录、命令、参数、默认值和退出行为，包括 Windows、各组合和独立交付入口。手册移位不改变命令执行位置。

所有环境文件和示例、`mysql-policy.json`、Compose、构建上下文、站点登记、证书、运行目录和数据位置不动。保留原有权限、UUID、挂载、项目归属和防误操作检查。无新配置、代理启动器、依赖或安装步骤。

## R02 先做 2A，整理手册和测试

- 根目录的 `install`、`dev`、`database-only`、`prod`、`configuration`、`permissions`、`sources`、`storage`、`troubleshooting`、`linux-prod`、`windows`、`windows-csharp` 共 12 对英文及中文手册原名迁入 `docs/`。只修导航、相对路径和必要的位置说明。组合、Windows 子目录与独立交付文档原地保留。
- 保留根 `README.*` 和已有 `linux-dev.*` 双语入口及全部原章节锚点，更新跳转。迁移页保留标题、显式锚点和语言互链。当前维护文档直达新路径。**移走的 24 个旧文件不逐一留跳转页**，外部书签及历史任务中的这些旧路径会失效。总览列出统一换址说明，文件名前增加 `docs/`，片段不变。不改历史证据，不用符号链接。
- 根 `bootstrap.test.mjs`、`dev.test.mjs`、`sources.test.mjs` 原名移至 `tests/`。先校正导入、读取入口源码和样例的基准目录、子进程 cwd 和模拟路径。前两者仍以部署根为基准，后者访问后端和前端时仍以 PW 根为基准。保留断言及用例。仅维护者指定文件运行测试的路径变化，三条新路径在总览中列明。

## R03 再做 2B，收拢五个内部模块

| 迁入 `lib/` | 需保持的解析结果 |
| --- | --- |
| `bootstrap.mjs`、`bind.mjs` | 继续引用部署根下的 `windows/common.mjs` |
| `project.mjs` | 仍取 `python-typescript/app.env.example` 和原公共依赖 |
| `storage.mjs` | 仍取部署根策略文件和仓库根 `runtime/`，保留同目录 bind 依赖 |
| `prepare.mjs` | 构建路径仍以 PW 根为准，保留同目录 storage 依赖 |

按模块文件位置计算，禁止用调用者当前目录替代。只改上述模块、四个根 Node 入口及三份测试的必要路径，包括读取脚本文本、切片执行和路径断言。另将 `windows/database.mjs` 的 `../storage.mjs` 引用改为 `../lib/storage.mjs`。旧内部模块路径不设转发层。

`windows/common.mjs` 同时服务多平台和托管流程，`permissions.mjs`、`csharp.mjs` 还承担直接命令或模板定位。三者均留在 `windows/`。不改托管 Prod、权限语义或平台适配，不拆分其实现。

## R04 允许同步的引用

除上述文件外仅修实际受影响的路径。包括根 `CODE_INDEX.md`、部署树内现行双语 Markdown、PW 及其两前端两后端 README、PW `docs/` 中的后端配置和 Python + TS 开发及运维手册、仓库 `runtime/README.*` 公共存储指引。只允许修改以下示例中指向权限手册的注释，不改键值或位置：

- 部署目录下 `python-typescript/.env.prod.example`、`csharp-javascript/.env.prod.example`。
- PW 下 `backend-csharp/.env.docker.prod.example` 和两前端的 `.env.production.example`。

本任务三文件及 PW 双语 PLAN、plans 索引按角色分工维护。发现其他可执行依赖需扩大范围时先回 PM。保留并行工作，不做无关整理。

## 最小离线验收

1. **AC01（2A）** 对照移动前清单核齐 12 对手册和 3 个测试。检查双语互链、相对链接、标题及显式锚点，覆盖旧总览与 linux-dev 跳转、现行外部引用和示例注释。对比命令块、原工作目录与安全提示，确认无行为差异。
2. **AC02（2B）** 逐文件运行 `node --check` 检查变动的 mjs，静态解析根入口、测试、Windows 反向引用及内部导入链。对照策略、模板、构建、运行目录绝对位置和测试文本读取目标，确认无遗漏。核对 Shell、PowerShell 的原调用及所有 Compose 文件未变。
3. **AC03（合并交付）** 在部署根以项目 Node 运行 `node --test tests/sources.test.mjs`、`node --test --test-name-pattern="^ARCH-PW-028 create probes" tests/dev.test.mjs`，以及 `node --test tests/bootstrap.test.mjs`。仅运行合成或模拟用例。实际创建临时文件的测试改用仓库 `.local/ARCH-PW-031/` 下唯一目录并定向清理，禁止写旧任务目录。全量 `node --test tests/dev.test.mjs` 会调用 Docker Compose，不在本次执行范围。核实筛选命中，禁止用跳过、删断言或放宽检查代替通过。
4. **AC04** 对比正式工作树变更清单，检查索引、空白和越界修改。Development 记录基线、命令、退出码、限制及资源收尾，交 fresh-context Verification 复核同一差异和必要离线证据。无 Docker、联网、真实配置、数据库、应用启停、构建发布、实机部署或 Git 提交。结论仅覆盖离线路径兼容。

## 2C 仅规划，必须另行审批

拟将部署根 9 个 `docker-compose.*.yml` 归入 `compose/`。先另案核对首个 `-f` 文件决定的相对路径、项目目录、环境文件、挂载、构建上下文、叠加顺序、手工命令兼容和跨平台模型等价性。r1 不移动文件、不改调用、不做模型验证。2C 不阻塞 2A、2B 验收。

## 风险、回退与审批

主要风险为旧书签失效、漏改字符串路径及目录层级偏移。按 2B、2A 逆序仅撤回本任务移动和对应引用，保留并行修改，无数据回退。若要求所有旧书签继续有效，须在实施前改定文档保留范围。

- Human Owner 已批准 r1 的 2A、2B 及上述旧链接取舍，2C 仍须单独审批。
- 协作遵循 `aiis`、`project-governance`。获批后 Development 和 Verification 按 `backend-script-tooling` 核对脚本边界，按 `code-document-indexer` 核对索引。独立 QA 后交 Human Owner 终验。

Human Owner 范围批准原话

> 批准 ARCH-PW-031 r1，按你的建议推进 2A 和 2B，接受手册路径调整，2C 单独审批。保持现有启动命令和配置路径不变，控制好测试范围，只做离线验证，现有实例不要动，完成后提交独立 QA。
