Task ID: ARCH-PW-002
Revision: r2
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Date: 2026-12-03 Asia/Shanghai

# QA1 独立验证

本轮 verdict 为 `qa_failed`。

正式工作树 HEAD 为 `659ad709dfc16f9dfe8b715156a2b844db410bd9`。Verification 在 Development 交接后的 fresh context 独立检查了获批规格、开发交接、六个工作树文件和基线差异。环境为 Darwin arm64、Docker Compose v5.4.0。使用已安装的 `~/.agents/skills/docker-project-ops/SKILL.md`。

| 标准 | 结果 | 证据 |
| --- | --- | --- |
| AC01 | 失败，F01 | 两版技术组合、三个入口、env 路径、服务键、保卷条件、首次初始化和业务复核语义一致。Python 对比基线验证原章节标题保留，检查两份指南内的相对链接和章节目标，通过。生产文件头指向本目录双语指南。历史 21.3 仅替换说明句，目标章节存在。已有库操作在获取容器 ID 时中断，见下文。 |
| AC02 | 通过 | 三个默认项目及显式项目 qa-r1-db、qa-r1-prod 共五组，各自对照基线和工作树。dev 解析包含 backend、bootstrap、frontend、migration、mysql。逐项断言五个指定默认名及覆盖前缀；删除预期差异字段后完整 JSON 相等。prod 前端仍依赖 backend 的 service_healthy，Nginx 两处 proxy_pass 使用 backend:8000。部署命令以服务键选择目标，目录内没有独立脚本，Git 跟踪的 shell/PowerShell 脚本中未检出这三份配置的部署命令。 |
| AC03 | 通过 | 默认 database-only、dev 的 mysql_data 物理卷依次为 aiis-ics-arch-database-only_mysql_data、aiis-ics-arch-dev_mysql_data，均挂到 /var/lib/mysql。显式 database-only 项目卷随项目前缀变化，与基线一致。prod 与基线卷语义相同。三个默认项目名均匹配规格。 |
| AC04 | 通过 | git rev-parse HEAD、git hash-object 对照 tasks.md 六个 blob 一致。git diff --numstat HEAD -- docs/multi-project-pm.md platform-world/deployment 仅列指定六个文件，git diff --check HEAD -- docs/multi-project-pm.md platform-world/deployment 退出 0。其余并行工作树变更保留。 |

模型检查由仓库根通过 Python 3 subprocess 执行。基线使用 git show HEAD:<文件> 经 stdin 送入下列命令，当前版本使用绝对 Compose 文件路径。dev 增加 --profile bootstrap，显式项目增加 -p。五组比较断言全部通过，退出 0。

```sh
docker compose --env-file /dev/null --project-directory "$PWD/platform-world/deployment" -f - config --no-env-resolution --format json
```

## F01 · 现有库挂载检查缺少可用容器 ID

两份部署 README 的第 134、137 行要求把第一条命令的容器 ID 填入 docker inspect。所给 ps -a mysql 使用默认表格，列出容器名及运行信息，没有 ID 列；重建后核对挂载时又引用此步骤。独立执行 docker compose ps --help，退出 0，确认默认格式为 table，-q / --quiet 专用于输出 ID。退回 Development 在两份指南修正取值命令，例如使用 ps -a -q mysql，并核对新旧容器的操作说明。

等待 Development 再次交接及独立复验。Human Owner 最终验收待定；现场应用新名称、核对实际挂载、健康和已知业务记录须另行批准停启窗口。本轮仅静态验证。无临时资源。

## QA2 独立复验

2026-12-03 · ARCH-PW-002 r1 · F01 已关闭，AC01–AC04 全部通过，聚合状态为 `qa_passed`。本轮在 F01 返工交接后的新上下文独立复核正式工作树，环境为 Darwin arm64、Docker Compose v5.4.0，基线与 QA1 相同。

| 项目 | 复验命令与结果 |
| --- | --- |
| AC01 / F01 | 对照两份 README 的步骤 1–3 和 `docker compose ps --help`。两版均以显式项目、配置和服务键执行 `ps -a -q mysql`，涵盖已停止容器且仅输出 ID。无 ID 时停止并核对 context 和项目。普通 down 后核对原卷存在，up 后等待 healthy，按步骤 1 用新 ID 检查原卷与挂载点，再通过应用读取已知记录。逐项复核双语入口、环境路径、首次迁移与账号初始化条件、生产头注释及历史说明。Python 对比基线标题集合并解析两份指南的章节链接，新增和既有操作锚点通过。 |
| AC02 | Python 逐组调用下方命令，对照基线及当前完整 JSON。三个默认模型的五个预期容器名均准确且唯一，dev 含 bootstrap。另以 `-p qa2-db` 和 `-p qa2-prod` 复验覆盖前缀。每组剔除指定且确有变化的名称后模型完全相等。生产前端仍依赖后端健康，指南按服务键操作。 |
| AC03 | 同一脚本断言三个默认项目名和两个 MySQL 卷的物理名称、源及挂载点。database-only 与 dev 分别使用 `aiis-ics-arch-database-only_mysql_data` 和 `aiis-ics-arch-dev_mysql_data`，均挂到 `/var/lib/mysql`。显式项目的 database-only 卷解析为 `qa2-db_mysql_data`。五组模型均与对应基线保持相同卷语义。 |
| AC04 | `git rev-parse HEAD` 匹配交接基线。`git diff --name-only HEAD -- platform-world/deployment docs/multi-project-pm.md` 列出六个实施文件。逐项 `git hash-object` 匹配 tasks.md 返工后的两个 README blob 和原交接的其余四个 blob。定向 `git diff --check HEAD` 通过，六文件差异逐段符合规格。 |

从仓库根目录，将 `git show 659ad709:<配置路径>` 与当前文件内容分别通过标准输入送入同一命令。dev 增加 `--profile bootstrap`，显式项目增加对应 `-p`。只比较内存中的模型；脚本和定向差异检查均退出 0。

```sh
docker compose --env-file /dev/null --project-directory "$PWD/platform-world/deployment" -f - config --no-env-resolution --format json
```

正式工作树已整合，交 Human Owner 做源码最终验收。运行环境采用新名称，以及实际挂载、容器健康、旧库已知记录的核对，仍待另批停启窗口。本轮仅执行静态验证。无临时资源。

## r2 独立验证

2026-12-03 Asia/Shanghai，fresh-context Verification 判定 `qa_passed`，AC01–AC04 均通过，交 Human Owner 最终验收。正式工作树 HEAD 为 `659ad709dfc16f9dfe8b715156a2b844db410bd9`。Python 3 标准库与 Docker Compose v5.4.0 在本机完成静态检查。

| 标准 | 独立检查与结果 |
| --- | --- |
| AC01 | 文件清单仅检出共享 database-only 和 python-javascript 下的 dev、prod，唯一组合目录为 python-javascript。三个 r1 基线与十个 r2 交付文件的 `git hash-object` 全部匹配交接。 |
| AC02 | 从 deployment 运行 `docker compose --env-file /dev/null [项目/profile 参数] -f <现行相对路径> config --no-env-resolution --format=json`。旧文件字节通过 stdin 输入，使用原 deployment 的绝对路径作为 `--project-directory` 并指定 `-f -`。三种场景各测默认及显式项目，dev 分别关闭和开启 bootstrap，共八组。按各自文件目录分别验证 x-backend-dev 的 context、env 和 bind 路径及 /app 目标，再归一这三项。八组完整 JSON 逐项相等，包括服务、端口、依赖、健康检查、网络及命令。prod 缺 dist 诊断仍从部署目录执行 pnpm 构建，Nginx 两处 proxy_pass 仍使用 backend:8000。 |
| AC03 | database-only 原址文件与 r1 快照逐字节相同。默认 dev 和 database-only 的物理卷分别为 aiis-ics-arch-dev_mysql_data、aiis-ics-arch-database-only_mysql_data，源键均为 mysql_data，容器目标均为 /var/lib/mysql。显式项目 qa-r2-dev 和 qa-r2-database-only 的卷均跟随对应项目前缀，与 r1 一致。 |
| AC04 | 双语矩阵各列一个现行、三个规划组合。逐项检查指南的 dev/prod -f 路径与 dev --env-file 参数。内存移除矩阵并还原原文件引用后，两版指南逐字节匹配 QA2 blob。检查 68 处部署指南相关 Markdown 链接及章节目标，全部有效。核对 CODE_INDEX、四份组件 README 和多项目文档的局部 diff，全库检索确认历史示例保留。分别审阅两份未跟踪 YAML 对 r1 的 diff，只有文件头及宿主路径变化；逐行空白和文件末尾检查通过。定向 git diff --check HEAD 退出 0。 |

模型比较和文档断言均退出 0。正式源码已整合。容器实际启停、运行时名称、卷挂载及旧业务记录待独立批准窗口实测。QA 无新增临时资源，无已回收资源。Development 留存的 `.local/ARCH-PW-002/r2-baseline/` 三份脱敏配置供追溯，最终验收且证据持久化后清退。

## r2 Human Owner 最终验收

2026-12-03（Asia/Shanghai），Human Owner 在会话中明确回复「验收 ARCH-PW-002 r2」。本次最终验收状态为 `owner_accepted`。独立 Verification 的源码验证结论为 `qa_passed`，AC01–AC04 均通过。验收时，协调者复核正式工作树的十个 r2 实施文件，其 Git blob 均与 [Development 交接](tasks.md)一致。共享 database-only 文件与 r1 基线逐字节相同。

### 本机 database-only 停启与宿主机源码读取

| 证据来源 | 操作与观察 |
| --- | --- |
| Human Owner 手动操作及终端输出 | 在 `platform-world/deployment/` 执行 `docker compose -f docker-compose.database-only.yml down`，终端显示旧容器 `aiis-ics-arch-database-only-mysql-1` 和默认网络已移除。随后对同一配置执行 `up -d`，`ps` 显示新容器 `aiis-ics-arch-database-only-mysql` 为 healthy，宿主机端口 3307 映射至容器端口 3306。 |
| 协调者只读观察 | 停止后通过 `docker volume inspect` 确认原卷仍在。启动后通过容器 inspect 确认同一卷 `aiis-ics-arch-database-only_mysql_data` 实际挂载至 `/var/lib/mysql`。 |
| Human Owner 操作报告与本地计划列表截图 | 宿主机源码前后端启动、登录成功。列表中可读取 2026-11-26 创建的停机前 QA 计划。 |

上述运行证据覆盖本机 database-only 及宿主机源码读取。完整 Docker dev/prod 启动、生产部署和全量数据核对均在本次实测范围之外。

三份 r1 Compose 基线的 Git blob 已记入 tasks.md，对照结果已记入本清单。将 `.local/ARCH-PW-002/r2-baseline/` 交协调者定向清退。Verification 本轮无新增或回收的临时资源。
