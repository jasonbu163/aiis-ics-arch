Task ID: ARCH-PW-025
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，r1 已整合并完成离线自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Python 后端启动、依赖安装与 Docker 构建入口精简
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-024

# r1 开发记录

[已批准规格](spec.md) SHA256 为 `cdd1ca7b6a59bb43abcec573371cb12eb987a7fd630929c737eadaacfae83c80`。在 HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420` 的正式工作树以批准时公开文件为基线，保留 022–024 等既有改动。

先查调用并退役旧文件（AC1），再迁移构建规则、比对文件清单（AC2），最后同步双语说明并在隔离副本复核部署与文档（AC3、AC4）。依赖既有项目解释器、Node 和公开示例。

## 实施与影响

- AC1。仓根 `rg --hidden -g '!**/plans/**' -g '!**/.git/**' -g '!**/.env*' -g '!*.md' 'start\.sh|run_tests\.sh|requirements\.txt'` 退役后无命中（rg 1）。复核 CI、build.py、两份 Dockerfile 和 sources.mjs。删除 `platform-world/backend-python/{start.sh,requirements.txt,run_tests.sh}`。仓外旧命令需切换，原 AUTO_MIGRATE 不再有脚本入口。锁定安装、run.py 开发和 main.py 生产及 PyInstaller 入口保留。
- AC2。将同目录 `Dockerfile.dockerignore` 的有效规则原序移到 `.dockerignore`，删除前者。仅改 `Dockerfile.dev.dockerignore` 路径注释和 `Dockerfile.dev` 虚拟环境注释。Prod Dockerfile 未改。新增 `platform-world/deployment/sources.test.mjs` 内的两类构建输入检查。首次执行已有失败重试用例时，VM 在构建前报 pythonActions 未定义，Node 测试退出 1。补入 dev.mjs 使用的同一授权解析函数，保留原断言。未调整运行脚本。
- AC3、AC4。同步 `platform-world/backend-python/README`、`platform-world/backend-python/scripts/README`、`platform-world/deployment/README`、`platform-world/deployment/install` 的 .md 和 .zh-CN.md，以及根 `CODE_INDEX.md`。保留官方源安装后的 --no-sync、Dev 可选配置及启动器配套库、手工 Prod 私有文件和兼容 JS 路径。核对六组源码，区分 POST 登录、数据库只读与本地报告、维护和清理写入。测试风险依据 tests/conftest.py。

## 依赖评估

`rg -n 'pymodbus|pandas|postgresql-client|psql\b' platform-world/{backend-python,deployment} -g '!uv.lock' -g '!*.md'` 退出 0，仅见下述声明，未发现这些目录中的直接使用。未排除动态或仓外调用。

| 依赖 | 现状、风险与建议 |
| --- | --- |
| pymodbus | pyproject.toml 运行依赖，uv.lock 3.12.1。删除可能影响外部协议脚本和生产环境。先核对消费方及打包兼容。 |
| pandas | tool.uv.dev-dependencies，uv.lock 3.0.2。临时数据分析、离线工具可能依赖。先盘点开发工作流再单独评估移除。 |
| postgresql-client | Dockerfile.dev 的 apt 安装项。移除会丢失容器内 psql 等诊断工具。先确认现场排障需求并另验开发镜像。 |

全部保留。windows/build.mjs 的兼容摘要纳入 backend-python/uv.lock。变更锁文件会触发独立兼容复核。本次未改安装器、依赖、锁、驱动及 18 项模板。

## DEV self-check

仓根执行，D 为 `.local/ARCH-PW-025/dev`。使用 Node 22.19.0 与现有项目 .venv Python 3.13.3。隔离副本仅取公开文件，使用 .env.example 占位、独立 HOME/TMPDIR、无 Docker 的 PATH。Python 审计钩子拒绝联网、SQLite 及子进程。

- `python3 -B "$D/check.py"` 最终退出 0。内存编译 595 个 .py 文件，项目 Python 执行 `-B -m pytest -p pytest_asyncio.plugin -p no:cacheprovider -q -m no_db tests/test_schema_maintenance.py tests/test_role_api_permission_startup.py tests/test_logging.py` 通过 37 项。仅运行相关子集，未运行需要历史源码的 C2 或全量套件。
- 同脚本在隔离部署目录执行 `node --test --test-skip-pattern='uses only the private Dev MySQL|cannot auto-create missing host storage| (bind|volume) model$' dev.test.mjs sources.test.mjs windows/checks.test.mjs` 退出 0，通过 58 项，隔离 PATH 无 pwsh，跳过 1 项。排除 8 项 Docker CLI 模型检查。命令替身分别核对两套 Dev 的构建参数、共用维护镜像、失败与重试，验证两种源、兼容 JS 的 prepare、模板凭据分离和托管部署检查。统一 Dev 仍拒绝 python-js。
- `node "$D/matrix.mjs"` 退出 0。以合成模型替换 Docker 返回，调用 application.mjs 的 compose、csharp.mjs 的 csModel/createCs、external.mjs 的 buildImage，核对 Python + TS、C# + JS、兼容 Python + JS 的 Prod 文件选择、config/create 参数、Python 私有 app.env 只读挂载和维护构建上下文。另查部署 README 的 Python + JS 代理与本地启动命令。未运行实际 Compose 解析或前后端服务。
- `python3 -B "$D/audit.py"` 退出 0。比对两份 Dockerfile 有效行、忽略规则和 681 项公开路径加合成样本的候选清单。按当前规则离线模拟，Prod/维护 495 项、Dev 3 项，前后一致。覆盖全部本地 COPY 源、迁移文件、维护脚本与 PLC 策略，排除合成 env 与备份、日志、数据、测试、看板诊断样例。9 份文档核对 515 个本地引用（含 40 个锚点），命令块仅 Gitee 组织占位符有语言差异。手核安装命令和六组入口。
- `node --check platform-world/deployment/sources.test.mjs`、`git diff --check`、`python3 -B .local/ARCH-PW-025/audit/compare.py` 均退出 0。相对批准时公开基线 17 项（13 改、4 删），不含本 bundle 和协调者索引。差异 SHA256 为 `969e3a46bb687b9a21286d748eeb02fd3cbfd186e6966288ef13ec3fb13397ef`。

## Developer handoff

ARCH-PW-025 r1 已整合至正式工作树，未提交。将上述精确候选和本 tasks.md 交独立 Verification。无既往 QA 返工。未访问私有配置、备份、数据库或网络，未执行 Docker、安装、真实打包或启动。验证不证明目标环境可用，MySQL 1130 另案处理。仓外旧入口和非标准构建上下文须由使用方核实。

临时资源尚未回收。保留 `.local/ARCH-PW-025/dev/` 的离线复验脚本、合成配置与副本供核查，待最终验收且证据持久化后由协调者定向回收。无临时服务。
