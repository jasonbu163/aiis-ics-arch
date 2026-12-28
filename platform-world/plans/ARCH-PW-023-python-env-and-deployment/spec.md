Task ID: ARCH-PW-023
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，A 已终验，B 第 2、3 步仅限本机源码 .env 和同目录 .env.backup
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端与部署环境配置归属
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-022

# Python 后端和部署配置整理

**r1 首次批准记录。** Human Owner 批准 A 实施和离线验收。B 当时仅批准第 1 步只读核对及提交清单，第 2、3 步须待本人确认清单后执行。批准前规格 SHA256 为 `185cd063d866ba0ba88ad917a2dea220957a463307936c93c49023fa92c23b36`。本次会话原话如下。

> 可以，批准 ARCH-PW-023 r1 的 A 阶段，按这个方案开发。B 阶段先把我本机的 env 迁移清单列出来给我看看，确认后再改。

[ARCH-PW-022 r4](../ARCH-PW-022-python-runtime-configuration-simplification/spec.md#r4-review) 已将 MySQL 源码示例精简到 18 项。当前 Dev 和外置 Prod 脚本仍从后端两份 Docker 文件取角色权限，容器实际读取挂到 `/app/.env` 的私有文件。本次建议让 Python + TS 主线只在后端目录保留 `.env` 和 `.env.example`。每个入口同一项只填一次。

## 以后改哪里

下表除 `runtime/` 从仓库根起算，其他路径相对 `platform-world/`。

| 场景 | 人工维护 | 自动处理 |
| --- | --- | --- |
| 源码 | 沿用 [backend-python/.env.example](../../backend-python/.env.example) 准备 `backend-python/.env`。配置主库、JWT 和需要的角色权限。 | 保留进程环境覆盖及打包版同目录 `.env` 规则。18 项是 MySQL 起点，允许 PostgreSQL、SQLite、MSSQL 和有效可选项。 |
| [Python + TS Dev](../../deployment/dev.mjs) | 默认不用填。需要改端口或角色权限时只改 `deployment/.env.dev`。 | 沿用 `runtime/platform-world/dev/` 的 `db.env` 与 `app.env`。首次生成配套库凭据和密钥，停启、重建、切换不重置。 |
| [手工 Compose Prod](../../deployment/python-typescript/docker-compose.prod.yml) | `deployment/python-typescript/.env.prod` 管 Web 端口、镜像和路径。用 `PW_ENV_FILE` 指向站点私有 `app.env`，连接、密钥和权限只在后者填写。 | 只读挂载该文件。源码与 Prod 共用本机现有 bind 库，分别经 `127.0.0.1:3307` 和 `mysql:3306` 接入，不另建库或复制整份源码配置。 |
| [Win/Linux 外置 MySQL 托管 Prod](../../deployment/permissions.zh-CN.md) | 初装沿用既有接库及保密输入流程。原 `backend-python/.env.docker.prod` 的两项权限移到上述 `.env.prod`，与端口一起维护。 | 安装器生成版本 `app.env`。更新、撤权及回滚走原站点流程，不手改生成文件。手工 Compose 专用路径不参与托管部署。 |

**保留两项 API 权限** `SUPERVISOR_API_PERMISSIONS_JSON` 和 `OPERATOR_API_PERMISSIONS_JSON`。托管覆盖新装缺省为空，已有站点按角色省略即沿用，显式 `[]` 才清空。可选覆盖示例用注释，避免复制即撤权。只改权限不能重置已有地址或端口。沿用 r4 的动作、子集与歧义校验。新覆盖只传给 Python，前端、C# 和 MySQL 不接收。

## A · 公开改造，已批准实施和离线验收

- 将 `backend-python/.env.docker.prod.example` 移为 `deployment/python-typescript/app.env.example`，供 Dev、Prod 共用。只列日常必需项及已有生成器必需占位，按需项留在文档。保留维护命令专用输入和站点私有规则。主线移除两份旧权限入口，不增加模式开关，不静默合并新旧值。升级前先核对并转移有效覆盖，有冲突暂停该站点升级。
- **保留旧入口。** 仅 [Python + JS Dev](../../deployment/python-javascript/docker-compose.dev.yml) 的后端、迁移和 MySQL 仍整份读取 `backend-python/.env.docker.dev`。完整示例移至 `deployment/python-javascript/.env.docker.dev.example`，首次使用旧组合时复制到原读取路径，已有文件不覆盖，原命令不变。[database-only 管理器](../../deployment/database-only.mjs) 沿用独立 `db.env`，旧裸 Compose 对源码 `.env` 的依赖单列说明。独立交付仍用私有 `backend/.env`。
- **限改范围。** 上述公开模板，`deployment/` 下 Dev、初始化、Python Compose、Win/Linux 安装、更新、权限及恢复流程的直接引用，相关部署与后端测试、双语使用说明及必要索引。保留旧站可回退版本。不得改业务、数据库结构、账户、授权、挂载、前端或 C# 配置合同。
- **验收。** 用合成文件和模拟命令核对各行实际生效值。移走旧两份输入后主线可用，旧 JS 及裸模板仍可解析。逐项验证首装、单角色更新、显式撤权、重建、回滚、冲突拒绝、密钥不变及无泄露。核所有移动模板的消费者、测试夹具和文档链接，不直接改写历史校验摘要来消除失败。

## B · 本机 Mac，已确认源码配置清单

A 已由 Human Owner [终验](checklist.md)，B 第 1 步已交付。确认前 r1 规格 SHA256 为 `6d744ed50085a457aa04b92fec622c1fe9778adc328fa9a6c7195f7e2953648a`。Human Owner 补充要求如下。

> 不要的其实你可以全部都放在一个 .env.backup 内，方便后续可能的回溯。

第 2、3 步的确认问句与答复如下。

> 推荐把本机原 73 项完整备份到同目录 `.env.backup`，再把 `.env` 改为 18 项，保留本机 `APP_NAME`、`DEBUG`、数据库、JWT 和有效权限。你之前要求确认清单后再改，这版可以写入吗？

> 确认，按推荐方案写入

本机 `backend-python/` 的 `.env`、`.env.docker.dev`、`.env.docker.prod` 分别含 73、71、71 个不同赋值键，均由 Git 忽略。键名数量不能说明配置生效，也不作为删减目标。

1. 先只读比对三份文件、已有部署输入、进程覆盖和实际使用入口。交付只列键名、保留或迁移去向、冲突及风险的清单。未使用的旧配置不自动激活。确认旧 JS、裸数据库、打包及维护操作是否仍引用原文件。
2. 只在本机 `platform-world/backend-python/` 新建 `.env.backup`，完整保留原 `.env` 内容供回溯，已有备份不得覆盖。核对原件与备份一致后按 `.env.example` 的 18 个键及顺序整理 `.env`。保留本机运行值（含 `APP_NAME` 和 `DEBUG`）、主库连接、JWT 和两角色有效授权。主管显式列出一项已有隐含读权，操作员不变。`APP_DESCRIPTION` 回到默认值。其余 55 项原值均随原件备份，备用库、初始化和历史维护配置不自动启用。旧裸 Compose 若依赖管理凭据，须另行提供。
3. 替换前在副本、替换后在实际文件离线核对同步及异步连接、JWT、有效权限、会话能力和运行选项。两文件均为仅本人可读写的 `0600`，不入库，仅记录脱敏结果。冲突或用途不明时不替换，失败恢复原文件、权限及原先缺失状态。备份留待本人回溯。两份旧 Docker 文件、部署输入及其他本机配置均原位不动。

**审批边界。** A 的实施和离线验收不授权 B 的真实配置写入。两者均不含服务启停、Docker 实跑、实库操作或 [022 的 Prod 1130 补测](../ARCH-PW-022-python-runtime-configuration-simplification/checklist.md)。批准相应范围后，Development 按 `project-governance`、`project-tooling`、`backend-arch`、`backend-packaging` 和 `docker-project-ops` 执行，交独立 Verification 复核，最终由 Human Owner 验收。
