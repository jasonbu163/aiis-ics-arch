Task ID: ARCH-BE-018
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: 正式工作树文档已整合，交主会话安排 fresh-context Verification 独立复做 AC1–5。

# PW 共用 API 文档开发记录

依据 [已批准 r1](spec.md)，SHA-256 为 `3060779bc7dca78dc044b534575db2dd5636b8309148efc74926033748716ad2`。交付为正式工作树 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，HEAD `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，未提交。起点已有根、AW 与 PW 双语 PLAN 和任务目录、ARCH-PLC-004 的 probe.py、run.py、tasks.md、checklist.md 以及本任务 spec。业务文档范围起点无差异。PW 双语 PLAN 与任务目录由协调者维护。

## 顺序、范围及结果

每个下述文档基名同时对应 .md 和 .zh-CN.md。开发共改 34 份业务文档及本 tasks.md。

1. R1 / AC1 新建 `contracts/pw-api-standard`。逐项模板列两端当前行为，提供 C# 创建、分页、422 示例和 Python 时间窗口。对照 C# CreatePlanIn、PlanOut、PlanQueryIn、ApiResponse、PlanException 和 Python task/http.py、task/crud/async_records.py、quality/api/results.py、plc_facts/api/v2.py。
2. R2 / AC2 新建 `contracts/pw-api-index`。按实际英文 Tag 生成分组和集成操作，另读 backend-csharp 的 Program.cs、app/Plan/ModuleManifest.cs 与三个 Endpoint，逐项对照 Python app/plan/api/routes.py。静态 security 分布为普通用户 173、消费者 7、显式空数组 16、缺声明 42，绑定目标还需检查请求头及服务侧授权。
3. R3 / AC3 新建 `contracts/pw-api-integration-guide`。对照 DAA 上传与五读、SMA pending 和 ACK、任务和质量按号查询、能耗组优先批次与旧机器退役路径。示例均为合成数据，响应节选标明。历史能耗登记路径仍隐藏且现行处理器使用 group_first=True，旧正文不能直接重发。
4. R4 / AC4 更新 `contracts/README`、`platform-world/docs/README`、`platform-world/backend-python/README`、`platform-world/backend-python/app/maintenance/README`，以及 `contracts/published/http-api/{equipment-observation-v1,scheduling-v1,plc-facts-v2,plc-facts-v1,energy-registered-ingest-v1}/README`、`platform-world/docs/{maintenance-management-guide,scheduling-management-guide,generic-plan-performance-guide}`。修订机器接口退役、维保免凭据与配置只读、普通和绑定采集、排班四组六项及采用、采集手测三组、任务与质量可见路径及旧别名、班组班次归属和 legacy/actions 权限。仅修链接的文件为 `docs/acquisition-data-guide`、`platform-world/frontend-javascript/README`。
5. R5 / AC5 两种语言的索引均附复核方法、14 个快照入口及逐项标签对照。手工对照例外和语义，再按下列命令复核。

## DEV self-check

仓根执行，除注明外退出码均为 0。初次 uv 使用默认缓存遇沙箱拒绝，退出 2。改用任务内 UV_CACHE_DIR，未安装依赖。导出与例子校验在 Python 项目环境内独立运行，未调用 pytest 数据库 fixture。

```sh
(
  cd platform-world/backend-python
  export TESTING=True DATABASE_TYPE=mysql TEST_MYSQL_DATABASE=aiis_ics_architecture_test
  export UV_CACHE_DIR=$PWD/../../.local/ARCH-BE-018/dev/cache
  uv run --offline --no-sync python -B -c 'from core.registrar import create_app; import json; json.dump(create_app(testing=True).openapi(),open("../../.local/ARCH-BE-018/dev/schema.json","w"))'
  uv run --offline --no-sync python -B -c 'exec(open("../../.local/ARCH-BE-018/dev/examples.py").read())'
)
python3 .local/ARCH-BE-018/dev/check.py
git diff --check -- contracts docs platform-world/{backend-python,frontend-javascript,docs}
git diff HEAD --exit-code -- 'contracts/published/**/*.json'
git status --short --untracked-files=all -- contracts docs platform-world/{backend-python,frontend-javascript,docs} platform-world/plans/ARCH-BE-018-shared-api-documentation
```

- 180 路径、238 唯一 operationId、每项一个 Tag、54 组，集成前缀与标签后缀命中集合一致，20 组 49 项，常规 189。14 份快照按方法与补齐前缀后的路径匹配 100 项，覆盖 49 项集成。22 项标签差异按消费者、采集、来源、排班分别 7、6、3、6。双语分组数、逐行方法路径及标签映射已比对，快照无差异。
- 34 份文档本地引用 730 处，含 96 处锚点，无缺失。对比 HEAD 每种语言 energy-registered-ingest-v1 3、plc-facts-v1 1、plc-facts-v2 6、acquisition-data-guide 4、generic-plan-performance-guide 1、前端 README 1，共 32，含重复引用。三对新增页面代码块、绝对业务路径双语一致，JSON 可解析，新增文件无尾空格。
- 双语样例分别通过 parse_sample、ReceiptOut、EmptyOut、PlanUpsert 和能耗 normalize(group_first=True) 无库校验。MES 与能耗回执节选另对照 PlanResult、PlanRecord、登记合同 examples/batch.json。C# 仅静态核对，未构建或启动。未执行 HTTP 请求、数据库、设备、Docker、部署、真实数据或目标环境采用验证。快照匹配不证明报文等价，目标是否可用仍需核对版本、开关、配置与准入。无开发阻塞或返工记录。

## developer_handoff

请 fresh-context Verification 按 r1 独立复查当前工作树，含未跟踪新文件和历史页面限定差异。回退仅撤本次文档改动，保护并行工作。尚待独立 Verification 与 Human Owner 终验。

未回收临时资源。保留 `.local/ARCH-BE-018/dev/` 下 schema.json、cache/、examples.py、check.py、gen.py 供追溯和复核。gen.py 为初稿生成器，后续手工修订已在正式树，勿运行生成器覆盖文档。check.py 只读其统计部分。终验后由协调者确认无依赖再清理该目录，无服务、分支、隔离工作树或数据库资源。

## QA1 后 AC1 澄清与再次 developer_handoff

ARCH-BE-018 r1，同一正式工作树 HEAD `02791c400e42283d85a4cc9cba2d37a1e203aaa0`。保留 QA1 记录。仅修改 `contracts/pw-api-standard.md` 与 `contracts/pw-api-standard.zh-CN.md` 的第 30 行并追加本节。对照 ARCH-BE-014 r1 R02–R05、task/crud/async_records.py、quality/schemas/results.py 与 crud/results.py、plc_facts/services/async_v2.py 与 crud/async_v2.py，明确默认半开等值和倒序对计划、实绩为 200 空页，对质量、采集为 422。闭区间四者等值查精确时刻、倒序 422。保留微秒、相邻窗口、集成及 C# 差异。

DEV self-check 以 Python 逐行比较修改前后两份内容，差异行均为 [30]，退出 0。`python3 .local/ARCH-BE-018/dev/check.py` 初次退出 1，因并行任务的 8 份 plc_facts Python 变动进入文件计数。仅在内存中将 files 限定为 .md 后重跑同一脚本，退出 0，34 份文档检查通过。未改其他任务、脚本或快照，未发请求或重跑运行时验证。`shasum -a 256 contracts/pw-api-standard*.md` 退出 0，英文为 `d587d366aa8afa007143658d0f1cadc13537fab1b422fbae07693f6d17863541`，中文为 `726e87005cfe5acfbdae60ee3338477123745a551c90987de6a8b9c7ad678e7d`。交协调者安排独立复核本次澄清。无新增或回收临时资源，原保留路径和清理条件不变。

## QA2 后 F-QA2-01 修复与再次 developer_handoff

ARCH-BE-018 r1，正式树 HEAD `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，未提交。仅将 `contracts/README{,.zh-CN}.md` 原有三条导航从 HTML 注释移到一级标题及语言切换下方，恢复与 HEAD 一致的文件头。在 `contracts/pw-api-index{,.zh-CN}.md` 各加一段 015 r2 与 016 r1 基线说明，另追加本节。保留并行 ARCH-PLC-004 r2 在上述四份及 plc-facts-v2 双语 README 的改动，不代其验证发布或环境采用。

按 QA1 算法枚举规格内 34 份业务文档，按仓根相对路径排序，逐行拼接路径、空格、文件小写 SHA-256、LF 再取 SHA-256。混合树修复前为 `2172381a8eecd8f8e4f3c7c6a88484c0d56f90ead5b08b2dc13900d97585cbfc`，修复后为 `263471b7da6ce97340f56ee3995ffb4cc1bc2074f1b3564d169eda51180d7a6e`。此值包含并行内容，后续并行写入须单独对账。

DEV self-check 在仓根运行 `python3 -B -` 内联检查。用 markdown_it 3.0.0 的 `MarkdownIt('commonmark').enable('table')` 解析 link_open 并检查 HTML，各语言首个链接为语言切换，随后依次为同语种规范、索引和指南，三个真实 href 均可达。初次把表外 full-sample 两个补充链接也当作快照行，数量断言退出 1，诊断时对并行新增文件执行 git show HEAD 失败，退出 1。按表内计数排除两份补充链接后完整重跑退出 0。对照原无库导出 schema.json 与 14 份 HEAD 字节一致的快照，两语基线均为 180 路径、238 操作、54 组、49 集成、100 匹配。仅在内存合入并行 v3 快照的两个方法路径后为 182、240、54、51、102，与共享表的每个组计数、集成方法路径及 Tag 吻合。该步为表格对账，未重导在研运行时。两份首页的 `git diff --check` 退出 0。

交主会话安排 fresh-context Verification 复核本候选。原限制不变，未发请求、启动服务或访问数据库。无新增或回收临时资源，原 dev/ 仍保留至终验后确认无依赖再清理。
