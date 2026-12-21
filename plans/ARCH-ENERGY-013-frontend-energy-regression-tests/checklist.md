Task ID: ARCH-ENERGY-013
Revision: r1
Status: owner_accepted
Owner Role: Verification
Handoff: Human Owner 已验收隔离测试候选

# QA1 独立验证（历史结论 qa_failed）

> 终验后按授权清退 `.local/ARCH-ENERGY-013/` 临时材料。文中路径仅供追溯，验收以本目录的正式记录为准。

以 fresh context 在独立克隆 `.local/ARCH-ENERGY-013/qa/` 检出 `72c4a20`，按顺序用 `git apply` 应用两批补丁。Node v22.19.0，pnpm 11.11.0，复用现有依赖与模拟 API。

| 验收项 | 实测结果 |
| --- | --- |
| AC01 通过 | 对照 012 固定补丁和清单，核验 27 项前后像、1037 条非目标路径及正式前端 244 条路径摘要。两批只涉及指定的三份测试。规格、各批补丁和清单 SHA-256 与开发交接一致。 |
| AC02 通过 | 基线 123/137，退出 1，失败名称对应 #24、#41–50、#92、#94、#99。第一批聚焦 32/32，退出 0。第一批全量 134/137，退出 1，仅剩三项价格用例。 |
| AC03 未通过 | 价格聚焦 9/9，最终全量 137/137，均退出 0。所有阶段取消、跳过、todo 为 0。24 个同文件非目标测试体逐字节一致，另 99 项所在文件无变化。#45 的覆盖存在下述缺口。 |
| AC04 通过 | 独立候选的普通 git diff SHA-256 为 1b61936464118156503fe88939029e37c85846c605d6f73388906d437becfa20，与完整补丁逐字节一致。git diff --check 及规格与交接的相对链接核查通过。 |

**F-013-01 · 测试覆盖。** 在 equipment-observation-columns.test.mjs 的 #45 中，energyOptions 直接返回已兑现的 Promise，只有 energyDefinitions 由 initialDirectory 延迟。调用 retryCatalog 前已经等待 curvesFailed。因而即使两个端点的调用次数均为 1，测试也没有在表计选项和指标定义同时未完成时触发重试。请 Development 使用可独立释放的选项响应和定义响应，在两者都挂起时验证共享请求和曲线重取，然后保留原有结果断言。本次没有复现生产缺陷。

#45 的真实模拟 403 路径触发目录重取，独立竞争场景覆盖旧目录不能覆盖新权限或清除共享请求。#46 在失败目录结束后重取，并验证挂起曲线列表的成功和失败分支均保留手动零值。价格三项包含默认 20 条、草稿不提交、重置分页、部分提交、零值与空备注、上海日期读回及双语提示。

全量命令为 `pnpm --config.verify-deps-before-run=ignore test:modules`。聚焦使用 `pnpm --config.verify-deps-before-run=ignore exec node --test` 后接第一批两份文件或第二批价格文件。原失败名称及映射见 [开发交接](tasks.md)。基线 `.local/ARCH-ENERGY-013/qa/baseline.log` · 第一批聚焦 `.local/ARCH-ENERGY-013/qa/focus2.log` · 第一批全量 `.local/ARCH-ENERGY-013/qa/batch1.log` · 第二批聚焦 `.local/ARCH-ENERGY-013/qa/focus1.log` · 最终全量 `.local/ARCH-ENERGY-013/qa/final.log`。

正式源码未整合，本轮未操作真实服务、数据库或环境配置。无环境阻塞。保留上述 QA 克隆、摘要核查工具及运行日志供 Development 复核及 Owner 审阅；验收并持久化证据后清退。本轮未回收临时资源。

## QA2 · ARCH-ENERGY-013 r1 rework1 · qa_passed

独立从 QA1 克隆检出精确基线 `72c4a2070d23224b0ca5aeabc2171b44e5d3a1bf` 至 `.local/ARCH-ENERGY-013/qa2/`。用 `shasum -a 256` 核对批准 spec、本次 tasks、两批补丁、完整补丁和 manifest，均匹配交接。依次运行 `git apply`，候选 `git diff` 摘要与完整补丁 `59ff6dfe5ef90802dea4c1529165432afd25fc8a487de6fc5cd469e8685b754e` 一致，三个文件后像匹配清单。`git diff --check` 和任务文档相对链接核对通过。

AC01、AC04 通过。逐文件对比 QA1，采样与价格测试逐字节相同，设备观察测试全部差异位于 #45 测试体。基线、三文件范围、其他 123 项及未变业务断言沿用上文 QA1 证据。F-013-01 已关闭。#45 重试前两请求均挂起，重试后各只请求一次，曲线列表请求两次。单独兑现选项时仍在加载且没有统计请求。兑现原定义后表计与定义均为 A，统计使用 A。权限变化与过期响应的原断言保留。

AC02、AC03 通过。复用既有 Node 依赖与模拟端点，按 QA1 所列 pnpm 命令独立运行。第一批两文件 32/32（退出 0），第一批全量 134/137（退出 1），仅价格 #92、#94、#99 失败。第二批价格 9/9（退出 0），最终全量 137/137（退出 0）。所有阶段取消、跳过、todo 均为 0。四份日志依次为 第一批聚焦 `.local/ARCH-ENERGY-013/qa2/focus1.log`、第一批全量 `.local/ARCH-ENERGY-013/qa2/batch1.log`、价格聚焦 `.local/ARCH-ENERGY-013/qa2/focus2.log`、最终全量 `.local/ARCH-ENERGY-013/qa2/final.log`。

无阻塞。交 Human Owner 最终验收。交付为隔离测试补丁，正式源码未整合，真实 dev、服务、数据库及配置未操作。QA2 未回收临时资源，保留上述 qa2 克隆与日志至 Owner 验收且证据持久化后清理。

## Human Owner 验收 · 2026-12-11（Asia/Shanghai）

在协调者说明当前步骤为 012 和 013 的隔离验收后，Human Owner 回复「好的批准」。本条登记 ARCH-ENERGY-013 r1 rework1 的 QA2 隔离测试候选，完整补丁 SHA-256 为 `59ff6dfe5ef90802dea4c1529165432afd25fc8a487de6fc5cd469e8685b754e`。独立 Verification 全量实测 137 通过、0 失败、0 跳过。正式源码整合及真实 dev 采用仍待处理。

## Human Owner 最终验收 · 2026-12-14（Asia/Shanghai）

**owner_accepted**。Human Owner 确认通过已整合至本机 dev 的 ARCH-ENERGY-013 r1 rework1。见[正式整合与采用记录](tasks.md)。主会话转述的原话如下。

> 验收通过 ARCH-ENERGY-012 r2、ARCH-ENERGY-013 r1，登记 dev 五图七表手测结果，同步台账并清理临时资源。

验收范围为三份前端回归测试文件。QA2 与正式工作树已记录全量 137/137 通过。用户在 dev 5190 的[五图七表手测](../ARCH-ENERGY-012-multi-meter-energy-charts/checklist.md)作为配套业务验证，依据主会话转述的用户反馈及截图登记。本次登记未重跑 QA。
