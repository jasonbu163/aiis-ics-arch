# 后端脚本

[English](README.md)

以下路径以 `platform-world/backend-python/` 为起点。使用项目锁定环境。连接前须核对目标并取得授权，只读访问也适用。写入须另批。生产镜像仅复制 `scripts/maintenance/` 这一组脚本。

| scripts/ 下的入口 | 操作与影响 |
| --- | --- |
| maintenance/ | `main.py --maintenance schema` 在获批空库通过目标和停写校验后可执行 Alembic 迁移。`main.py --maintenance bootstrap-users` 可创建启用的账号，按配置重置密码。先核对获批数据库和开关。 |
| api_smoke/test_api.py | 依次 GET 健康状态、POST 登录、GET 用户列表。使用获准测试账号设置 `AIIS_CORE_BASE_URL`、`AIIS_CORE_SMOKE_USERNAME` 和 `AIIS_CORE_SMOKE_PASSWORD`。登录可能改变服务端状态。 |
| [business_time_adoption/](business_time_adoption/README.zh-CN.md) | 只读检查、规划和核验，生成本地证据，无 apply。当前仅接受 performance，其旧检查与核验导出已不可用。 |
| [energy_price_retirement/](energy_price_retirement/README.zh-CN.md) | basis 和 plan 读库并生成本地证据。apply 删除导入的能源价格，须先验证备份、核对获批计划哈希并停写。 |
| [plc_facts_maintenance/](plc_facts_maintenance/README.zh-CN.md) | cleanup-v2 --plan 只读预演。用 --apply 删除前须具备批准记录与确认人、启用维护并精确确认目标。现版拒绝旧登记导入导出。 |
| scheduling_migration/main.py | 默认只读 MySQL 并新建报告。用 --apply 回填前须停旧写入，核实备份并提供引用，确认 schema:server-uuid，指定新报告路径。 |
