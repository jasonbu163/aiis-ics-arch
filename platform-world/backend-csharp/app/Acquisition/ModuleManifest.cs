// 管理员、匿名采集和消费服务身份使用独立门禁。
using AIIS.Backend.Common.Modules;
namespace AIIS.Backend.app.Acquisition;

internal sealed record Operation(Type Endpoint, string Method, string Path, string Tag, string Id)
{
    internal bool Admin => Path.Contains("/admin/");
    internal bool Consumer => Path.Contains("/acquisition-consumers/");
    internal bool V3 => Id.StartsWith("plc_facts_v3_");
    internal string Prefix => Admin ? "acquisition_sources" : Consumer ? "acquisition_consumer" : V3 ? "plc_facts_v3" : "plc_facts_v2";
}
public static partial class ModuleManifest
{
    public static ModuleDefinition Define() => new("acquisition", true, ["user"],
        Operations.Select(x => x.Method + " " + x.Path).ToArray(), Operations.Select(x => x.Endpoint).ToArray(), typeof(AcquisitionService), typeof(Sample));
    public static void AddServices(IServiceCollection services) => services.AddScoped<AcquisitionService>();
    internal static readonly Operation[] Operations =
    [
        new(typeof(AcqConsumerStatusEndpoint), "GET", "/api/v1/acquisition-consumers/{consumerId}", "Acquisition - Consumers", "acq_consumer_status"),
        new(typeof(AcqConsumerNextEndpoint), "GET", "/api/v1/acquisition-consumers/{consumerId}/next", "Acquisition - Consumers", "acq_consumer_next"),
        new(typeof(AcqConsumerLeaseEndpoint), "POST", "/api/v1/acquisition-consumers/{consumerId}/lease", "Acquisition - Consumers", "acq_consumer_lease"),
        new(typeof(AcqConsumerAckEndpoint), "POST", "/api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}/ack", "Acquisition - Consumers", "acq_consumer_ack"),
        new(typeof(AcqConsumerCreateEndpoint), "PUT", "/api/v1/acquisition-consumers/{consumerId}", "Acquisition - Consumers", "acq_consumer_create"),
        new(typeof(AcqConsumerPendingEndpoint), "PUT", "/api/v1/acquisition-consumers/{consumerId}/pending/{deliveryId}", "Acquisition - Consumers", "acq_consumer_pending"),
        new(typeof(AcqConsumerRunStateEndpoint), "PUT", "/api/v1/acquisition-consumers/{consumerId}/run-state", "Acquisition - Consumers", "acq_consumer_run_state"),
        new(typeof(PlcFactsV2HistoryEndpoint), "GET", "/api/v1/acquisition-data/history", "Acquisition - Data", "plc_facts_v2_history"),
        new(typeof(PlcFactsV2HistoryDetailEndpoint), "GET", "/api/v1/acquisition-data/history/{id}", "Acquisition - Data", "plc_facts_v2_history_detail"),
        new(typeof(PlcFactsV2LatestEndpoint), "GET", "/api/v1/acquisition-data/latest", "Acquisition - Data", "plc_facts_v2_latest"),
        new(typeof(PlcFactsV2LatestBrowseEndpoint), "GET", "/api/v1/acquisition-data/latest/browse", "Acquisition - Data", "plc_facts_v2_latest_browse"),
        new(typeof(PlcFactsV2OptionsEndpoint), "GET", "/api/v1/acquisition-data/options", "Acquisition - Data", "plc_facts_v2_options"),
        new(typeof(PlcFactsV3CapabilitiesEndpoint), "GET", "/api/v1/integration/plc-facts/v3/capabilities", "Acquisition - Data - Integration", "plc_facts_v3_capabilities"),
        new(typeof(PlcFactsV2SampleEndpoint), "POST", "/api/v1/integration/plc-facts/samples", "Acquisition - Data - Integration", "plc_facts_v2_sample"),
        new(typeof(PlcFactsV3SampleEndpoint), "POST", "/api/v1/integration/plc-facts/v3/samples", "Acquisition - Data - Integration", "plc_facts_v3_sample"),
        new(typeof(SourcesEndpoint), "GET", "/api/v1/admin/acquisition-sources", "Acquisition - Sources", "sources_api_v1_admin_acquisition_sources_get"),
        new(typeof(UpdateEndpoint), "PATCH", "/api/v1/admin/acquisition-sources", "Acquisition - Sources", "update_api_v1_admin_acquisition_sources_patch"),
        new(typeof(RegisterEndpoint), "POST", "/api/v1/admin/acquisition-sources", "Acquisition - Sources", "register_api_v1_admin_acquisition_sources_post"),
    ];
}
public sealed class AcqConsumerStatusEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerNextEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerLeaseEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerAckEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerCreateEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerPendingEndpoint : AcquisitionEndpoint;
public sealed class AcqConsumerRunStateEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2HistoryEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2HistoryDetailEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2LatestEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2LatestBrowseEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2OptionsEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV3CapabilitiesEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV2SampleEndpoint : AcquisitionEndpoint;
public sealed class PlcFactsV3SampleEndpoint : AcquisitionEndpoint;
public sealed class SourcesEndpoint : AcquisitionEndpoint;
public sealed class UpdateEndpoint : AcquisitionEndpoint;
public sealed class RegisterEndpoint : AcquisitionEndpoint;
