Task ID: ARCH-REL-002
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Handoff: 正式工作树 r1 双语设计及索引交 fresh-context Verification 独立复核 AC01–AC05。

# ARCH-REL-002 r1 开发记录

依据 [已批准规格](spec.md)。正式工作树 HEAD 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，本次交接为工作树文件，未提交。Development 仅新增[英文设计](../../docs/multiplatform-build-and-delivery.md)、[中文设计](../../docs/multiplatform-build-and-delivery.zh-CN.md)、本记录，在 [英文目录](../../docs/README.md)和[中文目录](../../docs/README.zh-CN.md)各新增一行。PM 与协调者的规格、根索引分开维护。

## 实施与 DEV 自检

1. AC01、AC05。核对批准边界后按同一结构写两份规划，先列版本和触发规则，再列当前证据、模拟清单及后续批准。目录仅增加链接。逐节对读，五节及表格决策一致。
2. AC02。按 R1、R2 纸面推演。手动选 tag 仍只有临时 Artifact。正式 tag、获批 commit、全部必选合格才允许授权汇总创建草稿。缺 Linux 阻断整批。同名重跑停止覆盖，只有 Owner 可公开。未触发实际作业。
3. AC03。按 R3 查四个 Tauri 配置和 Vite 别名，SMA 默认配置引用编译目录，DAA 导出存在非 Unix 限制，FFS 保留旧标识，DS 未开启 bundle 且原生脚本限定 Apple Silicon。Field Flow Rust 仍依赖 Unix 通信、锁与信号。对照 PW 说明确认静态资源复用约束。原生验证、许可及平台基线待独立批准。
4. AC04。按 R4 逐项对照三份 SMA 假想包与摘要行，错 commit 或摘要拒绝并隔离，夹带现场数据隔离整批并调查，数据不兼容停止降级并另批恢复。校验的是示例之间的一致性，未生成包或计算真实包摘要。

在仓库根执行的本地检查如下，均退出 0。源码另以 `rg` 只读核对正文所链路径、FFS 兼容入口、SMA 自启及 Field Flow 锁与信号。

```sh
git status --short -uall -- docs
git diff --stat -- docs
rg -n 'active|snap7|native-s7|identifier|version' automation-world/*/src-tauri/tauri.conf.json
rg -l 'console-ui/src/ui' automation-world/*/vite.config.ts
git rev-parse HEAD && git diff --check -- docs/README*.md && shasum -a 256 docs/{README,multiplatform-build-and-delivery}*.md plans/ARCH-REL-002*/spec.md
```

两份目录各加一行，新增文档另以只读内存检查覆盖。候选 SHA-256 按上面命令顺序如下。

```text
be7ee5d9a7f64fd80e61154be0ae1e755692ec6ee09cad8757a3d0b8bb2eef35  docs/README.md
b4ecd3bd5adc4f7b560d2a23b9e117083c600af2a4295178d620bee320ec0e56  docs/README.zh-CN.md
95ba79e48bc749cf022adb8e03b326332455826119b6ba56f416fda5106fe79f  docs/multiplatform-build-and-delivery.md
b31479a4c2e68cec6674f94a6e14599f20fb4978d1a4f73740762cca96ed004d  docs/multiplatform-build-and-delivery.zh-CN.md
c45eb14b5ad5036c2aae5bab85ef0a3cf6e7f55830bcf480f6cf61a9a252f616  spec.md
```

链接、锚点、目录、双语样例与字段检查退出 0，输出 `OK`。实际内联命令如下。

````sh
python3 -B - <<'PY'
from pathlib import Path
import json,re
blocks=[]
for f in sorted(Path('docs').glob('multiplatform-build-and-delivery*.md')):
 s=f.read_text()
 assert all(l.rstrip()==l for l in s.splitlines())
 for t in re.findall(r'\]\(([^)]+)\)',s):
  n,_,a=t.partition('#')
  p=f.parent/n
  assert p.is_file(),p
  if a: assert a in [h.lower().replace(' ','-') for h in re.findall('^## (.+)$',p.read_text(),re.M)],a
 for r in Path('docs').glob('README*.md'): assert r.read_text().count('('+f.name+')')==1
 b=re.findall(r'```(?:json|text)\n(.*?)\n```',s,re.S)
 assert len(b)==2
 blocks.append(b)
assert len(blocks)==2 and blocks[0]==blocks[1]
j=json.loads(b[0])
assert j['tag'][1:]==j['installer']==j['display']=='9.8.7'
assert j['example'] and j['verification']=='not-run'
assert len(j['packages'])==3
for p,t in zip(j['packages'],['windows-x64.exe','macos-arm64.dmg','linux-x64.deb']):
 assert p['file']=='aiis-sma-9.8.7-'+t and t.startswith(p['os']+'-'+p['arch'])
 assert p['bytes']>0 and re.fullmatch('[a-f0-9]{64}',p['sha256'])
assert b[1].splitlines()==[p['sha256']+'  '+p['file'] for p in j['packages']]
print('OK')
PY
````

## developer_handoff

请独立核对工作树上述五份 Development 文件、规格、当前差异和 AC01–AC05。无返工历史。只完成本地文档静态自检。未联网、未访问 GitHub，未改代码、配置和运行环境，未构建、安装、签名、部署或进行现场操作。无目标环境交付。未授予 QA 或终验结论。Development 无临时资源。
