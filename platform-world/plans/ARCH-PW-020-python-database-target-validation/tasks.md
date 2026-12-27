Task ID: ARCH-PW-020
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，复核 r2 正式工作树及下列差异
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 日常数据库目标配置简化
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018

# Python 主连接与模块目标校验简化

按 [r2 §5–8](spec.md#r2-review) 与 §9 批准记录，仅改开发浏览入口和必要的身份核验。先隔离启动与读写路径，再以合成配置自检 AC01–03。

## Developer handoff

正式工作树基于 `4984dad28eb55418d1dd8ad8ee46803b5c005377`，未提交。除本记录外，以下均相对 `platform-world/backend-python/`。

- `run.py` 由启动进程与重载子进程分别确认源码回环、非冻结、非 Docker /app、非测试 MySQL 后，用开发工厂向 HTTP scope 写入主库名。保留 main:app 的原组合和严格默认。
- `app/equipment_observation/` 的 `profile.py`、`api/routes.py`、`services/energy_meters.py`、`services/guard.py`、`services/registered_ingest.py` 分离未缓存的展示配置。仅批准展示路径可无绑定，显式档案仍优先。登记上报每次事务尝试与可写指标发现核身份，保留原准入和事务。空占位不再有效。
- `app/plc_facts/` 的 `v2_config.py`、`api/v2.py`、`crud/sync_v2_maintenance.py` 为五个浏览入口传递独立类型，保留操作结构、时钟和版本检查。短格式仅运行环境可用，维护加载默认仍为四字段，target_now 及其 revision 锁未改。
- `tests/test_pw_path_migration.py` 增加无库用例。`tests/test_equipment_observation_r10_flow.py` 的既有 SQLite 夹具同步模拟新增身份检查，移除故意无效的 UUID。该夹具只编译，未运行数据库测试。
- `README.md`、`README.zh-CN.md` 只调整对应配置段落。原工作树已含他人改动，复核本次增量以 `.local/ARCH-PW-020/dev/before` 为准。

## DEV self-check

执行目录为后端。令 `L=../../.local/ARCH-PW-020/dev`。隔离区只复制公开 Python 源码及上述交付文件，使用已有 .venv Python 3.13、清空环境的合成参数、无真实 .env、无 conftest 或自动插件。

1. `bash "$L/check.sh"` 退出 0。脚本将交付文件同步至 isolated 后，以 `python -B -m pytest -q --noconftest -c /dev/null -p no:cacheprovider -o markers=no_db tests/test_pw_path_migration.py -k 'inline_target or local_display or explicit_binding'` 执行，4 passed、5 deselected。
   - AC01 模拟入口及请求、两组设备选项与角色空结果、能耗表计及 PLC 读取检查。覆盖缺范围、禁用、错库与默认严格分支。
   - AC02 同进程先浏览，再核缺身份、错 UUID、同实例错库与正确绑定后的来源拒绝或结构检查。维护不能使用展示类型或两字段绑定。
   - AC03 旧四字段、重复键、坏档案、档案优先与不降级。静态核对管理、外部接口、证据、能力、消费及维护调用未路由到展示分支。
2. `git diff --check -- $(cat "$L/files")` 退出 0。通过 `python3 -` 对清单逐文件执行 `compile(..., 'exec')`（11 个 Python 文件）、正式与隔离字节比对、前后 Markdown 链接列表比对（两份各 51 个链接不变），退出 0。任务链接指向同目录 spec 的 r2-review。
3. `cat $(cat "$L/files") | shasum -a 256` 按清单顺序为 `7a69948c961ee0aa6c4abd970ca2cbcab0eb2d2765340c3dbed5efde6e40dd70`。按前后文本生成的 dev.patch SHA-256 为 `9890fde7cd5fd0e232ce35affc4d9be84872d8e8e8875087338cfc88dd689cb3`。交付清单含 13 个文件，不含本记录。

## 限制和资源

仅验证离线源码。未启动服务、设备、Docker 或数据库，未访问真实配置、网络或 C#，未运行全套或实机联调。目标环境未切换，需按实际配置重启后才生效。纯观测展示按规格不查询实例，只能核对显式库名与主库配置，不能确认在线 UUID。无独立绑定时无法防止同名换实例和主连接误配。切换及回退依 README 核准身份、恢复四字段与范围。

未回收临时资源。`.local/ARCH-PW-020/dev/` 保留本次清单、前态、增量、隔离副本、合成测试脚本和临时目录供独立复核，待 Owner 验收且证据留存后由主会话定向清理。未创建其他服务或数据资源。
