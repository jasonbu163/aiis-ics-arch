// 项目读写仅提交主表，详情显式加载关联项。
using System.Numerics;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.Project;

internal sealed class ProjectData(SharedContext db)
{
    private const string Select = """
        SELECT id,name,description,status,start_date startDate,end_date endDate,owner,progress,
               created_at createdAt,updated_at updatedAt FROM projects
        """;

    internal async Task<object> Read(long? id, BigInteger skip, BigInteger limit, Dictionary<string, object?>? fields, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        if (fields != null)
        {
            fields.TryAdd("status", "active");
            fields["progress"] = 0;
            id = await store.Insert("projects", fields);
        }
        object data;
        if (id == null)
            data = await ListWindow.Rows(store, Select + " ORDER BY created_at DESC", limit, skip);
        else
        {
            var row = (await store.Rows(Select + " WHERE id=@p0", id)).SingleOrDefault()
                ?? throw FoundationFailure.Business("project_not_found", 400);
            if (fields == null)
            {
                row["tasks"] = await store.Rows("""
                    SELECT id,project_id projectId,name,description,status,priority,start_date startDate,end_date endDate,
                    assignee,created_at createdAt,updated_at updatedAt FROM project_tasks WHERE project_id=@p0
                    """, id);
                row["milestones"] = await store.Rows("""
                    SELECT id,project_id projectId,name,description,due_date dueDate,reached,reached_at reachedAt,
                    created_at createdAt,updated_at updatedAt FROM project_milestones WHERE project_id=@p0
                    """, id);
            }
            data = row;
        }
        await tx.CommitAsync(ct);
        return new { code = 200, message = "success", data };
    }
}
