# 质量管理

[English](quality-management-guide.md) · [PW 文档](README.zh-CN.md)

仅在获准的隔离环境用合成数据演练。按上海时间（Asia/Shanghai）统一替换日期和查询范围，采样用已发生的时间，保留 `+08:00`。先查键，已占用就整组换新，记录可能长期保留。每笔只向一个后端提交一次，结果不明先查单，禁止自动重试或换端补写。切端后重新登录。

## 1. 准备厚度检验

1. 标准迁移创建空定义和初始修订 1，现有环境以读取值为准。若配置缺失返回 503，请运维核对初始化，不要当作空列表。管理员在质量管理 → 本地字段管理逐行点新增字段。填下表双语名称，全部开启启用、列表显示、允许人工编辑，关闭允许清空，逐项保存并查回。已存在则先核对含义、类型和单位。冲突时重读最新配置再编辑，页面携带修订号。含停用最多 100 项，已存键、类型、单位锁定，可停用隐藏。
2. 质量列表需页面及读取权限。管理员、主管、操作员还需 `quality.write` 才能人工写入。仅任务号必填，以下三项用于表达检验内容。

| 顺序 | Key | 中文 / English | 类型与单位 |
|---|---|---|---|
|10|`testItem`|检验项目 / Test item|string|
|20|`gaugeMm`|实测厚度 / Thickness|number · mm|
|30|`passed`|合格 / Passed|boolean|

## 2. 人工登记和更正

1. 在质量列表清空创建时间，查 `GUIDE-A-001`，无记录才点**新增质量记录**。填该号，目标留空，检验项目 `Thickness`、实测厚度 `1.25`、合格选真。保存后同号查详情。人工新增返回 HTTP 201、code 200，重建同号返回 409，原值保留。任务号去首尾空格并转大写。
2. 更正时编辑已有记录，把厚度改为 `1.24`，保存后重查。判定由填报人提供。到计划列表、实绩列表分别查同号，若已完成贯穿案例，两边仍为 `completed`。三处按号对照，质量不依赖另外两单，不自动回写状态或生成判定。

## 3. 模拟报告上报

1. 可信内网免 Bearer。Swagger UI 按路径选择 Try it out → Execute，或向交接后端发以下 HTTP。先用 `GET /api/v1/integration/quality/field-config` 核对三个启用键，再执行下方 GET 查单。网页私有 `/api/v1/quality` 需登录。 首次独立查无记录时，确认业务 404 和 `quality.not_found` 后再走新建分支。路径错误或其他失败先排查。
2. 提交一次并再次执行 GET。

```http
POST /api/v1/integration/quality/results/upsert
Content-Type: application/json

{"taskNo":"GUIDE-A-001","items":{"testItem":"Thickness","gaugeMm":1.23,"passed":true}}
```

`GET /api/v1/integration/quality/results/by-taskno/GUIDE-A-001`

3. 检查 `data.outcome` 和 `data.quality`，接上例为 `updated`，独立首次为 `created`，同值为 `unchanged`。列表查回应只有一条 1.23 mm。省略键保留原值，null 仅能清可空项，422 查键和类型。已设目标不可改，409 核对原目标。503 先同号读回。

## 4. SPC

1. 有 SPC分析 页面与质量读取权限时，打开质量管理 → SPC分析。选择厚度、子组大小 5，牌号留空，日期覆盖测量日，点开始分析。先查原始点，再缩小牌号和日期查看控制图。
2. 没有原始点时结论显示无数据，统计基准不能当成实测。子组大小为 5 时至少需要 5 点才能形成一组。请数据负责人核对独立的 `quality_spc_measurements`。质量结果和公开上报均不能生成这些点。TS + Python 启用 `BACKEND_MOCK_ENABLED` 时，空表查询可能写入模拟点，查询前先确认环境。JS + C# 该读取路径只查已有点。模拟点不能证明现场已接入。

[质量接口](../../contracts/published/http-api/quality-results-v1/README.zh-CN.md)
