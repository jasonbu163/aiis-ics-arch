Task ID: ARCH-PW-024
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，r1 已整合并完成离线自检
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署入口与安装说明
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-022

# r1 开发记录

已核对[获批规格](spec.md)，SHA256 为 `297db3002a28c7edc70e95de224bfea974fe5dcccee78afb1084d43a40e784e5`。正式工作树 HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。按当前工作树包含前次 022、023 变更的状态建立差异基线。

1. 核查引用并移除旧 Python + JS 独立 Dev 的两份专用文件，保留生产和共用入口。
2. 同步示例、安装指引及索引，分别检查首装和已有站点步骤。
3. 使用公开模板和替身核对主力 Dev、Prod 及 JS 兼容交付，核验双语链接并交接。

## 实施范围

- 仅移除 `platform-world/deployment/python-javascript/` 的 `docker-compose.dev.yml` 和 `.env.docker.dev.example`。后者是 023 已整合但尚未跟踪的公开文件，删除前两者均与起始工作树一致。统一 Dev 和外置库托管脚本原本就只接受 `python-ts`、`csharp-js`，未发现还需删除的运行分支。`deployment/init-db.mjs` 仅澄清内部 Dev 和独占 Prod 入口。保留 JS 前端、共用 Dockerfile、手工与 Windows 生产选择、独立交付、旧授权迁移核对。
- `platform-world/deployment/{dev.test.mjs,windows/checks.test.mjs,python-typescript/test_rehearse_storage.py}` 和 `platform-world/backend-python/tests/test_mapping_compatibility.py` 移除退役项依赖，保留旧库与手工 Prod 等混合断言及历史摘要。新增 4 个统一 Dev 动作拒绝 `python-js` 的检查，分别验证 TS、JS 首装准备的生产 Compose 路径、独立网络和私有文件，并核对 JS 生产及独立交付的挂载。
- 部署目录的 `.env.dev.example`、三个组合的 `.env.prod.example` 和 `python-typescript/app.env.example` 仅改注释。同步中英文 `README`、`install`、`linux-dev`、`linux-prod`、`windows/external` 和三个组合 README。新装、已有站、可选输入和自动生成项分列。说明私有网络、容器来源和旧站数据保护。
- 同步根目录、`platform-world/`、`platform-world/backend-python/` 和 `platform-world/frontend-javascript/` 的双语 README，双语 `platform-world/docs/backend-configuration-guide`、`CODE_INDEX.md`、`docs/multi-project-pm.md`。历史记录与当前操作指引分开。协调者维护双语 PLAN 与任务目录。

## Development 离线自检

在 macOS arm64、Node 22.19.0 和项目锁定环境的 Python 3.13.3 执行。下文从仓根起算，`D=$PWD/.local/ARCH-PW-024/dev`，`PY=$PWD/platform-world/backend-python/.venv/bin/python`。

- 在 `platform-world/deployment/` 用 `node "$D/lifecycle.mjs"`，退出 0。内存执行正式 dev.mjs、init-db.mjs，真实读取公开示例，容器、镜像、文件写入和 SQL 由内存替身处理。分别以两套组合创建，依次启动、重建、切换对端、启动、重建、切回，14 步全通过。覆盖 bind 默认、应用账号和管理员初始化调用、复用同一库、JWT 与 C# 密钥不重置。没有执行 SQL、迁移或访问 MySQL。
- 同目录 `node "$D/prod.mjs"` 和 `"$PY" -B "$D/layout.py"` 均退出 0。核 Win/Linux 外层参数及共用脚本分派，模拟空库检查、初始化调用、已初始化库接入、错误路径拒绝及禁止重复初始化。核对主力部署选项、Windows Python 两种前端的实际 Compose 参数生成，离线解析手工 TS/JS 生产模板与现有网络叠加、独立 JS 的 Web/API 示例和只读挂载。仅替身解析，不证明目标机器可接入。

- 仓根 `python3 -B .local/ARCH-PW-024/clean.py` 退出 0。取当前工作树 1735 个公开文件逐一比对后，用无真实 env 的隔离副本复验，PATH 无 Docker。Node 用 `--test --test-skip-pattern='uses only the private Dev MySQL|cannot auto-create missing host storage| (bind|volume) model$' dev.test.mjs` 通过 14 项，过滤 8 个依赖 Docker CLI 的模型测试。`PW006_TEST_DIR` 指向隔离区，`node --test windows/checks.test.mjs` 通过 34 项，缺少 pwsh 跳过 1 项帮助及非法参数检查。项目 Python `-B -m unittest test_rehearse_storage` 通过 20 项。`-B -m pytest --noconftest -p no:cacheprovider -q tests/test_mapping_compatibility.py::test_retired_equipment_and_monitor_mapping_settings_absent` 通过 1 项，禁用插件自动发现后出现 2 条 asyncio 配置警告。共 69 通过，1 跳过。两份 shell 脚本的 Bash 语法、6 个 Node 文件的 `--check`、两份 Python 测试的内存编译均通过。新检出完整性仅按当前候选文件集核对，尚未提交。
- 仓根 `git diff --check`、`python3 -B .local/ARCH-PW-024/links.py` 与 `"$PY" -B .local/ARCH-PW-024/guard.py` 均退出 0。65 份文档及入站引用共 1464 项，含 159 个锚点，未发现失效项。部署文档协作者另核 16 份双语指引的 379 项引用（34 个锚点）、命令与 5 份示例。部署目录外 12 份文档核对 657 个目标及 73 个锚点。各协作者的本地路径与内容断言、示例 parseEnv 核对及空白检查均退出 0。现行文件中旧 Dev 专属路径已清零，历史记录与权限迁移说明保留。

## Developer handoff

已整合至正式工作树，未提交。仓根 `python3 -B .local/ARCH-PW-024/audit.py` 在最终自检前后均退出 0。以实施前公开文件摘要为基线，不计任务记录和四个协调者索引。40 项差异（38 修改、2 删除），按路径及前后内容摘要排序计算 SHA256 为 `5ad3fb2d085f437640f7193df2c7ee1e807905b97abfd82917dcb9c32525b0a8`。请独立 Verification 复核此候选及离线矩阵。

未启动 Docker、服务、实库或访问网络，未改真实配置、归档、数据及授权。未接管旧站，未验证目标环境运行、新版部署或 022 的 MySQL 1130 补测，现场操作仍需另批。

临时隔离副本、测试夹具及合成配置均已回收。`.local/ARCH-PW-024/dev/` 内仅保留三份离线核验脚本和自检输出，供独立复验。协调者维护同一任务目录下的审计、检查工具、基线与计时记录。待终验、持久化证据后由协调者定向清理。无容器、网络、卷或数据库资源。

## r1 补充交接

QA1 后仅澄清 `deployment/linux-dev.md` 与 `linux-dev.zh-CN.md` 首启导语。仓根先执行 `cd platform-world/deployment`，平台脚本与 Node 创建命令二选一，均用 `node dev.mjs status` 核对。示例命令和运行逻辑不变。仓根 `git diff --check`、`python3 -B .local/ARCH-PW-024/links.py`（65 份、1464 链接、159 锚点）、`python3 -B -` 双语命令顺序与 shell 代码块比对、`python3 -B .local/ARCH-PW-024/audit.py` 均退出 0。正式工作树仍为 40 项，最新差异 SHA256 为 `cb302691ab9b482437ff1fe5d00573ff894d388523856e4bf97034f71b200b34`，交独立增量复核。无新增临时资源。
