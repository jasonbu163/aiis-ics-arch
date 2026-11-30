# 能耗公有读取 v1

[English](README.md) · [OpenAPI](openapi.json) · [请求与回包样例](examples/reads.json) · [规格](../../../../plans/ARCH-ENERGY-003-public-energy-reads/spec.md) · [后端实现](../../../../backend/app/equipment_observation/services/energy_public_reads.py)

在受控内网使用以下只读接口。公有 GET 不需要 `Authorization`，登记批量 POST 同样免 Token。历史读取同路径的旧 `POST /api/v1/integration/energy/samples` 继续使用机器 Bearer。Web 和管理 API 沿用登录用户 Bearer 及原有权限。[登记批量写入](../energy-registered-ingest-v1/README.zh-CN.md) · [已有 Bearer 写入](../equipment-observation-v2/README.zh-CN.md)

| 接口（前缀 `/api/v1`） | 参数与行为 |
| --- | --- |
| `GET /integration/energy/latest` | 可选 `meterId`、`groupKey`。省略则不按该项筛选。每个匹配的表计和采样组返回一条最新样本，按两个键的 UTF-8 顺序排列，不分页也不截断。 |
| `GET /integration/energy/samples` | 必填 `meterId`、`from`、`to`，可选 `groupKey`、`page`（默认 1）及 `pageSize`（默认 20，范围 1–100）。时间范围含起止时刻。单次读取返回一致的 `items`、`total`、`page`、`pageSize` 和 `totalPages`。 |

响应信封为 `{code, message, data}`，成功时 `data.items` 均为数组。最新样本选择与历史分页均按采集时刻、内部记录 ID 降序确定次序。每条样本包括 `meterId`、`groupKey`、`observedAt`、`quality` 和以指标键为键的 `values` 对象。时间统一输出六位小数和 `+08:00`。只有样本保存完整区间时才一起返回两个区间字段。样本只含实际保存且可解读的指标。零以数值保留，缺测和不能解读的旧槽位省略。指标停用但定义仍在时，其历史记录仍可读取。

语法合法的筛选查不到记录或请求页越界时，返回 HTTP 200 和空 `items`。越界页仍返回匹配总数。非法查询返回 422。数据库不可用、配置目标不匹配或实际读取依赖缺失时返回 503。持续写入可能使不同分页请求的结果发生移动。

## Python 示例

```python
import json
from urllib.parse import urlencode
from urllib.request import urlopen

BASE = "http://127.0.0.1:8000/api/v1/integration/energy"

def get_data(path, **params):
    query = urlencode(params)
    url = BASE + path + ("?" + query if query else "")
    with urlopen(url, timeout=5) as response:
        result = json.load(response)
    if result["code"] != 200:
        raise RuntimeError(result["message"])
    return result["data"]

latest = get_data("/latest", meterId="meter-02", groupKey="electricity")
for row in latest["items"]:
    power = row["values"].get("activePower")
    print(row["observedAt"], power if power is not None else "缺测")

filters = {
    "meterId": "meter-02",
    "groupKey": "electricity",
    "from": "2026-11-24T12:00:00+08:00",
    "to": "2026-11-24T13:00:00+08:00",
}
page = 1
while True:
    history = get_data("/samples", **filters, page=page, pageSize=20)
    for row in history["items"]:
        print(row["observedAt"], row["values"])
    if page >= history["totalPages"]:
        break
    page += 1
```

## SMA 映射示例

固定表计和采样组时，请求 `/api/v1/integration/energy/latest?meterId=meter-02&groupKey=electricity`，响应根设为 `/data`，数字点位路径设为 `/items/0/values/activePower`。时间和质量路径分别为 `/items/0/observedAt` 和 `/items/0/quality`。这组筛选最多返回一条记录，空数组或未传该指标都表示缺测。一个表计可以有多组，定位单条记录时按表计和组同时筛选。[SMA 映射实现](../../../../automation-world/semantic-mapping-agent/src-tauri/src/domain/http_mapping/mod.rs)

## 任务用量

`GET /api/v1/integration/energy/task-usage?taskNo=TASK-0042` 可选 `meterId`、`groupKey` 和 `metricKey` 筛选。多键取交集，按原值区分大小写，接受 1–64 个 UTF-8 字符，排除首尾空白和 Unicode C 类字符。必填任务号沿用登记写入的规范化规则。合法但无匹配时返回规范 `taskNo` 和空 `items`。缺少任务号或筛选键非法返回 422 `invalid_request`，显式任务号非法返回 422 `invalid_task`。实际依赖不可用或库身份不匹配返回 503 `not_ready`。错误码均带 `equipment_observation.` 前缀。

每项对应一个表计、采样组和数值指标，并按三键的 UTF-8 顺序排序。累计用量根据首末采样及连续性证据计算，跨度内有其他任务或无归属样本时返回 `task_boundary`。区间按实际端点检查归属和重叠后汇总连续增量。瞬时指标提供读数。`state` 为 `observed`、`incomplete` 或 `reading`。最新读数要求本任务最新组采集时刻的全部样本为良好且同指标读数一致。缺失的用量、边界、读数、时间和单位以 `null` 表示，时间统一使用六位小数和 `+08:00`。

SMA 固定三个筛选键时至多返回一项，映射 `/data/items/0/amount`、`/data/items/0/latest` 和 `/data/items/0/latestObservedAt`。数值 0 有效。空数组或字段为 `null` 表示缺测。[任务用量向量](examples/task-usage.json)
