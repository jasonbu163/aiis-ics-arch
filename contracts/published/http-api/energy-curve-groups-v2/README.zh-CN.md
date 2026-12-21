# 能耗曲线组 v2

[当前源码 OpenAPI](openapi-pw-api-r2.json)。旧快照保留用于版本对照。

[English](README.md) · [旧版 OpenAPI](openapi.json) · [v1 合同](../energy-curve-groups-v1/README.zh-CN.md)

使用现有登录用户 Bearer。管理员在 `/api/v1/energy/curve-configs-v2` 读取、创建和更新曲线组。拥有 `energy-consumption-read` 的用户在 `/api/v1/energy/consumption/curve-configs-v2` 读取已启用的组。两条列表都可用 `meterId` 筛选，先按 `sortOrder`、再按 `curveGroupKey` 升序。调用者须能访问整组所有绑定的表计，停用曲线也计入。

曲线组保存唯一且固定的 `curveGroupKey`、至少一种语言的标题（`titleZh`、`titleEn`）、采样 `groupKey`、整数 `sortOrder`、`enabled` 开关及有序 `series` 数组。数组元素包含 `meterId`、`metricKey`、`enabled` 和 `lineStyle`（`solid` 或 `dashed`）。同组的表计与指标组合唯一。至少启用一条数值曲线。启用曲线须共用物理量和单位，绑定多块表计时还须使用相同测量模式。停用采样组仍支持原有表计绑定，新增绑定须使用已启用的组。

PATCH 路径为 `/api/v1/energy/curve-configs-v2/{curveGroupKey}`。省略字段保留，提交 `series` 时替换整个数组。组键沿用 v1 编码，包含点段的专用编码。空 PATCH、未知字段和显式空值返回 422。响应沿用 `code`、`message` 和 `data` 信封，出错时增加 `errorCode`。未认证返回 401，角色或显式引用表计权限不足返回 403，原配置不存在或不在权限内返回 404，组键重复返回 409，配置无效返回 422，存储不可用或提交结果不明返回 503。

[v1 合同](../energy-curve-groups-v1/README.zh-CN.md) 继续读写仅绑定一块表计的曲线组。单表与多表的绑定均保存在现有 `series` 列。样本和汇总读取继续使用各自的接口和表计权限检查。
