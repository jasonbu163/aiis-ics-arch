# 维保记录

[HTTP 规范](../../../../contracts/pw-api-standard.zh-CN.md) · [操作索引](../../../../contracts/pw-api-index.zh-CN.md) · [接入指南](../../../../contracts/pw-api-integration-guide.zh-CN.md)

[English](README.md) · [集成合同](../../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)

维保模块管理停机、故障和保养三类记录。每类独立保存和校验自定义字段。维保 manifest 导出单一 StopRecord 映射，经 auxiliary 模型包旧路径导入时得到同一模型。

班组和班次归排班。维保私有接口使用用户 Bearer。legacy 模式停机用 auxiliary，故障与保养用 maintenance。actions 模式停机用 maintenance.stop_records，故障与保养用 maintenance.records，各加 .read 或 .write。Swagger Tag 不授予权限。关闭维保模块隐藏停机、故障与保养路由。私有业务列表额外返回启用的 `fieldDefinitions`，供有权限的网页渲染字段。管理员通过 `/maintenance/field-configs` 维护字段。

本版本维保集成接口无需认证。能访问接口的调用方均可查询已启用字段、读取记录（包括网页录入的记录）和新增记录。仅在可信网络开放。网页新增来源为 `web`，集成新增为 `integration`。后端自动赋值，编辑保留原来源。自定义字段须启用并允许集成写入。 加法迁移 `63ee9a7124d0` 保留既有业务数据及原时间值。真实数据库及服务采用须另行核对并批准。

停机状态按保存后的时间区间判定。结束时间为空时为「停机中」，结束时间大于或等于开始时为「已结束」。存量记录及状态筛选在读取时按此规则判定。私有更新省略结束时间时保留原值，显式传 `null` 则清空。停机时长沿用现有写入口径。

使用类型设置前先执行加法迁移 `b3a950e71c24`。它创建 `maintenance_type_definitions` 并预置双语类型，保留原台账。管理员通过 `/maintenance/type-configs?recordType=stop-records|maintenance-logs` 管理。类别内编码忽略大小写查重，创建后不可改。既有别名保留原含义。业务列表的 `typeOptions` 包含停用项，集成查询仅返回启用项。采用前核对各调用方实际写入码。应用回退时保留配置表与台账数据，旧网页对新增类型可能仅显示原编码。

迁移前私有列表仍可读取存量，按原码显示，类型选项为空。管理类型或写入新类型值时返回 HTTP 503，直至类型表准备完成。

迁移 `a14c802e71b5` 为三类台账添加业务编码和非唯一索引。升级前解决同名自定义键冲突。私有 CRUD 使用 `/maintenance/{stop-records,fault-logs,logs}`，原路径隐藏兼容，权限不变。

### 破坏性变更与恢复

新增保养日志必须提供可重复的设备编码，保养项目沿用 maintenanceType 字典。修改时省略编码保留原值，历史缺码可读可改。服务端计算到期日期和上海当日状态。故障人工留档的四个可选字段见集成合同。旧维保项两套 CRUD 已移除。

MySQL 升降级前从独立核验的目标清单设置 `MAINT_RETIRE_EXPECTED_SCHEMA` 与 `MAINT_RETIRE_EXPECTED_SERVER_UUID`。切换前停写并关闭热加载，确认实例、库、授权、时区、脚本及调用方。完整一致备份，记录校验和与原代码版本，在独立库试恢复比对并试升。由 `f68a51bd2390` 升至 `c716ab3d90ef` 前再次核对结构和跨库依赖。maintenance 行数和 maintenance_logs.maintenance_id 非空数均须为零，有依赖、结构漂移、权限不足或非零即停报，禁止自动解绑。迁移检查全局元数据可见性，部署账号不足时交授权维护人员处理。升级后比对保留表主键、业务值、时间、JSON、配置和设备非唯一索引。

迁移在首条 DDL 前检查视图、触发器、存储程序及事件。目标库定义出现 `maintenance`、`maintenance_logs` 或 `maintenance_id`，以及外库对这些对象的目标库限定引用，均须停下复核。按列位置写入日志也依赖列数和顺序。静态文本无法排除动态拼接、外部脚本或间接调用，停写后仍需人工核查。

安全降级至 `f68a51bd2390` 仅恢复空表、原索引和全 NULL 可空列，无物理外键。MySQL DDL 失败时保持停写，核对实际版本与结构，禁止重跑或 stamp。部分执行或不能安全降级时，保护切换后增量，异库恢复核验后按获批方案配套回切代码与库。
