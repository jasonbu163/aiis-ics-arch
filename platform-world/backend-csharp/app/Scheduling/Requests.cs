// 端点请求投影。选填日期按业务日解析，时点必须明确给出偏移量。
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using AIIS.Backend.app.Plan.Workflow;
namespace AIIS.Backend.app.Scheduling;

internal sealed partial class RequestFields
{
    private Dictionary<string, JsonElement> Items()
    {
        var values = new Dictionary<string, JsonElement>();
        var v = Get("items");
        if (v.ValueKind == JsonValueKind.Undefined) return values;
        if (v.ValueKind != JsonValueKind.Object)
        {
            Error("items", "dict_type", "Input should be a valid dictionary", v);
            return values;
        }
        foreach (var p in v.EnumerateObject())
        {
            if (!Regex.IsMatch(p.Name, Key.TrimEnd('$') + @"\z"))
                Error("items", "string_pattern_mismatch", $"String should match pattern '{Key}'", p.Name,
                    new { pattern = Key }, p.Name, "[key]");
            if (p.Value.ValueKind is not (JsonValueKind.Number or JsonValueKind.String or JsonValueKind.Null))
            {
                Error("items", "string_type", "Input should be a valid string", p.Value, null, p.Name, "str");
                Error("items", "int_type", "Input should be a valid integer", p.Value, null, p.Name, "int");
                Error("items", "float_type", "Input should be a valid number", p.Value, null, p.Name, "float");
            }
            values[p.Name] = p.Value;
        }
        if (values.Count > 256) Error("items", "too_long", $"Dictionary should have at most 256 items after validation, not {values.Count}", v,
            new { field_type = "Dictionary", max_length = 256, actual_length = values.Count });
        return values;
    }

    private RecordChange Record(bool patch, bool integration)
    {
        var date = patch ? default : Date("date").GetValueOrDefault();
        var version = patch ? null : Integer("versionId", null, positive: true);
        var remark = patch ? null : Text("remark", 500);
        var items = Items();
        var changes = new List<ShiftChange>();
        var shifts = Get("shifts", !patch);
        if (shifts.ValueKind == JsonValueKind.Array)
        {
            if (!patch && shifts.GetArrayLength() == 0)
                Error("shifts", "too_short", "List should have at least 1 item after validation, not 0", shifts,
                    new { field_type = "List", min_length = 1, actual_length = 0 });
            foreach (var row in shifts.EnumerateArray())
            {
                var child = new RequestFields(row, issues, "body", "shifts", changes.Count);
                changes.Add(new(child.Text("shiftCode", 50, true, pattern: Code)!, patch ? 0 :
                    child.Integer("teamId", required: true, positive: true).GetValueOrDefault(), child.Items()));
                child.Complete();
            }
        }
        else if (shifts.ValueKind != JsonValueKind.Undefined) Error("shifts", "list_type", "Input should be a valid list", shifts);
        return new(date, version, remark, integration ? Text("externalRef", 128, true, true) : null, items, changes);
    }

    private DateTime Instant()
    {
        var v = Get("at", true);
        if (v.ValueKind == JsonValueKind.Undefined) return default;
        var raw = v.ToString();
        if (!Regex.IsMatch(raw, @"\A[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})\z"))
            Invalid("at", v, "Expected an RFC 3339 date-time with an explicit offset");
        else
        {
            raw = Regex.Replace(raw, @"(\.[0-9]{6})[0-9]+", "$1");
            try { return Validators.Time(raw, "at")!.Value; }
            catch (AIIS.Backend.Common.Errors.TaskFailure) { Invalid("at", v, "Timestamp outside the Shanghai storage range"); }
        }
        return default;
    }

    private DateOnly Month()
    {
        var v = Get("month", true);
        const string pattern = @"^\d{4}-(0[1-9]|1[0-2])$";
        if (v.ValueKind == JsonValueKind.Undefined) return default;
        if (!Regex.IsMatch(v.ToString(), pattern))
        {
            Error("month", "string_pattern_mismatch", $"String should match pattern '{pattern}'", v, new { pattern });
            return default;
        }
        if (!DateOnly.TryParseExact(v + "-01", "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
            throw ScheduleFailure.Invalid("Invalid calendar month");
        return day;
    }

    private int Order() => Integer("sortOrder").GetValueOrDefault();

    private Team TeamInput()
    {
        var status = Choice("status", "active", "inactive");
        return new(0, Text("teamName", 50, true, true)!, Text("leader", 50), Integer("members").GetValueOrDefault(), Text("phone", 20), status);
    }

    private Field FieldInput()
    {
        var enabled = Flag("enabled", true);
        return new(0, Text("fieldKey", 64, true, pattern: Key)!, Text("labelZh", 120, true, true)!, Text("labelEn", 120, true, true)!,
            Choice("valueType", "string", "number", "string"), Choice("valueScope", "record", "shift"),
            Flag("multiline", false), Flag("required", false), enabled, Flag("showInList", false), Order());
    }

    private Shift ShiftInput()
    {
        var enabled = Flag("enabled", true);
        return new(0, 0, Text("shiftCode", 50, true, pattern: Code)!, Text("shiftName", 100, true, true)!,
            Clock("startTime"), Clock("endTime"), Offset(), enabled, Order());
    }

    internal static (int Id, object? Input) Parse(Operation op, HttpRequest request, JsonElement body)
    {
        var errors = new List<object>();
        var id = 0;
        if (op.Path.Contains("{id}"))
        {
            var path = new RequestFields(JsonSerializer.SerializeToElement(new { id = request.RouteValues["id"] }), errors, "path");
            id = path.Integer("id", min: int.MinValue).GetValueOrDefault();
        }
        var get = op.Method == "GET";
        var f = new RequestFields(get ? JsonSerializer.SerializeToElement(Validators.Parameters(request)) : body, errors, get ? "query" : "body");
        object? input = op.Name switch
        {
            "calendar" => f.Month(),
            "effective" or "public_effective" => f.Date("date"),
            "current_shift" => f.Instant(),
            "records" or "public_records" => new RecordFilter(f.Date("startDate", false), f.Date("endDate", false), f.Text("source", 64),
                f.Integer("page", 1, 1, 1000000)!.Value, f.Integer("pageSize", 20, 1, 100)!.Value),
            "push" or "create" or "patch" => f.Record(op.Name == "patch", op.Name == "push"),
            "new_version" or "save_version" or "copy_version" => new Edition(0, f.Text("versionCode", 50, true, pattern: Code)!,
                f.Text("name", 100, true, true)!, f.Text("remark", 500), null, null, false, []),
            "activate" => f.Date("effectiveFrom"),
            "disable" => f.Date("disabledFrom"),
            "add_shift" or "save_shift" => f.ShiftInput(),
            "toggle_shift" or "toggle_field" => f.Flag("enabled"),
            "add_team" or "save_team" => f.TeamInput(),
            "toggle_team" => f.Choice("status", "active", "inactive"),
            "add_field" or "save_field" => f.FieldInput(),
            _ => null
        };
        if (!get || op.Name is "records" or "public_records") f.Complete();
        if (errors.Count > 0) throw new RequestIssues(errors);
        return (id, input);
    }
}
