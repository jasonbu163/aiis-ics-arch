Task ID: ARCH-FE-015
Revision: r2
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: F01 返工后按第 5 节的精确隔离候选重新交接 fresh-context Verification

# PW 表单保存失败提示与定位

第 1–4 节保留首次 r2 Development 交接。当前候选指纹、自检与交接信息见第 5 节。

## 1. 批准、基线与交付

Human Owner 于 2026-12-14 批准 [r2 规格](spec.md)第 3 节新增的四个现有测试文件，产品范围及 AC01–AC07 沿用 r1。批准后规格 SHA-256 为 `ec6a8c59a7fe0a46db6d0405653be43ebfef33112c38bfefeedc8e3edfbe71b6`。r1 接入九种表单模式后冻结。r2 获批后补齐测试接线、产品修正和复验。r1 规格原件及首轮测试结果见 [修订历史](spec.md#7-修订历史与-human-owner-范围决定)。

- 基线取正式 `main` HEAD `545f008615558b08d7e686dad4d96f2da3da7507` 及当时正式前端工作树已有差异。快照在 `.local/ARCH-FE-015/baseline/app/`。除依赖、构建产物、环境文件及系统元数据外，纳入整个正式前端工作树，包含其他能耗、采集、质量和维保工作。26 项跟踪文件差异及 2 个未跟踪文件见 `baseline/frontend-status.txt`，原跟踪差异见 `baseline/frontend-tracked.patch`。交接时正式前端路径状态与开始清单一致。
- 交付候选为 `.local/ARCH-FE-015/source/`，未整合、未提交。261 个候选源码文件的清单 `dev-checks/candidate-source.sha256` 的 SHA-256 为 `69a6003723a1e60c53212241dbc34fe95645e52075587187c3624bf58713e5ed`。相对快照的 diff 为 `dev-checks/r2.patch`，SHA-256 为 `db1b34adfd9cf7a79a6ca0e8c5681df001fcac554978fab6f3e9ca691e30a831`。文件清单和证据路径均相对 `.local/ARCH-FE-015/`。
- Node v22.19.0、pnpm 11.11.0、Vite 5.4.21、Ant Design Vue 4.2.6。依赖从正式前端按相同锁文件复制到候选自有目录。pnpm 默认试图重新安装该副本，在无 TTY 时退出。后续设置 `pnpm_config_verify_deps_before_run=ignore` 使用复制的锁定依赖。锁文件和生产 Vite 配置与基线逐字节一致。

## 2. 实际改动

路径相对候选前端目录。22 个产品文件和 5 个测试文件，逐项白名单核对见 `dev-checks/changed-paths.txt`。

| 文件 | 实施 |
| --- | --- |
| `src/components/common/PwFormErrorSummary.vue`、`src/components/common/usePwFormErrorFocus.js` | 固定页脚和可键盘操作的定位项。按当前渲染顺序聚焦，并计算正文所需的最小滚动量。关联 Ant Select 和 DatePicker 实际输入，保留既有描述。 |
| `src/app/quality/views/results/QualityList.vue`、`src/app/quality/views/local-fields/index.vue`、`src/app/quality/components/QualityFieldForm.vue` | 质量结果身份、动态数字和链接，以及质量字段定义的键与双语名称就近反馈。质量 API 的结构化错误定位当前字段，无法对应的错误留页脚。版本冲突和未知配置保存可从页脚读取最新配置并审查，草稿保留。 |
| `src/app/maintenance/views/RecordsPage.vue`、`src/app/maintenance/views/FieldsPage.vue` | 固定字段、必填扩展项、时间先后、保养完成及字段定义分项提示。可靠映射的 422 位置关联实际控件。列表、详情与删除走原反馈。 |
| `src/app/energy/components/EnergyCurveGroups.vue`、`src/app/energy/components/energyCurveGroups.js` | 曲线固定项、标题组、采样组、曲线组和动态行反馈及定位。行身份随对象，排序后更新摘要行号。保留 `curveIssue` 的返回优先级及字符串合同。 |
| `src/app/energy/components/EnergySamplingGroups.vue`、`src/app/energy/components/EnergyAdmin.vue` | 采样组保存 gate 的字段原因在正文与页脚可见。指标配置及样本保存错误留当前表单，列表读取错误保留原独立反馈。 |
| `src/app/equipment/components/observations/RecordList.vue` | 以采样组和槽位识别列设置行。只调整排除目标行的筛选，定位其所在页。保留批量草稿、成功项与本机列宽，重试仅提交剩余改动。 |
| `src/app/{quality,maintenance,energy,equipment}/locales/{zh-CN,en-US}.json`、`src/locales/{zh-CN,en-US}/common.json` | 字段反馈、组行和共享页脚文案双语接线。 |

测试文件位于 `tests/module-registry/`。原测试场景、请求形状和业务断言保留。

| 文件 | 适配与新增断言 |
| --- | --- |
| `energy-curve-groups.test.mjs` | 原遮罩固定值检查对应到可取消时的遮罩／Escape 和保存中的关闭保护。 |
| `energy-sampling-groups.test.mjs` | 注入实际 SFC 的聚焦工具、指令和曲线诊断。原长度正则断言改测 64／128 个 Unicode 码点临界值、名称两种语言、保留输入、阻止非法保存和保存中关闭／重复提交。 |
| `equipment-observation-columns.test.mjs` | 补实际 SFC 导入。按失败行身份与页码验证原部分提交、成功项和只重试失败项。仍核对加载错误、并发与过期错误隔离。 |
| `quality-results.test.mjs` | 补实际 SFC 导入。创建失败原因转查字段或页脚，并核对详情错误为空。还覆盖结构化字段拒绝及改正后重试。 |
| `pw-form-save-feedback.test.mjs` | 专项检查聚焦顺序、最小滚动、原生输入描述关联及清除、动态曲线行与原始校验优先级。 |

## 3. DEV self-check

本节证据路径相对 `.local/ARCH-FE-015/`。Chrome 通过隔离预览复测。临时夹具按 HTTP 方法、路径、请求体及响应信封模拟当前应用接口，服务器拒绝未拦截的 API。实际项目前端 Mock 和快捷填充均关闭。

| 对应验收 | 实际命令、结果与证据 |
| --- | --- |
| AC01–AC03、AC05 | 协调者的 `review/forms.cjs` 和 `review/recheck.log` 覆盖七个校验或 gate 入口 × 四组视口、语言和主题，共 28 项。检查首错及末条 Enter 定位、ARIA、可见错误时重复提交不跳、正文与外层偏移、固定页脚、零写入。四组为 1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗。 |
| AC01–AC05 | `dev-checks/columns.cjs` 在设备和监控分别跨页改 slot 1、9 后只筛选 9。首存 1 拒绝、9 成功，恢复并聚焦 1 的 Switch。摘要 Enter 的焦点和 ARIA 有效，内外 scrollTop 仍为 0。重试仅 PATCH 1，成功后关闭。见 `dev-checks/columns-final.log`。 |
| AC04、AC06 | `dev-checks/save-retry.cjs` 退出 0。1024×768 中文亮共 11 个场景，见 `dev-checks/save-retry-final.log`。质量结果任务号冲突纠正后重试，质量字段配置冲突先读取最新配置。维保字段、停机／故障新增、保养编辑及完成、采样组、指标配置、曲线和样本均保留草稿、显示页脚失败并可重试成功。每组两次模拟写请求，第一次拒绝、第二次成功，成功后弹窗关闭。控制台含预期模拟 409 Axios 日志。 |
| AC05–AC06 | `review/dynamic2.log` 验证第六条曲线移至第五条仍关联同一输入，按 Enter 聚焦，删除有错行后摘要清除。能耗帮助可打开，Escape 关闭曲线编辑窗。质量布尔和维保类型下拉优先关下拉，随后以遮罩／Escape 关闭弹窗，无写入。 |
| AC06 | `review/side.cjs`、`review/side.log` 复验计划和实绩备注、计划／实绩各自的共享及本地字段单项、采集来源，共 7 个旁路入口。 |
| AC07 | `pnpm_config_verify_deps_before_run=ignore pnpm check:modules` 退出 0，10 组、34 条路由，见 `module-check-r2.log`。`pnpm_config_verify_deps_before_run=ignore pnpm test:modules` 退出 0，144 项通过，0 项失败或跳过，见 `module-tests-r2.log`。r1 原日志为 `module-tests.log`。 |
| AC07 | 从候选运行 `VITE_API_BASE_URL=/api/v1 VITE_SUPERVISOR_PAGE_ACCESS_JSON='[]' VITE_OPERATOR_PAGE_ACCESS_JSON='[]' VITE_FRONTEND_MOCK_ENABLED=false VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false pnpm_config_verify_deps_before_run=ignore pnpm build`，退出 0，仅有 Vite 大 chunk 提示，见 `production-build-r2.log`。55416 的生产预览登录页 HTTP 200，实际有密码输入。快捷填充卡片及夹具脚本均为 0，见 `dev-checks/production-preview.log`。全扩展名首轮搜索因既有演示卡 CSS 选择器返回 1，复查 62 个 HTML／JS 文件确认无夹具标记、演示口令和快捷填充 DOM 标记。 |
| AC07 | 快照与候选逐文件 SHA-256 对照，27 项均在白名单。对 `src`、`tests` 各执行 `git diff --no-index --check`，退出 1 表示目录内容有差异，两个空白检查日志均为空。五对 locale 的键和新增占位符一致，见 `dev-checks/locale-check.log`。 |

## 4. developer_handoff、限制与资源

- 交协调者安排 fresh-context Verification，核对 `ARCH-FE-015 r2`、本文指明的精确候选与指纹。浏览器入口为 [本机 55415 隔离预览](http://127.0.0.1:55415/login)。127.0.0.1，监听 PID 91507。协调者在候选目录运行 `node ../review/server.mjs`。预览注入 XHR 夹具和合成管理员，无需输入真实登录信息。默认每个表单端点的首次写入模拟拒绝，下一次成功。选用 `?review=success` 或 `?review=fail` 可复验始终成功或拒绝，列设置夹具按单个槽位注入失败。两个应用内置开关均为 false，Vite 代理保险地址为 `http://127.0.0.1:1`。
- 正式 JS 仍待独立 Verification 及 Human Owner 确认后按规格择窗定向整合、复验。整合时须对照任务 diff 及正式树的能耗、维保、质量重叠差异。当前能使用的是隔离候选，正式 5190、8000、3307 和排班候选未参与本次写入。无真实数据库、生产 API、设备或部署验证。
- 通过键盘和 DOM 检查辅助技术关联，未运行屏幕阅读器。维保和部分能耗调用仍可触发现有短时全局通知，主要持续反馈位于页脚。API 缺少可靠字段身份时保留页脚信息。结构化质量拒绝有 SFC 测试，本机浏览器写入拒绝主要覆盖 409。
- 任务独占的生产检查端口 55416 已停止并复核监听。保留 `.local/ARCH-FE-015/source/`（含锁定依赖与 dist）、`baseline/`、`review/`、`dev-checks/`、测试日志及 55415，供独立验证和 Human Owner 确认。证据归档、正式整合复验和最终验收后，由协调者定向回收。无新 Git worktree、数据库、容器或卷。

## 5. F01 返工与重新交接

2026-12-14，按 [独立复核 F01](checklist.md#f01-阻断-ac01ac04影响-ac06)在已批准的 ARCH-FE-015 r2 内返工。首次交接源清单及补丁仍保留在第 1 节所列位置。正式前端未写入、未整合或提交。

**当前候选。** `.local/ARCH-FE-015/source/`，仍基于 545f008615558b08d7e686dad4d96f2da3da7507 加原正式前端快照。261 个文件的当前候选清单为 `dev-checks/rework-source.sha256`，SHA-256 为 `f847fe470461b506172012a160b47d1883e1f37ae112798e99e35012aeeda898`。相对基线的 27 路径完整补丁为 `dev-checks/r2-rework.patch`，SHA-256 为 `e4851bc104f8899f09d0e29454188dbd5c0f75a2981c06942c79eff0771d56f1`。候选源码核对和两组空白检查均通过，日志为 `dev-checks/rework-fingerprint-check.log` 和 `dev-checks/rework-diff-check-{src,tests}.log`。正式前端路径状态再次与基线清单一致。获批规格 SHA-256 仍为 `ec6a8c59a7fe0a46db6d0405653be43ebfef33112c38bfefeedc8e3edfbe71b6`。

| 本轮修改文件 | 行为 |
| --- | --- |
| `src/app/maintenance/views/FieldsPage.vue` | 保存等待期间锁住文本、选择、数字和复选控件，退出等待后恢复。结构化 422 的每个可识别路径以实际提交行号与提交前输入快照比对，合并重复路径，按当前表单顺序列出。无法可靠归属的路径在页脚保留通用失败。修正一项仅移除该项，原有字段键及类型只读规则维持。 |
| `src/app/maintenance/views/RecordsPage.vue`、`src/app/quality/views/local-fields/index.vue`、`src/app/quality/views/results/QualityList.vue` | 同类结构化响应绑定提交前快照。仅当前仍对应被拒绝的值可带字段错误及定位，其他失败保留页脚反馈。维保项选择器补齐显式等待禁用。 |
| `src/app/energy/components/EnergyAdmin.vue`、`src/app/energy/components/EnergyCurveGroups.vue` | 补齐显式禁用属性的指标控件、曲线选择与行增删移动的保存等待限制。采样组和动态曲线组拒绝按当前值与提交值核对后才定位。 |
| `src/components/common/usePwFormErrorFocus.js` | 只有当前仍有效的错误可以触发聚焦，即使定位已排队并有标识。 |
| `tests/module-registry/pw-form-save-feedback.test.mjs` | 新增实际维保 SFC 的延迟验证回归，覆盖同一行多项和重复项、旧值拒绝、等待期重复提交、修正一项、重试载荷和保存后关闭。聚焦测试补充已清除错误不能触发定位。 |

**本轮 DEV self-check。**

- `node dev-checks/rework-f01.cjs` 退出 0，Chrome 1024×768 中文亮。仅为浏览器探针临时替换其获取的夹具响应，未改共享预览夹具。以 1200 ms 的 422 注入单字段、同一行双语名称含重复路径、可识别路径和另一行路径混合三种场景。等待期文本输入、Select、数字、复选均锁定，尝试修改被阻止，Escape 和重复提交维持单次请求。响应后聚焦实际已提交的「原始」，可读取 ARIA 描述。修正中文后仅留未修正的英文项，摘要 Enter 可达，第二次提交载荷使用修正值。日志 `dev-checks/rework-f01.log`。
- 同一探针补查 AC06。停机和故障的只读详情可显示、无保存按钮或表单摘要。停机结束早于开始、故障恢复早于发生分别在结束和恢复控件提示并定位。清除相应可选时间后提示随即撤销，未发写请求。故障列表与详情的模拟 503 保留各自加载反馈，新增／保存在相应失败状态不可用，均未发写请求。
- `FULL=1 node review/forms.cjs quality/list quality/local-fields maintenance/faults maintenance/log auxiliary/stop maintenance/fields energy/observations/admin#curves` 退 0，复测 28 组双语、双主题及视口组合，首错与末项可见、ARIA 关联有效、重复提交内外偏移稳定、校验不发写请求。另复跑 `node dev-checks/save-retry.cjs` 的 11 个模拟 409 重试，以及 `node dev-checks/columns.cjs` 的两入口跨页部分成功，均退出 0。日志为 `dev-checks/rework-form-matrix.log`、`dev-checks/rework-save-retry.log`、`dev-checks/rework-columns.log`。
- `pnpm_config_verify_deps_before_run=ignore pnpm test:modules` 退出 0，145 项通过，0 失败或跳过，日志 `dev-checks/rework-modules.log`。按第 3 节同组生产环境变量执行 `pnpm check:modules` 和 `pnpm build`，均退出 0，见 `dev-checks/rework-check.log` 和 `dev-checks/rework-build.log`。生产关闭 Mock 与快捷填充，重建产物的 62 项 HTML/JS 静态检查通过。生产浏览器登录冒烟仍为首次交接证据，本轮未重开 55416。

**重新交接。** 请协调者用本节候选与 F01 证据安排 fresh-context Verification。预览继续使用 [本机 55415](http://127.0.0.1:55415/login)，PID 91507，合成管理员、全量前端 XHR 夹具，应用 Mock 和快捷填充均关闭。未连接实际 API 或数据库，本轮未使用屏幕阅读器，目标正式前端需等待独立复验与 Human Owner 确认后整合。在先独立验证资源、既有基线和夹具保持原位，新增返工日志及指纹在 `dev-checks/`。本轮浏览器已退出，保留 55415、源码、构建和证据供复验。正式整合并复验且最终验收后统一回收。
