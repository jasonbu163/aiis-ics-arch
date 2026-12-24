// SPC 使用全部测点的总体方差和异常标记，控制限只取完整子组。
using System.Globalization;
using MySql.Data.MySqlClient;
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.Quality;

internal sealed record Measurement(long Id, string CoilNo, string? Grade, string Value, string Time, string? Operator, bool IsNormal);
internal sealed class SpcService(SharedContext db)
{
    // 对齐 date.fromisoformat：日历日期及 ISO 周日期。其他值仍按原始闭区间查询。
    internal static string? NextDate(string? input)
    {
        if (input is null) return null;
        if (!DateOnly.TryParseExact(input, ["yyyy-MM-dd", "yyyyMMdd"], CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
        {
            var match = System.Text.RegularExpressions.Regex.Match(input, @"\A([0-9]{4})(-?)W([0-9]{2})(?:\2([1-7]))?\z");
            if (!match.Success) return null;
            var year = int.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture);
            var week = int.Parse(match.Groups[3].Value, CultureInfo.InvariantCulture);
            var day = match.Groups[4].Success ? int.Parse(match.Groups[4].Value, CultureInfo.InvariantCulture) : 1;
            if (year == 0 || week == 0 || week > ISOWeek.GetWeeksInYear(year)) return null;
            var monday = DateOnly.FromDateTime(ISOWeek.ToDateTime(year, week, DayOfWeek.Monday));
            if (monday.DayNumber + day > DateOnly.MaxValue.DayNumber) return null;
            date = monday.AddDays(day - 1);
        }
        return date == DateOnly.MaxValue ? null : date.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
    }

    internal async Task<object> Read(string item, string? grade, string? start, string? end, int? size, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        var next = NextDate(end);
        var comparison = next is null ? "<=" : "<";
        List<Dictionary<string, object?>> rows;
        try
        {
            rows = await store.Rows($"""
                SELECT id,coil_no,grade,CAST(value AS CHAR) measurement,measured_at,operator,is_normal
                FROM quality_spc_measurements
                WHERE item=@p0 AND (@p1 IS NULL OR grade=@p1)
                AND (@p2 IS NULL OR measured_at>=@p2) AND (@p3 IS NULL OR measured_at{comparison}@p3) ORDER BY measured_at
                """, item, grade == "" ? null : grade, start == "" ? null : start, next ?? (end == "" ? null : end));
        }
        catch (MySqlException error) when (error.Number == 1525)
        {
            throw InvalidDateComparison();
        }
        var values = rows.Select(row => new Measurement(Convert.ToInt64(row["id"]), (string)row["coil_no"]!, row["grade"] as string,
            (string)row["measurement"]!, (string)row["measured_at"]!, row["operator"] as string, Convert.ToBoolean(row["is_normal"]))).ToArray();
        return new FoundationResult(size.HasValue ? Stats(item, values, size.Value) : values);
    }

    // MySQL 严格模式拒绝时间比较时只返回固定脱敏错误，其他数据库故障继续由公共层处理。
    internal static FoundationFailure InvalidDateComparison() => new(500, new
    {
        code = 500,
        message = "服务器内部错误",
        detail = "服务器内部错误，请稍后重试",
        timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
    });

    internal static object Stats(string item, Measurement[] points, int size)
    {
        (double baseline, double upper, double lower) = item switch
        {
            "width" => (1250d, 1255d, 1245d),
            "tensile" => (520d, 560d, 480d),
            "yield" => (360d, 395d, 325d),
            "hardness" => (180d, 210d, 150d),
            "elongation" => (28d, 35d, 21d),
            _ => (2.5d, 2.55d, 2.45d)
        };
        var values = points.Select(p => double.Parse(p.Value, CultureInfo.InvariantCulture)).ToArray();
        var count = values.Length;
        double mean = count == 0 ? baseline : values.Average();
        double sigma = count == 0 ? 0 : Math.Sqrt(values.Sum(x => (x - mean) * (x - mean)) / count);
        var groups = values.Chunk(size).Where(a => a.Length == size).ToArray();
        double center = groups.Length == 0 ? mean : groups.Average(g => g.Average());
        double span = groups.Length == 0 ? 0 : groups.Average(g => g.Max() - g.Min()) * (size switch { 2 => 1.880, 3 => 1.023, 4 => 0.729, _ => 0.577 });
        static string Format(double v, int digits = 4) => decimal.Round(decimal.Parse(v.ToString("R", CultureInfo.InvariantCulture), NumberStyles.Float, CultureInfo.InvariantCulture), digits, MidpointRounding.ToEven)
            .ToString("F" + digits, CultureInfo.InvariantCulture);
        return new
        {
            cp = count == 0 ? "0" : Format(sigma > 0 ? (upper - lower) / (6 * sigma) : 0, 3),
            cpk = count == 0 ? "0" : Format(sigma > 0 ? Math.Min(upper - mean, mean - lower) / (3 * sigma) : 0, 3),
            sigma = count == 0 ? "0" : Format(sigma),
            defectRate = count == 0 ? "0" : Format((double)points.Count(p => !p.IsNormal) / count * 100, 3),
            mean = Format(mean),
            ucl = Format(center + span),
            lcl = Format(center - span),
            usl = Format(upper),
            lsl = Format(lower)
        };
    }
}

public abstract class SpcEndpoint : FoundationEndpoint
{
    protected override string Permission => "quality";
    protected abstract bool Stats { get; }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<SpcService>().Read(Param("item") ?? "thickness", Param("grade"), Param("startDate"), Param("endDate"),
            Stats ? (int)Numbers(("subgroupSize", 5, 2, 5))[0] : null, ct);
}
