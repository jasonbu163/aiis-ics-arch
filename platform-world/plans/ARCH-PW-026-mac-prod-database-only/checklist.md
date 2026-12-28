Task ID: ARCH-PW-026
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收 ARCH-PW-026 r1，交根协调者核对并清退剩余任务资源
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Mac 手工 Python + TS Prod 复用本机 database-only bind
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-022 r4, ARCH-PW-023, ARCH-PW-024, ARCH-PW-025

# r1 独立验证

2026-12-28（上海时间），独立 Verification 在 Development 交接后以新上下文复核。**qa_passed**。AC1–AC5 在批准范围内通过，无阻塞或返工。仅涵盖本机 Mac Docker Desktop 手工 Python + TS Prod 的这次临时验证。交付已进入正式工作树，尚未提交。按收尾记录，原库已恢复停机，两个应用均未运行。未永久部署，不改变 ARCH-PW-022 r4 的历史结论。

## 依据与离线复验

- [获批规格](spec.md) SHA-256 为 `e3f1fa0033cf99e88c3106c4d64212a3770401ddc8be6a521def5807e82381a1`，[交接记录](tasks.md) 为 `adac30304d7f45750f6eab08c9113e1268cd2508545bb4e7569ff190bbdaade3`。`shasum -a 256` 和 `git rev-parse HEAD` 均退出 0，基线为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。遵循仓库契约及 STD，按治理、工具、后端连接与认证、生产入口及前端页面验证规则核对。
- **AC1 通过。** 逐文件对比 `audit/before/` 与正式树，两份 example 仅追加注释，逐行排除空行与注释后内容一致。部署示例有独立项目、镜像、私有应用文件、日志及 dist 绝对路径、既有网络、专属配置卷和回环 18081。应用示例仅替换主机与端口。源码、Mac 手工 Prod 和内网路径分别为 `127.0.0.1:3307`、`host.docker.internal:3307`、`mysql:3306`。基础 Compose 与 app-private 叠加仍清除 extra_hosts，未引入改网、改授权或运行时切换。
- **AC2 通过。** `git ls-files -co --exclude-standard -z` 配合 `python3 -` 独立复算基线 5,068 个公开文件，沿用原有 WIP，排除真实配置、运行目录、符号链接、任务 bundle 和机械索引。差异仅两份示例、八篇双语文档和 dev.test.mjs。前后摘要逐项匹配，delta.json 摘要为 `4f9176cd6ada384382de93b0827044226df7c234cae90dabb1ce1cd12d8b6308`。核对双语登记、配置、探测、登录及停止条件。319 处本地链接目标存在（含 16 处页内链接），12 处 Mac 锚点匹配。未检查外网链接。以上检查、限定交付路径的 `git diff --check` 及对 dev.test.mjs、pages.cjs 的 `node --check` 均退出 0。
- Darwin arm64，Node 22.19.0。在 `.local/ARCH-PW-026/qa/` 仅复制公开文件，用 `env -i` 隔离 HOME、TMPDIR、PW006_TEST_DIR，PATH 仅含 Node。首次快照缺打包脚本等公开构建输入，退出 1（57 通过、2 个 ENOENT、1 跳过）。补齐公开输入后在快照 deployment 下重跑以下命令，退出 0，**59 通过、0 失败、1 跳过**。新增 Mac 合成用例通过。按名排除 8 项 Docker CLI 检查，隔离 PATH 无 pwsh 跳过 1 项。未运行实际环境、浏览器或数据库命令。

```sh
node --test --test-skip-pattern='uses only the private Dev MySQL|cannot auto-create missing host storage| (bind|volume) model$' dev.test.mjs sources.test.mjs windows/checks.test.mjs
```

## 阶段Ⅱ封存证据复核

`python3 -` 独立校验 16 份 proof 文件、冻结清单、页面脚本、两个浏览器报告的字段及先后顺序，退出 0。proof-sha256.json 摘要为 `dc38d5a38f762d4a8a0a4444de4c7cd9cde1ccfb865a1badb63b0eeda812f516`。审阅 snapshot、freeze、shared、compose 脚本脱敏副本和 pages.cjs，未执行这些现场脚本。

- **AC3 通过。** [022 B 记录](../ARCH-PW-022-python-runtime-configuration-simplification/tasks.md)只有首屏和请求概要，缺同窗样本。按批准先串行补读。before、manager-up、probe-B 与脚本对应原登记 bind、容器、镜像、网络、回环端口和库身份。B 浏览器 10:36:52 关闭，B-stopped 记录端口释放，再创建 C、探测和启动，C 浏览器 10:37:41 打开。
- **AC4 通过。** 实测清单 1,059 项与正式树逐个一致，无额外输入。Python 659 项、TS 300 项的分组摘要也一致。inputs.json 摘要为 `5a38fba07f14b765f3893bdc4730be1838bb4290b7dc947eebf0620ee45686dd`。冻结的 dist 共 107 文件，摘要 `aba2d0f75cfe979de92eb76e3a496c6350e3c21487a5f9b58dd15f96c610464e`。镜像 ID `sha256:33bbfba64120514d6c8adeaae7fd09eb9af5329e9d3d79118995834e2815a9fb` 与 prod-image 一致。C-created → probe-C → C-started 对应同一镜像、只读挂载、default 与既有网络、无 extra_hosts、双服务健康，仅 Nginx 发布回环 18081。两次探测各自执行只读事务后回滚，解析、MySQL 8.4.6、UUID、业务库、精确用户与来源、库级权限、时差 28,800 秒和关闭 bootstrap 的断言均通过。
- **AC5 通过。** 复查 Dockerfile、main.py、core/registrar.py、登录服务、JWT、黑名单路径、读服务和 TS 示例。普通启动无维护或定时清理，登录查验账号并签发新 jti，未走登出、刷新或命中过期黑名单的清理路径。冻结检查要求 mock 和演示登录关闭。两个独立上海时区浏览器会话各等待用户登录一次，成功后限同源只读。每端四页 13 组必要 GET 共 25 次，HTTP 和业务码均成功，页面错误、写请求拦截计数均为 0。两报告逐页均有内容，筛选参数、上下文或汇总、含键值和时间的样本集合匹配，共 127 份。

| 页面 | 每端必要 GET | 匹配样本 | 响应与界面依据 |
| --- | ---: | ---: | --- |
| 过程监控 | 3 | 56 | 选项、默认设备和任务、时间窗、历史点，6 个可见画布、14 个图例，图形有绘制 |
| 设备状态 | 3 | 11 | 选项、任务、最新卡片，11 项可见，核对任务及卡片内标签、值与时间 |
| 能耗统计 | 17 | 47 | 表计、指标、曲线组、7 次样本和 7 次服务端汇总，5 个可见画布、7 个图例，核对详情值与时间 |
| 采集数据 | 2 | 13 | 选项和实时列表，13 行可见，核对同一行的 PLC、点位、值与时间 |

**证据边界。** 本次复核依据脚本及脱敏断言。明文样本、临时密钥、镜像及 dist 已清退，无法重新计算原始 HMAC 或重验运行产物。页面值为代表项核对，能耗请求参数与汇总字段分别按集合比对，不能据此证明每个指标与每个显示值逐一对应。原应用账号仍有库级写权限，应用行为只读依靠本次流程和请求限制，未进行全库写审计。

## 恢复与交接

C-removed、manager-stop、after 与 ports-after 记录专属应用、探测容器、配置卷、项目网络和镜像已清退。before 与 after 内容一致，原容器初末均 exited 0，原挂载、登记、配置和外部网络保留，四个端口释放。

已清退本轮 QA 的公开快照、隔离目录、Node 链接及测试输出，确认 `.local/ARCH-PW-026/qa/` 不存在。QA 交接时保留 `.local/ARCH-PW-026/{audit,proof,notifier}/` 供复核和通知收尾。原库与共享缓存不在清退范围。

## r1 Human Owner 最终验收

2026-12-28（上海时间），Human Owner 在当前会话明确确认「可以，ARCH-PW-026 r1 验收通过。」据此记录 `owner_accepted`。独立验证结论 `qa_passed` 和上述证据边界保持不变。根协调者按实际占用和证据留存情况核对剩余任务资源，确认无依赖后执行清退。
