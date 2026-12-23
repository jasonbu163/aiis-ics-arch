// 用户管理只由全量隔离宿主显式装配，依赖现有共享认证。
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.User.Management;

public static class ModuleManifest
{
    internal const string Self = "/api/v1/auth/me/password", Target = "/api/v1/users/{user_id}", Reset = Target + "/password";
    public static ModuleDefinition Define() => new("user-management", true, ["user"],
        ["PATCH /api/v1/auth/me",
         "GET /api/v1/users",
         "GET /api/v1/users/{user_id}",
         "POST /api/v1/users",
         "PUT /api/v1/users/{user_id}",
         "PATCH " + Self, "PATCH " + Reset, "DELETE " + Target],
        [typeof(EditProfile),
         typeof(ListUsers),
         typeof(ReadUser),
         typeof(CreateUser),
         typeof(UpdateUser),
         typeof(ChangeMyPassword), typeof(ResetUserPassword), typeof(DeleteUser)], typeof(ManagementService), typeof(Account));
    public static void AddServices(IServiceCollection services) => services.AddScoped<UserData>().AddScoped<ManagementService>();
    public static void Describe(OpenApiDocument document) => FoundationContract.Apply(document, "User/Management");
}

internal static class FoundationContract
{
    internal static void Apply(OpenApiDocument document, string module)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "app", module, "Contract.json");
        var contract = OpenApiDocument.Parse(File.ReadAllText(path)).Document!;
        foreach (var (name, schema) in contract.Components!.Schemas!)
            document.Components!.Schemas!.TryAdd(name, schema);
        foreach (var (route, item) in contract.Paths)
            foreach (var (method, model) in item.Operations!)
            {
                var operation = document.Paths[route].Operations![method];
                operation.Summary = model.Summary;
                operation.Description = model.Description;
                operation.OperationId = model.OperationId;
                operation.Parameters = model.Parameters;
                operation.RequestBody = model.RequestBody;
                operation.Responses = model.Responses;
            }
    }
}
