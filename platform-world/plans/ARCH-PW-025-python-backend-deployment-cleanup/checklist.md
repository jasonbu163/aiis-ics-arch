Task ID: ARCH-PW-025
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1 离线范围，交协调者同步索引并收尾任务资源
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Python 后端启动、依赖安装与 Docker 构建入口精简
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-024

# r1 独立复核

2026-12-28（上海时间）在 Development 交接后的独立新上下文复核，AC1–4 均通过。无 blocker，无返工。正式工作树已整合，尚未提交。未验证目标主机可用性。

## 基准及环境

- [批准规格](spec.md) SHA256 为 `cdd1ca7b6a59bb43abcec573371cb12eb987a7fd630929c737eadaacfae83c80`，[开发交接](tasks.md) SHA256 为 `3c739d2401b0a6e067c6c18b34ac5c90a98f806f548c09428e79dbc2e3608b6d`。HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。按实施前公开文件快照区分既有未提交修改，逐文件核对留存副本哈希及 `diff -U1`。
- 仓根运行 `python3 -B .local/ARCH-PW-025/audit/compare.py` 退出 0。排除任务记录、协调索引和私有运行材料后的差异共 17 项，13 改、4 删，摘要 `969e3a46bb687b9a21286d748eeb02fd3cbfd186e6966288ef13ec3fb13397ef`。与交接一致。
- macOS arm64，项目 `platform-world/backend-python/.venv/bin/python` 3.13.3，Node 22.19.0。将当前公开文件复制到任务 qa 目录，使用公开模板生成占位配置，隔离 HOME、TMPDIR、PATH 和测试目录。Python 审计钩子拒绝连网、监听、SQLite 和子进程。Node 使用命令替身，PATH 中无 Docker。以下内联检查使用项目 Python `-B -` 或 Node `--input-type=module`，最终均退出 0。

## 验收证据

### AC1 入口与测试通过

- 仓根 `rg --hidden -g '!**/plans/**' -g '!**/.git/**' -g '!**/.env*' -g '!*.env' 'start\.sh|run_tests\.sh|requirements\.txt'` 只命中后端双语替换说明。旧入口无现行调用。核对 run.py 热重载、main.py 禁用重载及显式维护分支、build.py 的 PyInstaller 输入和镜像 CMD，未增加启动迁移。
- 隔离副本内存 `compile` 全部 595 个 Python 文件。以项目解释器运行 `pytest.main`，参数为 `-q -p pytest_asyncio.plugin -p no:cacheprovider -m no_db tests/test_schema_maintenance.py tests/test_role_api_permission_startup.py tests/test_logging.py`，37 项通过。未跑全量测试或依赖历史源码的 C2 用例。核对 tests/conftest.py 的 no_db 分支及建库、建用户、授权、删表重建风险。

### AC2 构建输入通过

- 旧 Dockerfile.dockerignore 与新 .dockerignore 的 41 条有效规则逐行同序，Dev 4 条规则及两份 Dockerfile 的有效行也与原版相同。旧 Prod 专属文件已删除。
- 对基线 663 项和当前 659 项实际存在的公开文件分别加入 20 个排除样本。首次直接使用 Git 路径时含已删除条目，改按实际存在的普通文件复核。按顺序匹配路径及父目录，分别计算上下文和本地 COPY 覆盖集。前后 Prod 与维护上下文均为 498 项，13 个本地源覆盖 487 项，含迁移、维护脚本和 PLC 策略。Dev 上下文仅 Dockerfile.dev、pyproject.toml 和 uv.lock，COPY 后两项。根及嵌套 .env、.env 备份、备份目录、数据、日志、测试目录、缓存和看板诊断样例均未进入候选。
- 开发模拟的 495 项与此处统计口径不同。按父目录匹配，`!scripts/` 可放行其他脚本，公开示例另有例外规则。上下文多出的 11 项是公开配置示例和非维护脚本。Dockerfile 在 scripts 下仅复制 maintenance。上述数量均为离线模拟，未实测 Docker 传输或镜像内容，也不保证任意命名的备份均会被过滤。

### AC3 部署组合通过

- 在隔离 deployment 目录运行 `node --test --test-reporter=spec --test-skip-pattern='uses only the private Dev MySQL|cannot auto-create missing host storage| (bind|volume) model$' dev.test.mjs sources.test.mjs windows/checks.test.mjs`。58 项通过，隔离 PATH 无 pwsh 跳过 1 项，另排除 8 项需 Docker CLI 的模型检查。覆盖两种安装源、失败重试、私有配置、旧组合拒绝及维护镜像选择。新增的 pythonActions 注入与 dev.mjs 一致。
- 独立调用 prepare 并记录模拟 linux/amd64 构建参数。Python + TS 与 C# + JS 各选择对应后端和前端，共用 backend-python/Dockerfile 维护镜像。核对 Dev 的只读源码挂载、镜像内虚拟环境、代理 8000 / 18108、可选 deployment/.env.dev 及缺省模板、配套 MySQL 管理路径。
- 用 Node VM 载入 application.mjs 的 compose、csharp.mjs 的 csModel/createCs 和 external.mjs 的 buildImage，替换文件保存、引擎及 inspect。Python + TS、C# + JS、兼容 Python + JS 三套 Prod 均选中各自清单，生成 config 及 create --no-build --pull never 参数，给模型注入 backend.build 后均拒绝。两套 Python Prod 的 PW_ENV_FILE 指向私有 app.env，只读挂载到 /app/.env。C# 仍用独立配置和 Python 维护镜像。旧 JS 源码代理 5190 → 8000 保留，统一 Dev 仍拒绝 python-js。

### AC4 文档与范围通过

- 核对 4 对双语文档和 CODE_INDEX.md，共 515 个本地引用，含 40 个锚点。逐对比较含缩进的命令块，只有 Gitee 组织占位符按语言不同。确认官方源安装后的 --no-sync、锁定安装、默认 no_db 和全量测试授权边界。
- 对照入口源码核对六组工具。维护操作区分迁移与账号重置，HTTP 冒烟含 POST 登录，业务时间工具注明旧导出不可用，能源价格清退、PLC 清理、排班回填均区分只读预演、证据与写入前提。
- 核对 pyproject.toml、uv.lock、Dockerfile.dev 和 windows/build.mjs，开发记录已评估 pymodbus、pandas 和 postgresql-client。依赖、锁文件、安装器、运行脚本、业务源码及 18 项公开模板保持原样。`node --check platform-world/deployment/sources.test.mjs` 与 `git diff --check` 均退出 0。

## 交接与资源

QA verdict 为 `qa_passed`。仓外调用方仍需切换旧命令。未读取真实环境配置，未联网、连接数据库、运行 Docker、安装打包、启动服务或切换站点。MySQL 1130 另案处理。

2026-12-28（上海时间），Human Owner 明确确认「可以，ARCH-PW-025 r1 验收通过。」登记为 `owner_accepted`，限于上述正式工作树变更及 AC1–4 离线验证范围。目标环境可用性和数据库操作不在本次验收范围内。

QA 未执行回收。保留 `.local/ARCH-PW-025/qa/` 隔离副本与测试临时目录、`.local/ARCH-PW-025/dev/` 开发复验材料及 `.local/ARCH-PW-025/audit/` 基线供验收核查。由协调者在最终验收并确认无依赖后定向清理，计时目录由协调者管理。无临时服务。
