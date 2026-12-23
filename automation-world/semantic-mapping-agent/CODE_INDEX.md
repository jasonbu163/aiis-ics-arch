# SMA code index

[简体中文](CODE_INDEX.zh-CN.md) · [Development guide](DEVELOPMENT_GUIDE.md) · [README](README.md)

## UI and IPC

| Entry | Responsibility |
| --- | --- |
| [src/App.vue](src/App.vue) · [src/app/README.md](src/app/README.md) | Workspace assembly and configuration ownership. |
| [src/app/http-mapping/components/FactSourcesPage.vue](src/app/http-mapping/components/FactSourcesPage.vue) · [src/app/http-mapping/components/SourcePointEditor.vue](src/app/http-mapping/components/SourcePointEditor.vue) | GET tests, catalog matching, source and point edits. |
| [src/app/http-mapping/types.ts](src/app/http-mapping/types.ts) · [src/app/http-mapping/sourceDraft.ts](src/app/http-mapping/sourceDraft.ts) | Binding types and draft serialization. |
| [src/app/http-mapping/components/TargetApisPage.vue](src/app/http-mapping/components/TargetApisPage.vue) · [src/app/http-mapping/components/ValueRulesPage.vue](src/app/http-mapping/components/ValueRulesPage.vue) | POST parameters and value checks. |
| [src/app/http-mapping/components/MappingsPage.vue](src/app/http-mapping/components/MappingsPage.vue) · [src/app/http-mapping/components/PostPreviewDialog.vue](src/app/http-mapping/components/PostPreviewDialog.vue) | Bindings and frozen preview confirmation. |
| [src/app/http-mapping/components/RuntimePage.vue](src/app/http-mapping/components/RuntimePage.vue) · [src/app/http-mapping/components/FactPointsPage.vue](src/app/http-mapping/components/FactPointsPage.vue) | Independent collection and reporting controls, committed values. |
| [src/app/http-mapping/api/index.ts](src/app/http-mapping/api/index.ts) · [src-tauri/src/app.rs](src-tauri/src/app.rs) · [src-tauri/src/commands/http_mapping.rs](src-tauri/src/commands/http_mapping.rs) | Frontend calls, native registration and command handlers. |

## Native data path

| Entry | Responsibility |
| --- | --- |
| [src-tauri/src/contracts/http_mapping.rs](src-tauri/src/contracts/http_mapping.rs) · [src-tauri/src/domain/http_mapping/mod.rs](src-tauri/src/domain/http_mapping/mod.rs) | Source types, binding validation, history and extraction. |
| [src-tauri/src/domain/http_mapping/catalog.rs](src-tauri/src/domain/http_mapping/catalog.rs) | Single-PLC v1 file validation and choices. |
| [src-tauri/src/domain/http_mapping/evaluate.rs](src-tauri/src/domain/http_mapping/evaluate.rs) | Evaluate mapped values and assemble the request. |
| [src-tauri/src/services/http_mapping.rs](src-tauri/src/services/http_mapping.rs) · [src-tauri/src/services/http_scheduler.rs](src-tauri/src/services/http_scheduler.rs) | Snapshots, preview tokens and bounded queues. |
| [src-tauri/src/infrastructure/http_mapping.rs](src-tauri/src/infrastructure/http_mapping.rs) · [src-tauri/src/infrastructure/config_store/mod.rs](src-tauri/src/infrastructure/config_store/mod.rs) | HTTP transport and SQLite configuration/snapshot storage. |

## Configuration and tests

| Entry | Responsibility |
| --- | --- |
| [src/app/configuration-management/components/ConfigurationManagementPanel.vue](src/app/configuration-management/components/ConfigurationManagementPanel.vue) · [src/app/configuration-management/utils/configurationFiles.ts](src/app/configuration-management/utils/configurationFiles.ts) | Backup selection, package fields, redaction and JSON/XLSX parsing. |
| [src-tauri/src/services/local_configuration/mod.rs](src-tauri/src/services/local_configuration/mod.rs) · [src-tauri/src/domain/local_configuration/merge.rs](src-tauri/src/domain/local_configuration/merge.rs) | Revision checks, import preview and point replacement. |
| [tests/http-mapping.test.mjs](tests/http-mapping.test.mjs) · [tests/configuration-exchange.test.mjs](tests/configuration-exchange.test.mjs) | UI mapping and portable file round trips. |
| [src-tauri/src/services/http_mapping/acceptance_tests.rs](src-tauri/src/services/http_mapping/acceptance_tests.rs) · [src-tauri/src/services/http_mapping/fixture.rs](src-tauri/src/services/http_mapping/fixture.rs) | Synthetic transport, preview and snapshot regression. |
| [src-tauri/tests/local_configuration_tests.rs](src-tauri/tests/local_configuration_tests.rs) | SQLite revisions, rollback and reopening. |
