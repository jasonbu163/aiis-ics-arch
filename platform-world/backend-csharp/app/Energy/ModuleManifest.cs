// 公开目录只包含正式操作，旧集成入口复用同一处理器。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Energy;

internal sealed record Operation(Type Endpoint,int Number,string Method,string Path,string Tag,string Id,string? Alias=null)
{
    internal bool Public=>Path.Contains("/integration/");
    internal bool Pricing=>Number>=57;
    internal bool StableAuth=>Path.Contains("curve-configs")||Path.EndsWith("/sampling-groups");
}
public static partial class ModuleManifest
{
    public static ModuleDefinition Define()=>new("energy",true,["user","observation"],
        Operations.SelectMany(o=>o.Alias==null ? new[]{o.Method+" "+o.Path}:new[]{o.Method+" "+o.Path,o.Method+" "+o.Alias}).ToArray(),
        Operations.Select(o=>o.Endpoint).ToArray(),typeof(EnergyService),typeof(EnergyStore));
    public static void AddServices(IServiceCollection services)=>services.AddScoped<EnergyService>();
    internal static readonly Operation[] Operations=
    [
        new(typeof(DeleteEnergyWriteSourcesSourcekeyEndpoint), 22, "DELETE", "/api/v1/energy/write-sources/{sourceKey}", "Energy - Configuration", "delete_energy_write_source_api_v1_energy_write_sources__sourceKey__delete"),
        new(typeof(GetEnergyCurveConfigsEndpoint), 23, "GET", "/api/v1/energy/curve-configs", "Energy - Configuration", "list_energy_curve_groups_api_v1_energy_curve_configs_get"),
        new(typeof(GetEnergyCurveConfigsV2Endpoint), 24, "GET", "/api/v1/energy/curve-configs-v2", "Energy - Configuration", "list_energy_curve_groups_v2_api_v1_energy_curve_configs_v2_get"),
        new(typeof(GetEnergyMetersEndpoint), 25, "GET", "/api/v1/energy/meters", "Energy - Configuration", "list_energy_meters_api_v1_energy_meters_get"),
        new(typeof(GetEnergyMetricConfigsEndpoint), 26, "GET", "/api/v1/energy/metric-configs", "Energy - Configuration", "energy_configs_api_v1_energy_metric_configs_get"),
        new(typeof(GetEnergySamplingGroupsEndpoint), 27, "GET", "/api/v1/energy/sampling-groups", "Energy - Configuration", "list_energy_sampling_groups_api_v1_energy_sampling_groups_get"),
        new(typeof(GetEnergyWriteSourcesEndpoint), 28, "GET", "/api/v1/energy/write-sources", "Energy - Configuration", "list_energy_write_sources_api_v1_energy_write_sources_get"),
        new(typeof(PatchEnergyCurveConfigsV2CurvegroupkeyEndpoint), 29, "PATCH", "/api/v1/energy/curve-configs-v2/{curveGroupKey}", "Energy - Configuration", "patch_energy_curve_group_v2_api_v1_energy_curve_configs_v2__curveGroupKey__patch"),
        new(typeof(PatchEnergyCurveConfigsCurvegroupkeyEndpoint), 30, "PATCH", "/api/v1/energy/curve-configs/{curveGroupKey}", "Energy - Configuration", "patch_energy_curve_group_api_v1_energy_curve_configs__curveGroupKey__patch"),
        new(typeof(PatchEnergyMetersEndpoint), 31, "PATCH", "/api/v1/energy/meters", "Energy - Configuration", "patch_energy_meter_api_v1_energy_meters_patch"),
        new(typeof(PatchEnergyMetricConfigsEndpoint), 32, "PATCH", "/api/v1/energy/metric-configs", "Energy - Configuration", "patch_energy_config_at_key_api_v1_energy_metric_configs_patch"),
        new(typeof(PatchEnergyMetricConfigsMeterIdGroupKeyMetricKeyEndpoint), 33, "PATCH", "/api/v1/energy/metric-configs/{meter_id}/{group_key}/{metric_key}", "Energy - Configuration", "patch_energy_config_api_v1_energy_metric_configs__meter_id___group_key___metric_key__patch"),
        new(typeof(PatchEnergySamplingGroupsEndpoint), 34, "PATCH", "/api/v1/energy/sampling-groups", "Energy - Configuration", "patch_energy_sampling_group_api_v1_energy_sampling_groups_patch"),
        new(typeof(PatchEnergyWriteSourcesSourcekeyEndpoint), 35, "PATCH", "/api/v1/energy/write-sources/{sourceKey}", "Energy - Configuration", "patch_energy_write_source_api_v1_energy_write_sources__sourceKey__patch"),
        new(typeof(PostEnergyCurveConfigsEndpoint), 36, "POST", "/api/v1/energy/curve-configs", "Energy - Configuration", "add_energy_curve_group_api_v1_energy_curve_configs_post"),
        new(typeof(PostEnergyCurveConfigsV2Endpoint), 37, "POST", "/api/v1/energy/curve-configs-v2", "Energy - Configuration", "add_energy_curve_group_v2_api_v1_energy_curve_configs_v2_post"),
        new(typeof(PostEnergyMetersEndpoint), 38, "POST", "/api/v1/energy/meters", "Energy - Configuration", "add_energy_meter_api_v1_energy_meters_post"),
        new(typeof(PostEnergyMetricConfigsEndpoint), 39, "POST", "/api/v1/energy/metric-configs", "Energy - Configuration", "add_energy_config_api_v1_energy_metric_configs_post"),
        new(typeof(PostEnergySamplingGroupsEndpoint), 40, "POST", "/api/v1/energy/sampling-groups", "Energy - Configuration", "add_energy_sampling_group_api_v1_energy_sampling_groups_post"),
        new(typeof(PostEnergyWriteSourcesEndpoint), 41, "POST", "/api/v1/energy/write-sources", "Energy - Configuration", "add_energy_write_source_api_v1_energy_write_sources_post"),
        new(typeof(GetIntegrationEnergyConsumptionMetricDefinitionsEndpoint), 42, "GET", "/api/v1/integration/energy/consumption/metric-definitions", "Energy - Configuration - Integration", "registered_energy_definitions_api_v1_integration_energy_consumption_metric_definitions_get"),
        new(typeof(GetEnergyAdminConsumptionSamplesEndpoint), 43, "GET", "/api/v1/energy/admin/consumption-samples", "Energy - Consumption", "energy_admin_samples_api_v1_energy_admin_consumption_samples_get"),
        new(typeof(GetEnergyConsumptionCurveConfigsEndpoint), 44, "GET", "/api/v1/energy/consumption/curve-configs", "Energy - Consumption", "energy_consumption_curve_groups_api_v1_energy_consumption_curve_configs_get"),
        new(typeof(GetEnergyConsumptionCurveConfigsV2Endpoint), 45, "GET", "/api/v1/energy/consumption/curve-configs-v2", "Energy - Consumption", "energy_consumption_curve_groups_v2_api_v1_energy_consumption_curve_configs_v2_get"),
        new(typeof(GetEnergyConsumptionDefinitionsEndpoint), 46, "GET", "/api/v1/energy/consumption/definitions", "Energy - Consumption", "energy_read_definitions_api_v1_energy_consumption_definitions_get"),
        new(typeof(GetEnergyConsumptionLatestTargetEndpoint), 47, "GET", "/api/v1/energy/consumption/latest-target", "Energy - Consumption", "energy_latest_target_api_v1_energy_consumption_latest_target_get"),
        new(typeof(GetEnergyConsumptionOptionsEndpoint), 48, "GET", "/api/v1/energy/consumption/options", "Energy - Consumption", "energy_options_api_v1_energy_consumption_options_get"),
        new(typeof(GetEnergyConsumptionSamplesEndpoint), 49, "GET", "/api/v1/energy/consumption/samples", "Energy - Consumption", "energy_samples_api_v1_energy_consumption_samples_get"),
        new(typeof(GetEnergyConsumptionSummaryEndpoint), 50, "GET", "/api/v1/energy/consumption/summary", "Energy - Consumption", "energy_summary_api_v1_energy_consumption_summary_get"),
        new(typeof(PatchEnergyAdminConsumptionSamplesIdentityEndpoint), 51, "PATCH", "/api/v1/energy/admin/consumption-samples/{identity}", "Energy - Consumption", "patch_energy_sample_api_v1_energy_admin_consumption_samples__identity__patch"),
        new(typeof(GetIntegrationEnergyConsumptionLatestEndpoint), 52, "GET", "/api/v1/integration/energy/consumption/latest", "Energy - Consumption - Integration", "public_energy_latest_api_v1_integration_energy_latest_get", "/api/v1/integration/energy/latest"),
        new(typeof(GetIntegrationEnergyConsumptionSamplesEndpoint), 53, "GET", "/api/v1/integration/energy/consumption/samples", "Energy - Consumption - Integration", "public_energy_history_api_v1_integration_energy_samples_get", "/api/v1/integration/energy/samples"),
        new(typeof(GetIntegrationEnergyConsumptionTaskUsageEndpoint), 54, "GET", "/api/v1/integration/energy/consumption/task-usage", "Energy - Consumption - Integration", "public_energy_task_usage_api_v1_integration_energy_task_usage_get", "/api/v1/integration/energy/task-usage"),
        new(typeof(GetIntegrationEnergyConsumptionTaskUsageByTasknoTasknoEndpoint), 55, "GET", "/api/v1/integration/energy/consumption/task-usage/by-taskno/{taskNo}", "Energy - Consumption - Integration", "public_energy_task_usage_api_v1_integration_energy_consumption_task_usage_by_taskno__taskNo__get"),
        new(typeof(PostIntegrationEnergyConsumptionRegisteredSamplesEndpoint), 56, "POST", "/api/v1/integration/energy/consumption/registered-samples", "Energy - Consumption - Integration", "write_registered_energy_api_v1_integration_energy_registered_samples_post", "/api/v1/integration/energy/registered-samples"),
        new(typeof(GetEnergyPricingCurrentEndpoint), 57, "GET", "/api/v1/energy/pricing/current", "Energy - Pricing", "current_api_v1_energy_pricing_current_get"),
        new(typeof(GetEnergyPricingHoursEndpoint), 58, "GET", "/api/v1/energy/pricing/hours", "Energy - Pricing", "hours_api_v1_energy_pricing_hours_get"),
        new(typeof(GetEnergyPricingItemsEndpoint), 59, "GET", "/api/v1/energy/pricing/items", "Energy - Pricing", "items_api_v1_energy_pricing_items_get"),
        new(typeof(PatchEnergyPricingItemsItemkeyEndpoint), 60, "PATCH", "/api/v1/energy/pricing/items/{itemKey}", "Energy - Pricing", "update_item_api_v1_energy_pricing_items__itemKey__patch"),
        new(typeof(PostEnergyPricingHoursEndpoint), 61, "POST", "/api/v1/energy/pricing/hours", "Energy - Pricing", "save_hour_api_v1_energy_pricing_hours_post"),
        new(typeof(PostEnergyPricingItemsEndpoint), 62, "POST", "/api/v1/energy/pricing/items", "Energy - Pricing", "create_item_api_v1_energy_pricing_items_post"),
        new(typeof(GetIntegrationEnergyPricingCurrentEndpoint), 63, "GET", "/api/v1/integration/energy/pricing/current", "Energy - Pricing - Integration", "integration_current_api_v1_integration_energy_pricing_current_get"),
        new(typeof(GetIntegrationEnergyPricingHoursEndpoint), 64, "GET", "/api/v1/integration/energy/pricing/hours", "Energy - Pricing - Integration", "integration_hours_api_v1_integration_energy_pricing_hours_get"),
        new(typeof(PostIntegrationEnergyPricingHoursEndpoint), 65, "POST", "/api/v1/integration/energy/pricing/hours", "Energy - Pricing - Integration", "integration_save_hour_api_v1_integration_energy_pricing_hours_post"),
    ];
}
public sealed class DeleteEnergyWriteSourcesSourcekeyEndpoint : EnergyEndpoint;
public sealed class GetEnergyCurveConfigsEndpoint : EnergyEndpoint;
public sealed class GetEnergyCurveConfigsV2Endpoint : EnergyEndpoint;
public sealed class GetEnergyMetersEndpoint : EnergyEndpoint;
public sealed class GetEnergyMetricConfigsEndpoint : EnergyEndpoint;
public sealed class GetEnergySamplingGroupsEndpoint : EnergyEndpoint;
public sealed class GetEnergyWriteSourcesEndpoint : EnergyEndpoint;
public sealed class PatchEnergyCurveConfigsV2CurvegroupkeyEndpoint : EnergyEndpoint;
public sealed class PatchEnergyCurveConfigsCurvegroupkeyEndpoint : EnergyEndpoint;
public sealed class PatchEnergyMetersEndpoint : EnergyEndpoint;
public sealed class PatchEnergyMetricConfigsEndpoint : EnergyEndpoint;
public sealed class PatchEnergyMetricConfigsMeterIdGroupKeyMetricKeyEndpoint : EnergyEndpoint;
public sealed class PatchEnergySamplingGroupsEndpoint : EnergyEndpoint;
public sealed class PatchEnergyWriteSourcesSourcekeyEndpoint : EnergyEndpoint;
public sealed class PostEnergyCurveConfigsEndpoint : EnergyEndpoint;
public sealed class PostEnergyCurveConfigsV2Endpoint : EnergyEndpoint;
public sealed class PostEnergyMetersEndpoint : EnergyEndpoint;
public sealed class PostEnergyMetricConfigsEndpoint : EnergyEndpoint;
public sealed class PostEnergySamplingGroupsEndpoint : EnergyEndpoint;
public sealed class PostEnergyWriteSourcesEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyConsumptionMetricDefinitionsEndpoint : EnergyEndpoint;
public sealed class GetEnergyAdminConsumptionSamplesEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionCurveConfigsEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionCurveConfigsV2Endpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionDefinitionsEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionLatestTargetEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionOptionsEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionSamplesEndpoint : EnergyEndpoint;
public sealed class GetEnergyConsumptionSummaryEndpoint : EnergyEndpoint;
public sealed class PatchEnergyAdminConsumptionSamplesIdentityEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyConsumptionLatestEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyConsumptionSamplesEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyConsumptionTaskUsageEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyConsumptionTaskUsageByTasknoTasknoEndpoint : EnergyEndpoint;
public sealed class PostIntegrationEnergyConsumptionRegisteredSamplesEndpoint : EnergyEndpoint;
public sealed class GetEnergyPricingCurrentEndpoint : EnergyEndpoint;
public sealed class GetEnergyPricingHoursEndpoint : EnergyEndpoint;
public sealed class GetEnergyPricingItemsEndpoint : EnergyEndpoint;
public sealed class PatchEnergyPricingItemsItemkeyEndpoint : EnergyEndpoint;
public sealed class PostEnergyPricingHoursEndpoint : EnergyEndpoint;
public sealed class PostEnergyPricingItemsEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyPricingCurrentEndpoint : EnergyEndpoint;
public sealed class GetIntegrationEnergyPricingHoursEndpoint : EnergyEndpoint;
public sealed class PostIntegrationEnergyPricingHoursEndpoint : EnergyEndpoint;
