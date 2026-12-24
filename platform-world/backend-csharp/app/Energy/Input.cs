// 正式路由与旧别名共用同一模式；动态项目键不转大小写。
using AIIS.Backend.Common.Errors;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using static AIIS.Backend.app.Energy.Values;
namespace AIIS.Backend.app.Energy;
internal sealed record Input(Operation Op,Dictionary<string,string> Query,JsonObject Body,string Role,string Actor)
{
    private static readonly JsonElement Schema=JsonSerializer.Deserialize<JsonElement>(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"app","Energy","Contract.json")));
    internal int Page=>int.Parse(Query.Get("page")??"1");
    internal int Size=>int.Parse(Query.Get("pageSize")??(Op.Pricing?"24":"20"));
    internal static Invalid Validation(string type,string msg,object[] loc,object? input)=>new("invalid_request",422,new[]{new {type,loc,msg,input}});
    private static void Validate(JsonElement schema,JsonNode? node,object[] loc)
    {
        if(schema.TryGetProperty("$ref",out var reference))schema=Schema.GetProperty("components").GetProperty("schemas").GetProperty(reference.GetString()!.Split('/')[^1]);
        if(schema.TryGetProperty("anyOf",out var any))
        {
            if(node==null&&any.EnumerateArray().Any(x=>x.TryGetProperty("type",out var t)&&t.GetString()=="null"))return;
            schema=any[0];
        }
        Invalid Error(string type,string msg)=>Validation(type,msg,loc,node);
        if(schema.TryGetProperty("enum",out var options)&&!options.EnumerateArray().Any(x=>x.ToString()==node?.ToString())||
            schema.TryGetProperty("const",out var fixedValue)&&fixedValue.ToString()!=node?.ToString())throw Error("literal_error","Invalid literal");
        if(!schema.TryGetProperty("type",out var kind))return;
        switch(kind.GetString())
        {
            case "object":
                var obj=node.Object();
                if(!schema.TryGetProperty("properties",out var props))return;
                foreach(var (k,v) in obj)
                {
                    if(!props.TryGetProperty(k,out var p))throw Validation("extra_forbidden","Extra inputs are not permitted",[..loc,k],v);
                    Validate(p,v,[..loc,k]);
                }
                if(schema.TryGetProperty("required",out var keys))
                    foreach(var key in keys.EnumerateArray())if(!obj.ContainsKey(key.GetString()!))throw Validation("missing","Field required",[..loc,key.GetString()!],null);
                if(loc.Length>1||!schema.GetProperty("title").GetString()!.Contains("Patch"))foreach(var p in props.EnumerateObject())
                    if(!obj.ContainsKey(p.Name)&&p.Value.TryGetProperty("default",out var d))obj[p.Name]=JsonNode.Parse(d.GetRawText());
                break;
            case "array":
                var array=node.Array();
                if(schema.TryGetProperty("minItems",out var least)&&array.Count<least.GetInt32()||schema.TryGetProperty("maxItems",out var most)&&array.Count>most.GetInt32())throw new Invalid();
                for(int i=0;i<array.Count;i++)Validate(schema.GetProperty("items"),array[i],[..loc,i]);
                break;
            case "integer":
                long n;
                if(loc[0].ToString()=="body"
                    ?node?.GetValueKind()!=JsonValueKind.Number||!long.TryParse(node.ToString(),out n)
                    :!ApiInput.Integer(node?.ToString(),out n))throw Error("int_parsing","Input should be a valid integer, unable to parse string as an integer");
                if(schema.TryGetProperty("minimum",out var min)&&n<min.GetDecimal())throw Error("greater_than_equal",$"Input should be greater than or equal to {(long)min.GetDecimal()}");
                if(schema.TryGetProperty("maximum",out var max)&&n>max.GetDecimal())throw Error("less_than_equal",$"Input should be less than or equal to {(long)max.GetDecimal()}");
                if(loc[0].ToString()=="query"&&n>int.MaxValue)throw new Invalid();
                break;
            case "string":
                if(node?.GetValueKind()!=JsonValueKind.String)throw Error("string_type","Input should be a valid string");
                var text=node.GetValue<string>();var count=text.EnumerateRunes().Count();
                if(schema.TryGetProperty("minLength",out var lo)&&count<lo.GetInt32()||schema.TryGetProperty("maxLength",out var hi)&&count>hi.GetInt32()||
                    schema.TryGetProperty("pattern",out var pattern)&&!Regex.IsMatch(text,pattern.GetString()!))throw Error("value_error","Invalid string");
                break;
            case "boolean":
                if(node?.GetValueKind() is not (JsonValueKind.True or JsonValueKind.False))throw Error("bool_type","Input should be a valid boolean");
                break;
        }
    }
    internal static async Task<Input> Read(Operation op,HttpRequest request,string role,string actor,CancellationToken ct)
    {
        var model=Schema.GetProperty("paths").GetProperty(op.Path).GetProperty(op.Method.ToLowerInvariant());
        // FastAPI 先解析 JSON 语法，再校验路径与查询；登记采样等专用协议仍按原字节处理。
        var standardBody=op.Method is "POST" or "PATCH" && (op.Pricing||op.Number is 32 or 33 or 39 or 51);
        var json=standardBody?await ApiInput.Json(request.HttpContext):default;
        var q=new Dictionary<string,string>();
        if(op.Number==55&&request.Query.ContainsKey("taskNo")||op.Number==42&&request.Query.Sum(p=>p.Value.Count)!=3)throw new Invalid();
        var issues=new List<object>();
        if(model.TryGetProperty("parameters",out var parameters))
        foreach(var p in parameters.EnumerateArray())
        {
            var key=p.GetProperty("name").GetString()!;
            var source=p.GetProperty("in").GetString()!;
            var spec=p.GetProperty("schema");
            var value=source=="path"?request.RouteValues[key]?.ToString():request.Query.FirstOrDefault(x=>x.Key==key).Value.LastOrDefault();
            if(op.Pricing&&key=="date"&&request.Query[key].Count>1)throw Validation("value_error","invalid_date",["query","date"],value);
            if(value==null)
            {
                if(p.GetProperty("required").GetBoolean())
                {
                    issues.Add(new {type="missing",msg="Field required",loc=new[]{source,key},input=(object?)null});
                    continue;
                }
                if(spec.TryGetProperty("default",out var d))q[key]=d.ToString();
                continue;
            }
            if(source=="path")
            {
                value=value.Replace("%2F","/",StringComparison.OrdinalIgnoreCase);
                if(key is "curveGroupKey" or "itemKey"&&value is "%2e" or "%2e%2e")value=value.Replace("%2e",".");
                if(key=="sourceKey"&&value is "%2E" or "%2E%2E")value=value.Replace("%2E",".");
            }
            try { Validate(spec,JsonValue.Create(value),[source,key]); }
            catch(Invalid error)when(error.Detail is object[] && source=="query")
            {
                issues.AddRange((object[])error.Detail);
                continue;
            }
            q[key]=key is "page" or "pageSize" or "identity" && ApiInput.Integer(value,out var number)
                ?number.ToString(System.Globalization.CultureInfo.InvariantCulture):value;
        }
        if(issues.Count>0)throw new Invalid(detail:issues);
        var body=new JsonObject();
        if(op.Method is "PATCH" or "POST")
        {
            if(op.Number==56)
            {
                var parts=(request.ContentType??"").ToLowerInvariant().Split(';',StringSplitOptions.TrimEntries);
                if(parts[0]!="application/json"||parts.Skip(1).Any(x=>x.StartsWith("charset")&&x.Split('=').Last().Trim(' ','"')!="utf-8")||
                    request.Headers.ContentEncoding.Any(x=>x?.Trim().ToLowerInvariant()!="identity"))throw new Invalid("media_type",415);
            }
            byte[] bytes;
            if(standardBody)
            {
                if(json.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null)throw Validation("missing","Field required",["body"],null);
                if(json.ValueKind!=JsonValueKind.Object)throw Validation("model_attributes_type","Input should be a valid dictionary or object to extract fields from",["body"],null);
                bytes=System.Text.Encoding.UTF8.GetBytes(json.GetRawText());
            }
            else
            {
                using var memory=new MemoryStream();
                var buffer=new byte[8192];int count;
                while((count=await request.Body.ReadAsync(buffer,ct))>0)
                {
                    if(op.Number==56&&memory.Length+count>65536)throw new Invalid("payload_too_large",413);
                    memory.Write(buffer,0,count);
                }
                if(memory.Length==0)throw Validation("missing","Field required",["body"],null);
                bytes=memory.ToArray();
            }
            try
            {
                var settings=new JsonDocumentOptions {MaxDepth=op.Number==56?12:64,AllowDuplicateProperties=op.Number!=56};
                body=JsonNode.Parse(bytes,documentOptions:settings).Object();
                if(op.Number is 34 or 40)
                    foreach(var field in new[]{"nameZh","nameEn"})
                        if(body[field]!=null)body[field]=body.Str(field).Trim();
                if(op.Number is 60 or 62)
                    foreach(var k in new[]{"itemKey","nameZh","nameEn","unit"})
                        if(body[k]!=null)body[k]=body.Str(k).Trim() is {Length:>0} text?text:null;
                if(op.Number!=56)Validate(model.GetProperty("requestBody").GetProperty("content").GetProperty("application/json").GetProperty("schema"),body,["body"]);
            }
            catch(Exception ex)when(ex is JsonException or ArgumentException){throw new Invalid();}
        }
        return new(op,q,body,role,actor);
    }
}
