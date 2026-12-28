Task ID: ARCH-PW-026
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，复核 r1 正式候选、现场证据及恢复，不重跑现场
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Mac 手工 Python + TS Prod 复用本机 database-only bind
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-022 r4, ARCH-PW-023, ARCH-PW-024, ARCH-PW-025

# r1 开发记录

按[获批规格](spec.md)先完成 DEV1（R1/AC1）手工连接示例、DEV2（R2/AC2）双语路径与离线回归，再依次核对 DEV3（R3/AC3）原库与源码样本、DEV4（R4/AC4）双网探测、DEV5（R5/AC5）独立登录、四页比对与恢复。现场步骤依赖前序证据和用户登录，已完成。无返工。

## 阶段Ⅰ DEV 自检

正式工作树基于 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，保留原有未提交工作。核对 `shasum -a256` 获批 spec 为 `e3f1fa0033cf99e88c3106c4d64212a3770401ddc8be6a521def5807e82381a1`。以下路径相对 platform-world。

- DEV1 完成。仅给 `deployment/python-typescript/{.env.prod.example,app.env.example}` 追加注释示例。部署参数和应用连接分开，原生效默认值保留。未改 Compose、程序、实际配置或历史任务。
- DEV2 完成。更新 `deployment/{README,install,python-typescript/README}` 和 `docs/backend-configuration-guide` 各自的 `.md` 与 `.zh-CN.md`，保留 Mac 锚点。新增 `deployment/dev.test.mjs` 合成示例测试。
- Node 22.19.0。在 `.local/ARCH-PW-026/dev/` 仅复制公开部署文件、所需公开源码及构建输入，隔离 HOME、TMPDIR、PATH。初次未设置 PW006_TEST_DIR，49 通过、11 跳过。补设为隔离 tmp 后，在快照 deployment 执行 `node --test --test-skip-pattern='uses only the private Dev MySQL|cannot auto-create missing host storage| (bind|volume) model$' dev.test.mjs sources.test.mjs windows/checks.test.mjs` 退出 0，59 通过、0 失败，隔离 PATH 无 pwsh 跳过 1 项。按名排除 8 项 Docker CLI 模型检查。未访问真实 Docker、数据库或私有配置。
- `node --check platform-world/deployment/dev.test.mjs`、限定已跟踪交付路径的 `git diff --check`、`python3 -` 本地 Markdown 检查均退出 0，8 篇文档 319 处相对路径存在，12 处 Mac 锚点匹配。未检查外部 URL。阶段Ⅰ仅证明离线示例和文档，现场可用性待核。
- 已清退本阶段专属 `.local/ARCH-PW-026/dev/` 公开快照、测试临时目录、Node 链接及测试输出，无阶段Ⅰ临时资源保留。

## 阶段Ⅱ DEV 现场记录

2026-12-28 上海时间，根协调在获批 Mac 上串行实测，Development 复核脱敏证据与脚本。以下成功执行的命令退出 0，例外单列。

- DEV3。022 B 记录不足以还原同窗样本，按批准先补读。原管理器 `node database-only.mjs status` 核登记、原 bind、网络和回环发布，再用同一入口 `up`。隔离私有配置和临时密钥，保留原应用账号与权限。启动前检查 registrar lifespan 仅日志及释放引擎，无维护、bootstrap、定时写入，关闭 mock 和演示登录。认证只读并产生新 jti，不刷新、不登出、不改黑名单。
- B 经 `127.0.0.1:3307` 探测后运行 `uv run --no-sync --offline run.py` 和 `pnpm dev --host 127.0.0.1 --strictPort`。四页完成后 Ctrl+C，前端退出 1、后端 0。确认浏览器关闭、应用端口释放后再开 C。
- DEV4。冻结 1059 个输入，SHA-256 为 `5a38fba07f14b765f3893bdc4730be1838bb4290b7dc947eebf0620ee45686dd`。正式树前后核对，TS 300 项、后端 659 项与构建输入一致，部署示例另同步。`pnpm install --frozen-lockfile --offline` 首次沙箱缓存不可读退出 1，获准读本机缓存重试成功。`pnpm build` 产出 107 文件。Prod 与 app-private 双层 Compose 执行 `config`、`build backend`，按锁文件构建，镜像及 dist 摘要见 `proof/frozen.json`。
- 独立 C 项目 `create --no-build --pull never` 后，以实际后端镜像和私有配置在 default 与原库网络执行一次 `docker run --rm --read-only` 探测，无 extra_hosts，经 `host.docker.internal:3307`。B、C 各只读事务 SELECT、SHOW GRANTS 后回滚，解析、UUID、业务库、应用账号及精确来源、库级授权、UTC+08:00 均符合登记。原账号有写权限，行为只读依赖本次约束。`up --no-build --pull never --no-recreate --wait` 后双服务健康，仅 Nginx 发布回环 18081。
- DEV5。两端各由用户独立手动登录一次，`node pages.cjs B`、`node pages.cjs C` 均成功。每端首轮同源必要 GET 25 次，按页面分 13 组，错误和拦截写请求均为 0。相同筛选、上海时间窗下，业务键、值和时间共 127 份匹配。HMAC 比对仅保留结论，未留明文样本。

| 页面 | 首轮 GET | B/C 匹配 | 业务响应与界面核对 |
| --- | ---: | ---: | --- |
| 过程监控 | 3 | 56 | 选项、默认任务与来源、历史时间窗和曲线绘制 |
| 设备状态 | 3 | 11 | 选项、任务、卡片最新值和时间 |
| 能耗统计 | 17 | 47 | 表计、指标、曲线组、7 组样本请求及 7 份服务端汇总一致，核对图表、显示值与时间 |
| 采集数据 | 2 | 13 | 选项、实时列表及匹配点位行 |

## Developer handoff

交接 ARCH-PW-026 r1 正式工作树，未提交。Development 核对上述 11 个实现文件现值与 `audit/delta.json` 逐项一致，清单 SHA-256 为 `4f9176cd6ada384382de93b0827044226df7c234cae90dabb1ce1cd12d8b6308`。核对 `audit/proof-sha256.json` 所列 16 份证据及冻结的 pages.cjs 摘要，清单 SHA-256 为 `dc38d5a38f762d4a8a0a4444de4c7cd9cde1ccfb865a1badb63b0eeda812f516`。核对命令为 `shasum -a256` 与 `python3 -`，退出 0。请 fresh-context Verification 独立审查差异、B/C-browser.json、探测及恢复记录。结果限本机本次临时运行，未永久部署，未改写 022 或推定其解阻，最终验收归 Human Owner。

已执行 Compose `down`，清退项目网络、探测容器、专属配置卷和后端镜像。原管理器 `stop`、`status` 确认同一容器初末均 exited 0，原配置、db.env、登记、挂载、网络与地址经初末核对一致。四端口释放，当前应用和原库均停机。已清退临时密钥、浏览器、构建副本与日志，保留原库、授权、外部网络及共享缓存。仅留 `.local/ARCH-PW-026/{proof,audit,notifier}/` 供独立复核与通知收尾，验收后清退。
