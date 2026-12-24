Task ID: ARCH-PW-003
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收 ARCH-PW-003 r2 AC01 文档、部署模板和静态验证。AC02–AC05 未获批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_governance
Updated: 2026-12-23 Asia/Shanghai

# ARCH-PW-003 r2 独立静态验证

## 验证基线

依据 [r2 规格](spec.md) 第 5、7 节和 [Development 交接](tasks.md)，在 fresh context 复查正式工作树。HEAD 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，候选已整合、未提交。macOS 15.8.3 arm64，Docker Compose v5.4.0，Python 3.9.6 标准库仅用于静态分析和合成输入。核对根契约、共享流程、PW 计划及目录，未发现 PW 下更近的 AGENTS.md。

本次八个交付文件为根 CODE_INDEX.md、[英文指南](../../deployment/README.md#standalone-delivery)、[中文指南](../../deployment/README.zh-CN.md#独立现场交付)和索引新增的五个模板。按仓库相对路径字典序逐项拼接 UTF-8 路径、NUL、文件字节、NUL，SHA-256 为 `2ca955fdf5a48d1d7a8ccc21574ab338a4b988b1bfba13485e9ab7248005c682`。

## AC01 检查记录

| 检查项 | 结果和证据 |
| --- | --- |
| R01 构建输入 | 通过。对照 package.json、vite.config.js、check-page-access.mjs、pageAccess.js、API 配置和排班 manifest。双语指南均覆盖相对 API、两个角色数组及子集、排班双端采用、关闭 Mock 和演示、重建与跨客户复用条件。未读取真实 env，未执行构建。 |
| R02 两种拓扑 | 通过。默认仅回环 Web。显式覆盖并选择 backend 后无需 Web 文件。合并而不选服务仍含 frontend，两指南均明确要求选择。注明跨机限源、TLS 责任、Windows Server 两种原生方式和 WSL2 排除项。 |
| R02 Web | 通过。核查原容器配置及原生 Nginx 的健康精确映射、普通 API 保留路径、资产缺失 404、首页缓存及 SPA 回退。IIS 规则按健康、API、SPA 顺序停止匹配，保留上游错误，排除文件、目录与资产，首页需重验证，assets 缓存一年。 |
| R03 外部配置 | 通过。对照 Dockerfile 的 /app、镜像内 config、迁移、健康检查和生产示例。四项必需挂载仅 logs/backend 可写。实绩 shanghai-v1 需另配绝对路径和有效文件。task/eligibility.py、equipment_observation/profile.py、plc_facts/v2_config.py 和 consumption_config.py 从 /app 取父目录为 /，绝对路径被仓库边界拒绝。四项继续关闭，消费凭据文件权限限制保留。两指南列出缺镜像、首页、文件类型、权限、日志、上游与数据库的定位步骤。 |
| R04 清单与更新 | 通过。两指南清单一致，含包与镜像标识和校验值、平台、模板、API、迁移追溯及兼容条件。分别覆盖前端资源先行、后端镜像替换、配置重读与重新绑定、数据库及联合切换、备份、回退和增量保护。 |
| R05 日志 | 通过。对照 common/log.py 和生产示例，JSONL 普通及错误文件按每输出 10 MiB、5 备份预算。两个容器各配置 json-file 10m × 5。检查原生 Nginx、IIS 日志路径、轮转、清理、容量、告警、权限及脱敏说明。实际轮转与日志内容待实测。 |

## 独立命令和结果

1. 在 `.local/ARCH-PW-003/qa/` 复制主模板、端口覆盖及示例生成的 site.env，使用合成镜像标签、backend/.env、日志目录。先省去 Web 文件验证单后端，再加入合成首页及现有 nginx.conf。Python 子进程仅继承 HOME 和 PATH。下列各命令退出 0，另以 `config --format json` 复核全部合并服务。单后端分别采用 127.0.0.1:18000 和文档示例地址 192.0.2.15:21900，均映射 8000。分别留空 PW_BACKEND_IP、PW_BACKEND_PORT 时退出 1，错误明确指出缺少对应变量。无端口实际绑定。

   ```sh
   docker compose --env-file site.env -p pw003-qa-full -f compose.yml config --quiet
   docker compose --env-file site.env -p pw003-qa-full -f compose.yml config --format json
   docker compose --env-file site.env -p pw003-qa-api -f compose.yml -f compose.backend-port.yml config --quiet backend
   docker compose --env-file site.env -p pw003-qa-api -f compose.yml -f compose.backend-port.yml config --format json backend
   ```

   首轮内联断言遗漏 Compose 输出中的空 `ipam: {}`，脚本退出 1，打印模型复核时重现。纳入空对象后全组退出 0。项目名及默认网络独立，未声明共享卷、固定容器名、数据库或 build。两镜像 pull_policy 均为 never，所有 bind 源位于合成目录，禁用自动创建。默认仅 127.0.0.1:18080 → 80，前端依赖后端健康，单选后端无反向依赖。
2. `python3 -B -` 内联 ElementTree、re、pathlib、hashlib 检查退出 0。按 IIS 规则顺序模拟 health、auth/me、缺失 API、两类缺失资产、favicon.ico 和深链，共 7/7。检查两份 Nginx 配置文本。两指南各 30 个本地链接含锚点有效，既有标题保留，新增命令和清单代码块一致，五个模板均可由索引定位且无行尾空白。公开前置条件对照 [ARR](https://learn.microsoft.com/en-us/iis/extensions/url-rewrite-module/reverse-proxy-with-url-rewrite-v2-and-application-request-routing)、[IIS 缓存](https://learn.microsoft.com/en-us/iis/configuration/system.webserver/staticcontent/clientcache)、[Windows Nginx](https://nginx.org/en/docs/windows.html)和[日志重开](https://nginx.org/en/docs/control.html)。本机未安装 nginx，仅静态复核，未加载服务器配置。
3. `git diff --check`、`git diff --numstat -- platform-world/deployment CODE_INDEX.md`、`git status --short -uall` 及限定既有 Compose、Dockerfile、容器 nginx.conf 的 `git diff --exit-code HEAD --` 均退出 0。两指南各新增 98 行，索引仅新增 2 行。五个未跟踪模板逐文件检查。PW 双语索引中的本任务行与交接一致。并行 API、权限、维保等改动归各自任务，未据全树差异归因或改写。

## 验收边界与交接

AC01 为 `qa_passed`，无本阶段 blocker，无实现返工。未构建、载入镜像、启停、访问业务服务、真实配置或数据库。未验证目标可用性。

- AC02 专属 Docker 离线双模式、实际限源、健康、日志、更新回退和重启恢复另批。
- AC03 Linux 原生 Nginx、AC04 Windows Server 原生 Nginx 和 IIS 分别另批，需记录目标版本、证书、权限、代理及恢复证据。
- AC05 另批。独立检查时 [BE-015 r2](../ARCH-BE-015-pw-api-standardization/tasks.md) 已记录正式工作树整合和 developer_handoff，较本任务交接时前进。生产示例含 API_PERMISSION_MODE=legacy 和两组权限数组。须在其 QA、Owner 决定及最终版本锁定后，按正式支持的 legacy/actions 模式复验三角色页面、动作、auth/me、直接拒绝、新旧接口、匿名和机器边界。维保 002–006 已验收，006 退役优先。仍需同版回归及目标现场管理员复验。

2026-12-19 · 独立 QA 通过后交 Human Owner 审阅 AC01。静态通过不授予部署或现场操作权限。

QA 合成目录和文件已收尾，确认路径不存在。未创建 Docker 运行资源，证据不依赖临时文件。协调会话计时资源由协调者管理，QA 未触达。

## Human Owner 最终验收（仅 AC01）

2026-12-23（Asia/Shanghai）· 经总控会话转达，Human Owner 明确「验收通过 ARCH-REL-002 r1 和 ARCH-PW-003 r2 AC01」。本清单仅登记 ARCH-PW-003 r2 AC01 文档、部署模板及静态验证为 `owner_accepted`。保留原独立 QA 结论及限制。

AC02–AC05 未获批准，仍按环境另批。本次登记未追加运行验证或部署，目标环境可用性未确认。无新增临时资源。
