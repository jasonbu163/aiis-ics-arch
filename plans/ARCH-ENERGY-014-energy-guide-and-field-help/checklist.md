Task ID: ARCH-ENERGY-014
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification, Human Owner
Handoff: Human Owner 已验收 r1，交协调者收尾

# ARCH-ENERGY-014 r1 独立验证

> 终验后按授权清退 `.local/ARCH-ENERGY-014/` 临时材料。文中路径仅供追溯，验收以本目录的正式记录为准。

2026-12-14 上海时间，STD，fresh-context Verification。独立读取批准规格、开发交接、工作树差异、实现、测试及开发日志。正式工作树含并行变更，验证以交接清单为界。用 `shasum -a 256` 复核以下输入，再运行 `shasum -a 256 -c .local/ARCH-ENERGY-014/source.sha256`，14 项均匹配，退出 0。

- [spec.md](spec.md) `1b225f301942c13485d60fff270c7fa75c648daf07efdbfffd8eb9cf4442f917`
- [tasks.md](tasks.md) `3670d9b78205a995d0d58d79038f196fc7f558efd2c0b348ffce6a8366aa2f96`
- source.sha256 `4e4c819d40f1e4e7bd8a044dd71c366dac2ca13d04c7bc8f73338afc95768db6`

## 方法与结果

macOS、Node 22.19.0、pnpm 11.11.0。在 platform-world/frontend-javascript 运行 `pnpm test:modules`（139/139）和 `pnpm build --outDir ../../.local/ARCH-ENERGY-014/qa/candidate` 均退出 0，Vite 有外部目录及大块提示。独立构建中的文件均与开发候选相同，开发目录另含旧构建文件。根目录 `git diff --check` 退出 0。

从根目录运行 `node .local/ARCH-ENERGY-014/qa/check.mjs`。初次沙箱回环监听 EPERM 退出 1，获准重跑后退出 0。沿用开发基线及合成响应，在独立脚本增加逐图标可见性及未解析翻译键检查，Chrome 加载 QA 新构建，拦截全部 API。

- AC01 通过。中文和英文各六个新增、六个既有配置编辑。采样组、表计、指标、单行曲线、登记、单价编辑分别有 5、4、15、10、3、6 个提示，含角色、锁定字段和四项曲线明细。空曲线新增有六项图级提示。打开提示时切换语言同步更新。
- AC02 通过。1440×900 与 390×844 两种语言下指标和曲线编辑器的弹窗、控件及页脚位置和尺寸均与基线一致，无新增横向溢出。复核长英文标签截图。曲线行原有标签视觉隐藏，问号沿控件上沿显示。桌面验证悬停移出、聚焦、Esc 先收提示、下拉打开和关闭、单价键必填与关闭后焦点恢复。
- AC03 通过。上述测试、构建和差异检查通过。取消未发写请求。改曲线中文标题的 PATCH 和新增单价项目的 POST 与基线方法、路径、参数和请求体一致。保存抽查这两类请求，未执行真实持久化。
- AC04 通过。用 Python 标准库检查 PW 两份索引和两份指南，30 个相对链接目标存在，退出 0。复读六项配置、五图、样本和读取请求、任务边界与小时单价。按图例顺序计算两包累计读数差，三电表为 35、23、12 kWh，水为 4.50 m³，氢、氩、天然气为 8.50、3.20、11.50 Nm³。英文手册部分菜单采用全称，实际侧栏显示 Configuration、Energy Stats、Energy Price，入口可辨。
- AC05 通过。在 platform-world/backend-python 运行 `.venv/bin/python -B -`，以两份指南的 JSON 调用 normalize(group_first=True) 和 _validated_samples，用内存夹具按 SQL 三元组参数筛选七条合成定义。两份均匹配七条，将氩气 values 的 totalVolume 改为 argon-01 后均得到 422 metric_scope，退出 0。历史定义以实际保存键为准。对照 energy_registered_ingest.py 的 submit，回执检查先于新包校验，相同内容重放、不同内容冲突，整包事务提交。样本要求 observedAt，单价允许省略或 null 使用服务端时间，与合同相符。

## 结论和资源

AC01–05 均通过，阻断项无。正式源码已整合。验证范围为隔离构建和离线合同检查，未操作实际数据库、开发服务或生产环境，目标环境可用性未验证。Human Owner 最终验收待定。

已关闭 QA Chrome 和回环服务。保留 `.local/ARCH-ENERGY-014/qa/` 的脚本、截图、日志、独立构建及基线链接供复查，终验后随任务临时目录清退。

## Human Owner 最终验收

2026-12-14（Asia/Shanghai），主会话明确 ARCH-ENERGY-014 r1 可终验后，Human Owner 回复「验收」。据此登记为 `owner_accepted`，范围为六项能耗配置字段提示及双语操作手册。

独立 QA 结论为 `qa_passed`。用户微调样式后，主会话协调者复查 14 个文件均与清单一致，构建、139 项测试及中英文 1440 和 390 像素宽度的隔离浏览器对比均通过。本次登记复核规格、开发交接及 14 个文件的 SHA-256 均匹配。原验证边界保留，未确认目标环境可用性，发布与部署另行授权。
