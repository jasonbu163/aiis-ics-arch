// 成功信封；timestamp 只表示响应生成的 Unix 毫秒。
namespace AIIS.Backend.Common.Contracts;

public sealed record ApiResponse<T>(int Code, string Message, T Data, long Timestamp)
{
    public static ApiResponse<T> Success(T data) => new(200, "success", data, DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
}
