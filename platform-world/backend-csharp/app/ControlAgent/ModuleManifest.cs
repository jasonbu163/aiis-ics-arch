// 公开契约按方法、路径和分组显式装配，受保护端点由共享认证复核身份。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.ControlAgent;

public sealed class ListControlAgentActionScopes : ControlAgentEndpoint
{
    protected override int Operation => 19;
    public override void Configure()
    {
        Get("/api/v1/control-agent/action-scopes");

        Options(o=>o.WithName("list_control_agent_action_scopes_api_v1_control_agent_action_scopes_get").WithTags("Control Agent"));
    }
}

public sealed class VerifyControlAgentAuthorization : ControlAgentEndpoint
{
    protected override int Operation => 20;
    public override void Configure()
    {
        Post("/api/v1/control-agent/authorization/verify");
        AllowAnonymous();
        Options(o=>o.WithName("verify_control_agent_authorization_api_v1_control_agent_authorization_verify_post").WithTags("Control Agent"));
    }
}

public sealed class IssueControlAgentGateToken : ControlAgentEndpoint
{
    protected override int Operation => 21;
    public override void Configure()
    {
        Post("/api/v1/control-agent/gate-tokens");

        Options(o=>o.WithName("issue_control_agent_gate_token_api_v1_control_agent_gate_tokens_post").WithTags("Control Agent"));
    }
}

public static class ModuleManifest
{
    public static ModuleDefinition Define()=>new("controlagent",true,["user"],
        ["GET /api/v1/control-agent/action-scopes",
"POST /api/v1/control-agent/authorization/verify",
"POST /api/v1/control-agent/gate-tokens"],
        [typeof(ListControlAgentActionScopes),
typeof(VerifyControlAgentAuthorization),
typeof(IssueControlAgentGateToken)],typeof(ControlAgentService),typeof(ScopeRegistry));
    public static void AddServices(IServiceCollection services)=>services.AddScoped<ControlAgentService>();
    public static void Describe(OpenApiDocument document)
    {
        FoundationContract.Apply(document, "ControlAgent");
        const string scheme = "ControlAgentGateBearer";
        document.Components!.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes[scheme] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http, Scheme = "bearer", Description = "Gate token for authorization.self_test"
        };
        document.Paths["/api/v1/control-agent/authorization/verify"].Operations![HttpMethod.Post].Security =
            [new OpenApiSecurityRequirement { [new OpenApiSecuritySchemeReference(scheme, document)] = [] }];
    }
}
