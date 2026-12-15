Task ID: ARCH-FE-015
Revision: r2
Status: qa_passed
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 确认隔离候选，尚未整合或最终验收

# 隔离候选独立复核

首轮 qa_failed，退回 Development 修复 F01。下文保留首轮证据。

2026-12-14，fresh context。核对 [规格](spec.md) 与 [交接](tasks.md)，SHA-256 分别为 ec6a8c59a7fe0a46db6d0405653be43ebfef33112c38bfefeedc8e3edfbe71b6、1de5c04dcbfe4419254e801caa1f25daf643153307cd750a9f610d13d3f8bae2。下文路径相对 .local/ARCH-FE-015/。候选 source/ 清单 69a6003723a1e60c53212241dbc34fe95645e52075587187c3624bf58713e5ed，补丁 db1b34adfd9cf7a79a6ca0e8c5681df001fcac554978fab6f3e9ca691e30a831。未合入正式树，未提交 Owner 验收。

## F01 阻断 AC01、AC04，影响 AC06

1. Chrome 1024×768 中文亮色，55415 的 /maintenance/fields。通过 Playwright page.route 拦截 review-fixture.js，沿用现有合成数据，将首次写入响应延至 1200ms，改为 HTTP 422，detail 数组含一项，loc 为 ["body","fields",请求 fields.length 减一,"labelZh"]，type 为 value_error，msg 为 invalid。
2. 新增字段 newField，中文名称「原始」，英文名称 Test。点保存，响应前把中文名称改为「已修正」。
3. 实测一次写入的末行 labelZh 为「原始」，返回时当前焦点值为「已修正」，摘要仍显示「请检查 1 项 / 中文名称 · 服务未接受此字段的值，请核对后重试。」新值未提交，不能归为已被服务拒绝。应阻止等待期改写或按提交快照判断错误归属，保留有效的失败反馈。
4. source/src/app/maintenance/views/FieldsPage.vue 的 Form 未随 saving 禁用，submit 捕获错误时读 draft.value[name]，随后又和当前 draft 比较。静态另见 paths.length === 1 限制，同一行多项可识别 422 会全部退到通用错误。复验应覆盖多项、修正一项和重新提交。此为模拟响应，未主张真实服务对示例文字必然拒绝。

## 其余证据

Node v22.19.0，pnpm 11.11.0，Chrome，复用 source 下 node ../review/server.mjs 的 http://127.0.0.1:55415 ，合成管理员，XHR 拦截，应用 Mock 与快捷填充关闭。以下浏览器脚本由 QA 独立执行，另用 node 内联 probe.cjs 增补上述延迟和动态字段案例。

- AC01–03、05 局部通过。FULL=1 node review/forms.cjs quality/list quality/local-fields maintenance/faults maintenance/log auxiliary/stop maintenance/fields energy/observations/admin#curves，28 组。1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗。首错依次 taskNo、name、equipmentCode、maintenanceId、lineCode、key、key。较矮视口正文分别 665→72、71→68、768→68、839→68、839→68、0→0、296→68，外层保持 0。重复提交不跳，摘要末项 Enter 可达，控件关联有效，零写入。质量空任务号、abc 数字、bad 链接同时报三项，修正前两项仅剩 URL 输入聚焦。首次探针误选固定 footer 类超时，改用实际 modal-footer 子串复测成功。停机夹具前三个扩展字段改必填后分别定位 text、combobox、spinbutton，均有 aria-invalid 和对应描述。
- AC03–04、06。node dev-checks/columns.cjs 在设备及监控均跨页筛选后恢复槽 1，Switch 有描述，内外偏移 0，PATCH 顺序 1 失败、9 成功、仅 1 重试成功。node dev-checks/save-retry.cjs 覆盖质量结果和本地字段、维保字段、停机、故障、保养编辑与完成、采样组、指标、曲线、样本，模拟首次 409 与重试成功各一次。采样组及指标有 gate，样本无本地首错，列设置按服务失败定位。常规重试通过，F01 仍阻断。
- AC05–06。node review/dynamic.cjs 核对曲线 6 移至 5 仍定位 series-6-metric，删除后清除，帮助、质量布尔及维保类型下拉、Escape 与遮罩关闭正常，零写入。node review/side.cjs 对 plan 和 performance 的 list、shared-fields、local-fields 及 acquisition-data/sources 共七入口提示均可见，备注正文 786→18。未穷尽查看、加载失败、时间顺序及所有网络异常，未使用读屏器。需在修复候选复验，当前不授予整体通过。
- AC07 通过。shasum -a256 -c ../dev-checks/candidate-source.sha256 无不符。diff -qr 排除 node_modules、dist、.DS_Store 得 27 项，与白名单及交接一致。src 和 tests 的 git diff --no-index --check 均无空白诊断（目录差异返回 1）。核对四份既有测试替换的遮罩、长度、失败行、质量错误断言与新增测试，未见跳过。source 下导出 pnpm_config_verify_deps_before_run=ignore 后 pnpm check:modules 通过 10 组 34 路由，pnpm test:modules 144 通过，0 失败或跳过。按交接同组环境变量（API /api/v1，权限数组均为空，两个开关 false）pnpm build --outDir ../qa/dist 成功，仅外部输出目录和大块提示。diff -qr qa/dist source/dist 无差异，JS 搜 reviewRequests、fixture.js、login-demo-account 无命中。浏览器批次退出 0，预期 409、422 已区分。

正式环境及真实服务未验证。QA 浏览器已关闭，保留 qa/dist、source、baseline、review、dev-checks、日志和 55415 供返修核对，正式整合复验及最终验收后交协调者定向清理。未回收其他资源。

## 第二轮独立复验 · qa_passed

2026-12-14，fresh context，按 tasks.md 第 5 节重新交接。spec 指纹同首轮，tasks SHA-256 为 23d309f5f465318ab86557d87d6e9ae3c60af33213c1345ad489c0f9250cbf04。环境同首轮，复用 source/ 下 node ../review/server.mjs，http://127.0.0.1:55415/login 返回 200，review/fixture.js 注入 preview 管理员和合成 XHR，应用 Mock、快捷填充关闭。以下命令从 .local/ARCH-FE-015/ 运行，浏览器输出见 qa2/ 同名日志，均完成，预期 409、422、503 单列于日志。

- AC01、04、06 通过，F01 关闭。核对 FieldsPage.vue 的 saving 锁、提交快照、行号匹配及 Map 去重。node dev-checks/rework-f01.cjs（qa2/f01.log）复现 1200ms 延迟，单项、多项含重复、混入其他行三种 422 均锁住控件，Escape 和再次提交未关窗或增加请求。首焦 maintenance-field-label-zh 的值为「原始」，描述有效，纠正中文后英文可独立定位，每组含重试共两次写入。停机与故障只读、时间逆序定位 endTime 和 recoveredAt 及清除、故障详情与列表 503 均零写入。
- AC01–03、05–06 通过。按首轮 FULL=1 原命令重跑 forms.cjs，解析 28 条 JSON，四种视口语言主题组合、七个入口逐项首焦及 620 高正文偏移与首轮一致。维保字段初始无滚动容器，报错后为 0。首次、再次及末项 Enter 均有有效描述、目标及摘要可见，重复提交正文不跳，外层和写入均为 0。node review/dynamic.cjs 复测曲线 6→5 后仍聚焦 series-6-metric，删除后清空，帮助、两类下拉、Escape 和遮罩正常。
- AC03–06 通过。node dev-checks/save-retry.cjs 的 11 组逐项覆盖首轮所列入口，409 后按各自流程恢复，每组写两次。维保三路及保养完成均覆盖。采样组和指标沿用禁用保存及原因提示，样本无本地首错。node dev-checks/columns.cjs 两入口均复得槽 1 失败、9 成功、只重试 1，恢复 Switch 后内外偏移 0。node review/side.cjs 首次无参数未计入，补传 plan/list performance/list plan/shared-fields performance/shared-fields plan/local-fields performance/local-fields acquisition-data/sources，七处均可见，六个任务入口正文落在 18，来源无滚动。
- AC07 通过。source 下 shasum -a256 -c ../dev-checks/rework-source.sha256 无不符。清单 f847fe470461b506172012a160b47d1883e1f37ae112798e99e35012aeeda898，补丁 e4851bc104f8899f09d0e29454188dbd5c0f75a2981c06942c79eff0771d56f1。沿用首轮 diff 命令和排除项，27 路径符合许可，返工清单差 8 项，四份既有测试未再改动，未见放宽或跳过。两组空白检查无诊断，目录差异码 1。按 tasks 第 3 节生产变量及 pnpm 配置执行 pnpm check:modules、pnpm test:modules、pnpm build --outDir ../qa2/dist，均 0，10 组 34 路由，145 通过，无失败或跳过。仅外部目录和大块警告。diff -qr dist ../qa2/dist 无差异，rg 搜首轮三标记无命中。

无未决阻断。限本机 Chrome 合成响应、键盘及 DOM，未用读屏器，未穷尽网络异常，未访问真实后端或正式环境。交 Human Owner 确认，可在 55415 打开 /maintenance/fields，新增字段留空保存，预期字段键聚焦且底部可逐项定位。延迟 422 需上述探针。正式 JS 未整合，后续整合复验及最终验收待办。

QA Chrome 已退出，保留 qa2/ 日志和 dist 及首轮资源供确认，正式整合复验和最终验收后由协调者定向清理。
