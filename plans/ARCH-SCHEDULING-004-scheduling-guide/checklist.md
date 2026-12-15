Task ID: ARCH-SCHEDULING-004
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-SCHEDULING-004 r1，排班管理第一阶段收尾
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 首轮独立验证 2026-12-15（qa_failed）

在 Darwin arm64 正式工作树 545f008615558b08d7e686dad4d96f2da3da7507 以 fresh context 核查 [批准规格](spec.md) 与 [开发交接](tasks.md)。git rev-parse HEAD 和 shasum -a 256 核对通过，tasks 摘要为 3bc6d5bc8d3651942c558e9b2c1e62db66d539609620ecd85030e0f663206bf7，规格与四个交付文件摘要均匹配。工作树另有其他任务改动，索引 diff 含已有能耗入口。

## F01 · AC02 未通过

[中文](../../platform-world/docs/scheduling-management-guide.zh-CN.md)和[英文](../../platform-world/docs/scheduling-management-guide.md)第 28 行仅要求配置页面访问权与 scheduling.config。按此前提使用无 scheduling.read 的普通角色，打开班组或自定义字段时，ConfigPage.vue:208–216 调用 listTeams / listFields 并在失败时设置 loadError。后端 app/scheduling/api/routes.py:165、191 两个 GET 均要求 scheduling.read，core/deps.py:29–50 对非 admin 逐项检查，缺权触发 403，无法核对保存结果或默认字段。此为静态复现路径。第 4 节权限表正确，但首次配置前提缺项。请 Development 双语补足读取权限，明确继续录入和编辑还需要对应页面及 scheduling.write，保留管理员例外。重交后复验。

## 其余验收及命令

- AC01 通过。双语索引、互链、关系图、两班案例及命令一致。AC02 其余步骤抽查配置页、前端 manifest 和初始化迁移 workContent，与 002 已验收基线相符。
- AC03 通过。services/async_records.py 和 crud/async_records.py 核对取消、停用无回退、快照和多匹配，起点包含、终点排除。
- AC04 通过。公开 OpenAPI 五路径六操作与路由、私有权限表、重放及错误说明一致，旧入口参照 003 验收。后端目录执行 `.venv/bin/python -B -m pytest --noconftest -q -p no:cacheprovider tests/test_scheduling_contract.py tests/test_scheduling_openapi.py`，6 passed，退出 0。
- AC05 通过。models/records.py 六表外键及唯一约束与手册一致，任务号位于整条 items，未混同订单、幂等键或主键。
- AC06 通过。git diff --check -- platform-world/docs 无输出。项目 .venv/bin/python -B - 内联检查四文件相对链接、手册围栏与尾空格、sh -n、替换 ID 后 JSON 解析及 OpenAPI 路径，退出 0。开发已列一手依据与限制。

无环境阻塞。文档已整合，未渲染 Mermaid、运行浏览器、调用服务或写库，未验证目标环境可用性。待修订复验，Human Owner 尚未终验。无临时资源。

## 2026-12-15 F01 独立复验 · qa_passed

fresh context，Darwin arm64 正式工作树。git rev-parse HEAD 同首轮，shasum -a 256 核对 tasks.md 为 1a28fed59d81c784b37e1ce484647e5706ba068ec5649c7d3420e462f0896b96，规格及四份文档摘要匹配重交接。

- F01 关闭，AC02 通过。rg、sed 对照 ConfigPage、RecordsPage、CalendarPage、RecordDialog 请求、routes.py:53–208 与 core/deps.py:29–50。双语第 28 行明确配置页访问权及 config、read，第 52 行明确对应页面访问权、查看需 read、新增和编辑另需 write，均保留 admin 例外。与第 141–143 行权限表一致，AC01、AC04 受影响部分通过。
- AC06 通过。git diff --check -- platform-world/docs 退出 0。项目 .venv/bin/python -B - 检查四文件本地链接和手册尾空白通过，随后逐字比较代码块因两处翻译注释退出 1。用 sed 提取围栏并以 diff 确认仅示例 ID 和返回 ID 注释不同，去注释比较退出 0。
- AC03、AC05 及其他未改内容沿用首轮证据。无阻塞，交 Human Owner 终验。文档已整合，未重跑测试或浏览器，未操作服务和数据库，未验证目标环境。无临时资源。

## Human Owner 最终验收 · 2026-12-15

由主会话转达 Human Owner 决定，Verification 据实登记为 `owner_accepted`。原话如下。

> 验收 ARCH-SCHEDULING-004 r1，排班管理第一阶段收尾。

本次仅登记终验，未操作服务或数据库。无临时资源。
