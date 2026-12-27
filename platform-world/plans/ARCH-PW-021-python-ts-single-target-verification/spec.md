Task ID: ARCH-PW-021
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 r1 执行一次 Mac 配置及现场验证窗口后交独立 QA。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac Python + TS 仅用主库配置浏览四组数据
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-020

# 删除重复目标配置并验证四个默认页

Human Owner 原话「接下来把 Python 源码 .env 里的重复目标配置去掉，用 Python + TS 实际验证一下这四个模块，控制好测试范围，保留原库和回退条件，C# 暂缓。」

沿用 [018 r3](../ARCH-PW-018-database-only-naming-and-daily-use/spec.md#r3-review) 的一次启停流程，验证 [020 r2](../ARCH-PW-020-python-database-target-validation/spec.md#r2-review) 在[宿主源码入口](../../backend-python/README.zh-CN.md)的实际效果。只申请以下一个窗口。

## AC01 仅移除一个生效项

确认两端、原命名卷库、采集端和其他写入方保持停止。通过管理器核登记并仅启新 bind 组一次，沿用日常账号只读核回环 3307、原库名、实际主体、上海偏移和新 UUID 与登记一致。无绑定浏览不能独立识别同名换实例或主库本身配错，核错即停。

限 `platform-world/backend-python/.env`。核无进程或模块档案覆盖，原活动 `PW_TARGET_JSON` 与新库相符且可恢复。仅在原位置注释该行，确认有效目标为空、两个模块仍开启。保留 MYSQL_*、原外置注释、范围、权限及其余内容，禁止复制整份配置或记录原值。保留这行私有注释供撤回。未绑定时受保护的上报、写入及维护不能依赖本次浏览配置，不测试这些路径。

## AC02 一次登录和四页读取

按 018 §4 启动正式源码 `uv run run.py` 与 `pnpm dev --host 127.0.0.1 --strictPort` 各一次，确认仅回环 8000、5191，无测试、模拟或外联。通知 Owner 在独立隐私窗口亲自登录管理员一次，随后只依次访问下表首屏，核首轮必要 GET、响应状态和页面对应显示，随即离页。

| 默认页 | 代表请求与显示 |
| --- | --- |
| 过程监控 `/monitor/temperature` | 默认上下文、history-curves 与曲线 |
| 设备状态 `/equipment/production-parameters` | latest-cards 与卡片 |
| 能耗管理 `/monitor/consumption` | 默认表计及曲线组、samples、summary 与图表 |
| 采集数据 `/acquisition-data/realtime` | latest/browse 与列表 |

逐页区分有数据、成功为空、缺前置条件、无权、部分失败、失败和未测。只收到选项或 HTTP 200 不算已显示数据。不给空结果补数据，不固定请求数量，不改筛选、不刷新、不留业务值、参数、令牌或截图。禁止提交退出、业务写入、启采集、改代码或权限、触碰原库和外置库、扩到其他页面或 C#。

## AC03 停回、撤回与交接

销毁隐私会话及资料，令牌未吊销，过期前可能仍有效。依次停回 TS、Python，确认无其他使用方后由管理器停回新库，核端口释放。通过则保留精简配置。身份异常、配置失效、意外写入或结果不明立即停回，不重试。未通过时停端后核无并发修改，仅撤回本次注释并核原配置恢复，冲突则保留现场报告。保留原容器、卷网、配置及新库资产，写入或未知须冻结对账，旧库恢复另批。

批准 r1 后 Development 按 backend-arch 和既有部署流程执行，仅在 `.local/ARCH-PW-021/` 保留必要脱敏证据，交独立 fresh-context QA 复核同一证据，不重开现场。终验后按归属定向清退。本稿无临时资源。

## r1 批准记录

送审稿 SHA-256 为 `2be641dda6e8159156f09762e3f1434015703e8d4ebd1eff01864ebc63ae73c8`。

Human Owner 原话「批准 ARCH-PW-021 r1，采集端和其他写入方保持停止」。

### r1 后续窗口批准补录

补录前规格 SHA-256 为 `ff80ab4b44d244024e1d3c1377ac86bf208015b94bc9518dfcd58b29d5dbb8a2`。Human Owner 依次明确批准以下窗口。

1. 修正窗「批准 021 r1 修正后一次新窗口，继续停写」。
2. 仅能耗补验「批准只补能耗一次，继续停写」。
3. 前台能耗补验「批准一次前台能耗补验，继续停写」。

第 3 项同窗补充原话「按你的建议，临时注释 PW_TARGET_JSON，启动新库和 Python + TS，我自己打开能耗统计页面，让总部署检查实际接口响应和后端日志。只验证能耗管理，其他三个模块不要重复验证了。」

沿用 AC01–03，限本窗能耗首屏相关接口响应及后端日志的脱敏观察，复用其他三页已有证据。本次补录不增加窗口或授权重试。
