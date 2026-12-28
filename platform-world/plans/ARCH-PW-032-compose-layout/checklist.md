Task ID: ARCH-PW-032
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: fresh-context Verification → Human Owner，ARCH-PW-032 r1 独立离线复核通过，待最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段 2C 公共 Compose 文件整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-031

# 独立验证

## QA1 · 2026-12-28 上海时间 · qa_failed

依据 [r1 规格](spec.md) 与 [Development 交接](tasks.md)，在 macOS arm64 正式工作树以独立新上下文静态复核。HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。以下路径相对 `platform-world/deployment/`。

**F01 · AC02 未通过。** [英文表](../../deployment/README.md#deployment-combinations)与[中文表](../../deployment/README.zh-CN.md#部署组合)第 38 行称 Windows 托管数据库发布端口并以 `windows/database.yml` 结束。实际 `windows/database.mjs:50–56` 按基础文件 → database-only.prod → windows/database.yml 加载，最后一层清空端口并启用内部网络（`windows/database.yml:3,16–18`），脚本强制要求无 MySQL 发布端口。存在 `s.tls` 时还追加 `windows/database-tls.yml`。第 36 行手工 Python + TS 示例同样要区分中间层与最终结果，双语 `python-typescript/README*:97–108` 中生成的 `db-only.yml` 清空端口并检查无发布。请 Development 在双语表中说明这两条流程的最终端口行为及 TLS 条件，保留 prod 文件自身的端口用途。仅需修订导航并重新交接。

| 验收项 | 结果与证据 |
| --- | --- |
| AC01 | 通过。每版新增 17 个链接，根目录 9 个 YAML 各一次，语言和顺序对应，旧库锚点命中各自标题，原章节均保留。 |
| AC02 | 见 F01。其余核对相符。两种包装脚本调用 dev.mjs，246–257、313–322 行确认 legacy 跳过存储层、模式互斥、新策略追加 bind-case、组合文件随后加载。database-only.mjs:193–199 两种模式均先叠加 database-only.bind。旧库手册只用基础文件。lib/project.mjs:59,66 与 init-db.mjs:62,67 对应私网及应用入口。手工示例第 19、152、175 行区分 app-private 与生成的 app-network.yml。windows/application.mjs:15–17 在 app-private 后加载 application.yml，另按端口配置调用 portOverlay。windows/build.mjs:63–67 包含公共文件。linux-prod.sh:45 调用 windows/external.mjs。 |
| AC03 | 通过。与实施前副本比较，两版各只有一处连续新增 11 行，移除插入段后逐字节一致，命令块及配置路径未改。九份 YAML 前态摘要全部匹配，含 HEAD 已有差异的两份独立库 YAML。 |

部署目录执行 `diff -u ../../.local/ARCH-PW-032/before/$f $f` 比较两份总览，均退出 1（上述预期新增）。`python3 -B -` 在内存中用 difflib 比较字节行、提取链接并核对文件、语言和标题，退出 0。`shasum -a 256 -c ../../.local/ARCH-PW-032/before/yaml.sha256`、`git diff --check -- README.md README.zh-CN.md` 均退出 0。用 `rg -n`、`nl -ba`、`sed -n` 核对上述公开脚本、模板及手册，退出 0。一次辅助搜索误列 windows/install.mjs，改查 windows/*.mjs 后在 operations.mjs:103–104、121 确认 TLS 分支。

无环境阻塞。文档已在正式工作树，未运行应用测试、Compose 模型、Docker、构建、部署或数据库操作，未联网或读取真实配置及运行数据。无实机或 Desktop 可用性结论。待修正后由新上下文独立复核，Human Owner 尚未终验。

QA 无临时资源，未清退资源。保留 Development 的 `.local/ARCH-PW-032/before/` 供返工比对，Owner 验收且无依赖后由协调者定向清理。

## QA2 · 2026-12-28 上海时间 · qa_passed

按 [r1 返工交接](tasks.md) 在独立新上下文复核，正式工作树 macOS arm64，HEAD 与 QA1 相同。**AC02 F01 已关闭。** 两版总览第 36、38 行现已区分中间层和最终端口行为，加载顺序与下列公开文件一致。

- `docker-compose.database-only.prod.yml` 配置宿主机端口。双语 `python-typescript/README*` 第 97–108 行的手工示例最后加载生成的 `db-only.yml`，清空端口映射、设置内部网络并检查 MySQL 无发布端口。
- Windows 托管库在 prod 后加载 `windows/database.yml`，同样清空端口并使用内部网络。`windows/database.mjs:50–56` 在 `s.tls` 存在时再追加 `windows/database-tls.yml`，该层未改端口。Python 应用在 `application.yml` 后按需追加端口覆盖，见 `windows/application.mjs:15–17` 和 `windows/endpoints.mjs:29–37`。

在部署目录执行 `sed -n`、`cat`、`rg -n -A8 'function portOverlay' windows/*.mjs` 核对上述内容，退出 0。对双语总览分别执行 `diff -U0 ../../.local/ARCH-PW-032/before/$f $f`，均退出 1，仅在第 30 行起各新增 11 行，表外无变化。返工行链接中英文对应，`git diff --check -- README.md README.zh-CN.md` 退出 0。AC01、AC03 和 AC02 其余项沿用 QA1 通过证据。

无阻塞，双语导航已整合至正式工作树，提交 Human Owner 终验。仅静态离线复核，未运行测试、Docker、构建或部署，未联网、读取真实配置或运行数据、操作实例或提交 Git。目标环境不变，无实机或 Desktop 验证结论。

QA2 无临时资源，未清退资源。Development 的 `.local/ARCH-PW-032/before/` 保留供终验比对，验收后无依赖时由协调者定向清理。
