Task ID: ARCH-PW-032
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-032 r1，仅限双语导航与文件用途说明、离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段 2C 公共 Compose 文件整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-031

# 2C 公共 Compose 文件整理

## 建议与取舍

[031 r1](../ARCH-PW-031-deployment-layout/spec.md) 的 2A、2B 已验收。2C 已单独获批。**9 个文件全部保留在部署根目录，只在双语总览按用途分组**。这样能直接查到各启动入口使用哪些文件，代价是根目录文件数量不减少。

曾考虑只移动 4 个脚本内部叠加文件。即使只改脚本的后续 `-f` 参数，已建容器的 `com.docker.compose.project.config_files` 也可能仍记录旧路径。日常启动沿用原 MySQL 容器，不会因此刷新标签。依赖旧路径的 Desktop 操作或外部工具可能找不到文件。本轮未检查真实容器，不能断言具体标签或 Desktop 行为。为保留路径，不使用副本、跳转壳或符号链接，不自动重建或改写站点。

## R01 文件去向与理由

下表均相对 `platform-world/deployment/`，全部原名原位。前 5 个承担基础、手工或已登记入口，后 4 个由受控脚本叠加。

| 文件 | 实际引用及保留理由 |
| --- | --- |
| `docker-compose.dev.yml` | `dev.mjs` 的首个 `-f`。两种 Dev 组合共享此基准，移动会影响相对路径解析。 |
| `docker-compose.database-only.yml` | `database-only.mjs`、Windows 数据库流程及旧库手工 ps、start、stop 使用。保留 `PW_DB_ENV_FILE` 和原缺省相对路径。 |
| `docker-compose.database-only.private.yml` | `lib/project.mjs` 写入站点 `db.env` 的 `COMPOSE_FILE`，`init-db.mjs` 精确核对，专用于私有内网。 |
| `docker-compose.database-only.prod.yml` | Python + TS 手工 PowerShell 命令、`windows/database.mjs` 和 `windows/build.mjs` 的文件清单均引用，保留原端口规则。 |
| `docker-compose.app-private.yml` | 手工 Python Prod、站点 `compose.env`、初始化核验、Windows 应用及构建清单使用。 |
| `docker-compose.database-only.bind.yml` | 受控独立库的第二层，覆盖专用环境和回环端口。bind 与 volume 两种模式都用。 |
| `docker-compose.bind.yml` | 两个启动脚本按模式拼接，绑定已核验的数据目录，保留禁止隐式创建目录的约束。 |
| `docker-compose.volume.yml` | 同一模式分支使用已登记的外部卷，与 bind 互斥。 |
| `docker-compose.bind-case.yml` | 仅符合新 bind 策略时追加命令与标签，不能直接套给历史库。 |

## R02 最小交付

仅在 [英文总览](../../deployment/README.md) 和 [中文总览](../../deployment/README.zh-CN.md) 现有部署组合表旁增加一张紧凑的入口与顺序表，链接九个文件和现有操作手册。只解释脚本如何选文件，不新增手工启动指令。覆盖以下路径。

- Mac、Win11、Linux 的 `dev.sh`、`dev.ps1` 或直接 Node 入口均沿用 `dev.mjs`。顺序为 Dev 基础文件 → 非 legacy 站点的 bind 或 volume → 适用时 bind-case → 对应 Python + TS 或 C# + JS 组合文件。原 legacy 分支跳过存储叠加。
- 受控独立库使用数据库基础文件 → database-only.bind → bind 或 volume → 适用时 bind-case。旧库手工单文件入口、私有内网和带端口的生产流程分别说明，不混用。
- 手工 Python Prod 先用组合目录的生产文件，再加 app-private。Windows 托管流程保留自己的末层文件及构建清单。Linux 外置库入口 `linux-prod.sh` 继续调用 `windows/external.mjs`，不引导用户叠加本地数据库。其他组合、原生与独立交付入口保持原样。

除本任务角色文件与 PW 双语 PLAN、plans 索引外，不改其他文件。不创建 `compose/`，不改 YAML、脚本、测试、配置、命令、工作目录、环境加载、项目名、构建上下文、挂载、端口或存量站点。禁止读取真实配置和运行数据、调用 Docker、联网、部署、操作实例或提交 Git。

## 离线验收与回退

1. **AC01** 核对双语表中 9 个文件各有有效链接，检查新增相对链接、锚点和语言对应关系，保留原章节入口。
2. **AC02** 对照 R01 所列公开源码、手工命令与站点模板，核对首文件、覆盖顺序、模式互斥及旧站点例外。识别动态拼接，避免把文件名中的 bind 误读为限定存储模式。
3. **AC03** 对照实施前工作树确认只新增表及必要说明，命令块和配置路径逐字不变，九个文件无改动。仅做文档、静态引用和差异检查，不跑应用测试或 Compose 模型。结论不覆盖实机或 Desktop 操作。

若导航错误，只撤回本次双语增量，保留并行修改。若以后仍要物理归档，优先另审后 4 个文件，先确认历史路径使用方及旧站点过渡办法，再单独审批模型等价检查和必要实机验证。本次不授权这些工作。

## 审批与交接

Human Owner 已批准 r1，原话如下。

> 批准 ARCH-PW-032 r1，按你的建议保留 9 个 Compose 文件原位置，只完善中英文导航和文件用途说明。控制好测试范围，只做离线验证，不动部署脚本和现有实例，完成后提交独立 QA。

按 `aiis`、`project-governance` 管理任务，Development 按 `backend-script-tooling` 核对入口和文档，记录静态检查证据并交 fresh-context Verification 独立复核，最后由 Human Owner 验收。
