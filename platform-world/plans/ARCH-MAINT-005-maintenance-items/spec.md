Task ID: ARCH-MAINT-005
Revision: r4
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-005 r4，交 Development 按 STD 继续开发。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 保养项目与快速登记、故障日志人工留档
Owner: Platform World 维保管理
Acceptance Chain Reference: r4 增量及下列 r3、r2 未被替代的条款
Related Task: ARCH-MAINT-004

# r4 已批准差异

Human Owner 明确“对，故障实绩就是停机实绩，我刚才说错了。就按你说的方案调整，批准 ARCH-MAINT-005 r4，按 STD 继续开发。”沿用停机实绩为主，不增设故障实绩。以下内容优先于下方历史规格。保留 r3 直接登记设备编码、无物理外键、应用层旧引用保护、配置管理、字段管理、后端日期与状态计算、合同兼容及迁移安全要求。

## 登记与配置

1. 配置管理及保养日志界面将“保养类型”统一称为“保养项目”，沿用 maintenanceType 字典、编码和现有权限。管理员在网页新增、启停具体项目，操作员从保养日志下拉选择。保留已有类型与历史回显，不强制改写，不建新表或新增权限。
2. 网页快速新增必填设备编码、保养项目。保养日期默认上海当天，操作人默认已知登录人，两者可修改。产线、任务号、保养内容、周期和备注选填，自定义字段保留。有周期时才展示下次保养日期和状态，0 天也算有周期。计算依据缺失时 API 仍返回 nextDate 为 null、status 为 pending。
3. 取消“完成保养”和一键更新保养周期的网页操作及相应旧验收要求。每次保养独立新增，同设备同项目可多次登记，已有日志保留。正常查询、纠错编辑、删除确认保留。网页必填规则不扩大到旧 API 客户端。公共 POST /api/v1/integration/maintenance/logs 示例仅需 equipmentCode、maintenanceType、lastDate、operator，使用已启用项目编码。
4. 故障日志用于处理完成后人工留档。检查操作人、故障原因、处理措施、处理结果的现有能力，缺项优先通过现有字段管理及自定义字段配置示例补齐。保留故障及停机合同，不自动生成记录，不向实际环境写入示例数据。

## 验收与交接

- 沿用原变更边界，涵盖上述维保页面、双语文案、字段配置案例、公开接口示例和对应测试。隔离验证管理员配置、操作员选择、停用与历史回显，网页默认值、可改项、周期缺省及零天、同设备同项目连续新增后历史不变、纠错及查询删除。核对四字段公共 POST 与回查、旧客户端兼容、故障日志四项信息在网页和公共 API 的写入及回显。
- r3 隔离候选交接已归档于 .local/ARCH-MAINT-005/handoff-r3，独立 QA 因缺隔离 MySQL 证据为 qa_blocked（B-R3-QA1-001）。r2 阻塞记录保留在下方。r4 使用本任务隔离候选重新开发、交接及独立验证，不以旧结论代替。隔离 MySQL Docker 和实际 dev 库操作仍需另行授权，尚未获批。

---

## r3 历史规格全文

Task ID: ARCH-MAINT-005
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-005 r3，主会话已先交付维保模块原理、表联动与公共 API 说明，交 Development 按 STD 继续开发。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 保养日志设备编码、无物理外键及配置管理
Owner: Platform World 维保管理
Acceptance Chain Reference: 本版增量与下列 r2 未变更条款
Related Task: ARCH-MAINT-004

# r3 已批准差异

r2 经批准并完成隔离开发交接，独立 QA 因缺隔离 MySQL 证据为 qa_blocked（B-QA1-001），未整合、未迁移、未最终验收。原候选不得直接应用。以未执行 r2 迁移的正式基线为起点，以下条款替代 r2 对应内容，其余设备编码、后端日期和状态计算、接口兼容、资源及交付约束继续沿用。下方 r2 批准仅为历史记录。

1. 取消 maintenance_logs.maintenance_id 到 maintenance.id 的物理外键及 ORM 强关系。maintenance_id 原为维保项标识，暂留可空普通整数保存原值。设备编码及类型码均不加外键。按设备编码新增时 ID 留空，主流程不建档、不 JOIN 维保项。旧调用显式提交 maintenanceId 时仅作兼容引用，应用层校验已有项，无效即拒绝，不推导设备或类型。历史读取保留 ID，需要旧名称时仅对有历史 ID 的记录单独兼容查询。局部更新保留原引用。仅为防止孤立引用，允许在原维保项删除路径增加应用层引用保护，覆盖与旧写入并发场景。保留旧表和接口，不新增维保项页面。
2. 原「类型管理」菜单、标题及对应英文改为「配置管理」，沿用路径、权限和停机类型、保养类型两个页签。日志 maintenanceType 使用保养类型编码，沿用现有启停、历史回显及写入校验。字段管理保持独立。无新增配置表、类别、公共管理接口或跨模块改造。
3. 在 r2 迁移范围内先核验目标、实际外键定义及孤立 ID，异常在 DDL 前阻断。升级核对无目标外键、历史值完整、非唯一设备索引及可空列。降级前检查空 ID、孤立 ID、设备编码丢失及其他有损风险，不安全时阻止并按备份恢复方案处理，安全时恢复原非空约束和外键。不得伪造引用、清空数据或删除历史表。
4. 增验隔离 MySQL 正反向迁移及阻断、无建档读写、旧 ID 有效和无效、并发删除保护、历史回查。浏览器核对双语菜单、权限、两个页签及字段管理，验证保养类型启停对网页与公共 API 的影响、历史显示和原路径兼容。批准后按新候选重新交接及独立 QA，不能沿用旧结论代替。真实库与 Docker 操作仍需另行授权。

---

## r2 历史规格全文

Task ID: ARCH-MAINT-005
Revision: r2
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-MAINT-005 r2，交 Development 按 STD 实施。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 保养日志设备编码与到期计算
Owner: Platform World 维保管理
Acceptance Chain Reference: 本规格验收标准及 Development Lifecycle Workflow
Related Task: ARCH-MAINT-004

# 保养日志按设备编码登记及后端统一计算

r1 维保项管理页面仅为草案，已被替代。Human Owner 在讨论方案后明确回复“好的，就按方案C，第五部分也一起调整，nextDate 和 status 由后端统一计算。批准 ARCH-MAINT-005 r2，按 STD 开始开发。”本规格随后按该批准内容落文。此批准不含真实库迁移、Docker 操作或最终验收。

## 范围与决策

1. 保养日志沿用故障日志的 equipmentCode 口径。新方式必填，去首尾空白后 1–64 字符，可重复，无需建档。lineCode、taskNo 选填，沿用现有校验。旧调用方省略设备编码且提交有效 maintenanceId 时可继续写入，保持外键校验。显式空白或超长编码拒绝。历史无编码记录仍可查看、完成及维护，局部修改不得丢失旧关联。不得把维保项 ID、名称或未确认的维保项编码当作设备编码。
2. PW 保养日志页复用既有组件、权限、中英文及主题。列表、详情、增改、删除确认以设备编码识别对象，保留可区分重复编码的记录信息和按日志 ID 操作。支持按设备编码查询、重置、分页。新增无需维保项下拉或私有建档请求。保留完成保养、保养类型、业务字段和自定义字段，历史缺失编码明确显示缺失。不得新增维保项管理页。
3. 保留 /api/v1/maintenance/logs、/api/v1/integration/maintenance/logs 和各自既有别名、鉴权、响应封装、ID 单查、分页、产线及任务号查询。私有和公共列表支持 equipmentCode 精确过滤，公共新增 GET /api/v1/integration/maintenance/logs/by-equipmentcode/{equipmentCode}，沿用故障日志同类路由的分页、排序、无匹配和路由优先级。各读取入口返回一致的设备编码与派生结果。Swagger、contracts/published/http-api/maintenance-records-v1 双语说明及示例同步，说明新旧输入、空值、分页、派生字段和过渡边界。
4. 显式 Alembic 迁移为 maintenance_logs 添加可空 VARCHAR(64) equipment_code 和非唯一索引，maintenance_id 改为可空，保留原外键和已有值。迁移前核实目标、版本、现有结构、自定义字段定义及存量数据键冲突，遇冲突中止并报告，预防后续同名占用。仅有已确认映射时才回填，否则留空。回退前检查空外键和可能丢失的设备编码等数据，不可安全回退时须在破坏性操作前阻止，给出备份恢复路径，禁止伪造关联或删除日志。
5. 后端按纯日期 lastDate 加 cycleDays 个自然日得到 nextDate。按 nextDate 减上海当天的天数计算 status，负数 overdue，0 至 7 含两端 warning，大于 7 normal。依据不足时 nextDate 为空、status 为 pending。沿用既有周期约束，零天按当天处理，日期越界须受控拒绝。增改、完成保养基于合并后的最新输入计算。旧客户端传入 nextDate、status 不可覆盖计算。网页只读预览，保存后以后端为准。读取及筛选按同一上海业务日计算，先过滤再分页，跨天无需重存，读取不得改写更新时间。完成保养沿用现有动作更新保养日期，再计算下一周期。

## 变更边界与风险

- 限 platform-world/backend-python 维保模块、直接相关 API 装配、校验、迁移及测试，platform-world/frontend-javascript 维保页面、调用、双语资源及测试，上述公开合同、相关 README、PW PLAN 与任务目录双语索引、结构索引和本任务角色文档。不得更改停机、故障、维保项管理接口及无关模块的既有语义，不增加公共修改或删除能力。范围实质变化回 PM。
- 本机 8000 有热更新风险。允许在 .local/ARCH-MAINT-005/ 隔离候选、测试资源与独立端口，保护现有工作树和其他任务资源。禁止向未迁移的常驻服务热切换不兼容源码。真实库操作、Docker 启停及资源创建另获授权。切换前核验目标身份、冲突、迁移链、可恢复备份及服务顺序，异常即停。正式整合核对候选差异、实际启动入口和目标可用性，验收后定向清退。

## 验收与交接

1. 隔离验证无建档网页及公共新增、重复编码多条、空白与长度边界、合法及无效旧 ID、历史空编码、编辑、完成、删除确认、类型与扩展字段保留。按 ID、设备、产线、任务、别名回查，对照筛选、总数、跨页无重漏和空页。核实 Swagger 与双语示例、权限、页面中英文及真实浏览器交互。
2. 固定上海日期覆盖 -1、0、7、8 天，跨上海午夜、零周期、缺失与清空依据、部分更新、派生值冲突及溢出。验证跨天前后各读口、筛选、分页和网页一致且无读写副作用。
3. 隔离 MySQL 验证升级、结构索引、旧关联保留、冲突阻断、新旧写入、安全回退及有损回退阻断。未获所需环境授权须记录阻塞，不以静态检查代替迁移证据。
4. Development 按 backend-arch、frontend-ui、i18n-workflow、interface-lineage-audit 和 PW 界面约定实施，tasks.md 记录自检命令、构建、证据、限制及部署回退步骤。developer_handoff 后由独立新上下文 Verification 创建 checklist.md 并复核精确候选，最终验收归 Human Owner。目标可用后由用户在页面手动新增保养日志，主会话继续公共 API 联测，开发和 QA 不代写 dev 数据。
