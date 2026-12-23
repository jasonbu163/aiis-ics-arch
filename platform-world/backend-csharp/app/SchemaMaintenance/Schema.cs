// 仅检查已注册表。正式入口遇到缺失表拒绝维护，不提供建表实现或解锁选项。
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.SchemaMaintenance;

public abstract class SchemaMaintenanceEndpoint : FoundationEndpoint
{
    protected abstract int Operation { get; }
    protected override string? Permission => null;
    protected override Task<object> Execute(Account actor,CancellationToken ct) =>
        Resolve<SchemaMaintenanceService>().Run(actor,Operation,ct);
}

internal sealed record SchemaIdentity(string Host,uint Port,string Database)
{
    public string PrimaryDatabase => "mysql";
    public string Dialect => "mysql";
}

internal sealed class SchemaMaintenanceService(SharedContext db,ILogger<SchemaMaintenanceService> log)
{
    // 由 Python 注册表清单生成，随模型合同复核。仅用于显式维护操作。
    internal static readonly string[] Models =
[
  "acq_consumer_deliveries",
  "acq_consumer_operations",
  "acq_consumers",
  "acq_consumption_activation",
  "acq_consumption_events",
  "acq_consumption_streams",
  "acq_plc_facts_history",
  "acq_plc_facts_latest",
  "acq_plc_source_registry",
  "applicants",
  "attendances",
  "control_agent_gate_tokens",
  "daily_production_stats",
  "departments",
  "downtime_records",
  "employees",
  "energy_consumption_main",
  "energy_curve_group_configs",
  "energy_ingest_receipts",
  "energy_meters",
  "energy_metric_configs",
  "energy_price_hour_meta",
  "energy_price_item_hours",
  "energy_price_items",
  "energy_sampling_groups",
  "energy_write_sources",
  "equipment_card_configs",
  "equipment_main",
  "fault_logs",
  "maintenance_field_definitions",
  "maintenance_logs",
  "maintenance_type_definitions",
  "monitor_curve_group_configs",
  "monitor_main",
  "observation_ingest_receipts",
  "observation_metric_configs",
  "observation_metric_groups",
  "observation_metric_slot_bindings",
  "observation_write_sources",
  "performance_main",
  "plan_action_events",
  "plan_dispatch_attempts",
  "plan_main",
  "production_status_records",
  "project_milestones",
  "project_tasks",
  "projection_mapping_audit_events",
  "projection_mapping_bindings",
  "projection_mapping_revisions",
  "projection_mapping_sets",
  "projection_runtime_audit_events",
  "projection_runtime_cursors",
  "projects",
  "quality_defect_records",
  "quality_field_config",
  "quality_grade_stats",
  "quality_inspections",
  "quality_main",
  "quality_spc_measurements",
  "recruitments",
  "scheduling_assignments",
  "scheduling_fields",
  "scheduling_main",
  "scheduling_shifts",
  "scheduling_teams",
  "scheduling_versions",
  "stop_records",
  "sys_dict_items",
  "sys_dicts",
  "task_field_config_state",
  "task_field_config_uses",
  "task_field_config_versions",
  "task_field_definitions",
  "temperature_zone_records",
  "token_blacklist",
  "users"
]    ;

    private async Task<string[]> Tables(CancellationToken ct)
    {
        var rows=await new FoundationStore(db,ct).Rows(
            "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'");
        return rows.Select(x=>(string)x["name"]!).Order(StringComparer.Ordinal).ToArray();
    }

    internal async Task<object> Run(Account actor,int operation,CancellationToken ct)
    {
        if(actor.Role!="admin")throw new FoundationFailure(403,new{detail="权限不足，需要管理员权限"});
        var action=operation switch{209=>"status",210=>"initialize",211=>"upgrade",_=>throw new InvalidOperationException()};
        try
        {
            var connection=await db.Open(ct);
            var settings=new MySqlConnectionStringBuilder(connection.ConnectionString);
            var identity=new SchemaIdentity(settings.Server,settings.Port,connection.Database);
            var before=await Tables(ct);
            var result=await Evaluate(action,identity,before,()=>Tables(ct),RejectMissing);
            var skipped=Models.Intersect(before).Count();
            log.LogInformation("{event} {actor_id} {actor_username} {actor_role} {requested_action} mysql mysql {database_host} {database_port} {database_name} created_count=0 {skipped_count} {warning_count} {warnings} result=success",
                action=="status"?"schema_maintenance_status_checked":$"schema_maintenance_{action}_completed",
                actor.Id,actor.Username,actor.Role,action,identity.Host,identity.Port,identity.Database,skipped,
                skipped>0?1:0,skipped>0?"existing_table_drift_not_checked":"");
            return result;
        }
        catch(Exception ex) when(ex is not OperationCanceledException)
        {
            log.LogError("{event} {actor_id} {actor_username} {actor_role} {requested_action} result=failed",
                $"schema_maintenance_{action}_failed",actor.Id,actor.Username,actor.Role,action);
            throw FoundationFailure.Business(action=="status"?"schema_maintenance_status_failed":"schema_maintenance_action_failed",400);
        }
    }

    internal static string[] RejectMissing(SchemaIdentity identity,string[] missing) =>
        missing.Length==0 ? [] : throw FoundationFailure.Business("schema_maintenance_action_failed",400);

    internal static async Task<FoundationResult> Evaluate(string action,SchemaIdentity databaseIdentity,
        string[] existingTables,Func<Task<string[]>> readAfter,Func<SchemaIdentity,string[],string[]> boundary)
    {
        var modelTables=Models;
        var tableCount=Models.Length;
        var missingTables=Models.Except(existingTables).ToArray();
        var skippedExistingTables=Models.Intersect(existingTables).ToArray();
        string[] warnings=skippedExistingTables.Length==0?[]:["existing_table_drift_not_checked"];
        if(action=="status")
            return new(new {modelTables,existingTables,missingTables,skippedExistingTables,warnings,tableCount,databaseIdentity});
        var createdTables=boundary(databaseIdentity,missingTables);
        var missingTablesAfter=Models.Except(await readAfter()).ToArray();
        if(missingTablesAfter.Length!=0)throw FoundationFailure.Business("schema_maintenance_action_failed",400);
        return new(new {requestedAction=action,createdTables,skippedExistingTables,missingTablesBefore=missingTables,
            missingTablesAfter,warnings,tableCount,databaseIdentity},
            action=="initialize"?"schema maintenance initialized":"schema maintenance upgraded");
    }
}
