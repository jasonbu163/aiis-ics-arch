Task ID: ARCH-MAINT-002
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: Human Owner 已于 2026-12-18 完成本机 dev 终验，主会话已按授权完成资源收尾

# 独立验证 · 2026-12-15 上海时间

在 [r1 批准](spec.md) 和 [Development 交接](tasks.md) 后由 fresh-context Verification 独立复核。正式仓库 aiis-ics-arch 当前未提交工作树，交接清单 .local/ARCH-MAINT-002/dev/source.sha256 的 SHA-256 为 1f0a86b64201cca8bb6798c964e1e5a24013829a0ec20721ed7fb71018c88bce。前后两次 shasum -a 256 -c 均 31 项一致。检查 Git 差异及新增文件，协调人另补的 CODE_INDEX.md 430–432 与新入口对应。git diff --check 退出 0。其他并行变更不纳入本结论。

## 验收结果

| 项 | 结论与依据 |
| --- | --- |
| AC01 | 通过。锁定环境聚焦用例及 services/records.py、crud/records.py 复核。私有新增更新及匿名新增按最终时间推导，含相等、倒置拒绝、旧状态冲突、省略与显式清空。历史读路径不回写，详情与列表按结束时间判定，统计和分页使用同一筛选。 |
| AC02 | 通过。实际 Chrome 验证 TEST-LINE-001 已结束 30 分钟，新增预览只读、倒置错误、有效保存、编辑清空和详情回查。 |
| AC03 | 通过。测试覆盖默认项、同类重复、跨类同码、改名、排序、启停和权限。实测英文日间、中文夜间、类别切换、管理员新增停用、普通用户 403 与匿名启用项。 |
| AC04 | 通过。浏览器验证停机下拉及回显、匿名发现后 POST 和 ID 回查、停用后保留原码及保养关联项。结合 RecordsPage.vue 选项和筛选实现、历史类型及三类字段测试验证别名、未知及停用原值编辑、非法新值拒绝、来源和扩展字段。历史筛选以接口测试和源码为据，未逐项点击。 |
| AC05 | 通过。复核迁移源码、setup_mysql.py 的目标及前后样本断言、mysql-http.log 和交接记录。旧结构样本从 d8d7570f46c3 加法升级至 b3a950e71c24，双类十项，临时无关后继读写后已撤回。独立浏览器检查运行时公有路径与发布 OpenAPI 一致。未重复迁移、全链空库重放或启动旧应用。 |

## 独立命令与环境

- macOS 后端目录执行 `PYTHONDONTWRITEBYTECODE=1 UV_CACHE_DIR=../../.local/ARCH-MAINT-002/uv uv run --no-sync --locked --offline python -m pytest -p no:cacheprovider -q tests/test_maintenance_records.py tests/test_module_registry.py tests/test_core_migration_baseline.py`，19 passed，退出 0。
- 前端目录执行 `pnpm check:modules`、`pnpm test:modules`，39 routes、138 passed。运行 `pnpm exec node --input-type=module -e "import {build} from 'vite'; await build({build:{write:false},logLevel:'error'})"` 退出 0。另核对 DEV 实际落盘构建日志成功。
- 沙箱首次连接失败，授权直连 127.0.0.1:43863 成功。Node 22.19.0、Chrome、America/Los_Angeles，复用专属 UI 43864、API 43863、MySQL 43862 arch_maint002_dev。首次跳过截图重跑时旧 Fixture Feeder 已有两行，严格定位退出 1。仅在内存中对旧记录取首个匹配，新增仍按唯一内容断言。根目录执行 `sed -e '/await .*screenshot(/d' -e '144s/\.waitFor()/\.first().waitFor()/' .local/ARCH-MAINT-002/dev/browser.mjs | node --input-type=module` 退出 0。

## 交接

无当前 QA blocker。交 Human Owner 最终验收，尚未批准采用或发布。常驻环境按交接尚未迁移，类型功能不可用。本轮未写常驻服务或操作真实设备。采用前须核实现用编码、迁移前置和独立授权。

Chrome 已关闭。隔离合成行随任务库保留，.local/ARCH-MAINT-002/、arch-maint-002-r1-mysql（tmpfs）、43863 和 43864 由协调人保留供验收，验收后定向清退。QA 未新增持久临时文件。

## Human Owner 最终验收 · 2026-12-18 · 本机 dev

Human Owner 在主会话明确终验 ARCH-MAINT-002 r1，接受停机状态、时长、类型配置与启停及历史回显。原独立结论为 `qa_passed`。正式源码已整合，[采用记录](tasks.md)记载本机 dev 已升级至 `b3a950e71c24` 并回读原 30 分钟样本。前文环境限制对应 QA 交接时点。

用户确认网页手测，主会话核对公共 API。停机 #3 自 11:30 开始，补录结束时间 11:55 后显示已结束、25 分钟。停用 `electrical` 后历史记录仍可显示，新写入返回 422，恢复启用后新增 #6。非法时间区间被拒绝，按 `TEST-LINE-005` 回查为 0 条。

旧维保项关联兼容要求由 ARCH-MAINT-006 r1 取代。Owner 接受已报告的非阻塞遗留事项，外部联调、ARCH-BE-015 和上线另行处理。

主会话已按授权停止并删除专属测试容器 `arch-maint-002-r1-mysql`，清退任务缓存，核实 43862、43863、43864 均无监听。保留迁移备份 `.local/ARCH-MAINT-002/backups/20261215-173105/`、恢复材料及 QA 证据，后续处置另批。Verification 仅登记主会话执行及核实的结果，未重跑 QA。
