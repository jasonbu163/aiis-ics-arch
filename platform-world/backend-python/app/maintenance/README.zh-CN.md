# 维保记录

[English](README.md) · [集成合同](../../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)

维保模块管理停机、故障和保养三类记录。每类独立保存和校验自定义字段。保养日志保留既有维保项关系。维保 manifest 导出单一 StopRecord 映射，经 auxiliary 模型包旧路径导入时得到同一模型。

私有停机接口沿用 `/stop-records` 和 `auxiliary` 权限。关闭维保模块隐藏停机、故障与保养路由。班组路由由辅助模块管理。私有业务列表额外返回启用的 `fieldDefinitions`，供有权限的网页渲染字段。管理员通过 `/maintenance/field-configs` 维护字段。

机器读写按私有设置 `MAINTENANCE_MACHINE_GRANTS` 授权。默认空对象不授予机器访问。来源创建时登记，普通编辑继续保留。加法迁移 `63ee9a7124d0` 保留既有业务数据及原时间值。真实数据库及服务采用须另行核对并批准。
