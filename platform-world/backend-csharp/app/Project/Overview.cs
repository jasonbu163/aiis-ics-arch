// 项目聚合读取同一事务快照。状态按库排序规则分组，再按 Python 字典精确取键。
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
namespace AIIS.Backend.app.Project;

internal sealed record Overview(long Total, long Active, long Completed, double AvgProgress);

internal sealed class ProjectService(SharedContext db)
{
    internal async Task<Overview> Summary(CancellationToken ct)
    {
        var connection = await db.Open(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await using var command = connection.CreateCommand();
        command.Transaction = tx.GetDbTransaction();
        command.CommandText = "SELECT status,COUNT(id) FROM projects GROUP BY status";
        var counts = new Dictionary<string, long>(StringComparer.Ordinal);
        await using (var rows = await command.ExecuteReaderAsync(ct))
            while (await rows.ReadAsync(ct)) counts.Add(rows.GetString(0), rows.GetInt64(1));
        command.CommandText = "SELECT COALESCE(AVG(progress),0) FROM projects";
        var average = Convert.ToDouble(await command.ExecuteScalarAsync(ct));
        await tx.CommitAsync(ct);
        return new(counts.Values.Sum(), counts.GetValueOrDefault("active"), counts.GetValueOrDefault("completed"), average);
    }
}

public sealed class ProjectStats : FoundationEndpoint
{
    protected override string Permission => "project";
    public override void Configure()
    {
        Get(ModuleManifest.Stats);
        Options(o => o.WithName("project_stats_overview_api_api_v1_project_stats_overview_get").WithTags("Project"));
    }
    protected override async Task<object> Execute(Account actor, CancellationToken ct) =>
        new { code = 200, message = "success", data = await Resolve<ProjectService>().Summary(ct) };
}
