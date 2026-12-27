Task ID: ARCH-PW-019
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Human Owner，待批一次管理员登录和菜单首屏只读盘点。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac Python + TS 源码管理员页面首屏加载盘点
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018

# 管理员页面首屏加载盘点

Human Owner 原话「你来每个页面都测一下是不是都加载出来吧。然后给出一个盘点报告。」建议一次批准以下完整窗口。只核当前配置下页面是否可用，无业务操作、修复或重测。

## 1. 入口清单

按 [Registry](../../frontend-typescript/src/app/moduleRegistry.ts) 和各模块 manifest 的可见叶路由，协调方确认前端已采用排班，预计 **36 页**。逐项与登录后实际菜单及[路由权限](../../frontend-typescript/src/router/index.ts)核对。下表花括号内每项各一页。

| 模块 | 候选入口 | 页数 |
| --- | --- | ---: |
| 过程监控 | `/monitor/{temperature,drive,cleaning,observations/admin,observations/data}` | 5 |
| 设备状态 | `/equipment/{production-parameters,drive,temperature,cleaning,observations/admin,observations/data}` | 6 |
| 能耗管理 | `/monitor/consumption`、`/auxiliary/price`、`/energy/observations/{data,admin}` | 4 |
| 采集数据 | `/acquisition-data/{realtime,history,sources}` | 3 |
| 计划、报工 | `/plan/{list,shared-fields,local-fields}`、`/performance/{list,shared-fields,local-fields}` | 6 |
| 排班 | `/scheduling/{calendar,records,config}` | 3 |
| 质量 | `/quality/{list,local-fields,spc}` | 3 |
| 维保 | `/auxiliary/stop`、`/maintenance/{faults,log,fields,types}` | 5 |
| 系统 | `/system/user` | 1 |

不计登录、父菜单、重定向、隐藏的班次与质量旧链接、禁用的 dashboard 和示例模块。缺项列明无权、未启用或原因待核，不直输受限地址绕过菜单。未识别新增项先列未测。

## 2. 一次窗口

1. **就绪。** 仅核当前有效配置和已登记新 bind 目标的身份、挂载、UUID、回环 3307 与应用来源。使用现有日常账号，不改授权。按 [018](../ARCH-PW-018-database-only-naming-and-daily-use/spec.md) 仅按需启新库及本机源码 8000、5191，核同源代理和真实 API，禁 mock。保持 OBSERVATION_ENABLED 和 PLC_FACTS_V2_ENABLED 关闭。原库、外置库、C#、现场设备和采集进程均不接触。身份、服务归属或只读边界不明则停。
2. **只登录一次。** 全新独立浏览器会话，先确认登录页可观察，再通知 Owner 本机输入已有管理员凭据。除一次登录 POST 外，仅允许本机页面资源和确认只读的首屏请求。日常账号具备写权，导航前核挂载路径，拦截写请求和外联，不读取请求体。挂载即写、主动触发现场访问或无法确认安全的页面直接标未测。禁止退出接口、刷新令牌、编辑、选设备、试连接、导入导出及任何业务操作。
3. **逐页一次。** 登录默认页计入。只经菜单切换，核路由、页面专属主体、加载结束、必要接口状态和空态或错误提示。每页最多等 15 秒，不手动刷新。过程曲线、设备卡片、能耗曲线可能每 5 秒自动读取，只观察首轮并及时离开，不等待网络永久空闲。采集页限读已有记录和配置。会话失效、疑似写入或越界时停止，余项记未测。普通单页失败记录后继续。

## 3. 报告与收尾

Development 在 tasks.md 交付逐页脱敏表和总数。每页列模块、菜单名、静态路径、主体是否出现、必要请求的脱敏接口名及状态、结论和原因。结论互斥为加载成功有数据、加载成功空态、加载成功无需数据、部分失败、加载失败、无权、未测。仅以界面结构判断有无内容，无法确定则注明未知。禁止把空壳、错误提示或服务关闭当成无数据，不能仅凭开关推断失败原因。单列重点四组，统计候选数、实际可见数、已测及未测原因。页面故障属于报告发现，验收看覆盖和证据，不要求所有页面成功。

不采集业务值、登录信息、令牌、请求或响应正文、完整 URL、截图或原始控制台日志。销毁独立会话和资料目录，不调用会写黑名单的退出接口。仅停本次启动的 TS、Python 及新库，核正常停回，保护已有服务和两端数据。任务临时项限 `.local/ARCH-PW-019/`，按归属清退。独立 QA 仅复核脱敏证据，不重复现场。未批准实施。
