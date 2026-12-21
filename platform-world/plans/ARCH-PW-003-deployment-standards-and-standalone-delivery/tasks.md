Task ID: ARCH-PW-003
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式 working tree 已整合本次静态交付，交 fresh-context Verification 独立核验 AC01
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Updated: 2026-12-19 Asia/Shanghai

# 现场交付开发记录

依据 [r2 批准记录](spec.md) 第 7 节。工作树基线 6049b814fada14acc3e31d45af643fa4b3f5f6a3，未提交。写前 CODE_INDEX.md 和 deployment 无差异。既有能源、维保等并行修改保留，主会话负责双语 PLAN 和任务目录。

## 实施与影响

1. R01–R05 / AC01 在 [英文指南](../../deployment/README.md) 和 [中文指南](../../deployment/README.zh-CN.md) 增加独立入口、矩阵、组装步骤、变量、挂载限制、清单、更新回退、排障及分层验证。核查生产示例、Dockerfile、加载器、日志实现、前端脚本及既有代理。官方前置条件链接见指南。
2. R02、R03、R05 / AC01 新增 platform-world/deployment/standalone/python-javascript/ 下 compose.yml、compose.backend-port.yml、.env.example。独立项目只消费预载镜像，默认回环 Web，覆盖模式显式指定 backend。复用原容器 nginx.conf。
3. R02 / AC01 新增 platform-world/deployment/frontend/nginx/nginx-native.conf、platform-world/deployment/frontend/iis/web.config。根 CODE_INDEX.md 仅追加上述五项入口。另新增本 tasks.md。未变更现行部署入口、源码、权限或合同。

## DEV self-check

以下检查退出 0，负例按预期被拒。未读取实际 env，未访问运行服务或数据库。

- docker compose version 为 v5.4.0。在 .local/ARCH-PW-003/dev/ 复制模板、容器 nginx.conf，合成 backend/.env、wwwroot/index.html 和 logs/backend。Python subprocess 仅传 PATH、HOME 及覆盖用占位参数。执行 `docker compose --env-file .env.example -f compose.yml -p pw003-dev config --quiet` 及 `config --format json`。再增加 `-f compose.backend-port.yml` 和 PW_BACKEND_IP=127.0.0.1、PW_BACKEND_PORT=18000 重复。断言专属项目、仅两服务、无 build/固定容器名/共享卷、pull_policy never、挂载均在合成目录且仅日志可写、轮转 10m × 5、默认仅 Web 发布，覆盖增加回环 18000 到 8000。分别缺 IP、端口均非零且提示对应字段。
- 覆盖模式 `config --services backend` 枚举两项，复用相同参数运行 `config backend` 确认选择后仅 backend、独立默认网络，无前端依赖。实际启动须显式指定 backend。
- python3 内联 xml.etree.ElementTree.parse 检查 web.config 规则顺序 health、API、SPA 及 DisableCache、UseMaxAge。人工核对代理路径、404、回退和缓存，Python pathlib、re 检查两指南本地文件链接、索引部署路径、关键变量、三种代理标记和新增文件行尾，均通过。执行 `git diff --check -- CODE_INDEX.md platform-world/deployment` 和 `git status --short -uall -- platform-world/deployment CODE_INDEX.md` 核对限定差异。
- 本机无 nginx 命令，未执行原生配置测试、IIS 模块加载、构建、启停、镜像操作、真实请求或迁移。文档和模板无业务编译或单测变更。

## Developer handoff

请独立复核以上 r2 正式树文件及 AC01。AC02–AC05 仍需另批，目标可用性未验证。四个模块路径阻塞保持关闭。容器代理沿用现有 assets 规则，需现场核实转发协议、源限制和日志脱敏。维保 002–006 已验收，006 退役范围优先。BE-015 r2 tasks 仍为 implementation_in_progress，正式整合后重锁版本并补角色、API、维保回归。无返工记录。

已逐项回收 .local/ARCH-PW-003/dev/ 合成文件及目录。未创建容器、网络、卷、库或服务。主会话 timer 保持原状，由主会话收尾。
