Task ID: ARCH-PW-002
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-PW-002 r2，交 Development 按本规格实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW 部署组合目录与现行 Compose 入口
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 4 节
Related Task: ARCH-PW-001、ARCH-DOCKER-002、ARCH-DEV-001
Created: 2026-12-03 Asia/Shanghai
Updated: 2026-12-03 Asia/Shanghai

# PW 部署组合目录与运行入口 · r2 规格

## 1. 基线与目标

r1 已获精确范围批准。正式工作树的 r1 最终源码经独立 QA2 复验通过，Human Owner 源码最终验收待定，运行环境名称切换与旧库样本复核待另批停启窗口。本节引用 r1 的证据，r2 以该工作树的 QA2 通过版本为实施基线。评审基准 HEAD 为 `659ad709dfc16f9dfe8b715156a2b844db410bd9`，其中三份 Compose 的 r1 工作树 Git blob 依次为 dev `22a7967d82ea8c23d8b4df731a747e7fb8ecead3`、prod `343d6153728732a19f8cd16d106d3469be7167d2`、database-only `d1e3fea662a2d7c4b3e38b1e2fecc46e2bc63c25`。两份指南以 Development F01 返工后的 blob 为准。[r1 开发交接](tasks.md) · [r1 独立 QA2](checklist.md#qa2-独立复验)

r2 拟将实际已有的 Python + JavaScript 部署配置集中在组合目录。双语部署指南给出四种组合的支持状态，其他组合到具备实际配置时再建目录。Compose 项目与数据库资源沿用 r1 身份。

## 2. 要求

1. **R01 归位现行文件。** 将 `platform-world/deployment/docker-compose.dev.yml` 和 `platform-world/deployment/docker-compose.prod.yml` 分别移动到 `platform-world/deployment/python-javascript/docker-compose.dev.yml` 和 `platform-world/deployment/python-javascript/docker-compose.prod.yml`。每个场景只有一个现行入口，文件名继续按 `dev` 和 `prod` 区分。两份文件头写明 Python FastAPI 后端与 Vue 3 / Vite JavaScript 前端，prod 头部引导至上级双语部署指南。共享的 `platform-world/deployment/docker-compose.database-only.yml` 原址原内容。
2. **R02 路径等效。** 根据组合目录深度调整 dev 的 Python/JavaScript `build.context`、`env_file`、源码 bind，以及 prod 的后端 `build.context`、prod env、日志、预构建 `dist`、Nginx 配置 bind。dev 的 `x-backend-dev` 扩展内上下文、环境文件、源码挂载按同一规则调整。每个实际源路径仍指向 r1 的同一宿主位置，容器内挂载目标照旧。prod 缺少前端文件时的诊断命令继续从 `platform-world/deployment/` 运行 `pnpm --dir ../frontend-javascript build`。
3. **R03 双语部署指南。** 补充组合支持矩阵。`python-javascript` 为现行，链接 dev、prod 文件。`python-typescript`、`csharp-javascript`、`csharp-typescript` 均为规划。README 的运行示例统一从 `platform-world/deployment/` 开始，dev/prod 的 `-f` 参数带 `python-javascript/`，dev 的显式 `--env-file ../backend-python/.env.docker.dev` 继续按该命令工作目录解析。database-only 继续使用同级配置与 r1 已有库操作。保留现有操作章节锚点、初始化条件和 r1 容器名称说明。
4. **R04 同步现行引用。** 更新源码索引的两条活跃 Compose 路径、多仓库说明第 21 节长期开发表述，以及 Python 后端、JavaScript 前端双语 README 的产物部署入口路径。保留多仓库说明第 2 节历史示例、第 21.3 节既有记录和原任务证据。
5. **R05 资源与行为。** 三个顶层 `name`、r1 的 `container_name` 配置、服务键、镜像、Dockerfile、端口、网络、卷、启动依赖、健康检查、命令、环境值与应用行为沿用 r1。已有 dev 和 database-only 的 `mysql_data` 分别解析为 `aiis-ics-arch-dev_mysql_data`、`aiis-ics-arch-database-only_mysql_data`，并分别挂载到各自 MySQL 的 `/var/lib/mysql`。Nginx 继续按 `backend:8000` 访问内部服务。

## 3. 精确实施范围

| 文件 | 允许改动 |
| --- | --- |
| `platform-world/deployment/docker-compose.dev.yml` → `platform-world/deployment/python-javascript/docker-compose.dev.yml` | 文件归位、文件头及 R02 的源路径。 |
| `platform-world/deployment/docker-compose.prod.yml` → `platform-world/deployment/python-javascript/docker-compose.prod.yml` | 文件归位、文件头及 R02 的源路径。 |
| `platform-world/deployment/README.md`、`platform-world/deployment/README.zh-CN.md` | 支持矩阵、现行操作命令和配置路径。 |
| `CODE_INDEX.md` | dev 和 prod 两条 Compose 路径。 |
| `docs/multi-project-pm.md` | 第 21 节开头的现行 dev Compose 路径。 |
| `platform-world/backend-python/README.md`、`platform-world/backend-python/README.zh-CN.md`、`platform-world/frontend-javascript/README.md`、`platform-world/frontend-javascript/README.zh-CN.md` | 现行 prod Compose 文件引用。 |

PM 维护 `spec.md`，获批后分别由 Development 和 fresh-context Verification 在各自权威文档中追加 r2 记录，保留 r1 历史。协调者按真实状态同步 PW 双语 PLAN 和任务目录中本任务条目。

本次范围为工作树配置、文档和静态验证。实际构建、启停、重建、改名、删卷、迁移、数据库操作和部署采用走单独运行批准。项目外配置、实际 `.env` 和各任务并行改动按各自归属保留。

## 4. 实施与验收

Development 与 Verification 按 `docker-project-ops` 核对。先记录并留存 r1 QA2 比对基线，再完成文件归位、同步现行文档与静态检查。临时基线可放 `.local/ARCH-PW-002/`，供 fresh-context Verification 按 r1 已复验 blob 复核与重新解析。基线只需 Compose 和必要的合成输入，证据使用脱敏配置解析或任务隔离夹具。

| ID | 可核对的结果 |
| --- | --- |
| AC01 | 当前仅有 `python-javascript/` 的 dev、prod 和上级 database-only 三个现行入口。三者项目名、容器名、默认映射和操作场景符合 R01、R05。无其他组合的实体目录或 Compose 占位文件。 |
| AC02 | 用实际旧目录、新目录分别静态解析 r1、r2，使用等效环境，包含默认项目、显式 `-p` 及 dev 的 bootstrap profile。核对服务模型语义相同，实际 build/context、env、挂载源解析为同一绝对资源，容器内目标、服务依赖、诊断及启动命令一致。对 Compose 输出保留原相对字符串的 dev `x-backend-dev` 中 `build.context`、`env_file`、`volumes` 先分别按文件目录验证其路径指向，再在模型比较中归一扩展字段。 |
| AC03 | 核对两套默认 MySQL 卷名、源和 `/var/lib/mysql` 目标均匹配 r1。以显式项目名验证 database-only 和 dev 的物理卷前缀与 r1 解析语义相同，三个入口的容器名及网络语义一致。database-only 文件字节与 r1 复验基线相同。 |
| AC04 | 双语 README 支持矩阵与现行文件、计划状态一致，部署目录下各 dev/prod `-f` 和显式 `--env-file` 路径可解析。新链接及现有主要章节入链有效，活跃引用均指向新路径，历史记录不回写。`git diff --check` 通过，定向 diff 在精确范围内。 |

## 5. 风险与回退

- Compose 文件路径与终端工作目录分别决定 YAML 源路径和显式 `--env-file` 路径。用指南指定的工作目录和原项目身份操作，防止错误解析路径或生成新的命名卷。
- 源码回退恢复 r1 的两份文件路径和相应现行文档引用。已有容器和原命名卷的运行采用按获批窗口处理。

## 6. r2 审批记录

- 2026-12-03 Asia/Shanghai · PM 起草 r2，待 Human Owner 精确范围批准。
- 2026-12-03 Asia/Shanghai · Human Owner 在会话中明确回复「批准 ARCH-PW-002 r2」。精确 r2 源码范围获批，交 Development。

## 7. 冻结的 r1 规格

以下保留 r1 批准时的完整规格。r1 验收状态以独立 QA2 与实际 Human Owner 决定为准。

<details>
<summary>ARCH-PW-002 r1 原文</summary>

````markdown
Task ID: ARCH-PW-002
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 ARCH-PW-002 r1，交 Development 按本规格实施与自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: PW 双语部署说明与单实例 Compose 容器命名
Owner: AIIS ICS Architecture Platform World
Acceptance Chain Reference: [Development Lifecycle Workflow](../../../.codex/workflows/development-lifecycle-workflow.md)及本规格第 4 节
Related Task: ARCH-PW-001、ARCH-DOCKER-002、ARCH-DEV-001
Created: 2026-12-03 Asia/Shanghai
Updated: 2026-12-03 Asia/Shanghai

# PW 部署说明与容器命名 · r1 规格

## 1. 目标与基线

先更新 PW 双语部署说明，再同步三套 Compose 的容器命名。当前部署组合是 `backend-python` 的 FastAPI 后端和 `frontend-javascript` 的 Vue 3 / Vite 前端。`dev` 已为 MySQL 和前后端设置固定名称，`database-only` 的 MySQL 与 `prod` 的前后端使用 Compose 生成名称。当前 Docker 只读观察看到 `aiis-ics-arch-database-only-mysql-1` 正常运行，发布端口为 `3307`，卷 `aiis-ics-arch-database-only_mysql_data` 挂到 `/var/lib/mysql`。完整 dev 的独立卷为 `aiis-ics-arch-dev_mysql_data`。这是实施前基线。[PW 部署说明](../../deployment/README.zh-CN.md) · [PW 目录与运行入口验收](../ARCH-PW-001-layout-entrypoints/checklist.md)

## 2. 要求

1. **R01 部署文档。** 在中英文部署 README 开头明确技术组合和 `dev`、`database-only`、`prod` 三种入口。`dev` 启动热更新开发栈，`database-only` 仅启动 MySQL，`prod` 运行 Python 后端，由 Nginx 提供预先构建的 JavaScript 前端 `dist`，后端连接独立 MySQL。说明命令的工作目录、显式 `-f` 和环境文件路径。保留现有操作章节锚点和可用入口。将生产 Compose 顶部旧 `INITIALIZATION` 提示指向同目录部署 README。
2. **R02 已有库的停启。** 双语补充已有 `database-only` 的操作段落，命令使用 `mysql` 服务键。停启前确认 Compose 项目 `aiis-ics-arch-database-only`、现有卷及短暂停机窗口。普通 `down` 保留命名卷，随后用 `up -d mysql`，并核对容器健康、新容器在 `/var/lib/mysql` 使用同一卷及一条已知业务记录可读。已有容器只需恢复运行时可用 `start mysql`。首次建库、显式迁移及按需初始化账号仍按各自条件处理。注明 `down -v` 会删除命名卷。[Docker Compose up](https://docs.docker.com/reference/cli/docker/compose/up/) · [Docker Compose down](https://docs.docker.com/reference/cli/docker/compose/down/)
3. **R03 固定容器名。** 精确修改下表五个 `container_name`，使用 `${COMPOSE_PROJECT_NAME}` 作为前缀。该方式支持 `database-only` 与 `prod` 通过 `-p` 选择独立项目。`dev.mysql` 和 `dev.migration` 沿用现有固定名。保留三个 Compose 项目名、服务键、镜像名、构建上下文、端口、网络、依赖、健康检查、环境文件、卷和绑定挂载。生产 Nginx 仍通过 `backend:8000` 访问后端。README 记录默认项目的容器名，操作示例使用服务键。[Docker Compose 服务配置](https://docs.docker.com/reference/compose-file/services/#container_name)
4. **R04 现行与历史引用。** `docs/multi-project-pm.md` 第 21.3 节名称列表按 ARCH-DEV-001 当时记录保留。仅更新列表说明句，明确现行容器名以 PW 部署说明为准。

| Compose 入口 | 服务键 | 配置值 | 默认项目的容器名 |
| --- | --- | --- | --- |
| `database-only` | `mysql` | `${COMPOSE_PROJECT_NAME}-mysql` | `aiis-ics-arch-database-only-mysql` |
| `dev` | `backend` | `${COMPOSE_PROJECT_NAME}-backend-python` | `aiis-ics-arch-dev-backend-python` |
| `dev` | `frontend` | `${COMPOSE_PROJECT_NAME}-frontend-javascript` | `aiis-ics-arch-dev-frontend-javascript` |
| `prod` | `backend` | `${COMPOSE_PROJECT_NAME}-backend-python` | `aiis-ics-arch-prod-backend-python` |
| `prod` | `frontend` | `${COMPOSE_PROJECT_NAME}-frontend-javascript` | `aiis-ics-arch-prod-frontend-javascript` |

## 3. 精确实施范围

| 文件 | 允许改动 |
| --- | --- |
| `platform-world/deployment/README.md`、`platform-world/deployment/README.zh-CN.md` | R01–R03 的导语、操作段和命名说明。 |
| `platform-world/deployment/docker-compose.dev.yml` | `backend`、`frontend` 的 `container_name`。 |
| `platform-world/deployment/docker-compose.database-only.yml` | `mysql` 的 `container_name`。 |
| `platform-world/deployment/docker-compose.prod.yml` | `backend`、`frontend` 的 `container_name` 及 R01 的文件头提示。 |
| `docs/multi-project-pm.md` | R04 的一条历史列表说明。 |

本规格由 PM 维护。获批后 Development 写本任务的 `tasks.md`，交接后 fresh-context Verification 写本任务的 `checklist.md`。协调者按真实状态同步 PW 双语 PLAN 和任务目录中本任务条目。历史任务及其索引原有条目按原记录追溯。

源码验收由 Development 和 fresh-context Verification 完成。Docker 构建、启停、重建、在线容器改名、卷操作、部署、真实数据库查询与写入、迁移及发布均属独立运行范围。容器名生效和旧库样本核对由 Human Owner 在单独批准的停启窗口执行。源码之外的其他工程及并行改动由各自任务承载。

## 4. 实施与验收

Development 与 Verification 按 `docker-project-ops` 核对 Compose 配置及停启操作说明。依次完成文档、Compose 命名和定向静态检查，记录命令、结果及验证环境。

| ID | 可核对的结果 |
| --- | --- |
| AC01 | 双语 README 对技术组合、三套入口、操作路径、已有库保卷停启与首次初始化的语义一致。生产头注释和第 21.3 节指向现行说明，新增链接及现有主要章节入链可用。 |
| AC02 | 三份 Compose 静态解析成功，包含 dev 的 bootstrap profile。实施前后在等效上下文比较规范化配置，模型差异限五处 `container_name`，默认名称彼此唯一。以显式 `-p` 分别解析 `database-only` 与 `prod`，核对容器名前缀随项目改变且同样沿用各自环境的既有卷解析语义。核对现用部署文档和脚本按 `mysql`、`backend`、`frontend` 服务键操作，Nginx 后端地址和依赖保持原值。 |
| AC03 | 解析得到的 `database-only` / dev 物理卷依次为 `aiis-ics-arch-database-only_mysql_data` / `aiis-ics-arch-dev_mysql_data`，两者分别挂到各自 MySQL 的 `/var/lib/mysql`。核对三个 Compose 项目名与原配置一致。使用静态解析的脱敏模式或任务隔离夹具，证据不含真实环境值。 |
| AC04 | `git diff --check` 通过且差异落在精确范围。Development 交接与独立 Verification 分别记录可证实的源码结果以及仍待 Human Owner 执行的运行复核。 |

## 5. 风险与回退

- 固定容器名适用于这里的单实例服务。复用现存 `database-only` 时保持原 Compose 项目名。用 `-p` 选择另一个项目会解析到另一个项目的命名卷。用户生效前可检查目标名占用情况。`up` 在采用新配置时可能重建旧容器，继续使用原项目及同一 `/var/lib/mysql` 卷即可保留数据。
- 如需回退，仅恢复本任务修改。若已采用新容器名，由 Human Owner 在获批窗口应用原 Compose，沿用同一项目的原卷，并重新核对挂载与健康。

## 6. 审批记录

- 2026-12-03 · PM 起草 r1，待 Human Owner 精确范围批准。
- 2026-12-03 Asia/Shanghai · Human Owner 在会话中明确回复「批准 ARCH-PW-002 r1」。精确 r1 源码范围获批，交 Development。
````

</details>
