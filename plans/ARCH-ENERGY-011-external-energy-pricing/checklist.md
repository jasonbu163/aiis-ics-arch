Task ID: ARCH-ENERGY-011
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Handoff: Human Owner 已终验通过 ARCH-ENERGY-011 r1。

# 首轮独立验证 · 2026-12-02

基线 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。fresh context 在 macOS arm64 用 `git archive HEAD` 新建候选并 `git apply --whitespace=error`。正式树仅执行 `git apply --check --whitespace=error`。标识与交接逐项相符，正式树 16 个前像（含缺失）和归档重放后 16 个后像均与清单一致。

| 文件 | SHA-256 |
| --- | --- |
| spec.md | cbaa584356bac6335c85ec9390acdc2a72cf6e1094a1064634b3a17df7ed66ee |
| tasks.md | 6c6b13cb2c84107e4ab9b2322cf63a9aed7a44d9c6d9eb31a2df900bcd35e954 |
| candidate-r1.patch | a45686c77bf012dc9e29385d951bc06bc8aa400c6034ca7a5191d20710e49b19 |
| candidate-r1.sha256.json | fc41028f60ac55bdecec75f5736554bcbe604ee8cce968673184a7ee9125c84e |

## AC03 失败，退回 Development

匿名 `POST /api/v1/integration/energy/pricing/hours`，Content-Type 为 application/json。向独立绑定的真实 HTTP 服务发送如下正文。

```json
{"observedAt":"2026-11-30T09:05:00+08:99","items":{"electric":{"price":0.85}}}
```

预期 HTTP 422，无写入。实际 HTTP 200、code 200、timestamp 1796178397096。写入 electric 0.85，hourStart 为 `2026-11-30T07:00:00+08:00`，observedAt 为 `2026-11-30T07:26:00+08:00`，updatedAt 为 `2026-12-02T10:26:37.093285+08:00`，operator 为 integration。分钟 99 的非法偏移经共享 PriceInput.validate_observed_at 的正则和 datetime.fromisoformat 被归一化，传入真实事务。Development 须令非法偏移在写入前返回 422，覆盖正负偏移分钟的边界并回归合法偏移，随后交独立 Verification。共享 schema 如需超出现有 allowlist，按规格修订流程处理。

## AC01–05 证据

- AC01：已匿名提交三次并查询历史。私有页面持合成管理员 JWT，刷新私有现价请求 HTTP 200。运行时与发布快照对照、既有读写和配置权限由下述聚焦回归覆盖。
- AC02：首包水价 3.60 和电价 0.78 的 observedAt 均为 09:05，updatedAt 均为 10:26:37.064492；第二包只返回 electric 0.82，09:25，updatedAt 10:26:37.074222；第三包 electric 0.85，10:10，updatedAt 10:26:37.080327。记录日 2026-11-30，保存日 2026-12-02，均为 +08:00。匿名历史共两小时，10:00 行只有 electric；09:00 行水价原价、保存时间、逐项备注「水价首录」和操作者 integration 保留。
- AC03：上述非法偏移验收失败。混合提交缺失/停用键后两个 GET 及持久表的回滚、备注省略/清除和无效日期由下述 MySQL / API 回归覆盖。
- AC04：在三包之后另写氢价 0，保留无价格的氩气。页面真实 DOM 两次均显示「工业用水 / 3.6 / 2026-11-30 09:05:00 / 水价首录」「电能单价 / 0.85 / CNY/kWh / 2026-11-30 10:10:00」「氢气单价 / 0 / CNY/Nm³ / 2026-11-30 09:05:00」「氩气单价 / — / CNY/Nm³ / —」。空单位的水价卡未渲染单位。日期边界、分页、范围内停用列与稀疏行见 MySQL 回归。
- AC05：MySQL 8.4.6、UUID a286dce1-edf7-11f1-a62c-a2a430db30b8、+08:00、回环 52669。复用 target 夹具的随机 schema 和 UUID 确认，Uvicorn 监听 52877，用真实应用路由、数据库测试依赖与合成 JWT，关闭 lifespan。前端锁定依赖复制至候选，执行 pnpm exec vite，回环 48761，VITE_PROXY_TARGET 指向 52877。临时 profile 运行 Chrome/Playwright，在 /auxiliary/price 初次进入及点击刷新后查询 article.price-editor-item，观察结果如上。快照及三个示例均可解析，发布合同两种语言各 7 个本地链接目标存在。目标 dev 尚未采用或启用该候选。未连接目标数据库及服务。

| 隔离候选 backend 下的命令 | 独立结果 |
| --- | --- |
| `uv --no-cache run --offline --no-sync python -m pytest -q -m no_db tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled and not retired_realtime'` | 退出 0，49 passed、3 个范围外用例 deselected，107.93 秒 |
| `uv --no-cache run --offline --no-sync python -m pytest -q tests_mysql/test_energy_pricing_mysql.py --basetemp=/private/tmp/energy011-qa.oLLrkJ/mysql-tests` | 退出 0，6 passed，136.38 秒 |
| Chrome/Playwright 读取卡片，刷新并等待私有 GET HTTP 200 | 退出 0，两次 DOM 结果一致 |

## 资源收尾

QA 专用 `arch-energy-011-r1-qa-o` 容器已停止并由 --rm 回收。临时 schema、tmpfs、Uvicorn、Vite、浏览器 profile 和归档 `/private/tmp/energy011-qa.oLLrkJ` 已回收。持久证据在本清单和任务候选文件中。无保留的临时资源。

## 第二轮独立复验 · 2026-12-02

**Verdict：qa_passed。** 本轮针对 r1 第一次返工。首轮非法偏移的 HTTP 200 和实际写入记录见上。当前候选实测同一请求返回 HTTP 422，未写入。交 Human Owner 最终验收。

| 交接文件 | 已核对的 SHA-256 |
| --- | --- |
| spec.md | cbaa584356bac6335c85ec9390acdc2a72cf6e1094a1064634b3a17df7ed66ee |
| tasks.md | 8c873d054ece0aa6874d2e956cb37513c14d61e94e1e34535325bbb672735a38 |
| candidate-r1-rework1.patch | 8280c2c66620f7eeba58a47f936b5ed801d6571cd7cc41c7e3a3e2bcc818c211 |
| candidate-r1-rework1.sha256.json | 43b277f1212babcbc973e7372d45d2c65365c593863f8122bf1ff16fb721fbdf |
| QA1 checklist 修改前 | 11b7738b4c56afd85670f1934f100f03784c65e5826e0e6910aed03e8165f7ef |

从精确基线 2b4c529bb2980e8a57655834ea8216c3fcda5173 分别归档并应用两个候选。正式树执行返工补丁的 git apply --check --whitespace=error，退出 0。两套 16 个后像和正式树 16 个前像与各自清单相符。逐路径比较确认仅外部 POST 所在 API 文件、两个测试文件和集成 OpenAPI 快照有差异。API 文件的差异限于新增校验子类、其导入和公开 POST 入参类型。私有路由和两个公开 GET 实现相同，前端源码逐文件相同。

**隔离环境。** macOS arm64，以仓库锁定的 backend/.venv 为只读依赖，使用 uv --no-cache run --offline --no-sync python -m pytest，在归档内从 env -i 和 .env.example 启动，覆盖数据库地址和凭据。首次收集缺少应用必填配置，以归档中的示例补齐后重跑。MySQL 8.4.6 专用 tmpfs 容器，127.0.0.1:54178，UUID 06dc19a1-edf9-11f1-93e7-86400442fdb8，时区 +08:00。target 夹具逐次确认 UUID、创建和销毁随机 schema。通过独立绑定回环 TCP 的 Uvicorn，沿用真实路由、临时数据库会话和合成用户，关闭 lifespan。

| 验收 | 本轮证据 |
| --- | --- |
| AC01 | 真实 HTTP 匿名 POST 和两个 GET 成功。读接口匿名 401、仅管理权限 403、读权限 200。私有录价匿名 401、只读 403、管理权限成功。项目创建仅管理权限 403、管理员成功。公开运行时及快照恰含两条 GET 和一条 POST，均为 Energy、Public —、security 空数组。私有快照匹配。 |
| AC02 | 真实 HTTP 三包按 09:05、09:25、10:10 依次写入。第二包只返回 electric 0.82；历史 09:00 行水价 3.60 的原备注、保存时间和操作人全部保留，10:00 行仅电价 0.85。两个公开 GET 与私有查询逐项一致。补录 08:10 后电价现价仍取 10:10。跨入口并发同小时写不同项目均可读。 |
| AC03 | 对 electric 0.85 实发 +08:60、+08:99、-08:60、-08:99 四次匿名 POST，各返回 422，错误位置 body.observedAt。每次比较 energy_price_hour_meta 和 energy_price_item_hours 的完整排序行、公开现价与当日历史行，均与请求前一致。合法边界以 2026-11-29T09:05:00 为输入，+23:59 返回 2026-11-28T17:06:00+08:00，-23:59 返回 2026-11-30T17:04:00+08:00，均 200。混合缺失／停用键回滚、两层备注省略和清除亦重新通过。其余输入及日期校验沿用首轮记录。 |
| AC04 | 新鲜 Chrome 实测进入和点击刷新后，两次 DOM 均显示电价 0.85、10:10，水价 3.6、09:05、水价首录且无单位，氢价 0、09:05，氩价与时间均为 —。日期均为 2026-11-30，显示精度到秒。刷新触发私有现价 GET 200。实际 HTTP 同时覆盖自然日切换、分页、停用历史列、空页和稀疏值。 |
| AC05 | 归档中以 uv 执行下列三组测试。快照及三个合成包均可解析。双语合同各 7 个链接目标均存在，规格链接以已核对的正式任务规格解析。 |

| pytest 参数与实际入口 | 结果 |
| --- | --- |
| tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'offset or published_pricing_openapi or energy_swagger or public_energy_pricing_openapi' | 退出 0，12 passed、49 deselected，40.16 秒 |
| tests_mysql/_qa2_tcp.py -k public_pricing（临时取候选聚焦用例，经 Uvicorn 54358 发送 HTTP 并增加两个合法极限断言） | 退出 0，1 passed、5 deselected，27.36 秒 |
| tests_mysql/_qa2_cards.py -k public_pricing（三包后另录氢价零，真实 Chrome/Playwright 经 Vite 55147 → Uvicorn 54469，在 /auxiliary/price 两次断言四张卡片） | 退出 0，1 passed、5 deselected，21.38 秒 |

两次 TCP 测试各有两条现有 WebSocket 依赖弃用警告。正式树实现仍待整合，目标 dev 尚未采用。正式配置、数据库 3307、服务 8000/5190 和 SMA 均未接入，部署与最终验收由 Human Owner 决定。

**资源收尾。** 已停止并自动移除 arch-energy011-qa2-v47，回收 tmpfs、合成 schema、两个 Uvicorn、Vite、Chrome 临时 profile。lsof 核查上述四个专用端口均无监听。QA 专用归档 /private/tmp/energy011-qa2.247inZ（两次候选、夹具、前端依赖副本和日志）已回收。无保留的临时资源。

## QA3 · ARCH-ENERGY-011 r1 · 当前 PW Python 布局

**qa_passed**，交 Human Owner 最终验收。2026-12-10 在 macOS arm64 从基线 `66c8c5e7fbac7d10f4aa136b0305e6522b32af66` 独立归档重放。补丁 SHA-256 `61d4aa9aca62d9aeccb697d97e13dd067a1d4441aaba466c7a484462da5c89bd`，清单 `818799e650d74d25cd9c9e121a8d3333d0cb6ee82047eafb918c082a376ec468`，规格 `cbaa584356bac6335c85ec9390acdc2a72cf6e1094a1064634b3a17df7ed66ee`，Development 交接 `5157a5c1595d391185291ada64fc5439564c669dfabed7e7796e06c1fcf15053`，追加前 checklist `0d2d9c79f3212d5f6d1fa58b7d66ebfb99643684a30a4acb71d1f2fa6b4c08c9`。

| 验收 | 独立结果 |
| --- | --- |
| AC01 | 公开三操作经回环 HTTP 匿名读写；私有读取分别返回匿名 401、仅管理 403、读权限 200，私有录价匿名 401、只读 403、管理成功。新增项目仅管理 403、管理员成功。运行时 Swagger 通过聚焦测试。 |
| AC02 | 实发 09:05、09:25 和 10:10 三包，09:25 响应仅电价 0.82，历史 09 时水价 3.60 的原备注、时间、操作人均保留。10 时只有电价 0.85。私有与公开读取一致，补录较早小时保持现价，跨入口并发分项写入均保留。 |
| AC03 | 对四个非法分钟偏移（含 +08:99）、混合未知或停用项目逐次实发，均返回 422。请求前后两个 GET 以及两张小时表完整排序行均相同。备注省略、清空通过。其余非法输入沿用 QA2 和已交接的 API 测试证据。 |
| AC04 | 专用 Vite 53883 代理到回环 Uvicorn，Chrome 进入现行 PW JS 的 /auxiliary/price 后点击刷新，私有现价 GET 200。两次 DOM 均显示电价 0.85／10:10:00、水价 3.6／09:05:00／水价首录（水价无单位）、氢价 0／09:05:00、氩价与时间均为 —，日期 2026-11-30。HTTP 自然日、分页、稀疏行和停用列通过。 |
| AC05 | git archive 和 patch -p1 重放前后各 16 个 SHA-256 全部匹配。正式树 git apply --check --whitespace=error-all 退出 0。两个运行时文件、OpenAPI、三个 JSON 示例、双语合同及 MySQL 测试与 QA2 后像逐字节相同。两种语言各 7 个链接目标存在。 |

独立运行 Python 3.13.3 和当前后端虚拟环境。pytest 聚焦 `tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'offset or published_pricing_openapi or energy_swagger or public_energy_pricing_openapi'` 得 12 passed、49 deselected，41.67 秒。临时 `tests_mysql/_verify_tcp.py -k public_pricing` 用 Uvicorn 真实绑定随机 loopback 端口替换 ASGITransport，数据库依赖指向专属随机 schema，关闭 lifespan。TCP 检查 1 passed、5 deselected，27.21 秒。浏览器夹具首次运行退出 1，调整 Node 路径、显式等待 Vite 就绪后重跑退出 0，1 passed、5 deselected，17.28 秒。两次通过的网络用例各有两条 WebSocket 依赖弃用警告。

MySQL 8.4.6，UUID 92c16d10-f45e-11f1-9dae-c2e7b4616b7f，+08:00，127.0.0.1:53557。QA 后核查合成 schema 数量为零，专属容器 cdf8f5f13353 已自动删除。回收 tmpfs、Uvicorn、Vite、Chrome 和 .local/ARCH-ENERGY-011/qa-pw/。仅使用归档内合成配置，本轮未整合正式实现、重启正式服务或向目标推送。无保留的 QA 临时资源。

## Human Owner 最终验收 · 2026-12-11

Human Owner 于上海时间 2026-12-11 明确决定：“验收通过 ARCH-ENERGY-011 r1，帮我登记终验并同步任务台账。”

验收对象为 QA3 通过的 PW Python 候选。2026-12-10 整合后，正式工作树 16 个文件后像全部匹配。[正式源码整合记录](tasks.md#本机-dev-源码整合--2026-12-10)

- Human Owner 自行重启本机 dev 后，Swagger 截图显示三项公开价格操作。协调者读取 8000 端口 OpenAPI，三项操作的 security 均为空数组。
- Human Owner 手动提交两次，两次均省略 `observedAt`。首包电价 0.78，次包电价 0.90、水价 6.60，水价逐项备注为“水价首录”。
- 协调者读取公开现价和当日历史均返回 HTTP 200。历史查询 `date=2026-12-11&pageSize=24` 返回一条 10:00 小时记录，只有电价和水价。两项现价与历史一致，记录时间均为 `2026-12-11T10:29:25.058485+08:00`。
- Human Owner 的刷新截图显示电价 0.9、水价 6.6，两张卡片均显示 2026-12-11 10:29:25，水价备注为“水价首录”，历史表中有一条 10:00 记录。

本次登记依据为 Human Owner 的决定、截图及协调者的本机 dev 读取记录。无临时资源。
