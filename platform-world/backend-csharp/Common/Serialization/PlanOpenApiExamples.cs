// 只用合成值生成文档样例，不调用业务服务或数据库。
using System.Text.Json;
using System.Text.Json.Nodes;
using AIIS.Backend.app.Plan.Contracts;
using AIIS.Backend.app.Plan.Persistence;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Common.Errors;
using Microsoft.OpenApi;
namespace AIIS.Backend.Common.Serialization;

internal static class PlanOpenApiExamples
{
    public const string Body = """{"coilNo":"EXAMPLE-001","grade":"G","spec":"S","weight":"1.2300","thickness":"0.123","width":"10.00"}""";
    private const long Timestamp = 1797811200000;

    public static JsonNode Success(bool list)
    {
        var item = PlanOut.From(new PlanEntity
        {
            Id = 1, CoilNo = "EXAMPLE-001", Grade = "G", Spec = "S", Weight = 1.23m,
            Thickness = 0.123m, Width = 10, MaterialStatus = "special", Priority = 5, Status = "planned",
            CreatedAt = new(2026, 12, 21), UpdatedAt = new(2026, 12, 21)
        });
        object data = list ? new PlanPageOut([item], 1, 1, 20, 1) : item;
        return JsonSerializer.SerializeToNode(new ApiResponse<object>(200, "success", data, Timestamp), JsonSerializerOptions.Web)!;
    }

    public static Dictionary<string, IOpenApiExample> Errors(string action, int code)
    {
        var examples = new Dictionary<string, IOpenApiExample>();
        void Add(string key, string? field = null, string? rule = null)
        {
            var error = new ApiError(code, key, null, key, Timestamp, field is null ? null : [new(field, rule!)]);
            examples.Add(rule ?? key, new OpenApiExample { Value = JsonSerializer.SerializeToNode(error, JsonSerializerOptions.Web) });
        }
        const string invalid = "plan_invalid_request";
        switch (code)
        {
            case 404: Add("plan_not_found"); break;
            case 409: Add("plan_coil_already_exists"); break;
            case 415: Add(invalid); break;
            case 422 when action == "List":
                Add(invalid, "pageSize", "pagination_range");
                Add(invalid, "page", "positive_integer");
                Add(invalid, "grade", "single_value");
                break;
            case 422 when action == "Get": Add(invalid, "id", "positive_integer"); break;
            case 422:
                Add(invalid, "coilNo", "required");
                Add("plan_invalid_coil_no", "coilNo", "plan_invalid_coil_no");
                Add(invalid, "weight", "decimal_precision");
                Add(invalid, "body", "invalid_json");
                Add(invalid, "body", "object_required");
                Add(invalid, "extra", "unknown_property");
                Add(invalid, "grade", "duplicate_property");
                Add(invalid, "grade", "null_not_allowed");
                Add(invalid, "grade", "string_required");
                Add(invalid, "grade", "invalid_unicode");
                Add(invalid, "spec", "string_length");
                Add(invalid, "priority", "integer_required");
                Add(invalid, "priority", "integer_range");
                Add(invalid, "width", "decimal_required");
                Add(invalid, "width", "decimal_range");
                break;
            case 500: Add("plan_internal_error"); break;
            case 503:
                Add("plan_database_unavailable");
                if (action == "Create") Add("plan_write_outcome_unknown");
                break;
        }
        return examples;
    }
}
