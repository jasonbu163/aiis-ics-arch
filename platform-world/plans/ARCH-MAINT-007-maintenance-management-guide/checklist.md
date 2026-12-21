Task ID: ARCH-MAINT-007
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已于 2026-12-19 终验 ARCH-MAINT-007 r1，确认双语手册作为后续业务模块的文档样板，交主会话同步 PW 双语索引
Workflow Mode: STD
Execution Mode: agent_team_same_session

# Human Owner 最终验收 · 2026-12-19 上海时间

主会话转达 Human Owner 原话「最终验收 ARCH-MAINT-007 r1，确认双语维保管理模块使用手册作为后续业务模块的文档样板，按 STD 完成收尾。」

主会话已核实两份手册和两份目录的哈希与交付快照一致，无任务临时资源。Verification 仅登记本次终验决定，未重跑 QA。下方待验和交接表述保留独立验证完成时的状态，原 `qa_passed` 结论与离线验证边界不变。

# r1 独立验证 · 2026-12-19 上海时间

**qa_passed**。AC1–5 离线核对通过，无阻塞或返工项。仅验证[中文手册](../../docs/maintenance-management-guide.zh-CN.md)、[英文手册](../../docs/maintenance-management-guide.md)和两处目录入口。Human Owner 最终验收待定。

## 验证对象

在 Development 交接后以 fresh context 独立读取根契约、根与 PW 文档、流程、[批准规格](spec.md)、[开发交接及自检输出](tasks.md)、正式工作树的差异和未跟踪原文。HEAD 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`。spec 和 tasks 的 SHA-256 分别为 `638166bd188d6035082633793a4c2bbed43a5e493301defba624fb6a37afabd0`、`d22aeaf37808b58b095ca26d0895bf18182686bf124340ea1d9d7df5b414e993`。四份交付文件逐项匹配 tasks 的交付快照。

## 验收结果

| 验收项 | 独立证据与结论 |
| --- | --- |
| AC1 通过 | 从同语言目录进入，手册互链及返回入口均正确。每版 9 章、14 个相对链接（含 8 个页内锚点）、10 张表、2 张图。检查表格各行列数、图中三条独立业务路径和五表逻辑关系。两版角色导航、案例顺序、填写值、结果与排错相符。 |
| AC2 通过 | 对照前端 README、维护模块 manifest.js、records.js、api/records.js、三份页面组件和双语 locales，以及后端 api/records.py、core/deps.py。五页路径及授权键一致。三类台账的查看和增改删分别要求 auxiliary、maintenance、maintenance，管理员可访问。类型和字段两页及其管理接口均要求管理员。已核对配置改名、禁用和恢复，字段开关、筛选、详情、来源、网页必选项目和公共可省略项目。 |
| AC3 通过 | [集成合同](../../../contracts/published/http-api/maintenance-records-v1/README.zh-CN.md)、[OpenAPI](../../../contracts/published/http-api/maintenance-records-v1/openapi.json)、注册入口、路由、schema、service 与 CRUD 一致。5 对分组、16 条公共路径、19 个操作（16 GET、3 POST），其中业务编码 GET 为 2+3+3。逐版解析 3 份请求及 1 份响应节选，检查字段类型、必填、允许键、长度、枚举、日期、偏移和 data.id 层级。逐版核对 26 处带资源的请求片段，另从第 6 章索引核对停机及保养列表 GET。已核实组合查询、分页、读回、重复提交、可信网络限制及配置前提。未见密钥、真实服务地址或本机路径。 |
| AC4 通过 | 对照[模块与恢复说明](../../backend-python/app/maintenance/README.zh-CN.md)、models 和迁移 63ee9a7124d0、b3a950e71c24、a14c802e71b5、f68a51bd2390、c716ab3d90ef。三表独立 ID，设备索引非唯一，类型联合主键、字段键按类别唯一，扩展值归各记录 JSON。虚线未当作外键。核实 logs、配置值 maintenance-logs、隐藏别名范围、两套退役 CRUD 404、请求体和查询旧键 422，以及表、列、索引退役。未见须交 PM 裁定的冲突。 |
| AC5 通过 | 交接载明来源、命令、结果和限制。正式工作树两份 docs/README 各加一行，两份手册为未跟踪文件。PW 计划和任务目录交接行由主会话同步，未把其他任务差异计入本次。QA 仅新增本文件。 |

## 历史锚点与复算

- [002](../ARCH-MAINT-002-stop-status-and-types/checklist.md)、[003](../ARCH-MAINT-003-stop-line-query/checklist.md)、[004](../ARCH-MAINT-004-maintenance-api-standardization/checklist.md) 支持停机补录、停用后读写差异、非法区间零结果和任务分页。主会话另据当时用户提供的 GET 转达三条区间与影响设备。按时间降序复算 25、10、15 分钟，页长 2 得 `[3,5]`、`[4]`、`[]`，总数 3。
- [005](../ARCH-MAINT-005-maintenance-items/checklist.md)、[006](../ARCH-MAINT-006-retire-legacy-maintenance-items/checklist.md) 与批准规格支持网页 #1、故障 #3 和保养 #2。历史明细由主会话据原会话补充确认。故障 22:30–22:48 为 18 分钟，五项含现场已有 faultLevel，合同 fault-fields.json 仅定义其余四项，需逐键确认启用和渠道权限。
- 按上海 2026-12-18 复算，余 8 天正常，7 天和 0 天预警，12 月 10 日加 7 天为 17 日已超期，清空周期为 null 和 pending。12 月 18 日加 30 天为 2027-01-17。按设备页长 1 得 `[2]`、`[1]`、`[]`，总数 2。网页和集成来源有别。示例 ID 42 为教学值，跨日状态依实际查询日计算。

## 命令、限制与交接

仓根 Darwin arm64，Python 3.9.6、Node v22.19.0。以下为本轮离线检查。

1. `git rev-parse HEAD`、`git diff HEAD -- platform-world/docs`、`git diff --check HEAD -- platform-world/docs platform-world/plans/ARCH-MAINT-007* platform-world/PLAN*.md platform-world/plans/README*.md`、`git status --short -uall -- platform-world/docs platform-world/plans/ARCH-MAINT-007*`、`shasum -a 256 platform-world/plans/ARCH-MAINT-007*/*.md platform-world/docs/{maintenance-management-guide*,README*}.md` 均退出 0。用 rg、cat、sed 阅读上述实现。初查迁移文件名未匹配，按带时间前缀的实际路径复查。注册入口按 core/registrar.py 复核。
2. `python3 -B -` 内联标准库检查链接、表格、双语参数、JSON 和 OpenAPI 引用，解析查询键并复算时间、状态和分页。初次提取将索引中的相对后缀 GET /{id} 当成独立路径，限定完整资源路径后重跑退出 0，后缀按所属资源另核。
3. `node -` 以 vm 调用本机已有 Goodnotes 内嵌 Mermaid 解析器。首次因无 DOM 导致 sanitize 不可用，退出 1。仅在验证进程内将该文本处理步骤替为 String，四个原文图块均识别为 flowchart-v2，退出 0。此项仅验证语法和人工读图，未验证渲染或 HTML 清理。

正式工作树文档可直接审阅。未联网、发请求、登录网页、运行服务或数据库、执行迁移、写数据、安装依赖、提交或发布。未复跑历史联测或验证目标环境可用性。无新增环境采用步骤。由主会话同步 PW 索引，交 Human Owner 最终验收。

无临时资源。
