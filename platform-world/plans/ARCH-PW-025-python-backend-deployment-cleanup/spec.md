Task ID: ARCH-PW-025
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 r1 实施和离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Python 后端启动、依赖安装与 Docker 构建入口精简
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-024

# 精简 Python 后端部署文件与使用说明

沿用[现行部署组合](../../deployment/README.zh-CN.md)。旧启动脚本可绕开正式入口执行迁移，旧依赖清单与锁文件不一致，测试脚本仍指向已删除的 `tests/test_plan.py`。本次统一现行指引，保持部署行为和现有站点配置不变。

## 实施范围与顺序

以下路径相对 `platform-world/`。实施以批准时工作树为基线，仅允许下列调整。

1. **退役三个旧文件。** 核对仓内调用后删除 `backend-python/` 下的 `start.sh`、`requirements.txt`、`run_tests.sh`。依赖沿用 `pyproject.toml` 和 `uv.lock`，源码开发用 `uv run run.py`，Dev 使用 `run.py`，Prod 和 PyInstaller 使用 `main.py`。不新增替代脚本或自动迁移。
2. **三份忽略规则减为两份。** 将 `Dockerfile.dockerignore` 的有效规则按原顺序完整迁到同目录 `.dockerignore`，删除前者。保留两份 Dockerfile 和 `Dockerfile.dev.dockerignore`，仅纠正旧路径及 Dev 虚拟环境挂载注释。同步核对部署脚本，按需在 `deployment/sources.test.mjs` 补构建输入回归检查。
3. **同步英文和中文文档。** 更新 `backend-python/README`、`backend-python/scripts/README`、`deployment/README` 和 `deployment/install` 的双语文件，按需同步仓根 `CODE_INDEX.md`。给出旧入口替代方式，默认检查用 `uv run pytest -q -m no_db`，说明全量测试可能建库、授权和删表，仅限另批隔离库。列全六组脚本，标明 HTTP 登录、只读检查及写入前提。
4. **三项依赖仅评估。** 在开发记录列明 `pymodbus`、`pandas`、`postgresql-client` 的引用、兼容风险和建议。托管[安装器](../../deployment/windows/build.mjs)把 `uv.lock` 纳入兼容检查，本次不调整依赖、锁文件或安装器。

## 离线验收

| 项目 | 开发自检与独立复核 |
| --- | --- |
| AC1 入口 | 核对脚本、CI、打包和现行命令不再调用三个旧文件。用隔离占位配置、禁止联网和连库的环境做 Python 编译与相关 `no_db` 测试。历史记录保留。 |
| AC2 镜像 | 比较迁移前后规则和合成文件清单。Prod 与维护镜像保留所有本地 COPY 输入、迁移及维护脚本，继续排除真实 env、备份、数据、日志、测试和看板诊断样例。Dev 仍只放行 Dockerfile.dev、pyproject.toml、uv.lock，源码运行时挂载。 |
| AC3 部署 | 用现有离线测试和命令替身分别核对 Python + TS、C# + JS 的 Dev、Prod 及共用 Python 维护镜像，保留 Python + JS 源码与兼容 Prod。Dev 可选 `deployment/.env.dev`，配套库仍由启动器管理。手工 Python Prod 仍由 `PW_ENV_FILE` 指向私有应用配置。 |
| AC4 文档与差异 | 核对双语命令、链接、锚点和六组工具与实际入口一致。三项依赖均有结论，确认改动不超范围。 |

**风险与回退。** 仓外调用方需按文档切换旧命令。发现现行调用未能替代或镜像输入有偏差时停止交接，仅回退本任务差异，保护其他工作。

**排除和后续。** 保留 `config/plc_snapshot_policy.yaml`、业务模块、数据库驱动、维护工具及 18 项源码模板。不碰私有配置与备份、本机目录、数据库、权限、服务和运行资源。不构建或启动容器。MySQL 1130 另案处理。

**r1 批准记录。** 2026-12-28（上海时间），Human Owner 批准的待审稿 SHA256 为 `61e2806e8ec0b5fb3e0be56538e08895508eb233d0b5524fde390a028b303771`。原话如下。

> 可以，批准 ARCH-PW-025 r1，按这个方案开发。部署相关和中英文文档同步调整，确保不影响 Python + TS 和 C# + JS。1130 的问题后面再单独处理。

按 `project-governance`、`docker-project-ops`、`backend-packaging` 和 `backend-script-tooling` 交 Development，交接后由独立 Verification 复核。
