// 配置和后台管理、按范围读取、匿名集成各自应用授权与响应合同。
using AIIS.Backend.Common.Errors;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Common.Contracts;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.Infrastructure.Persistence;
using AIIS.Backend.app.Observation;
using FastEndpoints;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.Energy;

public abstract class EnergyEndpoint:EndpointWithoutRequest<object>
{
    private Operation Route=>ModuleManifest.Operations.Single(x=>x.Endpoint==GetType());
    public override void Configure()
    {
        var op=Route;
        string[] paths=op.Alias==null?[op.Path]:[op.Path,op.Alias];
        switch(op.Method)
        {
            case "GET":Get(paths);break;
            case "POST":Post(paths);break;
            case "PATCH":Patch(paths);break;
            case "DELETE":Delete(paths);break;
        }
        if(op.Public)AllowAnonymous();
        Options(o=>o.Add(builder=>{
            if(builder is Microsoft.AspNetCore.Routing.RouteEndpointBuilder r&&r.RoutePattern.RawText?.TrimStart('/')!=op.Path.TrimStart('/'))
                builder.Metadata.Add(new ExcludeFromDescriptionAttribute());
            else builder.Metadata.Add(new TagsAttribute(op.Tag));
        }));
    }
    public override async System.Threading.Tasks.Task HandleAsync(CancellationToken ct)
    {
        var op=Route;
        try
        {
            string role="",actor="integration";
            if(!op.Public)
            {
                var account=HttpContext.Features.Get<Session>()?.Account??throw new Invalid("unauthenticated",401);
                role=account.Role;actor=account.Username;
                var permission=op.Pricing?(op.Method=="GET"?"energy-price-read":"energy-price-manage"):op.Number is >=44 and <=50?"energy-consumption-read":null;
                if(permission!=null&&Resolve<UserPermissions>().Denied(role,permission,op.Method!="GET") is {} denied)
                    throw new Invalid("forbidden",403,$"权限不足，需要 {denied} 权限");
                if((permission==null||op.Number is 60 or 62)&&role!="admin")throw new Invalid("forbidden",403,"权限不足，需要管理员权限");
            }
            var input=await Input.Read(op,HttpContext.Request,role,actor,ct);
            var data=await Resolve<EnergyService>().Run(input,ct);
            await Send.ResultAsync(Results.Json(op.Pricing?(object)ApiResponse<object?>.Success(data):new {code=200,message="success",data}));
        }
        catch(MySqlException ex)when(ex.Number==1142&&op.Number is 63 or 64&&!ct.IsCancellationRequested&&!HttpContext.Response.HasStarted)
        {
            await Send.ResultAsync(Results.Json(ApiInput.ServerError(),statusCode:500));
        }
        catch(Exception ex)when(ex is not (ApiJsonException or BadHttpRequestException)&&!ct.IsCancellationRequested&&!HttpContext.Response.HasStarted)
        {
            var failure=ex as Invalid??Invalid.Unavailable();
            var code=failure.Status;
            var message=failure.Message.StartsWith("energy.")?failure.Message:"equipment_observation."+failure.Message;
            Resolve<ILogger<EnergyService>>().LogWarning("energy {Operation} {Code} {Reason} {Kind}",op.Id,code,message,ex.GetType().Name);
            if(!op.StableAuth&&failure.Detail!=null&&(code==403||op.Pricing||op.Number is 26 or 32 or 33 or 39 or 43 or 46 or 47 or 49 or 50 or 51))
                await Send.ResultAsync(Results.Json(new {detail=failure.Detail},statusCode:code));
            else if(op.Pricing&&code==422&&!message.StartsWith("energy."))
                await Send.ResultAsync(Results.Json(new {detail=new[]{new {type="value_error",loc=new[]{"body"},msg="Value error, "+failure.Message,input=(object?)null}}},statusCode:code));
            else await Send.ResultAsync(Results.Json(new {code,message,errorCode=message,data=(object?)null},statusCode:code));
        }
    }
}

internal sealed class EnergyService(SharedContext context,IConfiguration config,ILogger<EnergyService> logger)
{
    internal async Task<object?> Run(Input input,CancellationToken token)
    {
        var op=input.Op;
        var profile=op.Pricing?null:ObservationProfile.Load(config);
        if(profile!=null)await profile.VerifyTarget(context,token);
        var db=await context.Open(token);
        await using var transaction=await db.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead,token);
        var store=new EnergyStore(db,transaction,token);
        object? result;
        try
        {
            result=op.Number switch
            {
                >=57=>await store.Pricing(input,await store.Now()),
                22 or 28 or 35 or 41=>await store.Sources(input),
                27 or 34 or 40=>await store.Groups(input),
                25 or 31 or 38 or 48=>await store.Meters(input,profile!),
                23 or 24 or 29 or 30 or 36 or 37 or 44 or 45=>await store.Curves(input,profile!),
                26 or 32 or 33 or 39 or 42 or 46=>await store.Metrics(input,profile!),
                56=>await store.Ingest(input,profile!),
                54 or 55=>await store.Usage(input),
                _=>await store.Read(input,profile!)
            };
        }
        catch(MySqlException ex)when(ex.Number==1062&&op.Number is 36 or 37 or 38 or 39 or 40 or 41){throw Invalid.Conflict();}
        if(op.Method!="GET")
        {
            await transaction.CommitAsync(token);
            logger.LogInformation("energy {Operation} committed",op.Id);
        }
        return result;
    }
}
