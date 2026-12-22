# Data Acquisition Agent code index

This index identifies the DAA catalog-import and catalog-export slices and their related boundaries. The [README](README.md) and [local-store guide](src-tauri/src/infrastructure/local_store/README.md) describe the wider application.

| File | Responsibility |
| --- | --- |
| [plc_catalog.rs](src-tauri/src/domain/plc_catalog.rs) | Strict single-PLC JSON parsing, complete S7 layout checks and catalog source / point binding verification. |
| [catalog_import.rs](src-tauri/src/services/catalog_import.rs) | One-new-PLC planning, source SHA and target / ETag-bound preview and confirmation. |
| [catalog_export.rs service](src-tauri/src/services/catalog_export.rs) | Saved-draft / active-revision PLC previews, source and binding validation, and atomic non-overwriting file export. |
| [local_configuration.rs](src-tauri/src/domain/local_configuration.rs) | Local configuration, manual point provenance, runtime eligibility, group read and upload budgets, and per-point REAL/LREAL reporting precision. |
| [local_configuration.rs service](src-tauri/src/services/local_configuration.rs) | Draft CAS, atomic mixed-type manual entry in a saved DB, and source and catalog identity protection. |
| [plc_layout.rs](src-tauri/src/infrastructure/plc_layout.rs) | Standard source layout and manual point address reservations. |
| [reconcile.rs](src-tauri/src/infrastructure/tia_source/reconcile.rs) | Archived DB/UDT verification and source updates that preserve manual points. |
| [local_db_review.rs](src-tauri/src/services/local_db_review.rs) | DB-wide manual layout review, protected addresses, missing names and atomic draft confirmation. |
| [local_point_naming.rs](src-tauri/src/services/local_point_naming.rs) | Point editor preview and confirmation, including the floating-point reporting setting and catalog edit restrictions. |
| [local_sample.rs](src-tauri/src/domain/local_sample.rs) | Captured sample structure and PLC-type round-trip display for REAL and LREAL. |
| [full_db_tests.rs](src-tauri/src/infrastructure/local_store/full_db_tests.rs) | Synthetic S7 layouts, monotonic deadline, per-point SQLite recovery and capacity checks. |
| [local_scheduler.rs](src-tauri/src/services/local_scheduler.rs) | Collection group scheduling, active contract snapshot, bounded reads and cross-segment decoding. |
| [sample upload store](src-tauri/src/infrastructure/local_store/sample_upload.rs) | Per-contract target and body freezing, source binding, retry, recovery and acknowledgements. |
| [sample_upload.rs](src-tauri/src/domain/sample_upload.rs) | Revision-bound v2/v3 POST body construction with REAL/LREAL formatting and decimal limits from the collection revision, plus receipt validation. |
| [configuration.rs](src-tauri/src/infrastructure/local_store/configuration.rs) | Configuration and archive transactions, historical identity checks and catalog archive verification. |
| [local_acquisition.rs](src-tauri/src/commands/local_acquisition.rs) | Named local Tauri IPC adapters, including batch `daa_add_manual_points` and the single-point compatibility command. |
| [DbReviewDialog.vue](src/app/plc/components/DbReviewDialog.vue) | Paginated address and name differences, verification reference and explicit confirmation. |
| [ManualPointDialog.vue](src/app/plc/components/ManualPointDialog.vue) | Single or mixed-type manual point entry, reserved address display, and row diagnostics. |
| [catalog_export.rs command](src-tauri/src/commands/catalog_export.rs) | Export IPC adapters and native directory selection bound to the preview token. |
| [CatalogImportDialog.vue](src/app/plc/components/CatalogImportDialog.vue) | File selection, complete catalog preview and explicit target confirmation. |
| [CatalogExportDialog.vue](src/app/plc/components/CatalogExportDialog.vue) | Saved-version and PLC selection, export preview, directory confirmation and per-instance results. |
| [useLocalAcquisitionConsole.ts](src/console/composables/useLocalAcquisitionConsole.ts) | Shared draft / preview state, local IPC and unknown-result recovery. |
| [Points and collection groups](src/app/plc/views/points/index.vue) | Manual LREAL form, provenance display, point editing and read-only diagnosis. |
| [catalog_import_tests.rs](src-tauri/src/infrastructure/local_store/catalog_import_tests.rs) | Synthetic SQLite import, CAS, conflict, rollback, activation and editor checks. |
| [catalog_export_tests.rs](src-tauri/src/infrastructure/local_store/catalog_export_tests.rs) | Synthetic SQLite export, conflict, active-version and historical sample / queue isolation checks. |
| [local_delivery_tests.rs](src-tauri/src/services/local_delivery_tests.rs) | Simulated v2/v3 transport and loopback delivery regressions. |
| [plc-catalog-import.test.mjs](tests/plc-catalog-import.test.mjs) | In-memory frontend state and bilingual key checks, without a native app. |
| [plc-catalog-export.test.mjs](tests/plc-catalog-export.test.mjs) | Export-dialog state, directory cancellation and per-instance results with in-memory IPC. |
