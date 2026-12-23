// 字典父行锁保护外键。与 Python ORM 一样，在同一事务先删子项再删父行。
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using MySql.Data.MySqlClient;
namespace AIIS.Backend.app.SystemDictionary;

internal sealed class DictionaryService(SharedContext db)
{
    internal async Task<FoundationResult> Delete(long id, bool item, CancellationToken ct)
    {
        var connection = await db.Open(ct);
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        await using var command = connection.CreateCommand();
        command.Transaction = tx.GetDbTransaction();
        command.Parameters.Add(new MySqlParameter("@id", id));
        command.CommandText = item
            ? "SELECT id FROM sys_dict_items WHERE id=@id FOR UPDATE"
            : "SELECT id FROM sys_dicts WHERE id=@id FOR UPDATE";
        if (await command.ExecuteScalarAsync(ct) is null)
            throw FoundationFailure.Missing(item ? "字典项不存在" : "字典不存在");
        if (!item)
        {
            command.CommandText = "DELETE FROM sys_dict_items WHERE dict_id=@id";
            await command.ExecuteNonQueryAsync(ct);
        }
        command.CommandText = item ? "DELETE FROM sys_dict_items WHERE id=@id" : "DELETE FROM sys_dicts WHERE id=@id";
        if (await command.ExecuteNonQueryAsync(ct) != 1)
            throw FoundationFailure.Missing(item ? "字典项不存在" : "字典不存在");
        await tx.CommitAsync(ct);
        return new(null, "删除成功");
    }
}

public abstract class DictionaryRemoval : FoundationEndpoint
{
    protected override string Permission => "system-dict";
    protected abstract bool Item { get; }
    protected override async Task<object> Execute(Account actor, CancellationToken ct) =>
        await Resolve<DictionaryService>().Delete(Id("id"), Item, ct);
}

public sealed class DeleteDictionary : DictionaryRemoval
{
    protected override bool Item => false;
    public override void Configure()
    {
        Delete(ModuleManifest.Parent);
        Options(o => o.WithName("delete_dict_api_v1_sys_dict__id__delete").WithTags("System - Dictionary"));
    }
}

public sealed class DeleteDictionaryItem : DictionaryRemoval
{
    protected override bool Item => true;
    public override void Configure()
    {
        Delete(ModuleManifest.Item);
        Options(o => o.WithName("delete_dict_item_api_v1_sys_dict_items__id__delete").WithTags("System - Dictionary Items"));
    }
}

public sealed class DeleteLegacyDictionary : DictionaryRemoval
{
    protected override bool Item => false;
    public override void Configure()
    {
        Delete(ModuleManifest.LegacyParent);
        Options(o => o.ExcludeFromDescription());
    }
}

public sealed class DeleteLegacyDictionaryItem : DictionaryRemoval
{
    protected override bool Item => true;
    public override void Configure()
    {
        Delete(ModuleManifest.LegacyItem);
        Options(o => o.ExcludeFromDescription());
    }
}
