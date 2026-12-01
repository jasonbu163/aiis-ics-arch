Task ID: ARCH-ENERGY-010
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准精确 r2，交 Development 在 r1 候选上按 STD 调整两项 MySQL 测试造数并隔离验证。真实 dev 采用及发送方切换另行批准
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 能耗组优先登记写入沿用原路径
Owner: Core 能耗管理
Acceptance Chain Reference: Human Owner 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-OBS-010、ARCH-ENERGY-009

# 能耗组优先登记写入沿用原路径 · r2

## 1. 目标与现状

发送方统一使用 `POST /api/v1/integration/energy/registered-samples`，正文采用 ARCH-ENERGY-009 的组优先结构 `items[groupKey][meterId]`。切换完成时，Swagger 的 Energy 分组只展示这一条登记写入操作。

当前原路径解释为 `items[meterId][groupKey]`，带 `/v2` 的路径解释为 `items[groupKey][meterId]`。组优先请求经现有规范化步骤形成相同的持久正文，两条入口共同使用能耗批次事务。ARCH-ENERGY-009 已验证并采用到本机 dev，Human Owner 的组优先手测已返回成功并通过历史读回。该结果证明这次手测请求的读写，发送方切换仍需对应目标的独立证据。[当前路由](../../backend/app/equipment_observation/api/routes.py) · [批次实现](../../backend/app/equipment_observation/services/energy_registered_ingest.py) · [009 采用证据](../ARCH-ENERGY-009-sampling-group-catalog-and-ingest/evidence/r1-dev-adoption.json)

已读取的仓库运行源码中，旧 URL 的精确匹配位于服务端路由。本机记录有旧入口的历史调用。配置式客户端、仓库外脚本和待重试队列的使用情况以 Human Owner 确认及切换前检查为准。

## 2. 需求与合同

| ID | 需求 |
| --- | --- |
| R01 唯一写入路径 | 原路径以组优先解释整包请求，根据配置校验组键、表计和指标组合。沿用 Energy 标签和组优先 OpenAPI 请求与响应示例。原带 `/v2` 的 POST 退出路由，切换后调用返回 404。 |
| R02 请求与授权 | 接收 UTF-8 `application/json`，请求外层为 `sourceKey`、`target`、`observedAt`、可选 `taskNo` 与 `items`。调用使用已登记且启用的来源，沿用当前受控内网和免 Bearer 合同。沿用各种计量类型的输入校验、上海时间规范化、响应信封和错误语义。 |
| R03 回执与原子性 | 批次身份继续使用 `target=energy`、登记来源内部身份及由 `energyreg1_` 加规范采集时刻得到的事件键。沿用现行规范正文 SHA-256、持久回执合同及结果版本。此前经两条入口提交的等价批次由原路径以组优先形式重放时，返回原 `receiptId`、有序 `records` 与 `recordId`。同一身份变更实质内容得到 409。新包继续按一次事务保存一条回执和全部样本。 |
| R04 合同归档 | 提供面向当前原路径的组优先中英文合同、OpenAPI 与合成向量。保留历史两版 OpenAPI、示例和历史交付证据，标明各自登记写入方式的历史适用时期与新入口链接。历史 v1 文档内的现行来源管理接口继续作为来源管理的引用。 |
| R05 采用与恢复 | 真实采用先核对发送方路径和格式、持久队列及提交结果未知的批次。待授权窗口协调切换。恢复时成对恢复后端版本与发送方使用的入口和格式，以原来源、采集时刻、任务号和读数重试。 |

公布的请求示例如下，表计和指标为隔离测试配置。

```http
POST /api/v1/integration/energy/registered-samples
Content-Type: application/json
```

```json
{
  "sourceKey": "energy-test-source",
  "target": "energy",
  "observedAt": "2026-11-30T09:37:00+08:00",
  "taskNo": "ENERGY-TEST-010",
  "items": {
    "electricity": {
      "meter-01": {
        "quality": "good",
        "values": {"totalEnergy": 1020}
      }
    }
  }
}
```

原表计优先发送方将每个 `items[meterId][groupKey]` 移到 `items[groupKey][meterId]`，保留叶子和外层批次信息。此前组优先发送方改用原路径，复用原包。两个层级使用相同的 JSON 对象结构，键有可能在表计和采样组两个命名空间重合。路由固定使用组优先语义，迁移依靠明确的发送方配置与队列检查。对键空间分开的测试夹具，原样发送表计优先正文会得到 422 `equipment_observation.metric_scope`，在同一时刻已有不同正文回执时按 409 冲突处理。[前驱表计优先合同](../../contracts/published/http-api/energy-registered-ingest-v1/README.zh-CN.md) · [前驱组优先合同](../../contracts/published/http-api/energy-registered-ingest-v2/README.zh-CN.md)

## 3. 获批后实施边界

| 变更面 | 白名单 |
| --- | --- |
| 登记写入入口 | `backend/app/equipment_observation/api/routes.py`、`backend/app/equipment_observation/api/write_source_contract.py` 中的能耗登记写入路由及 OpenAPI。通过现有组优先解析调用原批次服务。 |
| 聚焦回归 | `backend/tests/test_energy_registered_ingest.py`、`backend/tests/test_energy_sampling_groups.py`、`backend/tests/test_energy_task_usage.py`、`backend/tests/test_openapi_router_tags.py`，以及 `backend/tests_mysql/test_energy_registered_ingest_mysql.py`、`backend/tests_mysql/test_energy_sampling_groups_mysql.py`、`backend/tests_mysql/test_energy_task_usage_mysql.py`。仅适配目标路由并验证现有行为。前驱 HTTP 回执在同一隔离测试库生成。 |
| 合同与入口文档 | 在 `contracts/published/http-api/energy-registered-ingest/` 添加双语 README、`openapi.json` 和合成批次示例。更新历史两个目录的双语 README、根 `contracts/README.md`、`contracts/README.zh-CN.md`、后端模块双语 README 的写入入口及历史标记。 |
| 任务记录 | Development 维护本任务 `tasks.md`，Verification 维护本任务 `checklist.md`。协调者同步项目索引。 |

采样组目录、来源管理、机器 Bearer `POST /api/v1/integration/energy/samples`、同路径公有 GET、其他读接口和单价作为边界回归对象。批次沿用现有样本和回执表，发布面为后端路由和合同。数据库迁移与历史改写、单价对接、前端功能及采集端开发属于另行批准的范围。实施使用 `backend-arch` 和 `project-governance`，后端验证使用项目 `uv` 和声明的测试环境。若现场 dev 正在热加载正式源码，先在隔离源码与数据库完成候选和独立验证，真实整合及服务采用依对应批准执行。

## 4. 验收

| ID | 隔离验证标准 |
| --- | --- |
| AC01 路由与 Swagger | 核对 Energy 中仅有原路径登记 POST，OpenAPI 正文为组优先。通过原路径成功写入一包并核对样本与回执，原 `/v2` 请求返回 404。 |
| AC02 两种前驱回执 | 切换前分别通过当时的表计优先、组优先入口创建两个实际批次。切换后用原路径提交各自等价的组优先包，核对响应原 ID、记录顺序、正文摘要、合同及结果版本和样本回执数。为既有身份改写读数或任务号时返回 409。 |
| AC03 校验与整包提交 | 在无键冲突的隔离配置用新时刻发送原样表计优先正文，验证预期 422 并核对样本与回执数。覆盖禁用来源、无效组合、格式和区间错误，以及同批次并发重试的现有结果。 |
| AC04 既有接口 | 复验已配置机器 Bearer 写入、来源管理、最新读数、历史和任务用量读取。切换前后的查询可查原有记录。 |
| AC05 回退演练 | 候选写入新包后恢复前驱应用与对应发送方式，同库保留记录并以等价请求取回相同回执。再次切换验证原路径读写。 |
| AC06 工程交付 | 核对聚焦测试、隔离 MySQL、实际注册路由、OpenAPI 和双语链接。记录候选范围与实际验证结果，附正式交付可验证的源文件或补丁信息。 |

## 5. 采用、风险与修订

选定目标的维护窗口前，核对已知调用方及当前配置，列出表计优先旧包、组优先旧路径及待确认批次的处理方式。协调暂停或完成旧配置下的在途请求，保留待补发正文与回执核对线索。切换后从实际接入路径核对新合同、样本历史及回执，确认后按新约定恢复发送。出现调用方未就绪、响应异常或队列处理不可确认时，停在相应步骤并报告，由 Human Owner 决定恢复前驱或继续切换。回退采用同一数据库及前驱的两条入口，按各自原有格式回放。

2026-11-30（Asia/Shanghai），Human Owner 指定组优先合同沿用原接口名。

Human Owner 引用包含 ARCH-ENERGY-010 r1 和目标接口的交接说明，批准按 STD 实施 R01–R05 并在隔离环境验证。获批稿登记前的 SHA-256 为 `5356aa39f134f39e48e64cb1da1f9dbf974d2a68a4d80c56fcaf3d4bdd665595`。Human Owner 原话如下。

> 批准先做清退吧。完成之后告诉我还有什么任务要做？

正式采用、发送方配置更新及现场补发另行批准。Development 交接后由 fresh-context Verification 独立核验，再提交 Human Owner 最终验收。

无临时资源。

## 6. ARCH-ENERGY-010 r2 已批准增量

2026-11-30（Asia/Shanghai），Development 在核对 r1 调用方时发现两条隔离 MySQL 回归直接构造了表计优先测试包。本增量基于已批准的 ARCH-ENERGY-010 r1，SHA-256 为 `e300ffd0d667808b53b23a50f2c7d891f4cff1627184b4826d405cd0576e9105`。

2026-11-30（Asia/Shanghai），Human Owner 批准精确 r2，状态为 `owner_approved`。获批草案登记前的 SHA-256 为 `d379f5428c9c550ba78db2d5f804e6f9c3a6405c9489f7cac6727a98d6513afc`。Human Owner 原话如下。

> 批准 ARCH-ENERGY-010 r2，仅调整这两项 MySQL 测试造数，继续隔离验证。dev 切换等我另行批准。

r2 在第 3 节「聚焦回归」仅增加以下两份文件的合成造数调整。登记写入运行源码、合同、R01–R05、AC01–AC06 及真实采用边界均以 r1 为准。

| 新增写入白名单 | 造数和原有验证目标 |
| --- | --- |
| `backend/tests_mysql/test_energy_curve_groups_mysql.py` | 将登记批次的 `items["meter1"]["electricity"]` 改为 `items["electricity"]["meter1"]`，保留 `primary: 0`。既有 `test_curve_migration_guarded_successor_and_http` 核对原路径写入返回 200、等价批次重放回应一致，并保留曲线读取、迁移保护和机器 Bearer 断言。 |
| `backend/tests_mysql/test_energy_meters_mysql.py` | 基于组优先共享 `batch()`，在 `items["electricity"][新表计标识]` 追加 `{"values": {"reading": 0}}`。既有 `test_meter_migration_permissions_and_atomic_updates` 核对原路径写入返回 200、回执含三条记录和相同批次重放一致，并保留表计权限、兼容 profile 和机器 Bearer 断言。 |

由 r1 白名单内的 `backend/tests/test_energy_registered_ingest.py` 提供面向现行合同的组优先共享 `batch()`。前驱写入和旧正文拒绝用例使用明确的表计优先夹具。`backend/tests_mysql/test_energy_public_reads_mysql.py` 列为运行验证项。其 `test_public_reads_on_mysql_and_loopback_http` 复用共享测试包，继续核对两条记录、等价重放和已有公有读取及鉴权断言。

Human Owner 批准精确 r2 后，以既有候选运行源码加上上述合成造数调整，在隔离 MySQL 复验三个具名用例，并将结果纳入 AC06 和 Development 交接。fresh-context Verification 按对应获批版本独立核验。真实 dev 采用、发送方切换和最终验收沿用各自批准条件。
