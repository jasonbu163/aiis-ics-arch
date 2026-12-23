// 固定路由与业务分组。
namespace AIIS.Backend.app.Maintenance;

public static partial class ModuleManifest
{
    internal static readonly Operation[] Operations =
    [
        new(typeof(DeleteRecordFaultLogsEndpoint), "DELETE", "/api/v1/maintenance/fault-logs/{id}", "Maintenance - Fault Logs", "delete_record_api_v1_maintenance_fault_logs__id__delete", "/api/v1/fault-logs/{id}"),
        new(typeof(ListRecordsFaultLogsEndpoint), "GET", "/api/v1/maintenance/fault-logs", "Maintenance - Fault Logs", "list_records_api_v1_maintenance_fault_logs_get", "/api/v1/fault-logs"),
        new(typeof(GetRecordFaultLogsEndpoint), "GET", "/api/v1/maintenance/fault-logs/{id}", "Maintenance - Fault Logs", "get_record_api_v1_maintenance_fault_logs__id__get", "/api/v1/fault-logs/{id}"),
        new(typeof(CreateRecordFaultLogsEndpoint), "POST", "/api/v1/maintenance/fault-logs", "Maintenance - Fault Logs", "create_record_api_v1_maintenance_fault_logs_post", "/api/v1/fault-logs"),
        new(typeof(UpdateRecordFaultLogsEndpoint), "PUT", "/api/v1/maintenance/fault-logs/{id}", "Maintenance - Fault Logs", "update_record_api_v1_maintenance_fault_logs__id__put", "/api/v1/fault-logs/{id}"),
        new(typeof(ListRecordsFaultLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/fault-logs", "Maintenance - Fault Logs - Integration", "list_records_api_v1_integration_maintenance_fault_logs_get", null),
        new(typeof(ByEquipmentFaultLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/fault-logs/by-equipmentcode/{equipmentCode}", "Maintenance - Fault Logs - Integration", "by_equipment_api_v1_integration_maintenance_fault_logs_by_equipmentcode__equipmentCode__get", null),
        new(typeof(ByLineFaultLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/fault-logs/by-linecode/{lineCode}", "Maintenance - Fault Logs - Integration", "by_line_api_v1_integration_maintenance_fault_logs_by_linecode__lineCode__get", null),
        new(typeof(ByTaskFaultLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/fault-logs/by-taskno/{taskNo}", "Maintenance - Fault Logs - Integration", "by_task_api_v1_integration_maintenance_fault_logs_by_taskno__taskNo__get", null),
        new(typeof(GetRecordFaultLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/fault-logs/{id}", "Maintenance - Fault Logs - Integration", "get_record_api_v1_integration_maintenance_fault_logs__id__get", null),
        new(typeof(CreateRecordFaultLogsIntegrationEndpoint), "POST", "/api/v1/integration/maintenance/fault-logs", "Maintenance - Fault Logs - Integration", "create_record_api_v1_integration_maintenance_fault_logs_post", null),
        new(typeof(FieldConfigsFieldConfigsEndpoint), "GET", "/api/v1/maintenance/field-configs", "Maintenance - Field Configs", "field_configs_api_v1_maintenance_field_configs_get", null),
        new(typeof(SaveFieldConfigsFieldConfigsEndpoint), "PUT", "/api/v1/maintenance/field-configs", "Maintenance - Field Configs", "save_field_configs_api_v1_maintenance_field_configs_put", null),
        new(typeof(PublicFieldConfigsFieldConfigsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/field-configs", "Maintenance - Field Configs - Integration", "public_field_configs_api_v1_integration_maintenance_field_configs_get", null),
        new(typeof(DeleteRecordLogsEndpoint), "DELETE", "/api/v1/maintenance/logs/{id}", "Maintenance - Logs", "delete_record_api_v1_maintenance_logs__id__delete", "/api/v1/maintenance-logs/{id}"),
        new(typeof(ListRecordsLogsEndpoint), "GET", "/api/v1/maintenance/logs", "Maintenance - Logs", "list_records_api_v1_maintenance_logs_get", "/api/v1/maintenance-logs"),
        new(typeof(GetRecordLogsEndpoint), "GET", "/api/v1/maintenance/logs/{id}", "Maintenance - Logs", "get_record_api_v1_maintenance_logs__id__get", "/api/v1/maintenance-logs/{id}"),
        new(typeof(CreateRecordLogsEndpoint), "POST", "/api/v1/maintenance/logs", "Maintenance - Logs", "create_record_api_v1_maintenance_logs_post", "/api/v1/maintenance-logs"),
        new(typeof(UpdateRecordLogsEndpoint), "PUT", "/api/v1/maintenance/logs/{id}", "Maintenance - Logs", "update_record_api_v1_maintenance_logs__id__put", "/api/v1/maintenance-logs/{id}"),
        new(typeof(ListRecordsLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/logs", "Maintenance - Logs - Integration", "list_records_api_v1_integration_maintenance_logs_get", "/api/v1/integration/maintenance/maintenance-logs"),
        new(typeof(ByEquipmentLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}", "Maintenance - Logs - Integration", "by_equipment_api_v1_integration_maintenance_logs_by_equipmentcode__equipmentCode__get", null),
        new(typeof(ByLineLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/logs/by-linecode/{lineCode}", "Maintenance - Logs - Integration", "by_line_api_v1_integration_maintenance_logs_by_linecode__lineCode__get", null),
        new(typeof(ByTaskLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/logs/by-taskno/{taskNo}", "Maintenance - Logs - Integration", "by_task_api_v1_integration_maintenance_logs_by_taskno__taskNo__get", null),
        new(typeof(GetRecordLogsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/logs/{id}", "Maintenance - Logs - Integration", "get_record_api_v1_integration_maintenance_logs__id__get", "/api/v1/integration/maintenance/maintenance-logs/{id}"),
        new(typeof(CreateRecordLogsIntegrationEndpoint), "POST", "/api/v1/integration/maintenance/logs", "Maintenance - Logs - Integration", "create_record_api_v1_integration_maintenance_logs_post", "/api/v1/integration/maintenance/maintenance-logs"),
        new(typeof(DeleteRecordStopRecordsEndpoint), "DELETE", "/api/v1/maintenance/stop-records/{id}", "Maintenance - Stop Records", "delete_record_api_v1_maintenance_stop_records__id__delete", "/api/v1/stop-records/{id}"),
        new(typeof(ListRecordsStopRecordsEndpoint), "GET", "/api/v1/maintenance/stop-records", "Maintenance - Stop Records", "list_records_api_v1_maintenance_stop_records_get", "/api/v1/stop-records"),
        new(typeof(GetRecordStopRecordsEndpoint), "GET", "/api/v1/maintenance/stop-records/{id}", "Maintenance - Stop Records", "get_record_api_v1_maintenance_stop_records__id__get", "/api/v1/stop-records/{id}"),
        new(typeof(CreateRecordStopRecordsEndpoint), "POST", "/api/v1/maintenance/stop-records", "Maintenance - Stop Records", "create_record_api_v1_maintenance_stop_records_post", "/api/v1/stop-records"),
        new(typeof(UpdateRecordStopRecordsEndpoint), "PUT", "/api/v1/maintenance/stop-records/{id}", "Maintenance - Stop Records", "update_record_api_v1_maintenance_stop_records__id__put", "/api/v1/stop-records/{id}"),
        new(typeof(ListRecordsStopRecordsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/stop-records", "Maintenance - Stop Records - Integration", "list_records_api_v1_integration_maintenance_stop_records_get", null),
        new(typeof(ByLineStopRecordsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}", "Maintenance - Stop Records - Integration", "by_line_api_v1_integration_maintenance_stop_records_by_linecode__lineCode__get", null),
        new(typeof(ByTaskStopRecordsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/stop-records/by-taskno/{taskNo}", "Maintenance - Stop Records - Integration", "by_task_api_v1_integration_maintenance_stop_records_by_taskno__taskNo__get", null),
        new(typeof(GetRecordStopRecordsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/stop-records/{id}", "Maintenance - Stop Records - Integration", "get_record_api_v1_integration_maintenance_stop_records__id__get", null),
        new(typeof(CreateRecordStopRecordsIntegrationEndpoint), "POST", "/api/v1/integration/maintenance/stop-records", "Maintenance - Stop Records - Integration", "create_record_api_v1_integration_maintenance_stop_records_post", null),
        new(typeof(TypeConfigsTypeConfigsEndpoint), "GET", "/api/v1/maintenance/type-configs", "Maintenance - Type Configs", "type_configs_api_v1_maintenance_type_configs_get", null),
        new(typeof(CreateTypeConfigTypeConfigsEndpoint), "POST", "/api/v1/maintenance/type-configs", "Maintenance - Type Configs", "create_type_config_api_v1_maintenance_type_configs_post", null),
        new(typeof(UpdateTypeConfigTypeConfigsEndpoint), "PUT", "/api/v1/maintenance/type-configs/{code}", "Maintenance - Type Configs", "update_type_config_api_v1_maintenance_type_configs__code__put", null),
        new(typeof(PublicTypeConfigsTypeConfigsIntegrationEndpoint), "GET", "/api/v1/integration/maintenance/type-configs", "Maintenance - Type Configs - Integration", "public_type_configs_api_v1_integration_maintenance_type_configs_get", null),
    ];
}
public sealed class DeleteRecordFaultLogsEndpoint : RecordEndpoint;
public sealed class ListRecordsFaultLogsEndpoint : RecordEndpoint;
public sealed class GetRecordFaultLogsEndpoint : RecordEndpoint;
public sealed class CreateRecordFaultLogsEndpoint : RecordEndpoint;
public sealed class UpdateRecordFaultLogsEndpoint : RecordEndpoint;
public sealed class ListRecordsFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByEquipmentFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByLineFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByTaskFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class GetRecordFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class CreateRecordFaultLogsIntegrationEndpoint : RecordEndpoint;
public sealed class FieldConfigsFieldConfigsEndpoint : RecordEndpoint;
public sealed class SaveFieldConfigsFieldConfigsEndpoint : RecordEndpoint;
public sealed class PublicFieldConfigsFieldConfigsIntegrationEndpoint : RecordEndpoint;
public sealed class DeleteRecordLogsEndpoint : RecordEndpoint;
public sealed class ListRecordsLogsEndpoint : RecordEndpoint;
public sealed class GetRecordLogsEndpoint : RecordEndpoint;
public sealed class CreateRecordLogsEndpoint : RecordEndpoint;
public sealed class UpdateRecordLogsEndpoint : RecordEndpoint;
public sealed class ListRecordsLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByEquipmentLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByLineLogsIntegrationEndpoint : RecordEndpoint;
public sealed class ByTaskLogsIntegrationEndpoint : RecordEndpoint;
public sealed class GetRecordLogsIntegrationEndpoint : RecordEndpoint;
public sealed class CreateRecordLogsIntegrationEndpoint : RecordEndpoint;
public sealed class DeleteRecordStopRecordsEndpoint : RecordEndpoint;
public sealed class ListRecordsStopRecordsEndpoint : RecordEndpoint;
public sealed class GetRecordStopRecordsEndpoint : RecordEndpoint;
public sealed class CreateRecordStopRecordsEndpoint : RecordEndpoint;
public sealed class UpdateRecordStopRecordsEndpoint : RecordEndpoint;
public sealed class ListRecordsStopRecordsIntegrationEndpoint : RecordEndpoint;
public sealed class ByLineStopRecordsIntegrationEndpoint : RecordEndpoint;
public sealed class ByTaskStopRecordsIntegrationEndpoint : RecordEndpoint;
public sealed class GetRecordStopRecordsIntegrationEndpoint : RecordEndpoint;
public sealed class CreateRecordStopRecordsIntegrationEndpoint : RecordEndpoint;
public sealed class TypeConfigsTypeConfigsEndpoint : RecordEndpoint;
public sealed class CreateTypeConfigTypeConfigsEndpoint : RecordEndpoint;
public sealed class UpdateTypeConfigTypeConfigsEndpoint : RecordEndpoint;
public sealed class PublicTypeConfigsTypeConfigsIntegrationEndpoint : RecordEndpoint;
