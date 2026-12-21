Task ID: ARCH-ENERGY-014
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式源码与 14 文件清单、开发自检交独立 Verification

# ARCH-ENERGY-014 r1 Development

> 本文中的 `.local/ARCH-ENERGY-*` 临时路径已退役，仅供追溯。正式验收证据见 [checklist.md](checklist.md)。数据库备份及校验材料单独存放于仓库外。

## 范围和实施结果

以 Human Owner 在 [r1 规格](spec.md) 中的批准为依据。批准后规格 SHA-256 为 `1b225f301942c13485d60fff270c7fa75c648daf07efdbfffd8eb9cf4442f917`。在正式工作树（Git HEAD `545f008615558b08d7e686dad4d96f2da3da7507` 加原有工作树变更）直接整合 014，尚未提交 Git。按 [frontend-ui](../../.codex/skills/frontend-ui/SKILL.md) 和 [i18n-workflow](../../.codex/skills/i18n-workflow/SKILL.md) 完成开发自检。

- 六项配置的新增和编辑共用同一套字段帮助。新增 `EnergyFieldHelp.vue`，并接入 `EnergySamplingGroups.vue`、`EnergyMeters.vue`、`EnergyAdmin.vue`、`EnergyCurveGroups.vue`、`EnergyWriteSources.vue`、`EnergyPriceItems.vue`。FormItem 使用原生 `#tooltip` 插槽。表计可读角色提示紧跟原 `legend`。曲线明细原本没有可见标题，在相应控件的上沿放置提示并保留原有辅助标签、换行和控件尺寸。
- 双语提示集中在能耗模块 `zh-CN.json` 与 `en-US.json` 的 `fieldHelp`。新增 `energy-field-help.test.mjs` 检查所有六个表单的标签提示及双语键覆盖。
- [中文版手册](../../platform-world/docs/energy-management-guide.zh-CN.md) 与 [英文版手册](../../platform-world/docs/energy-management-guide.md) 纳入同目录双语索引。五图样例用三电表同图与其余四图各一个表。氩气的配置和发包示例均使用 `totalVolume`，误填 `argon-01` 作为历史排查反例。
- 表单字段、API 调用、校验、权限、数据库结构及样本保持现行行为。浏览器请求仅进入合成夹具。实际 3307、8000、5190 未执行写入、迁移或切换。

14 个实现文件及其 SHA-256 记录在 source.sha256（`../../.local/ARCH-ENERGY-014/source.sha256`）。清单文件 SHA-256 为 `4e4c819d40f1e4e7bd8a044dd71c366dac2ca13d04c7bc8f73338afc95768db6`。验收采用工作树文件清单，包含在修改前已经存在的并行变更。可用 `shasum -a 256 -c .local/ARCH-ENERGY-014/source.sha256` 从仓库根目录核对。

## 开发自检

| 项目 | 执行与结果 |
| --- | --- |
| 前端测试 | macOS、Node 22.19.0、pnpm 11.11.0，从 `platform-world/frontend-javascript` 执行 `pnpm test:modules`，退出码 0，139 项通过。测试日志（`../../.local/ARCH-ENERGY-014/test-modules.log`） |
| 构建 | 同目录执行 `pnpm build --outDir ../../.local/ARCH-ENERGY-014/candidate`，退出码 0。模块清单检查通过。Vite 保留既有的大构建块提示。构建日志（`../../.local/ARCH-ENERGY-014/build.log`） |
| 几何对照 | 从仓库根目录执行 `node .local/ARCH-ENERGY-014/browser-check.mjs --layout-only`，退出码 0。Chrome 158.0.8127.109 回环合成预览。中文和英文分别以 1440×900、390×844 对照指标弹窗及曲线编辑器。对照项目包括弹窗尺寸、字段控件、曲线行控件及页脚的相对位置与宽高，四组均逐项相等，无横向溢出。对照日志（`../../.local/ARCH-ENERGY-014/layout.log`） |
| 合成浏览器交互 | 从仓库根目录执行 `node .local/ARCH-ENERGY-014/browser-check.mjs`，退出码 0。双语桌面各覆盖六个新增和六个编辑弹窗，确认帮助数量、悬停、移开、聚焦、Esc 优先关闭提示、取消与焦点返回。打开提示后切换语言即更新内容。检查了四个已锁定的指标输入、曲线表计下拉及 Esc、单价项目键原有必填状态。候选与基线的请求一致，分别捕获曲线标题 PATCH 和单价项目 POST，取消不产生写入。交互日志（`../../.local/ARCH-ENERGY-014/browser.log`） |
| 文档 | Python 标准库核对两份手册及同目录双语索引的 30 个相对链接。使用项目 `.venv/bin/python` 调用能耗登记写入现行 `normalize(..., group_first=True)`，对中英文同一包样例及第二包离线规范化，均为五组七表。两包差值与手册一致。[登记写入验证器](../../platform-world/backend-python/app/equipment_observation/services/energy_registered_ingest.py) |
| 静态检查 | `git diff --check` 和 `shasum -a 256 -c .local/ARCH-ENERGY-014/source.sha256` 均通过。 |

## 临时资源

浏览器脚本动态选取回环端口，结束时关闭隔离 HTTP 和 Chrome。无数据库、容器或卷。保留 `.local/ARCH-ENERGY-014/` 的改前及候选构建、脚本、截图、日志和文件清单，以便 Verification 独立复验。终验后清退。
