// 业务计划只依赖正式认证和任务字段。不装配旧匿名切片。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Plan.Workflow;

public static class ModuleManifest
{
    internal const string Plans = "/api/v1/plans";
    internal const string Integration = "/api/v1/integration/plans";
    internal const string ByNumber = "/by-taskno/{taskNo}";
    internal const string Alias = "/by-task/{taskNo}";
    internal const string ActionPath = "/{id}/actions/{action}";
    internal const string Claim = "/dispatch/claim";
    internal const string Report = "/dispatch/report";

    public static ModuleDefinition Define() => new("plan-workflow", true, ["user", "task"],
        ["GET " + Plans, "GET " + Plans + ByNumber, "GET " + Plans + "/{id}", "POST " + Plans + "/upsert",
         "GET " + Integration, "GET " + Integration + ByNumber, "POST " + Integration + "/upsert",
         "GET " + Integration + Alias, "POST " + Plans + ActionPath, "POST " + Integration + Claim, "POST " + Integration + Report],
        [typeof(PlansEndpoint), typeof(ByNumberEndpoint), typeof(DetailEndpoint), typeof(UpsertEndpoint),
         typeof(IntegrationListEndpoint), typeof(IntegrationByNumberEndpoint), typeof(IntegrationUpsertEndpoint),
         typeof(AliasEndpoint), typeof(RetiredEndpoint)], typeof(WorkflowService), typeof(PlanRow));

    public static void AddServices(IServiceCollection services) => services.AddScoped<WorkflowService>();
}
