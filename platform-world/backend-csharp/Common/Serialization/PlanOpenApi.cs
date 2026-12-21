// 文档适配真实绑定合同：Decimal为number|string，列明手动绑定的分页/过滤参数。
using System.Globalization;
using System.Resources;
using System.Text.Json.Nodes;
using AIIS.Backend.app.Plan.Contracts;
using AIIS.Backend.Common.Contracts;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;
namespace AIIS.Backend.Common.Serialization;

public static class PlanOpenApi
{
    public static void Configure(OpenApiOptions options)
    {
        options.AddSchemaTransformer((schema, context, _) =>
        {
            if (context.JsonTypeInfo.Type == typeof(CreatePlanIn))
                schema.AdditionalPropertiesAllowed = false;
            if (context.JsonTypeInfo.Type == typeof(ApiError) && schema.Properties is { } fields)
            {
                fields["data"] = new OpenApiSchema { Type = JsonSchemaType.Null };
                // 保留原 FieldError 引用，移除框架把可空数组限制为常量 null 的约束。
                fields["errors"] = new OpenApiSchema
                {
                    Type = JsonSchemaType.Array | JsonSchemaType.Null, Items = fields["errors"].Items
                };
            }
            if (context.JsonTypeInfo.Type == typeof(decimal))
            {
                schema.Type = null; schema.Format = null;
                schema.AnyOf = [new OpenApiSchema { Type = JsonSchemaType.Number }, new OpenApiSchema { Type = JsonSchemaType.String }];
            }
            return Task.CompletedTask;
        });
        options.AddOperationTransformer((operation, context, _) =>
        {
            string? action = (context.Description.HttpMethod, context.Description.RelativePath) switch
            {
                ("GET", "api/v1/plans") => "List",
                ("GET", "api/v1/plans/{id}") => "Get",
                ("POST", "api/v1/plans") => "Create",
                ("GET", "health") => "Health",
                _ => null
            };
            if (action is null) return Task.CompletedTask;
            operation.Summary = Text(action);
            operation.Description = Text(action + "Info");
            if (action == "List")
                operation.Parameters = new[] { "page", "pageSize", "coilNo", "grade", "materialStatus", "status" }
                    .Select(Parameter).ToList<IOpenApiParameter>();
            if (action == "Get") operation.Parameters = [Parameter("id")];
            if (action == "Create")
                operation.RequestBody!.Content!["application/json"].Example = JsonNode.Parse(PlanOpenApiExamples.Body);

            foreach (var (code, response) in operation.Responses!)
            {
                var model = (OpenApiResponse)response;
                if (action == "Health")
                {
                    model.Description = Text("HealthInfo");
                    model.Content = new Dictionary<string, OpenApiMediaType>
                    {
                        ["application/json"] = new OpenApiMediaType
                        {
                            Schema = new OpenApiSchema
                            {
                                Type = JsonSchemaType.Object, Required = new HashSet<string> { "status" },
                                Properties = new Dictionary<string, IOpenApiSchema> { ["status"] = new OpenApiSchema { Type = JsonSchemaType.String } }
                            },
                            Example = new JsonObject { ["status"] = "alive" }
                        }
                    };
                    continue;
                }
                model.Description = Text(code == "200" ? "OK" : code);
                if (code == "503" && action == "Create") model.Description += " " + Text("Unknown");
                var media = model.Content!["application/json"];
                if (code == "200") media.Example = PlanOpenApiExamples.Success(action == "List");
                else media.Examples = PlanOpenApiExamples.Errors(action, int.Parse(code, CultureInfo.InvariantCulture));
            }
            return Task.CompletedTask;
        });
        options.AddDocumentTransformer((document, _, _) =>
        {
            // FastEndpoints 还会添加路由首段 Api，去除该默认分组。
            var names = new SortedSet<string>(StringComparer.Ordinal);
            foreach (var path in document.Paths.Values)
            foreach (var operation in path.Operations!.Values)
            {
                if (operation.Tags is null) continue;
                if (operation.Tags.Any(tag => tag.Name == "Plan"))
                    operation.Tags = operation.Tags.Where(tag => tag.Name == "Plan").ToHashSet();
                foreach (var tag in operation.Tags) names.Add(tag.Name!);
            }
            document.Tags = names.Select(name => new OpenApiTag { Name = name }).ToHashSet();
            return Task.CompletedTask;
        });
    }

    private static readonly ResourceManager Resources = new(typeof(PlanOpenApi).Assembly.GetName().Name + ".Common.Serialization.PlanOpenApiText", typeof(PlanOpenApi).Assembly);
    private static string Text(string key) =>
        Resources.GetString(key, CultureInfo.GetCultureInfo("zh-CN")) + " / " + Resources.GetString(key, CultureInfo.InvariantCulture);

    private static OpenApiParameter Parameter(string name)
    {
        bool number = name is "page" or "pageSize" or "id";
        return new OpenApiParameter
        {
            Name = name, Description = Text(name), Required = name == "id",
            In = name == "id" ? ParameterLocation.Path : ParameterLocation.Query,
            Schema = new OpenApiSchema
            {
                Type = number ? JsonSchemaType.Integer : JsonSchemaType.String,
                Format = number ? "int32" : null,
                Default = name switch { "page" => 1, "pageSize" => 20, _ => null }
            },
            Example = name switch { "id" or "page" => 1, "pageSize" => 20, "coilNo" => "EXAMPLE-001", "grade" => "G", "materialStatus" => "special", _ => "planned" }
        };
    }
}
