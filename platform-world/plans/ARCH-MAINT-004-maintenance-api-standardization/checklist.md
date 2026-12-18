Task ID: ARCH-MAINT-004
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 已于 2026-12-18 完成本机 dev 终验，主会话已按授权完成资源收尾

# QA1 独立验证 · 2026-12-16

fresh context，依据 [已批准规格](spec.md) 与 [开发交接](tasks.md)。**qa_failed，交回 Development**。AC3 的 Swagger 示例不符合需求 8。无环境阻塞，未授权正式切换，未进入 Human Owner 终验。

## 复现与回交

- F-QA1-001。候选 backend-python/app/maintenance/schemas/records.py 第 82 行的 PublicStopCreate 默认示例带有 items.affectedProcess。仅预置系统类型、未定义该停机自定义字段的隔离库，取运行时 openapi.json 的 components.schemas.PublicStopCreate.examples[0] 原样匿名 POST /api/v1/integration/maintenance/stop-records，HTTP 422，detail 为 “Unknown, disabled, non-writable or invalid custom field”。请提供不依赖可选配置的默认示例，保留服务端字段校验。
- F-QA1-002。在 /docs 展开 GET /api/v1/integration/maintenance/stop-records/by-linecode/{lineCode}，执行 TEST-LINE-001。真实响应 200、page 1、pageSize 20、total 1、+08:00。下方 200 Example Value 却含一条记录且 page、pageSize、total 均为 0，时间用 Z，endTime 有值而 status 为 active。api/records.py 第 136 行仅绑定分页模型，Swagger 自动生成值无法表达业务约束。请复查 18 个公共操作的示例，补充准确响应示例、同步公开合同并验证实际渲染和请求可用性。
- 同一 r1 修复后请重新生成文件摘要、补丁、测试和交接，由新上下文复验。禁止将本次结果用于目标库迁移或上线。

## 证据与范围

D 为仓根 .local/ARCH-MAINT-004，Q 为 D/qa。macOS arm64、Python 3.13.3、Node 22.19.0、Chrome、MySQL 8.4.6。以下命令除注明外退出 0。

1. AC1 通过。D/src/platform-world/backend-python 中 source D/env.sh 后强制 MYSQL_DATABASE=arch_maint004_qa，sed 将 D/setup.py、D/report.py 中库名替换为该 QA 库并管道给 .venv/bin/python -。初次沙箱拒绝回环连接，获准后核对 127.0.0.1:55410、UUID 9c0038aa-f900-11f1-bf07-26467598461f、空库、上海偏移 480 分钟。模拟旧停机和保养、10 个类型和故障字段配置，b3a950e71c24 → a14c802e71b5 → b3a950e71c24 → a14c802e71b5，核验原值、空值、五个非唯一索引及同日停机报表 30 分钟。故障表初始为空。QA 库已非空，禁止原样重复初始化。
2. AC2 范围测试通过。后端载入 .env.example，TESTING=True、MYSQL_PORT=1，uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider，26 passed，Q/tests.log。核对七个查询、数字编码、非法值、大小写、交集、端点、跨页及空页、字段与权限测试，私有旧路径与正式路由复用处理器及依赖，公共旧保养别名在专用 GET 注册前挂载。未对每种角色与所有方法组合逐一做浏览器测试。
3. AC3 失败，见上。前端加载示例环境并将代理指向 43973，pnpm --config.verify-deps-before-run=false build --outDir "$Q/dist" 通过，存在块大小提示。后端 create_app(testing=True) + uvicorn 43973、前端 node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 43974 --strictPort。node Q/swagger.mjs 和 node Q/browser.mjs 复用开发探针改端口及静态资源位置，验证 11 组、43 个维保操作 ID 唯一、18 个公开操作与公开路径合同一致、匿名查询、三页新增详情、任务号筛选重置及清空回查、历史停机状态、中文标签与类型、普通用户配置 403。Q/api.log 记录正式 maintenance 路径。Swagger CDN 用 D 内 5.17.14 资源拦截，favicon 主动阻止。补充 node Q/example.mjs 首次临时探针语法错误，修正探针后退出 0 并打印上述失败证据，Q/api3.log 记录 422，Q/runtime.json 保存运行时合同。
4. AC4 已核对审批、角色与交接记录。正式树已有其他修改，Python hashlib 对 D/sha.json 全部 23 项 base/candidate 匹配，shasum -a 256 D/candidate.patch 为 cb41eb245092e486562cc3266794cd10984beb7283911d1d26f606a89c841a70，git apply --check 通过。只运行 D/check.py 去除写文件语句后的增量链接和空白检查，23 verified。候选未整合，正式 8000 尚不能使用新功能。未操作常驻库、002、发布或部署。

## 资源

QA 43973/43974 与无头浏览器已停止，lsof 未发现两端口监听。Q 内探针、日志、合同快照及构建产物和 004 专属 QA 库测试数据保留供复验，D 下候选、开发服务及 Docker 容器 arch-maint-004-r1-mysql、卷 arch-maint-004-data、网络 arch-maint-004-net 由协调者在整合、验收及证据持久化后定向回收。

## QA2 独立复验 · ARCH-MAINT-004 r1 · 2026-12-16

**qa_failed，交回 Development。** fresh context 复核返工后 developer_handoff。无环境阻塞。AC3 需求 8 仍有一项失败，禁止据此切换正式树或常驻库。Human Owner 最终验收未开始。

### F-QA2-001 · 故障查询的 200 示例违反必需字段合同

D 为仓根 .local/ARCH-MAINT-004，Q 为 D/qa2。运行 `python3 "$Q/required.py" "$Q/runtime.json" "$D/src/contracts/published/http-api/maintenance-records-v1/openapi.json"`，脚本退出 0，仅打印缺项。两份文档分别出现相同的 5 项。沿 200 application/json 的 schema 引用递归核对 example，FaultOutput.required 包含 recoveredAt，允许 null，不能省略。GET /api/v1/integration/maintenance/fault-logs/{id} 的 data 和列表、by-linecode、by-taskno、by-equipmentcode 的 data.items[0] 均无此键。Chrome 逐个比较 18 个渲染值与运行时示例完全一致，故 UI 也缺失。候选 app/maintenance/api/records.py:125 虽写入 None，生成结果已丢失该键，见 schemas/records.py:167。请修正最终生成和发布的示例，可用带真实恢复时刻和相符状态的示例，保留输出合同。增加逐项校验生成后必需键的回归测试，同一 r1 重新交接并由 fresh context 复验。

### 验收与证据

macOS arm64、Python 3.13.3、Node 22.19.0、Chrome、MySQL 8.4.6。除注明外以下命令退出 0。仅使用 D/src/platform-world 下隔离候选。

1. AC1 通过。backend-python 载入 D/env.sh 并强制 MYSQL_DATABASE=arch_maint004_qa2。首次回环连接沙箱拒绝，获准后以 sed 将 D/setup.py、D/report.py 目标库名替换为 QA2 并分别管道给 .venv/bin/python -。校验 127.0.0.1:55410、UUID 9c0038aa-f900-11f1-bf07-26467598461f、空库及上海偏移 480 分钟。模拟旧停机、保养、10 个类型及故障字段配置，故障表初始为空。b3a950e71c24 → a14c802e71b5 → b3a950e71c24 → a14c802e71b5 原值、空值和五个非唯一索引均通过，同日旧报表 30 分钟。
2. AC2 通过。载入后端 .env.example、TESTING=True、MYSQL_PORT=1，uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider，27 passed，Q/tests.log。核对路由、编码、七条专用查询、交集计数与排序分页、旧别名及权限回归。未穷举全部角色和方法的浏览器组合。
3. AC3 部分通过。frontend-javascript 载入 .env.example，代理指向 43993，pnpm --config.verify-deps-before-run=false build --outDir "$Q/dist" 成功，有块大小提示。QA2 后端 create_app(testing=True) + uvicorn 43993，Vite 43994。node "$Q/examples.mjs" 和 node "$Q/browser.mjs" 使用改端口的交接探针，Swagger 5.17.14 静态资源在浏览器内本地替代，主动拦截 favicon。11 个组、43 个唯一操作 ID、18 个公共操作与发布路径一致。首次统计遇无 tags 的其他路由，改为缺省空数组后复核。三份默认 POST 原样匿名提交各 200，维保项 18 已预置，停机无自定义字段，F-QA1-001 关闭。按线匿名 GET 200，分页示例 1/20/1，停机 completed、时间 +08:00，F-QA1-002 原停机场景通过，扩展检查见 F-QA2-001。三页英文新增、详情、任务号筛选重置与编辑清空、公共回读、旧停机状态、中文标签和类型、普通用户配置 403 通过。见 Q/{api,ui,examples,browser,build}.log 和 runtime.json。
4. AC4 核对批准、返工记录和工作树。shasum -a 256 的候选补丁为 9575a932ed2eeb3e7eeccaf7a4b9d482ad1c75966f2fee1a5770e12306771e1b，git apply --check 通过。D/check.py 去除写文件语句后核验增量链接、空白并断言重建的 23 项 base/candidate 摘要和补丁分别等于 sha.json 与 candidate.patch。正式源码未整合，目标环境不可使用此次功能。未操作常驻库、002、QA1 库或部署。

### QA2 资源

Chrome 和 43993/43994 服务已停止，lsof 无监听。Q 下探针、快照、日志、缓存、构建结果及 arch_maint004_qa2 测试数据保留供复核，库已非空，禁止原样重复初始化。D 下隔离候选及 QA1 所列 004 专属 Docker 资源由协调者在整合、验收和证据持久化后定向回收。

## QA3 独立复验 · ARCH-MAINT-004 r1 · 2026-12-16

Status: qa_passed

本轮仅追加，页首 qa_failed 保留为历史。最新结论适用于 QA2 返工后隔离候选，补丁 SHA256 为 `d6c3935a1740d129fde4b64e48b2aabad277ceb081706be759903c70b414f5b2`。fresh context 复核 [规格](spec.md) 和 [交接](tasks.md)，无未关闭 QA 阻塞。交 Human Owner 决定后续授权及最终验收。正式树未整合，目标环境尚不能手测新功能。常驻 dev 备份、迁移、只读回查须另行确认，切换前复核基线，整合后核对候选摘要与入口。未操作常驻服务或库、002、QA1/QA2 库或部署。

D 为仓根 .local/ARCH-MAINT-004，Q 为 D/qa3。macOS arm64、Python 3.13、Node 22.19.0、Chrome、MySQL 8.4.6。以下最终命令均退出 0，另列初次失败及限制。

1. AC1 通过。在 D/src/platform-world/backend-python 载入 D/env.sh 后强制 MYSQL_DATABASE=arch_maint004_qa3，sed 替换 D/setup.py 和 D/report.py 中库名后分别管道给 .venv/bin/python -。首次沙箱阻止回环连接，获准后核验 127.0.0.1:55410、UUID 9c0038aa-f900-11f1-bf07-26467598461f、空库和 480 分钟偏移。模拟旧停机、保养、10 项类型及故障字段配置，故障表初始为空。b3a950e71c24 → a14c802e71b5 → b3a950e71c24 → a14c802e71b5，三次原值、新列空值和索引断言均通过，同日旧报表 30 分钟。核对冲突预检位于 DDL 前。
2. AC2 通过。后端 .env.example、TESTING=True、MYSQL_PORT=1，执行 `uv run --no-sync --locked --offline python -m pytest -q tests/test_maintenance_records.py tests/test_auxiliary_business.py -p no:cacheprovider`，27 passed，Q/tests.log。核对七条路径、数字编码、大小写及非法值、近似值、重复新增、时间端点、过滤交集、排序分页与空页、旧请求、字段可见性和角色授权。新旧私有路径共用处理器，旧公共保养仅挂载原三操作。角色与各方法组合未逐一用浏览器穷举。
3. AC3 通过。前端 .env.example 代理指向 44013，`pnpm --config.verify-deps-before-run=false build --outDir "$Q/dist"` 通过，有块大小提示。QA3 后端 create_app(testing=True) + uvicorn 44013，Vite 44014。初次 curl 早于服务就绪退出 7，改为等待就绪。复用 QA2 探针改端口，node Q/examples.mjs 和仓根 node Q/browser.mjs 通过，后者初次从前端目录运行因合同相对路径错误退出 1。Chrome 实查三页英文新增、列表详情、任务号筛选重置、编辑清空及公共回读，旧停机状态、中文标签及类型、普通用户配置 403 和正式请求路径。见 Q/{build,api,api2,ui2,examples,browser}.log。
4. F-QA1-001、F-QA1-002、F-QA2-001 均关闭。Swagger 5.17.14 静态资源由浏览器本地拦截提供，阻止外部 favicon。11 组、43 个维保操作 ID 唯一，运行时 15 个公开路径 18 个操作与发布路径完全一致。匿名按线 GET 和三份默认请求原样 POST 均 200，预置维保项 18，停机无自定义配置。18 个 UI 响应示例逐个与运行时一致。执行 `python3 "$D/qa2/required.py" "$Q/runtime.json" "$D/src/contracts/published/http-api/maintenance-records-v1/openapi.json"` 无缺键。独立遍历五条故障 GET 示例，均为 resolved 且 recoveredAt 为 2026-11-30T10:10:00+08:00，回归测试核验时间顺序与输出模型。
5. AC4 通过。核对批准、串行交接、正式工作树既有修改与隔离差异。shasum -a 256、git apply --check 通过。去除 D/check.py 写文件语句后核对增量链接和空白，断言重建 23 项 base/candidate 摘要和补丁分别等于 sha.json 及 candidate.patch，验证前后均一致。

### QA3 资源

Chrome 及 QA3 两服务已停止，lsof 检查 44013/44014 无监听。Q 的探针、日志、快照、构建产物、缓存与 arch_maint004_qa3 数据保留供复核，已非空，勿重复初始化。D 下隔离候选及 QA1 所列 004 Docker 资源由协调者在整合、验收和证据持久化后定向回收。

## Human Owner 最终验收 · 2026-12-18 · 本机 dev

Human Owner 在主会话明确终验 ARCH-MAINT-004 r1，接受三类台账的业务编码、页面、私有与公共接口路径及 Swagger 分组和示例。QA1、QA2 的失败和返工保留，QA3 结论为 `qa_passed`。[采用记录](tasks.md)确认 23 个文件整合时与 QA3 候选一致，本机 dev 已迁移至 `a14c802e71b5` 并完成回查。

用户确认网页手测，主会话在本机 dev 核对公共 API。停机 #3 的 ID、产线和任务号回查一致，同一任务号三条记录分页为 2、1、0 条。后续 005、006 已整合，另经授权各执行一次公共 POST 新增故障 #3 和保养 #2，按 ID、设备、产线、任务号、组合条件及分页回查通过，网页回显相符，原记录保留。

004 的 18 个公共操作与 7 条业务编码专用查询是当时的验证范围。保养按设备查询等后续增量按 005、006 分别验收。Owner 明确由 006 取代旧维保项兼容要求，后续第三方接入和发布时须说明破坏性变更。

Owner 接受[006 验证记录](../ARCH-MAINT-006-retire-legacy-maintenance-items/checklist.md)所列三项基线失败作为非阻塞遗留，包括班次与缺陷 Swagger 标签、`/energy/current` 返回码和停机权限断言。ARCH-BE-015、SMA 或第三方实际联调、上线另行处理。

主会话已核实专属 Docker 容器、卷及网络均已清退，回收了隔离副本、缓存等临时资源，并将必要的差异文件及日志另存到 `.local/ARCH-MAINT-004/closeout-evidence.tar.gz`，校验通过。保留该归档、迁移备份 `.local/ARCH-MAINT-004/backups/20261216-114830/`、恢复材料和 QA 证据，后续处置另批。Verification 仅登记主会话执行及核实的结果，未重跑 QA。
