// 字典写入按列校验。更新只传显式提供的列，错误顺序与公开、兼容路由一致。
using System.Globalization;
using System.Text;
using System.Text.Json;
using AIIS.Backend.app.User.Management;

namespace AIIS.Backend.app.SystemDictionary;

internal static class DictionaryInput
{
    internal static Dictionary<string, object?> Read(JsonElement body, bool child, bool update)
    {
        if (body.ValueKind != JsonValueKind.Object) return new FoundationInput(body).Read();
        Dictionary<string, object?> values = [];
        List<object> errors = [];
        void Field(string column, int limit, bool required = false, string? alias = null)
        {
            var name = alias ?? column;
            if (!body.TryGetProperty(name, out var input))
            {
                if (!body.TryGetProperty(column, out input))
                {
                    if (required && !update)
                        errors.Add(new { type = "missing", loc = new[] { "body", name }, msg = "Field required", input = body });
                    return;
                }
                name = column;
            }
            var loc = new[] { "body", name };
            void Invalid(string reason) => errors.Add(new { type = "value_error", loc, msg = "Value error, " + reason, input, ctx = new { error = new { } } });
            if (input.ValueKind == JsonValueKind.Null && column is "description" or "remark") values[column] = null;
            else if (input.ValueKind == JsonValueKind.Null && update) Invalid("null is not allowed");
            else if (column is "sort" or "dict_id")
            {
                if (input.ValueKind is JsonValueKind.True or JsonValueKind.False) values[column] = input.GetBoolean() ? 1 : 0;
                else if (input.ValueKind is not (JsonValueKind.Number or JsonValueKind.String))
                    errors.Add(new { type = "int_type", loc, msg = "Input should be a valid integer", input });
                else if (!decimal.TryParse(input.ToString(), NumberStyles.Integer | NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var number))
                    errors.Add(new { type = "int_parsing", loc, msg = "Input should be a valid integer, unable to parse string as an integer", input });
                else if (decimal.Truncate(number) != number)
                    errors.Add(new { type = "int_from_float", loc, msg = "Input should be a valid integer, got a number with a fractional part", input });
                else if (number is < int.MinValue or > int.MaxValue) Invalid("outside signed INT range");
                else values[column] = (int)number;
            }
            else if (input.ValueKind != JsonValueKind.String)
                errors.Add(new { type = "string_type", loc, msg = "Input should be a valid string", input });
            else if (input.GetString()!.EnumerateRunes().Count() > limit) Invalid("text exceeds column length");
            else values[column] = input.GetString();
        }

        if (child)
        {
            if (!update) Field("dict_id", 0, true, "dictId");
            Field("label", 100, true);
            Field("value", 100, true);
            Field("sort", 0);
            Field("status", 20);
            Field("remark", 500);
        }
        else
        {
            if (!update) Field("dict_type", 50, true, "dictType");
            Field("dict_name", 100, true, "dictName");
            Field("description", 500);
            Field("status", 20);
        }
        if (errors.Count > 0) throw new FoundationFailure(422, new { detail = errors });
        return values;
    }
}
