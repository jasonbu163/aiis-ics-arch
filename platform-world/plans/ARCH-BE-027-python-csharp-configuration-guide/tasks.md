Task ID: ARCH-BE-027
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-027 r1 正式工作树文档候选，交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: PW Python 与 C# 后端配置对照说明
Owner: Platform World

## 范围和实施

Human Owner「批准 ARCH-BE-027 r1，仅文档与索引」。[spec.md](spec.md) 批准后 SHA-256 为 `0533b389b6057c9067975f50cacabd21b78e9b42ddfb58a5a3419b0fa451a376`。基于正式工作树 HEAD `170186511a71172e9e88b63e895ea77324f19158`，未提交。按 aiis、project-governance 和根流程，仅写下列八份产品文档与本 tasks.md，协调者另管任务索引，保护其他并行差异。

1. 核对 Python settings.py、三份后端模板、两端前端模板、database-only 开发和生产叠加、TS/JS 开发及生产和独立包 Compose。按启动位置区分插值、注入、只读挂载。
2. 核对 C# Program.cs、工程 ID、appsettings、launchSettings、Configuration 下的来源与启动校验、SharedDatabase、两端时间工具及 025/026 公开规格。说明同账号并发与项目权限要求、Mac 路径、预检四项与运行口令的区别。并发说明链接协调者核实的 MySQL 官方依据。
3. 双语指南分别给出宿主机覆盖、容器地址、隔离配置冲突的纸面案例。各 README 仅增同语言入口一行和空行。

## DEV self-check

以下命令在 platform-world 运行。公开文件用 cat、rg 静态对照。git diff --stat 与下列 diff 检查均退出 0，六份 README 共增 12 行。新增指南单独读取检查，未跟踪文件不依赖 git diff 覆盖。首次逐序比较因翻译词序不同退出 1，核对差别后对行内代码保留次数排序，链接仍按顺序比较。下列 Python 仅作 Markdown 文本检查，退出 0，每版 27 个相对链接、85 个行内代码片段，另有 6 个同语言入口。脱敏正则与人工检查未见真实凭据、账号值或连接串。未联网验证外链。

```sh
git diff --check -- {backend-python,backend-csharp,docs}/README*.md
python3 - <<'PY'
from pathlib import Path
import re
pairs=[]
for s in ('','.zh-CN'):
 g=Path('docs/backend-configuration-guide'+s+'.md')
 body=g.read_text()
 links=re.findall(r'\]\((?!https:)([^)]+)\)',body)
 for l in links: assert (g.parent/l).is_file(),l
 for d in ('docs','backend-python','backend-csharp'):
  p=Path(d)/('README'+s+'.md')
  refs=re.findall(r'\]\(([^)]*backend-configuration-guide[^)]*)\)',p.read_text())
  assert len(refs)==1 and (p.parent/refs[0]).samefile(g)
 assert not re.search(r'(?i)(password|jwt_secret_key|keybase64|connectionstring)\s*[=:]\s*\S|[ \t]+$',body,re.M)
 pairs.append((re.findall(r'`([^`]+)`',body),[l.replace('.zh-CN','') for l in links]))
 print(g,len(links),len(pairs[-1][0]))
assert sorted(pairs[0][0])==sorted(pairs[1][0]) and pairs[0][1]==pairs[1][1]
PY
```

## developer_handoff

候选文件与 SHA-256，以下 shasum 命令退出 0。请独立核对 AC1–AC3、当前 diff 和新增文件，并由 Verification 创建 checklist.md。此处不含 QA 或终验结论。

```text
shasum -a 256 docs/backend-configuration-guide*.md {backend-python,backend-csharp,docs}/README*.md
4029a8ae74c9b8a0ae83bed8a4c12f37d4e4e258c71d84b157ab6bd48485d51f  docs/backend-configuration-guide.md
37647009421156dd472cc4bab71d5cd321e33876b5cf9bb0d60224fcbdd794c1  docs/backend-configuration-guide.zh-CN.md
f629d8d44c0200b4125b5592c764eca3b47dc65c202e87d728106298fd9bff58  backend-python/README.md
8175a15237a39f58d043d209b9c362748a4b7b0511277832ca0ee9d0ac31fda0  backend-python/README.zh-CN.md
7cc09b7886b49402020c452e1e5f94635ce069ec5e966ebf192483f5dbdd4691  backend-csharp/README.md
c3d2bd2ec445a587ef205b24aa77805bd75bac6bc8e48cedb58f199108438385  backend-csharp/README.zh-CN.md
7271cbbda8332f17b18360bc6b5be663837439083971c31edc993232e4bb4e66  docs/README.md
22aa9a4b35571411f495ba17bcb06eabea90834e15c6fe393d131bb53f102c21  docs/README.zh-CN.md
```

正式文档已整合可读。仅静态核对，未读真实环境文件、秘密、数据或 025 本地状态，未启动应用、容器、测试或 Compose 配置解析，未连库、改权、切换或发布。示例端口、授权与草案状态可能随环境或后续审批变化，不能据此判断真实目标可用。回退仅移除本次双语指南与六处链接增量，保留并行修改及任务记录。

无临时资源。
