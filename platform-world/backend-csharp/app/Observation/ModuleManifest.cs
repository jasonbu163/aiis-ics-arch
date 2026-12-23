// 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.Observation;

public sealed class DeleteWriteSource : ObservationEndpoint
{
    protected override int Operation => 66;
    public override void Configure()
    {
        Delete("/api/v1/equipment/write-sources/{sourceKey}");

        Options(o=>o.WithName("delete_write_source_api_v1_equipment_write_sources__sourceKey__delete").WithTags("Equipment - Observation"));
    }
}

public sealed class LatestList : ObservationEndpoint
{
    protected override int Operation => 67;
    public override void Configure()
    {
        Get("/api/v1/equipment/admin/latest-snapshots");

        Options(o=>o.WithName("latest_list_api_v1_equipment_admin_latest_snapshots_get").WithTags("Equipment - Observation"));
    }
}

public sealed class LatestListByTaskNo : ObservationEndpoint
{
    protected override int Operation => 68;
    public override void Configure()
    {
        Get("/api/v1/equipment/admin/latest-snapshots/by-taskno/{taskNo}");

        Options(o=>o.WithName("latest_list_api_v1_equipment_admin_latest_snapshots_by_taskno__taskNo__get").WithTags("Equipment - Observation"));
    }
}

public sealed class LatestDetail : ObservationEndpoint
{
    protected override int Operation => 69;
    public override void Configure()
    {
        Get("/api/v1/equipment/admin/latest-snapshots/{record_id}");

        Options(o=>o.WithName("latest_detail_api_v1_equipment_admin_latest_snapshots__record_id__get").WithTags("Equipment - Observation"));
    }
}

public sealed class ListCards : ObservationEndpoint
{
    protected override int Operation => 70;
    public override void Configure()
    {
        Get("/api/v1/equipment/card-configs");

        Options(o=>o.WithName("list_cards_api_v1_equipment_card_configs_get").WithTags("Equipment - Observation"));
    }
}

public sealed class LatestCards : ObservationEndpoint
{
    protected override int Operation => 71;
    public override void Configure()
    {
        Get("/api/v1/equipment/latest-cards");

        Options(o=>o.WithName("latest_cards_api_v1_equipment_latest_cards_get").WithTags("Equipment - Observation"));
    }
}

public sealed class LatestCardsByTaskNo : ObservationEndpoint
{
    protected override int Operation => 72;
    public override void Configure()
    {
        Get("/api/v1/equipment/latest-cards/by-taskno/{taskNo}");

        Options(o=>o.WithName("latest_cards_api_v1_equipment_latest_cards_by_taskno__taskNo__get").WithTags("Equipment - Observation"));
    }
}

public sealed class MetricConfigs : ObservationEndpoint
{
    protected override int Operation => 73;
    public override void Configure()
    {
        Get("/api/v1/equipment/metric-configs");

        Options(o=>o.WithName("metric_configs_api_v1_equipment_metric_configs_get").WithTags("Equipment - Observation"));
    }
}

public sealed class MetricGroups : ObservationEndpoint
{
    protected override int Operation => 74;
    public override void Configure()
    {
        Get("/api/v1/equipment/metric-groups");

        Options(o=>o.WithName("metric_groups_api_v1_equipment_metric_groups_get").WithTags("Equipment - Observation"));
    }
}

public sealed class ListBindings : ObservationEndpoint
{
    protected override int Operation => 75;
    public override void Configure()
    {
        Get("/api/v1/equipment/metric-slot-bindings");

        Options(o=>o.WithName("list_bindings_api_v1_equipment_metric_slot_bindings_get").WithTags("Equipment - Observation"));
    }
}

public sealed class ObservationListColumns : ObservationEndpoint
{
    protected override int Operation => 76;
    public override void Configure()
    {
        Get("/api/v1/equipment/observation-list-columns");

        Options(o=>o.WithName("observation_list_columns_api_v1_equipment_observation_list_columns_get").WithTags("Equipment - Observation"));
    }
}

public sealed class EquipmentOptions : ObservationEndpoint
{
    protected override int Operation => 77;
    public override void Configure()
    {
        Get("/api/v1/equipment/observation-options");

        Options(o=>o.WithName("equipment_options_api_v1_equipment_observation_options_get").WithTags("Equipment - Observation"));
    }
}

public sealed class SampledTasks : ObservationEndpoint
{
    protected override int Operation => 78;
    public override void Configure()
    {
        Get("/api/v1/equipment/sampled-tasks");

        Options(o=>o.WithName("sampled_tasks_api_v1_equipment_sampled_tasks_get").WithTags("Equipment - Observation"));
    }
}

public sealed class ListWriteSources : ObservationEndpoint
{
    protected override int Operation => 79;
    public override void Configure()
    {
        Get("/api/v1/equipment/write-sources");

        Options(o=>o.WithName("list_write_sources_api_v1_equipment_write_sources_get").WithTags("Equipment - Observation"));
    }
}

public sealed class EditLatest : ObservationEndpoint
{
    protected override int Operation => 80;
    public override void Configure()
    {
        Patch("/api/v1/equipment/admin/latest-snapshots/{record_id}");

        Options(o=>o.WithName("edit_latest_api_v1_equipment_admin_latest_snapshots__record_id__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class PatchCard : ObservationEndpoint
{
    protected override int Operation => 81;
    public override void Configure()
    {
        Patch("/api/v1/equipment/card-configs/{key}");

        Options(o=>o.WithName("patch_card_api_v1_equipment_card_configs__key__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class PatchMetric : ObservationEndpoint
{
    protected override int Operation => 82;
    public override void Configure()
    {
        Patch("/api/v1/equipment/metric-configs/{metric_key}");

        Options(o=>o.WithName("patch_metric_api_v1_equipment_metric_configs__metric_key__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class PatchMetricGroup : ObservationEndpoint
{
    protected override int Operation => 83;
    public override void Configure()
    {
        Patch("/api/v1/equipment/metric-groups/{key}");

        Options(o=>o.WithName("patch_metric_group_api_v1_equipment_metric_groups__key__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class PatchBinding : ObservationEndpoint
{
    protected override int Operation => 84;
    public override void Configure()
    {
        Patch("/api/v1/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}");

        Options(o=>o.WithName("patch_binding_api_v1_equipment_metric_slot_bindings__target___group_key___slot_no__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class PatchWriteSource : ObservationEndpoint
{
    protected override int Operation => 85;
    public override void Configure()
    {
        Patch("/api/v1/equipment/write-sources/{sourceKey}");

        Options(o=>o.WithName("patch_write_source_api_v1_equipment_write_sources__sourceKey__patch").WithTags("Equipment - Observation"));
    }
}

public sealed class AddCard : ObservationEndpoint
{
    protected override int Operation => 86;
    public override void Configure()
    {
        Post("/api/v1/equipment/card-configs");

        Options(o=>o.WithName("add_card_api_v1_equipment_card_configs_post").WithTags("Equipment - Observation"));
    }
}

public sealed class AddMetric : ObservationEndpoint
{
    protected override int Operation => 87;
    public override void Configure()
    {
        Post("/api/v1/equipment/metric-configs");

        Options(o=>o.WithName("add_metric_api_v1_equipment_metric_configs_post").WithTags("Equipment - Observation"));
    }
}

public sealed class AddMetricGroup : ObservationEndpoint
{
    protected override int Operation => 88;
    public override void Configure()
    {
        Post("/api/v1/equipment/metric-groups");

        Options(o=>o.WithName("add_metric_group_api_v1_equipment_metric_groups_post").WithTags("Equipment - Observation"));
    }
}

public sealed class AddBinding : ObservationEndpoint
{
    protected override int Operation => 89;
    public override void Configure()
    {
        Post("/api/v1/equipment/metric-slot-bindings");

        Options(o=>o.WithName("add_binding_api_v1_equipment_metric_slot_bindings_post").WithTags("Equipment - Observation"));
    }
}

public sealed class AddWriteSource : ObservationEndpoint
{
    protected override int Operation => 90;
    public override void Configure()
    {
        Post("/api/v1/equipment/write-sources");

        Options(o=>o.WithName("add_write_source_api_v1_equipment_write_sources_post").WithTags("Equipment - Observation"));
    }
}

public sealed class HistoryList : ObservationEndpoint
{
    protected override int Operation => 130;
    public override void Configure()
    {
        Get("/api/v1/monitor/admin/history-samples");

        Options(o=>o.WithName("history_list_api_v1_monitor_admin_history_samples_get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryListByTaskNo : ObservationEndpoint
{
    protected override int Operation => 131;
    public override void Configure()
    {
        Get("/api/v1/monitor/admin/history-samples/by-taskno/{taskNo}");

        Options(o=>o.WithName("history_list_api_v1_monitor_admin_history_samples_by_taskno__taskNo__get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryDetail : ObservationEndpoint
{
    protected override int Operation => 132;
    public override void Configure()
    {
        Get("/api/v1/monitor/admin/history-samples/{record_id}");

        Options(o=>o.WithName("history_detail_api_v1_monitor_admin_history_samples__record_id__get").WithTags("Monitor - Observation"));
    }
}

public sealed class ListCurves : ObservationEndpoint
{
    protected override int Operation => 133;
    public override void Configure()
    {
        Get("/api/v1/monitor/curve-configs");

        Options(o=>o.WithName("list_curves_api_v1_monitor_curve_configs_get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryCurves : ObservationEndpoint
{
    protected override int Operation => 134;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-curves");

        Options(o=>o.WithName("history_curves_api_v1_monitor_history_curves_get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryCurvesByTaskNo : ObservationEndpoint
{
    protected override int Operation => 135;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-curves/by-taskno/{taskNo}");

        Options(o=>o.WithName("history_curves_api_v1_monitor_history_curves_by_taskno__taskNo__get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryDefaultContext : ObservationEndpoint
{
    protected override int Operation => 136;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-default-context");

        Options(o=>o.WithName("history_default_context_api_v1_monitor_history_default_context_get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistoryDefaultContextByTaskNo : ObservationEndpoint
{
    protected override int Operation => 137;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-default-context/by-taskno/{taskNo}");

        Options(o=>o.WithName("history_default_context_api_v1_monitor_history_default_context_by_taskno__taskNo__get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistorySamples : ObservationEndpoint
{
    protected override int Operation => 138;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-samples");

        Options(o=>o.WithName("history_samples_api_v1_monitor_history_samples_get").WithTags("Monitor - Observation"));
    }
}

public sealed class HistorySamplesByTaskNo : ObservationEndpoint
{
    protected override int Operation => 139;
    public override void Configure()
    {
        Get("/api/v1/monitor/history-samples/by-taskno/{taskNo}");

        Options(o=>o.WithName("history_samples_api_v1_monitor_history_samples_by_taskno__taskNo__get").WithTags("Monitor - Observation"));
    }
}

public sealed class MonitorOptions : ObservationEndpoint
{
    protected override int Operation => 140;
    public override void Configure()
    {
        Get("/api/v1/monitor/observation-options");

        Options(o=>o.WithName("monitor_options_api_v1_monitor_observation_options_get").WithTags("Monitor - Observation"));
    }
}

public sealed class EditHistory : ObservationEndpoint
{
    protected override int Operation => 141;
    public override void Configure()
    {
        Patch("/api/v1/monitor/admin/history-samples/{record_id}");

        Options(o=>o.WithName("edit_history_api_v1_monitor_admin_history_samples__record_id__patch").WithTags("Monitor - Observation"));
    }
}

public sealed class PatchCurve : ObservationEndpoint
{
    protected override int Operation => 142;
    public override void Configure()
    {
        Patch("/api/v1/monitor/curve-configs/{key}");

        Options(o=>o.WithName("patch_curve_api_v1_monitor_curve_configs__key__patch").WithTags("Monitor - Observation"));
    }
}

public sealed class AddCurve : ObservationEndpoint
{
    protected override int Operation => 143;
    public override void Configure()
    {
        Post("/api/v1/monitor/curve-configs");

        Options(o=>o.WithName("add_curve_api_v1_monitor_curve_configs_post").WithTags("Monitor - Observation"));
    }
}

public sealed class RegisteredObservationDefinitions : ObservationEndpoint
{
    protected override int Operation => 144;
    public override void Configure()
    {
        Get("/api/v1/integration/observations/metric-definitions");
        AllowAnonymous();
        Options(o=>o.WithName("registered_observation_definitions_api_v1_integration_observations_metric_definitions_get").WithTags("Observation - Metrics - Integration"));
    }
}

public sealed class ReadObservation : ObservationEndpoint
{
    protected override int Operation => 145;
    public override void Configure()
    {
        Get("/api/v1/integration/observations/latest");
        AllowAnonymous();
        Options(o=>o.WithName("read_observation_api_v1_integration_observations_latest_get").WithTags("Observation - Samples - Integration"));
    }
}

public sealed class ReadObservationByTaskNo : ObservationEndpoint
{
    protected override int Operation => 146;
    public override void Configure()
    {
        Get("/api/v1/integration/observations/latest/by-taskno/{taskNo}");
        AllowAnonymous();
        Options(o=>o.WithName("read_observation_api_v1_integration_observations_latest_by_taskno__taskNo__get").WithTags("Observation - Samples - Integration"));
    }
}

public sealed class WriteObservation : ObservationEndpoint
{
    protected override int Operation => 147;
    public override void Configure()
    {
        Post("/api/v1/integration/observations");
        AllowAnonymous();
        Options(o=>o.WithName("write_observation_api_v1_integration_observations_post").WithTags("Observation - Samples - Integration"));
    }
}

public static class ModuleManifest
{
    public static ModuleDefinition Define()=>new("observation",true,["user"],
        ["DELETE /api/v1/equipment/write-sources/{sourceKey}",
"GET /api/v1/equipment/admin/latest-snapshots",
"GET /api/v1/equipment/admin/latest-snapshots/by-taskno/{taskNo}",
"GET /api/v1/equipment/admin/latest-snapshots/{record_id}",
"GET /api/v1/equipment/card-configs",
"GET /api/v1/equipment/latest-cards",
"GET /api/v1/equipment/latest-cards/by-taskno/{taskNo}",
"GET /api/v1/equipment/metric-configs",
"GET /api/v1/equipment/metric-groups",
"GET /api/v1/equipment/metric-slot-bindings",
"GET /api/v1/equipment/observation-list-columns",
"GET /api/v1/equipment/observation-options",
"GET /api/v1/equipment/sampled-tasks",
"GET /api/v1/equipment/write-sources",
"PATCH /api/v1/equipment/admin/latest-snapshots/{record_id}",
"PATCH /api/v1/equipment/card-configs/{key}",
"PATCH /api/v1/equipment/metric-configs/{metric_key}",
"PATCH /api/v1/equipment/metric-groups/{key}",
"PATCH /api/v1/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}",
"PATCH /api/v1/equipment/write-sources/{sourceKey}",
"POST /api/v1/equipment/card-configs",
"POST /api/v1/equipment/metric-configs",
"POST /api/v1/equipment/metric-groups",
"POST /api/v1/equipment/metric-slot-bindings",
"POST /api/v1/equipment/write-sources",
"GET /api/v1/monitor/admin/history-samples",
"GET /api/v1/monitor/admin/history-samples/by-taskno/{taskNo}",
"GET /api/v1/monitor/admin/history-samples/{record_id}",
"GET /api/v1/monitor/curve-configs",
"GET /api/v1/monitor/history-curves",
"GET /api/v1/monitor/history-curves/by-taskno/{taskNo}",
"GET /api/v1/monitor/history-default-context",
"GET /api/v1/monitor/history-default-context/by-taskno/{taskNo}",
"GET /api/v1/monitor/history-samples",
"GET /api/v1/monitor/history-samples/by-taskno/{taskNo}",
"GET /api/v1/monitor/observation-options",
"PATCH /api/v1/monitor/admin/history-samples/{record_id}",
"PATCH /api/v1/monitor/curve-configs/{key}",
"POST /api/v1/monitor/curve-configs",
"GET /api/v1/integration/observations/metric-definitions",
"GET /api/v1/integration/observations/latest",
"GET /api/v1/integration/observations/latest/by-taskno/{taskNo}",
"POST /api/v1/integration/observations"],
        [typeof(DeleteWriteSource),
typeof(LatestList),
typeof(LatestListByTaskNo),
typeof(LatestDetail),
typeof(ListCards),
typeof(LatestCards),
typeof(LatestCardsByTaskNo),
typeof(MetricConfigs),
typeof(MetricGroups),
typeof(ListBindings),
typeof(ObservationListColumns),
typeof(EquipmentOptions),
typeof(SampledTasks),
typeof(ListWriteSources),
typeof(EditLatest),
typeof(PatchCard),
typeof(PatchMetric),
typeof(PatchMetricGroup),
typeof(PatchBinding),
typeof(PatchWriteSource),
typeof(AddCard),
typeof(AddMetric),
typeof(AddMetricGroup),
typeof(AddBinding),
typeof(AddWriteSource),
typeof(HistoryList),
typeof(HistoryListByTaskNo),
typeof(HistoryDetail),
typeof(ListCurves),
typeof(HistoryCurves),
typeof(HistoryCurvesByTaskNo),
typeof(HistoryDefaultContext),
typeof(HistoryDefaultContextByTaskNo),
typeof(HistorySamples),
typeof(HistorySamplesByTaskNo),
typeof(MonitorOptions),
typeof(EditHistory),
typeof(PatchCurve),
typeof(AddCurve),
typeof(RegisteredObservationDefinitions),
typeof(ReadObservation),
typeof(ReadObservationByTaskNo),
typeof(WriteObservation)],typeof(ObservationService),typeof(ObservationInput));
    public static void AddServices(IServiceCollection services)=>services.AddScoped<ObservationService>();
    public static void Describe(OpenApiDocument document)=>FoundationContract.Apply(document,"Observation");
}
