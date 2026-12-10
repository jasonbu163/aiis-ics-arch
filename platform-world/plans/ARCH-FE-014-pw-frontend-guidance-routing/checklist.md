Task ID: ARCH-FE-014
Revision: r2
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收，交协调者同步索引

## 独立复核

2026-12-10（Asia/Shanghai），从独立上下文读取批准规格、Development 交接、正式工作树文档与 Git 差异。工作树为本机 aiis-ics-arch 的 main，HEAD 为 `66c8c5e7fbac7d10f4aa136b0305e6522b32af66`，文档已整合于未提交工作树。`shasum -a 256` 实测 spec 与 tasks 分别为 `a46005eb02f08436c38e4b5b8ad54fd9d5a703d5daa611a9a6d737ef98eaa26f`、`1eaec9f5393a2a522a977586c395c903c5fb82fb4cd2b86dc8d9981c6e95fd91`。AGENTS 和双语前端 README 的三个交付指纹均匹配 tasks。

| 验收 | 独立静态检查及结果 |
| --- | --- |
| AC01 通过 | 对照 `git diff HEAD -- AGENTS.md`、共享双语 DESIGN 第 39–52 行与 §5 指纹。适用表和空表可仅重置当前表；稳定字段隔离本机偏好、业务配置和跨设备同步；固定右侧操作列按表头、当页按钮及两侧约 16 CSS px 留白定宽。根 §2 的唯一 frontend-ui 入口、两种语言的项目约定及旧 §10 命名锚点可达。跨层装配、权限、工具链、i18n、交付及 API／IPC 上海时间规定保留。 |
| AC02 通过 | 对照 Git 中旧 DESIGN 开篇及八个标题和 README 双语对应段。开篇接到共享入口及项目栈；主题、登录和顶栏接到实际 token、品牌及导航源码，覆盖转场、键盘和视口；工作区接到切换卡；列表接到宽度、筛选、分页及空态；卡头状态和操作接到公共按钮及色角色；Tooltip 有位置、宿主、键盘；弹窗有尺寸、嵌套及草稿；维保与任务质量各有本页变体。双语数值与适用条件对应。两处正式 DESIGN 均已删除，未新增替代 DESIGN。 |
| AC03 通过 | 对照双语 README 业务时间段、发布合同与手册、TaskPage.vue:301、QualityList.vue:409 和 acquisition-data/views/history/index.vue:196–207。计划与实绩共用组件，任务质量同样支持单端，有终点发送闭区间标志。采集历史明确双端，跨度条件同时包含零和七天，清除回到最近 50 条。上海时间到秒及自然日覆盖结束日可查。维保管理员工作区／工作区列宽及任务质量服务端分页／浮层／关闭保存细则可由 README 直达实现。合同、权限与应用源码无差异。 |
| AC04 通过 | 用 Python 对 `git ls-files -z --cached --others --exclude-standard -- '*.md'` 的现存文件解析相对路径。旧 DESIGN 入链共 26 条，历史任务 24 条，本 r2 §1 的清退前输入 2 条。双语前端 PLAN 的 FE-006／008 已改指；四个 PW 索引记录 r2 developer_handoff。四次 `git show <commit>:<path>` 读取两种目录时期的中英文原件，四项 SHA-256 与 spec §4 全长一致。r1 归档指纹匹配 §1，原件 §8 批准及 §9 前置可读。历史任务有交接前已存在的并行追加，逐字节起点依 Development 实施前记录。 |
| AC05 通过 | `git diff --check`、`git diff --cached --check` 均退出 0。对前端、平台手册、后端与 contracts 执行 `git diff --name-only HEAD` 及未跟踪路径检查，只有前端双语 DESIGN、README、PLAN 六个 Markdown 路径出现。未运行应用、构建或浏览器；运行证据沿用 ARCH-FE-013 r1 的独立 QA 与 Owner 验收。`lsof -nP -iTCP:5190 -sTCP:LISTEN` 退出 1，无监听。共享规范按已安装的链接和已验收指纹核对。 |

全量检查根 AGENTS 与双语前端 README 的 131 个本地链接时发现，两份 README 均有原已存在的字段设置速查链接指向同目录缺失文件，实际文件在 platform-world/docs/。该旧链接未被本修订引入或用作迁移入口。设备监测的两个 r10-guide 片段经检查均有显式 HTML id。Development 记录的全仓治理扫描含其他任务诊断；本任务判定按批准范围。

独立结论为 `qa_passed`，交 Human Owner 决定最终验收。无本次 QA 临时资源。r1 原件继续作为历史批准依据保留。


## Human Owner 最终验收

2026-12-10（Asia/Shanghai），Human Owner 回复「现在可以授权 **`验收通过 ARCH-FE-014 r2` 是吧？是的话就通过吧。** 然后告诉我后续还有什么？」登记前再次核对正式工作树 HEAD、规格、开发交接、根 AGENTS、双语 README、两个 DESIGN 的删除状态及原 QA 清单指纹，均与已通过 AC01–AC05 的候选一致。验收条件已满足，按 Human Owner 的决定登记 `owner_accepted`。

本次交付为本机 main 工作树中的未提交文档。5190 服务在本修订运行范围之外。Development 与 QA 均无临时资源；按批准规格保留 `archive-origin/ARCH-FE-014/r1/spec.md` 供历史批准回查。
