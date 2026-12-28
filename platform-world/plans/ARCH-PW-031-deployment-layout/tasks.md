Task ID: ARCH-PW-031
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，ARCH-PW-031 r1 正式工作树 2A、2B，待独立离线复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW 部署目录第二阶段整理
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-030

# 开发记录

依据 [r1 已批准范围](spec.md) 先保存公开文件基线，2A 更新手册、测试与引用，2B 调整内部模块和调用路径。按 AC01–04 只做离线复核，保持所有启动与配置入口，2C 待另批。

## 基线与两组差异

正式工作树 HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，未提交。原有修改、删除和未跟踪文件并存，不能将 Git 全量差异归入本任务。先用 Python shutil.copy2 保存 113 个公开文件到仓库根 `.local/ARCH-PW-031/before/`，保留原路径。下列 77 个交付目标含 32 个原名迁移，另有本记录，协调者维护的索引独立核算。

1. 2A（R01、02、04）。部署根 `install/dev/database-only/prod/configuration/permissions/sources/storage/troubleshooting/linux-prod/windows/windows-csharp` 的 .md 和 .zh-CN.md 移到 docs/。bootstrap、dev、sources 三份 .test.mjs 移到 tests/。重设测试模块相对基准，前两份指向部署根，sources 指向 PW 根。实际创建临时文件的用例使用 031 下唯一子目录，009 和 010 的 model 字符串只作未执行的模型输入。
2. 同步双语引用。部署根 README、linux-dev，三组合 README、standalone/python-typescript/README、windows/{README,external}，PW 及两前后端 README，PW docs/{backend-configuration-guide,python-typescript-development,python-typescript-operations}，runtime/README。根 CODE_INDEX.md 同步两组路径。仅修两组合 python-typescript 和 csharp-javascript 的 .env.prod.example、backend-csharp/.env.docker.prod.example 与两前端 .env.production.example 权限手册注释。
3. 2B（R03）。bootstrap、bind、project、storage、prepare 五份 .mjs 移入 lib/，修正 dev、database-only、init-db、sources 四个根 .mjs、windows/database.mjs 与上述 tests 三份的路径。基于模块文件定位 windows/common.mjs、部署根 mysql-policy.json、python-typescript/app.env.example、仓库 runtime 和 PW 构建根。生产行为无改动。

## DEV 自检与返工

- AC01、02、04。在仓库根运行 `python3 -B .local/ARCH-PW-031/check.py`，退出 0。按前态迁移映射核对文档内容、命令块、标题、显式锚点、语言互链和相对目标，880 处部署相关链接、156 处部署章节引用，86 处相对模块导入可解析，23 个 Shell、PowerShell 与 Compose 文件未变，5 份示例除注释路径外一致。用 rg 核对现行路径、源码读取和切片，核对总览及 linux-dev 保留。范围内 `git diff --check` 退出 0，前态比对另查未跟踪内容新增空白。
- AC02。在 platform-world/deployment 用 Node v22.19.0 对 `lib/*.mjs tests/*.mjs dev.mjs database-only.mjs sources.mjs init-db.mjs windows/database.mjs` 逐文件执行 `node --check`，13 个均退出 0，最后变更的 sources 测试另复查语法退出 0。
- AC03。首轮三条测试均退出 1，因二次枚举旧目录遗漏测试导入，已改为指向 lib/ 并更新文本读取。随后 sources 第 8 项退出失败，前态 VM 缺少当前入口使用的 unusedProject 等依赖，报 ReferenceError。协调者与 PM 确认按 R02、R03、AC03 仅补足切片上下文，传入 projectOptions、isIPv4、randomBytes 及使用模拟空库存查询的 unusedProject，保留真实 prepare、所有断言及故障注入。最终在部署根执行结果如下。

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `node --test tests/sources.test.mjs` | 0 | 10/10，镜像与构建输出来自模拟函数 |
| `node --test --test-name-pattern="^ARCH-PW-028 create probes" tests/dev.test.mjs` | 0 | 命中 1/1，覆盖两组合 |
| `node --test tests/bootstrap.test.mjs` | 0 | 4/4，合成站点已定向删除 |

## Developer handoff

ARCH-PW-031 r1 2A、2B 已整合到上述正式工作树，请独立 Verification 按同一前态和 AC01–04 复核。旧手册书签需要在文件名前加 docs/，片段保留，历史任务引用不更新。未运行全量 Dev、Docker、联网、构建、服务、真实配置或数据库操作，未触碰实例和 2C，未验证目标机运行可用性。无提交。测试临时目录和写入辅助脚本已回收，保留 `.local/ARCH-PW-031/before/`、同级只读检查 check.py 及其映射 layout.py 供复核，终验并确认无需复核后由协调者定向回收。原有 r1/ 计时资源由协调者管理。
