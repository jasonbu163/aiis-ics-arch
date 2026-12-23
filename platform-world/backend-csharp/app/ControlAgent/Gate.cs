// 门禁协议的 UTC 到期独立于上海审计时间。只允许自测，不触发外部执行。
using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using FastEndpoints;
using Microsoft.AspNetCore.WebUtilities;
namespace AIIS.Backend.app.ControlAgent;

public abstract class ControlAgentEndpoint : EndpointWithoutRequest<object>
{
    protected abstract int Operation {get;}
    public sealed override async Task HandleAsync(CancellationToken ct)
    {
        try
        {
            var actor=HttpContext.Features.Get<Session>()?.Account;
            if(Operation!=20)
            {
                if(actor==null)throw new FoundationFailure(401,new{detail="Not authenticated"});
                if(Resolve<UserPermissions>().Denied(actor.Role,Operation==19?"control-agent-read":"control-agent",Operation==21) is string key)
                    throw new FoundationFailure(403,new{detail=$"权限不足，需要 {key} 权限"});
            }
            var service=Resolve<ControlAgentService>();
            object data;
            if(Operation==19)data=service.Scopes();
            else
            {
                var body=await JsonSerializer.DeserializeAsync<JsonElement>(HttpContext.Request.Body,cancellationToken:ct);
                var db=new FoundationStore(Resolve<SharedContext>(),ct);
                if(Operation==21)data=await service.Issue(db,actor!,body);
                else
                {
                    var header=HttpContext.Request.Headers.Authorization.ToString();
                    var token=header.StartsWith("Bearer ",StringComparison.OrdinalIgnoreCase)?header[7..]:"";
                    data=await service.Verify(db,token,body);
                }
            }
            await Send.OkAsync(new{code=200,message="success",data},ct);
        }
        catch (FoundationFailure e)
        {
            if (e.Status == 401) HttpContext.Response.Headers.WWWAuthenticate = "Bearer";
            await Send.ResponseAsync(e.Payload, e.Status, ct);
        }
        catch(JsonException){await Send.ResponseAsync(new{detail=new[]{new{type="json_invalid",loc=new object[]{"body",0},msg="JSON decode error"}}},422,ct);}
    }
}

internal sealed partial class ControlAgentService
{
    private static string Hash(string value)=>Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
    internal static bool ValidAt(DateTime expiry,DateTime now)=>expiry>now;
    internal static string Protocol(DateTime utc)=>utc.ToString(utc.Ticks%TimeSpan.TicksPerSecond==0?
        "yyyy-MM-dd'T'HH:mm:ss'Z'":"yyyy-MM-dd'T'HH:mm:ss.ffffff'Z'",CultureInfo.InvariantCulture);
    private static long Number(JsonElement body,string key,string alias,bool hours=false)
    {
        if(body.ValueKind!=JsonValueKind.Object)throw new FoundationFailure(422,new{detail=new[]{new{type="model_attributes_type",loc=new[]{"body"},msg="Input should be a valid dictionary or object to extract fields from",input=body}}});
        var name=alias;
        if(!body.TryGetProperty(alias,out var field)&&body.TryGetProperty(key,out field))name=key;
        if(field.ValueKind==JsonValueKind.Undefined&&hours)return 2;
        Dictionary<string,object?> error=new(){{"loc",new[]{"body",name}},{"input",field.ValueKind==JsonValueKind.Undefined?body:field}};
        if(field.ValueKind==JsonValueKind.Undefined){error["type"]="missing";error["msg"]="Field required";}
        else if(!long.TryParse(field.ToString(),out long value)){error["type"]="int_parsing";error["msg"]="Input should be a valid integer, unable to parse string as an integer";}
        else if(value<1){error["type"]="greater_than_equal";error["msg"]="Input should be greater than or equal to 1";error["ctx"]=new{ge=1};}
        else if(hours&&value>12){error["type"]="less_than_equal";error["msg"]="Input should be less than or equal to 12";error["ctx"]=new{le=12};}
        else return value;
        throw new FoundationFailure(422,new{detail=new[]{error}});
    }

    internal async Task<object> Issue(FoundationStore db,Account actor,JsonElement body)
    {
        long subjectUserId=Number(body,"subject_user_id","subjectUserId");
        var fields=new FoundationInput(body).Field("subject_username",true,false,1,80).Read();
        var hours=Number(body,"duration_hours","durationHours",true);
        if(actor.Role!="admin")throw new FoundationFailure(403,new{detail="control_agent_gate_token_requires_admin"});
        await using var tx=await db.Begin();
        var user=(await db.Rows("SELECT username,role FROM users WHERE id=@p0 AND username=@p1 AND is_active=1",subjectUserId,fields["subject_username"])).SingleOrDefault()
            ??throw FoundationFailure.Missing("control_agent_gate_token_subject_not_found");
        var subjectUsername=(string)user["username"]!;
        var subjectRole=(string)user["role"]!;
        if(subjectRole is not("admin" or "supervisor"))throw new FoundationFailure(403,new{detail="control_agent_gate_token_subject_role_not_allowed"});
        string gateToken=WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));
        string[] allowedScopes=[Scopes().DefaultScope];
        var tokenId=await db.Insert("control_agent_gate_tokens",new()
        {
            ["token_hash"]=Hash(gateToken),["subject_user_id"]=subjectUserId,["subject_username"]=subjectUsername,["subject_role"]=subjectRole,
            ["issued_by_user_id"]=actor.Id,["issued_by_username"]=actor.Username,["issued_by_role"]=actor.Role,["status"]="active",
            ["allowed_scopes"]=JsonSerializer.Serialize(allowedScopes),["resource_scope"]="*",["expires_at"]=DateTime.SpecifyKind(DateTime.UtcNow.AddHours(hours),DateTimeKind.Unspecified),
            ["metadata_json"]=JsonSerializer.Serialize(new{duration_hours=hours}),["use_count"]=0
        });
        await tx.CommitAsync();
        var row=(await db.Rows("SELECT DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%sZ') AS expiry FROM control_agent_gate_tokens WHERE id=@p0",tokenId)).Single();
        return new{gateToken,tokenId,subjectUserId,subjectUsername,subjectRole,issuedByUserId=actor.Id,issuedByUsername=actor.Username,
            issuedByRole=actor.Role,allowedScopes,resourceScope="*",expiresAt=row["expiry"],failClosed=true};
    }

    internal async Task<object> Verify(FoundationStore db,string token,JsonElement body)
    {
        var operatorUserId=Number(body,"operator_user_id","operatorUserId");
        var fields=new FoundationInput(body).Field("operator_username",true,false,1,80).Field("action_scope",true,false,1,120)
            .Field("resource_id",true,false,1,120).Field("payload_hash",true,false,1,160).Read();
        if (token.Length == 0)
            throw new FoundationFailure(401, new { detail = "control_agent_gate_token_required" });
        var operatorUsername=(string)fields["operator_username"]!;
        var actionScope=(string)fields["action_scope"]!;
        var resourceId=(string)fields["resource_id"]!;
        object Result(string decision,string? approvalId=null,string? expiresAt=null)=>new{allowed=decision=="allowed",decision,approvalId,
            operatorUserId,operatorUsername,actionScope,resourceId,payloadHash=fields["payload_hash"],expiresAt,failClosed=true};
        await using var tx=await db.Begin();
        var row=(await db.Rows("""
            SELECT id,subject_user_id,subject_username,allowed_scopes,resource_scope,use_count,
                   DATE_FORMAT(expires_at,'%Y-%m-%dT%H:%i:%s') AS expiry
            FROM control_agent_gate_tokens WHERE token_hash=@p0 AND status='active' AND revoked_at IS NULL FOR UPDATE
            """,Hash(token))).SingleOrDefault();
        var now=DateTime.UtcNow;
        if(row==null||!ValidAt(DateTime.ParseExact((string)row["expiry"]!,"yyyy-MM-dd'T'HH:mm:ss",CultureInfo.InvariantCulture),now))
            return Result("invalid_token");
        var subject=Convert.ToInt64(row["subject_user_id"]);
        var name=(string)row["subject_username"]!;
        if(operatorUserId!=subject||operatorUsername!=name){operatorUserId=subject;operatorUsername=name;return Result("operator_mismatch");}
        if(actionScope!=Scopes().DefaultScope||JsonSerializer.Deserialize<string[]>((string)row["allowed_scopes"]!)?.Contains(actionScope)!=true)
            return Result("scope_not_allowed");
        if((string)row["resource_scope"]! is string scope&&scope!="*"&&scope!=resourceId)return Result("resource_not_allowed");
        var id=Convert.ToInt64(row["id"]);
        await db.Update("control_agent_gate_tokens",id,new(){["last_used_at"]=DateTime.SpecifyKind(now,DateTimeKind.Unspecified),["use_count"]=Convert.ToInt64(row["use_count"])+1});
        await tx.CommitAsync();
        return Result("allowed",$"auth-{id}-{Guid.NewGuid().ToString("N")[..12]}",Protocol(DateTime.UtcNow.AddSeconds(300)));
    }
}
