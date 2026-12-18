Task ID: ARCH-FE-015
Revision: r3
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 已验收 r3，交协调者归档并定向清退，保留 5190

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

## 正式整合独立复验 · qa_failed

2026-12-15，ARCH-FE-015 r2，fresh-context Verification。按 spec §5、tasks §6（SHA-256 788c28967248844d1bcb34150ec1502a661db77261b7fe0852d40c3ec493c48c）核验。55415 的效果确认已用于正式整合，最终验收仍待处理。以下路径相对 .local/ARCH-FE-015/，新日志在 qa-formal/。

- 正式 main HEAD 91e0fd692dfa23f5585270d619714415dad4f328 加工作树 24 改、3 新。shasum -a 256 -c 复核 integration/formal-frontend.sha256、formal-postimages.sha256 及 dev-checks/rework-source.sha256，274、27、261 项均匹配，Python 对比 27 项与 source/ 字节相同。git diff --check、git apply -R --check 均通过，正式补丁 SHA-256 5287c376a39571a909dc8d856ed74293f0c15596390df3a0b7b00fff384cc89f。复查四份测试差异、共享焦点和汇总实现。独立排班替换旧 shift 入口，新增一组四路由，未覆盖本次表单路径。未改正式代码。
- AC01–03、05 通过。macOS、Node 22.19.0、本机 Chrome。沙箱启动 Chrome SIGABRT，获准重跑退出 0。FULL=1 node formal-smoke/forms.cjs quality/list quality/local-fields maintenance/faults maintenance/log auxiliary/stop maintenance/fields energy/observations/admin#curves，既有 5190 独立上下文注入 review/fixture.js 合成身份和 XHR，阻止非 GET、外部及 API 直连。forms.log 28 组（1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗）。按上述顺序，620 高正文初始 665/71/768/839/839/无/296，首错后 72/68/68/68/68/0/68，聚焦 taskNo/name/equipmentCode/maintenanceId/lineCode/key/key。各组再次提交正文不动，末项 Enter 可定位，三阶段均有有效 ARIA 描述、可见目标和汇总，外层偏移和写请求均 0。Python 比对五对 locale 的键集及新增 33 键插值一致。
- AC04、06 及动态项通过。失败注入仅在原 55415 隔离候选。node dev-checks/save-retry.cjs 复跑 11 组 409 各两次请求，覆盖三种维保路由、保养完成与能耗禁用保存模式。node dev-checks/columns.cjs 在两列表复得 1 失败、9 成功、仅重试 1，Switch 描述有效且内外偏移 0。node dev-checks/rework-f01.cjs 延迟 422 三组均锁定草稿并聚焦中文名称，时间顺序、只读和两类 503 零写。node review/dynamic.cjs 曲线 6 移到 5 仍定位 series-6-metric，删除清空，帮助、下拉、Escape 和遮罩正常。node review/side.cjs 传第二轮相同七路由，六处正文回到 18、来源无滚动，反馈均可见。五命令退出 0，见同名 .cjs.log 和 side.log。未对正式服务注入保存故障，未访问真实业务、设备或使用读屏器。
- AC07 构建及范围检查完成，产物要求失败。正式目录按 tasks §6 同五变量、pnpm 配置执行 pnpm check:modules、pnpm test:modules、pnpm build --outDir ../../.local/ARCH-FE-015/qa-formal/dist 均退出 0，11 组 38 路由，138 通过，0 失败或跳过。仅外部目录及大块提示。diff -qr qa-formal/dist integration/dist 无差异。

**F02 · AC07 阻断。** 两开关均 false，src/api/mockMode.js 的 callApi 编译为 (e,t,n)=>t()，运行走真实分支。JS 未命中 reviewRequests、review-fixture.js、login-demo-account、DemoAccountCard。仍可用 `rg --no-ignore -l 'FRONTEND_MOCK_ACCESS_TOKEN.*frontend-mock-admin@example.invalid' qa-formal/dist qa2/dist formal-smoke/baseline-dist -g '*.js'` 在三套产物分别命中 index-Cpf9ErwT.js、index-DzF4fmWP.js、index-D02xopDj.js。正式主包 SHA-256 c88b514b74594c4d0eb9c8329485f286b28e2cfd32c3f449b8ab5a0466264eac。检查上下文可见 src/api/mock/auth.js 第 15–47 行的模拟登录及用户响应，包括模拟令牌、900001、frontend_mock_admin、电话和邮箱。此为实际打包的诊断数据，超出翻译键和标识常量，未发现运行时启用或真实凭据。独立核对协调者基线 review/base-check 与 baseline/app 排除 node_modules、dist 后无差异。问题早于本次表单变更，第二轮三标记扫描漏检，本轮纠正该判断。

退回 Development，原范围排除 API facade、Mock 开关和全局基础设施，按 §3 先交 PM 明确修订并取得批准后再处理，复验须同时核对静态数据和运行入口。未授权发布或最终验收。正式 dev 可加载表单，生产交付门槛未通过。

临时资源：本轮 Chrome 均已退出，保留 qa-formal/ 日志与构建及前述证据、既有服务用于 F02 复验，最终验收和证据归档后由协调者定向清退。未启停服务或回收他人资源。

## r3 隔离构建独立复验

2026-12-15，fresh-context Verification。以下路径相对 `.local/ARCH-FE-015/rev3/qa/`。核对 [r3 规格](spec.md) SHA-256 c59b939a31a20d0109196a105986132b175b34dbc750c48ddb9cc763821994c8、[交接 §7](tasks.md#7-r3-构建隔离交接) ff1e7947d00e363d3e5d4630139f624b7a0a0ba247107a5fac3c59fe836e9f1c。前文保留 r2 历史，原规格见 [r2 归档](evidence/r2/spec.md)。

- 范围及回退。main HEAD 91e0fd692dfa23f5585270d619714415dad4f328。用 shasum -a256 -c 核对正式、QA 副本各 274 项均匹配 §7。r2 正式后像 26/27 相同，唯一差异为 RecordsPage.vue:190 起四行故障日志列顺序，已在前像中。diff 两清单仅 vite.config.js 从 8e6ac3cffdb28a83604b2c55c7968ab65814382dd7fa04d519d6c156355eac6f 到 b780182af7b54b4d7a2888a4cbcf63f2a6ca00c5dcc7ff73349481e4e6865c59。正反补丁哈希同 §7，git apply --check --whitespace=error、patch --dry-run -p3 -d source、仓库根 git diff --check 限配置均通过。审阅插件限定 build、规范化相对路径、单个指定 namespace AST 和生成图目录检查，保留真实回调及分块。新增非常规诊断路径仍需重新审查。
- AC07。macOS、Node 22.19.0、pnpm 11.11.0、Vite 5.4.21，复制锁定依赖，按 §7 五变量与 pnpm_config_verify_deps_before_run=ignore 运行 pnpm check:modules、pnpm test:modules、sh checks/build-variants.sh（含 pnpm build --outDir ../dist-off --emptyOutDir），退出 0。11 组 38 路由，138 通过，无失败或跳过。大块提示。三次 node checks/graph.mjs 分别传 off、on、supplement 及 python3 checks/scan.py 均退出 0。diff -qr dist-off ../dist-off 一致，checks/dist-off.sha256 的 SHA-256 为 4c1bda591e00df7f3bba7960bb38e22aa844000d9ba62cf8d31f06631097485b。
- F02 静态证据。checks/scan.log 逐字节覆盖 105 项含静态文件，无 map，67 个 JS 块含 33 个入口及动态入口。r2 正式与双开对照命中认证令牌、系统和质量样例，双关无诊断模块、样例、夹具和预填脚本。index-CLkkXnQo.js 的八处 frontend_mock 对应实绩双语四组词条，另有两个 false 开关名、两个 demoAccount 翻译键，index-TvQl3dL3.css 两处 .demo-account-item 仅样式。标准图切断认证、质量、系统用户及字典，旧看板及六个旧实绩 facade 缺席。补充图切断全部 11 项，独立探针未进入交付目录。
- AC07 运行。沙箱监听 EPERM、首次审批超时及服务就绪前浏览器拒连，重试获准后 sh checks/serve-all.sh，node checks/runtime.cjs 用 Chrome 独立上下文复跑，见 checks/runtime.log。55726 双关 POST /api/v1/auth/login 传 username、password，Bearer 会话 GET /auth/me、/users、/quality/results、/performances（同一 API 前缀），列表 page=1、pageSize=20，实绩 sortOrder=desc，解析 {code,data}。/dashboard 回到 /plan/list，无看板请求。55730 补充图 GET /api/v1/dashboard/stats 及六个旧实绩代表请求通过。55727 双开与 55734 文件双开有诊断认证及系统用户，所有生产登录无填充按钮。55731 显式 false 覆盖文件 true、55732 未设、55733 TRUE 均走真实分支。55728/55729 dev 双关／双开通过，后者快捷填充仅填表，点击登录前无请求。全部仅回环拦截合成响应，未连真实 API、库或设备。
- AC01–03、05。55726 注入原 fixture.js 合成管理员及 XHR。sh checks/run-form-checks.sh 退出 0，含 FULL=1 node forms.cjs quality/list maintenance/faults energy/observations/admin#curves、node save-retry.cjs、node columns.cjs。checks/forms-matrix.log 共 12 项，1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗。620 高时 taskNo、equipmentCode、key 从正文偏移 665、768、296 到 72、68、68，重复提交不跳，Enter 定位末项，ARIA 描述、目标与固定汇总可见，零写入。
- AC04–06。checks/save-retry.log 11 组模拟 409 后成功。checks/columns.log 设备和监控跨页过滤后 9 成功、1 拒绝，恢复聚焦 1，重试仅 PATCH 1。node checks/dynamic-quality.cjs 退出 0，1024×620 聚焦 result:value3，页脚 y=491 高 50，纠正后模拟冲突，修改任务号重试成功，两次均保留 12.5。继承上文正式复验 AC01–03 的另外四入口矩阵、AC04 延迟 422 和锁定、AC05 曲线重排删除和双语键、AC06 加载及只读、下拉／帮助／关闭与旁路。未用读屏器。

**qa_passed，仅 r3 隔离候选。** 九组回环运行退出 0，F02 在该候选解除。交 Human Owner 确认后方可按 §3 安排整合与新一轮独立复验。正式树仍为原配置，最终验收待定。

临时资源：Chrome 验证进程已退出。保留上述 qa/ 副本、日志、构建及 127.0.0.1:55726–55734（checks/ports.txt）供复核，原服务未动。最终验收与证据归档后由协调者按归属清退。

## r3 正式整合独立复验

2026-12-15，fresh-context Verification，消费 [spec](spec.md) SHA-256 c59b939a31a20d0109196a105986132b175b34dbc750c48ddb9cc763821994c8 和 [tasks §8](tasks.md#8-r3-正式整合与复验交接) c1ccd75f738cfddd0be15fcc195e068c73cfd3bbdc82fd4decbd3a74d1845b4c。证据相对 `.local/ARCH-FE-015/rev3/qa-formal/checks/`。

- 范围。HEAD 91e0fd692dfa23f5585270d619714415dad4f328。shasum -a 256 -c 正式后像 274/274、r2 27/27（含既有 RecordsPage.vue 列序差异），见 source.log、r2.log。§8 三份源码清单与反向补丁摘要匹配。前后清单仅 vite.config.js 改变，后像 b780182af7b54b4d7a2888a4cbcf63f2a6ca00c5dcc7ff73349481e4e6865c59。git diff 审查限定 build 和精确 namespace AST、路径及产物检查，git diff --check 限该配置与 git apply --check 反向补丁均退出 0。新诊断入口仍需另审。
- AC07。macOS，Node 22.19.0、pnpm 11.11.0、Vite 5.4.21，正式 frontend-javascript 目录按 §8 五变量和 pnpm_config_verify_deps_before_run=ignore 执行 pnpm check:modules、pnpm test:modules、pnpm build --outDir <qa-formal>/dist-off --emptyOutDir，均退出 0，11 组、38 路由、138 通过，0 跳过，仅大块提示。diff -qr 对正式 DEV dist 一致，dist-off.sha256 摘要 96ee6c6a6a71d481cfbf485ccc48f061df8853dd359f7c562f87093d46331fa4。
- 复用隔离 QA 探针，按正式清单另复制对照源并链接锁定依赖。sh build-variants.sh 构建其余五组，node graph.mjs 分别传 off（正式源）、on、supplement。初次 python3 scan.py 退出 1，图脚本额外覆盖两个代理和打开浏览器变量导致块名差异。仅调整取证脚本使正式图环境与正式构建相同，重跑图与扫描退出 0。scan.log 八组对照通过，r2 及双开均检出认证令牌、模拟用户等。正式 105 项含静态资源、0 map、67 JS 块含 33 入口和懒加载，诊断模块、响应样例、夹具和填充脚本均未检出。index-DKoy6eNg.js 八处 frontend_mock 均属实绩中英词条，另有两处 false 开关和两处 demoAccount 词条。index-TvQl3dL3.css 两处 .demo-account-item 仅样式。标准图切断认证、质量、系统用户及字典，补充入口另覆盖旧看板及六处旧实绩，共 11 项。
- AC07 运行。sh serve-all.sh，Chrome 首次审批超时，重试 node runtime.cjs 退出 0。runtime.log 中 127.0.0.1:55826 双关 POST /api/v1/auth/login 传 username、password，Bearer GET /auth/me、/users、/quality/results、/performances（同前缀），列表 page=1、pageSize=20，实绩 sortOrder=desc，解析 code/data。旧看板回退 /plan/list，无看板请求。55830 补充构建实测原 /dashboard/stats 与六处旧实绩请求。55827 双开及 55834 文件双开有诊断认证与用户，所有构建均无填充 DOM。55831 显式 false 覆盖文件 true，55832 未设和 55833 TRUE 均走真实分支。55828/55829 dev 关、开通过，显式开启快捷填充仅填表。
- AC01–03、05。55826 使用 fixture.js 拦截合成管理员与 XHR。sh run-form-checks.sh 退出 0。forms-matrix.log 的质量结果、维保故障、能耗曲线在 1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗共 12 项通过，首错与固定摘要可见，ARIA 关联、Enter 定位和重复提交稳定，无效提交零请求。
- AC04–06。node dynamic-quality.cjs 退出 0，1024×620 定位 result:value3，页脚 y=491 高 50，冲突后改任务号重试保留 12.5。save-retry.log 11 组模拟失败后成功，columns.log 设备及监控部分成功均仅重试失败项。沿用上文 r2 正式 AC01–03 其余入口、AC04 延迟 422 与锁定、AC05 动态重排和双语键、AC06 只读、加载及旁路证据。未用读屏器，未接真实 API、库或设备。

**qa_passed，F02 在正式构建解除，无阻塞。** 正式源码已整合，5190 冒烟见 §8，独立验证使用新建产物和隔离回环。交 Human Owner 最终验收，未部署。

资源收尾。Chrome 已退出，按本轮服务进程组停止 55826–55834，lsof 确认无监听。既有服务保留。qa-formal/ 源码副本、产物、脚本与日志留作复核，最终验收并归档后由协调者定向清退。

## Human Owner 最终验收

2026-12-15，Human Owner 明确确认「验收通过 ARCH-FE-015 r3，按 STD 收尾，清退临时环境，保留 5190。」随附四张截图涉及维保字段、故障、质量和能耗曲线表单。记录为 `owner_accepted`，独立 QA 结论保留为 `qa_passed`。

验收限定于 tasks.md §8 正式整合及以上 AC01–AC07 复验范围。收尾以 `shasum -a 256` 核对 spec.md、tasks.md 和正式 vite.config.js，三项均与正式复验摘要一致。QA 后 RecordsPage.vue 的并行停机状态变更不在本次验收内，保留原状。本次未重新运行浏览器测试，未授权发布或部署。

协调者负责归档回退证据并清退本任务独占临时环境，保留现行 5190。上文资源记录反映各轮交接时点，本次记录未操作服务或新增临时资源。
