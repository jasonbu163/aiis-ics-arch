Task ID: ARCH-MAINT-007
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-MAINT-007 r1 正式工作树已整合，交主会话启动 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 双语手册开发记录

依据 [owner_approved r1](spec.md)，工作树基线 HEAD `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，批准登记后 spec SHA-256 `638166bd188d6035082633793a4c2bbed43a5e493301defba624fb6a37afabd0`。仅文档，既有其他任务改动保留。

1. AC1–2 核对前端 README、src/app/maintenance 下 manifest.js、records.js、views 三页和双语 locales，按操作角色编写九章并添加目录入口。
2. AC3–4 核对 maintenance-records-v1 合同与示例、后端 app/maintenance 的 api/records.py、services、models、core/deps.py 及 63ee9a7124d0、b3a950e71c24、a14c802e71b5、c716ab3d90ef 迁移。以 002–006 checklist、规格及主会话补充的历史值为依据，教学请求与历史观察分开。
3. AC5 离线复算、自检与交接。依赖现行实现和已发布合同，无需在线环境。

## DEV self-check 与交接

- AC1–2。通过 `rg`、`sed`、`cat` 走读路由、字段、文案、页面和鉴权。五页、三类记录分别对照。网页停机提交四舍五入的分钟数，公共接口按输入保存。网页保养项目必选，公共新增可省略。日期以查询时上海业务日为准。主会话补充的项目、列顺序和名称已纳入示例。
- AC3–4。对照发布合同、后端路由、模型和迁移。五表逻辑关系不推断外键。配置与正式资源名不同，隐藏别名排除在公开计数外。未发现需改变本次范围的冲突。检索时 services/type_configs.py 路径不存在，改用实际 api/records.py、models/type_configs.py、服务目录和合同核对。
- AC1–5。仓库根运行 `python3 -` 内联标准库断言，退出 0。逐版检查九章、两个 Mermaid 块、表格列数、相对链接和 HTML 锚点、目录互链、尾空白与敏感路径标记。用 json.loads 解析每版四个 JSON 块，核对成功节选与双语三份请求一致性，比较 OpenAPI 必填与允许的顶层键，核数 16 路径、19 操作和专用 GET。用 datetime 复算 25、18 分钟及五组到期日，列表切片复算两组分页。示例请求仅静态核对，未运行完整服务校验器。
- `git diff --check -- platform-world/docs`、`git diff --stat -- platform-world/docs`、`git status --short -- platform-world/docs platform-world/plans/ARCH-MAINT-007*`、`shasum -a 256 platform-world/docs/{maintenance-management-guide*,README*}.md` 均退出 0。两个目录各新增一行，未跟踪的两份手册另行读取核验。
- 无返工记录。未改代码、合同、配置、数据库、其他任务或索引。未提交、联网、启动服务、发请求、写数据或重做联测。未渲染图或操作浏览器。历史数据、项目数量、ID 和跨日状态不能当作其他环境固定预期。目标环境可用性未验证。主会话负责计划索引和独立验证交接，终验待 Human Owner。

### 交付快照

仅本 tasks.md 与以下四个文件属于本角色写入面。请独立核对 AC1–5。

- `platform-world/docs/README.md` SHA-256 `d2ec3b99d7bc30ed78777111f740f7c64fbcaa27cf2113b8e84a21625d08d621`
- `platform-world/docs/README.zh-CN.md` SHA-256 `92e5c5654c21f7b5ce22771359f46ea00446fdab60c6b625bd7f6c50c869d52f`
- `platform-world/docs/maintenance-management-guide.md` SHA-256 `e42f8a908b55ddcfcfb3af196d2553d300b3841cafd2fc1a938279f3e9fda80b`
- `platform-world/docs/maintenance-management-guide.zh-CN.md` SHA-256 `02563409ab4c1f7efe0baf461964436be8c0530902ecdecafdc90c1e4c19de52`

无临时资源。
