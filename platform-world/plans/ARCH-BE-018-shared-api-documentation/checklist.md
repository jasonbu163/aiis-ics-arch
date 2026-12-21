Task ID: ARCH-BE-018
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 ARCH-BE-018 r1，交主协调者同步索引并定向清理本任务临时资源。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# PW 共用 API 文档独立验证

2026-12-21，fresh-context Verification 在 [r1 批准范围](spec.md)和 [Development 交接](tasks.md)基础上独立核验。正式工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD 为 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。文档已整合，尚未提交。QA 仅新增本文件。无阻塞、无返工。

## 交接一致性

- `spec.md` SHA-256 为 `3060779bc7dca78dc044b534575db2dd5636b8309148efc74926033748716ad2`，`tasks.md` 为 `9ce7a8363149782c946799f7caf6fd1efcbdf67b0c34bb43b81d2e6233284db9`。
- 从 Git 已跟踪差异和未跟踪文件重建 34 份业务文档清单，28 份修改、6 份新增。按仓根相对路径升序拼接每行路径、空格、小写 SHA-256、LF 后的 SHA-256 为 `23e04dd02de1c4e1827400ee0f216a9108764165c7ae774d76d5cac67cf4152f`，与交接一致。无暂存差异。根目录、AW 索引、ARCH-PLC-004 和协调者维护的 PW 双语 PLAN 与目录分别核对，均未计入本候选。

## 逐项结果

| 条件 | 结果与独立证据 |
| --- | --- |
| AC1 | 通过。[共用模板](../../../contracts/pw-api-standard.zh-CN.md)双语逐项区分路径、参数、操作标识、Tag、采用与权限、DTO、精度、时间、分页、错误、重试和退役。按 C# 的 CreatePlanJson、CreatePlanValidator、PlanOut、PlanQueryIn、ApiResponse 和 PlanException 静态核对创建六字段、定点字符串、分页和 pageSize=101 对应的 422 与 pagination_range。核对 Python task、quality 和 plc_facts 的 Schema、路由和范围比较。只有四条指定 GET 暴露 endInclusive。 |
| AC2 | 通过。独立导出 180 路径、238 个唯一 operationId，每操作恰一个 Tag，54 组排序、计数及示例方法路径全部吻合。[双语索引](../../../contracts/pw-api-index.zh-CN.md)中的 49 行与 Integration 前缀集合及标签后缀集合相同，共 20 组，逐行匹配方法、路径、Tag 和合同目录，常规 189 项。操作级用户 Bearer 173、消费者 Bearer 7、显式空数组 16、缺声明 42。核对 [C# 模块](../../backend-csharp/app/Plan/ModuleManifest.cs)、[入口](../../backend-csharp/Program.cs)、三个 Endpoint、ModuleRegistry、PlanService、PlanQueries 和 [Python 路由](../../backend-python/app/plan/api/routes.py)。C# 匿名卷号创建、详情和分页与 Python 计划权限、任务号 upsert、返回类型及筛选差异相符。模块关闭、存活和 JSON 入口独立列出。 |
| AC3 | 通过。[接入指南](../../../contracts/pw-api-integration-guide.zh-CN.md)按调用方列明 Python 采用、头、提交、回查及重试。双语 DAA 样本过 parse_sample，ReceiptOut 回执身份相符。SMA 例子的两个 UUID、租约代次、EmptyOut 通过，按 consumption 路由及 async_consumption.enforce_target 核对绑定、pending、投递头和 ACK 条件。MES 过 PlanUpsert 和 task_number，对照 PlanResult、PlanRecord 及首次无同号实绩时的 new。第三方能耗过 normalize(group_first=True)，核对表计、组、stored、回执及记录字段。响应节选只核对展示的字段。 |
| AC4 | 通过。逐条核对 016 的四个 404 和两个 405、同路径 GET 可见性、登记与重组要求。核对维保免凭据读和新增、只读配置与后台权限，普通采集和消费者凭据、三个 Acquisition 分组、排班开关与四组六项、三类任务按号查询和隐藏别名、实绩省略状态重新设为 running，以及班组班次归属和 core/role_permissions.py 的两类维保映射。每语种 energy-registered-ingest-v1、plc-facts-v1、plc-facts-v2、采集指南、计划实绩指南、前端 README 各 3、1、6、4、1、1 处替换，含重复引用共 32 处目标一致。仅限链接的四份文件替换后与候选逐字相等。34 份文档内 730 个本地引用含 96 个锚点，缺失 0。 |
| AC5 | 通过。按规格的 14 个 JSON 逐份检查，仅对缺少版本前缀的路径补 /api/v1。100 个方法路径组合独立匹配，覆盖全部 49 项 Integration。两语 22 条新旧标签映射逐行吻合，消费者 7、采集数据 6、来源 3、排班 6。三对新增文档的代码块和绝对 API 路径逐项一致，人工复核正文的状态、条件及限制。快照无差异，交付文件均在允许范围。 |

## 复核命令和环境

Darwin arm64，uv 0.7.8，项目 Python 3.13.3。以下验证命令均退出 0。在仓根执行 Git 检查及 `python3 -B -` 内联只读检查，按各文件目录解析相对目标、标题和显式锚点，以 `git show HEAD:<路径>` 对比旧链接、重复次数和限定差异。

```sh
git rev-parse HEAD
git status --short -uall
git diff --name-only --cached
git diff HEAD -- contracts docs platform-world/{backend-python,frontend-javascript,docs}
git diff --check HEAD -- contracts docs platform-world/{backend-python,frontend-javascript,docs}
git diff HEAD --exit-code -- 'contracts/published/**/*.json'
shasum -a 256 platform-world/plans/ARCH-BE-018-*/{spec,tasks}.md
```

无库检查使用下列环境，分别用 `uv run --offline --no-sync python -B -` 执行两段独立内联检查。首段在内存中读取下列 schema，按 HTTP 方法与路径建立字典，比较双语表格、每组定位、每行链接所属快照和标签差集。第二段从两语 Markdown 提取代码块并用上述模型和纯函数检查。两次均用 Python 审计钩子拒绝 socket.connect 与 socket.bind。未运行 Development 脚本。

```sh
cd platform-world/backend-python
export TESTING=True DATABASE_TYPE=mysql TEST_MYSQL_DATABASE=aiis_ics_architecture_test
export UV_CACHE_DIR=$PWD/../../.local/ARCH-BE-018/qa1/cache
uv run --offline --no-sync python -B -c 'from core.registrar import create_app; schema=create_app(testing=True).openapi(); print(len(schema["paths"]))'
```

上方末行是便于单独复核的等价导出入口，实测使用标准输入运行完整比对。未启动服务、发业务请求、连接数据库、调用设备、运行 Docker、构建 C# 或验证部署。快照对账只能证明指定方法路径和标签关系。正式文档可直接阅读，目标环境能否调用仍取决于版本、采用开关、配置和权限。

## 阅读边界与后续

规范第 30 行的倒序 422 按所在闭区间语境理解。默认半开模式下，计划与实绩等值或倒序返回 200 空页，质量与采集返回 422，见 [014 R02、R03](../ARCH-BE-014-pw-inclusive-time-ranges/spec.md)与 [task_page](../../backend-python/app/task/crud/async_records.py)。另有既存 Python README 概述仍提到 collector 健康状态，后文已说明退役。该旧描述未列入本次七类修订，当前可见面以实际 OpenAPI 为准。

Human Owner 最终验收待定。QA 未回收资源。保留 `.local/ARCH-BE-018/qa1/cache/` 及 Development 的 `.local/ARCH-BE-018/dev/` 供复核，证据已写入任务记录，终验后由协调者确认无依赖再清理。无临时服务、数据库或隔离工作树。

## QA2 · ARCH-BE-018 r1 再交接独立复核

2026-12-21，fresh-context Verification 判定 **qa_failed**，退回 Development。QA1 的原结论为 `qa_passed`，原交接为「独立 QA1 已通过 AC1–AC5，交 Human Owner 审阅本次文档并决定最终验收。」上文保留 QA1 原始证据。本次时间窗口澄清通过，另发现双语契约中枢的导航缺陷。无环境阻塞。

### F-QA2-01 · 契约中枢无法直接打开三份新文档

[英文中枢](../../../contracts/README.md)和[中文中枢](../../../contracts/README.zh-CN.md)第 3 行的规范、操作索引、接入指南均在第 1–9 行的 HTML 注释内。两页源码各有三个目标，去掉注释后各剩零个。其他页面有入口，无法满足规格开篇指定的契约中枢导航目标及 AC4 的入口复核。QA1 仅核对路径能否解析，漏掉了可见性。请 Development 在两页可见正文提供这三个入口，保留并行内容，重新交接后由新一轮独立 QA 检查可见链接、落点和版本说明。

仓根运行以下复现命令退出 0，双语均输出 `3 0`。将去注释后的计数断言为 3 时退出 1。

```sh
python3 -B - <<'PY'
from pathlib import Path
import re
for p in Path('contracts').glob('README*.md'):
    s = p.read_text()
    print(p, s.count('pw-api-'), re.sub(r'<!--.*?-->', '', s, flags=re.S).count('pw-api-'))
PY
```

### 版本、范围与并行差异

- 正式工作树和 HEAD 与 QA1 相同，`spec.md` 哈希不变，再交接 `tasks.md` SHA-256 为 `02f0346b48e17860c60cb48982dab7f88a316fb87a04f71dee4e80b7c2b4a3df`。双语规范英文、中文 SHA-256 依次为 `d587d366aa8afa007143658d0f1cadc13537fab1b422fbae07693f6d17863541`、`726e87005cfe5acfbdae60ee3338477123745a551c90987de6a8b9c7ad678e7d`。
- 34 份业务文档按规格枚举，28 修改、6 新增。[并行 ARCH-PLC-004 r2](../../../plans/ARCH-PLC-004-full-db-acquisition/spec.md) C1 触达其中六份。首次直接比对当前 34 份得 `2172381a8eecd8f8e4f3c7c6a88484c0d56f90ead5b08b2dc13900d97585cbfc`，交接断言失败。只在内存剔除双语中枢的 PLC v3 段、plc-facts-v2 页首的 fullSample 说明和链接、索引的 v3 两行及新增快照说明与计数变化。按 QA1 算法重算得 `fe5751a1dff9e89ca970b50dc8b68801e7e6604560c11c4deecbbad4c5aac0f4`，精确匹配再交接。F-QA2-01 在该候选和实际工作树中均存在。
- 在研树另导出 182 路径、240 操作、54 组、51 集成，增加 `GET /api/v1/integration/plc-facts/v3/capabilities` 和 `POST /api/v1/integration/plc-facts/v3/samples`，均在 Acquisition - Data - Integration，缺操作级 security 从 42 增至 44。共享索引已显示这些计数，建议协调者明确区分 015/016 验收基线和在研增量。该增量、额外快照和源码不计入 018 交付或验收，未回滚。

### 逐项结果

| 验收项 | QA2 证据 |
| --- | --- |
| AC1 通过 | [英文规范](../../../contracts/pw-api-standard.md)及[中文规范](../../../contracts/pw-api-standard.zh-CN.md)第 30 行一致。依据 014 R02–R05 和四条路由，默认及 false 下等值或倒序，计划、实绩按互斥谓词返回 200 空页，质量、采集拒绝并对应 422。true 下四者等值按精确时刻匹配，倒序 422。起点均用 >=，终点分别用 < 或 <=，整秒闭区间排除后一微秒，相邻闭区间共享端点。前三条可单端，采集双端最多七天，均省略时最近 50 条受有效期限制。仅四项声明 endInclusive 且默认 false，集成计划和质量保持半开。对照 C# DTO、PlanQueryIn、PlanException 核对模板与创建、分页、422 示例。 |
| AC2 通过 | 018 基线 180 路径、238 唯一 operationId、每项一 Tag，双语 54 组顺序、数量及定位符合。189 常规，20 组 49 项集成，路径前缀与 Tag 后缀集合相同。每行方法、路径、Tag、合同目录匹配，权限声明统计同 QA1。C# Program、ModuleManifest、三个匿名 Endpoint 及 PlanOut 与 Python 私有 Plan 的字段、授权和分页差异吻合。 |
| AC3 通过 | 逐语种从指南提取样例。DAA 通过 parse_sample、ReceiptOut 和样本标识核对，SMA 的 UUID 和 EmptyOut 通过，查验 enforce_target 与租约、投递头。MES 通过 PlanUpsert、task_number，第三方用量通过 normalize(group_first=True) 并匹配回执表计与组。检查四类发现、提交、回查与重试条件，仅验证节选字段。 |
| AC4 未通过 | F-QA2-01。其余七类边界与 016 退役记录、隐藏别名、采集分组和绑定、排班采用、维保权限及实绩缺省状态相符。链接按规格顺序每语种 3、1、6、4、1、1 共 32 处，纯链接文件替换后逐字一致。730 处本地引用、96 个锚点均有目标，去除 HTML 注释后只剩 724 处引用。 |
| AC5 基线核对通过 | 两语索引中 14 份快照逐份与 HEAD 字节相等。仅补缺失的 /api/v1，匹配 100 项并覆盖全部 49 集成。22 项标签差异逐行匹配，消费者、采集、来源、排班依次 7、6、3、6。三对新文档代码块及绝对 API 路径双语一致。方法路径匹配不证明报文兼容。 |

### 环境、方法和限制

Darwin arm64，uv 0.7.8，项目 Python 3.13.3。仓根复跑 QA1 所列 Git 与哈希检查、`python3 -B -` 内联指纹和链接对账，最终均退出 0。无暂存差异。沿用 QA1 的 TESTING、DATABASE_TYPE、TEST_MYSQL_DATABASE，改用 `UV_CACHE_DIR=$PWD/../../.local/ARCH-BE-018/qa2/cache`，在 platform-world/backend-python 用 `uv run --offline --no-sync python -B -` 分进程导出。审计钩子禁止 socket 连接、绑定和 SQLite 连接。工作树直接导出，基线通过 importlib 从 `git show HEAD:platform-world/backend-python/<模块路径>` 在内存加载 app.plc_facts 包及子模块，其余应用 Python 源码无差异。基线 create_app(testing=True).openapi() 与开发导出 JSON 对象相等。

时间检查用合成时间，替身捕获 task_page、page_rows、采集 history 生成的 SQLAlchemy 条件，替代数据库时钟和执行。每入口按省略、false、true 分别检查倒序一微秒、等值、正一微秒、七天、七天加一微秒、仅起点、仅终点和均省略，96 组通过。状态码另据路由与异常合同核对。首轮内存加载未指定包搜索路径，漏载采集模块，废弃该次 167 路径结果。样例检查初次误用 sampleId 属性及向 EmptyOut 传整个信封，分别退出 1，改用 sample_id 和 data 后完整复跑退出 0。未启动服务、发 HTTP 请求、连接数据库、构建 C#、访问设备、运行 Docker 或验证部署。

文档已进入正式树，契约中枢入口待修，目标服务可用性未经验证。QA2 仅更新本文件，未授予最终验收。无资源回收。保留 `.local/ARCH-BE-018/qa2/cache/` 供复核，原 dev/、qa1/cache/ 及协调者 notifier/ 保持原状。终验后由协调者确认无依赖再定向清理。无临时服务、数据库或隔离工作树。

## QA3 · ARCH-BE-018 r1 中枢导航返工复核

2026-12-21，独立 fresh-context Verification 判定 **qa_passed**，F-QA2-01 已修复。无阻塞。QA2 原状态为 `qa_failed`，原交接为「QA2 发现契约中枢双语导航不可见，退回 Development 修复 F-QA2-01 后重新交接。Human Owner 尚未终验。」QA1、QA2 正文保留。QA3 只更新本文件，交 Human Owner 终验。

### 交接与复现

正式工作树及 HEAD 与 QA1 相同。规格 SHA-256 仍为 `3060779bc7dca78dc044b534575db2dd5636b8309148efc74926033748716ad2`，本次 developer_handoff 的 tasks.md 为 `a5538243825ae3571d4efb7a4f8915869622bff6e5a3e7eee71ccc9a4ed785ed`。按规格第 3 节枚举 28 份修改及 6 份新增文档，按 QA1 算法复算含并行内容的指纹为 `263471b7da6ce97340f56ee3995ffb4cc1bc2074f1b3564d169eda51180d7a6e`，与再交接一致。

在内存中移除双语索引第 5 行版本说明及随后空行，将双语中枢的导航恢复到注释内第 3 行。首次把空行放在导航后，无法重建 QA2 指纹，断言退出 1。改为首行注释后接空行、导航、原文件头，复算得 QA2 混合树原值 `2172381a8eecd8f8e4f3c7c6a88484c0d56f90ead5b08b2dc13900d97585cbfc`，修复前双语各 0 个可见入口。由此确认本次 34 份文档中仅上述四份发生变化。

### 验收结论

| 验收项 | QA3 独立证据 |
| --- | --- |
| AC1 通过 | 双语模板与 C# CreatePlanIn、PlanOut、PlanQueryIn 和三条 Endpoint 相符。复核创建六项必填、定点字符串、分页与 101 触发 pagination_range。仅四条 Python GET 声明 endInclusive，均默认 false。对照 014 R02–R04、任务 CRUD、质量校验与 CRUD、采集 Service 与 CRUD，等值、倒序、单端、七天、最近 50 条、整秒后一微秒和相邻窗口说明一致。 |
| AC2 通过 | 基线独立导出 180 路径、238 个唯一 operationId，每项一个 Tag。双语 54 组排序、计数、示例及 20 组 49 项集成的方法、路径、Tag 和合同目录均吻合，常规 189 项。用户、消费者、显式空、无声明分别为 173、7、16、42。核对 C# Program、ModuleManifest、三个匿名操作与 Python Plan 的授权、字段、返回、时间、筛选和分页差异。 |
| AC3 通过 | 分别从两种语言提取示例。DAA 通过 parse_sample 与 ReceiptOut，核对实例和样本身份。SMA 验证两个 UUID、EmptyOut，追溯 enforce_target、租约和投递约束。MES 通过 PlanUpsert、task_number 并核对 new。第三方经 normalize(group_first=True) 核对表计及组。逐类复核发现、提交、回查与重试，仅核对响应节选所列字段。 |
| AC4 通过 | [英文中枢](../../../contracts/README.md)及[中文中枢](../../../contracts/README.zh-CN.md)第 12 行各有三个真实链接，位于语言切换之后，依次指向同语种规范、操作索引、接入指南。CommonMark 的 link_open 与渲染 HTML 中的 a[href] 一致。34 份文档含并行内容共 746 个本地链接，其中 96 个带锚点，缺失 0。每语种按规格顺序复核 3、1、6、4、1、1 处替换，共 32 处，限改链接文件替换后逐字一致。七类指引与 016 的四个 404、两个 405 及保留 GET、维保和排班权限、采集三组与消费者绑定、排班四组六项及开关、任务及质量别名、实绩省略状态和班组班次归属相符。 |
| AC5 通过 | 两语索引第 5 行明确区分 015 r2 与 016 r1 基线和并行在研内容。14 份基线快照逐份与 HEAD 字节相等，仅补缺失的 /api/v1 后匹配 100 项并覆盖全部 49 项集成。两语 22 行 Tag 映射逐项吻合，消费者、采集数据、来源、排班依次为 7、6、3、6。三对新文档代码块和 API 路径一致。另导出共享树得 182 路径、240 操作、54 组、51 集成、44 项无声明，15 份表内快照匹配 102 项。差额来自 ARCH-PLC-004 r2 的 v3 capabilities 和 samples，额外快照和源码不计入本任务验收。 |

### 方法、限制与资源

Darwin arm64，uv 0.7.8，项目 Python 3.13.3。重跑 QA1 所列 Git 版本、状态、差异、快照及哈希检查，并以 `git diff --exit-code --cached` 核对无暂存。仓根用 `python3 -B -` 内联执行指纹、链接、锚点及双语对账，使用 markdown_it 3.0.0 的 `MarkdownIt('commonmark').enable('table')` 和 HTMLParser，按文档所在目录解析目标。除上述首次逆向重建外，最终检查均退出 0。

在 platform-world/backend-python 沿用 QA1 三项无库环境变量，设置 `UV_CACHE_DIR=$PWD/../../.local/ARCH-BE-018/qa3/cache`，两次 `uv run --offline --no-sync python -B -` 均退出 0。以审计钩子禁止 socket.connect、socket.bind、sqlite3.connect，分别调用 `create_app(testing=True).openapi()`。基线进程用 importlib 从 `git show HEAD:platform-world/backend-python/<模块路径>` 加载 app.plc_facts 包及子模块，其他应用模块无源码差异，另一个进程读取共享工作树。未运行开发脚本。未启动服务、发 HTTP 请求、连接数据库、访问设备、构建 C#、运行 Docker 或验证部署。方法路径与标签对账不证明完整报文兼容。文档已整合至正式树，可直接阅读，目标服务可用性仍需另核版本、配置、采用与权限。

本轮无资源回收。保留 `.local/ARCH-BE-018/qa3/cache/` 供复核，原 dev/、qa1/cache/、qa2/cache/ 与 notifier/ 保持原状，终验后由协调者确认无依赖再定向清理。无临时服务、数据库或隔离工作树。

## Human Owner 终验 · ARCH-BE-018 r1

2026-12-21，主协调者转达 Human Owner 原文「验收通过 ARCH-BE-018 r1，清理临时资源。」Verification 据此记录 `owner_accepted`。终验限于 QA3 通过的 r1 双语文档与 AC1–5，保留 QA1–3 的证据和限制。并行 ARCH-PLC-004 r2 的 v3 操作、快照及实现独立验收。本次决定不涉及服务部署或目标环境采用。

本次仅登记终验决定，未重测或清理资源。主协调者负责核对并清理 `.local/ARCH-BE-018/` 下本任务的临时资源。
