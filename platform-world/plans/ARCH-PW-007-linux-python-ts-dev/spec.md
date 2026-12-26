Task ID: ARCH-PW-007
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: 2026-12-26 Human Owner 已批准 ARCH-PW-007 r1，交 Development 编写双语简版手册及导航，交接后独立静态验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

# Linux 全套 Docker dev 简版手册 · Python + TypeScript

## 目标和交付范围

让首次部署者从 Git 源码启动一套独立的 Linux 开发环境，能从可信局域网登录和读库。参照 [Windows 简版](../../deployment/windows.zh-CN.md)按操作顺序编写。Docker 负责运行 MySQL 和持久卷，首次建表与管理员初始化单列，尽量复用现有工具免手工 SQL。日常启动不重复初始化。

产品文档仅限 platform-world/deployment/ 下新增 linux-dev.md、linux-dev.zh-CN.md 和 README.md、README.zh-CN.md 双语导航。仅在文档中给出本机私有配置及必要 Compose 覆盖示例。任务记录及所属 PLAN、plans/README 双语机械索引按角色维护。排除源码、脚本、模板、依赖和 Windows 流程修改，排除生产、已有库、JS、C#、现场接入和真实部署。禁止实际构建、启停、迁移、写库、改防火墙或访问真实凭据。

## 需求与验收

1. **R1 / AC1** 从 Linux Bash、Git、Docker Engine 与 Compose 功能检查开始，给出 clone、提交核对、工作目录和依赖。说明宿主机与容器各自所需工具。核对上下文、端口、独占项目、空卷及配置，遇已有资源或不明目标停止。中英文步骤、变量、预期结果一致。
2. **R2 / AC2** 区分 [数据库](../../deployment/docker-compose.database-only.yml) 与 [dev 前后端](../../deployment/python-typescript/docker-compose.dev.yml) 职责。提供一条可连续执行的配置和初始化路径，含新凭据、私有文件保护、MySQL 8.4.6、上海时间、健康检查和身份核实。数据库不发布宿主端口，核实私网服务名、容器端口及环境覆盖。不得假设默认 dev 模板已经互通或会自动迁移。
3. **R3 / AC3** 对照 [初始化助手](../../deployment/init-db.mjs)、后端维护入口和迁移源码核对空库、版本、binlog 及触发器前提。历史迁移涉及全局 SELECT、SHOW VIEW、TRIGGER、EVENT 和目标库 DDL/DML，不能假定普通开发用户足够。交代授权、临时权限回收、锁定定义者及其触发器必要权限、应用最小权限和管理员一次性初始化、改密及关闭开关。优先复用助手与一次性维护镜像，核对 [schema 预检](../../backend-python/scripts/maintenance/bootstrap_or_migrate_schema.py) 强制的 PW_EXPECTED_*、写入暂停与操作标识，通过本机覆盖将 dev 后端接到同一数据库私网，核实镜像、卷、路径与 dev 衔接，禁止照搬生产启动。若现有能力不足，记录具体阻塞并回 PM，禁止虚构一键命令。
4. **R4 / AC4** 给出热更新启动、状态、日志、健康和实际登录读库验证。仅可信开发网指定地址发布 Vite 5191，说明 Docker 端口访问控制、明文风险和允许来源，API 经同源代理，后端限本机或私网。核对默认端口映射被替换，提供另一台电脑的 URL、故障定位及关闭 LAN 的办法。说明可选集成默认限制。
5. **R5 / AC5** 给出新终端恢复、保留卷停启、首次失败停机保全和排障。区分进程健康与数据可读。双语入口可达，逐项核对路径、命令参数、配置来源、Shell 语法、链接和差异，记录命令与退出码。只做静态验证，明确 Linux 实机、迁移、局域网及浏览器结果待另批。

## 风险、回退和交接

泄露密钥、选错卷、权限残留、部分 DDL 提交及意外端口暴露是主要风险。失败时隔离并保留证据，核实权限和会话，禁止盲重跑、stamp 或删卷。文档回退仅撤本次手册及导航。具体主机、网段、凭据与实机演练待部署时确定。

Development 与独立 Verification 按 project-governance、docker-project-ops 和适用的 backend-script-tooling 核对。范围变化回 PM 新 Revision。QA 通过后由 Human Owner 最终验收。

## 修订与批准

2026-12-26（上海），Human Owner 经主会话批准范围，原文「批准 ARCH-PW-007 r1，尽量简化操作，参照 Windows 简版手册来写。」仅授权上述文档与静态验证，真实部署和最终验收另行确认。
