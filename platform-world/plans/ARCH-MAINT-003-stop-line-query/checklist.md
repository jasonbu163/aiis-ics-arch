Task ID: ARCH-MAINT-003
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Handoff: Human Owner 已于 2026-12-18 完成本机 dev 终验，主会话已按授权完成资源收尾
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 独立验证记录

2026-12-16，Verification 在 fresh context 复核 [r1 规格](spec.md) 与 [Development 交接](tasks.md)。正式工作树 HEAD 为 91e0fd692dfa23f5585270d619714415dad4f328，交付源码已整合、未提交。核查 git diff 及实际文件，HEAD 差异混有先前免认证和类型配置工作，无法仅由 HEAD 单独还原本次增量。按交接核对新增模型、路由绑定、测试和合同，未发现本项越界。QA 仅新增本清单。

## 验收结果

1. 通过。内存 SQLite 公共 POST 写入同线四条和相似编码一条。带空格的完整编码结合 integration、UTC 下界和上海时间上界，双闭区间得到两条，每页一条且顺序正确。子串和不匹配来源返回 200 空页。CRUD 在等值条件之后计数，再按事件时间和 id 降序分页。独立追加同时间数据，确认 L%_ 仅匹配两条同名记录，排除 LAB 和 XL%_，较大 id 在前。
2. 通过。省略参数含历史记录共六条，id 详情保留编码。空串、纯空格、制表换行、65 字符均为 422，64 字符可回查。公共故障、保养列表仍分别使用 PublicTimeQuery、PublicDateQuery，传 lineCode 均为 422。
3. 通过。create_app(testing=True) 生成的维保集成 paths 与发布 v1 完全一致，发布 schemas 逐项一致。仅公共 GET /api/v1/integration/maintenance/stop-records 声明可选 lineCode。双语 README 与 examples/stop.json 的 LINE-01 示例和筛选规则一致。

## 可复核命令及边界

- 仓库根执行 `git diff --check -- platform-world/backend-python/{app/maintenance,tests/test_maintenance_records.py} contracts/published/http-api/maintenance-records-v1`，退出 0。
- platform-world/backend-python，Python 3.13.3，执行 `UV_CACHE_DIR=../../.local/ARCH-MAINT-003/uv uv run --no-sync --locked --offline python -B -m pytest -q tests/test_maintenance_records.py -p no:cacheprovider`，11 passed，退出 0。
- 同一 uv 前缀执行 `python -B -`，用 runpy 加载上述测试的 isolated fixture，执行前述特殊字符、同时间、长度及空白 HTTP 断言，并检查合同双语 README 相对链接及示例，退出 0。

Verdict 为 qa_passed，无阻塞。未写真实库、未验证 MySQL 排序规则和常驻服务版本，目标环境可用性未确认。未部署、未做现场操作。仅交 Human Owner 最终验收。

临时资源收尾：隔离内存库已随进程释放，QA 无新增持久资源。沿用 Development 的 .local/ARCH-MAINT-003/uv/ 缓存供复验，验收且无人使用后由协调人清理。

## Human Owner 最终验收 · 2026-12-18 · 本机 dev

Human Owner 在主会话明确终验 ARCH-MAINT-003 r1，接受公共停机实绩列表按产线编码完整匹配和分页查询。原独立结论为 `qa_passed`，正式源码已整合，无本任务数据库迁移。

主会话在本机 dev 回查 `GET /api/v1/integration/maintenance/stop-records?lineCode=TEST-LINE-003`，依次返回 ID `[3, 5, 4]`。在已整合的 ARCH-MAINT-004 功能上，按产线专用路径和任务号 `TASK-20261216-001` 查询均得到相同顺序，按任务分页依次为 2、1、0 条。后两项为交叉核对，新增路径与任务号能力归 004。

Owner 接受已报告的非阻塞遗留事项。外部联调、ARCH-BE-015 和上线另行处理。

主会话已清退唯一的临时资源 uv 缓存，核实 `.local/ARCH-MAINT-003/` 已移除。保留 QA 证据及 dev 数据、配置和常驻服务，后续处置另批。Verification 仅登记主会话执行及核实的结果，未重跑 QA。
