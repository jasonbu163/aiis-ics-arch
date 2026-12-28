Task ID: ARCH-PW-031
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: fresh-context Verification → Human Owner，限 r1 2A、2B 离线终验，2C 另批
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-030

# 独立验证记录

2026-12-28（上海时间），在 [r1 规格](spec.md) 已获批、[开发记录](tasks.md) 已交接后，以独立新上下文复核正式工作树。macOS arm64，Node v22.19.0，HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。交付含未跟踪文件。使用 113 份公开文件前态区分本次差异与此前已存在的工作树修改。

## 验收结果

| 标准 | 结果 | 独立证据 |
| --- | --- | --- |
| AC01 · 2A | pass | 12 对手册、3 个测试原名迁移，无旧文件、转发页或符号链接。迁移页 82 个围栏代码块、标题、显式锚点、目录与安全说明保留。双语总览和 linux-dev 保留原片段，总览列出换址方法及三条测试路径。前态范围内与部署相关的 886 处本地链接可解析，其中 166 处 Markdown 片段匹配。5 份示例仅权限手册注释路径变化。 |
| AC02 · 2B | pass | 13 个变更 mjs 逐文件语法通过。86 处相对导入均可解析。按模块位置归一化后，非测试脚本与原文一致。Windows database 反向引用转至 lib/storage，公共依赖仍指向 windows/common。策略及模板仍在部署根与 python-typescript 下，运行目录仍指向仓库 runtime，构建根仍为 PW。2 个 sh、3 个 ps1、18 个 Compose 文件与前态逐字节相同，含根目录 9 个 Compose。 |
| AC03 · 合并交付 | pass | 下列 15 项全部命中并通过，无跳过。bootstrap 与 dev 从部署根取入口、示例和 lib 文本，sources 从 PW 根定位前后端。原用例及断言保留，临时写入指向本任务唯一子目录。 |
| AC04 · 交付边界 | pass | 77 个交付目标含 59 个 Markdown、13 个 mjs、5 个示例，32 个迁移目标均在正式工作树且 Git 未忽略。CODE_INDEX 路径对应，PW 双语 PLAN 与任务目录在交接时均指向 r1 和开发记录。索引后续由协调者同步。未发现本次差异越界或新增空白问题。 |

## 命令与复核方法

仓库根通过 `git rev-parse HEAD`、`git diff --stat`、`git ls-files --others --exclude-standard`、定向 `git diff --check` 及 `python3 -B -` 内存比对，最终均退出 0。按 R02、R03 独立建立移动映射，核对文件模式、内容、路径、导入、链接与新增行空白。用 `rg` 和 `git grep` 排查脚本切片与现行旧路径，未发现遗漏。按原相对路径的 Python Path 顺序，依次拼接各变更目标的仓库相对路径、NUL、文件内容、NUL，77 项 SHA-256 为 `a164d8cab06e4679cbd57b63ea694a1f4d11ca7b81c3d8929e195713f683bab2`。

初次内存检查误将 diff 文件头当作新增行，排除文件头后复核。另一次按全部页面应有语言互链检查时，发现 windows-csharp 两页在前态及当前均无直接语言互链，仍分别链接同语言 storage。按 R02 核对保留情况，其余 11 对的 22 个直接语言链接均保留。此项为既有导航限制。

下列命令均在 `platform-world/deployment/` 执行。

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `for f in lib/*.mjs tests/*.mjs dev.mjs database-only.mjs init-db.mjs sources.mjs windows/database.mjs; do node --check "$f"; done` | 0 | 启用 set -e，13/13 |
| `node --test tests/sources.test.mjs` | 0 | 10/10，含准备失败后可重试用例 |
| `node --test --test-name-pattern="^ARCH-PW-028 create probes" tests/dev.test.mjs` | 0 | 仅 1/1，覆盖两组 IPv4 与端口 |
| `node --test tests/bootstrap.test.mjs` | 0 | 4/4，使用合成配置及模拟调用 |

逐项比对测试差异。sources 第 8 项的 VM 补入入口实际引用的 projectOptions、isIPv4、randomBytes 及 unusedProject。后者调用原函数并注入空库存查询与对象不存在的模拟结果。prepare 仍走原实现及模拟执行函数，挂载冲突、拉取失败、架构不符、构建失败、禁止写站点、重试和已有目录拒绝的断言均保留。输出中的拉取、镜像与构建文字来自模拟。未运行完整 dev 测试或任何部署命令。

## 结论与交接

`qa_passed`，无实现返工或验证阻塞。仅证明 2A、2B 离线路径兼容。旧手册外部书签与历史引用需在文件名前加 `docs/`，保留片段。未执行整理脚本、Docker、联网、构建、真实配置或运行数据访问、数据库或服务操作、部署、提交及 2C 模型校验。未验证目标机运行可用性。

Human Owner 最终验收待定。2C 未获批。

## 临时资源

bootstrap 测试自身已定向删除 `.local/ARCH-PW-031/test-*` 合成目录，用 `find` 核对执行前后均无匹配项。QA 无其他临时资源。保留 Development 的 `.local/ARCH-PW-031/before/`、`check.py`、`layout.py` 供差异复核及协调者的同级 `r1/` 计时资料，待终验且证据无依赖后由协调者定向收尾。
