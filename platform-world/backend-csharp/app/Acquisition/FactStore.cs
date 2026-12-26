// 所有查询和锁共享本次请求的已核验连接和事务；参数值不插入 SQL 文本。
using System.Data.Common;
using System.Text.Json;
using System.Text;
using static AIIS.Backend.app.Acquisition.Rules;
namespace AIIS.Backend.app.Acquisition;

internal sealed partial class FactStore(DbConnection db, DbTransaction transaction, CancellationToken ct)
{
    private DbCommand Command(string sql, params object?[] args)
    {
        var command = db.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = sql;
        for (int i = 0; i < args.Length; i++)
        {
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@p" + i;
            parameter.Value = args[i] switch
            {
                null => DBNull.Value,
                DateOnly day => day.ToDateTime(TimeOnly.MinValue),
                TimeOnly clock => clock.ToTimeSpan(),
                _ => args[i]!
            };
            command.Parameters.Add(parameter);
        }
        return command;
    }

    internal static byte[]? Key(string? text) => text == null ? null : Encoding.UTF8.GetBytes(text);
    internal async Task<List<Row>> Rows(string sql, params object?[] args)
    {
        await using var cmd = Command(sql, args);
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var rows = new List<Row>();
        while (await r.ReadAsync(ct))
        {
            var row = new Row();
            for (int i = 0; i < r.FieldCount; i++) row[r.GetName(i).ToLowerInvariant()] = r.IsDBNull(i) ? null : r.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }
    internal async Task<Row?> One(string sql, params object?[] args) => (await Rows(sql, args)).SingleOrDefault();
    internal async Task Execute(string sql, params object?[] args)
    {
        await using var cmd = Command(sql, args);
        await cmd.ExecuteNonQueryAsync(ct);
    }
    internal async Task<DateTime> Now() => (await One("SELECT CURRENT_TIMESTAMP(6) AS moment"))!.Time("moment");
    private sealed record Column(string Kind, bool Nullable, string? Collation);
    private sealed record Table(string Pk, string[] Unique, Dictionary<string, Column> Columns);
    private static readonly Dictionary<string, Table> Layout = JsonSerializer.Deserialize<Dictionary<string, Table>>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "app", "Acquisition", "Layout.json")), JsonSerializerOptions.Web)!;
    internal async Task Verify(string op)
    {
        const string R = "acq_plc_source_registry", H = "acq_plc_facts_history", L = "acq_plc_facts_latest";
        const string binding = "plc_id instance_id source_generation", option = "plc_id db_number expires_at";
        Dictionary<string, string> reads = op switch
        {
            "sources" => new() { [R] = binding + " source_type registration_revision created_at updated_at" },
            "options" => new() { [R] = binding, [H] = option, [L] = option + " " + binding },
            "history_options" => new() { [H] = option },
            "latest" or "browse" => new() { [R] = binding + " source_type", [L] = "*" },
            "history" or "detail" => new() { [H] = "id instance_id sample_id plc_id db_number group_id config_revision source_type source_generation source_seq sampled_at stored_at points_json expires_at" + (op == "detail" ? " ingest_contract" : "") },
            _ => []
        };
        var tables = reads.Count == 0 ? Layout.Keys.ToArray() : reads.Keys.ToArray();
        var names = string.Join(",", tables.Select(t => "'" + t + "'"));
        var cols = await Rows($"SELECT c.table_name,c.column_name,c.column_type,c.is_nullable,c.collation_name,c.extra,c.column_default,t.engine FROM information_schema.columns c JOIN information_schema.tables t USING(table_schema,table_name) WHERE c.table_schema=DATABASE() AND c.table_name IN ({names})");
        var indexes = await Rows($"SELECT table_name,index_name,GROUP_CONCAT(column_name ORDER BY seq_in_index) AS parts FROM information_schema.statistics WHERE table_schema=DATABASE() AND non_unique=0 AND table_name IN ({names}) GROUP BY table_name,index_name HAVING COUNT(sub_part)=0");
        var serverVersion = (await One("SELECT VERSION() AS v"))!.Text("v");
        if (serverVersion is null || serverVersion.Contains("MariaDB", StringComparison.OrdinalIgnoreCase) ||
            !Version.TryParse(serverVersion.Split('-', '+')[0], out var mysql) ||
            mysql.Major != 8 || mysql < new Version(8, 0, 17)) throw Unavailable();
        foreach (var name in tables)
        {
            var table = Layout[name];
            var required = reads.GetValueOrDefault(name, "*").Split(' ');
            var actual = cols.Where(c => c.Text("table_name") == name).ToDictionary(c => c.Text("column_name")!);
            foreach (var (key, column) in table.Columns)
            {
                if (required[0] != "*" && !required.Contains(key)) continue;
                if (!actual.TryGetValue(key, out var c) || c.Text("engine") != "InnoDB" || c.Text("column_type")!.ToLowerInvariant() != column.Kind ||
                    (c.Text("is_nullable") == "YES") != column.Nullable || column.Collation != null && column.Collation != c.Text("collation_name") ||
                    reads.Count == 0 && name == H && (key == "id" && !c.Text("extra")!.Contains("auto_increment") ||
                    key == "ingest_contract" && (c["column_default"] != null || c.Text("extra") != ""))) throw Unavailable();
            }
            var indexesForTable = indexes.Where(i => i.Text("table_name") == name).ToArray();
            if (!indexesForTable.Any(i => i.Text("index_name") == "PRIMARY" && i.Text("parts") == table.Pk) ||
                reads.Count == 0 && !indexesForTable.Where(i => i.Text("index_name") != "PRIMARY").Select(i => i.Text("parts")).ToHashSet().SetEquals(table.Unique))
                throw Unavailable();
        }
        if (reads.Count == 0 && (await One("SELECT ready FROM acq_consumption_activation WHERE id=1 FOR SHARE"))?.Long("ready") != 1) throw Unavailable();
    }
}

internal sealed class Row : Dictionary<string, object?>
{
    internal string? Text(string key) => this[key] is byte[] bytes ? Encoding.UTF8.GetString(bytes) : this[key]?.ToString();
    internal long Long(string key) => Convert.ToInt64(this[key]);
    internal DateTime Time(string key) => (DateTime)this[key]!;
    internal string? Wire(string key) => this[key] == null ? null : Stamp(Time(key));
}
