// 用户公开投影不含口令。管理员与主管的目标范围、字段限制按当前主体判断。
using AIIS.Backend.Infrastructure.Persistence;
namespace AIIS.Backend.app.User.Management;

internal sealed class UserData(SharedContext db)
{
    private const string Select = """
        SELECT id,username,name,role,phone,email,is_active isActive,
               IF(is_active,'active','inactive') status,created_at createdAt,updated_at updatedAt FROM users
        """;

    internal async Task<object> List(string? name, string? role, long page, long size, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        const string filter = " WHERE (@p0 IS NULL OR LOWER(username) LIKE LOWER(@p0)) AND (@p1 IS NULL OR role=@p1)";
        var pattern = string.IsNullOrEmpty(name) ? null : "%" + name + "%";
        if (role == "") role = null;
        var total = await store.Scalar("SELECT COUNT(*) FROM users" + filter, pattern, role);
        var items = await store.Rows(Select + filter + " LIMIT @p2 OFFSET @p3", pattern, role, size, (page - 1) * size);
        await tx.CommitAsync(ct);
        return new FoundationResult(new { items, total, page, pageSize = size });
    }

    internal static void CheckUpdate(Account actor, long id, string role, Dictionary<string, object?> patch)
    {
        if (patch.Remove("status", out var status)) patch["is_active"] = status is "active";
        bool changingRole = patch.TryGetValue("role", out var replacement);
        if (actor.Id == id && (changingRole || patch.ContainsKey("is_active")))
            throw FoundationFailure.Business("cannot_operate_self");
        if (changingRole && actor.Role != "admin") throw FoundationFailure.Business("cannot_manage_user_role");
        if (actor.Id != id) ManagementRules.GuardTarget(actor, id, role, false);
        if (changingRole && replacement is "admin") throw FoundationFailure.Business("cannot_create_admin");
        if (changingRole && replacement is not ("supervisor" or "operator"))
            throw FoundationFailure.Business("cannot_manage_user_role");
    }

    internal async Task<object> GetOrSave(Account actor, long? id, Dictionary<string, object?>? values, bool profile, CancellationToken ct)
    {
        var store = new FoundationStore(db, ct);
        await using var tx = await store.Begin();
        bool create = id == null;
        if (create)
        {
            values!.TryAdd("role", "operator");
            var role = (string)values["role"]!;
            if (actor.Role == "supervisor" && role != "operator") throw FoundationFailure.Business("cannot_manage_user_role");
            if (actor.Role is not ("supervisor" or "admin")) throw FoundationFailure.Business("target_user_not_manageable");
            if (role == "admin") throw FoundationFailure.Business("cannot_create_admin");
            if (role is not ("supervisor" or "operator")) throw FoundationFailure.Business("cannot_manage_user_role");
            if (await store.Scalar("SELECT id FROM users WHERE username=@p0", values["username"]) != 0)
                throw FoundationFailure.Business("username_already_exists", 400);
            var password = (string)values["password"]!;
            ManagementRules.ValidatePassword(password);
            values["password"] = BCrypt.Net.BCrypt.HashPassword(password, BCrypt.Net.BCrypt.GenerateSalt(12, 'b'));
            values["is_active"] = true;
            id = await store.Insert("users", values);
        }
        else if (values != null)
        {
            var current = (await store.Rows("SELECT role FROM users WHERE id=@p0 FOR UPDATE", id)).SingleOrDefault()
                ?? throw FoundationFailure.Missing("用户不存在");
            if (!profile) CheckUpdate(actor, id!.Value, (string)current["role"]!, values);
            await store.Update("users", id!.Value, values);
        }
        var data = (await store.Rows(Select + " WHERE id=@p0", id)).SingleOrDefault() ?? throw FoundationFailure.Missing("用户不存在");
        if (profile) data.Remove("updatedAt");
        await tx.CommitAsync(ct);
        return new FoundationResult(data, create ? "创建成功" : values == null ? "success" : "更新成功");
    }
}
