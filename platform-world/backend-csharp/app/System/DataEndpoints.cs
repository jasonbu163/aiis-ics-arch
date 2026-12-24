// 正式路径与兼容路径共享校验、权限和持久化。
using System.Numerics;
using AIIS.Backend.Common.Errors;
using AIIS.Backend.app.User;
using AIIS.Backend.app.User.Management;
namespace AIIS.Backend.app.SystemDictionary;

public sealed class Dictionaries : FoundationEndpoint
{
    // 仅父字典分页。长度为零时实际偏移恒为零，不能无条件限制 page。
    internal static BigInteger[] Paging(Func<string, string?> query)
    {
        var size = query("page_size");
        bool positive = size == null || (ApiInput.WideInteger(size, out var parsed) && parsed > 0);
        return ReadPaging(query, ("page", 1, positive ? 1L : null), ("page_size", 20, 0));
    }

    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/system/dictionaries");
        Options(o => o.WithName("list_dicts_api_v1_sys_dict_get").WithTags("System - Dictionary"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Dictionaries.Paging(Param);
        return Resolve<DictionaryData>().List(false, false, Param("dict_type"), 0, values[0], values[1], ct);
    }
}

public sealed class LegacyDictionaries : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/sys-dict");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Dictionaries.Paging(Param);
        return Resolve<DictionaryData>().List(false, false, Param("dict_type"), 0, values[0], values[1], ct);
    }
}

public sealed class DictionaryByType : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/system/dictionaries/type/{dict_type}");
        Options(o => o.WithName("get_dict_by_type_api_v1_sys_dict_type__dict_type__get").WithTags("System - Dictionary"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().List(false, true, HttpContext.Request.RouteValues["dict_type"]?.ToString(), 0, 1, 0, ct);
}

public sealed class LegacyDictionaryByType : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/sys-dict/type/{dict_type}");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().List(false, true, HttpContext.Request.RouteValues["dict_type"]?.ToString(), 0, 1, 0, ct);
}

public sealed class CreateDictionary : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Post("/api/v1/system/dictionaries");
        Options(o => o.WithName("create_dict_api_v1_sys_dict_post").WithTags("System - Dictionary"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().Save(false, null, DictionaryInput.Read(Input(), false, false), ct);
}

public sealed class LegacyCreateDictionary : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Post("/api/v1/sys-dict");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().Save(false, null, DictionaryInput.Read(Input(), false, false), ct);
}

public sealed class UpdateDictionary : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Put("/api/v1/system/dictionaries/{id}");
        Options(o => o.WithName("update_dict_api_v1_sys_dict__id__put").WithTags("System - Dictionary"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("id", () => DictionaryInput.Read(Input(), false, true));
        return Resolve<DictionaryData>().Save(false, id, body, ct);
    }
}

public sealed class LegacyUpdateDictionary : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Put("/api/v1/sys-dict/{id}");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("id", () => DictionaryInput.Read(Input(), false, true));
        return Resolve<DictionaryData>().Save(false, id, body, ct);
    }
}

public sealed class DictionaryItems : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/system/dictionary-items");
        Options(o => o.WithName("list_dict_items_api_v1_sys_dict_items_get").WithTags("System - Dictionary Items"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Numbers(("dict_id", 0, null, null), ("page", 1, null, null), ("page_size", 100, null, null));
        return Resolve<DictionaryData>().List(true, false, Param("dict_type"), values[0], values[1], values[2], ct);
    }
}

public sealed class LegacyDictionaryItems : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Get("/api/v1/sys-dict-items");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var values = Numbers(("dict_id", 0, null, null), ("page", 1, null, null), ("page_size", 100, null, null));
        return Resolve<DictionaryData>().List(true, false, Param("dict_type"), values[0], values[1], values[2], ct);
    }
}

public sealed class CreateDictionaryItem : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Post("/api/v1/system/dictionary-items");
        Options(o => o.WithName("create_dict_item_api_v1_sys_dict_items_post").WithTags("System - Dictionary Items"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().Save(true, null, DictionaryInput.Read(Input(), true, false), ct);
}

public sealed class LegacyCreateDictionaryItem : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Post("/api/v1/sys-dict-items");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct) =>
        Resolve<DictionaryData>().Save(true, null, DictionaryInput.Read(Input(), true, false), ct);
}

public sealed class UpdateDictionaryItem : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Put("/api/v1/system/dictionary-items/{id}");
        Options(o => o.WithName("update_dict_item_api_v1_sys_dict_items__id__put").WithTags("System - Dictionary Items"));
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("id", () => DictionaryInput.Read(Input(), true, true));
        return Resolve<DictionaryData>().Save(true, id, body, ct);
    }
}

public sealed class LegacyUpdateDictionaryItem : FoundationEndpoint
{
    protected override string? Permission => "system-dict";
    public override void Configure()
    {
        Put("/api/v1/sys-dict-items/{id}");
        Options(o => o.ExcludeFromDescription());
    }
    protected override Task<object> Execute(Account actor, CancellationToken ct)
    {
        var (id, body) = WithBody("id", () => DictionaryInput.Read(Input(), true, true));
        return Resolve<DictionaryData>().Save(true, id, body, ct);
    }
}
