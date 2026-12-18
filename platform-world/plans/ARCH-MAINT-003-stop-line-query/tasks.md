Task ID: ARCH-MAINT-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Spec: [已批准 r1](spec.md)
Handoff: 交协调人启动 fresh-context Verification

# Development 实施与交接

已整合至正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `91e0fd692dfa23f5585270d619714415dad4f328`，未提交。下列六个文件在进入本任务前均有前序未提交修改，包括免认证及类型合同。相对 HEAD 的完整差异包含这些修改。本次增量仅含下列内容和本 tasks.md。

- `platform-world/backend-python/app/maintenance/schemas/records.py` 增加 PublicStopQuery，继承原时间筛选并复用 Code，去首尾空白后 1–64 字符。
- `platform-world/backend-python/app/maintenance/api/records.py` 导入并仅在公共停机列表绑定新模型。既有 CRUD 对 line_code 等值过滤后计算总数，再按事件时间及 id 降序分页。未改写入、权限、私有接口或数据库。
- `platform-world/backend-python/tests/test_maintenance_records.py` 新增公共停机按线筛选用例和集成 Swagger 参数归属断言。
- `contracts/published/http-api/maintenance-records-v1/` 内 `openapi.json` 仅在公共停机列表 GET 的 to 后追加可选 lineCode。生成时用 FastAPI 挂载正式 router 并断言原参数序列不变。`README.md` 和 `README.zh-CN.md` 增加对应说明及沿用 stop.json 的 LINE-01 查询示例。

## DEV self-check

在 platform-world/backend-python 使用 `UV_CACHE_DIR=../../.local/ARCH-MAINT-003/uv uv run --no-sync --locked --offline python` 执行以下参数。

- `-m pytest -q tests/test_maintenance_records.py -p no:cacheprovider -k public_stop_line_filter` 实施前失败，退出 1，原接口无法返回带该参数的列表数据。此前默认 uv 缓存访问受限，直接 uv run pytest 收集缺 pytest_asyncio，退出 4，改为上述仓库解释器入口。
- `-m pytest -q tests/test_maintenance_records.py -p no:cacheprovider` 实施后 11 passed，退出 0。内存 SQLite 经公共 POST 创建同线多条及相近编码，验证省略、去空白、完整匹配、来源交集、时间双闭边界、跨页顺序与总数、空页、详情、空串和空白 422、故障和保养拒绝该参数。正式 create_app(testing=True) 的集成 paths 及发布 schema 对照通过。
- `-m compileall -q app/maintenance/api/records.py app/maintenance/schemas/records.py tests/test_maintenance_records.py` 退出 0。
- 仓库根执行 `git diff --check` 限定上述源码、测试与合同目录，以及 `python3 -` 检查两份 README 相对链接和 stop.json 产线示例一致性，均退出 0。

## 验证边界

交接 r1 当前工作树。未核对常驻服务是否加载新源码，未做实际 MySQL 或外部联调，无真实库写入、现场操作或部署。等值比较遵循目标库列排序规则，SQLite 自检无法证明其他数据库的大小写行为。独立验证和最终验收待后续角色执行。

临时资源仅保留 `.local/ARCH-MAINT-003/uv/` 供复验，验收且无人使用后由协调人清理。内存数据库随测试释放，无独立服务或 worktree。
