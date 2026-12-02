Task ID: ARCH-GIT-001
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 交 fresh-context Verification 对正式工作树的精确 r1 运行 AC01–AC04
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# Git 忽略规则下放实施记录

实施依据为已获 Human Owner 精确批准的 [r1](spec.md)，批准后规格 SHA-256 `88ce1a0641a5ea145f29e29985ef8f3ec3992cb685be4da2f843c1376b56fed2`。交付位于仓库正式工作树，HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`，改动尚未暂存。Git 2.50.1 (Apple Git-155)。`git config --show-origin --get core.excludesfile` 退出 1，未配置覆盖文件，`.git/info/exclude` 的非空非注释规则数为零。

## 实施范围

- 根 `.gitignore` 从 292 行收缩到 67 行。保留全仓 env、密钥、杂项及仓库级私有资源保护。
- PW 改动 4 个规则文件，分别位于 `backend-python/`、`backend-dotnet/`、`frontend-javascript/`、`deployment/`。先加 Python 后端 `/data/`，随后迁移其余规则。.NET 改用根 env 规则，允许公开模板。部署子项目拥有本机 Compose 覆盖和该目录下运行产物规则。
- AW 桌面应用改动 6 个规则文件，分别位于 `console-ui/`、`data-acquisition-agent/`、`device-simulator/`、`field-flow-studio/`、`semantic-mapping-agent/`、`semantic-mapping-agent/src-tauri/`。实际已存在的嵌套前端示例构建输出及 Tauri 日志使用明确路径保护。
- AW runtime/shared 改动 4 个规则文件，分别位于 `field-flow-rust/`、`field-flow-python/`、`field-flow-csharp/`、`shared/tia-import-core/`。环境规则由根公共保护提供，AW fixture 例外归 DAA 和 TIA 子项目。
- 检查对象以第 3 节 15 个配置路径为准。已有并行目录搬迁按基线保留。提交索引未产生变动。

## Development 自检

| 项目 | 实际命令与结果 |
| --- | --- |
| AC01 | 从仓库根执行 `git check-ignore -v --no-index -- platform-world/backend-python/data/seed.sql` 退出 0，命中后端规则 `/data/`。`git ls-files -z --others --exclude-standard -- platform-world/backend-python/data/` 退出 0，实际可添加文件 186→0，含原 8 个 SQL 文件。`git ls-files --cached -- platform-world/backend-python/data/` 退出 0，已跟踪项为 0。 |
| AC01–02 | 逐路径调用 `git check-ignore -v --no-index -- <path>`，只允许退出 0/1，解析有效规则并区分 `!` 例外。28 个隐藏探针及 14 个可跟踪探针全部合格。覆盖 env、密钥、前后端构建、日志、Compose 覆盖、Cargo/Tauri、SQLite 本机状态及四份公开夹具。模板、`public/`、`.sln` 和实际 lock 文件可见。 |
| AC03 | 规则前后分别执行 `git ls-files -z --others --ignored --exclude-standard`、`git ls-files -z --others --exclude-standard`、`git ls-files -z --cached`、`git ls-files -z --cached --ignored --exclude-standard`，各退出 0。原忽略集 315,068，最后 315,245。新增忽略恰为 186 个 PW 私有数据文件。原忽略集中有 9 份公共源码恢复可见，包括 2 份 PW SVG、6 份 DS Snap7 lib 源文件和 1 份 DS logs 页面。可添加集 2,363→2,194，含新增的 8 份规则文件。索引 4,148 项前后相同，新增误忽略已跟踪源码为 0。按原目录到当前项目映射核对 2,128 个存在的移动对应文件，新增误忽略为 0。 |
| AC04 | 以首个写入前的 Git 枚举和配置快照比对，15 个配置写入路径与已批准 allowlist 完全一致。`git diff --check -- .gitignore ':(glob)**/.gitignore'` 退出 0，并逐一检查 15 份含未跟踪规则的末尾换行与行尾空白。三个 World 根目录均未出现占位规则。 |

探针按实际目录选取。例如隐藏探针包括 `platform-world/deployment/docker-compose.override.yml`、`automation-world/console-ui/examples/source-consumer/dist/index.html`、`automation-world/field-flow-studio/src-tauri/logs/event.jsonl` 和 `ai-world/archive/cert.pem`。公开 SQLite 精确路径以 [AC02](spec.md#4-验收) 为准。

## Handoff

Git 已在正式工作树按新规则匹配，待独立重复 AC01–AC04。验收范围仅为 Git 规则，未执行构建、启动、数据导入或设备操作。移动中的并行源码仍处于原工作树状态，提交与发布由 Human Owner 另行处理。临时 Git 路径集合含私有路径名，已完成比对并移除，必要验证结果已记录在本文件。

已回收本任务独有的 `/private/tmp/arch-git-001-dev.VBA96o`，无保留临时资源。
