Task ID: ARCH-MAINT-002
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-002 r1，交 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 停机状态一致性与停机及保养类型配置
Owner: Platform World 维保管理
Acceptance Chain Reference: 本规格第 6–7 节及 Development Lifecycle Workflow
Related Task: ARCH-MAINT-001

# 停机状态与维保类型管理 · r1

## 1. 依据与实施顺序

本机手测中，`TEST-LINE-001` 有 15:00 至 15:30 的停机区间、时长 30 分钟，却显示「停机中」。网页表单默认 `active`，后端校验时间顺序后独立保存状态。停机的六种类型、保养的四种类型来自前端固定列表，后端只做别名归一化。现行集成接口免认证，集成新增由后端赋值 `source=integration`。 [前端表单](../../frontend-javascript/src/app/maintenance/views/RecordsPage.vue) · [后端服务](../../backend-python/app/maintenance/services/records.py) · [集成合同](../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)

1. 修正停机后端读写和筛选的状态口径，再接入网页只读预览。用历史反例和网页、集成写入验证。
2. 新增停机及保养类型配置，接通管理页、业务页面、集成查询及公开合同。在隔离库验证升级、默认项和启停。
3. 完成独立验证后，在经授权且已准备的环境继续网页与 Swagger 手测。

## 2. 停机状态和时间

| 最终有效记录 | 状态 |
| --- | --- |
| 有开始时间且结束时间为空 | `active`（停机中） |
| 结束时间大于或等于开始时间 | `completed`（已结束） |
| 结束早于开始，或写入后缺少开始时间 | 拒绝，原记录或行数保持 |

- 后端用最终有效时间计算状态。更新省略 `endTime` 时保留原值，显式 `endTime: null` 时清空并回到停机中。校验、推导及状态保存归同一次业务写入。
- 私有新增、私有更新及公有 POST 共用规则。保留旧调用方可传的 `status` 字段及现有请求格式校验，合法传值与推导冲突时采用后端推导结果。公开合同标注该输入仅供兼容。保留旧私有时间输入兼容、集成时间偏移要求、上海业务时区及既有时长口径。
- 列表、详情和状态筛选对存量记录均按结束时间即时判定，分页总数使用同一条件。存量状态列及审计时间在读取时保持原值，不执行批量回填。历史异常时间区间保留原数据，停机状态展示仍按结束时间有无，修订时须通过时间顺序校验。
- 新增及编辑弹窗将状态显示为只读，按有效结束时间即时预览。前端提交时间，列表和详情使用 API 返回的状态。故障日志和保养状态口径沿用各自现有逻辑。

## 3. 类型管理

### 配置和兼容

系统字典已有编码、单语标签、排序与状态，但通用接口可修改编码、删除项，权限归 `system-dict`。本版使用独立维保类型表 `maintenance_type_definitions`，一张表保存两个类别，沿用现有维保权限、Registry 和公共控件。 [系统字典模型](../../backend-python/app/system/models/system_dict.py) · [系统字典路由](../../backend-python/app/system/api/routes.py)

| 字段 | 约定 |
| --- | --- |
| `recordType` | `stop-records` 或 `maintenance-logs` |
| `code` | 1–50 位 ASCII，字母开头，后续可用字母、数字、下划线、连字符。同类别下忽略大小写查重，业务写入使用配置中的精确编码，创建后不可修改 |
| `labelZh`、`labelEn` | 各为 1–100 字符，去除首尾空白后非空 |
| `sortOrder` | 0–65535 的整数，按排序和编码稳定排序 |
| `enabled`、`remark` | 默认启用。备注可选，最长 500 字符 |

- 显式 Alembic 加法迁移建表并预置现行双语类型与顺序。停机预置 `equipment`、`coilChange`、`material`、`scheduled`、`qualityIssue`、`other`。保养预置 `daily`、`level1`、`level2`、`level3`。业务表继续保存各自的字符串码，维保项原有关联照旧。
- 类型修改限名称、排序、启停和备注，以停用代替物理删除。停用类型从新增及更换选项中移除，仍可展示和筛选历史记录。历史未知编码按原值展示，已有未知或停用值可以原样保存并编辑其他字段。历史别名继续转为原稳定编码，历史查询可命中对应别名记录。
- 网页与集成提交新类型值时，后端先兼容已知别名，再校验所属类别和启用状态，未知或停用值返回 422。保留既有接口可省略或传空类型的语义。目标环境采用前核对调用方实际编码，为仍需写入的合规旧编码配置同码类型，或先安排调用方改用可用编码。

### 界面和接口

- 「维保管理 → 类型管理」为管理员入口。`/maintenance/types` 上卡用独立左对齐按钮切换「停机类型」「保养类型」，下卡显示各类配置及新增、编辑、启停。复用当前字段管理卡片、列表和表单规则，支持中英文及日夜主题。
- 停机、保养原私有列表各返回可显示的 `typeOptions`，含启用和停用项，供同权限页面填充标签、筛选及下拉框。列表与详情按当前语言展示字典名称，无匹配配置时展示原码。配置管理接口和业务筛选权限分别沿用管理员规则与对应业务页规则。

| 客户范围 | 方法与路径 | 数据 |
| --- | --- | --- |
| 管理员 | `GET /api/v1/maintenance/type-configs?recordType=<type>` | 对应类别全部配置 |
| 管理员 | `POST /api/v1/maintenance/type-configs?recordType=<type>` | 新增指定类别类型 |
| 管理员 | `PUT /api/v1/maintenance/type-configs/{code}?recordType=<type>` | 修改指定类别及编码的可编辑属性 |
| 第三方/SMA | `GET /api/v1/integration/maintenance/type-configs?recordType=<type>` | 免认证读取启用项的编码、双语名称、排序 |

使用既有响应信封和错误显示。新增编码重复返回 409，类别或载荷不合法返回 422，编辑不存在的编码返回 404。Swagger 将上述操作归到 `Maintenance - Type Configs` 并标明网页或集成。维保 v1 双语合同、OpenAPI 和脱敏示例同步变更，记录 POST/GET 既有路径和来源取值照旧。

## 4. 迁移与采用

用包含旧记录的隔离 MySQL 验证加法迁移与版本切换，核对默认项和历史列。升级和模块注册遵循对应工具链及项目规约。兼容的无关迁移推进后，维保能够正常读写。回退应用版本时优先保留已创建的配置和业务数据，明确旧网页可能只能按原码显示新增类型。正式工作树整合、目标库采用与实际手测分别记录。当前规格审批覆盖隔离库迁移验证，常驻 dev 库迁移与真实数据写入按项目约定单独授权。

## 5. 写入范围

批准后，Development 可写入 `platform-world/backend-python/app/maintenance/`、对应 Alembic 后继和后端维保聚焦测试，`platform-world/frontend-javascript/src/app/maintenance/` 及直接相关的前端注册与维保测试。可同步维保模块和 PW 前端双语说明、维保 v1 公有合同及结构变化对应的 `CODE_INDEX.md`。任务证据使用本目录的三文件流程。索引由协调人维护。实现按 `backend-arch`、`frontend-ui`、`i18n-workflow` 和 `code-document-indexer` 执行。

后续事项包括故障状态口径、其他模块数据字典、报表分类改造、来源文案、公有业务编码筛选、现场 SMA 联调及发布部署。

## 6. 验收

| 验收项 | 隔离验证 |
| --- | --- |
| AC01 停机状态 | 私有 POST/PUT 与公有 POST 覆盖结束时间有无、等于开始、早于开始、省略与清空，以及合法旧状态传值冲突。无效写入无副作用，GET 返回推导值。带历史不一致状态的列表、详情、筛选及分页统计一致。 |
| AC02 停机网页 | 执行新增及编辑，填写或清空结束时间可即时看到正确状态，提交后列表与详情相符。测试 30 分钟原案例和开始时间更晚的反例。 |
| AC03 类型配置 | 验证双语默认项、两类同码隔离、同类去重、稳定排序、改名、停用再启用、普通用户拒绝配置、匿名集成查询仅见启用项。 |
| AC04 类型使用 | 网页下拉、列表、筛选、详情同源，第三方匿名 GET 发现编码后 POST 并按 ID 回查。未知、跨类或停用编码的新增拒绝。历史别名、停用和未配置旧值可读，原值记录仍可修改其他字段。回归来源、自定义字段、保养维保项关联。 |
| AC05 交付 | 核对 MySQL 加法迁移前后历史样本、权限、运行时 Swagger 与公有合同。运行锁定依赖的后端聚焦测试、前端注册及构建检查，记录浏览器双语和日夜结果、正式源码位置、目标环境和临时资源。 |

继续手测时，先复查 `TEST-LINE-001` 已结束且仍为 30 分钟。再用合成编码各验证一次网页新增和 Swagger POST/GET，并用停用与回查验证历史显示。按停机实绩、保养日志推进，故障日志既有手测作为回归依据。

## 7. 审批与交接

Human Owner 在主会话批准本规格的精确 r1 范围。

> 批准 ARCH-MAINT-002 r1，按 STD 开始开发。

Development 创建 `tasks.md`，依第 1 节分段实施与自检。完成交接后启动 fresh-context Verification，并在 `checklist.md` 记录独立结果和最终验收。
