# 设备状态、过程历史与能耗

[English](README.md) · [当前机器接口 v2 合同](../../../../contracts/published/http-api/equipment-observation-v2/README.zh-CN.md) · [r10 规格](../../../../plans/ARCH-OBS-001-configuration-driven-equipment-monitoring/spec.md#r10-source-independent-energy) · [使用说明](../../../../docs/equipment-status-process-monitoring.zh-CN.md#r10-guide)

本模块通过 manifest 注册机器写入、人工查询和管理员配置。r10 中，SMA、第三方或其他获授权程序使用同一套与来源无关的 v2 合同；PLC 事实和任务点证据不再是前置条件。这里说明的是后端合同，不代表某个 SMA 或 PLC 已实现接入。`sourceRefs` 是发送方可选声明的元数据，后端不验证其血缘。已发布的 [v1 合同](../../../../contracts/published/http-api/equipment-observation-v1/README.zh-CN.md) 保留为历史记录。清退版本在校验身份和授权范围后明确拒绝旧 v1 事件，且不重放旧回执。设备状态和过程监控使用已配置的数据库连接，日常请求不再预检全库迁移版本或私有 profile 中的目标元数据。私有 profile 继续约束业务权限，

`equipment_main` 按设备和任务保存最新的多区域完整快照；`monitor_main` 为任务追加配置为留存的过程数据；`energy_consumption_main` 为表计追加独立能耗样本，可保留发送方声明的任务号。事件须传入真实 `observedAt`；服务端保留事件时间，并将带偏移的时间转换为项目时区。持久回执和按目标／事件独立重试的规则以 v2 合同为准。实时整包会清除未包含的区域，写入方必须具有完整覆盖范围的权限。

设备和过程共用 `observation_metric_*` 配置表，写入回执保存到 `observation_ingest_receipts`。表计样本独立使用 `energy_ingest_receipts`。迁移保留原 ID 和重试结果。

回执迁移支持库和表继承的默认排序规则 `utf8mb4_0900_ai_ci` 和 `utf8mb4_unicode_ci`，标识列保留显式 `utf8mb4_bin`。迁移在执行任何 DDL 前核查 MySQL 8.4 前驱中实际生效的 CHECK 表达式与每个受影响字符列的排序规则。

管理员分别配置区域、稳定指标键、显示名称、单位、卡片、曲线与历史留存；前端据此解释和显示值，不以槽位或翻译后的标题作为写入键。仓库外私有 profile 默认关闭，配置机器凭据摘要及设备、目标、区域、指标和表计授权。机器发现与写入受这些授权约束；人工查询和管理使用单独权限以及设备／表计范围校验。数据库由 Alembic 显式迁移，启动和模块注册不会自动建表或填入数据；原采集事实与 API 保持独立合同及权限。

写入登记及无需 token 的观测读写使用独立合同。[写入登记合同](../../../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)

能耗日常运行核对所配置的 MySQL 服务和库名，只按自身业务依赖读写。管理员独立登记能耗来源。[能耗登记来源批量写入](../../../../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)说明免 Token 多表 POST、单一回执与事务内样本写入。

能耗采样组目录由管理员维护中英文名、排序和启停。启用组可用于新建指标和曲线引用，停用后既有引用、写入及历史查询仍可用。后继迁移 `2acfa1b798e4` 从 `b5a134be681f` 升级，回填指标、曲线、样本的既有键。在独立批准的维护窗口设置 `ENERGY_SAMPLING_GROUP_EXPECTED_SCHEMA` 和 `ENERGY_SAMPLING_GROUP_EXPECTED_SERVER_UUID`。应用回退时保留目录。原登记路径接收组优先批次，兼容重放两种前驱入口生成的等价回执。

能耗集成新增免 Token GET，可按表计及采样组读取最新样本，也可按采集时间范围分页读取历史。同路径的旧 POST 继续使用机器 Bearer，Web 查询和管理继续使用登录用户 Bearer。[能耗公有读取](../../../../contracts/published/http-api/energy-public-reads-v1/README.zh-CN.md)

管理员可以新增表计、修改名称和可读角色。采用本服务版本前，应在独立批准的目标库应用受保护迁移 `9e0c5d41b7a2`，执行时显式指定 `ENERGY_METER_EXPECTED_SCHEMA` 和 `ENERGY_METER_EXPECTED_SERVER_UUID`。尚未编辑的 profile 表计继续沿用原名称和角色范围。[能耗表计管理](../../../../contracts/published/http-api/energy-meters-v1/README.zh-CN.md)

原曲线配置迁移 `af6d8b2c4e90` 接续 `9e0c5d41b7a2`，建立 v1 单表计合同的配置表。在独立获批的目标执行该迁移时，指定 `ENERGY_CURVE_EXPECTED_SCHEMA` 和 `ENERGY_CURVE_EXPECTED_SERVER_UUID`。两版 Web 合同均沿用既有表计范围。[能耗曲线组接口合同](../../../../contracts/published/http-api/energy-curve-groups-v1/README.zh-CN.md)

登录后的能耗统计通过 `GET /energy/consumption/definitions` 读取指标定义。省略 `meterId` 时返回可读表计的定义。`GET /energy/consumption/latest-target` 在可读范围和所选表计、采样组、指标及时间条件内，按最近采集时刻定位已配置的表计及采样组。无匹配时返回 `data: null`。原统计接口通过 `latestObservedAt` 提供卡头读数的采集时间。

能耗登记写入可为整包样本提供一个任务号。公有任务用量接口读取已保存的归属和当前指标规则。采用此后端前，先在独立获批的目标库上从 `32ab7e787d26` 执行 `b5a134be681f`，为 Alembic 提供 `ENERGY_TASK_USAGE_EXPECTED_SCHEMA` 和 `ENERGY_TASK_USAGE_EXPECTED_SERVER_UUID`。历史样本保留且归属为空。应用回退时保留新结构。

能耗曲线配置将表计绑定统一写入现有 `series` 数组。每张图覆盖一个采样组，两版 Web API 共用同一份存储，v1 投影单表组。[多表计曲线组合同](../../../../contracts/published/http-api/energy-curve-groups-v2/README.zh-CN.md)

在独立获批的维护窗口暂停所有曲线配置读写，备份可恢复的数据，再于 `63ee9a7124d0` 后执行 Alembic 后继 `e8c6b2a4d019`。设置 `ENERGY_CURVE_MULTI_METER_EXPECTED_SCHEMA`、`ENERGY_CURVE_MULTI_METER_EXPECTED_SERVER_UUID` 和 `ENERGY_CURVE_MULTI_METER_WINDOW_CONFIRMED`，分别填目标 schema、UUID 和 `<schema>:<uuid>:upgrade`。将 `ENERGY_CURVE_MULTI_METER_EVIDENCE_FILE` 设为已有私有目录中的新文件绝对路径。迁移记录完整配置前像并回读核对回填，再在一条 DDL 中删除旧索引和列。随备份保留对账文件，重试时复用原路径，反向操作或新的维护周期使用新文件。对账文件按配置数据保护。待结构就绪后采用兼容后端，验证 v1 与 v2，再采用配套前端。

仅回退前端时可保留兼容后端和统一表结构。完全回退时重新备份并暂停配置读写，将窗口确认设为 `<schema>:<uuid>:downgrade`，使用另一份私有对账文件。降级拒绝任何多表计配置，停用绑定也计入。只有所有组都为单表时才恢复 v1 JSON、旧列和索引。核对结构、数据及 revision 后方可采用旧后端。样本、回执和采样目录在维护后仍然保留。
