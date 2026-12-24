// 模块内固定请求合同同时用于 Swagger 与输入校验。动态字典的键不进行大小写转换。
using AIIS.Backend.Common.Errors;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.Common.Time;
using Data = System.Collections.Generic.Dictionary<string, object?>;
namespace AIIS.Backend.app.Maintenance;

internal sealed record Inputs(Data Query, Data Body)
{
    private static readonly JsonElement Schema = JsonSerializer.Deserialize<JsonElement>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "app", "Maintenance", "Contract.json")));
    internal static readonly TimeZoneInfo Shanghai = TimeZoneInfo.FindSystemTimeZoneById(BusinessTime.Zone);
    private static JsonElement Resolve(JsonElement schema) => schema.TryGetProperty("$ref", out var r)
        ? Schema.GetProperty("components").GetProperty("schemas").GetProperty(r.GetString()!.Split('/')[^1]) : schema;

    internal static Inputs Parse(Operation op, HttpRequest request, JsonElement body)
    {
        var spec = Schema.GetProperty("paths").GetProperty(op.Path).GetProperty(op.Method.ToLowerInvariant());
        var query = new Data();
        var payload = new Data();
        var errors = new List<object>();
        var raw = AIIS.Backend.app.Plan.Workflow.Validators.Parameters(request);
        var allowed = new HashSet<string>();
        if (spec.TryGetProperty("parameters", out var parameters))
            foreach (var parameter in parameters.EnumerateArray())
            {
                var key = parameter.GetProperty("name").GetString()!;
                var source = parameter.GetProperty("in").GetString()!;
                if (source == "query") allowed.Add(key);
                var value = source == "path" ? request.RouteValues[key]?.ToString() : raw.GetValueOrDefault(key);
                if (value == null)
                {
                    if (parameter.GetProperty("required").GetBoolean()) errors.Add(new { type = "missing", loc = new[] { source, key }, msg = "Field required", input = (object?)null });
                    continue;
                }
                query[key] = ConvertValue(op, parameter.GetProperty("schema"), JsonSerializer.SerializeToElement(value), [source, key], errors);
            }
        if (op.Public && op.Method == "GET" && !op.Config && !op.Path.EndsWith("/{id}"))
            foreach (var pair in raw.Where(x => !allowed.Contains(x.Key)))
                errors.Add(new { type = "extra_forbidden", loc = new[] { "query", pair.Key }, msg = "Extra inputs are not permitted", input = pair.Value });
        if (op.Group == "logs" && !op.Public && raw.Keys.Any(x => x is "maintenanceId" or "maintenance_id" or "equipmentName" or "equipment_name"))
            errors.Add(new { type = "value_error", loc = new[] { "query" }, msg = "Value error, Retired maintenance item filter", input = raw, ctx = new { error = new { } } });
        if (spec.TryGetProperty("requestBody", out var content))
        {
            if (body.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined)
                errors.Add(new { type = "missing", loc = new[] { "body" }, msg = "Field required", input = (object?)null });
            else payload = ReadObject(op, Resolve(content.GetProperty("content").GetProperty("application/json").GetProperty("schema")), body, ["body"], errors);
        }
        if (errors.Count > 0) throw new Rejected(422, errors);
        return new(query, payload);
    }

    private static Data ReadObject(Operation op, JsonElement schema, JsonElement body, object[] loc, List<object> errors)
    {
        var result = new Data();
        if (body.ValueKind != JsonValueKind.Object)
        {
            errors.Add(new { type = "model_attributes_type", loc, msg = "Input should be a valid dictionary or object to extract fields from", input = body });
            return result;
        }
        if (op.Group == "logs" && body.EnumerateObject().Any(x => x.Name is "maintenanceId" or "maintenanceName" or "maintenanceCode" or "maintenance_id" or "maintenance_name" or "maintenance_code"))
        {
            errors.Add(new { type = "value_error", loc, msg = "Value error, Retired maintenance item field", input = body, ctx = new { error = new { } } });
            return result;
        }
        var names = new HashSet<string>();
        foreach (var prop in schema.GetProperty("properties").EnumerateObject())
        {
            var name = prop.Name;
            if (!body.TryGetProperty(name, out var v))
            {
                name = JsonNamingPolicy.SnakeCaseLower.ConvertName(name);
                if (!body.TryGetProperty(name, out v))
                {
                    if (schema.TryGetProperty("required", out var required) && required.EnumerateArray().Any(x => x.GetString() == prop.Name))
                        errors.Add(new { type = "missing", loc = loc.Append(prop.Name), msg = "Field required", input = body });
                    else if (op.Config && prop.Value.TryGetProperty("default", out var fallback)) result[prop.Name] = ConvertValue(op, prop.Value, fallback, [.. loc, prop.Name], errors);
                    continue;
                }
            }
            names.Add(name);
            result[prop.Name] = ConvertValue(op, prop.Value, v, [.. loc, name], errors);
        }
        if (schema.TryGetProperty("additionalProperties", out var extra) && extra.ValueKind == JsonValueKind.False)
            foreach (var p in body.EnumerateObject().Where(p => !names.Contains(p.Name)))
                errors.Add(new { type = "extra_forbidden", loc = loc.Append(p.Name), msg = "Extra inputs are not permitted", input = p.Value });
        return result;
    }

    private static object? ConvertValue(Operation op, JsonElement schema, JsonElement input, object[] loc, List<object> errors)
    {
        object? Fail(string type, string msg, object? ctx = null)
        {
            errors.Add(ctx == null ? new { type, loc, msg, input } : new { type, loc, msg, input, ctx });
            return null;
        }
        object? Error(string message) => Fail("value_error", "Value error, " + message, new { error = new { } });
        var key = (string)loc[^1];
        if (schema.TryGetProperty("anyOf", out var choices))
        {
            if (input.ValueKind == JsonValueKind.Null) return null;
            schema = choices[0];
        }
        var raw = input.ToString();
        switch (schema.GetProperty("type").GetString())
        {
            case "object":
                return input.ValueKind == JsonValueKind.Object ? input.Deserialize<Dictionary<string, JsonElement>>() :
                    Fail("dict_type", "Input should be a valid dictionary");
            case "array":
                if (input.ValueKind != JsonValueKind.Array) return Fail("list_type", "Input should be a valid list");
                return input.EnumerateArray().Select((v, i) => ReadObject(op, Resolve(schema.GetProperty("items")), v, [.. loc, i], errors)).ToList();
            case "boolean":
                if (raw.ToLowerInvariant() is "true" or "1" or "on" or "yes" or "y" or "t") return true;
                if (raw.ToLowerInvariant() is "false" or "0" or "off" or "no" or "n" or "f") return false;
                return Fail("bool_type", "Input should be a valid boolean");
            case "integer":
                if (op.Group == "type-configs" && (input.ValueKind != JsonValueKind.Number || !input.TryGetInt64(out _)))
                    return Fail("int_type", "Input should be a valid integer");
                decimal n;
                if (input.ValueKind == JsonValueKind.String)
                {
                    if (!ApiInput.Integer(raw, out var parsed))
                        return Fail("int_parsing", "Input should be a valid integer, unable to parse string as an integer");
                    n = parsed;
                }
                else if (!decimal.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out n) || n != decimal.Truncate(n))
                    return Fail("int_parsing", "Input should be a valid integer, unable to parse string as an integer");
                if (schema.TryGetProperty("minimum", out var min) && n < min.GetDecimal())
                    return Fail("greater_than_equal", $"Input should be greater than or equal to {(long)min.GetDecimal()}", new { ge = min.GetDecimal() });
                if (schema.TryGetProperty("maximum", out var max) && n > max.GetDecimal())
                    return Fail("less_than_equal", $"Input should be less than or equal to {(long)max.GetDecimal()}", new { le = max.GetDecimal() });
                if (n < int.MinValue || n > int.MaxValue) return Fail("int_parsing_size", "Unable to parse input string as an integer, exceeded maximum size");
                return (int)n;
        }
        if (key is "taskNo" or "task_no")
        {
            if (input.ValueKind != JsonValueKind.String || raw.Trim().Any(c => c > 127)) return Error("Invalid taskNo");
            raw = raw.Trim().ToUpperInvariant();
        }
        if (schema.TryGetProperty("format", out var format))
        {
            if (format.GetString() == "date")
            {
                if (!DateOnly.TryParseExact(raw, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
                    return Error("Expected a YYYY-MM-DD date string");
                return day;
            }
            var aware = Regex.IsMatch(raw, @"^[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]+)?(?:[Zz]|[+-][0-9]{2}:[0-9]{2})$");
            if (!aware && (op.Public || op.Group != "stop-records")) return Error("Expected an RFC 3339 timestamp string with an offset");
            raw = Regex.Replace(raw, @"(\.[0-9]{6})[0-9]+", "$1");
            if (aware && DateTimeOffset.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var instant))
                return TimeZoneInfo.ConvertTime(instant, Shanghai).DateTime;
            if (!aware && DateTime.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var time)) return time;
            return Error("Expected an RFC 3339 timestamp string with an offset");
        }
        if (schema.TryGetProperty("enum", out var options))
        {
            var values = options.EnumerateArray().Select(v => v.GetString()).ToArray();
            if (values.Contains(raw)) return raw;
            var expected = string.Join(", ", values[..^1].Select(v => "'" + v + "'")) + " or '" + values[^1] + "'";
            return Fail("literal_error", "Input should be " + expected, new { expected });
        }
        if (input.ValueKind != JsonValueKind.String) return Fail("string_type", "Input should be a valid string");
        if (key != "status" && schema.TryGetProperty("minLength", out _)) raw = raw.Trim();
        if (schema.TryGetProperty("minLength", out var low) && raw.Length < low.GetInt32()) return Fail("string_too_short", "String should have at least 1 character", new { min_length = 1 });
        if (schema.TryGetProperty("maxLength", out var high) && raw.EnumerateRunes().Count() > high.GetInt32())
            return Fail("string_too_long", $"String should have at most {high} characters", new { max_length = high.GetInt32() });
        if (schema.TryGetProperty("pattern", out var pattern) && !Regex.IsMatch(raw, pattern.GetString()!.TrimEnd('$') + @"\z"))
            return Fail("string_pattern_mismatch", $"String should match pattern '{pattern}'", new { pattern = pattern.GetString() });
        return raw;
    }
}
