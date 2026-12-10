Task ID: ARCH-FE-013
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-FE-013 r1 已定向整合至正式 main 工作树并完成 Development 自检，交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# PW 日期控件与侧栏整合实施

依据同目录 [r1 规格](spec.md) 的精确批准。

## 实施顺序

1. 核对候选构建、22 个候选文件、正式工作树和实际代理链路。通过正式服务的只读请求核对 AC01。
2. 逐项审阅 25 个获批文件的差异，保存写入前字节与暂存快照，检查补丁后一次应用到本地 main。覆盖 R01–R04。
3. 从 5190 检查日期参数、交互和边线，运行前端回归、隔离生产构建与双语文档检查，按 AC01–AC06 记录自检与交接。

## 基线

- 正式入口为本机既有 5190，进程工作目录为 `platform-world/frontend-javascript`。8000 四路 OpenAPI 均声明可选布尔 `endInclusive`，默认 `false`。5190 真实只读采集历史返回 HTTP 200 和一条样本，记录只保存行数。见 `archive-origin/ARCH-FE-013/dev/preflight.json`。
- 55408 的实际 manifest 和第 3 节 22 个候选文件聚合 SHA-256 均与获批规格一致。保留候选运行服务。

## 实施与差异

- 正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，分支 `main`，基准 HEAD `3a2e4189f5956668872a82ec0741253c91cbe650`。审核并一次定向应用产品补丁，白名单 25 个路径的最终字节均与实施时计算的目标指纹一致。暂存差异保持原样。此工作树仍有其他实施的原有本地改动。
- 计划、实绩、任务质量和采集历史在现有请求中按有效终点附带 `endInclusive=true`。日期控件复用候选的范围提示、单值提示和语义标题。侧栏由外层提供贯穿菜单和 Logo 的右边线。
- 候选映射的 22 个路径中有 20 个与冻结候选逐字节相同。双语 DESIGN 在候选基础上注明正式接口 opt-in、采集历史恰好七天和最近 50 条限制。另同步单价文案现有断言和计划／实绩双语手册第 3 节的时间筛选句。
- `archive-origin/ARCH-FE-013/dev/approved-files.json` 和 `sha256.json` 记录 25 个实际变更路径以及写入前后的 SHA-256。定向差异见 `integrate.patch`，原文件见 `before/`，候选审阅差异见 `preview-comparison.patch`，暂存对照见 `pre-staged.patch`。正向检查、一次应用和反向检查均返回 0。后续逆应用前应再核对 task-local 记录中每个受影响文件的最终指纹。

## 命令与构建

以下前端命令在 `platform-world/frontend-javascript` 运行。实际工具为 Node v22.19.0、pnpm 11.11.0。

| 命令 | 退出码与实际结果 |
| --- | --- |
| `pnpm check:modules` | 0，34 条已装配路由。 |
| `pnpm check:access --mode development`、`pnpm check:access --mode production` | 各 0，主管 3、操作员 2 条。 |
| `pnpm test:modules` | 0，135 项通过。 |
| `env VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false VITE_OPEN_BROWSER=false VITE_API_BASE_URL=/api/v1 VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","quality.list"]' VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]' pnpm build --manifest --outDir /Users/jason/Desktop/DreamCode/aiis-ics-arch/archive-origin/ARCH-FE-013/dev/dist --emptyOutDir` | 0，约 4.98 秒。Vite 报大体积 chunk 提示。manifest SHA-256 `5efaaec3f51c5e36e521813d2cfe0f43228a86e01129ad634d350e3dbf01e098`。 |

根目录运行 `python3 archive-origin/ARCH-FE-013/dev/verify-static.py` 返回 0。检查 25 个正式文件的指纹、文件范围、逆补丁、Git 暂存、差异空白、5 对双语 locale 的消息键、4 份双语文档的正文与 58 个相对文件链接。两份手册第 232 行原有字段设置速查链接指向 `../frontend-javascript/FIELD_SETTINGS_GUIDE.zh-CN.md`，与写入前 `before/` 快照逐字一致。现行文件在 `platform-world/docs/FIELD_SETTINGS_GUIDE.zh-CN.md`。r1 允许修改手册的时间筛选段，故将旧链接记录在 `static.json`；本轮两份手册仅调整第 35 行日期说明，双语 DESIGN 48 个相对链接均有效。60 个正式构建 JavaScript 资产均未含合成登录口令或夹具标记。

## AC01–AC06 自检

| 编号 | Development 观察 |
| --- | --- |
| AC01 | 5190 进程工作目录为正式前端，Vite `/api` 指向 8000。整合后从 8000 实时 OpenAPI 重查四路可选布尔参数及默认 `false`。5190 登录与真实采集历史 GET 返回 200。以刚读到的真实样本做同一上海时刻等值查询，带 `endInclusive=true` 返回 200 且包含所选确切时刻。探针只保留状态和断言结果，未保存真实时间或来源标识。 |
| AC02 | 在 5190 启动新浏览器会话，捕获四页实际同源参数。有效终点传 `endInclusive=true`，无终点省略。刻意将浏览器设为非上海时区，确认请求仍保持所选秒值并带 `+08:00`。浏览器数据与登录转发给仅监听环回的合成夹具。四路的合成边界测试分别验证含下界、含精确上界、排除上界后一微秒，保留后端 ARCH-BE-014 的实际比较规则证据。 |
| AC03 | 计划、实绩、任务质量浏览器验证完整范围、仅起点、仅终点、清除已选起点和重置。采集历史同一时刻、恰好七天返回 200 并含应匹配点。单端、倒序和超七天均展示校验且未发出请求。重置回每页 20 的最近模式，指定 PLC＋DB 后分页到第 2 页，条件保持且无区间参数，夹具返回剩余 8 条。 |
| AC04 | 5190 在 PC 1440 × 900 中文浅色、横屏平板 1024 × 768 英文深色各覆盖 12 个范围、3 组排班时段及 9 个单值控件，并核对能耗单价两条留空提示。边线实测固定／浮动外层都是 1 CSS px，内层菜单 0，固定 Logo 区 0。压低高度触发菜单独立滚动，Logo 位置稳定。折叠、浮动展开及 Escape 收起正常。 |
| AC05 | 前端模块、权限、135 个测试、生产构建及静态双语检查结果见上。生产浏览器使用正式构建，登录页没有快捷填充卡，登录和读取使用外部隔离夹具。正式 5190 的应用 Mock 为关闭，开发快捷填充卡仍按原配置显示。 |
| AC06 | 现有本地 `main` 经过一次定向整合，最终 25 个路径字节与目标相符。原暂存差异一致，反向补丁可检查。55408 manifest 的整合前后指纹一致。正式入口为 [5190 登录](http://127.0.0.1:5190/login)。 |

根目录运行 `node archive-origin/ARCH-FE-013/dev/probe-after.mjs`，退出 0，证据为 `runtime-after.json`。运行 `node archive-origin/ARCH-FE-013/dev/verify-browser.mjs formal`，新上下文完整复跑退出 0，正式浏览器证据为 `browser-date-copy-formal.json` 和 `sidebar-formal-{light,dark}.png`。运行 `node archive-origin/ARCH-FE-013/dev/verify-browser.mjs build`，退出 0，两个配置各覆盖同样 12 个范围、15 个排班或单值输入及侧栏，均无页面异常。证据为 `browser-date-copy-build.json` 和 `browser-build-full.log`。所有浏览器测试只允许测试登录 POST，正式后端探针均为 GET。已保存初次测试日志 `browser-formal-initial.log`。首次整合后的测试虽然完成字段、请求和几何断言，英文会话中捕获过 Ant 日期面板的 `clone.weekday is not a function`，总断言退出 1。随后重新打开两个隔离的全新浏览器上下文，12 个范围、排班控件及日期面板流程全部通过，记录到的页面异常为 0。单次异常的根因未确认，交独立 Verification 复核英文日期面板。此次未调整代码或重启 5190。

## 验证边界与资源

- 正式权限、配置及真实后端由既有服务承载。真实闭区间抽样覆盖采集历史一条实际时刻。其余三路细粒度结果来自隔离数据，正式后端的边界结论见 ARCH-BE-014 独立验收。
- 生成的证据、浏览器脚本、隔离构建和原文件快照保留在 `archive-origin/ARCH-FE-013/dev/`，供独立 Verification、Human Owner 最终验收和必要回退。角色交接不构成 QA 判定。
- 已停止仅用于本任务的临时 55413 夹具，交接时无 55413 监听。本轮保留 5190、55408、8000 和 3307 原监听。55408 继续供本任务复核候选时使用，候选后续清理由独立验收及引用需求决定。
