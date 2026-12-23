// 手动绑定的输入、响应及错误合同取自本模块冻结清单；标签和认证跟随实际端点。
using Microsoft.OpenApi;
namespace AIIS.Backend.app.Acquisition;

public static partial class ModuleManifest
{
    public static void Describe(OpenApiDocument document)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "app", "Acquisition", "Contract.json");
        var contract = OpenApiDocument.Parse(File.ReadAllText(path)).Document!;
        foreach (var (name, schema) in contract.Components!.Schemas!)
            document.Components!.Schemas!.Add(name, schema);
        const string bearer = "AcquisitionConsumerBearer";
        document.Components!.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes[bearer] = new OpenApiSecurityScheme { Type = SecuritySchemeType.Http, Scheme = "bearer" };
        foreach (var (route, item) in contract.Paths)
            foreach (var (method, model) in item.Operations!)
            {
                var operation = document.Paths[route].Operations![method];
                if (route.Contains("/acquisition-consumers/"))
                    operation.Security = [new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference(bearer, document)] = [] }];
                operation.Summary = model.Summary;
                operation.Description = model.Description;
                operation.OperationId = model.OperationId;
                operation.Parameters = model.Parameters;
                operation.RequestBody = model.RequestBody;
                operation.Responses = model.Responses;
                operation.Extensions = model.Extensions;
            }
    }
}
