Task ID: ARCH-MULTI-003
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 正式工作树已整合，交 fresh-context Verification 按 AC01–AC06 复核
Updated: 2026-12-03 Asia/Shanghai

# 三界导航、架构总图与 AIW 规划 · Development

按获批 [r1 规格](spec.md) 实施。批准登记后规格 SHA-256 为 `24166ae5aeaa319874831de1e70a52caf003e831c066adfc86ae55730e15e1fb`。交付是正式工作树中的未提交文档，基线 HEAD `ea586901fb573a068ea17403ae288b1bd720da40`。根 PLAN 的本任务登记行及根任务目录机械同步交协调者。

## Development 自检

| AC | 实际检查和结果 |
| --- | --- |
| AC01 | 对照正式树和三界 README/PLAN，核对根双语 README、PLAN、ROADMAP 的同语种入口。仓库地图列出 PW 的 Python/C#、JavaScript、TypeScript 文档占位和部署，AW 的 DAA、SMA、DS、CU、共享库、Studio 和各语言 FF 工程，C++ 明示规划，AIW 明示文档状态。根 CODE_INDEX 的现行入口指向真实目录与文档。 |
| AC02 | 对照双语职责、时间、验收条件、图例和边标签。ROADMAP 主图分别显示 AW 的 Studio 和运行时源码、三界各自的实例与部署绑定，PW/AIW 按需选用，FFS 往返待联验。两组 EN/ZH 图实际解析的节点、分组、边方向、线型与节点类别一致。§4 两块历史 CA Mermaid 为基线原字节并在前面明确标记 2026-11-05，§2.2 原快照表逐行一致。渲染证据详见下节。 |
| AC03 | 在 macOS 正式树用 Python 检查候选 16 文件内的 684 个本地 Markdown 链接出现位置及 Markdown 锚点，均解析。七处 AGENTS 前端链接、PW 部署入口与根 CHANGELOG pair 可达。源地图路径、DS runtime、FFS 兼容入口存在；根旧 tools/runtime/field-flow/control-agent、旧 AW control-agent 均不存在。AW 操作以及 PW 验证通过项目入口定位，根 README 不再重复执行命令。根 docs 索引仅核对其现行部署跳转。 |
| AC04 | 核对 PW r2 最终验收、DAA-010 r8 Mac 受控及 DAA-021 r1 冷态漂移、SMA-001 r3 专用 dev GET→POST 及 SMA-012 r1 隔离 macOS 回环/浏览器/启用后启动、FFS 部分原生、FF-006 r1 局部独立 QA 的实际记录。PW 21 个迁入任务及本次 PW 归位任务的原文件未改，AW 原计划和各任务记录未改。根原任务状态和角色链接逐行保留，移除过时的“当前快照”总括，仅将 ARCH-MULTI-002 原行标题标为历史。 |
| AC05 | AIW README/PLAN/docs/plans 的 8 个既有文件完整互链、对应语言跳转和共享契约入口可达。首个只读分析试点、获授权或脱敏输入、结果复核与失败验证写入 PLAN。Python、FastAPI、FF 使用均有范围条件，模型、存储、部署、用例和数据范围依后续真实立项。AIW 仍仅有文档，未添源码、依赖或任务空包。 |
| AC06 | `git diff --name-only HEAD` 仅列所批准的 16 份正式文档。逆向替换 AGENTS 的路径、工具段与初始化链接后逐字等同基线，第 6 节及其他规则原样。对公共契约、原 docs、PW/AW、根任务目录运行 `git diff --quiet HEAD -- <paths>` 退出 0。 `git diff --check` 退出 0。运行状态沿用引用证据，本次没有运行项目服务、Docker、数据库、设备或发布。 |

## Mermaid 验证

在 macOS 使用 Google Chrome `158.0.8127.89` 与本机预装 VS Code Office Viewer `4.2.3` Mermaid bundle（SHA-256 `70137e77bb273bb2ef972b86e8b0400cca8be53cb25bfc45911a186dc98665de`）。协调者探测时沙箱内 Chrome 为 exit 134，本轮使用获准的本机离线 headless 执行。脚本禁用网络解析及后台联网，以任务内独立 profile 运行。执行 `python3 .local/ARCH-MULTI-003/renderer/check-mermaid.py .local/ARCH-MULTI-003/renderer/dev-run`，退出 0。使用实际 Mermaid `parse`、`render`，非法输入对照被拒绝，4 块生成非空 flowchart SVG。四块内容（含末尾换行）如下。

| 来源 | 块 | SHA-256 | SVG 字符数 |
| --- | --- | --- | --- |
| ROADMAP.md | 1 | `70851c56828e66fe6145e8cbd4799a96e2c9515621fff85e485851ddf49e503b` | 53310 |
| ROADMAP.md | 2 | `a598de3b7a3ce4b4bcfda52cc459a1297b3e3c1054337cfe640935c280acda60` | 26691 |
| ROADMAP.zh-CN.md | 1 | `5e433c91f636b35ac21a6c75d31ac15dbcb750a6b5430c9c52a4c6c2a67d50ad` | 51890 |
| ROADMAP.zh-CN.md | 2 | `d1f6fc622eb5a32fb1915b05e864d07ddd06c232cbda6c3ab31bcfc0b10d570f` | 26289 |

结果 JSON SHA-256 `f42fab156fc472fa4077ea4b8d917645cef1c266e5e50458c623e1da27c20fa1`。渲染是本地语法和图结构证据，未测试托管平台对图的显示差异。

## 交付文件 SHA-256

```text
ab4f141fa154df843efd5feab9f6ebc055aada7866e9d08de0a41645e90ce056 AGENTS.md
22b1eba8923f47ab3e3eeefca28bcba0718ce528669a6ac76ab6f28ea85cabec CODE_INDEX.md
69f594affd8d669eddb3f107123368ca0f9a7826907e89f8d99ea43745875558 PLAN.md
63d879a4c0f5a46c02cda53e97f5ee5bb9d045f33a4866054fbd3e1440820b48 PLAN.zh-CN.md
7ed35ab527d355f29c90298da535b547b806ff59f427042946b0e83c89ceffb9 README.md
003f340f7445f457a5d02b8e10007abf8f16b1247a41e7a0ff089bf260ed54cb README.zh-CN.md
13d6ba36deda7b751e2ae2bddf8510876b696cf2d9e969720b21077c63aa0432 ROADMAP.md
f122cfe6f03d29227567df3160327647c8baf89270a53b27c012fdff5e3b0d04 ROADMAP.zh-CN.md
9bbdea0942068de70dfed8ffc206d9398cb611771b5215a5dc0c7116eb2c9854 ai-world/PLAN.md
8c9c3384bfb7d413bcb3d78ff71fac34806a36585739e575be20e95b0b92615f ai-world/PLAN.zh-CN.md
b2bed1a07d30086351dc9b40ff33f1933afb7d76bd20312e61395d16e8020b59 ai-world/README.md
7a9b621adc2de062f70022f986a46b85776ffe99a57c6e52ad2394cdebad296d ai-world/README.zh-CN.md
06d27aa5ea40fefa696e12c69def01492bd3fddfa1f5404855b299754b1a222c ai-world/docs/README.md
45a31e56cab0484ec45d88ee281b42a5a44ea6cbf839c798af4fa3855de7fc81 ai-world/docs/README.zh-CN.md
83793fa649137007e39fc4ab6305300f86ca58616550e5cdd87f2470b20f24b4 ai-world/plans/README.md
71e02d93fa72436f4b943ac45ed0fd85977a759db8b07d87d918c48e6781c306 ai-world/plans/README.zh-CN.md
```

## 资源与交接

本次文档已整合，交 fresh-context Verification。没有本任务启动的项目服务或须保留运行的进程。创建的 Development 校对脚本、日志保留在 `.local/ARCH-MULTI-003/dev/`，独立渲染 HTML、JSON、日志和 Chrome profile 保留于 `.local/ARCH-MULTI-003/renderer/dev-run/`，等待独立复核和 Human Owner 验收之后按归属回收。 `lsof -nP +D` 对渲染目录未发现持有进程。协调端的 renderer 工具或其他任务资源未清理。
