// 兼容入口与正式字典入口共用权限及业务事务。
using AIIS.Backend.app.User.Management;
using AIIS.Backend.Common.Modules;
using Microsoft.OpenApi;
namespace AIIS.Backend.app.SystemDictionary;

public static class ModuleManifest
{
    internal const string Parent = "/api/v1/system/dictionaries/{id}", Item = "/api/v1/system/dictionary-items/{id}";
    internal const string LegacyParent = "/api/v1/sys-dict/{id}", LegacyItem = "/api/v1/sys-dict-items/{id}";
    public static ModuleDefinition Define() => new("system", true, ["user"],
        ["GET /api/v1/system/dictionaries",
         "GET /api/v1/sys-dict",
         "GET /api/v1/system/dictionaries/type/{dict_type}",
         "GET /api/v1/sys-dict/type/{dict_type}",
         "POST /api/v1/system/dictionaries",
         "POST /api/v1/sys-dict",
         "PUT /api/v1/system/dictionaries/{id}",
         "PUT /api/v1/sys-dict/{id}",
         "GET /api/v1/system/dictionary-items",
         "GET /api/v1/sys-dict-items",
         "POST /api/v1/system/dictionary-items",
         "POST /api/v1/sys-dict-items",
         "PUT /api/v1/system/dictionary-items/{id}",
         "PUT /api/v1/sys-dict-items/{id}",
         "DELETE " + Parent, "DELETE " + Item, "DELETE " + LegacyParent, "DELETE " + LegacyItem],
        [typeof(Dictionaries),
         typeof(LegacyDictionaries),
         typeof(DictionaryByType),
         typeof(LegacyDictionaryByType),
         typeof(CreateDictionary),
         typeof(LegacyCreateDictionary),
         typeof(UpdateDictionary),
         typeof(LegacyUpdateDictionary),
         typeof(DictionaryItems),
         typeof(LegacyDictionaryItems),
         typeof(CreateDictionaryItem),
         typeof(LegacyCreateDictionaryItem),
         typeof(UpdateDictionaryItem),
         typeof(LegacyUpdateDictionaryItem),
         typeof(DeleteDictionary), typeof(DeleteDictionaryItem), typeof(DeleteLegacyDictionary), typeof(DeleteLegacyDictionaryItem)],
        typeof(DictionaryService), typeof(FoundationResult));
    public static void AddServices(IServiceCollection services) => services.AddScoped<DictionaryData>().AddScoped<DictionaryService>();
    public static void Describe(OpenApiDocument document) => FoundationContract.Apply(document, "System");
}
