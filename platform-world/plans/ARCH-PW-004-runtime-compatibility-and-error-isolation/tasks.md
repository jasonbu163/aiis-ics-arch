Task ID: ARCH-PW-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-PW-004 r1 QA2 F-004 返工 → fresh-context Verification，见第三次 developer_handoff

Human Owner 批准原文「批准 ARCH-PW-004 r1 阶段 A+B-Docker，允许开发和独立验证分别使用本地已有 MySQL 镜像创建任务专属隔离环境，验证完成并验收后清理，不影响现有开发库和运行服务。」

正式树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1。开发目录 .local/ARCH-PW-004/dev/，base 为 git ls-files 选取三树当前内容排除 .env、data、logs，candidate 独立复制。lsof 核对双 Vite cwd，run.py reload 默认后端工作目录，避开三者。主会话已通知安全窗口，已完成下述整合。临时资源保留供复验，终验与证据持久化后清理。

## DEV self-check A

- 开发副本三树使用正式工作树的已跟踪文件内容。pnpm 的 node_modules、Python .venv 分别独立复制，未加载在用配置。dev/test、build、browser.cjs 均为临时复现材料。uv sync --offline 默认缓存权限不足（2），改用复制环境。首次最小合成环境缺 API_V1_PREFIX，补入 /api/v1 后可导入。无库阶段仅用 127.0.0.1:1 占位，env -i，测试显式 no_db。根目录以外没有任务工程。
- A1/A2 在 candidate/backend-python 执行 sh ../../test，uv run --offline --no-sync python -m pytest -q -m no_db tests/test_plc_facts_v2.py -k 'not published and not migration and not runner and not b_fixture and not b_http and not cleanup_cli'，退出 0，80 passed、6 deselected（合同文件、迁移、脚本及历史 B 夹具不作为本次验证）。a.log。main → registrar → app.router → module_registry → plc_facts manifest。v2 五个浏览入口与来源列表调用 read_now，options 根据 view 分流。目标身份与 DB 时钟不变。capabilities、samples、来源 register/update、消费、证据与维护原入口不变。源表明细投影与历史摘要/详情字段限定，保留各表主键，写入完整九表、唯一性与激活检查不变，维护仍校验锁定 revision。
- A3 在 candidate/frontend-typescript、candidate/frontend-javascript 分别 sh ../../build ts、sh ../../build js。初次 pnpm 拟重装而无 TTY、未给权限 JSON 导致构建失败，采用离线 npm_config_offline=true，VITE_SUPERVISOR_PAGE_ACCESS_JSON 与 VITE_OPERATOR_PAGE_ACCESS_JSON 各 []，pnpm --config.verify-deps-before-run=false test:modules 与同前缀 build。首轮旧测试缺注入或空范围行为不一致，修正测试替身与成功空范围原查询语义，JS 生成时参数语法错误已修正。末轮 ts.modules 164、js.modules 143 通过，均 0 failed，ts.build（含 vue-tsc）、js.build 均成功，保留大 chunk 提示。新增 shared interceptor 测试覆盖业务与 HTTP 401/503、403/404/409/422/500、取消/断网/超时、未采用、畸形、普通与二进制、静默与并发跳转等。TS 另执行 node --test --test-name-pattern='shared interceptor' tests/module-registry/acquisition-data.test.mjs 退出 0。同步改动只在共享层、采集模块、两语种消息和测试。失败选择隐藏行，故无旧值时间误标。
- A4/A5 在 dev 运行 TMPDIR=$PWD node browser.cjs ts js，Chrome headless，Playwright 拦截 127.0.0.1:49383 全部请求，独立 dist、合成管理员与 HTTP 响应，无真实监听。首轮精确文案选择器误包含重试按钮，改为子串后两端各 PASS（browser.log）。逐页正常、两路 options 503 不发列表、实时/历史/来源列表首载及刷新 503、详情 503 保留列表、GET 重试恢复、成功空集、迟到列表切用户页。独立登录拒绝、系统用户、计划配置与列表、维保日志、质量结果、设备观测选项请求，英文故障提示，无 pageerror、缺译告警或合成敏感标识输出。每端新增/接管/删除各 5 种模拟结果（提交未知、断连、409、明确 not_ready、成功后刷新失败），各一次显式写，共每端 15 次。未知时保留输入、禁保存，核对仅 GET。浏览器未穷举业务页及真实权限，确认状态基于当前登记，无法据一次缺失推断分页外的删除。

## DEV self-check B-Docker

- desktop-linux，mysql:8.4.6 ID sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9。dev 下 python3 docker-dev.py 创建唯一隔离容器 arch-pw-004-dev-d4cb8f820192（d281a1f1fe00359b24b05b4b245fd6450d1e27832eed502644c868e5738d07f4），专属新卷 arch-pw-004-dev-d4cb8f820192-vol 和 internal 网络 arch-pw-004-dev-d4cb8f820192-net（efef7bd8048e4e9457013961a0fc8e4b4b70c75f294b9f5094afc2d74d2fa049）。--pull=never，--publish 127.0.0.1:65183:3306。Docker 接受 HostConfig 但 internal 无实际端口映射，docker port 校验退出 1，未另建实例。
- 同一容器运行 python3 bridge.py > matrix.log 2>&1。转发器只在脚本运行期间绑定 127.0.0.1:65183，通过 docker exec -i 精确容器 ID → 容器内 /dev/tcp/127.0.0.1/3306。先验标签、网络、卷、随机库名和账号，容器内取得 UUID，SQLAlchemy 两引擎每个连接核对 UUID、DATABASE、CURRENT_USER 和 VERSION，DML 前另验 +08。run-matrix 使用 uv --offline --no-sync 运行 matrix.py，显式合成 URL，FastAPI 两路由 ASGITransport，替换配置、会话工厂和管理员，不经过真实登录、部署代理或远端 HTTP。按现有模型构造独占九表、模拟 revision 表和追加事件触发器，仅操作本轮合成夹具，无真实 Alembic。首轮跟踪误计夹具 SET time_zone，脚本断言退出 1，排除该语句后同容器重建合成夹具复跑退出 0。matrix.log 保存各路径 SQL 依赖集合、HTTP 状态、行数和结果。QA 须自建独立轮，不运行 Dev 容器绑定的脚本。
- B1/B2 每行七位依次为来源、默认 options、历史 options、单点 latest、browse、历史列表、fullSample 详情，1 表示 200，0 表示既有 not_ready 503。SQL 观察为 R、RHL、H、RL、RL、H、H，无全库版本读取或消费依赖。非空基准 1111111，原配置推进模拟 revision、添加 H 普通列、添加 L 普通索引均 1111111，capabilities 200，逐次 samples 成功回执。维护错误 revision 仍拒绝。缺 ingest_contract 1111110，补回后 1111111。缺 R 或 R 主键 0010011，缺 H 1001100，缺 L 1010011，缺消费操作表或关 ready 1111111，缺 L.point_name 1110011，目标库名不符或会话时钟错误 0000000，恢复后 1111111。全部受损状态另验 capabilities、v2/v3 samples 与来源新增均 503，返回无成功回执。每次读及拒绝写前后按全部可见九表完整行比较未变化。缺合同列时 R/H/L/流/事件为 1/4/1/1/4，其余消费表除激活 1 行外均空。另验 403、404、409、422，来源切代实时不可见而历史仍在，过期后列表与选项为空、详情 404。消费与证据以调用链复核，未实跑所有租约或维护脚本。
- B3 本轮仅 Development。docker --context desktop-linux stop 精确 ID 成功，inspect 状态 exited，转发器退出。lsof -nP -iTCP:65183,8000,5190,5191 -sTCP:LISTEN 退出 1 无监听。未接触 3307、在用服务、真实配置、C# 或设备。

## developer_handoff

ARCH-PW-004 r1 A+B-Docker，正式 working tree，未提交。主会话已转达安全窗口，git apply --check .local/ARCH-PW-004/dev/dev.patch、dev 下 python3 integrate.py apply、仓库根 shasum -a 256 -c .local/ARCH-PW-004/dev/files.sha256、按清单 git diff --check 均成功。脚本逐个核对正式文件等于 base 后才写入，正式文件等于已测 candidate。另比对 main.py、run.py、uv.lock、两端 package.json、pnpm-lock.yaml、index.html、src/main 和 vite.config，未覆盖并行改动。files.sha256 摘要 b88f339d2001ae0f6ab51d38c85da91ef33a2afa30678c95e2662e7674c295c4，dev.patch 摘要 4d6fa86139722dac62f012b59844104f6d6c67765928c99adb0016ed859a8c6b。正式服务仍关闭，未执行部署、迁移或切换。请 fresh-context Verification 独立核对精确版本、A1–A5、B1–B3，不沿用本轮数据。未给出 QA 结论或代为终验。

实际变更含本 tasks.md 与以下 30 文件。

- platform-world/backend-python/app/plc_facts/api/source_registry.py
- platform-world/backend-python/app/plc_facts/api/v2.py
- platform-world/backend-python/app/plc_facts/crud/async_source_registry.py
- platform-world/backend-python/app/plc_facts/crud/async_v2.py
- platform-world/backend-python/app/plc_facts/crud/sync_v2_maintenance.py
- platform-world/backend-python/app/plc_facts/services/async_source_registry.py
- platform-world/backend-python/app/plc_facts/services/async_v2.py
- platform-world/backend-python/tests/test_plc_facts_v2.py
- platform-world/frontend-javascript/src/app/acquisition-data/composables/useAcquisitionScope.js
- platform-world/frontend-javascript/src/app/acquisition-data/locales/en-US.json
- platform-world/frontend-javascript/src/app/acquisition-data/locales/zh-CN.json
- platform-world/frontend-javascript/src/app/acquisition-data/views/history/HistoryDetailDialog.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/history/index.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/realtime/index.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-javascript/src/locales/en-US/common.json
- platform-world/frontend-javascript/src/locales/zh-CN/common.json
- platform-world/frontend-javascript/src/utils/request.js
- platform-world/frontend-javascript/tests/module-registry/acquisition-data.test.mjs
- platform-world/frontend-typescript/src/app/acquisition-data/composables/useAcquisitionScope.ts
- platform-world/frontend-typescript/src/app/acquisition-data/locales/en-US.json
- platform-world/frontend-typescript/src/app/acquisition-data/locales/zh-CN.json
- platform-world/frontend-typescript/src/app/acquisition-data/views/history/HistoryDetailDialog.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/history/index.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/realtime/index.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-typescript/src/locales/en-US/common.json
- platform-world/frontend-typescript/src/locales/zh-CN/common.json
- platform-world/frontend-typescript/src/utils/request.ts
- platform-world/frontend-typescript/tests/module-registry/acquisition-data.test.mjs

## 临时资源

已退出本轮浏览器、回环转发和测试进程，专属容器停止，端口释放。保留上述已停容器、卷、网络以及 .local/ARCH-PW-004/dev/ 下的 base、candidate、独立依赖、脚本、测试输出、缓存、受限的合成连接材料和补丁供复验及定向清理。Human Owner 终验、正式整合和证据持久化确认后，仅回收本任务资源并逐项复核。

## QA1 返工 DEV self-check

ARCH-PW-004 r1，QA1 qa_failed 后处理 F-001、F-002、F-003。首次 developer_handoff、base、candidate、首轮补丁、日志与资源记录保留。以下路径以 .local/ARCH-PW-004/dev/rework/ 为根，独立复制首次 candidate，另复制公开 plc-facts-v2 合同供离线测试。不读取在用配置，临时测试仅使用合成配置或拦截 HTTP。未运行 Docker，未启动正式服务。

- F-003 修复 tests/test_acquisition_data_browse.py 的四处只读时钟替换与参数、tests/test_acquisition_source_registry.py 的 listing 关键字和投影结果迭代替身，原断言保留，另断言分页用 listing=True。A1/A2 在 candidate/backend-python 顺序执行 sh ../../probe.sh、sh ../../test、sh ../../regress.sh，均 0。probe.log 覆盖七路 SQL 依赖、21 个异常脱敏、403/404/409/422、未激活拒绝。a.log 80 passed、6 deselected。regress.log 153 passed、24 deselected，采用 QA1 同一命令及排除项，未执行实库或迁移。

```sh
uv run --offline --no-sync python -m pytest -q -m no_db tests/test_plc_facts_v2.py tests/test_acquisition_source_registry.py tests/test_acquisition_data_browse.py tests/test_acquisition_schema_compatibility.py -k 'not mysql_authorized and not migration and not rename and not frozen and not trigger_verification and not runner and not b_fixture and not b_http and not cleanup_cli'
```

- F-001 两树 request 按 schemas/v2.py、schemas/source_registry.py 和 v2_domain.py 对照 options、latest、browse、历史摘要、详情及来源结构。实时点需要 name 与可空 reason，历史原始 good 点允许缺 name/reason。bad 需要 null 值和非空 reason。缺失或未知质量、缺 pointCount 进入 malformed，qualityKey 只在显式 good 时展示正常。F-002 正常详情缺 ingestContract 或值 null、v2 最多 512 点，明确 v3 最多 1024 点，要求数量一致及点 ID 唯一。数据库原缺列 503 语义不变。
- A3 先 TS 后 JS，在各 candidate/frontend-* 下执行 node --test --test-name-pattern='shared interceptor' tests/module-registry/acquisition-data.test.mjs、sh ../../build ts 或 sh ../../build js。构建脚本沿用上述离线配置与 pnpm 命令，任一步失败即退出。新增用例首轮变量重名导致语法错误 1，已更名。最终两端专项各 1 项通过，实际注册的响应回调逐项删除各类必填键，另验未知质量、合法 bad/missing、bad 无原因或有值、旧详情 512/513、v3 1024/1025、重复点。ts.modules 164 passed、js.modules 143 passed，ts.build（含 vue-tsc）、js.build 通过，均 0，保留 chunk 提示。
- A4 边界实测在 rework 运行 TMPDIR=$PWD node edges.cjs ts js，退出 0。基于 QA1 的全拦截本地浏览器脚本增加明确断言，使用本次独立 dist 和合成数据。edges.log 双端缺质量及未知质量的实时行和详情均显示格式异常，缺 pointCount 的摘要无渲染行，合法 v2、缺版本和 null 版本详情显示正常。独立质量新增 401 保留任务草稿，单次写请求。
- B 范围未变。按 QA1 checklist 中的七个 Python 产品路径运行 shasum -a 256 -c，全部 OK。仅 Python 测试替身有增量。两轮 Docker 额度均已使用，保留此前 B 证据，不新增数据库实测结论。
- A4/A5 在 rework 执行 TMPDIR=$PWD node browser.cjs ts js，退出 0，browser.log 两端 PASS。使用 QA1 测试脚本的独立副本，补齐模拟摘要的两个可空键，并为质量缺失增加明确错误提示与无正常标签断言。127.0.0.1:49184 仅在 Playwright 内拦截，不启动服务。两端各复跑三页、两路选项、详情、错误与空集、保留检索、乱序与切页、权限拒绝、登录及五个代表模块、英文错误。每端 15 次模拟来源写，核对仅 GET、匹配身份与新版本、分页外删除未确认、成功后刷新失败。浏览器仅验证模拟客户端行为，未与真实服务联调。

## 第二次 developer_handoff

ARCH-PW-004 r1，QA1 F-001/002/003 返工，正式 working tree HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交。lsof -nP -iTCP:8000,5190,5191 -sTCP:LISTEN 退出 1 无监听。基于首次已交接候选核对三树文件、源码入口、构建配置及锁文件无重叠变更，git apply --check rework.patch、python3 integrate.py apply、shasum -a 256 -c files.sha256、git apply --check --reverse dev.patch、按完整清单 git diff --check 全部 0。脚本在 rework 下执行，Git 与校验在仓库根传入对应路径。仅合入上述两个 Python 测试及两树 request、useAcquisitionScope、acquisition-data.test.mjs 共 8 个增量文件，32 个累计路径逐个与独立候选一致，见 integrated.log。正式服务保持关闭。

新证据根目录 .local/ARCH-PW-004/dev/rework/。请 fresh-context Verification 使用本次工作树核对 A 与 QA1 三项回归，B 只核对 QA1 产品哈希和原证据。未授予 QA 结论、上线或终验。

- 完整清单 files.sha256 的 SHA-256 为 deaa8d306c4fa8573fe18d4f03c28cb56a8a2895b5fe1790c1ec66cd648f6699。
- 相对首次 base 的完整 dev.patch 为 c0ae049f0a9dd1fe303c8a5d9a0eba8ecd5eb358fc153535011a4904423a97c9。
- 相对首次 candidate 的增量 rework.patch 为 e06b147c53ef4c6ca82dc7f14f73da1ac0e6bd750c61e55a2a9b51db0cbcd572。

本 tasks.md 之外累计实现与测试清单如下。

- platform-world/backend-python/app/plc_facts/api/source_registry.py
- platform-world/backend-python/app/plc_facts/api/v2.py
- platform-world/backend-python/app/plc_facts/crud/async_source_registry.py
- platform-world/backend-python/app/plc_facts/crud/async_v2.py
- platform-world/backend-python/app/plc_facts/crud/sync_v2_maintenance.py
- platform-world/backend-python/app/plc_facts/services/async_source_registry.py
- platform-world/backend-python/app/plc_facts/services/async_v2.py
- platform-world/backend-python/tests/test_acquisition_data_browse.py
- platform-world/backend-python/tests/test_acquisition_source_registry.py
- platform-world/backend-python/tests/test_plc_facts_v2.py
- platform-world/frontend-javascript/src/app/acquisition-data/composables/useAcquisitionScope.js
- platform-world/frontend-javascript/src/app/acquisition-data/locales/en-US.json
- platform-world/frontend-javascript/src/app/acquisition-data/locales/zh-CN.json
- platform-world/frontend-javascript/src/app/acquisition-data/views/history/HistoryDetailDialog.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/history/index.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/realtime/index.vue
- platform-world/frontend-javascript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-javascript/src/locales/en-US/common.json
- platform-world/frontend-javascript/src/locales/zh-CN/common.json
- platform-world/frontend-javascript/src/utils/request.js
- platform-world/frontend-javascript/tests/module-registry/acquisition-data.test.mjs
- platform-world/frontend-typescript/src/app/acquisition-data/composables/useAcquisitionScope.ts
- platform-world/frontend-typescript/src/app/acquisition-data/locales/en-US.json
- platform-world/frontend-typescript/src/app/acquisition-data/locales/zh-CN.json
- platform-world/frontend-typescript/src/app/acquisition-data/views/history/HistoryDetailDialog.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/history/index.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/realtime/index.vue
- platform-world/frontend-typescript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-typescript/src/locales/en-US/common.json
- platform-world/frontend-typescript/src/locales/zh-CN/common.json
- platform-world/frontend-typescript/src/utils/request.ts
- platform-world/frontend-typescript/tests/module-registry/acquisition-data.test.mjs

### 本轮临时资源

浏览器与测试进程已退出。未创建或操作 Docker 资源。新增 .local/ARCH-PW-004/dev/rework/ 的隔离候选、独立依赖、公开合同副本、临时程序、构建结果、日志、哈希和补丁，与首轮资源一并保留供复核，终验、整合和证据持久化确认后按任务范围清理。

## QA2 返工 DEV self-check

ARCH-PW-004 r1 F-004，首次及第二次交接材料保留。以下路径相对 .local/ARCH-PW-004/dev/rework2/。独立复制第二次已交接 candidate，在本轮 candidate 内修改。依据 services/async_source_registry.py 的 register 和 update 结果分支、批准规格 §5.4、§6 和 §7 A5，修改各树来源页面及采集测试。仅静态查看 Python 合同，复核 QA1 产品七文件和第二次交接 Python 全部十文件的 SHA-256 均 OK。无 Python 改动，无 Docker、数据库或在用服务操作。

- 两端 sources/index.vue 都在提交前截取四个输入字段，使用原登记和快照核对已由实际共享层验证结构的回执。新增匹配身份且 created/unchanged，类型未变编辑 unchanged 同版本，类型变更 updated 新版本，接管 replaced 新版本，删除 deleted 原登记原版本。身份包含 PLC、来源类型、实例、代次。删除确认阶段也纳入互斥。结果矛盾走原提交未确认保护，禁直接重提，核对只发列表 GET。原样编辑重读需同版本，改变登记需新版本，删除仍须一次读全才能由缺失判断当前状态。读到相符状态只提示核对结果。无法确认时继续锁定，不自动重放。
- 测试替身改为返回对应操作的合法回执，删除返回原登记。两端 acquisition-data.test.mjs 在共享拦截器的实际响应回调和页面 setup 之间注入模拟写入，分别跑 20 项身份、版本、动作及残缺回执组合，断言提交次数、确认、禁用、草稿与重读。先 TS 后 JS，在各自候选前端运行 node --test --test-name-pattern='shared interceptor|source' tests/module-registry/acquisition-data.test.mjs，专项各 6 passed。sh ../../build ts 或 sh ../../build js 使用合成空权限数组和离线模式，pnpm --config.verify-deps-before-run=false test:modules、同前缀 build 均退出 0。TS 164 项、JS 143 项通过，TS 含 vue-tsc，两版保留大 chunk 提示。日志 ts.case、js.case、ts.modules、js.modules、ts.build、js.build。
- A4/A5 采用 QA2 全拦截脚本独立副本，读取 rework2 的 dist。执行 TMPDIR=$PWD node browser.cjs ts js、TMPDIR=$PWD node edges.cjs ts js、TMPDIR=$PWD node receipts.cjs ts js 均退出 0。browser.log 两端 PASS，涵盖正常、异常、重试、权限、乱序、切页、登录及五模块请求、英文提示。每端 18 次常规来源提交，包括未知、残缺、断连、冲突、未就绪、成功后刷新失败。删除成功夹具返回原登记。edges.log 双端覆盖质量、点数、版本边界及质量新增 401 草稿。receipts.log 每端 13 次模拟操作，共 26 次各一笔写。原 QA2 三个反例逐一断言不报成功、提示未确认、禁新增，点击核对只 GET。另验错误源类型、编辑版本矛盾、普通 503、合法 created/unchanged、原样编辑、改类型、接管和删除。原样编辑回执版本矛盾先锁定，显式重读与原登记原版本一致时可解除。Python 对 receipts.log 逐行复核 26 次写入及原六个失败断言，退出 0。本轮所有浏览器数据为合成，未验证实际目标环境。

## 第三次 developer_handoff

ARCH-PW-004 r1，QA2 F-004 返工，正式 working tree HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交。证据根目录 .local/ARCH-PW-004/dev/rework2/。合入前 lsof -nP -iTCP:8000,5190,5191 -sTCP:LISTEN 退出 1 无监听。仓库根 git apply --check 对增量补丁成功，rework2 下 python3 integrate.py apply 核对全部文件与上一轮候选、三树入口及锁文件后只合入四处增量。仓库根按本轮 files.sha256 运行 shasum -a 256 -c，32/32 OK，见 integrated.log。git apply --check --reverse 对完整补丁、按清单 git diff --check 均退出 0。未启动正式服务、切换或部署。请 fresh-context Verification 核对本次工作树、A4/A5 与 QA2 反例，后端沿用对应版本实证，不再操作 Docker。最终验收由 Human Owner 决定。

- 完整清单 files.sha256 的 SHA-256 为 e16c3826041305a5cabe30ba5d57ef326c33f55412486283b706c31b9a6771ce。
- 相对首次 base 的完整 dev.patch 为 c692f34ce673f5d8abcc27dfffc5cd645df439e1e33f46ed1a5ae67367329e47。
- 相对第二次 candidate 的增量 rework.patch 为 04a08e14dc49d4eb603feaddee7ad888285ea0c014ab4fc1cd259862fb4937e8。

累计清单路径与第二次交接完全相同。本 tasks.md 以外本轮仅以下文件内容变化。

- platform-world/frontend-typescript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-typescript/tests/module-registry/acquisition-data.test.mjs
- platform-world/frontend-javascript/src/app/acquisition-data/views/sources/index.vue
- platform-world/frontend-javascript/tests/module-registry/acquisition-data.test.mjs

### 本轮临时资源

本轮测试与浏览器进程已退出。无新增 Docker 资源，未动既有容器、网络或卷。保留 .local/ARCH-PW-004/dev/rework2/ 的候选、独立依赖、脚本、日志、构建、补丁和清单及前两轮证据供复核，终验、正式整合及持久化确认后统一按任务范围定向清理。
