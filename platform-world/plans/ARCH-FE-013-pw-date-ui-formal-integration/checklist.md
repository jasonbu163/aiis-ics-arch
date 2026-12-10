Task ID: ARCH-FE-013
Revision: r1
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Status: owner_accepted
Handoff: Human Owner 已完成 ARCH-FE-013 r1 最终验收，按 STD 收尾。

# 正式 PW 日期与侧栏独立复验

2026-12-09，独立上下文复验本机 `main` 未提交工作树，HEAD `3a2e4189f5956668872a82ec0741253c91cbe650`。范围与批准见 [spec.md](spec.md)，实施记录见 [tasks.md](tasks.md)。Node v22.19.0、pnpm 11.11.0、Chrome。QA 证据文件均在 [.local/ARCH-FE-013/qa/](../../../.local/ARCH-FE-013/qa/)。

| 条件 | 独立观察 |
| --- | --- |
| AC01 通过 | lsof 显示 5190 PID 80938 的 cwd 为正式前端。Vite 的 /api 代理和实际 8000 四路 GET 合同一致，可选布尔 endInclusive 默认 false。5190 登录、真实采集历史、真实 PLC/DB 同一时刻闭区间均为 HTTP 200，等点命中；仅 GET，结果脱敏。首次沙箱回环 EPERM，授权后复跑退出 0。见 runtime-after.json。 |
| AC02 通过 | 正式 5190 页面的四路浏览器查询在有终点时发送 true，无终点时省略，非上海浏览器时区下参数保留所选秒和 +08:00。合成响应含精确终点，单独用实际夹具谓词对起点、终点、终点后一微秒断言。真实业务数据仅抽样采集历史。真实后端比较另见 [ARCH-BE-014](../ARCH-BE-014-pw-inclusive-time-ranges/checklist.md)。见 browser-date-copy-formal.json 的 review 和 results。 |
| AC03 通过 | 计划、实绩、任务质量覆盖仅起点、仅终点、完整、清除一端和重置。采集同点及整七天可查；单端、超七天及倒序显示包含三条约束的提示，未发非法请求。清空回最近模式，PLC/DB 过滤翻到第二页，保持 20 条页长。 |
| AC04 通过 | 实测中文浅色 1440×900、英文深色 1024×768，各 12 个范围、3 组排班时段、9 个单值及能耗单价留空提示。两配置固定和浮动外框均 1 px、菜单 0 px，固定 Logo 内框 0 px，滚动菜单后 Logo 保持位置。5190 双配置均无 pageerror；开发初测的英文 clone.weekday 异常未复现，根因未确认。见正式浏览器 JSON 和两份 sidebar-formal 截图。 |
| AC05 通过 | 正式前端的 34 路由、开发及生产访问配置、135/135 模块测试通过。独立构建 manifest SHA-256 为 5efaaec3f51c5e36e521813d2cfe0f43228a86e01129ad634d350e3dbf01e098，与交接一致。5 对 locale 键对称；双语 DESIGN 对应段引用的 3 个组件均存在，双语手册第 35 行修改无链接。两份手册第 232 行的旧链接与 before 相同，目标位于 docs/FIELD_SETTINGS_GUIDE.zh-CN.md，超出本修订指定段落。见 static.json、unit.log、build.log。 |
| AC06 通过 | Git 暂存差异与实施前相同；补丁正好 25 个获批路径，git apply -R --check 通过，正式字节与交接逐项一致。22 文件候选聚合 388900f8b2c837835decd8ea3fcc792670ecc59dfe2a232ddac43669b61e08e7；55408 实际 manifest 为 c4c215bb4b2bad23fb4c13baad2f2a9724992ab731c0bcfe6443a12690f40043。两份 DESIGN 适配查询开关及采集限制，另有单价断言与两份手册。正式入口见 [5190 登录](http://127.0.0.1:5190/login)。 |

## 复验命令

- 仓库根执行 `node .local/ARCH-FE-013/qa/probe-after.mjs`、`node .local/ARCH-FE-013/qa/verify-browser.mjs formal`。复用经检查的 Development 探针，在独立目录、浏览器上下文和新构建复跑。正式页发出的 API 请求在浏览器转发到环回夹具，合成登录仅发往夹具。两条命令退出 0。
- 复跑 dev/verify-static.py，唯一调整为将 JSON 输出到 qa/static.json。另按 spec 对冻结候选的 22 个路径排序计算聚合 SHA。独立读取并审查 integrate.patch 的请求、控件和文档差异。
- 正式前端目录执行 `pnpm check:modules`、`pnpm check:access --mode development`、`pnpm check:access --mode production`、`pnpm test:modules`，均退出 0。裸 check:access 因工具要求显式 mode 退出 2。
- 正式前端目录执行 `VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false VITE_OPEN_BROWSER=false VITE_API_BASE_URL=/api/v1 VITE_SUPERVISOR_PAGE_ACCESS_JSON='["plan.list","quality.list"]' VITE_OPERATOR_PAGE_ACCESS_JSON='["plan.list"]' pnpm build --manifest --outDir ../../.local/ARCH-FE-013/qa/dist`，退出 0，Vite 提示部分 chunk 超过 500 kB。
- 独立生产构建执行 `node .local/ARCH-FE-013/qa/verify-browser.mjs build` 退出 0。两种语言下生产快捷填充入口均为 0，日期控件和侧栏通过，浏览器异常为 0。见 browser-date-copy-build.json。

## 交接与资源

独立结论为 **qa_passed**，AC01–AC06 均通过，无阻塞。交 Human Owner 在现有 5190 完成最终验收。QA 的本地 55413 夹具与 Chrome 测试进程已关闭，55413 无监听。保留 qa/ 的证据、脚本、截图和独立构建及 dev/ 的原件与补丁至最终验收和回退需求解除。5190、8000、55408 和原有数据库服务由原任务继续管理。

## Human Owner 最终验收

2026-12-10（Asia/Shanghai），Human Owner 明确确认「ARCH-FE-013 r1 验收通过，按 STD 收尾。」最终状态为 `owner_accepted`。验收依据为 2026-12-09 独立 Verification 对 AC01–AC06 的 `qa_passed` 结论。本次仅登记 Owner 决定，沿用上文当日实测结果。

| 验收记录 | SHA-256 |
| --- | --- |
| 验收前原始 checklist.md | `89c66cc5c36e0623583eac217e8c18eaa62c5c9d97b2687235fc3e2a09771e45` |
| r1 spec.md | `f4e760884a32d5b1625f09a3058f7b785713ce5096d9e92a7996edd8cbc452b4` |
| r1 tasks.md | `3e7abd4e92647ac6af091049151fe36996ed63b7cfd6d3d3666e6a350e68a80f` |
| 独立 QA 正式构建 manifest | `5efaaec3f51c5e36e521813d2cfe0f43228a86e01129ad634d350e3dbf01e098` |

原独立 QA 已按[逐文件 SHA-256 清单](../../../.local/ARCH-FE-013/dev/sha256.json)核对全部 25 个获批路径。验收前的三份任务原件及其指纹保存在[归档目录](../../../.local/ARCH-FE-013/closeout/before-owner-acceptance/)。
