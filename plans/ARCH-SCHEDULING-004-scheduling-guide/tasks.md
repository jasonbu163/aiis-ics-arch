Task ID: ARCH-SCHEDULING-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: 双语手册和文档索引已就绪，交独立 Verification 核对 AC01–AC06

# ARCH-SCHEDULING-004 r1 开发交接

批准依据见 [spec.md](spec.md)，批准后的规格 SHA-256 为 `28f0dfd6654d6637c3f4dbd7084d725aa208af63b302b2b7a02d47e41f66c402`。交接工作树 HEAD 为 `545f008615558b08d7e686dad4d96f2da3da7507`，本次文档处于未提交状态。

## 交付范围

- [中文排班管理操作手册](../../platform-world/docs/scheduling-management-guide.zh-CN.md)与[英文手册](../../platform-world/docs/scheduling-management-guide.md)采用同一套两班制合成案例，覆盖首次配置、新建、查阅、字段编辑、版本更替、快照、公私有接口、六张表及业务标识。
- [中文 PW 索引](../../platform-world/docs/README.zh-CN.md)与[英文 PW 索引](../../platform-world/docs/README.md)各新增一条排班手册入口，原有能耗及其他内容保留。
- 示例中的独立 API 推送沿用手动记录的订单号，使用另一钢卷号。班组与版次 ID 为占位值，需要使用接口查询结果替换。正式 dev 无数据写入、服务切换或重启。未新增临时资源。早期原型清理由协调者另行处理。

## Development 自检

| 范围 | 核对方式和实际结果 |
| --- | --- |
| 页面与录入流程 | 对照 Scheduling 的前端 manifest、`ConfigPage.vue`、`RecordsPage.vue`、`RecordDialog.vue`、`LegacyEntry.vue` 及两种语言文案。参考 [002 正式创建验收](../ARCH-SCHEDULING-002-dev-integration/checklist.md)与[003 退役后验证](../ARCH-SCHEDULING-003-retire-legacy-scheduling/checklist.md)。本轮未重跑浏览器创建。 |
| 版次、停用、历史快照 | 对照 `app/scheduling/services/async_records.py` 和 `crud/async_records.py`，核对空档无回退、待生效取消、历史明细、时段起含终不含。数值和日期为手册中的合成示例。 |
| 接口和数据表 | 以 `api/routes.py`、`api/contract.py`、`schemas/records.py`、`models/records.py`、初始化与退役迁移，以及[公有合同](../../contracts/published/http-api/scheduling-v1/README.zh-CN.md)核对。后端目录执行 `.venv/bin/python -B -m pytest --noconftest -q -p no:cacheprovider tests/test_scheduling_contract.py tests/test_scheduling_openapi.py`，退出 0，6 项通过。 |
| 手册请求 | 用项目 `.venv/bin/python -B -` 提取两份手册 JSON、替换示例 ID，用 `PushRecord`、`convert_items`、`fingerprint` 和 `MatchInstant` 核对输入、字段范围、同载荷重放指纹及异载荷差异、跨日时点格式，两份均通过。未向实际服务发送手册中的请求。 |
| 双语与格式 | Python 校验两份手册互链、本地引用、围栏、逐段 Shell `sh -n` 和两份命令语义相同，退出 0。两个 README 链接目标及增量核对通过，`git diff --check` 退出 0。Mermaid 按文本核对，未做网页渲染。 |

交接校验用 `shasum -a 256`。

| 文件 | SHA-256 |
| --- | --- |
| `platform-world/docs/scheduling-management-guide.md` | `c224212094f080751d43f47b18e3a1bd533e6b3e3f1a035da040e648604d3375` |
| `platform-world/docs/scheduling-management-guide.zh-CN.md` | `bd490ff82c195174f8dbc3aa8cb824579153e5a50eef670c395fae8296872433` |
| `platform-world/docs/README.md` | `2897d17ae48ce4d76e13529c9d6da362b39271be03532697f9531666e60da238` |
| `platform-world/docs/README.zh-CN.md` | `8458c76e5fe28a710c3f82766e0f7331306aba7500c17fd5f8068a8454c2eaed` |

## F01 修正与重新交接

两份手册的首次配置都补充了 `scheduling.read`，并明确该权限用于读取班组和自定义字段。创建、查阅与更正一节分别列明页面访问权、读权限和新增及编辑所需写权限，保留平台管理员例外。

对照 `ConfigPage.vue` 的 `listTeams`、`listFields`、`RecordsPage.vue` 的列表与字段请求、`RecordDialog.vue` 的有效配置及班组请求，核对后端 `app/scheduling/api/routes.py` 各读写依赖。使用 Python 检查两份手册相对链接和前置操作权限，退出 0。重跑后端 Scheduling 合同及 OpenAPI 测试，6 项通过，`git diff --check -- platform-world/docs` 通过。表内摘要已更新为本次重交接版本。
