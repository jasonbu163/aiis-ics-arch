Task ID: ARCH-BE-016
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-BE-016 r1，交 Development 按 STD 隔离实施，自检交接后安排独立 Verification。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 观测与能耗机器接口退役、登记来源可写指标发现
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner → Development → fresh-context Verification → Human Owner
Related Task: ARCH-BE-015 r2、ARCH-OBS-001 r10、ARCH-OBS-005、ARCH-ENERGY-010
Created: 2026-12-19 Asia/Shanghai

# 退役五个机器接口，补齐两个免 Token 指标查询

客户、第三方和 SMA 在受控内网按已启用的写入登记查询可上报指标，再通过原有登记接口写入。直接撤下[原机器 v2 合同](../../../contracts/published/http-api/equipment-observation-v2/README.zh-CN.md)的五个操作，无过渡转发。仓内 PW 没有相应机器调用，本机 SMA 的目录记录不代表正在调用。外部调用情况未知，本次为破坏性变更。

## 一、退役清单

下表及后文路径均省略 `/api/v1/integration`。状态为切换后请求旧地址的预期结果。

| 撤下的操作 | HTTP | 迁移到 |
| --- | --- | --- |
| GET `/metric-definitions` | 404 | GET `/observations/metric-definitions` |
| POST `/equipment/latest-snapshots` | 404 | POST `/observations`，`target=latest` |
| POST `/monitor/history-samples` | 404 | POST `/observations`，`target=history` |
| GET `/energy/metric-definitions` | 404 | GET `/energy/consumption/metric-definitions` |
| POST `/energy/consumption/samples` 及隐藏的 POST `/energy/samples` | 405 | POST `/energy/consumption/registered-samples` |

两个能耗样本地址仍保留原 GET 及其原可见性。按方法移除路由、专属鉴权和 Swagger 中的 `ObservationMachineBearer`，无占位、重定向、旧回执重放或原址匿名化。旧机器凭据、用户凭据及无凭据结果一致。其他别名和认证均保留。

## 二、免 Token 只读合同

两个 GET 均无 Bearer 依赖，OpenAPI 显式 `security: []`。各参数都是必填查询参数。只返回标准成功信封 `{"code":200,"message":"success","data":{"definitions":[...]}}`。每行仅有下表字段，`unit` 无值时为 null。按 `groupKey`、`metricKey` 区分大小写按 UTF-8 字节升序排列，能耗只按指标键排序。无匹配返回 200 和空数组。不返回内部槽号、来源清单、存储身份、授权、配置规则、样本值或管理字段。

| GET 与 Swagger 分组 | 请求示例 | definitions 单行示例 |
| --- | --- | --- |
| `/observations/metric-definitions` · `Observation - Metrics - Integration` | `?sourceKey=demo&target=history` | `{"groupKey":"heat","metricKey":"temp","valueType":"number","unit":"°C"}` |
| `/energy/consumption/metric-definitions` · `Energy - Configuration - Integration` | `?sourceKey=demo&meterId=m1&groupKey=power` | `{"metricKey":"kwh","valueType":"number","quantityKey":"electricity","measurementMode":"interval","unit":"kWh"}` |

1. **观测**。按[登记观测](../../../contracts/published/http-api/observation-write-sources-v1/README.zh-CN.md)新写入规则，`target` 只取 `latest` 或 `history`。组启用、指标归属该组、对应目标和组的槽位绑定启用才返回。类型为 number、boolean 或 string。无须 equipmentId。提交时使用 `items[groupKey][metricKey]`。
2. **能耗**。按[登记能耗](../../../contracts/published/http-api/energy-registered-ingest/README.zh-CN.md)的表计目录（profile 与数据库合并）及精确表计和组筛选启用的数值指标。目录外表计返回空数组。采样组停用不阻断既有可写指标。模式为 cumulative、instantaneous 或 interval。提交到 `items[groupKey][meterId].values`，所选指标含 interval 时才必须同时提供起止时间，其他情况禁止提供。
3. **边界**。先校验参数，缺失、重复、未知参数、非法标识或目标返回 422 `invalid_request`。标识复用各自登记写入规则。分别按观测、能耗登记表精确检查 `sourceKey`，未知、停用或删除均返回 403 `source_not_enabled`。既有配置冲突、目标或存储不可用沿用 503。错误使用现行 `equipment_observation.` 前缀与错误信封。无论是否附带 Authorization，都无法替代登记、放宽过滤或改变结果。
4. **披露范围**。`sourceKey` 可复制，仅检查来源是否启用。同域已启用来源在相同筛选下看到相同可写定义，无额外逐来源设备、表计授权。只面向受控内网。结果为当前配置快照，写入时重新校验。查询不触发写锁、登记、首次使用标记、样本或回执变更。

## 三、保留能力与实施边界

保留两路登记 POST 的现行报文、上海时间、去重、冲突、事务及重试语义。特别保留两路共用的 `ingest_v2._previous` 回执能力、身份碰撞保护、旧 profile 解析和已有记录的授权读取。旧机器样本与登记来源不自动映射。不得删除历史数据或把旧事件自动转投登记写入。

仅在精确批准后按 `backend-arch`、`project-governance`、`development-team` 隔离实施。以下为允许修改范围，仅限直接关联内容，花括号列举文件：

- `platform-world/backend-python/app/equipment_observation/` 下 `api/{routes,write_source_contract}.py`、`schemas.py`、`machine_openapi.py`、`profile.py`、`services/{ingest_v2,registered_ingest,energy_registered_ingest,write_sources,energy_write_sources,async_metric_definitions}.py`。仅清理退役专属代码，保留共享规则。
- 同后端 `tests/test_{machine_api_retirement,observation_write_sources,energy_registered_ingest,equipment_observation_r10,equipment_observation_r10_flow,energy_public_reads,observation_retirement,openapi_router_tags,generic_task_revision_guards}.py` 与 `tests_mysql/test_{equipment_observation,observation_receipt_separation,energy_public_reads,energy_registered_ingest,energy_sampling_groups}_mysql.py`。保留仍适用的业务和历史数据断言。
- `contracts/published/http-api/` 下 `equipment-observation-v2` 标记历史，`observation-write-sources-v1`、`energy-registered-ingest` 各新增 `openapi-be016-r1.json` 与合成示例，三者及 `energy-public-reads-v1`、`energy-registered-ingest-v1`、`energy-registered-ingest-v2`、`energy-meters-v1` 仅同步双语 README 中当前入口、迁移和历史说明。保留已发布快照与历史向量。
- 根、`contracts/`、PW Python 后端及其 `app/equipment_observation/` 双语 README，`docs/equipment-status-process-monitoring{,-guide}` 与 `platform-world/docs/energy-management-guide` 双语 Markdown，仅更新相关入口和说明。结构变化时同步根 `CODE_INDEX.md`。本任务 3MD 与 PW 双语索引按角色归属更新。

不改 PW 前端、SMA/DAA/FFS、PLC 专属投递认证、登录权限、其他业务接口、真实 profile 或 env、表结构及迁移。无服务切换、真实库操作、外部投递、部署、发布或 Git 操作授权。

## 验收与交接

1. **AC1 路由**。以 [ARCH-BE-015 r2 独立验证](../ARCH-BE-015-pw-api-standardization/checklist.md)对应正式树为基线，逐项核对路由、OpenAPI 和浏览器 Swagger。移除 5 个公开操作和 1 个隐藏 POST，新增 2 个 GET。基线不变时 241 → 238 个可见操作、52 → 49 个 Integration 操作，有效分组 56 → 54。撤下仅含一个旧 POST 的 `Equipment - Observation - Integration` 与 `Monitor - Observation - Integration`，保留对应私有组，禁止空组。三类凭据逐条验证第一节清单，含合法旧包、重试、无写入及保留的两个能耗 GET。
2. **AC2 定义**。隔离合成数据覆盖两域同名和跨域来源、大小写、启停删除、缺参重复、空结果、稳定排序、字段白名单和 503。验证不同目标绑定、禁用槽位、错误归组、不同表计和组、停用采样组与禁用指标。检查只读无副作用及新 GET 不依赖机器 producer。
3. **AC3 闭环**。分别按发现结果构造实时、历史、能耗登记写入并回查，覆盖三种观测类型、区间与非区间、多表批次、配置变更后拒绝新写、等价重试和冲突。保留旧记录可读、身份隔离、私有接口及 PLC 认证拒绝用例。不得用删除旧测试代替回归。
4. **AC4 交付**。使用 `.local/ARCH-BE-016/`、项目 uv 锁定环境与合成数据。记录基线差异、静态与编译、测试、合同快照、链接及样例校验、退出码和未运行项。015 r2 当前为 `qa_passed`，单独保存其验收基线，不改写其证据或在其手测服务切换候选。正式整合前核对重叠文件与验收状态，未能保护原候选时保留独立补丁并报告阻塞。Development 交接后再由全新上下文 Verification 独立复核。验收后确认整合与证据持久化再清退任务资源。

## 风险、回退与批准

外部机器客户端将立即失去原入口。切换说明需提示停止旧投递、核清未确认回执，按域登记来源，重建请求并刷新目录，严禁跨合同盲目重放。外部采用和现场切换另行确认。回退时仅逆向恢复本任务源码和合同入口，保留原配置、登记数据和回执，复核前驱认证与读写，避免双投。实际回退须另获授权。

**已批准决定**：采用上述两个新地址及必填来源，接受旧客户端直接中断和同域可写定义的可见范围。无其他待定接口方案。

**r1** · 2026-12-19，Human Owner 原文「批准 ARCH-BE-016 r1，按 STD 启动隔离开发，交接后安排独立 Verification。」

获批审阅稿 SHA-256 为 `568552984143f932e5a3a212fc00a4a041841940e006c236f2960dc990e940e5`。范围不变。
