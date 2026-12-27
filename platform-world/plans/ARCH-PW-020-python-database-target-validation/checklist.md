Task ID: ARCH-PW-020
Revision: r2
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Verification → Human Owner，待 r2 离线范围最终验收
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 日常数据库目标配置简化
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018

## QA1 独立复核

2026-12-27（上海时间），Verification 在 [Development 交接](tasks.md) 后以独立 fresh context 复核[已批准 r2 §5–8](spec.md#r2-review)及 §9 批准记录。AC01–03 在获批离线范围通过，无阻塞或返工项。Human Owner 尚未终验。

正式树 HEAD 为 `4984dad28eb55418d1dd8ad8ee46803b5c005377`。交付已整合，未提交。工作树有先前改动，按交接前态与当前文件重建增量，未将其他任务改动计入本轮。SHA-256 如下。

| 对象 | SHA-256 |
| --- | --- |
| spec.md | `2f5086cd0d42ac175e4e70365b66e16e35b7f49bccd37d3fba9633ab49b15908` |
| tasks.md | `d77432a80365a75a3c2f1bf522e5def3b3852737e06c23b6e72bf42f04ba0270` |
| 13 文件按交接清单顺序拼接 | `7a69948c961ee0aa6c4abd970ca2cbcab0eb2d2765340c3dbed5efde6e40dd70` |
| 重建增量，与 dev.patch 逐字节相同 | `9890fde7cd5fd0e232ce35affc4d9be84872d8e8e8875087338cfc88dd689cb3` |

## 验收证据

- [x] AC01。模拟启动和请求验证回环源码 MySQL 入口传递主库名，非回环、测试、非 MySQL 和仓库 Docker 的 `/app` 入口保持严格。静态复核 `run.py` 和 `main:app`，开发标记由工厂写入 HTTP scope，未更改普通读写或登录。模拟过程监控和设备状态选项返回授权设备，未授权角色的旧设备列表为空。缺范围、模块关闭拒绝。能耗表计、PLC 选项模拟核库名，错库拒绝。静态对照 TS 请求与后端路由，任务、卡片、历史上下文及曲线沿用设备和来源检查，能耗指标、曲线组、最新目标、样本及汇总经 `effective_profile` 核身份和表计范围。PLC 五个浏览入口经 `read_now → read_target_now` 保留版本、时钟、按操作结构及原来源规则。纯观测未新增身份查询。
- [x] AC02。同进程先浏览再调用严格路径，展示结果未进入两个 `get_profile` 缓存。模拟缺身份、错 UUID、同实例错库，观测和能耗未到来源写入，PLC 运行写入校验拒绝。正确身份下观测和能耗仍拒绝未启用来源，PLC 继续调用写入结构检查。静态复核 `registered_ingest.submit` 的每次事务尝试在来源锁及首次写入前比对身份，原幂等、回滚与提交处理保留。可写指标发现、管理、外部集成、PLC 能力、证据、来源及消费均未接入无绑定浏览。维护加载拒绝两字段，维护与运行写入均拒绝展示类型，维护 `target_now` 保留精确 revision 和共享锁。
- [x] AC03。合成环境及临时档案覆盖旧四字段、两字段运行身份、模块档案优先、被覆盖环境损坏、档案缺失或损坏、重复键、空对象、空白及显式错库。不降级或拼接。静态核对原路径和只读挂载限制、双语 README 的入口、风险、重启与回退说明。两份链接列表各 51 项，与前态一致。

## 命令与环境

Darwin arm64，后端项目已有 `.venv` Python 3.13.3。在 `platform-world/backend-python` 设 `L=$PWD/../../.local/ARCH-PW-020/dev`、`P=$PWD/.venv/bin/python`。下列检查均退出 0。

1. `git diff --check -- $(cat "$L/files")`、`cat $(cat "$L/files") | shasum -a 256`、`shasum -a 256 "$L/dev.patch" ../plans/ARCH-PW-020-*/{spec,tasks}.md`。以 `"$P" -B - "$L"` 在内存逐项比对正式与隔离文件，编译 11 个 Python 文件，对照两份 Markdown 链接，并以 `difflib.unified_diff` 从 before 与正式树重建交付增量。
2. 确认 isolated 无环境文件或符号链接，直接复用其副本。在该目录采用交接脚本的 `env -i` 合成参数、隔离 HOME/TMPDIR、禁用插件自动加载，独立执行 `"$P" -B -m pytest -q --noconftest -c /dev/null -p no:cacheprovider -o markers=no_db tests/test_pw_path_migration.py -k 'inline_target or local_display or explicit_binding'`，结果为 `4 passed, 5 deselected in 0.47s`。

## 边界与资源

仅模拟和静态检查，未运行 SQLite 夹具、完整套件、服务、Docker、数据库、设备或网络联调，未访问真实环境配置，未操作 C# 或现有 database-only。未切换目标环境，实际页面及实库效果未验。无独立绑定时不能发现同名换实例或主库配置本身错误。纯观测仅对照显式库名与配置，不核在线 UUID。自动上报须先有有效独立身份，旧空占位不可用。实际采用须核配置并重启。

未回收临时资源。复用 `.local/ARCH-PW-020/dev/` 的前态、清单、增量和隔离副本，pytest 临时档案在其 `tmp/` 下。无新增服务或数据资源。必要证据已记录，待 Human Owner 终验且确认无依赖后由主会话定向清理。
