// 实绩依赖正式会话、当前字段和同号计划事务。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Performance;

public static partial class ModuleManifest
{
    internal const string Records = "/api/v1/performances";
    internal const string Integration = "/api/v1/integration/performances";
    internal const string ByNumber = "/by-taskno/{taskNo}";
    internal const string Alias = "/by-task/{taskNo}";
    internal const string Retired = "/{id}/actions/supplement-plan";

    public static ModuleDefinition Define() => new("performance", true, ["user", "task", "plan-workflow"],
        ["GET " + Records, "GET " + Records + ByNumber, "GET " + Records + "/{id}", "POST " + Records + "/upsert",
         "GET " + Integration + ByNumber, "POST " + Integration + "/upsert",
         "GET " + Integration + Alias, "POST " + Records + Retired],
        [typeof(ListEndpoint), typeof(ByNumberEndpoint), typeof(DetailEndpoint), typeof(UpsertEndpoint),
         typeof(IntegrationByNumberEndpoint), typeof(IntegrationUpsertEndpoint), typeof(AliasEndpoint), typeof(RetiredEndpoint)],
        typeof(PerformanceService), typeof(RecordRow));

    public static void AddServices(IServiceCollection services) => services.AddScoped<PerformanceService>();
}
