# Maintenance records

[中文](README.zh-CN.md) · [Integration contract](../../../../contracts/published/http-api/maintenance-records-v1/README.md)

Maintenance owns stop records, fault logs and maintenance logs. Each type stores and validates its own custom fields. Maintenance logs retain their existing maintenance item relationship. The StopRecord model has a single mapping, exported through the maintenance manifest. Old imports through the auxiliary model package identify the same class.

The private stop route keeps `/stop-records` and the `auxiliary` permission. Disable maintenance to remove its stop, fault and maintenance routes. Shift routes remain under auxiliary. Private record lists include the enabled `fieldDefinitions` so the authorized page can render fields. Admin configuration uses `/maintenance/field-configs`.

Set private `MAINTENANCE_MACHINE_GRANTS` for scoped machine reads and creates. The default empty object enables no machine access. Source is assigned at creation and preserved by updates. The additive revision `63ee9a7124d0` preserves existing records and their time representations. Actual database and service adoption require a separately approved target.
