// 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.SchemaMaintenance;

public sealed class GetSchemaMaintenanceStatus : SchemaMaintenanceEndpoint
{
    protected override int Operation => 209;
    public override void Configure()
    {
        Get("/api/v1/schema-maintenance/status");

        Options(o=>o.WithName("get_schema_maintenance_status_api_v1_schema_maintenance_status_get").WithTags("Schema Maintenance"));
    }
}

public sealed class InitializeSchemaMaintenance : SchemaMaintenanceEndpoint
{
    protected override int Operation => 210;
    public override void Configure()
    {
        Post("/api/v1/schema-maintenance/initialize");

        Options(o=>o.WithName("initialize_schema_maintenance_api_v1_schema_maintenance_initialize_post").WithTags("Schema Maintenance"));
    }
}

public sealed class UpgradeSchemaMaintenance : SchemaMaintenanceEndpoint
{
    protected override int Operation => 211;
    public override void Configure()
    {
        Post("/api/v1/schema-maintenance/upgrade");

        Options(o=>o.WithName("upgrade_schema_maintenance_api_v1_schema_maintenance_upgrade_post").WithTags("Schema Maintenance"));
    }
}

public static class ModuleManifest
{
    public static ModuleDefinition Define()=>new("schemamaintenance",true,["user"],
        ["GET /api/v1/schema-maintenance/status",
"POST /api/v1/schema-maintenance/initialize",
"POST /api/v1/schema-maintenance/upgrade"],
        [typeof(GetSchemaMaintenanceStatus),
typeof(InitializeSchemaMaintenance),
typeof(UpgradeSchemaMaintenance)],typeof(SchemaMaintenanceService),typeof(SchemaIdentity));
    public static void AddServices(IServiceCollection services)=>services.AddScoped<SchemaMaintenanceService>();
    public static void Describe(OpenApiDocument document)=>FoundationContract.Apply(document,"SchemaMaintenance");
}
