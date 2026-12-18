Task ID: ARCH-FE-015
Revision: r3
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Handoff: r3 正式工作树已整合，验收后回退材料已归档，交协调者按第 9 节定向清退

# PW 表单保存失败提示与定位

第 1–6 节保留 [r2 规格](evidence/r2/spec.md)对应的原交接、返工与正式整合记录。第 7 节交接 r3 隔离候选，第 8 节交接 r3 正式工作树。各节的临时路径、端口、命令和日志名保留为历史记录，长期证据入口见[验收归档](evidence/README.md)。

## 1. 批准、基线与交付

Human Owner 于 2026-12-14 批准 [r2 规格](evidence/r2/spec.md)第 3 节新增的四个现有测试文件，产品范围及 AC01–AC07 沿用 r1。批准后规格 SHA-256 为 `ec6a8c59a7fe0a46db6d0405653be43ebfef33112c38bfefeedc8e3edfbe71b6`。r1 接入九种表单模式后冻结。r2 获批后补齐测试接线、产品修正和复验。r1 规格原件及首轮测试结果见 [修订历史](evidence/r2/spec.md#7-修订历史与-human-owner-范围决定)。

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

- 交协调者安排 fresh-context Verification，核对 `ARCH-FE-015 r2`、本文指明的精确候选与指纹。当时的隔离预览为 `http://127.0.0.1:55415/login`，监听 PID 91507。协调者在候选目录运行 `node ../review/server.mjs`。预览注入 XHR 夹具和合成管理员，无需输入真实登录信息。默认每个表单端点的首次写入模拟拒绝，下一次成功。选用 `?review=success` 或 `?review=fail` 可复验始终成功或拒绝，列设置夹具按单个槽位注入失败。两个应用内置开关均为 false，Vite 代理保险地址为 `http://127.0.0.1:1`。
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

**重新交接。** 请协调者用本节候选与 F01 证据安排 fresh-context Verification。当时继续使用 `http://127.0.0.1:55415/login`，PID 91507，合成管理员、全量前端 XHR 夹具，应用 Mock 和快捷填充均关闭。未连接实际 API 或数据库，本轮未使用屏幕阅读器，目标正式前端需等待独立复验与 Human Owner 确认后整合。在先独立验证资源、既有基线和夹具保持原位，新增返工日志及指纹在 `dev-checks/`。本轮浏览器已退出，保留 55415、源码、构建和证据供复验。正式整合并复验且最终验收后统一回收。

## 6. 正式工作树整合与复验交接

2026-12-15，Human Owner 在 55415 查看第 5 节的隔离候选后回复「可以，是我要的效果」。协调者据此安排按[已批准的 r2 规格第 5 节](evidence/r2/spec.md#5-并行工作和交付顺序)整合。此次确认是进入正式整合的依据，正式复验和最终验收分别记录。

- 正式 `main` HEAD 为 `91e0fd692dfa23f5585270d619714415dad4f328`，整合前工作树干净。按第 5 节清单核对隔离候选的 261 个文件，全部匹配。按第 2 节逐项核对正式工作树，24 个在用文件与原基线前像逐字节一致，3 个拟新增文件均不存在。早期快照中与并行能耗、质量及维保工作有关的修改已在当前 HEAD，且与这 27 路径的前像无冲突。正式树另有排班独立模块和旧入口切换、相关测试及配置示例与 README 差异，详见 `integration/formal-vs-candidate.txt`。
- 将第 5 节补丁的目录前缀转换成正式项目路径，补丁内容不变。审计 `git apply --numstat` 得到第 2 节全部 27 项。`git apply --check --whitespace=error`、`git apply --whitespace=error`、`git diff --check` 及 `git apply --reverse --check` 均退出 0，最后一项仅核查反向补丁可应用。27 项后像全部与受确认候选逐字节一致，其中 24 个修改、3 个新增。改动在正式工作树，未暂存、提交或推送。

正式复验的精确输入如下。SHA-256 清单内文件路径相对仓库根，证据文件相对 `.local/ARCH-FE-015/`。

| 证据 | SHA-256 |
| --- | --- |
| `integration/formal-preimages.txt`（27 个整合前状态） | `295b70cd62084570242dcde402270d4857199abb6c62365543214fee2c62f52a` |
| [正式 r2 补丁](evidence/formal-r2.patch)（27 个产品与测试变更，原 `integration/formal-r2.patch`） | `5287c376a39571a909dc8d856ed74293f0c15596390df3a0b7b00fff384cc89f` |
| `integration/formal-postimages.sha256`（27 个正式后像） | `52f56af418db563efccaa583485f71fd55a9082686aec302acbb4b6e9a02a136` |
| `integration/formal-frontend.sha256`（274 个跟踪或本任务新增的前端文件，含环境示例） | `422ddc54b7dcbd8656f1dd298fcadebe51ea7096bb6bee1bac9a45172d483259` |
| `integration/formal-vs-candidate.txt`（相对隔离候选的非任务路径差异） | `810787472ffaa2b777ba0cace6260606c33c4cd8a33fce69e89f795eaaa1daa6` |

**正式树 DEV self-check。** 在 [PW JavaScript 正式目录](../../frontend-javascript/)使用 Node v22.19.0、pnpm 11.11.0 和本机锁定依赖。下列 `pnpm` 命令均以 `pnpm_config_verify_deps_before_run=ignore` 执行。

| 检查 | 结果与证据 |
| --- | --- |
| `pnpm check:modules` | 退出 0，11 组、38 路由，见 `integration/check-modules.log`。较隔离候选增加独立排班的 1 组、4 路由。 |
| `pnpm test:modules` | 退出 0，138 项通过，0 失败或跳过，见 `integration/test-modules.log`。对照隔离候选的 TAP 用例，正式 HEAD 去掉旧排班的 9 个测试案例，增加独立排班的 2 个案例，任务新增表单回归均通过。 |
| `pnpm build --outDir ../../.local/ARCH-FE-015/integration/dist` | 退出 0，采用第 3 节相同的五个 `VITE_` 显式值，应用 Mock 和快捷填充均为 `false`。构建输出见 `integration/build.log`，仅有外部输出目录及大 chunk 提示。 |
| 双语与范围 | 五对 locale 键结构一致，33 个新增键的插值双语对称，见 `integration/locale-check.log`。27 个正式后像与隔离候选一致，反向补丁仅完成试查。 |

正式产物检查见 `integration/build-artifact-check.log`。68 个 HTML／JS 文件中未见验收 XHR 夹具或快捷填充标记。应用通用 Mock 分流编译后直接执行真实 API 实现。正式产物和先前两套隔离构建均保留 `FRONTEND_MOCK_ONLY` 一处和 `frontend_mock` 十五处既有诊断字面量。此证据可确认应用 Mock 关闭与验收夹具排除，产物中的诊断字面量仍可静态检出。全局 Mock 基础设施属于 r2 写入排除项，交独立 Verification 按 AC07 核对此边界。规格 §2 对旧排班页的两处源码链接保留历史盘点，当前 HEAD 的 `/auxiliary/shift` 已改接 `src/app/scheduling/views/LegacyEntry.vue`。

**正式入口冒烟。** 协调者使用 [正式 PW dev 5190](http://127.0.0.1:5190/login)和独立 Chrome 上下文，在 1024×768、中文、亮色下，于 `.local/ARCH-FE-015/formal-smoke/` 执行 `node forms.cjs quality/list quality/local-fields maintenance/faults maintenance/log auxiliary/stop maintenance/fields energy/observations/admin#curves`，见同目录 `result.log`。应用源码由 5190 提供，浏览器上下文从 `review/fixture.js` 注入合成身份与 XHR 响应，阻止未拦截 API 和真实写入。七个入口均验证首错聚焦、页脚末项用 Enter 定位、ARIA 关联和重复提交不跳动，各场景写请求数为 0。正式 5190 可加载本次源码。正式入口的其余验收矩阵由 fresh-context Verification 执行，以浏览器拦截验证，不访问实际业务数据。本轮未做真实 API、数据库、设备、部署或读屏器验证。

**Developer handoff 与资源。** 交协调者安排 fresh-context Verification，以 ARCH-FE-015 r2、上述 HEAD 加正式工作树 27 路径和两份后像清单定位交付。请对照第 5 节隔离候选，按 AC01–AC07 在正式入口补验，尤其核对既有排班版本切换的旁路影响与构建诊断字面量边界。正式入口现有服务和 8000、3307 均维持原运行方式。此次整合未新开监听服务或回收资源。保留 55415、`source/`、`baseline/`、`review/`、`dev-checks/`、`qa/`、`qa2/`、`formal-smoke/`、`integration/` 和既有日志，供正式复验及最终验收。待必要证据归档且最终验收后，由协调者按依赖与授权定向清退。

## 7. r3 构建隔离交接

### 批准、源码与回退

Human Owner 已批准 ARCH-FE-015 r3 第 2、3 节。批准规格 SHA-256 为 `c59b939a31a20d0109196a105986132b175b34dbc750c48ddb9cc763821994c8`。从正式 `main` 的 HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加当前未提交工作树复制全部 274 个受跟踪或任务所增的 PW JavaScript 文件至 `.local/ARCH-FE-015/rev3/source/`。对比第 6 节的正式前端清单，273 项一致。唯一差异为 `src/app/maintenance/views/RecordsPage.vue` 的故障日志状态列排在故障编号之后，共四行，原样进入候选。r2 的 27 项后像中 26 项逐字节匹配，剩余一项即上述四行。复制后到交接时正式前端 274 项 SHA-256 维持一致。候选使用与正式锁文件一致的本地依赖副本、不含真实环境文件。 [r3 规格](spec.md) · [维保并行差异核对](evidence/README.md#正式工作树差异)

唯一产品补丁为候选中的 `vite.config.js`。以相同 `loadEnv` 结果决定是否启用构建插件。关闭时解析获批 facade 的静态 import，以同名空绑定保留已关闭分支的词法引用，切断对应 Mock 模块。按应用根相对路径限定改写，逐一要求恰好一个匹配的 namespace 声明。在生成阶段检查各 JS chunk 的模块归属，若出现既有目录约定下的诊断 Mock 路径则报错，记录实际处理的 facade。真实请求、路由、分块及 dev 快捷填充继续由原源码处理。

证据路径相对 `.local/ARCH-FE-015/rev3/`。

| 核对对象 | SHA-256 |
| --- | --- |
| 正式原文件与 `patches/vite.config.before.js` | `8e6ac3cffdb28a83604b2c55c7968ab65814382dd7fa04d519d6c156355eac6f` |
| 候选 `source/vite.config.js` | `b780182af7b54b4d7a2888a4cbcf63f2a6ca00c5dcc7ff73349481e4e6865c59` |
| 正向补丁 `patches/r3.patch` | `edcc216134d14b5502f6f3abbe8cd59482201da91d010d0fee55664b13159d42` |
| [r3 反向补丁](evidence/r3-reverse.patch)（原 `patches/r3-reverse.patch`） | `996a643ed3db1bac4a1e5298277a58a8ec61e0b78a426412a234687d22523e42` |
| 274 项前像 `checks/preimage.sha256` | `85ba577aaca38d14e4607870092e8ac83982a594fd2def856700cadde737e428` |
| 274 项候选 `checks/candidate.sha256` | `76f419aae26cd9f73c185cea1586d73a625cd4a46328ddbbf1869669343fd487` |
| 274 项正式源 `checks/formal-at-copy.sha256` | `8501058b279d57c389e4de35a48f079dd8167dfd7f63f50e1b582dd51aee2313` |
| 105 项双关闭交付构建 `checks/dist-off.sha256` | `4c1bda591e00df7f3bba7960bb38e22aa844000d9ba62cf8d31f06631097485b` |

`git apply --check --whitespace=error <r3.patch>` 在正式树试查退出 0。 `patch --dry-run -p3 -d source < patches/r3-reverse.patch` 在隔离候选试查退出 0，未应用任一补丁至正式树。单文件 `git diff --no-index --check` 无空白诊断，`node --check source/vite.config.js` 退出 0。正式回退以本节前像为界，先校验当前文件和重叠改动，再按 Human Owner 对回退的具体授权处理。

### AC01–AC06 DEV self-check

继承 [r2 正式树独立证据](checklist.md#正式整合独立复验--qa_failed)中的 AC01–AC06，按 [r2 验收标准](evidence/r2/spec.md#4-需求与验收)对照。使用既有原版 XHR 夹具的 SHA-256 `990c4960fa856f0f2bd24523ee7083a9ccd4849b766adef88be63e4ac96ad1d0`。浏览器在标准双关闭构建、独立 Chrome 上下文运行，未拦截的 API 与外部请求会被阻止。

| AC | 本轮重跑 | 继承的其他已有场景 |
| --- | --- | --- |
| AC01、AC02、AC03 | `FULL=1 node checks/forms.cjs quality/list maintenance/faults 'energy/observations/admin#curves'` 退出 0，共 12 项，见 `checks/forms-matrix2.log`。1024×768 中文亮、1440×900 英文暗、1024×620 英文亮、1440×900 中文暗。检查首错及末项 Enter 定位、实际编辑控件的 ARIA、页脚在视野内、同一错误重试无内外滚动跳动及零写请求。 | 其他四入口的四组矩阵，校验 gate 和只读场景。 |
| AC04、AC06 | `node checks/save-retry.cjs` 11 项首存模拟 409 后成功重试。用 `node checks/dynamic-quality.cjs` 在 1024×620 复验动态数字错误定位、页脚可见及零写请求，改为 12.5 后获模拟 409 并定位任务号，改任务号重试成功，数字载荷保持 12.5。 | 维保 422 项合并、延迟与等待锁定、关闭及列表详情错误，旁路其余表单。 |
| AC01–AC05 | `node checks/columns.cjs` 两入口各验证跨页修改和过滤，槽位 9 已成功，失败槽位 1 恢复可见并聚焦，摘要 Enter 保持内外滚动位置，再次只 PATCH 槽位 1。 | 其他列设置既有失败组合和加载处理。 |
| AC05、AC06 | 上述实际构建的动态数字、曲线组、键盘和 DOM 关联。 | 动态曲线重排／删除、布尔／类型下拉、日期、帮助、Escape、遮罩及其他键盘检查。 |

`checks/save-retry.log`、`checks/dynamic-quality.log`、`checks/columns.log` 记录模拟失败与后继结果。质检重试及列设置退出 0。浏览器键盘和 DOM 核对未使用屏幕阅读器。

### AC07 DEV self-check

- Node v22.19.0、pnpm 11.11.0、Vite 5.4.21。以 `pnpm_config_verify_deps_before_run=ignore` 使用隔离的锁定依赖。正式配置组为 `VITE_API_BASE_URL=/api/v1`、`VITE_SUPERVISOR_PAGE_ACCESS_JSON=[]`、`VITE_OPERATOR_PAGE_ACCESS_JSON=[]`、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。从 `source/` 执行 `pnpm check:modules`、`pnpm test:modules` 和 `pnpm build --outDir ../dist-off --emptyOutDir`，均退出 0，11 组、38 路由、138 测试通过、0 失败或跳过。日志在 `checks/{modules,tests,build-off}.log`。构建告警为既有大 chunk 提示。
- `node checks/graph.mjs off` 采集同配置 67 个 JS chunk 模块清单，33 个入口及懒加载入口。 `python3 checks/scan.py` 退出 0，逐字节扫描 `dist-off` 的全部 105 项产物，包括静态复制文件，无 sourcemap。r2 正式独立产物和 r3 双开启对照能检出实际认证令牌、认证／系统样例、共享标记、质量样例。r3 双关闭没有这些命中、诊断模块、验收夹具、快捷填充脚本或预填数据。保留的八项 `frontend_mock` 来自实绩中英 locale 的四组展示词条。另有 Vite 开关名、双语各一处 `demoAccount` 文案键及两条仅用于既有登录页的 CSS 选择器。生产登录无快捷填充 DOM。见 `checks/scan.log` 逐产物归因。
- 标准构建的 4 个改写入口为 `src/api/auth.js`、`src/app/quality/api/index.js`、`src/app/system/api/dict.js`、`src/app/system/api/user.js`。标准图没有旧看板 `src/app/dashboard/api/index.js` 或旧实绩 `src/app/performance/api/{efficiency,performance,print,split,lineage,transform}.js` 七个入口。首轮尝试将全部入口设为标准图必现，因这七项缺席退出 1。核对项目当前 Registry 后，以图实际包含为准，逐文件记录。PM 确认标准图缺席与单独 HTTP 验证可满足本修订该项。 `node checks/graph.mjs supplement` 用同一候选配置把七个旧 facade 另作为探针入口编译，输出在 `dist-supplement/`，11 个审批内 namespace 全部匹配并切断，其图中也无诊断模块。该目录独立保存其测试入口，交付目录扫描确认无该入口。
- `node checks/runtime.cjs` 九种回环预览退出 0，见 `checks/runtime3.log`。在标准双关闭含真实分支的产物中，Chrome 观测到 POST `/api/v1/auth/login` 的用户名、密码体及合成会话，带同一 Bearer 令牌的 GET `/api/v1/auth/me`，以及 GET `/api/v1/users?page=1&pageSize=20`、GET `/api/v1/quality/results?page=1&pageSize=20` 和 GET `/api/v1/performances?page=1&pageSize=20&sortOrder=desc`。应用解析夹具 `{code,data}` 信封并呈现真实分支样例，活跃实绩页面为 `/performance/list`。标准 `/dashboard` 回退 `/plan/list`，零看板请求。单独产物通过原 `getDashboardStats` 发出 GET `/api/v1/dashboard/stats`，六个旧实绩入口代表调用也均真实分支通过，路径、查询和响应见日志。拦截器未将任何请求转发至真实后端。
- `sh checks/build-variants.sh` 的六种构建均各自成功。最初尝试对不同变量／mode 的整目录做字节比对，有编译开关字符串及 chunk 名差异，改按实际构建图、逐产物扫描和回环运行取证。合成 `source/.env.r3-conflict.local` 把两变量设 `true`。同 mode 下显式环境 `false` 时裁剪且浏览器走真实分支，仅文件设 `true` 时保留并运行现有诊断认证及系统用户。未设置和非精确 `TRUE` 同样裁剪且走真实分支。标准 `true/true` 构建有现有诊断令牌和用户样例，生产页面仍无快捷填充。dev Mock 开闭都实测，dev 显式快捷填充只填用户名和密码、仍停在登录且没有发请求，需手动点击登录。

### Developer handoff 与资源

交协调者安排 fresh-context Verification，精确对象为 r3 隔离候选、上述单文件补丁、正式基线及产物 SHA-256。请依批准规格独立重建和复跑。当前 r3 配置尚未整合，正式 PW 入口仍使用原构建配置。隔离构建可按下表复验。未使用实际 API、数据库、设备或部署环境。后续若 facade import 形态变化或有新路径进入资产，从失败日志及生成模块图核对后回 PM。该覆盖使用 AST 匹配、诊断目录约定及样本扫描，对新增非约定路径或新数据形态，需重新核对。

以下均为 `127.0.0.1` 独占端口，进程号见 `checks/ports.txt`。从 r3 根目录运行 `sh checks/serve-all.sh` 启动。 `checks/serve.mjs` 配置代理为 `http://127.0.0.1:1`，UI 请求验证使用 `checks/runtime.cjs` 合成身份、定向路由拦截和响应，表单使用 `checks/fixture.js` 注入合成管理员、演示数据及失败/重试。访问裸登录页可检查 DOM，登录与业务数据需相应浏览器夹具。

| 端口 | 运行内容及开关 |
| --- | --- |
| 55426 | 标准 `dist-off`，Mock／快捷填充双关闭。 |
| 55427 | `dist-on`，构建输入双开启，运行 Mock 开启，生产快捷填充守卫关闭。 |
| 55428、55429 | 隔离 Vite dev。55428 双关闭，55429 双开启。 |
| 55430 | `dist-supplement` 单独图和测试入口，双关闭。 |
| 55431、55432、55433 | 依次为显式 false 覆盖文件 true、未设置、非精确 `TRUE` 的预览，运行双关闭。 |
| 55434 | 合成环境文件双 true 的构建预览，运行 Mock 开启，生产快捷填充守卫关闭。 |

留存本轮 `.local/ARCH-FE-015/rev3/` 及上述服务供独立 Verification，旧 55415、正式 5190、8000、3307 和其他任务资源均由原归属继续管理。已退出本轮 Chrome 验证进程，未回收监听及持久证据，未创建分支、Git worktree、容器或卷。正式配置整合、复验、证据归档及 Human Owner 最终验收后，由协调者定向停止并回收 r3 独占资源。

## 8. r3 正式整合与复验交接

2026-12-15，Human Owner 确认「确认 ARCH-FE-015 r3 隔离候选，整合到正式 PW JavaScript dev，并按 STD 独立复验。」在 `main` HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 的正式工作树应用第 7 节单文件补丁。规格 SHA-256 为 `c59b939a31a20d0109196a105986132b175b34dbc750c48ddb9cc763821994c8`，本轮消费前的 tasks.md SHA-256 为 `ff1e7947d00e363d3e5d4630139f624b7a0a0ba247107a5fac3c59fe836e9f1c`。隔离候选的独立验证见 [r3 隔离构建独立复验](checklist.md#r3-隔离构建独立复验)。

- 变更文件为正式 [vite.config.js](../../frontend-javascript/vite.config.js) 和本交接。整合前正式源码的 274 项均符合第 7 节前像。27 个 r2 产品与测试路径中，26 项符合第 6 节原后像，`RecordsPage.vue` 四行故障日志列顺序编辑与第 7 节已核并行差异一致。整合后 274 项逐字节符合隔离候选，27 项 r2 源码和测试维持整合前内容。前端仅 `vite.config.js` 变更，已验证配置后像 SHA-256 为 `b780182af7b54b4d7a2888a4cbcf63f2a6ca00c5dcc7ff73349481e4e6865c59`。前后 Git 状态快照的唯一新增路径为该配置。源码在正式工作树，尚未暂存、提交或推送。
- `git apply --numstat` 确认 1 文件、64 增、2 删。`git apply --check --whitespace=error`、`git apply --whitespace=error`、`git apply --check <反向补丁路径>`、`git diff --check -- platform-world/frontend-javascript/vite.config.js`、`node --check platform-world/frontend-javascript/vite.config.js` 各退出 0。反向试查使用第 7 节 `patches/r3-reverse.patch`，SHA-256 为 `996a643ed3db1bac4a1e5298277a58a8ec61e0b78a426412a234687d22523e42`，回退前像仍为 `8e6ac3cffdb28a83604b2c55c7968ab65814382dd7fa04d519d6c156355eac6f`。本轮仅核查回退路径，实际回退须按规格第 4 节处理。

以下为当时在 `rev3/formal/` 生成的证据指纹。源码清单以仓库根为相对路径，产物清单以 `dist/` 为相对路径。长期保留项见[验收归档](evidence/README.md)。

| 对象 | SHA-256 |
| --- | --- |
| `formal-preimages.sha256`，274 项 | `8501058b279d57c389e4de35a48f079dd8167dfd7f63f50e1b582dd51aee2313` |
| `formal-postimages.sha256`，274 项 | `a55ecee9d3e2ba50798b79f2ce1fb764ed797282b84d7546f72a4fa3d2485796` |
| `formal-r2-postimages.sha256`，27 项，含已核并行差异 | `7a24a708fcfc7e5144c9357c4b198fc19a0a15c015033e507a8f53b88c468a26` |
| `dist.sha256`，105 项 | `96ee6c6a6a71d481cfbf485ccc48f061df8853dd359f7c562f87093d46331fa4` |
| `graph.json`，67 个 JS 块 | `d9e316154394b0be4b2ef1bd3adf6b42b107aed6892750c8e9d3a2a6623fd1ac` |

**正式树 DEV self-check。** 从 `platform-world/frontend-javascript/` 使用 Node v22.19.0、pnpm 11.11.0、Vite 5.4.21 和现有锁定依赖。设置 `pnpm_config_verify_deps_before_run=ignore`、`VITE_API_BASE_URL=/api/v1`、`VITE_SUPERVISOR_PAGE_ACCESS_JSON=[]`、`VITE_OPERATOR_PAGE_ACCESS_JSON=[]`、`VITE_FRONTEND_MOCK_ENABLED=false`、`VITE_LOGIN_DEMO_ACCOUNTS_ENABLED=false`。

| 检查 | 命令及结果 |
| --- | --- |
| 模块合同和测试 | `pnpm check:modules` 与 `pnpm test:modules` 均退出 0。11 组、38 路由，138 项测试通过，0 失败或跳过。见 `modules.log`、`tests.log`。 |
| 正式目录重建 | `pnpm build --outDir ../../.local/ARCH-FE-015/rev3/formal/dist --emptyOutDir` 退出 0，仅有既有大 chunk 提示。标准图切断认证、质量、系统字典及用户的四处静态导入。旧看板和六处旧实绩 facade 的图覆盖沿用第 7 节的单独探针，交独立复验重跑。见 `build.log`。 |
| 正式双关闭产物 | 同五个 Vite 变量下，从正式目录 `node --input-type=module` 调用 Vite `build({build: {write: false}})`，导出 chunk 文件名、入口标记及 `output.modules`，退出 0。`python3 .local/ARCH-FE-015/rev3/formal/scan.py` 退出 0，逐字节检查 105 项含静态文件、无 source map。67 个 JS 块、33 个入口与懒加载入口，归一化虚拟模块绝对路径后分块成员与隔离候选一致。无诊断模块、认证或系统样例、夹具及预填脚本。八处 `frontend_mock` 对应实绩双语展示词条，另检出两个 false 开关名、双语 `demoAccount` 翻译键和两处既有 CSS 选择器。r2 正式产物和 r3 双开启隔离产物均能检出诊断令牌及样例。正式目录的本地环境仍参与 Vite 读取，品牌等公开配置与隔离副本有差异，正式构建采用本节独立产物指纹。见 `graph.log`、`scan.log`。 |
| 现行 dev 冒烟 | 协调者整合后以 `curl` 请求 `http://127.0.0.1:5190/login`，HTTP 200。随后从 `.local/ARCH-FE-015/formal-smoke/` 运行 `node forms.cjs quality/list maintenance/faults 'energy/observations/admin#curves'`，退出 0。Chrome 1024×768 中文亮，三入口均有首错聚焦、按 Enter 到达摘要末项、ARIA 描述、重复提交正文偏移稳定，写请求均为 0。浏览器拦截使用合成数据。见 `5190.log`。 |

**Developer handoff。** 将 r3 正式 `main` 工作树、单文件补丁、上述清单及 5190 冒烟证据交协调者，供 fresh-context Verification 按规格第 3 节从正式树独立重建、逐项复验。正式源码已整合，现有 5190 可打开并通过上述三场景冒烟。交付构建保存在任务目录，尚未部署。正式产物的回环浏览器矩阵、API 形状、环境优先级及启用对照待本轮独立复验。本轮未连接真实业务 API、数据库或设备，未运行屏幕阅读器。对未来新增诊断路径的限制沿用第 7 节。

**资源。** 本轮保留 `.local/ARCH-FE-015/rev3/formal/` 的证据、扫描脚本和构建产物供正式独立复验。该轮 Chrome 冒烟进程已退出，无新增长驻服务、分支、worktree、容器或卷。正式环境文件与既有 `dist`、5190、8000、3307 由原归属管理。既有隔离候选、证据与监听继续保留，正式独立复验及 Human Owner 最终验收且证据归档后，由协调者按归属清退。

## 9. 归档和资源清退交接

Human Owner 的 ARCH-FE-015 r3 验收和清退授权已记入 [checklist.md](checklist.md#human-owner-最终验收)。正式交付基线仍为 `main` HEAD `91e0fd692dfa23f5585270d619714415dad4f328` 加 §6、§8 所述工作树改动。正式独立复验所用的 `tasks.md` 全文 SHA-256 为 `c1ccd75f738cfddd0be15fcc195e068c73cfd3bbdc82fd4decbd3a74d1845b4c`，此值指向本次归档更新前的交接文档。

- 已逐字节归档正式 r2 的 27 路径补丁和 r3 配置反向补丁。以正式 HEAD 文件构建的隔离副本通过前向和反向应用演练。r2 重建后 27 项 SHA-256 与 §6 一致，反向后恢复 24 个原文件字节并移除 3 个新增项。r3 的配置前后像与 §7 一致。命令、核对范围和指纹见[验收归档](evidence/README.md)。
- 当前正式配置与已验收后像一致，r3 单文件 `git apply --check` 退出 0。r2 的 27 项按 r3 正式 QA 清单复核，26 项一致。`RecordsPage.vue` 在 QA 之后已有并行停机状态与类型编辑，全量 `git apply -R --check` 在该文件失败，需先人工核对重叠块。正式源码保持原样。
- 归档演练用的临时副本已回收。本任务既有候选、构建、试验脚本、合成数据、日志和独占监听已无归档依赖，交协调者按授权定向清退 `.local/ARCH-FE-015/` 和任务独占服务，保留正式 5190。实际清退结果由执行清退的协调者记录。

2026-12-15，协调者已删除 `.local/ARCH-FE-015/`，回收约 1.3 GiB。55415 已停止，复查 55416、55426–55434、55726–55734、55826–55834 均无监听，同时清理两个孤立的 Playwright 无头测试进程及专用临时目录。正式 5190 保留原 PID 78936，清退前后登录页均为 HTTP 200。其他任务资源未操作，本任务无剩余临时资源。
