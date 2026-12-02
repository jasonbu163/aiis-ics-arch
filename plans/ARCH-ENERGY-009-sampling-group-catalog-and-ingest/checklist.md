Task ID: ARCH-ENERGY-009
Revision: r1
Status: owner_accepted
Owner Role: Verification
Workflow Mode: STD
Handoff: Human Owner 已最终验收。

# 独立验证 · 2026-11-28

**AC02 未通过。** 管理员可创建含斜杠的合法采样组，并将它用于新指标。停用该组后，管理员通过现行界面使用的 API 编辑已保存的指标，收到 HTTP 404。R01 明确允许斜杠，R03 要求保留原绑定的编辑能力。该路径限制来自前驱实现，r1 新目录支持建立这样的引用，现有路径未满足本次获批组合行为。

## 复现及证据

独立 QA 克隆私有基线，应用交接补丁。在重建副本上创建全新合成 SQLite fixture，使用 FastAPI ASGI、测试管理员和 HTTPX，向真实路由依次发送下列请求。各路径前缀均为 `/api/v1`。

| 操作 | 实际结果 |
| --- | --- |
| POST /energy/sampling-groups，键为 `QA/电力`，名称为「电力」与 Power | 200，enabled 为 true |
| POST /energy/metric-configs，meterId 为 meter1，groupKey 为上述键，metricKey 为 qa009，slotNo 为 8，quantityKey 为 power，单位为 kW | 200，保存的指标返回原组键 |
| PATCH /energy/sampling-groups?groupKey=QA%2F%E7%94%B5%E5%8A%9B，正文为 `{"enabled":false}` | 200，原行 enabled 为 false |
| PATCH /energy/metric-configs/meter1/QA%2F%E7%94%B5%E5%8A%9B/qa009，正文为 `{"nameEn":"Renamed"}` | 应返回 200，实际 404，正文为 `{"detail":"Not Found"}` |

`frontend-js/src/app/energy/api/observations.js` 的 updateEnergyConfig 对每个路径段调用 encodeURIComponent。`backend/app/equipment_observation/api/routes.py` 的 PATCH 路由将 group_key 作为单个路径段。ASGI 解码后，含斜杠的组键无法命中这条路由。

使用仓库锁定环境，`uv --no-cache run --offline --no-sync python -m pytest -qs tests/test_qa009_probe.py` 退出 1，1 failed。该 probe 仅位于临时 QA 副本。对照运行 `uv --no-cache run --offline --no-sync python -m pytest -q tests/test_energy_sampling_groups.py` 退出 0，3 passed。该回归对特殊字符只验证目录更新，对已停用指标的编辑使用 electricity。

## 交付身份与范围

- 独立执行 git clone --no-local，基线为 8ea9af524a814fe32da700f6c8cf7974035e214b。重建时 git apply 成功，正式树 git apply --check 退出 0。40 个正式工作树前像、独立重建后像、Development 候选后像均按 SHA-256 匹配。
- 规格 SHA-256 为 3ac04eda8caaaef47e052d6443b47367469784763d92dc03cef6919157e77d28，补丁为 8bf700491e1f6cae6f49a95987f3fb4146af86c573de9759aede5cdedd0990b9，40 项清单为 2094f927e0dae61e95439fae0d51cff2d7254cb765dda8a6ecc1d3a90fab0e97。
- AC01、AC03–AC08 尚待完整独立执行。上述聚焦回归覆盖有限的权限、停用、登记与重试案例。MySQL 8.4、实际 run.py、浏览器交互与原版回退仍待复验。
- 正式源码尚待整合，真实数据库迁移、服务切换与 Human Owner 最终验收均待后续。请 Development 回交可复验的候选，包含特殊组键引用的实际编辑入口和回归证据。

## 资源收尾

独立 QA 临时副本、合成环境配置、probe 与日志已回收。四个请求、实际结果与运行命令已保存于本清单。Development 持有的候选与恢复补丁按 tasks.md 的保留条件继续保留。

## QA2 · 2026-11-28 · r1 返工一

**Verdict：qa_failed，交 Development。** QA1 的 AC02 路由缺陷已通过复验。QA2 新发现 AC03 表单会静默截短有效 Unicode 组键和双语名称，并把截短值保存到 MySQL。

### 新缺陷复现

在 800 × 768 的本机 Chrome 打开采样组新增弹窗，用 Playwright 的 `page.keyboard.insertText` 向组键输入 33 个 U+20000（𠀀），向中文名、英文名分别输入 65 个 U+20001（𠀁）。这些长度均在 R01 的 64／128 字符上限内。组键框实际仅保留 32 个字符，独立断言 `assert.equal(await input.inputValue(), key)` 退出 1。用同一原始 33 字组键直接 POST 管理接口返回 200。随后通过弹窗点 Save，浏览器实际 POST 也返回 200，响应中 `Array.from` 计算的三个已保存长度分别为 32、64、64。原始键与缩短键成为两条有效目录项。

来源为 `frontend-js/src/app/energy/components/EnergySamplingGroups.vue` 第 50–52 行的原生 maxlength，浏览器按 UTF-16 码元计数。请让目录创建和编辑保留合法字符并明确拒绝超限输入，覆盖组键、中英文名、补充平面字符及真实保存结果。

### 独立环境与结果

QA 在新的 `git clone --no-local` 副本独立应用返工补丁。私有基线为 `8ea9af524a814fe32da700f6c8cf7974035e214b`。规格 SHA-256 为 `3ac04eda8caaaef47e052d6443b47367469784763d92dc03cef6919157e77d28`，补丁为 `54d7c45f4f2f66f2f845069fbce5c22d238577732ee09a9dc66e17ee3c16b911`，清单为 `7911d5a5b385c3232bc94968450ef4108f50a316b7ce98e23a9df12064c3ade2`。正式树和克隆基线的 40 个前像、候选和独立重建的 40 个后像匹配，正式树 git apply --check 成功。

| 验收项 | QA2 实际结果 |
| --- | --- |
| AC01 | 通过。独占 MySQL 8.4.6 在 127.0.0.1:59248，server UUID 为 22d58ab1-eb13-11f1-ba3a-eaa3698456a2，+08:00、READ-COMMITTED。在真实前驱相关表生成含任务与无任务的 v1 回执。核对迁移前后四张旧表逐行相等、仅样本和仅曲线的键、大小写区分、空目录恢复、错误指纹和异常旧键拒绝。 |
| AC02 | 通过。实际 Chrome 在管理页编辑已停用的 `QA/电力`、`.`、`..`、`%2e` 指标，四次精确查询 PATCH 均返回 200，列表显示保存后的名称。旧路径对 meter-01/electricity/totalEnergy 返回 200。普通及 MySQL 测试覆盖权限、校验、排序、禁止新绑定、旧配置编辑及先停用提交的行锁顺序。 |
| AC03 | **失败**，见上述组键与双语名称的保存复现。其余验证完成。1440×900 和 1024×768 各测浅色中文及深色英文，另测 800×768 浅色英文。六项顺序及内容、首次进入、切换后刷新和离开重进默认页通过。后两个英文窄视区导航实测两行。三块电表在指标及曲线两个创建弹窗逐一选择 Electricity (electricity)。验证目录 503 后点击 Retry 恢复、关键词和重置、编辑旧配置、点击遮罩放弃及键盘触发取消。列宽拖动、重载记忆和重置通过，横向滚动 258 CSS px 时操作列右边界前后均为 755 CSS px。 |
| AC04 | 通过。真实候选 run.py 58261 对两个不同时间的五组七表 v2 请求各返回七条。实际 Web 管理接口不传 meterId 返回 14 条、7 块表，统计默认定位 08:01:00+08:00。MySQL 回归核对最新值、两个采样时刻和七项各 10 单位的任务用量。实际 /openapi.json 的 v2 操作与发布 JSON 深比较相等。 |
| AC05 | 通过。迁移前 v1 回执迁移后跨 v2 重放；实际冻结前驱 run.py 58263 以 v1 还原候选 v2 请求，返回完全相同回执及记录。普通测试核对时区、数字、质量、缺省任务号等价。真实 HTTP 单改读数、质量、任务号及分组拆包各返回 409 event_conflict。 |
| AC06 | 通过。真实无效混合批次对未知表计、指标返回 422，未知来源 403，错误时间和质量 422，读回仍为 14 条。共享服务及路由回归覆盖来源停用／删除、介质、大小、重复键、空映射、指标范围、原子回退。MySQL 回归覆盖并发 v1/v2 回执一致、停用目录后的采样与重试、提交后丢失确认返回 503 再等价重放。 |
| AC07 | 通过。既有读写和权限回归、独立前驱 HTTP 重放及候选继续读写通过。MySQL 回归包含合成无关后继 energy009_unrelated，保持目标配置后读写继续；显式降级被拒绝，版本记录保留。 |
| AC08 | 构建、编译、实际入口、合同和本次新增的 12 个文档链接目标通过。独立克隆不含根索引原先链接的 backend-dotnet/CODE_INDEX.md，新增链接均已单独核验。广域测试存在下述同基线失败。目标环境采用及 Owner 验收待后续。 |

### 命令和退出状态

- 在隔离副本使用仓库锁定环境、公开 .env.example 与合成配置。uv 0.7.8、Python 3.13、pnpm 11.11.0、Node 22.19.0。执行 `uv --no-cache run --offline --no-sync python -m compileall -q` 检查观测模块、迁移和新测试，退出 0。相同 uv 前缀执行 `alembic heads` 返回唯一 head 2acfa1b798e4，`alembic upgrade 2acfa1b798e4` 从 b5a134be681f 实际成功。
- `python -m pytest -q tests/test_energy_{curve_groups,meters,public_reads,registered_ingest,sampling_groups,task_usage}.py` 经上述 uv 运行，43 passed，退出 0。对应 `tests_mysql/test_energy_{curve_groups,meters,public_reads,registered_ingest,sampling_groups,task_usage}_mysql.py` 首次沙箱回环受限，在核对专属实例后重新执行，8 passed，退出 0。
- 额外运行 `tests/test_openapi_router_tags.py tests/test_acquisition_schema_compatibility.py tests/test_equipment_observation_{r8,r10,r10_flow,domain}.py tests/test_observation_{write_sources,receipt_separation}.py`。候选及原基线各 124 passed、4 failed，退出 1。相同失败为全局公开标签集合、C2 历史树对象缺失、两条历史测试分别固定全库 head 为 a1c307f8d2e4 及 9e0c5d41b7a2。
- `pnpm --config.verify-deps-before-run=false run build` 在补齐公开模板的页面权限数组后退出 0。`run test:modules` 候选 129 passed、2 failed，退出 1。两条失败均在冻结基线复现，分别为全局 route/menu/default 和 Core route identity/default-disabled demo 断言。
- 使用两份独立 `uv ... run.py` 及 `VITE_PROXY_TARGET=http://127.0.0.1:58261 pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --port 58262 --strictPort`。Playwright 使用本机 Chrome，独立 QA fixture 和断言；复用了交接辅助脚本中的 fixture 创建及页面定位。QA 增补旧进程回执、实际换行、离页前切换、API 负例、水平滚动、下拉、键盘及 Unicode 保存探针。Unicode 精确保真断言退出 1，核对截短值实际保存的探针退出 0。

正式源码尚待整合。真实数据库、服务切换及最终采用留待独立批准。交 Development 就 AC03 返工，保留 QA1 及 QA2 两次失败的历史。

### QA2 资源收尾

已关闭 QA 占用的 58261、58262、58263，停止并自动移除 59248 的专属 MySQL 容器，四个端口复核无监听。QA2 的独立源码副本、合成配置与数据、构建与日志、浏览器探针在本记录持久化后回收。Development 在 tasks.md 列明的候选、补丁和摘要继续由其保留至正式整合及必要复核完成。

## QA3 · r1 返工二独立复验 · 2026-11-28

**结论为 qa_passed，提交 Human Owner 最终验收。** 前两轮故障及当时的判定保留在上文。

- 在全新临时目录执行 `git clone --no-local`，HEAD 为 `8ea9af524a814fe32da700f6c8cf7974035e214b`。独立执行 `git apply` 重建，正式树 `git apply --check` 成功。规格 SHA-256 为 `3ac04eda8caaaef47e052d6443b47367469784763d92dc03cef6919157e77d28`，完整补丁为 `fff1999b84f7972ae0fb892e82b3b4f4045644e5f056488b89cc54615c1b4f45`，清单为 `69ee9c43fc8ea1822d391c48cef4bfab46a45b4e928f1e6a63a36da02f612c1c`。逐项比较 40 个正式前像和 40 个独立重建／候选后像，全部相符。
- 对照 QA2 清单 `7911d5a5b385c3232bc94968450ef4108f50a316b7ce98e23a9df12064c3ade2`，仅 EnergySamplingGroups.vue、能源模块双语 JSON 和 energy-sampling-groups.test.mjs 四个后像变化。36 个其余后像相同，包括所有后端、迁移、公开合同和后端测试。AC01、AC02、AC04–07 及 AC08 的后端和文档证据沿用上文 QA2 的独立结果。AC03 的列宽、重试、三表选择及遮罩等已有覆盖见 QA2。
- QA3 使用 MySQL 8.4.6、独占库 energy009_qa3，127.0.0.1:63528，UUID f38b9555-eb15-11f1-9ad1-de0de6a15d10。用交接辅助脚本和公开样例新建专属合成数据。首次迁移缺少预期身份参数，保护检查拒绝执行；补齐库名与 UUID 后，`alembic upgrade 2acfa1b798e4` 成功。隔离 `python run.py` 监听 58671；Vite 监听 58672，显式代理到 58671。
- 独立编写的 Playwright 探针经本机 Chrome 使用真实输入事件。中文浅色 PC 1440×900、英文深色平板 1024×768 分别验证两组不同的补充平面字符，组键／中名／英名 33／65／65、64／128／128 输入与重新 GET 的三个值完全相同。每种语言分别输入 65／128／128、64／129／128、64／128／129，原输入完整，出现本地化长度提示，保存禁用。主动触发表单提交后，浏览器写请求累计仍仅两次且数据库接口行数保持。上述两种视区及英文 800×768 均逐一核实六项顺序、选中状态及对应标题，切换后刷新、离页重进均回到默认采样组，800 宽度的实际换行坐标顺序正确。
- 在同一独立实例执行旧组编辑探针 `node browser-rework.mjs`，4 个已停用组的既有指标分别通过实际编辑弹窗保存，精确查询键 `.`、`..`、`%2e`、`QA/电力` 全部返回 200，列表显示新值。旧路径普通键 PATCH 返回 200。两个浏览器探针退出 0。
- `pnpm --config.verify-deps-before-run=false run build` 成功，存在分块体积提示。`node --test tests/module-registry/{energy*,equipment-observation*}.test.mjs` 43 passed。全量 `pnpm --config.verify-deps-before-run=false run test:modules` 为 130 passed、2 failed，退出 1；与 QA2 已对冻结基线复现的全局 route/menu/default 及 Core route identity/default-disabled demo 两项一致。QA2 后端 43 项普通、8 项 MySQL 均通过，额外广域 124 passed、4 failed 的同基线限制仍适用。
- 本轮仅验证隔离候选。正式树仍处于前像，正式迁移和目标服务切换交由相应执行方，最终验收由 Human Owner 记录。

### QA3 资源收尾

已停止 QA3 两个服务及专属自动移除的 MySQL 容器。QA3 独立源码、合成数据库、配置、浏览器脚本、构建与日志在证据固化后回收。Development 的候选及三轮摘要、补丁仍位于 tasks.md 所列目录，保留至正式整合核验结束。

## Human Owner 最终验收（2026-12-02，Asia/Shanghai）

Human Owner 对所选五项已通过 QA 的任务明确回复「这几个验收。」其中包括 ARCH-ENERGY-009 r1。Verification 据此登记为 `owner_accepted`。

上文 QA3 记录 r1 第二次返工后的独立复验。随后协调者在本机 dev 核对正式工作树 40 个文件后像、采样组回填及 14 项 GET 读取。[Development 交接](tasks.md) · [本机 dev 采用记录](evidence/r1-dev-adoption.json)
