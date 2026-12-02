Task ID: ARCH-PW-001
Revision: r2
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Handoff: 交协调者回收本任务临时资源
Updated: 2026-12-02 Asia/Shanghai

# ARCH-PW-001 r2 独立验证 QA1

2026-12-02，正式工作树，基线 HEAD 2b4c529。fresh-context Verification 对 r2 developer_handoff 的结论为 **qa_failed**。AC06 有现行操作路径错误，交 Development 返工。

| 标准 | 独立核对及结果 |
| --- | --- |
| AC01 | 按相对文件名、SHA-256 对照实施前快照。backend-csharp 661 文件集合相同，7 份文档有变化。原 backend-dotnet 已移除，frontend-typescript 只有两份 README。 |
| AC02 | 在任务内 QA 子目录用公开 env 示例和合成静态目录重跑三套 docker compose config --quiet，各执行默认及 bootstrap profile，六次退出 0。用 config --no-env-resolution --format json 对照服务、build context、Dockerfile、挂载与环境路径、项目名和卷。database-only 和 dev 各保留 mysql_data，prod 无命名卷。dev bootstrap 保留显式启用与迁移依赖。 |
| AC03 | 核对 Dockerfile 的清单复制与应用 context；git check-ignore 命中后端私有 env、隔离环境、前端 dist 及 C# bin。 |
| AC04 | 使用 Development 的隔离源码及锁定环境，核对所运行的项目 Python 源码与正式树字节。以 venv/bin/python -m pytest -m no_db -p no:cacheprovider --basetemp=<qa>/pytest -q 和 tasks.md 所列 15 个文件复跑，退出 1，311 passed、1 skipped、2 failed，5 项新增路径测试通过。独立复跑 HEAD 测试副本 test_single_forward_successor 同样失败，旧断言锁定全库 head。另一失败 test_business_runner_accepts_only_guarded_previous_and_successor 的历史 guard 要求 /private/tmp，项目规定的 .local 路径被拒绝。这两项保留限制。 |
| AC05 | 合成源码用 pnpm --config.verify-deps-before-run=false test:modules，134/134 通过。核对 MySQL fixture 文件与端口、UUID、ACK 约束。活动文档命令失败见 AC06。 |
| AC06 | 对冻结 54 份 README 与 8 份说明核对清单；现行 Markdown 本地文件链接解析通过。部署说明给出三套模式、环境准备、工作目录、保卷及故障处理。模块开发说明仍有失效的现行操作。 |
| AC07 | 对照 spec 冻结的 21 条，在 PW 两份 PLAN 与两份目录均找到 21 项。按实施前快照逐文件 SHA-256 核对 21 个旧 bundle，文件集合和内容全部相同。 |
| AC08 | 对 HEAD 原双语指南与迁移正文逐字比较，忽略 Markdown 链接目的地后完全相同。旧入口指向新正文。OBS 两份指南与 HEAD 无差异，两份公开合同的写入登记锚点仍与原标题对应。 |

## F01 模块新增及复制说明使用已移除的目录

platform-world/backend-python/app/README.md 第 89、107、128–130 行及 README.zh-CN.md 第 88、105、126–128 行引导读者在 backend/app 下建模块、复制模块和运行 rg。以仓库根执行 test -d backend/app/energy 退出 1，test -d platform-world/backend-python/app/energy 退出 0。两份文件均列入 r2 第 8 节冻结清单。请 Development 对照实际执行起点修正双语步骤、示例及本文件其他现行路径，并核查冻结范围中的行内路径及代码块。复验应以现存模块替换占位符验证命令能读到目标文件。

正式源码已整合。验证使用本机合成环境，仅运行配置解析及本地测试。目标运行环境、数据库、设备和部署未验证。返工后重新交独立 Verification，Human Owner 最终验收待办。

临时资源保留 .local/ARCH-PW-001/qa/ 的测试日志、pytest 工作目录和 Compose 合成配置，随任务资源在复验及 Owner 验收后回收。无运行服务。

## QA2 · ARCH-PW-001 r2 · 2026-12-02

STD，fresh-context Verification，第二次 developer_handoff。当前 verdict **qa_passed**，F01 已关闭，交 Human Owner 最终验收。

- 正式树 HEAD 为 2b4c529bb2980e8a57655834ea8216c3fcda5173。按 QA1 backend.log 完成时刻检查 platform-world、docs、plans 文件修改时间，除任务角色记录及交接列出的 14 份文档外，未发现更新的项目文件（排除依赖、编译缓存和 bin/obj）。AC01–03、AC07–08 沿用上表 QA1 迁移摘要、Compose 六次配置解析、忽略规则及计划和指南核对结果。AC05 的前端 134/134 与 MySQL fixture 静态核对沿用 QA1。
- AC05–06：逐份解析返工的 7 对文档，所有本地 Markdown 文件目标存在，全部 Bash 块经 bash -n。仓库根逐条执行两种语言的复制检查，aiis_demo 下三条 rg 各返回 1、0、1。正式后端工作目录下使用任务锁定解释器执行三种维护工具的裸 main.py，均返回 0 并输出 usage。打包入口只核对路径。未执行维护写入、打包或部署。
- AC04–06：cmp 核对隔离候选的三个测试文件及 uv.lock 与正式源码一致。任务 venv 运行 python -m pytest -q -p no:cacheprovider -m no_db -k 'not test_project_business_module_directories_are_absent_in_c2' tests/test_module_structure.py tests/test_module_registry.py tests/test_core_migration_baseline.py，使用任务内 basetemp，退出 0，12 passed、1 deselected。历史 C2 独立用例依赖 ARCH_ACQ002_HISTORICAL_BACKEND 与原冻结源，双语指南均指向原验证记录，本次未执行该历史 gate。
- AC04 保留 QA1 实测 311 passed、1 skipped、2 failed。独立复读 QA1 backend.log 确认历史唯一 head 断言期望 9e0c5d41b7a2、实际 63ee9a7124d0；另一 guard 实际拒绝 .local 临时路径，要求 /private/tmp。HEAD 副本复现记录见 QA1。这两项限制未被计作测试通过。五项本次路径回归已通过。
- 正式源码已整合。目标 Docker、数据库及设备运行态未验证。QA2 无运行服务，未回收资源。保留 .local/ARCH-PW-001/（含 qa/qa2 与 qa/qa2-final），供 Owner 核对原始测试与迁移证据，验收后由协调者回收。

## Human Owner 最终验收 · 2026-12-02

Human Owner 在已说明验收后回收任务资源的上下文中指示「收尾 **`ARCH-PW-001 r2`**」。据此登记本 Revision 已复验范围为 `owner_accepted`。QA1、QA2 的原判定、AC04 历史失败、C2 夹具要求及运行态验证边界均见上文。关键命令、结果、失败原因及环境限制已持久化于本文件，交协调者回收 `.local/ARCH-PW-001/`。
