# 排班管理

[English](README.md) · [公有 API](../../../../contracts/published/http-api/scheduling-v1/README.zh-CN.md)

排班模块通过 Registry 注册。私有路由在 `/api/v1/scheduling`，用户授权分为 `scheduling.read`、`scheduling.write` 和 `scheduling.config`。授权管理依赖现有平台角色配置。旧 `auxiliary` 权限不会自动获得新权限。排班数据约束来自数据库和领域服务，日常读写与全库 Alembic revision 解耦。

## 显式采用

在项目数据库维护窗口核对目标、备份和迁移路径。排班迁移新增六张排班表与默认 `workContent` 字段。正式启用前复核免凭据公有 API 的网络可达范围，再显式设置 `SCHEDULING_ADOPTED=true` 并启用前端排班管理。由有权限的用户发布适用日期的版次。

## 旧排班退役

旧接口返回 HTTP 404。旧书签按既有权限进入新排班看板。后继迁移 `d8d7570f46c3` 删除旧三表。执行迁移需在线核对目标并提供 `-x scheduling_retire_target=SCHEMA:UUID`。删除非空旧表还需获准后传入 `-x scheduling_retire_rows=delete`。迁移前校验备份、排空旧写入并检查依赖。

有需保留的旧数据时，在退役迁移前按 `uv run python -m scripts.scheduling_migration.main --help` 执行只读盘点和获准的回填。旧表已退役时程序返回明确错误。恢复旧记录需另行批准并使用已验证备份。
