// 授权动作目录只描述自测范围，不触发控制操作。
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
namespace AIIS.Backend.app.ControlAgent;


internal sealed record ScopeRegistry(string DefaultScope,string RegistryVersion,object[] Items);
internal sealed partial class ControlAgentService
{
    internal ScopeRegistry Scopes() => new("authorization.self_test","2026-06-24-control-agent-gate-v1",
        [new {
            actionScope="authorization.self_test",riskLevel="self_test",status="implemented",
            requiresGateToken=true,defaultResourceId="control-agent",payloadHashStrategy="fixed_self_test",
            samplePayloadHash="sha256:self-test-payload",allowedSubjectRoles=new[]{"admin","supervisor"},
            titleKey="controlAgent.authorization.scope.selfTest.title",
            descriptionKey="controlAgent.authorization.scope.selfTest.description"
        }]);
}
