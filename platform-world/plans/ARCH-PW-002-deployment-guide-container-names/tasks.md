Task ID: ARCH-PW-002
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Approved Spec: [ARCH-PW-002 r2](spec.md)
Baseline HEAD: `659ad709dfc16f9dfe8b715156a2b844db410bd9`
Updated: 2026-12-03 Asia/Shanghai

# PW 部署说明与容器命名 · r1 开发交接

## 实施

以下变更已进入正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，尚未提交。

| 文件 | 改动 | 工作树 Git blob |
| --- | --- | --- |
| [英文部署指南](../../deployment/README.md) | 补充 Python/JavaScript 技术组合、三个 Compose 入口、运行 env 和容器名称。增加已有 MySQL 的保卷停启步骤。 | `5bc06d8e6b8bbbc9e9e4c68277d64bab6e349b39` |
| [中文部署指南](../../deployment/README.zh-CN.md) | 同步英文指南，保留原章节链接。 | `bbdace441b8fcdced215cc60e2c819c608c7010f` |
| [多仓库方案](../../../docs/multi-project-pm.md#213-首次构建和启动) | 将第 21.3 节的旧名称明确为历史记录，链接到现行部署说明。 | `d86daa93d50982647385c49945b54821d4e4b1f4` |
| [database-only Compose](../../deployment/docker-compose.database-only.yml) | MySQL 容器名使用 `${COMPOSE_PROJECT_NAME}-mysql`。 | `d1e3fea662a2d7c4b3e38b1e2fecc46e2bc63c25` |
| [dev Compose](../../deployment/docker-compose.dev.yml) | 后端和前端容器名分别使用 `${COMPOSE_PROJECT_NAME}-backend-python` 与 `${COMPOSE_PROJECT_NAME}-frontend-javascript`。 | `22a7967d82ea8c23d8b4df731a747e7fb8ecead3` |
| [prod Compose](../../deployment/docker-compose.prod.yml) | 与 dev 采用相同的容器名后缀，文件头提示指向同目录部署指南。 | `343d6153728732a19f8cd16d106d3469be7167d2` |

## Development 自检

本机 Docker Compose v5.4.0。以下均为静态检查。

| 验收项 | 命令与结果 |
| --- | --- |
| AC01 | 从仓库根运行 Python 3 标准库脚本。读取两份部署指南、历史说明与 Git 跟踪的 Markdown，检查 57 处部署相对链接和锚点，以及两份指南保留基线标题锚点。检查两份指南中的五个默认容器名、停启命令与原卷名，确认历史说明只有一行修改。人工对照双语流程、env 表与 prod 文件头。脚本退出码 0。 |
| AC02 | 在三套配置上以 `docker compose --env-file /dev/null --project-directory "$PWD/platform-world/deployment" -f <配置路径> config --no-env-resolution --quiet` 解析，dev 增加 `--profile bootstrap`。前后模型使用相同参数加 `--format=json`，基线通过 `git show 659ad70:platform-world/deployment/<文件名>` 读入 `-f -`。比较 JSON 后确认仅五处 `container_name` 不同，五个默认名称唯一。另用 `-p arch-pw-002-static-database-only`、`-p arch-pw-002-static-prod` 重复前后比较，项目名前缀正确。核对指南通过服务键操作，Nginx 配置字节与基线相同且使用 `backend:8000`，prod 前端依赖后端健康。脚本退出码 0。 |
| AC03 | 同一脚本断言默认项目的卷分别为 `aiis-ics-arch-database-only_mysql_data` 与 `aiis-ics-arch-dev_mysql_data`，均挂载到各自 MySQL 的 `/var/lib/mysql`。核对显式 `-p` 的 database-only 卷前缀与基线解析一致，prod 没有 MySQL 数据卷。真实 env 文件内容未被解析输出。脚本退出码 0。 |
| AC04 | `git diff --check -- docs/multi-project-pm.md platform-world/deployment` 退出码 0，定向 diff 仅含六个获批文件。使用 `git check-ignore` 确认四个运行 env 路径受忽略规则覆盖，使用 `git hash-object` 记录上述工作树证据，退出码均为 0。 |

## 交给独立 Verification

以本任务的获批规格、上述工作树内容及基线为准。既有容器采用新名称会经历重建。采用时保持原 Docker context、Compose 项目和命名卷，按部署指南核对挂载、健康及业务记录。

本轮可确认源码配置通过静态解析。目标环境中容器名的生效和旧库样本复核等待另批停启窗口。构建、运行切换、真实数据库操作、迁移与发布均未执行。

Development 无临时资源。

## F01 返工与再次交接

根据 [QA1 F01](checklist.md#f01--现有库挂载检查缺少可用容器-id)，两版部署指南的步骤 1 改用 `docker compose -p aiis-ics-arch-database-only -f docker-compose.database-only.yml ps -a -q mysql`，将输出的 ID 交给 `docker inspect`。两版均明确无 ID 时停止操作，核对 Docker context 和 Compose 项目名。步骤 3 继续通过步骤 1 核对重建后的新容器 ID 和挂载。

| 文件 | 修正后的工作树 Git blob |
| --- | --- |
| [英文部署指南](../../deployment/README.md) | `c42c8ac1613159db61aeadd663cb3236b9dd4026` |
| [中文部署指南](../../deployment/README.zh-CN.md) | `938d160721fa99a7412f3b06e2a3881402e8f914` |

- `docker compose ps --help | rg -n -- '--all|--quiet'` 退出码 0。帮助确认 `-a` 包含已停止容器，`-q` 只输出 ID。
- 从仓库根运行 Python 3 标准库脚本，核对双语命令、无 ID 处理和步骤 3 的引用。对步骤 1 的差异作内存逆向还原，计算出的两个 Git blob 均匹配原交接。两份指南内 22 处相对链接及锚点有效，其余四个实施文件的工作树 blob 均匹配原交接。脚本退出码 0。
- `git diff --check -- docs/multi-project-pm.md platform-world/deployment` 退出码 0。

仍以正式工作树和原基线 HEAD 交独立 Verification。原交接中的 Compose、历史说明、静态检查和运行范围证据继续适用，两份指南以本节的 blob 为准。本次返工为静态自检。Development 无临时资源。

## r2 · PW 部署组合目录与运行入口

正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD 为 `659ad709dfc16f9dfe8b715156a2b844db410bd9`。r2 以 [r1 QA2 通过的工作树](checklist.md#qa2-独立复验)为基线。上一节记录 r1 的历史交接。r2 交接及当前文件以本节为准。

移动前对照 r1 QA2 核验六个相关文件的 Git blob，并逐字节保存三份 Compose 至 `.local/ARCH-PW-002/r2-baseline/`。

| 旧位置的 Compose 文件 | 留存的 r1 Git blob |
| --- | --- |
| `docker-compose.dev.yml` | `22a7967d82ea8c23d8b4df731a747e7fb8ecead3` |
| `docker-compose.prod.yml` | `343d6153728732a19f8cd16d106d3469be7167d2` |
| `docker-compose.database-only.yml` | `d1e3fea662a2d7c4b3e38b1e2fecc46e2bc63c25` |

### 正式工作树交付

dev 与 prod 已归入 `platform-world/deployment/python-javascript/`，按目录深度修正 YAML 源路径。双语指南给出四种组合状态，现行操作仍以 `platform-world/deployment/` 为工作目录。共享 database-only 仍使用 r1 原路径及原 blob。

| 当前文件 | r2 工作树 Git blob |
| --- | --- |
| [dev Compose](../../deployment/python-javascript/docker-compose.dev.yml) | `d5b4b0042b03350082185aead83ebfaaa57c0925` |
| [prod Compose](../../deployment/python-javascript/docker-compose.prod.yml) | `6e94d6174ea7c1b2f215158b25d673ad16c54513` |
| [英文部署指南](../../deployment/README.md) | `2730067348d19006b1f36ab7046929f4845d655d` |
| [中文部署指南](../../deployment/README.zh-CN.md) | `31701c0e377c8478e02895d589ccd4e69bcfc63a` |
| [源码索引](../../../CODE_INDEX.md) | `56662eeb6844a16386c39831f945015731a57ae3` |
| [多仓库方案](../../../docs/multi-project-pm.md) | `a1ceb336418569691edbd738bd676a85a8be2534` |
| [Python 后端英文 README](../../backend-python/README.md) | `7290f107a452c8dfdc0229e7cf845004d50a059d` |
| [Python 后端中文 README](../../backend-python/README.zh-CN.md) | `fe4bb44f8131f72e86d784a8cb3563bafb4add12` |
| [JavaScript 前端英文 README](../../frontend-javascript/README.md) | `15ae149ba69ffa2dc98edf96427767cc51f9f9dd` |
| [JavaScript 前端中文 README](../../frontend-javascript/README.zh-CN.md) | `a5b0a69fbb181eb9eda2847dfd972b9e316f4516` |

### r2 Development 自检

环境为本机 Docker Compose v5.4.0 和 Python 3 标准库。检查只涉及文件及静态模型。

| 验收项 | 命令与结果 |
| --- | --- |
| AC01 | Python 文件清单断言部署目录内只有 r2 的三份 Compose，唯一组合目录为 `python-javascript/`。三套默认项目和容器模型与 r1 相等。脚本退出码 0。 |
| AC02 | Python 通过 `docker compose --env-file /dev/null --project-directory <配置对应目录> -f <输入> config --no-env-resolution --quiet` 及 `--format=json` 比较八组前后模型。r1 从留存文件送 stdin，项目目录为原 `deployment/`。r2 使用实际文件路径和所在目录。dev 检查默认与 bootstrap profile、各以默认项目及 `-p qa-r2-dev` 解析。prod 和 database-only 各检查默认项目与 `-p qa-r2-prod`、`-p qa-r2-database-only`。dev 的 `x-backend-dev` 中 context、env 和 bind 先分别按旧、新目录核对实际路径，再归一三项比较。八组完整模型均相同，prod 的缺 dist 诊断命令和 Nginx 两条 `backend:8000` 路由通过核对。脚本退出码 0。 |
| AC03 | 同一脚本对照留存基线验明共享 database-only 文件原字节。两套默认 MySQL 卷分别为 `aiis-ics-arch-dev_mysql_data` 和 `aiis-ics-arch-database-only_mysql_data`，源 `mysql_data` 均挂到 `/var/lib/mysql`。显式项目时卷按原规则跟随项目名，容器名和网络也与对应基线相同。脚本退出码 0。 |
| AC04 | Python 检查每版指南的 16 个 dev/prod `-f` 路径、dev 显式 env 路径和公开模板、共 65 个部署指南相关链接及锚点。通过反向恢复文档迁移差异确认指南其余内容匹配 r1 blob，多仓库方案仅第 21 节现行路径变化，索引及四份组件 README 只更新批准的入口。新 YAML 尾部和行尾空白检查通过。脚本退出码 0。从 `platform-world/deployment/` 按实际相对 `-f` 路径再次执行三套 `config --no-env-resolution --quiet`，CLI 使用 `--env-file /dev/null`，退出码 0。定向 `git diff --check` 及留存路径 `git check-ignore` 均退出码 0。 |

### r2 独立验证交接与资源

正式工作树源码已整合，以上静态自检通过。Docker 构建、启停、重建、卷和真实数据库操作均未经本次实施，目标环境采用等待单独运行批准。

已回收临时资源无。保留 `.local/ARCH-PW-002/r2-baseline/` 的三个非敏感 Compose 文件供独立静态复验。验收完成且复验所需证据已持久化后清退。该目录不含 env、日志或数据库数据。
