// 资料口令与后台重置共用强度规则。绝不记录或回显口令。
using System.Text;
using System.Text.Json;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.User.Management;

internal sealed class PasswordInput(string? oldPassword, string? newPassword)
{
    internal string? Old => oldPassword;
    internal string? New => newPassword;

    internal static PasswordInput Parse(JsonElement body, bool own)
    {
        if (body.ValueKind != JsonValueKind.Object)
        {
            bool missing = body.ValueKind is JsonValueKind.Null or JsonValueKind.Undefined;
            throw new FoundationFailure(422, new
            {
                detail = new[] { new
            {
                type = missing ? "missing" : "model_attributes_type", loc = new[] { "body" },
                msg = missing ? "Field required" : "Input should be a valid dictionary or object to extract fields from",
                input = (object?)null
            } }
            });
        }
        var errors = new List<object>();
        string? Read(string key, string alias)
        {
            if (!body.TryGetProperty(key, out var field) && !body.TryGetProperty(alias, out field)) return null;
            if (field.ValueKind is JsonValueKind.Null or JsonValueKind.String) return field.GetString();
            errors.Add(new
            {
                type = "string_type",
                loc = new[] { "body", body.TryGetProperty(key, out _) ? key : alias },
                msg = "Input should be a valid string",
                input = (object?)null
            });
            return null;
        }
        var value = new PasswordInput(own ? Read("oldPassword", "old_password") : null, Read("newPassword", "new_password"));
        if (errors.Count > 0) throw new FoundationFailure(422, new { detail = errors });
        return value;
    }
}

internal static class ManagementRules
{
    internal static void GuardTarget(Account actor, long id, string role, bool delete)
    {
        if (actor.Id == id) throw FoundationFailure.Business(delete ? "cannot_delete_self" : "cannot_operate_self");
        if (role == "admin" && delete) throw FoundationFailure.Business("cannot_delete_admin");
        if ((actor.Role == "admin" && role != "admin") || (actor.Role == "supervisor" && role == "operator")) return;
        throw FoundationFailure.Business("target_user_not_manageable");
    }

    internal static void ValidatePassword(string? password)
    {
        const string key = "invalid_password_policy";
        if (string.IsNullOrEmpty(password)) throw FoundationFailure.Business(key, 400);
        if (password.EnumerateRunes().Count() < 8) throw FoundationFailure.Business(key, 400, "密码长度至少 8 位");
        if (!password.Any(char.IsAsciiLetter)) throw FoundationFailure.Business(key, 400, "密码必须包含字母");
        if (!password.EnumerateRunes().Any(Rune.IsDigit)) throw FoundationFailure.Business(key, 400, "密码必须包含数字");
        // bcrypt 5 不接受超过 72 字节的口令，禁止静默截断。
        if (Encoding.UTF8.GetByteCount(password) > 72) throw new FoundationFailure(500,
            new
            {
                code = 500,
                message = "服务器内部错误",
                detail = "服务器内部错误，请稍后重试",
                timestamp = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()
            });
    }
}

internal sealed class ManagementService(SharedContext db)
{
    internal async Task<FoundationResult> Change(Account actor, long id, PasswordInput? input, bool own, CancellationToken ct)
    {
        var connection = await db.Open(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await using var command = connection.CreateCommand();
        command.Transaction = tx.GetDbTransaction();
        command.CommandText = "SELECT role,password FROM users WHERE id=@id FOR UPDATE";
        command.Parameters.Add(new MySqlParameter("@id", id));
        await using (var row = await command.ExecuteReaderAsync(ct))
        {
            if (!await row.ReadAsync(ct)) throw FoundationFailure.Missing("用户不存在");
            if (own)
            {
                if (string.IsNullOrEmpty(input!.Old)) throw FoundationFailure.Business("old_password_required", 400);
                if (Encoding.UTF8.GetByteCount(input.Old) > 72 || !BCrypt.Net.BCrypt.Verify(input.Old, row.GetString(1)))
                    throw FoundationFailure.Business("old_password_incorrect", 400);
            }
            else ManagementRules.GuardTarget(actor, id, row.GetString(0), input is null);
        }

        if (input is null)
            command.CommandText = "UPDATE users SET is_active=0,updated_at=NOW() WHERE id=@id AND is_active<>0";
        else
        {
            ManagementRules.ValidatePassword(input.New);
            var hash = BCrypt.Net.BCrypt.HashPassword(input.New!, BCrypt.Net.BCrypt.GenerateSalt(12, 'b'));
            command.CommandText = "UPDATE users SET password=@hash,updated_at=NOW() WHERE id=@id";
            command.Parameters.Add(new MySqlParameter("@hash", hash));
        }
        await command.ExecuteNonQueryAsync(ct);
        await tx.CommitAsync(ct);
        return input is null ? new(null, "删除成功") : new(new { requiresRelogin = true }, own ? "修改成功" : "重置成功");
    }
}
