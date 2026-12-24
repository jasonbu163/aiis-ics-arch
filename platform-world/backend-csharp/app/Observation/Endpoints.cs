// 设备与监控 API 的身份、参数及统一错误边界。
using System.Text.Json;
using AIIS.Backend.Common.Errors;
using System.Text.Json.Nodes;
using AIIS.Backend.Common.Auth;
using AIIS.Backend.Infrastructure.Auth;
using AIIS.Backend.app.User.Management;
using FastEndpoints;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.Observation;

internal sealed class ObservationError(string reason="invalid_request",int status=422) : Exception(reason)
{
    internal int Status=>status;
    internal string Code=>"equipment_observation."+Message;
}

public abstract class ObservationEndpoint : EndpointWithoutRequest<object>
{
    protected abstract int Operation {get;}
    public sealed override async Task HandleAsync(CancellationToken ct)
    {
        var request=HttpContext.Request;
        var actor=HttpContext.Features.Get<Session>()?.Account;
        var role=actor?.Role??"";
        try
        {
            if(Operation<144)
            {
                string? key=Operation switch
                {
                    71 or 72 or 77 or 78=>"equipment-observation-read",
                    >=134 and <=140=>"monitor-observation-read",_=>null
                };
                if(actor==null)throw new FoundationFailure(401,new{detail="Not authenticated"});
                if(key==null&&role!="admin")throw new FoundationFailure(403,new{detail="权限不足，需要管理员权限"});
                if(key!=null&&Resolve<UserPermissions>().Denied(role,key,false) is string needed)
                    throw new FoundationFailure(403,new{detail=$"权限不足，需要 {needed} 权限"});
            }
            var input=await ObservationInput.Parse(request,Operation,role,ct);
            var data=await Resolve<ObservationService>().Run(input,ct);
            await Send.OkAsync(new{code=200,message="success",data},ct);
        }
        catch(FoundationFailure error){await Send.ResponseAsync(error.Payload,error.Status,ct);}
        catch(ObservationError error){await Reject(error,ct);}
        catch(MySqlException error){Resolve<ILogger<ObservationService>>().LogWarning("observation.sql_failed {operation} {number}",Operation,error.Number);await Reject(error.Number==1062?new("configuration_conflict",409):new("not_ready",503),ct);}
        catch(InvalidOperationException error){Resolve<ILogger<ObservationService>>().LogWarning("observation.invalid {operation} {type}",Operation,error.GetType().Name);await Reject(new("not_ready",503),ct);}
    }

    private async Task Reject(ObservationError error,CancellationToken ct)
    {
        Resolve<ILogger<ObservationService>>().LogWarning("observation.request_rejected {status} {reason} {method}",error.Status,error.Message,HttpContext.Request.Method);
        await Send.ResponseAsync(new {code=error.Status,message=error.Code,errorCode=error.Code,data=(object?)null},error.Status,ct);
    }
}

internal sealed record ObservationInput(int Op,string Role,Dictionary<string,string> Args,JsonObject Body,bool English)
{
    internal string? Q(string name)=>Args.GetValueOrDefault(name);
    internal string Need(string name)=>Q(name)??throw new ObservationError();
    internal static async Task<ObservationInput> Parse(HttpRequest request,int op,string role,CancellationToken ct)
    {
        Dictionary<string,string> args=new(StringComparer.Ordinal);
        var count=0;
        foreach(var pair in new Microsoft.AspNetCore.WebUtilities.QueryStringEnumerable(request.QueryString.Value))
        {
            count++;
            args[pair.DecodeName().ToString()]=pair.DecodeValue().ToString();
        }
        if(op==144&&count!=2||request.RouteValues.ContainsKey("taskNo")&&args.ContainsKey("taskNo"))throw new ObservationError();
        foreach(var p in request.RouteValues)args[p.Key]=p.Value!.ToString()!;
        JsonObject body=[];
        if(request.Method is "PATCH" or "POST")
        {
            if(op!=147)
            {
                JsonElement parsed;
                try { parsed=await ApiInput.Json(request.HttpContext); }
                catch(ApiJsonException) when(op is 85 or 90){throw new ObservationError();}
                if(parsed.ValueKind!=JsonValueKind.Object)
                {
                    if(op is 85 or 90)throw new ObservationError();
                    new FoundationInput(parsed).Read();
                }
                body=JsonNode.Parse(parsed.GetRawText())!.AsObject();
            }
            else
            {
                var parts=(request.ContentType??"").Split(';').Select(x=>x.Trim().ToLowerInvariant()).ToArray();
                if(parts[0]!="application/json"||parts.Skip(1).Select(x=>x.Split('=',2)).Any(x=>x[0].Trim()=="charset"&&(x.Length!=2||x[1].Trim().Trim('"')!="utf-8"))||
                    request.Headers.TryGetValue("Content-Encoding",out var encoding)&&encoding.ToString().Trim().ToLowerInvariant()!="identity")
                    throw new ObservationError("media_type",415);
                try
                {
                    using MemoryStream buffer=new();
                    var chunk=new byte[8192];
                    int n;
                    while((n=await request.Body.ReadAsync(chunk,ct))!=0)
                    {
                        if(buffer.Length+n>65536)throw new ObservationError("payload_too_large",413);
                        buffer.Write(chunk,0,n);
                    }
                    body=JsonNode.Parse(buffer.ToArray(),documentOptions:new JsonDocumentOptions{AllowDuplicateProperties=false}) as JsonObject??throw new ObservationError();
                }
                catch(JsonException){throw new ObservationError();}
            }
        }
        if(op<144)Validate(request,op,args,body);
        return new(op,role,args,body,request.Headers.AcceptLanguage.ToString().StartsWith("en",StringComparison.OrdinalIgnoreCase));
    }

    // 用同一份模块合同限定字段、嵌套项、枚举和上下限。
    private static readonly Lazy<JsonNode> Contract=new(()=>JsonNode.Parse(File.ReadAllText(
        Path.Combine(AppContext.BaseDirectory,"app","Observation","Contract.json")))!);

    private static void Validate(HttpRequest request,int op,Dictionary<string,string> args,JsonObject body)
    {
        var route=((Microsoft.AspNetCore.Routing.RouteEndpoint)request.HttpContext.GetEndpoint()!).RoutePattern.RawText!;
        var operation=Contract.Value["paths"]!["/"+route.TrimStart('/')]![request.Method.ToLowerInvariant()]!;
        List<object> errors=[];
        void Error(object[] loc,string type,string msg,JsonNode? input,object? ctx=null)
        {
            var error=new Dictionary<string,object?>{{"type",type},{"loc",loc},{"msg",msg},{"input",input}};
            if(ctx!=null)error["ctx"]=ctx;
            errors.Add(error);
        }
        void Check(JsonNode schema,JsonNode? value,object[] loc)
        {
            if(schema["anyOf"]!=null)
            {
                if(value==null)return;
                schema=schema["anyOf"]![0]!;
            }
            if(schema["$ref"] is {} reference)schema=Contract.Value["components"]!["schemas"]![reference.ToString().Split('/').Last()]!;
            var kind=value?.GetValueKind();
            if(schema["enum"] is JsonArray choices&&!choices.Any(x=>JsonNode.DeepEquals(x,value)))
            {
                var names=choices.Select(x=>"'"+x+"'").ToArray();
                var expected=string.Join(", ",names.SkipLast(1))+" or "+names.Last();
                Error(loc,"literal_error","Input should be "+expected,value,new{expected});
                return;
            }
            switch(schema["type"]?.ToString())
            {
                case "object":
                    if(value is not JsonObject obj){Error(loc,"model_attributes_type","Input should be a valid dictionary or object to extract fields from",value);break;}
                    var props=schema["properties"]!.AsObject();
                    foreach(var (key,field) in props)
                        if(obj.ContainsKey(key))Check(field!,obj[key],[..loc,key]);
                        else if(schema["required"]?.AsArray().Any(k=>k!.ToString()==key)==true)Error([..loc,key],"missing","Field required",obj);
                    foreach(var (key,item) in obj)if(!props.ContainsKey(key))Error([..loc,key],"extra_forbidden","Extra inputs are not permitted",item);
                    break;
                case "array":
                    if(value is not JsonArray list)Error(loc,"list_type","Input should be a valid list",value);
                    else for(int i=0;i<list.Count;i++)Check(schema["items"]!,list[i],[..loc,i]);
                    break;
                case "boolean":
                    if(kind is not(JsonValueKind.True or JsonValueKind.False))Error(loc,"bool_type","Input should be a valid boolean",value);
                    break;
                case "integer":
                    if(kind!=JsonValueKind.Number||!long.TryParse(value!.ToString(),out var number))Error(loc,"int_type","Input should be a valid integer",value);
                    else if(schema["minimum"] is {} min&&number<min.GetValue<decimal>())Error(loc,"greater_than_equal",$"Input should be greater than or equal to {min}",value,new{ge=min});
                    else if(schema["maximum"] is {} max&&number>max.GetValue<decimal>())Error(loc,"less_than_equal",$"Input should be less than or equal to {max}",value,new{le=max});
                    break;
                case "string":
                    if(kind!=JsonValueKind.String)Error(loc,"string_type","Input should be a valid string",value);
                    else
                    {
                        int len=value!.ToString().EnumerateRunes().Count();
                        if(schema["minLength"] is {} lo&&len<lo.GetValue<int>())Error(loc,"string_too_short",$"String should have at least {lo} character",value,new{min_length=lo});
                        if(schema["maxLength"] is {} hi&&len>hi.GetValue<int>())Error(loc,"string_too_long",$"String should have at most {hi} characters",value,new{max_length=hi});
                    }
                    break;
            }
        }
        foreach(var p in operation["parameters"]?.AsArray()??[])
        {
            var key=p!["name"]!.ToString();
            object[] loc=[p["in"]!.ToString(),key];
            if(!args.TryGetValue(key,out var raw))
            {
                if(p["required"]?.GetValue<bool>()==true)Error(loc,"missing","Field required",null);
                continue;
            }
            var schema=p["schema"]!;
            if(schema["type"]?.ToString()=="integer")
            {
                if(!ApiInput.Integer(raw,out long n))Error(loc,"int_parsing","Input should be a valid integer, unable to parse string as an integer",raw);
                else { args[key]=n.ToString(System.Globalization.CultureInfo.InvariantCulture); Check(schema,n,loc); }
            }
            else if(schema["type"]?.ToString()=="boolean")
            {
                if(raw.ToLowerInvariant() is "true" or "1" or "on" or "yes" or "y" or "t")args[key]="true";
                else if(raw.ToLowerInvariant() is "false" or "0" or "off" or "no" or "n" or "f")args[key]="false";
                else Error(loc,"bool_parsing","Input should be a valid boolean, unable to interpret input",raw);
            }
            else Check(schema,raw,loc);
        }
        if(operation["requestBody"] is {} rb)Check(rb["content"]!["application/json"]!["schema"]!,body,["body"]);
        if(errors.Count==0)return;
        if(op is 85 or 90)throw new ObservationError();
        throw new FoundationFailure(422,new{detail=errors});
    }
}
