Task ID: SMA-011
Revision: r1
Status: owner_accepted
QA Verdict: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收 SMA-011 r1 QA2 rework-1
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch.aw.sma

# SMA-011 r1 独立静态验证

2026-12-02，macOS 15.8.3，zsh。Verification 于 Development 交接后从独立上下文检查正式工作树。依据为[批准规格](spec.md)与[开发交接](tasks.md)。交接所列四文件已在正式源码树，未提交。使用仓库源码、发布合同和 SMA-001 归档，未启动服务或访问测试数据、设备。目标 dev 当前可用性未经本轮验证。

## QA1 验收结果 · qa_failed

| 条目 | 结果 | 静态检查与证据 |
| --- | --- | --- |
| AC01 | 通过 | 中英文 README 增量各提供本语种入口并保留原示例。两版互链，七节顺序、表格、POST 示例、排障与历史证据一致。新链接共 26 处，其中 6 处带锚点，逐个解析成功。 |
| AC02 | 通过 | 对照 src/App.vue、中英文 locale、config/mod.rs、FactSourcesPage.vue、sourceDraft.ts、ui.ts 及 SourcePointEditor.vue。从保存连接到 options 和 latest，必填 plcId、dbNumber，可选 pointId，来源成功条件为数值 200。响应根 /data 下的 /items 使用字符串 pointId 选择，两条值取 /value，日期时间另取 /observedAt。三点质量、sampleId、原始时间均有人工核查入口。 |
| AC03 | 失败 | 目标编辑器、validation.rs、映射编辑器支持三个必填正文参数和点号嵌套；两版模板解析一致。发布合同和后端实绩服务支持省略状态默认 running、同号计划同步和按号回读。单次确认前的预览刷新步骤存在 F01。 |
| AC04 | 通过 | RuntimePage.vue 提供两侧状态、在途数和逐映射结果。手册要求先查其他启用映射，运行中以 DS 普通写入 B，核对 B 的样本与计划实绩，回查 A；先停 POST 并等收口，再停 GET。与 SMA-001 checklist 的 Owner Acceptance r3 和补充手测一致，当时收口状态另待 Owner 确认。 |
| AC05 | 通过 | 五项 FAQ 对应有据。确认已经返回 PREVIEW_CHANGED 时，界面可重新生成；超龄重新采集。http_mapping.rs 的周期摘要清除 response。通用任务 v2 合同说明 422 数值边界，async_workflow.py 分别处理 lastObservedAt、业务变更与 unchanged。文档区分样本 observedAt、SMA collectedAt 与业务 updatedAt。 |
| AC06 | 通过 | 核对开发自检记录、文件指纹与 README 的实际增量；工作树另有协调索引和既存根任务改动。检查仅针对获批四文件候选。 |

## F01　采集刷新后、确认前没有手册所写的按钮

[中文第 5 节](../../USER_GUIDE.zh-CN.md) 与[英文第 5 节](../../USER_GUIDE.md) 单次验证第 2 步（两版第 102 行）要求在采集刷新快照时直接点击「重新生成预览」。以有效预览打开弹窗，保持 GET 运行，快照版本推进时，前端监听列表并不包含运行快照，原预览令牌仍在。此时页脚显示「取消」和「确认发送一次」。见 [PostPreviewDialog.vue](../../src/app/http-mapping/components/PostPreviewDialog.vue) 第 57、60–65、114–125、167–172 行。Rust 在确认时复查快照版本并于发送前返回 SMA_HTTP_PREVIEW_CHANGED。见 [http_mapping.rs](../../src-tauri/src/services/http_mapping.rs) 第 215–227 行。

Development 请校正两种状态的实际操作。确认前需要主动刷新时，可取消预览并从映射行再点「测试此映射」，重新打开即生成新预览；频繁刷新时可先取消、停采并待收口，再于有效期内重开。确认返回上述诊断，或界面已因配置变化撤销预览时，才出现「重新生成预览」。两版同步修订并更新交接指纹后，重新核对该步骤和 FAQ。

## 核验命令与候选

- git rev-parse HEAD 返回 2b4c529bb2980e8a57655834ea8216c3fcda5173。git status --short、git diff -- 模块 README 对及 git diff --check 均退出 0。
- 使用 shasum -a 256 复核 spec.md 为 adf7908a9ecc967721de10a72557bfd0a75ac81d25ae6b1a0f61f2166e788cfa，tasks.md 为 b3532e57cab0256eefd2999f63766a1ef097d2c1d6a7ffaeeac331e650df14d1。按交接顺序散列四个文件并散列清单，结果为 efd1ae399448f5d1baa5fc895f30253dbbe8a539e87f6701ad58b96bd33a9d99。
- python3 独立解析两版 JSON、逐项断言结构和占位值，检查新增链接/标题锚点、章节及行尾空白，提取两份启动示例分别运行 /bin/zsh -n，均退出 0。用 python3 读取 plc-facts-v2 与 generic-task-workflow-v2 的 OpenAPI，核对查询参数必填性及读写路径。用 rg、sed、nl 对照以上组件、Rust、业务合同和历史验收证据。
- QA 写入仅限本清单。当前返工归 Development，Human Owner 最终验收待独立复核通过后进行。

无临时资源。

## QA2 · Rework-1 · qa_passed

2026-12-02（Asia/Shanghai），独立 Verification 在正式工作树、macOS 15.8.3 和 zsh 下复验。用 `git rev-parse HEAD` 与 `shasum -a 256` 复算，HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`，批准规格为 `adf7908a9ecc967721de10a72557bfd0a75ac81d25ae6b1a0f61f2166e788cfa`，返工交接 tasks.md 为 `c27cbfd80757a36dc2d00078f8bbe655b2ab0c4054013f6d3a10054d2f8401c7`，四文件清单摘要为 `9d8d92356f84adf2a2c2b7b985933b3c9a4e8f17fb5cb31182e327b309023a46`。均与交接一致。

| 条目 | 结果 | 本轮复核 |
| --- | --- | --- |
| AC01 | 通过 | 双语 README 增量各自引入本语种指南。两版均有七节，第 5 节与 FAQ 操作一致。Python 检查 26 处链接和其中的 6 个标题锚点，全部可达。 |
| AC02 | 通过 | 两版均从已保存连接进入 options、latest；发布 OpenAPI 中 plcId、dbNumber 必填，pointId 可选。ui.ts 按实际 pointId 选择数组元素并带入质量、样本及采样时间路径。两值点与独立日期时间值均有配置及同样本核对步骤。 |
| AC03 / F01 | 通过，F01 关闭 | 两版第 102 行及 FAQ 对照当前两份 locale。PostPreviewDialog.vue 中，仍显示单次确认时可取消，关闭会撤销令牌，重开映射自动生成预览；配置修订会撤销预览。确认失败会清空界面令牌并显示重新生成按钮。http_mapping.rs 的 confirm_post 在调用 transport::post 前重算来源并比较版本，版本变化返回 SMA_HTTP_PREVIEW_CHANGED。两版也写明频繁刷新时先取消、停采、等 GET 收口、于保留快照有效期内重开。JSON 模板、三项必填绑定、业务回执、计划同步和两个按号回读入口复核通过。 |
| AC04 | 通过 | RuntimePage.vue 有在途数和最近结果。两版均要求先核启用映射，依 DS、DAA、后端、SMA 顺序核对 B，再回读 A。先停 POST 等收口，再停 GET。对照 SMA-001 r3 归档中的已有计划切号、无计划时的 404 及停止状态待确认说明，记录一致。 |
| AC05 | 通过 | 五项 FAQ 覆盖运行快照缺失、预览失效、周期 422、重复提交与三种时间含义。重新生成和取消重开各有明确前提，超龄时重新采集。实绩 async_workflow.py 按业务变化决定 updated 或 unchanged。 |
| AC06 | 通过 | 复核开发记录和工作树状态，git diff 核对 README 增量，git diff --check 退出 0。python3 独立解析双语 JSON、核对必填读写路径、按钮文案与链接，检查手册行尾空白并将两段启动示例分别送入 /bin/zsh -n，均退出 0。 |

四份文档已整合到正式工作树，可直接查阅。QA2 无阻塞项，提交 Human Owner 最终验收。本次仅静态验证文档，目标 dev 当前服务及设备可用性未实测。

无临时资源。

## Owner Acceptance · 2026-12-02

Human Owner 于 2026-12-02（Asia/Shanghai）在当前会话明确回复「验收 011 007 009」，最终验收 **SMA-011 r1 QA2 rework-1**，状态为 `owner_accepted`。验收双语操作指南及两份 README 入口。四文件清单 SHA-256 为 `9d8d92356f84adf2a2c2b7b985933b3c9a4e8f17fb5cb31182e327b309023a46`。QA2 证据覆盖静态文档，目标 dev 服务和设备可用性未经实测。
