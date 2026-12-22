Task ID: ARCH-DOC-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式工作树 DEV1 已整合，交 fresh-context Verification 按 AC1–3 独立复核。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 开发交接

2026-12-22，按 [r1 批准稿](spec.md) 的 R1–R3 更新下列 17 份正文和本文件。正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交。基线包含 DOC-003、BE-024/025 等既有修改。以下为编辑前逐文件 cat 留存文本和交接回读文本的 shasum -a 256，均排除含 ARCH-DOC-004 的机械行，PW PLAN 另排除含 ARCH-BE-025 r1 的并行表行。主会话维护的根 PLAN、plans/README 四行不属于本次正文，后者两文件未写。逐行核对仅有计划内增量，PW PLAN 两行从 owner_approved 变为 developer_handoff，保留并行结果。

| 文件 | 开始前 | DEV1 |
| --- | --- | --- |
| AGENTS.md | f6041e5021b35e607e04494dfb764d5dafaeca03cd6e397034e5e08c3f6bc965 | e2192dcd4ff983acb7792fcd18bebf80d0feb7a709fb2822d122dcf9b6bc987e |
| README.md | b713c17fccf54e33fbeb7306d4f3894dbf0664bd1302374707d9dcefeaffe730 | f3dbceb2c26a4c1b4dcfc6330ff4f7d2c71854e190d1ba13e2c2d984204e791c |
| README.zh-CN.md | 2806480bb2e087e142c99afc398a6f934f1ea15c4971413dd295e8288b471768 | 0137c120c0b3d347abe9b2efba1b543156e9b2e38d7ff1fe6d2d7bae9fdc8770 |
| ROADMAP.md | aa0652cc7a5e37bb69ae682c36ec0388e709050b8936aeefad928ea618d8025e | df9e30d3234d14e57443b6c594630346011619cccd0e8543d7bd01fbe45ff02b |
| ROADMAP.zh-CN.md | 97d09f2fc232edcd22f2b9c238795168e683b1ace1d80aff348fc8aa99038fcb | 4f85cdaa2e77449f536844684485a862005a810030089876db4bbdb55f366834 |
| PLAN.md | b4955080d850118cad358f88d0b7cb6fa500becf3ce9ec1c84ca9668d2a0df30 | aedd2c89f37ad51fec3b3549319c381bcb308d10faf2da0f11a6b54ce39a206d |
| PLAN.zh-CN.md | d07be2017d4e3a0b4c4704c021a3e32b4f67efaec2b5a6cafbc822fcc73398d7 | 1be1aa952a72c99f039e8528d4076bb6ffdaf53d59a06b9ed90c1b36e3209592 |
| platform-world/README.md | 3999a3667b3d61d296aeef30ce5c3cae5891c91d742fab8510f0dc2b219a82e0 | 1e6f8d8935e2061d8697e55232bc51d32af11d8a00adcc76521c8eda20c74dd9 |
| platform-world/README.zh-CN.md | 671234f132b741336b271a1bbb95b3650284b1334b72d3b59ef6539aec1c21cf | 0d62107c0bda2e4b97fe648f66149d422d84585d4fba6e9f4187003fe7dccbe1 |
| platform-world/PLAN.md | b25eba196af31cf7656e6b3a0c7398682b0f55b8bfe5d9f07c110a59d4ec836a | f00f1d4b90c62c0e0c8c24f02d79265259248ee50801cc2e3f081c3a7a528d27 |
| platform-world/PLAN.zh-CN.md | 4043355cec25ae2e7b3cd39ce7025d657c5e701bc8c218d3606a5f3b4243ab59 | f5b1086f9e61a144eddbf66d7e74db60de456875c052ff46c7d67109c7f25d6f |
| platform-world/backend-python/README.md | 1ac75f1b61a51e663892ec8d033e9b72c0437007eaeb885412a827bcb7885a0d | 7841101c5f983fabd3f71e936d74f2d9c40822552056a744f1d2a5146dac694c |
| platform-world/backend-python/README.zh-CN.md | 9ba677fe49be7e70d2be487ba242647eb19e4a77234bac13b841b50edf583440 | 7fbcdc902a02cfd60a7b9d7fa94830e6a248ea73b2f3516c5c86cde27b1dcf9d |
| platform-world/backend-python/app/README.md | a1b5ad90ce55e7397fc19be85fe3ae1e8e1e38e096bf628c9213389439378402 | 9faad8a0033d83e4c4519f4423eaf107496daabce3c15790820a97d3c2d5264f |
| platform-world/backend-python/app/README.zh-CN.md | 3b581f789474e00013e2407ccf5a8deb375680e16150077e71a662674d527ce4 | 717b788291b4e80b4ac22f34996c95e35e8d9fe9dcb21f3f0fde02426ba9f814 |
| platform-world/backend-csharp/README.md | ad364acf276c8b509ad457b32e61430459dbb14bff630616cbd4f3254fe53c42 | 31aba5b52509c7223b3f44cd475f6d889c5bc07dd9dcf894200f9ec0facf9ef9 |
| platform-world/backend-csharp/README.zh-CN.md | 37bcb050088051adf3873d07ed9fc6e7556abc3ea27815328d794af0bf8f632e | be78b9f694b9b8f42e88cf34180a2ce610d14b32559334b921c3c4e170e98bbf |

## DEV 自检

- AC1 逐段对读双语正文、ROADMAP 图表及 PW PLAN 的 FE-016、BE-020–025 行。AGENTS 限定 PW 验证方向、单次提交、会话和共库规则。根 README、PLAN 区分当前两端默认 Python 与目标配对，ROADMAP 修正阶段和图示，保留 2026-11-05 快照。PW README、PLAN 说明分版验证和单方写权限。Python 两级入口区分迁移与补表，核读 app/schema_maintenance/services/async_schema.py 的 Base.metadata.sorted_tables 与 table.create。C# 入口限制 BE-024 初始化和匿名 Plan。FE-016、020、022、023 已验收，021 草案，024 仅 A+B 验收且 C 暂停。交接复读 BE-025 tasks.md 为 developer_handoff，仅 A+B 获批，两套隔离验证库，用户维护仅归 Python。
- AC2 PM 单独完成 R4。git diff --stat -- platform-world/plans/ARCH-BE-022* 仅 spec 新增 6 行，旧 tasks、checklist 未改。sed '26,31d' platform-world/plans/ARCH-BE-022*/spec.md | shasum -a 256 得原 r2 的 768482cf679b5d8aca7fd29c23c20d3f173f87c8035a4771051eea6657c5e5bc。复核取代独立库与 TS 排期条款，保留 R02 接入、授权、锁查、回查、5190 审批和回退核账前提。
- 上述命令及 git diff --check -- 上表所列正文与 BE-022 spec 均退出 0。python3 - 以 pathlib 对正文、BE-022 spec 和本单所有 md 的相对 Markdown 链接逐个检查路径存在性，不含锚点，首次 heredoc 结束符多余空格退出 1，修正重跑 0，无缺失。新增文件用 git diff --no-index --check /dev/null 分别检查，差异退出 1、无空白诊断。
- AC3 只做静态文档自检，未操作配置、代码、服务、Docker、数据库、迁移或发布。目标默认 5191、5190 仍指向 8000。隔离验证不能证明真实 dev 接入、写入或全量兼容。实际接入、写入、迁移、切换各需另批。并行工作可能使摘要漂移，复核时逐段区分归属，回退仅撤本单增量。

无临时资源。
