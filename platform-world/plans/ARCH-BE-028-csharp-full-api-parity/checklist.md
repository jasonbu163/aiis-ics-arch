Task ID: ARCH-BE-028
Revision: r5
Status: qa_failed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: QA1 退回 Development 修复 F01–F04，重新交接后另启 fresh-context QA，未终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW C# 全量 API 复刻与双前端隔离联调
Owner: Platform World

# 独立验证记录

依据 [r5 §11 及保留条款](spec.md) 和 [Development 交接](tasks.md)，仅对正式工作树候选验证。未获 Human Owner 最终验收，禁止真实库、设备、切换、部署和发布。

## 2026-12-23 上海时间 · 冻结与 §5 预登记

- 16:05–16:07，macOS arm64，git rev-parse HEAD 为 712482ea192763bcdd908fc472008bee47a55845，shasum -a 256 复核 spec 为 b84f47e9d9c54b89a6944c25bbed1ca333d06f83dfd60b96bd4c6bc334b02d49，tasks 为 f13b0e4837c389d3242661245d58bdd2d0685a4b7d75adc13752bb5335e5be47。Python hashlib 对正式工作树按 stage2/SHA256、formal-ref.sha256、performance/docs024/after.sha256 核对 187、1235、13 项零差异。022 原文及 240 行摘要符合 §2，逐行按 PW、方法、路径及 operationId 对照交接 CSV。git diff --check -- platform-world/backend-csharp 退出 0。
- Verification 专用私有根 `.local/ARCH-BE-028/qa/`。仅此轮独立副本、临时 HOME、凭据、缓存及进程。desktop-linux，不用 Compose。预登记 be028-qa、be028-qa-data、be028-qa-net，mysql:8.4.6 arm64 镜像 sha256:869218921e61d6c3c89820955d63cca42971f0e3e6c1e2792247bbd944ebc6e9。docker image inspect 首次沙箱 socket 拒绝，授权只读复核及专属名称筛选退出 0，无冲突。lsof 查 127.0.0.1 的 MySQL 3330、C# 18129、Python 18029、JS 5230、TS 5231 无监听。唯一数据库 be028_qa，独立限定来源 migrate、fixture、web、py 账号，FullApiVerification。仅在本轮空库允许 Python Alembic 正向执行，按冻结链的两次独立单步窗口核权。无旧环境复用。
- 16:07–16:09，docker network/volume create、docker run -d 与 inspect 退出 0。容器 e83454304870b3a9852c797e02737127ac858c0df48a920f78c734fb4b3ec6f3，VM PID 10173，网络 93a40d0e80965bda5398675965c8283bc62aa2a5fa814941d355f8fa129823d1，数据卷挂 /var/lib/mysql，QA 私有管理员文件仅只读挂 /run/qa-key。管理员只读核验首次自动审批超时，重试退出 0。实例 dedb4e5a-fea7-11f1-b835-4e94c651fd27，8.4.6，偏移 +08:00 与 28800 秒，STRICT_TRANS_TABLES，partial_revokes=0，root 仅 localhost，仅系统库且无业务连接。127.0.0.1:3330 对应 PID 2161 的 Docker 转发，首次握手 1130 证实来源 172.26.0.1 与专属网关相同。
- 迁移预登记。alembic heads 为 e4122104c101 单头，40 件 alembic/versions/*.py 路径排序逐件 shasum -a 256 再摘要 0e505d00145e09fe6d78198c417767d43889e36abb43dbe785933bdd5596d61b。仅在 be028_qa 新空库上由 be028_qa_migrate@172.26.0.1 按原链执行 DML、表列增删、索引、约束、触发器、种子与历史表退役。base → da6c32f8a701 → d8f2a4c6b915 → f68a51bd2390 → c716ab3d90ef → e4122104c101。仅第 2、4 段各自单步期间按 PM 澄清临时增 SELECT、SHOW VIEW、TRIGGER、EVENT，前后核验。禁止应用及夹具使用该授权。

## 构建及独立迁移

- QA 私有公开源码副本。uv sync --frozen --no-install-project（3.13.3）、三个工程 dotnet restore --configfile NuGet.Config --locked-mode -p:NuGetAudit=false、dotnet build -c Release --no-restore、API dotnet publish -c Release --no-restore 均退出 0，SDK 10.0.403，首次 TLS EOF 后客户端自行恢复。dotnet test tests/AIIS.Backend.Tests -c Release --no-build --no-restore --filter 'TestCategory!=MySQL' 退出 0，189 通过，无跳过。核过旧固定端口脚本未执行。Python unittest 首次 discovery 误以 tests 下 app 为源码，退出 1，改 top_level_dir='.' 后禁 socket.connect 运行 test_be028*.py 6 项通过，main.app.openapi、挂载和 022 清单按方法、路径、首 Tag、operationId 逐项相同，240 项、54 组、51 Integration，另有 45 条非公开路由含文档。
- pnpm 11.11.0 在线元数据下载中断，联网重试审批超时。复制本机公共 store 的 files 和 index.db 到本轮私有缓存。pnpm install --frozen-lockfile --offline --trust-lockfile --ignore-scripts 后首次 JS build 缺显式页面授权数组，退出 1。按原配置向子进程传两组空授权、关闭 mock 和演示、开启排班及单一代理，两版 pnpm build 含 TS 类型检查均退出 0，仅大 chunk 提示。
- 16:11，迁移账号实核精确来源、TLS、严格模式、上海时区、UUID、单库授权和全局 USAGE，Alembic command.upgrade 按上表五段退出 0。每段前后独立连接核表、DDL 摘要、计数、无业务连接及无应用数据，两个单步在 finally 撤权并核触发器和事件无额外变化、无全局残余、CURRENT_ROLE()=NONE。f68a51bd2390 为 78 表，含 3 条原链能源价格种子，最终 77 表。
- 首批权限预登记。结构复核后，PW229、232、234 用户身份与自然到期仅对两应用发 users、token_blacklist SELECT，夹具 users SELECT/INSERT 用于新合成身份，禁止退出写与其他写权。三账号仅限该库和 172.26.0.1，不授全局、DDL、转授、管理权限。PW233 撤销提交留待专测。
- 16:12，SQLAlchemy inspect、Alembic compare_metadata 与 MySQL 独立连接退出 0。76 模型表全在，列名双向一致，另有 alembic_version。66 组差异按首项计为 47 默认值、17 注释、2 可空性（maintenance_logs 与 stop_records.updated_at）。plan_dispatch_attempts.active_target_key 有计算默认值不可修改警告。迁移账号已锁。三身份复核授权、连接 UID、TLS，SELECT plan_main 各拒 1142，三角色各新建 1 人，随即撤夹具 INSERT。不把结构差异判成已获豁免。
- 16:14，QA 本机 publish 目录 dotnet AIIS.Backend.Api.dll PID 64419，冻结 Python main.app 与 uvicorn PID 64440，JS 单目标 Vite PID 64528。lsof 核工作目录和 18129、18029、5230 唯一回环监听。两端各自新票及 JS → C# 原版浏览器 16:14:30 启动自然过期观察。登录后 /auth/me 均 200，首次浏览器仅身份授权，落点 /plan/list 的字段与列表均 503，不计为计划功能通过。
- 16:18 只读扩测预登记。两应用限定来源在原用户与撤销 SELECT 上增 PW161–163 projects、project_tasks、project_milestones，PW215/216/220 sys_dicts、sys_dict_items，PW175/176 quality_spc_measurements 的 SELECT。为排除授权差异，不提供应用写入权限。只核上述读取和同处理器别名，异常按 HTTP、进程、SQL 区分，临时授权撤回后复核。

## 结论

**qa_failed**。F01 的有效输入同时出现 200 与 422，F02、F04 存在 4xx/5xx 和依赖异常分类差异，F03 还存在业务错误码、字段及原因丢失。未满足 §3.2、§8 及 §11.2、§11.4，退回 Development。仅为本候选独立验证结论，不授予最终验收。

## QA1 独立全量枚举、异常路径与历史证据

以下 HTTP 比较次序均为 Python 18029、C# 18129。QA 私有 .venv/bin/python、httpx.Client(trust_env=False)、Node 22 与本机 Chrome 非持久上下文，逐次先用 lsof 核唯一回环监听、PID 和 cwd，禁止外网代理。无有效业务写入重试，未读取旧环境。操作号对应 [022 r2 §4](../ARCH-BE-022-csharp-api-migration-inventory/spec.md#4-逐项清单) 的方法和路径。

- 运行 OpenAPI 两端 240/240，54 组，20 个 Integration 组共 51 项。方法、路径、首 Tag、operationId 零增减。180 项带 security、60 项不带，两端标记有无一致，不能据此推定身份条件相同。C# 两条 JSON 等同，发布启动日志 281 个端点。node tests/scripts/be028-openapi.cjs qa 64419（仓根指定 QA 副本脚本）退出 0，24 次文档及 6 次取消。Playwright 初次只见首 2 组、等待全部同时挂载又超时。改滚动累计 DOM 的 data-tag 与 operationId 后退出 0，/docs 的 54 组、240 项和 20 个 Integration 组逐项匹配，实际 Try it out GET /health 为 200。未用写入示例。
- 按 022 顺序对两端 180 个 security 操作逐一发送无票、无效 Bearer 两种请求，动态路径以 00000000-0000-4000-8000-000000000073 替换，POST/PUT/PATCH 用空对象。360 对中 358 对均 401，核状态、errorCode、字符串 detail 与挑战头，PW020 两对见 F03。另 60 项无 security 均无票，GET 不带参数，路径变量用 7777777，POST 仅一个左花括号，Content-Type application/json。25 对双 422、13 对双 503、2 对双 200、19 对 500/503、1 对 422/503。共覆盖 240 个操作的实际请求入口，**未覆盖 240 项完整业务**。补测 84 对校验输入、25 对补权读取、25 对分页边界。每轮次只读回查及 finally 撤增量授权核对成功。私有 log 下 protected.json、openprobe.json、validation.json、read-baseline.json、paging.json 的 SHA256 前 16 位依次 0ce198272d37ee9c、f9bd539027961ba4、965af63be965aeb7、ecad3ff9f9c995ea、576f44c0ef8b0b5d，命令退出 0 表示取证完成。
- 仅复核历史。独立 hashlib 对 stage0e、stage1、stage2 的 SHA256 与 output.sha256 还原逐文件摘要，222/78、192/77、187/77 全同。第一步删除 30、修改 8、无新增，第二步删除 5、修改 6、无新增。按序核 stage0e 在 G 缺陷重测后取代失败快照、PW041 的历史 503 与 r4 局部回滚、stage1 退出 008、stage2 退出 024、三个阶段 OpenAPI 并发记录。历史时间、K、PW041 及旧页的开发证据未作为 QA 实测，未重建中间版。正式 API DLL SHA256 为 4648904c94260f0d97fd451f0f850dfad5e8714c261d86af5e15526e76e67147，UTF-8 与 UTF-16LE 检索 PlanDbContext、AuthDatabase、Auth001、AuthContext、PersistentAccounts、auth_revocations、auth_history、MemoryStores、auth_users、AuthHost、plans.coil_no 均未命中。此为静态补证，不代替全部程序集与命令检查。

## QA1 失败项与复测入口

### F01 整数参数的有效输入与多字段校验不兼容

PW161、163、176、215、220、236、237。各端使用独立合成 admin 登录，路径均相对 /api/v1，以下结果在上述只读授权到位且各业务表确认空表时取得，users 有三名合成用户，id=1 存在。普通整数对照均按预期，非整数格式的业务可接受集不一致。

| PW | GET 用例 | Python | C# |
|---|---|---|---|
|161|project/list?skip=0.0&limit=2.0|200|422，skip|
|163|project/1.0|HTTP 200，业务 400 project_not_found，等同 /1|422，project_id|
|176|quality/spc/stats?item=thickness&subgroupSize=2.0|200，等同 2|422，subgroupSize|
|215|system/dictionaries 与隐藏 sys-dict，?page=1.0&page_size=2.0|200|422，page|
|220|system/dictionary-items?dict_id=1.0&page=2.0|200|422，dict_id|
|236|users 分别传 ?page=1.0、?pageSize=2.0、?page=1_0|三次均 HTTP/业务 200|均 422 int_parsing|
|237|users/1.0 与 users/1_0|200 与 404|均 422 int_parsing|

PW161 skip=x&limit=y、PW215 两路径 page=bad&page_size=bad、PW220 dict_id=x&page=x&page_size=x、PW236 page=0&pageSize=101 或 page=bad&pageSize=bad。双 422，但 Python 返回全部有误字段并保序，C# 只返回第一项。对照 app/User/Management/FoundationEndpoint.cs 的 Id、Number 使用 long.TryParse，且 Number 立即抛错。复验应覆盖全部共用调用者、隐藏别名、单错、多错、重复参数、空值、符号、小数非整数、上下限和字段顺序。不得将输入回显中的秘密纳入对齐。

### F02 负分页边界映射不一致

PW215 及隐藏 sys-dict 的 page/page_size 为 0/1、-1/101、1/-1，PW161 skip=-1 或 limit=-1，均 Python 500（业务 500）、C# 503。正常对照 PW215 的 1/101、1/0、0/0，PW161 limit=0、skip=0&limit=101，PW220 page=-1&page_size=1 均双 200。两轮已排除缺表授权。Python common/async_crud_base.py:59–60 与 C# app/System/DictionaryData.cs 的 List 以 (page-1)*size 求偏移，未拦截负 LIMIT 或 OFFSET。Python 私有日志为 MySQL 1064，C# Common/Errors/AuthenticationBoundary.cs 的通用异常返回 503。需按已批合同核异常分类，禁止向外回显 SQL 或扩大 Python 写面。

### F03 缺省、显式空值、类型、非法日期与坏 JSON

- PW232 POST auth/login 空对象或仅 unknown，Python detail 两项 username/password 缺失，C# 仅 username。两字段同为 null 或分别数字和布尔时，Python 两项 string_type，C# 一项 string_required。PW234 POST auth/refresh 空对象两端定位 refreshToken，但错误文案不同。refresh_token=false 时 Python 原字段 string_type，C# refreshToken/string_required。两端各传 JSON null、数组时，Python 区分 missing 与 model_attributes_type，C# 均 object_required。参照 app/User/Endpoints.cs 的 AuthJson.Read。遵守 023 保护敏感输入，单独的文案措辞及脱敏差别不作失败的唯一依据。
- PW020 POST control-agent/authorization/verify 空对象，不带票或无效票均 422。Python 依次报 operatorUserId、operatorUsername、actionScope、resourceId、payloadHash，C# 仅首字段。五字段都 null 时首项 int_type 对 int_parsing，后四项丢失，负数 id 加其他错也只报首项。见 app/ControlAgent/Gate.cs。无真实设备动作。
- PW164 POST project/create 用 name=null 强制不入库并探测 startDate。2026-02-30T12:00:00+08:00、2026-13-31、not-a-date、对象和 false，Python 分别报非法日、非法月、年份错误和 datetime_type，C# 全部为 input is too short。2026-01-01T10:00:00+15:00 时 Python 仅 name 错，C# 追加 startDate 错。+05:30、Z、日期、微秒和 null 在同法下均未追加该错。多错时 Python 顺序 name、description、status、startDate、endDate、owner，C# 为 name、status、owner、description、startDate、endDate。见 Project/DataEndpoints.cs 与 User/Management/FoundationInput.cs:52–79。此为字段验证，未证明成功落库。
- 坏 JSON 为单字符左花括号。PW020、101、115、125、164、190、217、221、239 均 HTTP 422，Python json_invalid 定位 body/1，C# body/0。PW065 C# 仅 body/value_error。PW232、234 C# 仅 body/invalid_json。PW174 POST integration/quality/results/upsert 的 Python 422 有 quality.invalid_request，C# 为 detail 数组，body/0 json_invalid，无该业务码。应核错误数组、定位、原因和业务信封。避免输出 password、令牌及原始敏感正文。


### F04 权限故障与请求校验先后次序

在两应用仅有本库 users、token_blacklist 的 SELECT、无全局或业务表权限时复现。已恢复所有临时增量。按下表的 PW 号逐条取 022 清单中的 GET 完整路径。匿名，不带查询串，任何路径占位符均替为 7777777，204/回退成功不被接受。没有连设备或其他应用。Python 进程错误按路径匹配 MySQL 1142 SELECT denied 共 19 条，外部均 HTTP 500、无 errorCode、detail 为“服务器内部错误，请稍后重试”。以下仅代表依赖不可用时的处理，不证明正常配置下业务失败。

| PW | 首个缺少 SELECT 的表 | C# 实测 |
|---|---|---|
|063–064|energy_price_items|503，errorCode=equipment_observation.not_ready|
|096–100|fault_logs|503，detail=auth_unavailable，无 errorCode|
|110–114|maintenance_logs|同上|
|121–124|stop_records|同上|
|188–189|scheduling_main|同上|
|201|scheduling_teams|同上|

另 PW010 GET /api/v1/acquisition-data/latest 缺少必填 plcId 与 dbNumber，Python 在处理函数前 422 plc_facts_v2.invalid_request，C# 先 503 plc_facts_v2.not_ready。C# Acquisition/Endpoint.cs:92–95 先开库验结构，Queries.cs 后验参数。PW175 缺质量表权限与日期非法同时发生时为 500/503，补齐 SELECT 后 startDate=bad&endDate=bad 双 500。因此复测须分别控制缺权、有权、无效参数、正常空数据，不把故障结果作为正常路径通过，也不从 503 反推原始 SQL。

### 脱敏复测脚本

以下仅复验 F04 与公开 Integration 坏 JSON。须在新的 §5 专属轮核定 Docker ID、UUID 和上述最小授权后，先检查进程归属，将当轮 Python 与 C# 的 PID 分别注入 QA_PY_PID、QA_CS_PID。使用 QA 私有已锁 uv 环境的 Python，自仓根从此代码块经标准输入执行。无业务正例、无认证信息、无旧端口。当轮权限不满足 F04 时不可用来断言其结果。其他异常按 F01–03 的表格和字段直接复测。

```python
import os, re, subprocess
from pathlib import Path
import httpx

qa = Path(".local/ARCH-BE-028/qa").resolve(strict=True)
ref = next(Path("platform-world/plans").glob("ARCH-BE-022*/spec.md"))
assert __debug__ and qa.parent.parent.parent == Path.cwd()
ports = {18029: int(os.environ["QA_PY_PID"]), 18129: int(os.environ["QA_CS_PID"])}
for port, pid in ports.items():
    out = subprocess.check_output(["lsof", "-nP", f"-iTCP:{port}", "-sTCP:LISTEN"], text=True).splitlines()
    assert len(out) == 2 and int(out[1].split()[1]) == pid and f"127.0.0.1:{port} " in out[1]
    cwd = subprocess.check_output(["lsof", "-a", "-p", str(pid), "-d", "cwd", "-Fn"], text=True)
    assert f"n{qa}/" in cwd
reads = {10, 63, 64, *range(96, 101), *range(110, 115), *range(121, 125), 188, 189, 201}
malformed = {65, 101, 115, 125, 174, 190}
for line in ref.read_text().splitlines():
    if not line.startswith("|PW"):
        continue
    _, pw, batch, tag, method, path, *_ = line.split("|")
    num = int(pw[2:])
    if num not in reads | malformed:
        continue
    path = re.sub(r"[{][^}]+[}]", "7777777", path.strip(chr(96)))
    assert path.startswith("/api/v1/") and method == ("GET" if num in reads else "POST")
    args = {} if num in reads else {"content": b"{", "headers": {"Content-Type": "application/json"}}
    for port in ports:
        r = httpx.request(method, f"http://127.0.0.1:{port}{path}", trust_env=False, timeout=15, **args)
        body = r.json()
        detail = body.get("detail")
        errors = [(e.get("loc"), e.get("type")) for e in detail] if isinstance(detail, list) else type(detail).__name__
        print(pw, port, r.status_code, body.get("code"), body.get("errorCode"), errors)
```

## 本轮覆盖限制与返工要求

- 已执行全量清单比对、双端 HTTP 探针、Swagger 浏览器、构建与上述专项，独立抽测集中在身份、失败边界、JS → C# 登录与访问失效。仅复核历史证据的范围见前文。此次 84+25+25 对增补由 F01–04 触发，未完成全部受影响组合的 UI 扩测。QA1 失败后暂停应用写入，无双写、重发、换端补写或改动产品。
- 未覆盖完整的 240 项适用正反例、异常语义全字段、41 条隐藏与反向差集、51 项 Integration 正例、B 写入全矩阵、全部角色与配置、双向 SQL 终态及锁并发、故障和提交前后回滚。§8–10 除直接测试及前述专项外的实际跨时区、K、PW041、维保周期、字典冲突、SPC 全日、PW209–211 无缺表及缺表安全差异均不得视作通过。未补齐 023/025/026 全进程、历史快照证据完整性及所有退役入口。JS → C# 全页主线、TS → C#、JS → Python 指定抽测、TS → Python 受触发基准与扩测均留待修复后新一轮。无真实 DDL 补表、设备、日常库、正式环境、Windows、部署和发布验证。
- Development 按精确 r5 处理实施差异，核实非敏感原因、字段与错误次序，保留脱敏边界。若需改变公共合同、Python 写面或验收，回 PM。不可将现有框架对敏感字段的回显照搬。修复后重冻候选，重新 developer_handoff 和 fresh-context Verification。认证输入处理变更后新候选须重做自然到期，旧候选结果不可递延。QA1 不交 Human Owner 终验。


## QA1 追加证据和收尾

- 两端运行 JSON 逐操作递归展开组件引用，对略去的 required=false、additionalProperties=true、空 security、类型数组次序、const 与单值 enum 以及鉴权方案名作语义映射，240 项操作无剩余结构差异，退出 0。保留全局差异。Python 为 OpenAPI 3.1.0，C# 为 3.1.1。PW020 的 HTTPBearer 对应 ControlAgentGateBearer，其余用户 HTTPBearer 对应 JWTBearerAuth。未将文档映射等同于运行一致。两版各 13 个 manifest、40 个独立静态路径。前述复测代码块经 QA 私有 Python 从仓根读取执行，退出 0，26 对、52 行均复现 F04 及所列 Integration 坏 JSON 差异。
- 16:14:30–16:29:37，原时钟与 900 秒 TTL。两端各自登录成功，初始及第 855.27 秒 GET /auth/me 均 200，第 906.25 秒旧票均 401。上海时区 JS → C# Chrome 实测第 906.66 秒再次进入 /plan/list 仅见 /auth/me 401，回 /login，token、userInfo 均清除。独立进程退出 0。无缩短、改钟或复用 DEV 票据。该检查仅证明本候选的到期与页面处置。
- 16:30，QA 进程和浏览器已退出。复核 3 个合成用户、撤销表 0 行。新连接核 web/py/fixture 仅各 3/3/2 条授权含 USAGE，无增量残留。四个 QA 账号均锁定，迁移 definer 保留。docker stop 按预登记完整 ID 退出 0，inspect 为 exited，五端口无监听。已销毁本轮登录材料、签名资料、临时测试 User Secrets、消费者授权、私有 profile 和五份数据库凭据。复查 private 无文件，隔离根无 secrets.json。C# 落盘 760 行 JSONL 可解析，未检出本轮登录口令和数据库凭据。再次比对正式树 187、1235、13 项摘要仍同，spec、tasks 未由本角色修改。
- 正式树有交接候选，QA 失败，目标环境未采用。无已回收业务资源。保留 .local/ARCH-BE-028/qa/ 的独立副本、缓存、输出及脱敏核验记录，停止的 be028-qa、be028-qa-data 和 be028-qa-net 仅供返工追溯。下一轮 fresh Verification 按 §5 先核完整旧 ID、挂载、网络、端口、占用及证据保留，必要时仅重置本单 QA 专属容器、卷与网络并重新建空环境。不得直接复用旧数据库、账号、卷中样本或已销毁的挂载凭据。保留的文件可在 QA 私有目录内按轮隔离，最终由协调者在统一终验后复核 ID 和无依赖再定向清退。DEV 已停资源及其他任务资源未操作。
