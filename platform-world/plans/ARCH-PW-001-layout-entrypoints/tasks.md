Task ID: ARCH-PW-001
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式工作树已整合，交 fresh-context Verification 独立复核 AC01–AC08
Updated: 2026-12-02 Asia/Shanghai

# PW 目录、运行入口与文档归位 · Development

批准规格见 [spec.md](spec.md)，登记批准后的 SHA-256 为 `b59d5e237032f92da5a7770a790d8155f4f3b1d8fc8a8942ee76c07a18710fd1`。交付源码位于正式工作树，基线 HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`，含开始前已有的未提交整理。本任务未暂存、提交或发布。

## 实施文件与范围

- 同级迁移 `platform-world/backend-dotnet/` → `platform-world/backend-csharp/`。三份 `platform-world/deployment/docker-compose.{dev,database-only,prod}.yml` 调整路径与生产前端缺产物提示，清退同级重复的 `.dockerignore`。
- Python 下 `common/project_paths.py`、`app/equipment_observation/profile.py`、`app/task/eligibility.py`、`app/plc_facts/{consumption_config,v2_config}.py` 和 `scripts/plc_facts_maintenance/source_registry.py`。四个应用守卫保留局部路径判定，以兼容模块装配的私有 Core import 检查。路径先解析链接再应用全仓排除，旧名源码、独立候选和容器保留原父目录语义。
- Python 下 `tests/module_admission_fixtures.py`、`tests/test_{acquisition_consumption_contract,acquisition_source_registry,business_integration_provider,energy_curve_groups,energy_price_api,energy_public_reads,energy_task_usage,equipment_observation_r10,generic_task_flow,maintenance_records,monitor_frontend_permissions,observation_write_sources,plc_facts_v2,quality_results,pw_path_migration}.py`、`tests_mysql/test_energy_sampling_groups_mysql.py`。只更新源码依赖定位及新增布局/守卫覆盖。
- 根 `README{,.zh-CN}.md`、`CODE_INDEX.md`、`PLAN{,.zh-CN}.md`、`plans/README{,.zh-CN}.md`、`docs/README{,.zh-CN}.md` 与 `docs/multi-project-pm.md`。两份 `docs/generic-plan-performance-guide{,.zh-CN}.md` 正文归位至 PW 的 `docs/`，原址保留跳转链接。
- PW 的 `PLAN{,.zh-CN}.md` 与 `{backend-python,backend-csharp,frontend-javascript,backend-python/app/auxiliary,backend-python/app/equipment}/PLAN{,.zh-CN}.md`。README 与相关说明文件按下方冻结清单。缩写花括号只展开显式列名。

## Development 自检

| AC | 命令、结果与限制 |
| --- | --- |
| AC01 | 迁移前查进程占用，未发现占用。以 `Path.rglob` 和 SHA-256 比较 661 个文件，移动后及文档编辑前文件集合与内容一致。最终仍是同一相对路径集合，仅改 C# 的 `README` pair、`PLAN` pair、`plans/README` pair 和 `CODE_INDEX.md` 共 7 份文档。新目录 610 个文件被 Git 忽略，仅记录汇总，不输出路径数据内容。C# 项目名、项目文件、锁文件、忽略文件原字节保持。TypeScript 仍只有双语 README。 |
| AC02 | Compose 5.4.0，分别在独立目录用公开 env 示例、空 CLI env、合成 `dist/index.html` 和日志目录执行 `docker compose --env-file <public-empty-env> -f <file> [--profile bootstrap] config --quiet`。6 次退出码均为 0。再以 `config --no-env-resolution --format json` 比对调整相对路径后的服务、网络与卷结构，核对默认端口、容器目标、镜像、启动先决条件与正式路径的 Dockerfile/公开模板/Nginx 配置。开发 bootstrap 默认不加载，显式启用仍依赖 migration 成功并调用原账号维护脚本。项目名仍为 `aiis-ics-arch-database-only`、`aiis-ics-arch-dev`、`aiis-ics-arch-prod`。前二者各自的 `mysql_data` 卷键不变，prod 无新增命名卷。 |
| AC03 | 以 `cmp` 核验被清退者与原根 `.dockerignore` 同字节，检查现行 Compose 和已收录操作的 build context 指向应用目录。两应用的 `.dockerignore`、`Dockerfile.dev.dockerignore` 与 `Dockerfile.dockerignore` 保留。开发文件白名单仅纳入 Dockerfile 与清单/锁文件；应用配置与生产构建忽略覆盖 env 和相应私有/生成路径。 `git check-ignore -v` 证实 data、日志、env、Python 环境、前端生成目录、C# bin/obj 规则有效，公开示例仍可见。 |
| AC04 | Python 3.13.3、uv 0.7.8。干净隔离环境执行 `uv sync --directory platform-world/backend-python --offline --locked --no-install-project`，退出 0，解析 81 个包、安装 63 个包。依赖来自离线锁定缓存的任务内副本，未用旧项目 `.venv`。公开 env 示例与合成测试标记，MySQL 占位为 loopback 端口 1。运行 `uv run --offline --frozen --no-sync python -m pytest -m no_db -p no:cacheprovider --basetemp=<task-local> -q` 加上列出的 15 个 `test_*` 文件，退出 1，311 通过、1 跳过、2 失败。新增 5 项布局/守卫分别覆盖仓内其他世界直接路径、仓外指向仓内的链接、仓外合成文件进入原解析以及旧布局兼容，单独选择均通过。 |
| AC05 | pnpm 11.11.0，使用隔离前端源码和现有依赖执行 `pnpm --dir <isolated-frontend> --config.verify-deps-before-run=false test:modules`，134/134 通过。Python `compileall -q app common scripts tests tests_mysql` 退出 0。只读确认 `tests_mysql/test_energy_sampling_groups_mysql.py` 的公开 `energy-registered-ingest/examples/batch.json` 存在，端口、UUID、显式 ACK 和临时库 guard 保留。核对导航相对路径和 Markdown 标题锚点；正式启动、数据库测试和真实设备验证在各自获批环境另行执行。 |
| AC06 | 按下表登记 54 份 README 和 8 份相关说明。部署操作归集至部署双语 README，含三类模式、工作目录、公开 env、生产前端与日志准备、明确初始化、保卷停止、回退与排障。根 README、CODE_INDEX、docs 双语索引及多项目项目指南核对当前路径。多项目指南 §13 保留历史命令和时点链接，§21 保留各小节锚点并将操作导向部署说明。根长期契约旧路径示例及跨仓历史材料在本任务允许面外。 |
| AC07 | 双语 PW PLAN 和任务目录上有 21 条冻结条目，另列本任务 r2。恢复或保留对应 Revision、状态、下一 gate 和实际角色文档链接；待产生的角色文档为文字状态。根 PLAN/目录移出 20 条原重复汇总并保留各自 PW 导航，ARCH-DOC-002 原无汇总，按真实 r1 草案加入 PW。使用相对路径集合和逐文件 SHA-256 比较 21 个旧 bundle，含证据和候选补丁，全部一致。跨界、已验收、撤回的独立记录依原归属。 |
| AC08 | 两份指南各 232 行，排除 Markdown 链接目的地后与迁移前正文逐字一致。原址均导向新正文，双语、新旧索引、JS 前端和字段设置链接解析成功。流程讨论、采集、设备状态正文留根，保留 `#registered-write-sources` 与 `#写入登记来源`；SMA 仍可经原指南入口到达现行正文。 |

AC04 的两项限制保留原证据：

1. `test_acquisition_consumption_contract.py::test_single_forward_successor` 期望唯一全库 head 为 `9e0c5d41b7a2`，现有迁移树 head 是 `63ee9a7124d0`。后者的迁移已在基线 HEAD。取基线 HEAD 的同一未改测试文件在隔离候选复跑，重现相同断言失败。修改历史断言超出本任务的路径范围。
2. `test_plc_facts_v2.py::test_business_runner_accepts_only_guarded_previous_and_successor` 的历史 BE-012 guard 要求临时目录在 `/private/tmp` 下，而当前项目契约统一把任务临时测试数据放在 `.local/ARCH-PW-001/`。guard 在建立数据库连接前拒绝临时目录。本任务保留这个历史 guard。

## 逐份文档记录

下表路径相对 `platform-world/`。pair 均指 `README.md` 及 `README.zh-CN.md` 两份，结果以改前内容和最终工作树比较。历史验证 README 只读。

| 结果 | 文件 |
| --- | --- |
| 已调整 | PW 根 README pair |
| 已调整 | `deployment/` README pair |
| 已调整 | `docs/` README pair |
| 已调整 | `plans/` README pair |
| 已调整 | `backend-python/` README pair |
| 已调整 | `backend-python/app/` README pair |
| 已调整 | `backend-python/app/energy/` README pair |
| 已调整 | `backend-python/app/equipment/` README pair |
| 已调整 | `backend-python/app/equipment_observation/` README pair |
| 已调整 | `backend-python/app/maintenance/` README pair |
| 已调整 | `backend-python/app/monitor/` README pair |
| 已调整 | `backend-python/app/plc_facts/` README pair |
| 已调整 | `backend-python/app/auxiliary/plans/` README pair |
| 已调整 | `backend-python/app/equipment/plans/` README pair |
| 已调整 | `backend-python/scripts/business_time_adoption/` README pair |
| 已调整 | `backend-python/scripts/energy_price_retirement/` README pair |
| 已调整 | `backend-python/scripts/plc_facts_maintenance/` README pair |
| 已调整 | `backend-csharp/` README pair |
| 已调整 | `backend-csharp/plans/` README pair |
| 已调整 | `frontend-javascript/` README pair |
| 已调整 | `frontend-typescript/` README pair |
| 已调整 | `backend-python/app/MODULE_CONTRACT.md` |
| 已调整 | `backend-python/app/MODULE_CONTRACT.zh-CN.md` |
| 已调整 | `backend-csharp/CODE_INDEX.md` |
| 已调整 | `frontend-javascript/FIELD_SETTINGS_GUIDE.zh-CN.md` |
| 核对有效 | `backend-python/app/aiis_demo/` README pair |
| 核对有效 | `backend-python/app/auxiliary/` README pair |
| 核对有效 | `backend-python/scripts/` README pair |
| 核对有效 | `frontend-javascript/src/app/` README pair |
| 核对有效 | `frontend-javascript/src/styles/` README pair |
| 核对有效 | `backend-python/alembic/README` |
| 核对有效 | `backend-python/BUILD.md` |
| 核对有效 | `backend-python/BUILD.zh-CN.md` |
| 核对有效 | `frontend-javascript/DESIGN.md` |
| 核对有效 | `frontend-javascript/DESIGN.zh-CN.md` |
| 保留时点证据 | `backend-python/tests/historical_observation/README.md` |

## 交接及临时资源

交 fresh-context Verification 按 r2 AC01–AC08 独立复核。正式源码已整合，Compose 只验证配置解析，目标 Docker/Python/MySQL/C# 运行态尚无本次验证证据。本次未启动进程服务、构建镜像、触碰真实环境配置、数据库或设备。

已回收临时资源：无单独保留的运行进程。保留 `.local/ARCH-PW-001/` 内的合成源码、测试环境/离线缓存、解析校对脚本、实施前 C# 与历史 bundle 摘要和验证输出。精确路径供独立对照并保全实施前基线，待独立 Verification 及 Human Owner 验收后由当前协调者回收。历史文件内容和真实配置未复制到报告。

## r2 返工交接 · QA1 F01

2026-12-02，`developer_handoff`。实施范围仍为已批准 r2，正式工作树 HEAD 仍为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。保留 [QA1 F01](checklist.md#f01-模块新增及复制说明使用已移除的目录) 原记录。

- `platform-world/backend-python/app/{README.md,README.zh-CN.md}`：修正从仓库根定位业务模块的创建、复制、目录图、检查和验证命令。复制检查改用真实参考模块名作为可替换变量。验证改为存在的 `test_core_migration_baseline.py`，并注明历史 C2 用例所需的冻结源码路径和原验证入口。
- `platform-world/backend-python/app/aiis_demo/{README.md,README.zh-CN.md}`：修正参考模块复制路径和同级目录约定。
- `platform-world/backend-python/scripts/{README.md,README.zh-CN.md}` 和 `scripts/{business_time_adoption,energy_price_retirement,plc_facts_maintenance}/{README.md,README.zh-CN.md}`（相对 Python 工程）：修正当前工具工作目录，保留历史冻结脚本的输入与约束。
- `platform-world/backend-python/{BUILD.md,BUILD.zh-CN.md}`：说明从仓库根先进入 Python 工程再执行现有打包命令。本轮没有执行打包。
- 用两份文档各自的复制检查命令，在正式仓库根对现存 `aiis_demo` 执行 `rg`，退出序列一致为 `1/0/1`。只命中现行 manifest 名称/导入，无旧业务名占位匹配和旧 mock 路径。三条维护工具在当前后端路径用 `uv run --offline --frozen --no-sync python scripts/<tool>/main.py` 检查裸入口，均退出 0 并显示帮助，未传目标参数。
- 逐一检查 14 份本轮修改文档中的 Markdown 本地链接和 Bash 代码块，链接存在且 `bash -n` 退出 0。冻结 README/BUILD 清单中的旧目录匹配已核实，Compose 服务名与多项目指南的历史示例保留。 `git diff --check` 退出 0。
- 在原锁定隔离环境用 `uv run --offline --frozen --no-sync pytest -m no_db -p no:cacheprovider --basetemp=<task-local> -q -k 'not test_project_business_module_directories_are_absent_in_c2' tests/test_module_structure.py tests/test_module_registry.py tests/test_core_migration_baseline.py` 验证现行命令，退出 0，12 通过、1 未选。包含历史 C2 的首轮退出 1，12 通过、1 失败，原因是未提供 `ARCH_ACQ002_HISTORICAL_BACKEND`。该用例归其显式历史夹具，未修改代码或原证据。先前 AC04 两项限制保留。
- 交 fresh-context Verification 复核 F01、现行命令及双语工作目录。正式源码路径已整合，仍未执行运行态部署、数据库或设备操作。无新运行服务待回收。任务目录 `.local/ARCH-PW-001/` 追加 `rework-doc-tests*.log` 与 `rework-pytest*`，连同先前证据保留至复验及 Owner 最终验收后回收。
