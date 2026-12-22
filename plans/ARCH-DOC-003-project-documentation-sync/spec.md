Task ID: ARCH-DOC-003
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 ARCH-DOC-003 r1，交 Development 按 STD 实施并自检。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: 项目总览、跨端现状、任务索引和文档导航同步
Owner: AIIS ICS Architecture
Acceptance Chain Reference: 第 4 节及根 Development Lifecycle Workflow
Created: 2026-12-22 Asia/Shanghai

# 项目整体文档同步

## 1. 目标与依据

让读者从总览追到当前合同、实现、验证和仍待完成的环节。盘点截点为 2026-12-22 的正式工作树（HEAD `7364369`，含并行改动）。实施前复核最新事实，注明实际截点。按对应版本的 spec、tasks、checklist 和显式 Owner 决定判定状态，按已发布合同、当前源码入口和模块手册核实行为。记录冲突和证据缺口，禁止凭代码存在或单一状态字段推定验收。

## 2. 正文写入白名单

以下每个路径前缀只展开为 `.md` 与 `.zh-CN.md` 两份现有文件。共 20 对，另有 6 份单文件，最多 46 份。逐项核对，只改存在偏差的段落。

| 组 | 双语前缀 |
| --- | --- |
| A | `README`、`PLAN`、`ROADMAP`、`plans/README` |
| B | `contracts/README`、`contracts/PLAN`、`contracts/pw-api-integration-guide`、`docs/acquisition-data-guide` |
| C | `automation-world/README`、`automation-world/PLAN`、`automation-world/data-acquisition-agent/PLAN`、`automation-world/data-acquisition-agent/plans/README` |
| D | `platform-world/README`、`platform-world/PLAN`、`platform-world/backend-python/README`、`platform-world/backend-python/PLAN` |
| E | `docs/generic-task-workflow-discussion`、`docs/equipment-status-process-monitoring`、`contracts/demands/automation-world-facts-integration` |
| F | `docs/README` |

单文件为 `CODE_INDEX.md`、`docs/AIIS_AW_Whitepaper_Roadmap_v0.4.md`、`docs/AIIS_AW_Runtime_Design.md`、`docs/AIIS_DAA_Detailed_Design.md`、`docs/AIIS_DS_Detailed_Design.md`、`docs/AIIS_SMA_Detailed_Design.md`。后五份仅补阅读提示与当前入口。

## 3. 需求与验收

- **AC1 总览与目录（A、C）**。README 说明稳定入口，PLAN 与任务目录对齐当前阶段，ROADMAP 保留 11 月 5 日快照并另列本轮变化与未决项。原迁移数量等历史统计须带基准。根 PLAN 和 plans/README 校正 ARCH-PLC-001 r8 的文档 QA，链接 AW 原任务并保留 DS-004/005、DAA-018/019 各自阻塞记录。根两处补 ARCH-BE-013 r1 撤回转 DIRECT 的草案，DAA 两处补 DAA-009 r1 草案。均直达已有 spec，不虚构 tasks、checklist 或通过结论。
- **AC2 合同与采集（A–D）**。核对 ARCH-BE-009/010、015/016/018 的已验收范围、退役入口及两项指标查询。按 `contracts/pw-api-index.zh-CN.md` 区分 Python 238 操作基线与含 v3 两项的 240 操作工作树，保留历史合同快照。按 `contracts/published/http-api/plc-facts-v3/` 和模块手册说明默认 v2（512）、显式选用 v3（最多 1024、含空白的请求原文最多 1,048,576 字节）、能力探测、权限、历史列与读服务升级顺序、历史详情及授权 next 的 fullSample 语义。不得把 ready 写成已授权或目标已升级。
- **AC3 现场边界（A、C、F）**。区分 ARCH-PLC-003 A/B 导入识别范围与早期失败，ARCH-PLC-004 r1 C0 已验收与 r2 C1–C3 QA 通过待验收，D 未纳入。区分 DAA-022 草案与 DIRECT 工作，DS/DAA 受控开发联调、SMA 读写验证按原环境和样本标注，缺乏持久依据的数字不写入长期正文。说明 FFS 编辑、Field Flow 独立运行与旧 CA 兼容边界，FF-007 按实际草案状态。不得推导 Windows、长稳、真实设备或生产完成。
- **AC4 平台与部署（A、D）**。核对 Python 现役业务入口、质量与能耗进展及独立 C# 范围。区分 C# 旧 plans/coil_no 与 Python plan_main/task_no，按当前路由标出匿名接口与健康检查边界。逐项核对 ARCH-BE-007/008/011/017/019/020/021，特别是 020 按实施及交接时最新角色证据回读并标注截点。区分 ARCH-PW-003 AC01、ARCH-REL-002 设计 QA 与实际交付，说明外置配置路径及 /app 遗留问题，CI、发布、目标部署分别据证。复用现有部署说明，不补写未经验证的操作指令。
- **AC5 断链（E）**。按三对文件顺序逐条核销 24、2、10 处失效相对路径，记录原位置与去向。优先链接真实继任文件或原任务证据。已移除且无等价目标时保留旧路径、历史语义及可查的迁移依据，不以删除引用或改链到无关目录通过检查。保留讨论、需求和历史方案原意。
- **AC6 导航与一致性（全部）**。根 CODE_INDEX 校正 energy_price.py、energy_price_hour.py 等失效指向，核对 `platform-world/backend-python/app/energy/models/energy_pricing.py` 中的实际定义。历史设计与 docs 索引指向当前 AW、合同和操作手册。双语阶段、限制、数字、路径语义一致，单语历史文档保持原语言。旧批准、失败、阻塞和验收记录可追溯。

## 4. 交接、验证与排除

1. 2026-12-22（Asia/Shanghai）Human Owner 原文为“好的，批准 ARCH-DOC-003 r1，按 STD 实施，C# 继续并行开发，ACQ-001 后面单独处理。”主会话负责根双语 PLAN 和 plans/README 的机械登记。批准后 Development 使用 aiis、project-governance，核对代码索引时使用 code-document-indexer，仅另写本任务 tasks.md。记录实施前后差异、证据路径、逐组修改或无需修改的依据、命令和退出码。DAA、PW 索引和 C# 正并行变化，逐段复读并保留他人编辑，冲突未消解时报告阻塞。
2. developer_handoff 后由 fresh-context Verification 独立创建本任务 checklist.md，逐项复核 AC1–6、双语对照、差异白名单和空白检查。从 Git 跟踪及未忽略新增的普通 Markdown 排除隐藏目录、evidence 和各 plans 下任务正文，保留任务目录 README。排除围栏代码、外部 URL，去查询串和片段解析相对链接，复扫盘点基线 324 份正文并说明增减，原 36 处残留为零，本任务无新增失效链接，另核变更锚点。历史任务断链单列，不扩修。QA 后交 Human Owner 最终验收。
3. **ACQ-001 单独处理**。其任务、状态、计划、索引和所有已有引用行逐字保持，复核根 PLAN、plans/README、设备状态与过程监测文档两种语言的前后引用。禁止修改其他任务三件套、AGENTS、CHANGELOG、C# 子树、合同快照、源码、配置或数据。无运行、迁移、设备、Docker、发布、Git 提交或推送授权。实质扩围须新 Revision。交接说明正式工作树整合、静态验证、目标环境未操作及临时资源收尾。
