Task ID: ARCH-PW-004
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已最终验收 ARCH-PW-004 r1 阶段 A+B-Docker。协调者已完成临时资源清退，8000、5190、5191 保持关闭

# QA1 独立验证记录

2026-12-22，依据 [r1 批准范围和验收标准](spec.md) 与 [developer_handoff](tasks.md) 独立核验 A+B-Docker。Verification 从 fresh context 开始，核对正式树、交接补丁、原始测试输出及本轮结果。**A2、A3、A4 失败。A1、A5、B1–B3 在下述范围通过。** 没有外部阻塞。以下三项退回 Development，不授予终验。QA 未修改源码、测试、配置、索引或其他角色记录。

## 失败与复现

1. **F-001，A3/A4，双前端把缺失质量的点标为正常。** TS 和 JS 各自构建产物中，以正常 options、单点实时列表和一行历史摘要起步。对 HTTP 200、业务 200 的 `latest/browse` 仅删 `items[0].quality`，对 `history/1?fullSample=true` 仅删 `points[0].quality`，保留有效 ID、值、类型、时间、计数及合同。四处均仍显示「正常」。另删历史摘要的必填 `pointCount`，两端仍渲染一行。依据 §5.1、§5.5 和后端 `schemas/v2.py:13–22,99–137`，缺必要字段应进入异常状态，不能判定正常。两端 `src/utils/request.{ts,js}:86–104` 未完整检查点和摘要，`src/app/acquisition-data/composables/useAcquisitionScope.{ts,js}:11` 把所有非 bad 映射为 good。请复核同一校验器的 latest、browse、摘要和详情，并增加经过实际拦截器的反例。
2. **F-002，A3/A4，双前端旧详情兼容回归。** 同一个合法 1 点详情，以 v2 和 null 为对照均能打开。只省略可选字段 `ingestContract`，两端均显示「响应格式异常，请重新查询。」。`src/utils/request.{ts,js}:93–94` 要求键存在，页面原有兼容逻辑没有执行。对照 [JS 采集说明](../../frontend-javascript/README.zh-CN.md#采集数据)、两端 `tests/module-registry/acquisition-data.test.mjs` 的 `history detail requires complete, distinct points and explicit v3 above 512`、后端 `SampleDetail`，缺失或 null 的旧响应允许最多 512 点，超过上限仍须明确 v3。现有页面替身绕开共享拦截器。此处为旧服务成功响应，与数据库缺 H.ingest_contract 时本版后端必须返回 503 分开验收。
3. **F-003，A2，现有来源和浏览离线测试新增 7 个失败。** 下述四文件命令在改动前基线 144 passed，正式副本 146 passed、7 failed，均 24 deselected。来源分页 `test_source_list_pagination_skips_out_of_range_mysql_offsets` 的 3-1-2、3-2-2 两例在 `crud/async_source_registry.py:120` 传 listing，测试 lambda 不接收该参数。`test_registry_labels_are_per_plc_even_for_a_shared_instance` 的 Result 仅实现 scalars，第 30 行投影循环报不可迭代。浏览测试 `test_registered_source_and_exact_point_without_credentials`、`test_http_default_optional_filters_limits_and_nullable_history`、`test_history_time_ranges_use_exact_sample_instant`、`test_http_huge_page_retains_count_and_page_for_both_lists` 在 `tests/test_acquisition_data_browse.py:155,184,284,626` 仍替换 target_now，新路径调用 read_now，首例缺 run_sync，其余收到 503 而期望 200。应保留原断言并恢复测试有效性。运行时对应成功路径另有本轮隔离 MySQL 通过证据。

## 核验对象与命令

- macOS arm64，Python 3.13.3、uv 0.7.8、Node 22.19.0、pnpm 11.11.0，Chrome headless。正式树 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1`，交接实现未提交。根与 PW 工程说明、计划、工作流和任务资料已核对，platform-world 下没有更近 AGENTS.md。未启动正式服务。起始 lsof 检查 5190、5191、8000 退出 1，无监听。
- `shasum -a 256 -c .local/ARCH-PW-004/dev/files.sha256`、`git apply --check --reverse .local/ARCH-PW-004/dev/dev.patch` 和按清单 `git diff --check` 均 0。清单 SHA-256 为 `b88f339d2001ae0f6ab51d38c85da91ef33a2afa30678c95e2662e7674c295c4`，补丁为 `4d6fa86139722dac62f012b59844104f6d6c67765928c99adb0016ed859a8c6b`。30 个实现及测试路径与补丁相符，均在 allowlist。逐文件比对正式树、DEV candidate 和 QA source 一致，入口、锁文件、manifest 及未变的三份后端对照测试一致。其余并行变化未纳入本次交付。
- 以下工作目录为 `.local/ARCH-PW-004/qa/`。从正式树 git ls-files 独立复制三工程，排除 .env*、data、logs，独立复制 .venv 和 node_modules，检查无链接指回正式工程。另复制公开 plc-facts-v2 合同。仅改动前对照用 dev/base 的独立副本。参考交接中的建库、转发、矩阵和浏览脚本，另建本轮脚本，增加所有权校验、数据变体与独立断言，未沿用 DEV 实例、数据或连接材料。初次生成构建包装脚本 sed 分隔符错误退出 1，修正临时命令后执行。
- **A1 通过。** main → registrar → app.router → module_registry → 已启用 plc_facts manifest。来源经 active admin，五个采集入口及来源列表经 read_now，options 区分 history。能力、写样本、来源修改、消费 dispatch、观测证据仍走完整 target_now，维护锁 revision。在 source/backend-python 执行 `sh ../../probe.sh` 退出 0，LayoutProbe 记录每个读取仅目标查询和三条限定表集的元数据查询，无 revision 或消费表读取。关 ready 时能力、来源写守卫、消费和证据均拒绝，消费 action 未执行。七路分别注入 SQL 异常、未知异常、配置异常，共 21 例均 503，诊断区分原因，响应和采集日志无模拟敏感标识。另验 403、404、409、422。未实跑全套消费租约。
- **A2 失败。** 使用 env -i、合成配置、127.0.0.1 端口 1 占位和 `uv run --offline --no-sync python -m pytest -q -m no_db`。在 source/backend-python 用 `sh ../../pytest.sh` 复跑开发选集，退出 0，80 passed、6 deselected，含回执和未知提交。扩大范围后 `sh ../../registry.sh` 退出 1，3 failed、23 passed、2 deselected，`sh ../../extended.sh` 退出 1，3 failed、105 passed、6 deselected。最终 `sh ../../regress.sh` 在 source/backend-python 退出 1，在 baseline/backend-python 退出 0，见 F-003。下列参数接在上述 pytest 命令后，排除旧实库、脚本、迁移等非目标项。

```sh
tests/test_plc_facts_v2.py tests/test_acquisition_source_registry.py tests/test_acquisition_data_browse.py tests/test_acquisition_schema_compatibility.py -k 'not mysql_authorized and not migration and not rename and not frozen and not trigger_verification and not runner and not b_fixture and not b_http and not cleanup_cli'
```

- **A3 部分通过，整体失败。** 先 TS 后 JS，各自离线合成权限数组，`pnpm --config.verify-deps-before-run=false test:modules`、同前缀 `build`、`node --test --test-name-pattern='shared interceptor' tests/module-registry/acquisition-data.test.mjs` 均 0。TS 164、JS 143 项全过，显式拦截器测试各 1 项通过，含业务 401/503、error_code、HTTP 401/403/404/409/422/500/503、取消、断网、超时、未采用、畸形体、成功、普通体、二进制、旧字段、静默与单次跳转。TS 含 vue-tsc，两端有大 chunk 提示。两端 common 92、采集 96 个叶键，中英文对称。补充实测发现 F-001、F-002。
- **A4 失败。** 沙箱内 Chrome 启动被拒绝，退出 1，获准后运行 `TMPDIR="$PWD" node browser.cjs ts js` 和同参数 `node edges.cjs ts js`，均 0。仅 Playwright 拦截 127.0.0.1:49184 读本轮 dist 和模拟 API，无 HTTP 服务监听。两端核验正常、两路 options 故障不发替代查询、三列表首载与刷新失败隐藏行、来源禁新增、详情故障保留列表、原条件重试、空集、迟到响应切用户页、实时搜索保留及乱序、来源 403、英文错误。登录拒绝、用户列表、计划配置/列表、维保、质量列表、设备观测代表请求均可达，质量独立新增收到模拟 401 保留任务号草稿。未见 pageerror、缺译告警或控制台模拟敏感标识。脚本退出 0 表示完成采样，对照输出明确复现 F-001、F-002，不能据退出码判通过。
- **A5 通过。** TS、JS 各对新增、接管、删除模拟提交未知、发送后断连、409、明确未就绪、成功后刷新失败，每端 15 次显式操作各发一笔写。未知后禁新增、保存，保留编辑输入，核对只发 GET。接管仍为 R1 时不解除，匹配新身份和 R2 后可确认。删除在 51 条中单页未找到仍未知，全量空时提示当前已无登记。409 提示冲突，编辑时禁保存。明确未就绪与未知分开，收到成功后刷新失败同时可见成功结论和刷新故障。

## B-Docker 独立证据

本机 Docker Desktop desktop-linux。初次镜像检查被沙箱拒绝，获准后核验 `mysql:8.4.6` ID `sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9`。在 qa 执行 `python3 start.py` 和 `python3 bridge.py > matrix.log 2>&1` 均 0。--pull=never，随机合成库、用户和凭据，专属 internal 网络和新卷。Docker 接受 127.0.0.1:49864 映射但无实际发布，转发仅在矩阵期间绑定该回环端口，经 docker exec -i 精确容器 ID 到容器内部回环 3306。核验容器标签、镜像、唯一挂载和网络，连接逐次核验 UUID、库名、账号和版本，建表前验证 +08。FastAPI 两路由经 ASGITransport，替换会话工厂、profile 和管理员。仅在 QA 新库创建合成九表、模拟版本表和事件触发器。未连接 3307、读取真实配置、执行实际迁移、切换服务或访问现场。

**B1、B2 通过。** 七位依次表示来源、默认 options、历史 options、latest、browse、历史摘要、fullSample 详情。1 为 200 且本矩阵有数据，0 为既有 not_ready 503 且 data 为空。受损行另测 capabilities、v2/v3 样本、来源新增均拒绝，无成功回执。每轮比较读取及拒绝写入前后所有可见业务表的完整记录，均无变化。

| 场景 | 七位结果 | 能力 |
|---|---|---|
| 基准、单推进无关 revision、再加 H 可空列、再加 L 普通索引 | 1111111 | 200 |
| 缺 H.ingest_contract | 1111110 | 503 |
| 补回、最终恢复 | 1111111 | 200 |
| 缺 R 或 R 主键 | 0010011 | 503 |
| 缺 H | 1001100 | 503 |
| 缺 L 或 L.source_generation | 1010011 | 503 |
| 缺消费操作表或 ready 关闭 | 1111111 | 503 |
| 缺 R.registration_revision | 0111111 | 503 |
| 缺 H.points_json | 1111100 | 503 |
| 缺 L.point_name | 1110011 | 503 |
| UUID、库名、会话时钟分别不符 | 0000000 | 503 |

基准 v3 写成功，三次兼容变化后逐次写 v2 返回 created，补回后再写 v3 成功。缺合同列时 R/H/L/流/事件/激活为 1/4/1/1/4/1，其余三表空，最终恢复为 1/5/1/1/5/1。另验精确点位、检索、越页、options、v3 明示合同、拒绝错误维护版本，越权 403、不存在 404、未请求 v3 完整详情 409、非法 DB 422，跨代后实时为空而历史存在，过期后选项和列表为空、详情 404。

**B3 通过。** 基准、无关版本变化和恢复时逐条检查 SQL，业务依赖依次 R、RHL、H、RL、RL、H、H，仅 SELECT，排除夹具 SET time_zone，无全库版本读取和消费表扫描。QA 矩阵日志 SHA-256 为 `02ede7a558cb2ed1be1b319a55bc23e45df5ace996c0b0b5d1b97caf407d81f9`。以下为正式树与本轮 QA 副本均核对过的 B 对应后端路径和 SHA-256，含交接测试文件。B 结论限此版本，未验证未来实现。

```text
66423f3aaf2ab55ddcffb0da3b8b632fe04f1344bfb6817855acc09bddddb0f5  platform-world/backend-python/app/plc_facts/api/source_registry.py
28edc14fb3feb0ed027b4adc0395b72e843db959e08c5c30a817b91509694a0c  platform-world/backend-python/app/plc_facts/api/v2.py
4b8e2c6092e08bace20f33e5c34d95b463fad7b8ce948da6d1c383a951309a6e  platform-world/backend-python/app/plc_facts/crud/async_source_registry.py
86a73c3ec6d18ccb493c4ce4c2aeb9643f8ea96bc4189d486a6f9b18286742e2  platform-world/backend-python/app/plc_facts/crud/async_v2.py
6a42f780cdcd3c6c23e2006c15ef8a84012c836e51e1d14cd3690a0df21d171e  platform-world/backend-python/app/plc_facts/crud/sync_v2_maintenance.py
4de44dcc7d3e58a46ac9fb84af10cefaf60633e8df2f6b144f082e3d57480b37  platform-world/backend-python/app/plc_facts/services/async_source_registry.py
feb55f7315b720b1435cc6e2717f465edef9293db34a65bbc3ce0519a84a9ee3  platform-world/backend-python/app/plc_facts/services/async_v2.py
42f668d7cbdaaacec2b0b17f8296399de5e8b8bc2216509d0bb1532a9cbeab65  platform-world/backend-python/tests/test_plc_facts_v2.py
```

## 交接与临时资源

- `qa_failed`，Development 处理 F-001 至 F-003 后交新的 fresh-context Verification。Human Owner 最终验收待定。正式源码已整合，交付存在以上回归，未上线或启动目标环境。B 的一次独立 QA 轮次已用完，不擅自新增容器或重启复测。
- QA 容器 `arch-pw-004-qa-b5d130487b94`，ID `6615c9018149174fece6e582f7b1a837a3970c52a22ee7300518f56784377c22`，卷 `arch-pw-004-qa-b5d130487b94-vol`，网络 `arch-pw-004-qa-b5d130487b94-net`，ID `d054750e488bf7374c1eef9c7407d41d052d5ce515b1798134ba9f061d61ef4d`。精确 ID 的 docker stop 和 inspect 均 0，exited，标签、网络、卷一致。测试、浏览器和转发进程退出，lsof 检查 49864、49184 无监听，退出 1。
- 尚未删除 Docker 资源。保留已停容器、独占卷和网络及 `.local/ARCH-PW-004/qa/` 的独立源码、基线、依赖、临时程序、受限合成配置、日志和构建结果以便返工审计。DEV 资源见 [开发交接](tasks.md)，本轮未操作。终验、正式整合和证据持久化确认后由协调方按授权逐项定向清退并核对。

# QA2 独立复验

2026-12-22，ARCH-PW-004 r1 A+B-Docker，依据 [批准规格](spec.md) §4–7 和 [第二次 developer_handoff](tasks.md#第二次-developer_handoff) 以新的 fresh context 复验。**qa_failed。A1–A4 通过，QA1 的 F-001、F-002、F-003 已关闭。A5 新增反例 F-004 失败。** B1–B3 沿用本文件 QA1 的同版后端独立实证，本轮未运行 Docker、未连接数据库。无环境阻塞。

## F-004 · 来源写入收到与本次操作矛盾的回执仍提示成功

两端浏览器均复现。模拟管理员读取原登记 `P1 / daa / I1 / G1 / R1`（依次 PLC、类型、实例、代次、登记版本），时间均为 `2026-11-11T12:00:00+08:00`。独立进入来源页，每例只进行一次显式提交。拦截 `/api/v1/admin/acquisition-sources`，返回 HTTP 200 和 `{code:200,message:"success",data:{outcome,source}}`，source 带齐上述五字段和 createdAt、updatedAt。随后 GET 仍只返回原登记，page 1、pageSize 50、total 1、totalPages 1。

| 操作 | 注入的矛盾回执 | TS、JS 实测 |
|---|---|---|
| 新增 P2 / daa / I2 / G2 | created，登记是 **P3** / daa / I2 / G2 / R2 | 来源已保存 |
| 对 P1 确认接管，expected 为 I1 / G1 / R1，replacement 为 daa / I2 / G2 | replaced，身份已变，仍为 **R1** | 来源已保存 |
| 确认删除 P1，expected 为 I1 / G1 / R1 | **unchanged**，返回原登记 | 来源已删除 |

六次均显示成功，未提示未确认，新增按钮可用，各一笔写和随后一笔列表 GET，无自动重放。两端 `src/utils/request.{ts,js}:120–121` 只按 HTTP 方法核对 outcome 集合和来源形状，`views/sources/index.vue` 的删除及保存直接丢弃已解包结果并提示成功（TS 312–315、359–360，JS 309–312、356–357）。参见后端 `services/async_source_registry.py:43–58,85–112`，删除应返回 deleted 与原登记，接管应返回 replaced 和新版本。这里故意注入矛盾响应，未观察或声称当前后端真的生成了它们。

按 §5.4，这些回执无法确认本次提交。请 Development 将与操作、登记身份或版本矛盾的回执归入未确认，保留输入，阻止直接重复提交，提供只读核对。补充两端实际请求链的回归，保留合法 unchanged 和有效成功后刷新失败的既有语义。此项只涉及既有前端来源写保护，未要求改后端合同。

## 对象、命令和证据

- macOS arm64，Python 3.13.3，uv 0.7.8，Node 22.19.0，pnpm 11.11.0，Chrome headless。正式树 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1`，未提交。核对根契约、PW 与所属工程入口、计划、workflow、角色、完整任务、diff 及现有输出。根下 `.local/ARCH-PW-004/` 记为 D，`D/qa2/` 记为 Q。
- **A1 通过。** 根执行 `shasum -a 256 -c "$D/dev/rework/files.sha256"`、`git apply --check --reverse "$D/dev/rework/dev.patch"`、按清单 `git diff --check` 均 0。清单、完整补丁、增量补丁 SHA-256 分别为 `deaa8d306c4fa8573fe18d4f03c28cb56a8a2895b5fe1790c1ec66cd648f6699`、`c0ae049f0a9dd1fe303c8a5d9a0eba8ecd5eb358fc153535011a4904423a97c9`、`e06b147c53ef4c6ca82dc7f14f73da1ac0e6bd750c61e55a2a9b51db0cbcd572`。根执行 `python3 "$Q/check.py" copy` 及测试后无 copy 参数复核均 0。按 git ls-files 排除 .env*、工程根 data/logs 后，Python 655、TS 297、JS 274 文件正式树与返工候选及 Q/source 逐文件相同。相对开发 base 共 32 个允许路径，相对原 DEV candidate 和 QA1 source 只变 2 份 Python 测试和每端 request、useAcquisitionScope、模块测试。main.py、run.py、manifest、双端入口、构建配置、锁文件均相同。其他并行变化未纳入。独立复制依赖和公开 v2 合同，两处复制依赖内的旧布局失效软链目标均不存在，已仅在 Q 去掉这两条悬空链接，复核无链接返回正式树。
- **A1/A2 通过。** 复核 main → registrar → router → module_registry → plc_facts manifest，来源仍用 active admin。Q/source/backend-python 使用审阅过的 QA1 离线脚本副本，env -i、合成参数、127.0.0.1:1 占位。依次执行 `sh ../../probe.sh`、`sh ../../pytest.sh`、`sh ../../regress.sh` 均 0。探针记录读依赖 R、RHL、H、RL、RL、H、H，无全库版本或消费读取。21 个失败注入均 503 且无敏感标识，403/404/409/422 保留。关闭 ready 拒绝能力、来源写守卫、消费和证据，维护路径仍锁版本。uv run --offline --no-sync python -m pytest -q -m no_db 开发聚焦 80 passed、6 deselected，QA1 同四文件及相同 -k 排除项 153 passed、24 deselected。F-003 的 7 例全部通过，原断言保留。未执行旧实库、迁移或运维脚本。
- **A3 通过。** 在 Q/source 各前端先 TS 后 JS，env -i 配合独立依赖，运行 `node --test --test-name-pattern='shared interceptor' tests/module-registry/acquisition-data.test.mjs` 各 1 项通过，`sh ../../build.sh ts` 或 `sh ../../build.sh js` 离线、两角色权限 JSON 均为 []，分别执行 `pnpm --config.verify-deps-before-run=false test:modules` 和同前缀 build，均 0。TS 164、JS 143 全过，TS 含 vue-tsc，均有大 chunk 提示。复核实际响应拦截器用例涵盖业务与真实 HTTP 错误、会话单次跳转、旧字段、静默、断网、超时、取消、畸形体、普通体、二进制、逐个必填字段、坏质量、重复点与 512/513、1024/1025 边界。Q 中 `python3 audit.py` 退出 0，两端中英 common 92、采集 96 叶键对称，分别核对 84 个字面翻译及路由键。
- **A4 通过。** Q 下参考原模拟脚本另建夹具、修正实时点与历史原始点分离、分页和回执，增加独立断言。沙箱内首次 Chrome 启动退出 1，获准后 `TMPDIR="$PWD" node edges.cjs ts js` 与 `TMPDIR="$PWD" node browser.cjs ts js` 均 0。仅拦截 127.0.0.1:48731 从本轮 dist 提供页面及合成 API，其他来源阻断，无监听服务。两端各 17 组边界，F-001 缺质量、未知或 null 质量、缺值、缺时间或类型、坏质量无原因或带值均报格式异常，缺 pointCount 无渲染行，合法 missing 显示缺测。F-002 缺或 null 合同显示未记录，旧 512 点（省略可选 name/reason）可读，旧 513 点拒绝，显式 v3 的 513 点可读，重复点拒绝。详情 fullSample=true，失败保留摘要，重试恢复。
- 两端另验两路 options、实时、历史、来源及详情故障，首载、刷新、成功空集、失败隐藏旧行、禁新增、同条件重试、检索、乱序与切页、403、中文切英文后依赖错误。代表请求包括登录拒绝、用户、计划配置和列表、维保日志、质量、设备观测选项。质量新增 401 单次提交保留草稿。未见 pageerror、缺译告警或控制台合成敏感标识。只验模拟客户端行为，未做真实权限联调或所有业务页验收。
- **A5 失败。** 常规矩阵每端新增、接管、删除各 6 例，包括提交未知、残缺回执、发送后断连、409、明确未就绪及成功后刷新失败。每端 18 次各一笔写，未确认时禁提交、保留输入，核对只发 GET，类型不符、接管旧版本及 51 条仅见首 50 条均不确认。匹配新版本或全量为空后才提示核对结果。另执行 `TMPDIR="$PWD" node receipts.cjs ts js` 采样退出 0，Python 逐行断言 `not confirmed and unknown and not canCreate` 退出 1，六例全部失败，详见 F-004。edges.log、browser.log、receipts.log SHA-256 分别为 `3458288ad38c9237873034ae406eb2d6210bbeef47437ac4e5d3621d1b201760`、`dbef80ce68c7516e9b7ec1bd0390da650f387767f22869d52dfc8ce2121976c0`、`c179110e5a0d0aa4a31805c32b628bafb10e8f7caa91a5700c4ab1f85b788910`。
- **B1–B3 仅审计沿用。** 上文 QA1 八个已固化摘要逐一匹配，Python 非 tests 路径按排序后的「SHA-256、两空格、含 backend-python/ 的相对路径、换行」组成清单，摘要 `89266d3ead27d3c244f2d9c8529257b14b46014226ebb5804c3cf780a994bfec`。检查 DEV、QA1 两份矩阵日志及 QA1 脚本的目标校验、SQL、HTTP、拒绝写前后快照和恢复断言，QA1 日志摘要仍为 `02ede7a558cb2ed1be1b319a55bc23e45df5ace996c0b0b5d1b97caf407d81f9`。基准、兼容变更、缺合同列 1111110、独立缺表缺列、身份时钟拒绝及恢复结果与 QA1 表一致。仅适用于此次未变的后端，未新增 MySQL 实测。

## QA2 交接与资源

正式源码已整合，当前未通过 A5，交 Development 在 r1 内处理 F-004 后重新交接 fresh-context Verification。Human Owner 最终验收待定。未启动目标环境、迁移、切换、接入 C# 或访问任何真实业务数据。除本 checklist 外未改正式工作树。

本轮测试和浏览器进程均已退出，`lsof -nP -iTCP:8000,5190,5191,48731 -sTCP:LISTEN` 退出 1，无监听。保留 `.local/ARCH-PW-004/qa2/` 的独立副本、依赖、程序、缓存、构建和输出供返工复核。前两轮已停容器、专用卷、网络及 dev、qa 目录仍按既有记录保留，QA2 未操作或重新查询它们的运行状态。终验、正式整合及证据持久化确认后，由协调方定向清退本任务资源并核对。

# QA3 独立复验

2026-12-22，ARCH-PW-004 r1 阶段 A+B-Docker。依据[批准规格](spec.md) §5–7 与[第三次开发交接](tasks.md#第三次-developer_handoff)，fresh-context Verification 的结论为 **qa_passed**。A5 的 F-004 已关闭，QA2 关闭的 F-001 至 F-003 维持关闭。没有未决 QA 阻塞。提交 Human Owner 最终验收。

## 核验对象与既有证据

- 正式树 HEAD `47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1`，交接内容已整合，未提交。核对根契约、PW 及前端说明和计划、工作流、角色、完整三文件、差异、实现及测试输出。下文 D 指 `.local/ARCH-PW-004/`，Q 指 `D/qa3/`。macOS arm64，Node 22.19.0、pnpm 11.11.0、Chrome headless。
- **A1 通过。** 仓根对 `D/dev/rework2/` 执行 `shasum -a 256 -c` 检查 files.sha256，32/32 OK。对 dev.patch 和 rework.patch 各执行 `git apply --check --reverse`，按清单执行 `git diff --check`，均退出 0。三份文件的 SHA-256 依次为 `e16c3826041305a5cabe30ba5d57ef326c33f55412486283b706c31b9a6771ce`、`c692f34ce673f5d8abcc27dfffc5cd645df439e1e33f46ed1a5ae67367329e47`、`04a08e14dc49d4eb603feaddee7ad888285ea0c014ab4fc1cd259862fb4937e8`。
- 仓根 `python3 "$Q/check.py" copy` 与测试后无 copy 参数复核均退出 0。按 git ls-files 排除 .env*、工程根 data 和 logs，核对 Python 655、TS 297、JS 274 文件与新候选一致。相对 QA2 独立副本仅两树各自的 `src/app/acquisition-data/views/sources/index.vue` 与 `tests/module-registry/acquisition-data.test.mjs` 变化。与初始 base 比较仍为批准的 32 路径。只在 Q 复制两前端，独立复制 node_modules，核对入口、配置与锁文件，无链接指回正式树。其他并行改动未纳入。
- **A1 调用链、A2、B1–B3 沿用同版独立实证。** 核对 QA2 的 probe.log、a.log、regress.log，七路读取依赖仍为 R、RHL、H、RL、RL、H、H，21 例异常、拒绝路径及 80 和 153 两组通过记录与上文一致。QA1 固化的八个文件摘要、QA2 的 Python 非测试清单摘要 `89266d3ead27d3c244f2d9c8529257b14b46014226ebb5804c3cf780a994bfec` 及 QA1 的 matrix.log 摘要 `02ede7a558cb2ed1be1b319a55bc23e45df5ace996c0b0b5d1b97caf407d81f9` 均匹配。复查原 SQL、HTTP、拒绝前后快照和恢复结果，缺合同列为 1111110，兼容变化与恢复为 1111111。QA3 未重新运行 Python 项目测试、Docker 或任何数据库操作。

## 双端独立验证

- **A3 通过。** 在 Q/source 两前端先 TS 后 JS，以 env -i、独立依赖、离线和合成权限数组 [] 分别运行 `node --test --test-name-pattern='shared interceptor|source' tests/module-registry/acquisition-data.test.mjs` 和 `sh ../../build.sh ts` 或 `sh ../../build.sh js`。脚本执行 `pnpm --config.verify-deps-before-run=false test:modules` 和同前缀 build，均退出 0。专项各 6 项，包括实际解包回调与页面之间的 20 种回执组合。模块测试 TS 164、JS 143 全过。TS 含 vue-tsc，两端构建保留大 chunk 提示。Q 内 `python3 audit.py` 退出 0，每端 common 92、采集 96 个叶键中英对称，84 个字面翻译与路由键可解析。
- **A4 通过。** Q 内使用本轮独立 dist 和合成管理员，参考 QA2 及开发夹具，增加断言与反例。Playwright 仅拦截 127.0.0.1:49318 和 49319，分别用本地文件与合成 API 应答，拒绝其他来源，无监听服务。沙箱内 Chrome 启动退出 1，获准后分别运行 `TMPDIR="$PWD" node receipts.cjs ts js`、同参数 browser.cjs、recovery.cjs，最终均退出 0。browser.cjs 首次在弹窗退出动画中读取到旧提示，断言退出 1。保留 browser-transition.log，改为等待弹窗隐藏后检查，双端均无旧提示。未修改项目代码或测试。
- 两版重验两路 options、三列表、详情、首载及刷新故障、空集、重试、筛选、乱序、切页、403、缺质量、登录拒绝及用户、计划、维保、质量、观测代表请求。1440×900 中文与 1024×768 切换英文，未见页面异常、缺译警告或模拟敏感标识输出。未变的质量与点数边界、旧合同兼容及质量新增 401 草稿沿用 QA2，核对 QA2 的 edges.log、browser.log 和原失败 receipts.log 摘要均与上文相同。
- **A5 通过。** 静态对照 Python 的 RegistrationOut、register、update 与双端身份、动作和版本判断。下表每端独立执行 43 次模拟写，共 86 次。每次仅一笔 POST 或 PATCH。取消删除确认各一次，均无写。核对操作仅发来源 GET。恢复状态仅证明当前登记与输入一致或当前已无此来源，不能由此推断哪次请求提交成功。

| 每端模拟矩阵 | 实测结果 |
|---|---|
| receipts.cjs，18 次 | 原 F-004 的新增错 PLC、接管仍为 R1、删除返回 unchanged 全部先显示未确认，无成功提示，新增和直接重提受阻，显式核对读取旧登记仍锁定。另验错实例、代次、类型、结果或版本及普通 503。表单草稿保留，向禁用保存按钮派发点击不增加写请求。原样编辑若返回新版本，先锁定，GET 重读原登记 R1 后才解除。6 种合法回执均正常确认，含新增 created 或 unchanged、原样编辑 unchanged 原版本、改类型 updated 新版本、接管 replaced 新版本、删除 deleted 原登记原版本。 |
| browser.cjs，21 次 | 新增、接管、删除各测提交未知、残缺回执、断连、模拟网络超时、409、明确 not_ready、成功后刷新失败。冲突与拒绝分别提示，刷新失败保留成功结论。类型不符、接管旧版本、删除仅见 51 条中的前 50 条均不解除。匹配新登记 R2 或整页覆盖全部且为空后解除，弹窗关闭后旧提示消失。 |
| recovery.cjs，4 次 | 英文下重放原三例和原样编辑版本矛盾。第一次核对 503 仍禁写，再查只发 GET。分别读到相符 R2、全量空或原样 R1 后恢复可操作，未误报保存或删除成功。 |

Python 逐行复核回执和常规矩阵日志退出 0。Q 下 receipts.log、browser.log、recovery.log 的 SHA-256 分别为 `d58df13f5058fa15d531d18e9b09b86adb62d6650e6ca15b3228fbcfbcefb574`、`1b45b5742954391fb0ac22d5575a97a629604cfd2e8299b89f02e5322c66d496`、`4c25c66410560900f6cf33090b77c553898a4945d1346adde107ea9c0c73fe3c`。

## QA3 交接与临时资源

正式树仅更新本 checklist，保留 QA1、QA2 历史。验收范围限本版正式源码、隔离前端与既有同版独立 MySQL 证据。未访问 3307、真实配置、C# 或现场，未做真实联调、迁移、部署或服务切换。目标服务保持关闭，未验证线上可用性。Human Owner 最终验收待定。

本轮测试、浏览器均已退出，`lsof -nP -iTCP:8000,5190,5191,49318,49319 -sTCP:LISTEN` 退出 1，无监听。未主动清退资源。保留 `.local/ARCH-PW-004/qa3/` 双端副本、依赖、脚本、构建与日志供终验。dev、qa、qa2 及两轮已停容器、独占卷和网络沿用原登记，本轮未查询运行状态。终验、正式整合与证据持久化确认后由协调方按授权逐项定向清退并复核。

# Human Owner 最终验收

2026-12-22（上海时间），Human Owner 最终验收 ARCH-PW-004 r1 阶段 A+B-Docker，状态为 `owner_accepted`。验收原文如下。

> ARCH-PW-004 r1 验收通过，清理临时资源，8000、5190、5191 保持关闭。

## 协调者清退记录

以下据协调者当日执行结果记录。QA1 至 QA3 的验证结论、限制及当时资源状态保留。此次未重测或部署，未操作共享库、C# 或正式服务。

- 清退前核对正式交付清单 32/32 文件哈希、补丁反向检查、QA1 MySQL 矩阵及 QA3 浏览器日志摘要，均一致。已确认本任务资源无其他占用。
- 协调者按登记的容器 ID、卷名及网络 ID 分别执行 `docker --context desktop-linux container rm`、`volume rm`、`network rm`，均退出 0。以 `name=arch-pw-004-` 复查，两个容器、两个卷、两个网络均已清退。保留原有 `mysql:8.4.6` 镜像。
- 定向删除 `.local/ARCH-PW-004/` 下 dev、qa、qa2、qa3 及空父目录，退出 0，复查路径已不存在。使用 lsof 核对 8000、5190、5191、65183、49864、49383、49184、48731、49318、49319，退出 1，均无监听。

无本任务临时资源。
