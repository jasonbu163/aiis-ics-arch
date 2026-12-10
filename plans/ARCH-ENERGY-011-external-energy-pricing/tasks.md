Task ID: ARCH-ENERGY-011
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: fresh-context Verification 复核持久候选补丁、隔离 MySQL 与实际 Web 卡片

# 能耗单价外部接口 · Development r1

## 获批范围与候选

以 [2026-12-02 Human Owner 精确批准](spec.md#6-采用与审批)的 r1 实施。带批准记录的规格 SHA-256 为 `cbaa584356bac6335c85ec9390acdc2a72cf6e1094a1064634b3a17df7ed66ee`。隔离候选从正式基线 `2b4c529bb2980e8a57655834ea8216c3fcda5173` 的 `git archive` 创建。读取了根项目契约、邻近模块说明、Development 角色与任务规格，按 `backend-arch` 和 `code-document-indexer` 实施。

| 候选证据 | SHA-256 |
| --- | --- |
| [candidate-r1.patch](candidate-r1.patch) | `a45686c77bf012dc9e29385d951bc06bc8aa400c6034ca7a5191d20710e49b19` |
| [candidate-r1.sha256.json](candidate-r1.sha256.json) | `fc41028f60ac55bdecec75f5736554bcbe604ee8cce968673184a7ee9125c84e` |

清单列出全部 16 个文件的前像与后像。新增文件以前像 `null` 表示，已核对正式树路径不存在。现有文件的正式树前像与基线逐字节相同。正式树 `git apply --check --whitespace=error` 和隔离候选 `git apply --reverse --check --whitespace=error` 均退出 0。另以基线前像独立重放补丁，核对全部 16 个后像 SHA-256，退出 0。

## 实施文件

| 候选范围 | 实际改动 |
| --- | --- |
| `backend/app/energy/api/energy_pricing.py`、`backend/app/energy/api/routes.py` | 在现有 Energy 注册入口挂载专用集成 router。新增 `POST /api/v1/integration/energy/pricing/hours`、`GET /api/v1/integration/energy/pricing/current`、`GET /api/v1/integration/energy/pricing/hours`。复用精确数字解析、时间和日期校验、响应模型与异步单价事务。外部写入固定使用 `integration`，沿用 `energy_pricing.save` 事件。三条操作标记 `Public —` 并显式写入 OpenAPI `security: []`。 |
| `backend/tests/test_energy_price_api.py`、`backend/tests/test_openapi_router_tags.py`、`backend/tests_mysql/test_energy_pricing_mysql.py` | 覆盖输入、认证、运行时与快照比对，以及真实 MySQL 的跨入口读写、同小时并发、空价和历史边界。 |
| `contracts/published/http-api/energy-pricing-integration-v1/` | 新增中英文 README、运行时三操作及传递引用 schema 的 OpenAPI 快照，以及三份合成写入正文。 |
| `CODE_INDEX.md`、`contracts/README.md`、`contracts/README.zh-CN.md`、`backend/app/energy/README.md`、`backend/app/energy/README.zh-CN.md` | 补充合同索引、共享存储及可信内网边界。 |

Web 继续按既有读、写和管理员依赖访问原有价格路由。三个公开操作沿用原有单价表和事务。本候选无迁移及前端源码改动。

## DEV self-check

运行位置为正式基线的隔离归档 `backend/`。使用 macOS arm64 上仓库锁定的正式 `backend/.venv` 作为只读依赖来源，Python 3.13.3、uv 0.7.8、FastAPI 0.135.1、SQLAlchemy 2.0.48、pytest 9.0.2。先尝试新建离线 venv。安装命令对宿主 uv cache 的锁文件访问被 sandbox 拒绝（退出 2），随后使用仓库已有锁定环境，`--offline --no-sync` 执行。正式 `.env` 和锁文件保持原样。

测试进程从 `env -i` 注入临时应用设置、`PYTHONPATH` 为归档路径、`PYTHONDONTWRITEBYTECODE=1`、`UV_PROJECT_ENVIRONMENT` 指向上述 venv。测试 DB 参数限定到回环地址和合成凭据。Docker socket 在普通 sandbox 被拒绝（退出 1），自动审查放行专用镜像读取、容器启动、核对及对应隔离测试命令。使用本机 `mysql:8.4.6`，容器 `arch-energy-011-r1-dev-mysql`，`--pull never --rm`，`/var/lib/mysql` 为 tmpfs，随机绑定 `127.0.0.1:50713`。读取 `SELECT VERSION(), @@server_uuid, @@global.time_zone` 和 `@@transaction_isolation`，确认 8.4.6、UUID `6ec06d64-edf6-11f1-b25d-ee878ec09560`、`+08:00`、`REPEATABLE-READ`。复用现有 `target` 夹具，经 `OBS010_TEST_PORT`、`OBS010_TEST_UUID`、`OBS010_TEST_PASSWORD`、`OBS010_TEST_ACK=ARCH-OBS-010-r1:127.0.0.1:<port>:<uuid>` 确认专用实例。每个测试创建独立随机 schema。已有 Alembic 操作仅在这些合成 schema 执行。

| 命令（隔离归档） | 结果 |
| --- | --- |
| `uv --no-cache run --offline --no-sync python -m pytest -q -m no_db --tb=short tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled and not retired_realtime'` | 退出 0，49 passed、3 deselected，104.06 s。三项排除分别为仓库全局标签、C2 和退役监控路由，均未计入 r1 聚焦自检。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short --basetemp=./pytest-price011 tests_mysql/test_energy_pricing_mysql.py -k public_pricing` | 退出 0，1 passed、5 deselected，14.80 s。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short --basetemp=./pytest-price011-all tests_mysql/test_energy_pricing_mysql.py` | 退出 0，6 passed，128.18 s。 |
| 隔离候选 `git diff --check`；Python `compile` 核对改动源码，`json.loads` 核对发布快照和请求示例，逐条核对新增 Markdown 本地链接 | 退出 0，5 个 Python 文件编译、4 个 JSON 文件解析、19 个链接存在。 |
| 正式树 `git apply --check --whitespace=error plans/ARCH-ENERGY-011-external-energy-pricing/candidate-r1.patch` | 退出 0。 |

真实 MySQL 的 HTTP 断言经 FastAPI ASGI 测试入口运行。09:05 电价 0.78、水价 3.60；09:25 仅返回写入的电价 0.82，同小时水价记录时间、保存时间、备注、操作人完整保留；10:10 电价 0.85，10:00 小时行没有水价键。两个价格的公开现价和有权限的 Web API 现价一致，分别来自 10:10 和 09:05。补录旧小时后，现价保留 10:10 的电价。跨入口同小时并发提交电价与氢气价，两项均进入同一小时行。启用无记录项目的逐值字段为 null，电价为 0 时照常返回，数据库 NULL 单位返回空字符串。

混合提交正常项目及大小写不符的键、已停用键时，返回两个对应业务错误键和 HTTP 422，两个 GET 和两张小时表逐行核对均保持原值。分别核对两层备注省略保留、null 和空字符串主动清除。历史分界验证 UTC 15:59:59.123456 和 16:00:00 分别归入上海前日 23:00 和翌日 00:00。查询分页外的停用项目仍出现在相应日期的列，空页仍保留列，省略日期可取得跨日记录。公开 GET 和 POST 均以无认证请求验证，Web 读写分别验证 401、403 和获授权成功，项目配置保留管理员检查。

## Developer handoff

- 交付身份为 `ARCH-ENERGY-011 r1`、上述正式基线、候选补丁和逐路径摘要。隔离候选已可从持久补丁重建，正式交付工作树的实现面尚未整合，无提交。正式任务目录保存批准规格和 Development 证据。
- fresh-context Verification 从基线另建归档并应用补丁，核对摘要和实际 HTTP。用现有锁定前端及其真实价格页连接 QA 专用 API，核对进入页面和刷新后的电价、水价各自的记录时间，以及零价与空价。Development 已确认价格页使用 Web 现价 API 的各项 `observedAt`，并在进入或刷新时重新取值；实际浏览器验证由独立 Verification 完成。
- 目标 dev 的 `3307`、`8000/5190`、正式 `.env`、SMA 实际接入和部署均未操作。当前目标 dev 尚不可使用此次新增入口。启用风险是取得可信内网访问权的调用方可改写相同项目小时，采用前须按规格核对部署隔离和发送方窗口。正式工作树应用、目标联调及采用等待另行批准。

## 临时资源收尾

已停止并自动删除 `arch-energy-011-r1-dev-mysql`。专用回环监听、tmpfs 数据及各测试随机 schema 已回收。已回收隔离归档 `/private/tmp/arch-energy-011-r1-dev.tcvvrw`、其本地 Git 索引、测试配置与产物，以及重放补丁用的临时目录。持久补丁和摘要保留在本任务 bundle，供独立 Verification 和获批后的正式采用。无保留的临时资源。

## r1 第一次返工 · 2026-12-02

[QA1 AC03](checklist.md#ac03-失败退回-development) 的真实 HTTP 请求 `2026-11-30T09:05:00+08:99` 被 `datetime.fromisoformat` 归一化并写入。保留首轮候选和独立验证记录。此次以同一已批准 r1、同一基线返工。实现面上的唯一修正是外部 POST 的请求子类在共享解析前拒绝符号偏移的分钟 60–99。其他输入仍复用现有请求模型及校验，外部 POST 仍调用同一事务。Web 请求模型及发布快照保持原样。

| 返工候选证据 | SHA-256 |
| --- | --- |
| [candidate-r1-rework1.patch](candidate-r1-rework1.patch) | `8280c2c66620f7eeba58a47f936b5ed801d6571cd7cc41c7e3a3e2bcc818c211` |
| [candidate-r1-rework1.sha256.json](candidate-r1-rework1.sha256.json) | `43b277f1212babcbc973e7372d45d2c65365c593863f8122bf1ff16fb721fbdf` |

完整补丁仍从 `2b4c529bb2980e8a57655834ea8216c3fcda5173` 独立重放，包含原 16 个路径。与首轮候选相比，后像仅四处变化。

| 后像路径 | 本轮变化 |
| --- | --- |
| `backend/app/energy/api/energy_pricing.py` | 增加集成专用请求子类，拦截非法分钟后调用原校验。 |
| `backend/tests/test_energy_price_api.py` | 新增正负号和分钟边界的失败及成功请求核对。 |
| `backend/tests_mysql/test_energy_pricing_mysql.py` | 新增四个匿名 HTTP 422、两张小时表逐行不变、两个公开 GET 保持原值的断言。 |
| `contracts/published/http-api/energy-pricing-integration-v1/openapi.json` | 从运行时重生成。比较确认只改变公开 POST 的请求组件名称及其引用，字段、响应及认证声明保持一致。 |

### 返工自检

隔离归档使用首轮同一 uv 锁定环境，经 `env -i` 注入合成应用设置。MySQL 专用容器 `arch-energy-011-r1-dev-rework1-mysql`，自动审查放行，`--rm`、tmpfs，随机绑定 `127.0.0.1:53424`。核对版本 8.4.6、UUID `49dbec02-edf8-11f1-8a08-aa9d3e238265`、`+08:00`、`REPEATABLE-READ`。沿用现有 `OBS010_TEST_*` 守卫和随机 schema。

| 命令（隔离归档 backend） | 结果 |
| --- | --- |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short tests/test_energy_price_api.py -k rejects_invalid_offset`（修复前） | 退出 1，四例均进入写服务，随后在 mock 响应校验报错，表明输入未在边界拦截。QA1 独立记录保留实际 HTTP 200 和写入证据。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short tests/test_energy_price_api.py -k offset`（修复后） | 退出 0，9 passed、46 deselected，21.91 s。拒绝 `+08:60`、`+08:99`、`-08:60`、`-08:99`，逐项核对合法 `+23:59`、`-23:59`、`+08:00`、`-08:00` 和 `Z` 的上海归桶。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short --basetemp=./pytest-rework1-mysql tests_mysql/test_energy_pricing_mysql.py -k public_pricing` | 退出 0，1 passed、5 deselected，17.67 s。真实 MySQL 中四个 422 请求的两个 GET 和两张表均保持原值。 |
| `uv --no-cache run --offline --no-sync python -m pytest -qs --tb=short --basetemp=./pytest-rework1-live tests_mysql/_rework1_http.py` | 临时复制上述聚焦用例，仅替换 HTTP transport，绑定隔离 Uvicorn `127.0.0.1:53563` 并执行相同断言。退出 0，1 passed，17.00 s，2 个已有 Uvicorn/WebSocket 依赖弃用警告。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q -m no_db --tb=short tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled and not retired_realtime'` | 退出 0，58 passed、3 deselected，175.10 s。覆盖 Web 权限路由合同、私有快照和再生成的集成快照。 |
| 隔离 `git diff --check`、Python `compile`（5 文件）、JSON 解析（4 文件）、正式树 `git apply --check --whitespace=error`、候选逆向检查、基线独立重放 | 退出 0。首轮与此次候选的全部 16 个前像和后像按各自清单匹配。 |

### Developer handoff · rework1

交 fresh-context Verification。待复验重点为实际匿名 HTTP 及持久层不变，合法偏移边界、Web 权限和两套 OpenAPI 快照。首轮通过的浏览器卡片及其他断言见 [QA1 事实记录](checklist.md)，前端文件字节与首轮一致，Web 路由和两个外部 GET 的实现与首轮一致。正式实现面尚未应用补丁，目标 dev 尚未采用。正式 `.env`、3307、8000/5190、SMA 及部署均未操作。采用阶段仍须确认可信内网隔离。

已回收专用 MySQL 容器、回环端口 53424、tmpfs 和合成 schema，已确认 Uvicorn 53563 监听停止。已回收候选归档 `/private/tmp/arch-energy-011-r1-rework1.Hl4IUO`、测试日志、临时 HTTP 夹具、本地 Git 索引和独立重放目录。保留首轮和返工补丁及摘要作为持久证据。无保留的临时资源。

## PW Python 路径适配 · 2026-12-10

Human Owner 同意在现有 PW Python 目录适配并隔离复验 `ARCH-ENERGY-011 r1`，沿用原接口和计价逻辑。当前基线为 `66c8c5e7fbac7d10f4aa136b0305e6522b32af66`，从该提交的 Git 归档实施。输入为 [QA2 复验记录](checklist.md#第二轮独立复验--2026-12-02)对应的 [r1 返工补丁](candidate-r1-rework1.patch)，SHA-256 `8280c2c66620f7eeba58a47f936b5ed801d6571cd7cc41c7e3a3e2bcc818c211`。历史规格中的 `backend/`、`frontend-js/` 分别对应现行 `platform-world/backend-python/`、`platform-world/frontend-javascript/`。

| 本轮证据 | SHA-256 |
| --- | --- |
| [批准的 spec.md](spec.md) | `cbaa584356bac6335c85ec9390acdc2a72cf6e1094a1064634b3a17df7ed66ee` |
| [candidate-r1-pw-python.patch](candidate-r1-pw-python.patch) | `61d4aa9aca62d9aeccb697d97e13dd067a1d4441aaba466c7a484462da5c89bd` |
| [candidate-r1-pw-python.sha256.json](candidate-r1-pw-python.sha256.json) | `818799e650d74d25cd9c9e121a8d3333d0cb6ee82047eafb918c082a376ec468` |

路径清单覆盖 16 个文件。逐项映射后，9 个后像与原候选逐字节一致。其中包括两份生产路由、MySQL 聚焦用例以及发布合同的双语正文、OpenAPI 和三个示例。双语 `contracts/README` 在现行前像上应用相同新增段落，并保留既有的 FFS 说明。

| 实际改动文件 | 适配内容 |
| --- | --- |
| `platform-world/backend-python/app/energy/api/energy_pricing.py`、`platform-world/backend-python/app/energy/api/routes.py` | 按原候选挂载三个可信内网接口，使用现有时间、金额、精确 JSON 解析和单价事务。原候选中的非法偏移分钟校验一并保留。 |
| `platform-world/backend-python/tests/test_energy_price_api.py`、`platform-world/backend-python/tests/test_openapi_router_tags.py`、`platform-world/backend-python/tests_mysql/test_energy_pricing_mysql.py` | 保留现行私有合同测试及 `repository_root()` 定位。新增的公开快照测试也使用该工具。MySQL 测试按原候选重放。 |
| `contracts/published/http-api/energy-pricing-integration-v1/` | 加入原候选的六个合同文件。 |
| `CODE_INDEX.md`、`contracts/README.md`、`contracts/README.zh-CN.md`、`platform-world/backend-python/app/energy/README.md`、`platform-world/backend-python/app/energy/README.zh-CN.md` | 在现行内容上加入双语合同链接与索引。Energy 模块 README 相对链接按 PW Python 深度调整。 |

单价的 schema、模型、应用服务和持久化逻辑沿用当前源码。补丁范围不含迁移、配置、前端源码或依赖锁文件。

### DEV self-check · PW Python

macOS arm64，Python 3.13.3、uv 0.7.8、FastAPI 0.135.1、SQLAlchemy 2.0.48、pytest 9.0.2。使用正式 `platform-world/backend-python/.venv` 的现有依赖，以 `--offline --no-sync` 复用。归档中 `uv.lock` 和 `pyproject.toml` 与正式源码逐字节相同。从 `env -i` 注入合成设置，候选配置仅取归档中的公开 `.env.example`。无库测试把 MySQL 地址限定为 `127.0.0.1:1`。MySQL 测试经专用实例端口和 UUID 守卫，使用各用例独占的随机 schema。

Docker context `desktop-linux`。普通 sandbox 读取 Docker socket 被拒绝（退出 1）后，自动审查放行只读镜像核对、专用容器及隔离测试。使用缓存镜像 `mysql:8.4.6`，镜像 ID `sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9`。容器名 `arch-energy-011-r1-pw-dev-mysql`，ID `ca41d860198f26e3b8d10df5302b7d8b033acbe7c1163abe056d3cb3c05b1e75`。使用默认 bridge 和 `--pull never --rm`，未创建数据卷或专用网络，`/var/lib/mysql` 只使用 tmpfs。端口为随机发布的 `127.0.0.1:51992`。实测 MySQL `8.4.6`、UUID `de9814c6-f45d-11f1-aac7-b2aa7ba9e1cf`、`+08:00`、`REPEATABLE-READ`。迁移夹具只操作该实例中的合成 schema。

| 自检命令 | 结果 |
| --- | --- |
| 正式源码树 `git apply --check --whitespace=error-all plans/ARCH-ENERGY-011-external-energy-pricing/candidate-r1-pw-python.patch` | 退出 0，全部 16 个前像与当前正式源码及基线一致。 |
| 独立归档 `git apply --whitespace=error-all`、`git apply --reverse --check --whitespace=error-all`，候选 `git diff --check` | 均退出 0，16 个重放后像与清单一致。5 个 Python 文件编译、4 个 JSON 文件解析、19 个新增 Markdown 链接校验通过。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q -m no_db --tb=short --basetemp=<任务目录>/no-db tests/test_energy_price_api.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled and not retired_realtime'` | 退出 0，58 passed、3 deselected，136.16 s。排除仓库全局标签、历史 C2 夹具与退役监控路由三个断言，沿用原候选的聚焦范围。 |
| `uv --no-cache run --offline --no-sync python -m pytest -q --tb=short --basetemp=<任务目录>/mysql tests_mysql/test_energy_pricing_mysql.py` | 退出 0，6 passed，140.89 s。使用 `OBS010_TEST_PORT`、`OBS010_TEST_UUID`、`OBS010_TEST_PASSWORD` 和 `OBS010_TEST_ACK=ARCH-OBS-010-r1:127.0.0.1:<port>:<uuid>` 的现有隔离夹具。 |

隔离 MySQL 用例经实际 FastAPI 路由的 ASGI 测试入口验证匿名三包、Web 权限、同小时跨入口并发、补录、稀疏历史和 Shanghai 自然日切换。电价现价为 10:10 的 0.85，水价现价为 09:05 的 3.60。09:25 写入仅更新电价，保留 09:05 水价及元数据。四种非法偏移分钟均返回 422，两个公开 GET 及两张小时表保持原值。实际 TCP 与现行 PW 页面浏览器回归交独立 Verification。

### Developer handoff · PW Python

本轮 `developer_handoff` 的唯一候选由上述基线、补丁、逐文件清单及批准规格固定。正式实现面仍待整合，无源码提交。请 fresh-context Verification 从该 SHA 新建隔离归档，重放 16 路径并核对前后像，独立验证 AC01–AC05。使用当前 `platform-world/frontend-javascript/` 的 `/auxiliary/price` 核对首次进入和刷新后的分项记录时间、零价与空价。QA2 是原目录候选的历史证据。

正式 dev 的 MySQL 3307、后端 8000、前端 5190、正式配置、SMA 和外部推送在本轮未操作。目标 dev 仍待正式采用。启用前按 r1 核对部署侧可信内网可达范围，具备访问权的调用方可改写指定项目小时。Human Owner 自行执行后端重启及手动推送数据。

### 临时资源收尾

测试夹具结束后核对专用 MySQL 中剩余的 `obs010_` 随机 schema 数量为 0。按容器 ID 停止后，`docker ps -a` 无匹配，`lsof` 确认 51992 无监听。专用 tmpfs 已随容器回收，默认 bridge 继续由 Docker 共享。已移除 `.local/ARCH-ENERGY-011/dev-pw-r1/` 内的开发与重放归档、临时环境和日志。本轮持久证据由当前任务记录、补丁和清单提供。无保留的 Development 临时资源。

## 本机 dev 源码整合 · 2026-12-10

Human Owner 授权将 [独立复验通过的 ARCH-ENERGY-011 r1 候选](checklist.md#qa3--arch-energy-011-r1--当前-pw-python-布局)应用到正式工作树，并自行重启后端及手动 POST。协调者于上海时间 2026-12-10 在当前正式工作树（HEAD `66c8c5e7fbac7d10f4aa136b0305e6522b32af66`）应用 [PW Python 适配补丁](candidate-r1-pw-python.patch)，SHA-256 `61d4aa9aca62d9aeccb697d97e13dd067a1d4441aaba466c7a484462da5c89bd`。改动已进入正式工作树，尚未提交。

- 应用前，`lsof -nP -iTCP:8000 -sTCP:LISTEN` 退出 1、无监听。补丁、清单及 QA3 对应摘要一致。清单中 16 个前像全部匹配。对该补丁执行 `git apply --check --whitespace=error-all` 和 `git apply --whitespace=error-all`，均退出 0。
- 应用后，16 个后像全部匹配 [逐路径清单](candidate-r1-pw-python.sha256.json)。使用 PW Python 的现有虚拟环境内存编译 5 个 Python 文件并解析 4 个 JSON 文件，均成功。补丁逆向检查 `git apply --reverse --check --whitespace=error-all` 与按补丁范围执行的 `git diff --check` 均退出 0。8000 再次确认无监听。
- 目标运行时等待 Human Owner 在 `platform-world/backend-python/` 用 `uv run run.py` 重启，随后核对运行时 OpenAPI 并手动提交。整合过程未操作运行进程、配置或数据库，也未发送业务请求。无临时资源。
