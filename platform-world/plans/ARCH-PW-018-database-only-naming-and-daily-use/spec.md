Task ID: ARCH-PW-018
Revision: r3
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner → Development，按 r3 §7 执行一次四组读取验证后交独立 QA。r2 QA1 通过，待终验。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Mac 两个独立库的识别、托管组改名与 Python + TS 日常选库
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-011, ARCH-PW-017

# Mac 独立库命名与日常使用

当前已批准 [r3 四组数据读取](#r3-review)。§1–6 保留 r2 原文，[QA1](checklist.md#r2-qa1) 的改组、日常配置和一次退出提交结论独立保留，未终验，不复用其现场授权。

Human Owner 原话「可以，那就按你的建议先调整组名，再配置日常使用环境。日常开发库要能正常读写，直接用源码目录下的 .env 配置就好了，不要再单独搞一个 pw-local.env。让 PM 调整一版方案我先看看，保留原库和回退条件，C# 暂缓。」

本稿取代未批准的 r1（SHA-256 `66e2ad21825b9ed8c1322ce91d40f4f14e772164f7f10df06d669826a6cbabba`）。先改新组名并核实新网络，再设日常账号和两端各自的源码 `.env`。原组始终停机。

## 1. 两个组如何区分

| 当前 Compose 项目 | 日常称呼 | 处置 |
| --- | --- | --- |
| `aiis-ics-arch-database-only` | 旧库 · 回退保留 | 保留原容器、命名卷、网络及配置，不改名、不启动。 |
| `pw2d25b6332b3adb` | 新库 · 日常开发 | 已恢复的 bind 站点。仅通过管理器启停。改为 `aiis-ics-arch-database-only-bind`。 |

日常称呼只用于操作说明，不会改 Docker Desktop 显示。两者都使用宿主机 3307，禁止同时启动。旧组由[原 Compose](../../deployment/docker-compose.database-only.yml) 管理，改项目名会改变容器、网络和默认卷的归属，可能指向新空卷。保留原容器和回退关系期间不能原位更名。不得用通用 Compose 启动命令或 Desktop 的整组启动代替管理器。

<a id="r2-review"></a>

## 2. 先调整新库 Compose 项目名

[管理器](../../deployment/database-only.mjs) 当前仅接受随机项目名，显式传给 Compose 的 `-p` 决定项目。[登记](../../deployment/storage.mjs) 同时核项目标签、容器名、网络 ID、镜像、目录身份和 UUID。[独占检查](../../deployment/bind.mjs) 还覆盖已停止的容器。单改容器名、YAML、`db.env` 或 `storage.json` 都不可行，现有 rebuild 也不会改组名。

1. 先另批管理器兼容调整，限上述独立库管理入口、必要的登记校验及配套说明。仅对已登记的独立 bind 站点额外接受上述固定名，保留随机名和原有命令，不影响 Dev、Prod 或其他站点。仅定向离线核新旧名、冲突拒绝和登记不符拒绝。
2. 现场另批停写窗口。先确认新库有可恢复的新备份（011 临时备份已清退），核目标正常停止、站点独占锁、目录和 UUID、镜像及原网络，封存私有登记、原创建参数及凭据。新项目、容器和网络名称均须空闲。仅移除已核身份的**新库停机容器**，保留其原网络供改名撤回，绝不删除数据目录或旧库资产。按新项目名重建容器及专属网络，唯一挂载原 bind 目录，禁止初始化。先核非空目录及原 UUID，再启动核同库、同 UUID、模式 1、回环 3307。受锁更新项目名及新网络 ID，保留其余绑定，切换中断时禁止按半套登记启动。
3. 验收看实际 Compose 项目标签、Desktop 分组和管理器 status、stop、up。记录容器及网络 ID 变化，重新核 Docker 所见客户端来源。失败保持停写，确认归属后仅移除替换容器，按封存参数恢复新库原随机项目、网络和登记，复核同一目录及 UUID。不能确认则停机另议。撤回组名不启动旧库。验收后仅清理无依赖的新库前一网络和临时材料。

## 3. 再配置日常读写

1. **账号。** [017](../ARCH-PW-017-python-ts-source-bind-verification/spec.md) 的五表只读临时账号已删除。仅在新网络核准 Docker 所见的宿主来源后，由 DBA 创建一个来源受限的非 root 应用账号。按[日常单库授权](../../deployment/windows/external.zh-CN.md)仅对原名业务库授 SELECT、INSERT、UPDATE、DELETE，按实际通配规则处理下划线，核有效权限只覆盖该库。无全局实权、DDL、转授或额外角色，不用触发器定义者或迁移账号。Web 用户沿用现有角色和动作权限。登录查用户，退出向黑名单写入，过期清理会删除记录，计划保存涉及新增或更新及字段使用登记。单库 DML 允许改动真实开发数据。
2. **Python。** 修改前确认外置配置在本人已有私有保管处可完整恢复，缺失则暂停。仅改 [backend-python](../../backend-python/settings.py) 原有 `.env`，不另建环境文件或切换脚本。设 `PRIMARY_DATABASE=mysql`、`MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307`、已登记库名、专用账号口令和独立 JWT 密钥，root 必填项用无效占位。禁用测试、模拟、初始化和其他数据库。配置文件限本人读写、不入 Git。停端后才可改目标，核进程环境无冲突、最终生效配置正确，再以同一应用参数核库名、实际账号、权限、上海偏移及新 UUID 与登记一致。主连接无通用 UUID 拦截，不能只看健康接口。失败不切库。
3. **模块与 TS。** [观测](../../backend-python/app/equipment_observation/profile.py)和 [PLC Facts](../../backend-python/app/plc_facts/v2_config.py) 的 `PW_TARGET_JSON` 与配置档绑定独立于主连接，先关闭未启用模块，禁止沿用旧 UUID，需使用时另核新绑定和依赖。[frontend-typescript](../../frontend-typescript/vite.config.ts) 仅用原有 `.env`，设 `VITE_API_BASE_URL=/api/v1`、`VITE_PROXY_TARGET=http://127.0.0.1:8000`、`VITE_APP_PORT=5191`，关闭 mock 和演示账号，不放数据库凭据。

## 4. 日常入口和一次最小验收

| 位置 | 顺序与命令 |
| --- | --- |
| `platform-world/deployment` | `node database-only.mjs status`，确认目标后 `node database-only.mjs up` |
| `platform-world/backend-python` | `uv run run.py`，仅监听 127.0.0.1:8000 |
| `platform-world/frontend-typescript` | `pnpm dev --host 127.0.0.1 --strictPort`，访问 127.0.0.1:5191 |

**建议仅提交一次真实退出。** 其他客户端保持停写。Owner 登录一次，按 [017 QA3](../ARCH-PW-017-python-ts-source-bind-verification/checklist.md#r1-qa3) 核默认计划总数及首项。退出前记黑名单行数和最大 ID，随后从 TS 正常退出一次。[前端](../../frontend-typescript/src/store/user.ts) 即使请求失败也清本地状态，须核 [退出 API](../../backend-python/app/user/api/v1/auth.py) 成功，且在[事务提交](../../backend-python/database/session_async.py)后用独立连接确认该表仅新增一条符合窗口时间的记录。只留脱敏结论，不读出令牌，不手工删除安全记录。不造单，不测试更新或删除，不据此宣称所有模块写入均已实测。

按 TS、Python 顺序 Ctrl+C 停止，确认无其他使用方后在部署目录执行 `node database-only.mjs stop`。结果不明禁止重试。配置撤回时停端、恢复原文件中被改字段并按批准范围收回账号，不自动连接外置库。真实退出提交后旧卷已缺该记录，恢复配置或组名不能撤销数据写入。已有写入或不明时冻结对账，恢复旧库必须另批。

## 5. 审批边界

当前只送审。建议分别授权管理器兼容调整、改名停写窗口、源码配置和日常账号授权。真实登录退出验收须明确允许上述一次提交，日常开放业务写入另行确认。每次交接由独立 QA 复核同一证据，不重复现场操作。C# 暂缓，不涉及外置库操作、Linux 或 Windows 部署。

## 6. r2 批准记录

送审稿 SHA-256 为 `2ea2dd970b4b70eee6089ac3da20df3be3e3abd577f1c6a62bbc42ae4779eff1`。§1–5 保留送审原文。

Human Owner 原话「批准 ARCH-PW-018 r2，按你的建议先调整新库组名，再配置 Python + TS 源码目录下的 .env 和日常读写账号。允许按方案进行一次真实登录退出验证，控制好测试范围，需要我登录的时候通知我。保留原库和回退条件，C# 暂缓，完成后提交独立 QA。」

本次批准覆盖管理器兼容调整、按方案改名窗口、源码配置和日常账号授权，以及一次真实登录退出验证。不另开放其他业务写入。

<a id="r3-review"></a>

## 7. r3 恢复四组数据读取 · 已批准

仅申请一个 Mac 新库及 Python + TS 源码启停窗口。r2 已退出并销毁会话，本次通知 Owner 在独立隐私窗口亲自登录管理员一次。只核下列四个默认页，不重做计划、退出或全菜单验证。

### AC01 只调整 Python 原有配置

1. 两端停止，确认旧库保持停机、其他使用方及上报端停用。依 §4 仅启动已登记的新 bind 组一次，用 r2 日常账号核回环 3307、库名、实际身份和新 UUID。不得访问外置库、修改账号权限、重建数据库或复用旧 UUID。
2. 限后端源码原 `.env` 的 `OBSERVATION_ENABLED`、`PLC_FACTS_V2_ENABLED` 设为真，`PW_TARGET_JSON` 绑定经核实的 alias、新 serverUuid、原 schema 和符合现有格式的 schemaRevision。仅按[观测](../../backend-python/app/equipment_observation/profile.py)及 [PLC Facts V2](../../backend-python/app/plc_facts/v2_config.py) 现有解析规则核生效值，不另加全库版本门槛。保留注释、外置配置和权限，确保可按原值撤回。当前两个档案路径和活动目标为空，核无档案或进程覆盖，不新增配置文件。
3. 保留内联 scopes、设备、时限、来源登记、仪表及现有角色范围。当前内联 meters、meterReadScopes 无非空值，按[有效表计配置](../../backend-python/app/equipment_observation/services/energy_meters.py)核库内表计及读取授权，不补默认值。目标身份或绑定材料不足即停。单组缺少来源、可见设备或表计等据实报告，不造数据、不扩权。

### AC02 四页首轮读取

启用模块也可能开放上报入口。仅在受控回环按 §4 启动两端各一次，确认无采集和其他写入方。禁止启动 DAA、PLC、后台作业或调用写接口。除一次登录及必要的自动落页外，只依次进入下表默认页，观察首轮必要选项、上下文及实际数据 GET，随即离页，不改筛选、不主动刷新、不持续轮询。

| 分组与默认页 | 代表数据请求，省略 /api/v1 |
| --- | --- |
| 过程监控 `/monitor/temperature` | 按默认上下文锚点取 `/monitor/history-curves` |
| 设备状态 `/equipment/production-parameters` | 默认设备的 `/equipment/latest-cards` |
| 能耗管理 `/monitor/consumption` | 按有效表计、指标及曲线组取 `/energy/consumption/samples`，核首轮关联汇总状态 |
| 采集数据 `/acquisition-data/realtime` | `/acquisition-data/latest/browse` |

逐组只报首屏是否加载、请求状态和有数据、成功为空、缺前置条件、无权、部分失败、失败或未测。实际数据请求成功且页面对应显示才判定读取链路可用，空结果单列。仅选项成功、无锚点或管理页可读均不能证明默认页读取成功。不得留存业务值、查询参数、截图、凭据或令牌。

### AC03 停回和交接

不提交退出或刷新令牌，销毁本窗及资料，令牌未主动吊销，可能在过期前有效。按 §4 停回两端与本次目标，核端口释放。目标不符、意外写入、失控外联或执行结果不明立即停止，不自行重试。配置不安全或不能生效时停端后仅撤回本次三项，保护并发改动。保留 r2 所有回退条件，写入或结果不明冻结对账。

批准后 Development 按 backend-arch 和项目部署约定实施，仅在 `.local/ARCH-PW-018/r3/` 留必要脱敏记录，交独立 fresh-context QA 复核同一证据，不重开现场。终验后按归属清退。业务代码、TS 配置、数据库校验简化、C#、真实采集及日常业务写入均不在范围内。

### 7.1 r3 批准记录

送审稿 SHA-256 为 `a6f5eeb66e893b03f5dfd1dae638a1e87dd79f7cbaba054209c26d40650add08`。

Human Owner 原话「批准 ARCH-PW-018 r3，采集端和其他写入方保持停止」。

仅批准按 §7 调整 Python 源码 `.env` 的两个开关及新库目标，启停新库及 Python + TS 源码一次，管理员登录一次，核四组默认页后销毁会话，不提交退出，交独立 QA。无其他授权。
