# SMA 代码索引

[English](CODE_INDEX.md) · [开发指南](DEVELOPMENT_GUIDE.zh-CN.md) · [工程说明](README.zh-CN.md)

## 界面与 IPC

| 入口 | 职责 |
| --- | --- |
| [src/App.vue](src/App.vue) · [src/app/README.zh-CN.md](src/app/README.zh-CN.md) | 工作区装配与配置归属。 |
| [src/app/http-mapping/components/FactSourcesPage.vue](src/app/http-mapping/components/FactSourcesPage.vue) · [src/app/http-mapping/components/SourcePointEditor.vue](src/app/http-mapping/components/SourcePointEditor.vue) | GET 测试、点表匹配、来源与点位编辑。 |
| [src/app/http-mapping/types.ts](src/app/http-mapping/types.ts) · [src/app/http-mapping/sourceDraft.ts](src/app/http-mapping/sourceDraft.ts) | 绑定类型与草稿序列化。 |
| [src/app/http-mapping/components/TargetApisPage.vue](src/app/http-mapping/components/TargetApisPage.vue) · [src/app/http-mapping/components/ValueRulesPage.vue](src/app/http-mapping/components/ValueRulesPage.vue) | POST 参数与值校验。 |
| [src/app/http-mapping/components/MappingsPage.vue](src/app/http-mapping/components/MappingsPage.vue) · [src/app/http-mapping/components/PostPreviewDialog.vue](src/app/http-mapping/components/PostPreviewDialog.vue) | 映射绑定与冻结预览确认。 |
| [src/app/http-mapping/components/RuntimePage.vue](src/app/http-mapping/components/RuntimePage.vue) · [src/app/http-mapping/components/FactPointsPage.vue](src/app/http-mapping/components/FactPointsPage.vue) | 独立采集与上报控制、已提交点值。 |
| [src/app/http-mapping/api/index.ts](src/app/http-mapping/api/index.ts) · [src-tauri/src/app.rs](src-tauri/src/app.rs) · [src-tauri/src/commands/http_mapping.rs](src-tauri/src/commands/http_mapping.rs) | 前端调用、原生注册与命令入口。 |

## 原生数据链路

| 入口 | 职责 |
| --- | --- |
| [src-tauri/src/contracts/http_mapping.rs](src-tauri/src/contracts/http_mapping.rs) · [src-tauri/src/domain/http_mapping/mod.rs](src-tauri/src/domain/http_mapping/mod.rs) | 来源类型、绑定校验、历史详情与取值。 |
| [src-tauri/src/domain/http_mapping/catalog.rs](src-tauri/src/domain/http_mapping/catalog.rs) | 单 PLC v1 点表校验与候选。 |
| [src-tauri/src/domain/http_mapping/evaluate.rs](src-tauri/src/domain/http_mapping/evaluate.rs) | 映射求值与请求组装。 |
| [src-tauri/src/services/http_mapping.rs](src-tauri/src/services/http_mapping.rs) · [src-tauri/src/services/http_scheduler.rs](src-tauri/src/services/http_scheduler.rs) | 快照、预览令牌与有界队列。 |
| [src-tauri/src/infrastructure/http_mapping.rs](src-tauri/src/infrastructure/http_mapping.rs) · [src-tauri/src/infrastructure/config_store/mod.rs](src-tauri/src/infrastructure/config_store/mod.rs) | HTTP 传输与 SQLite 配置、快照存储。 |

## 配置与测试

| 入口 | 职责 |
| --- | --- |
| [src/app/configuration-management/components/ConfigurationManagementPanel.vue](src/app/configuration-management/components/ConfigurationManagementPanel.vue) · [src/app/configuration-management/utils/configurationFiles.ts](src/app/configuration-management/utils/configurationFiles.ts) | 备份选择、配置包字段、脱敏及 JSON/XLSX 解析。 |
| [src-tauri/src/services/local_configuration/mod.rs](src-tauri/src/services/local_configuration/mod.rs) · [src-tauri/src/domain/local_configuration/merge.rs](src-tauri/src/domain/local_configuration/merge.rs) | 修订校验、导入预览及点位替换。 |
| [tests/http-mapping.test.mjs](tests/http-mapping.test.mjs) · [tests/configuration-exchange.test.mjs](tests/configuration-exchange.test.mjs) | 前端映射与便携文件往返。 |
| [src-tauri/src/services/http_mapping/acceptance_tests.rs](src-tauri/src/services/http_mapping/acceptance_tests.rs) · [src-tauri/src/services/http_mapping/fixture.rs](src-tauri/src/services/http_mapping/fixture.rs) | 合成传输、预览和快照回归。 |
| [src-tauri/tests/local_configuration_tests.rs](src-tauri/tests/local_configuration_tests.rs) | SQLite 修订、回滚与重开。 |
