// 手动 JSON 绑定的 schema 与参数由本地合同提供。路由、标签、安全策略仍取自已装配的 FastEndpoints。
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;
namespace AIIS.Backend.Common.Serialization;

internal static class TaskOpenApi
{
    internal static void Configure(OpenApiOptions options, Configuration.TaskModules modules)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "Common", "Contracts", "TaskSchemas.json");
        var contract = modules.Fields ? OpenApiDocument.Parse(File.ReadAllText(path)).Document! : null;
        options.AddDocumentTransformer((document, _, _) =>
        {
            if (contract != null)
            {
                bool plans = document.Paths.ContainsKey("/api/v1/plans");
                foreach (var (name, schema) in contract.Components!.Schemas!)
                    if (plans || !name.Contains("Plan", StringComparison.Ordinal))
                        document.Components!.Schemas!.Add(name, schema);
                foreach (var (route, item) in document.Paths)
                {
                    if (!contract.Paths.TryGetValue(route, out var definition)) continue;
                    foreach (var (method, operation) in item.Operations!)
                    {
                        var model = definition.Operations![method];
                        operation.Summary = model.Summary;
                        operation.OperationId = model.OperationId;
                        operation.Parameters = model.Parameters;
                        operation.RequestBody = model.RequestBody;
                        operation.Responses = new OpenApiResponses();
                        foreach (var (status, response) in model.Responses!)
                            operation.Responses.Add(status, status == "200" ? response : contract.Components.Responses![status]);
                    }
                }
            }
            if (modules.Full) app.User.ModuleManifest.Describe(document);
            if (modules.Service)
                foreach (var route in new[] { "/", "/health" })
                    document.Paths[route].Operations![HttpMethod.Get].Responses!["200"].Description = "Successful Response";
            if (modules.UserManagement) app.User.Management.ModuleManifest.Describe(document);
            if (modules.Project) app.Project.ModuleManifest.Describe(document);
            if (modules.SystemDictionary) app.SystemDictionary.ModuleManifest.Describe(document);
            if (modules.Scheduling) app.Scheduling.ModuleManifest.Describe(document);
            if (modules.Quality) app.Quality.ModuleManifest.Describe(document);
            if (modules.Maintenance) app.Maintenance.ModuleManifest.Describe(document);
            if (modules.ControlAgent) app.ControlAgent.ModuleManifest.Describe(document);
            if (modules.SchemaMaintenance) app.SchemaMaintenance.ModuleManifest.Describe(document);
            if (modules.Observation) app.Observation.ModuleManifest.Describe(document);
            if (modules.Energy) app.Energy.ModuleManifest.Describe(document);
            if (modules.Acquisition) app.Acquisition.ModuleManifest.Describe(document);
            if (modules.Performance)
                app.Performance.ModuleManifest.Describe(document);
            document.Tags = document.Paths.Values.SelectMany(path => path.Operations!.Values)
                .SelectMany(operation => operation.Tags ?? Enumerable.Empty<OpenApiTagReference>()).Select(tag => tag.Name!)
                .Distinct(StringComparer.Ordinal).Order(StringComparer.Ordinal)
                .Select(name => new OpenApiTag { Name = name }).ToHashSet();
            return Task.CompletedTask;
        });
    }
}
