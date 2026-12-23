// 质量模块固定注册，兼容路径复用正式端点处理逻辑。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.Quality;

public sealed class QualityConfig : QualityEndpoint
{
    protected override int Operation => 165;
    public override void Configure()
    {
        Get("/api/v1/quality/field-config");

        Options(o => o.WithName("quality_config_api_v1_quality_field_config_get").WithTags("Quality - Fields"));
    }
}

public sealed class QualityConfigSave : QualityEndpoint
{
    protected override int Operation => 166;
    public override void Configure()
    {
        Put("/api/v1/quality/field-config");

        Options(o => o.WithName("quality_config_save_api_v1_quality_field_config_put").WithTags("Quality - Fields"));
    }
}

public sealed class IntegratedQualityConfig : QualityEndpoint
{
    protected override int Operation => 167;
    public override void Configure()
    {
        Get("/api/v1/integration/quality/field-config");
        AllowAnonymous();
        Options(o => o.WithName("integrated_quality_config_api_v1_integration_quality_field_config_get").WithTags("Quality - Fields - Integration"));
    }
}

public sealed class QualityPage : QualityEndpoint
{
    protected override int Operation => 168;
    public override void Configure()
    {
        Get("/api/v1/quality/results");

        Options(o => o.WithName("quality_page_api_v1_quality_results_get").WithTags("Quality - Results"));
    }
}

public sealed class QualityByTask : QualityEndpoint
{
    protected override int Operation => 169;
    public override void Configure()
    {
        Get("/api/v1/quality/results/by-taskno/{taskNo}");

        Options(o => o.WithName("quality_by_task_api_v1_quality_results_by_task__taskNo__get").WithTags("Quality - Results"));
    }
}

public sealed class LegacyQualityByTask : QualityEndpoint
{
    protected override int Operation => 169;
    public override void Configure()
    {
        Get("/api/v1/quality/results/by-task/{taskNo}");

        Options(o => o.ExcludeFromDescription());
    }
}

public sealed class QualityCreate : QualityEndpoint
{
    protected override int Operation => 170;
    public override void Configure()
    {
        Post("/api/v1/quality/results");

        Options(o => o.WithName("quality_create_api_v1_quality_results_post").WithTags("Quality - Results"));
    }
}

public sealed class QualityEdit : QualityEndpoint
{
    protected override int Operation => 171;
    public override void Configure()
    {
        Post("/api/v1/quality/results/upsert");

        Options(o => o.WithName("quality_edit_api_v1_quality_results_upsert_post").WithTags("Quality - Results"));
    }
}

public sealed class IntegratedQualityPage : QualityEndpoint
{
    protected override int Operation => 172;
    public override void Configure()
    {
        Get("/api/v1/integration/quality/results");
        AllowAnonymous();
        Options(o => o.WithName("integrated_quality_page_api_v1_integration_quality_get").WithTags("Quality - Results - Integration"));
    }
}

public sealed class LegacyIntegratedQualityPage : QualityEndpoint
{
    protected override int Operation => 172;
    public override void Configure()
    {
        Get("/api/v1/integration/quality");
        AllowAnonymous();
        Options(o => o.ExcludeFromDescription());
    }
}

public sealed class IntegratedQualityByTask : QualityEndpoint
{
    protected override int Operation => 173;
    public override void Configure()
    {
        Get("/api/v1/integration/quality/results/by-taskno/{taskNo}");
        AllowAnonymous();
        Options(o => o.WithName("integrated_quality_by_task_api_v1_integration_quality_by_task__taskNo__get").WithTags("Quality - Results - Integration"));
    }
}

public sealed class LegacyIntegratedQualityByTask : QualityEndpoint
{
    protected override int Operation => 173;
    public override void Configure()
    {
        Get("/api/v1/integration/quality/by-task/{taskNo}");
        AllowAnonymous();
        Options(o => o.ExcludeFromDescription());
    }
}

public sealed class IntegratedQualityUpsert : QualityEndpoint
{
    protected override int Operation => 174;
    public override void Configure()
    {
        Post("/api/v1/integration/quality/results/upsert");
        AllowAnonymous();
        Options(o => o.WithName("integrated_quality_upsert_api_v1_integration_quality_upsert_post").WithTags("Quality - Results - Integration"));
    }
}

public sealed class LegacyIntegratedQualityUpsert : QualityEndpoint
{
    protected override int Operation => 174;
    public override void Configure()
    {
        Post("/api/v1/integration/quality/upsert");
        AllowAnonymous();
        Options(o => o.ExcludeFromDescription());
    }
}

public sealed class GetSpcData : SpcEndpoint
{
    protected override bool Stats => false;
    public override void Configure()
    {
        Get("/api/v1/quality/spc/data");

        Options(o => o.WithName("get_spc_data_api_v1_quality_spc_data_get").WithTags("Quality - SPC"));
    }
}

public sealed class GetSpcStats : SpcEndpoint
{
    protected override bool Stats => true;
    public override void Configure()
    {
        Get("/api/v1/quality/spc/stats");

        Options(o => o.WithName("get_spc_stats_api_v1_quality_spc_stats_get").WithTags("Quality - SPC"));
    }
}

public static class ModuleManifest
{
    public static ModuleDefinition Define() => new("quality", true, ["user"],
        ["GET /api/v1/quality/field-config",
"PUT /api/v1/quality/field-config",
"GET /api/v1/integration/quality/field-config",
"GET /api/v1/quality/results",
"GET /api/v1/quality/results/by-taskno/{taskNo}",
"GET /api/v1/quality/results/by-task/{taskNo}",
"POST /api/v1/quality/results",
"POST /api/v1/quality/results/upsert",
"GET /api/v1/integration/quality/results",
"GET /api/v1/integration/quality",
"GET /api/v1/integration/quality/results/by-taskno/{taskNo}",
"GET /api/v1/integration/quality/by-task/{taskNo}",
"POST /api/v1/integration/quality/results/upsert",
"POST /api/v1/integration/quality/upsert",
"GET /api/v1/quality/spc/data",
"GET /api/v1/quality/spc/stats"],
        [typeof(QualityConfig),
typeof(QualityConfigSave),
typeof(IntegratedQualityConfig),
typeof(QualityPage),
typeof(QualityByTask),
typeof(LegacyQualityByTask),
typeof(QualityCreate),
typeof(QualityEdit),
typeof(IntegratedQualityPage),
typeof(LegacyIntegratedQualityPage),
typeof(IntegratedQualityByTask),
typeof(LegacyIntegratedQualityByTask),
typeof(IntegratedQualityUpsert),
typeof(LegacyIntegratedQualityUpsert),
typeof(GetSpcData),
typeof(GetSpcStats)], typeof(QualityService), typeof(Measurement));
    public static void AddServices(IServiceCollection services) => services.AddScoped<QualityService>().AddScoped<SpcService>();
    public static void Describe(OpenApiDocument document) => FoundationContract.Apply(document, "Quality");
}
