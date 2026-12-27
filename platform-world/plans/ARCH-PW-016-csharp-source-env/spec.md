Task ID: ARCH-PW-016
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Human Owner，待审 ARCH-PW-016 r1。仅拟案，清理真实配置另决。
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# 源码业务入口复用 Python 的 MySQL 配置
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-013

# C# 源码默认共用 Python 的 .env，专属 User Secrets 可选

建议先让两个源码入口在没有专属 User Secrets 时都能按同一份配置启动，再清理本项目旧配置。与 011 的备份、迁移及切端独立，不阻塞 Mac 迁移。

## 1. 依据和目标

[Python](../../backend-python/settings.py) 从源码目录的 `.env` 读取主库参数，进程环境可覆盖。[C# 独立入口](../../backend-csharp/Configuration/LocalBusinessStartup.cs)和[联合启动器](../../backend-csharp/scripts/local_preflight.py)目前都要求专属 User Secrets。[兼容读取](../../backend-csharp/Configuration/LocalBusinessInput.cs)仅覆盖七个业务选项。[数据库和签名配置](../../backend-csharp/Configuration/SharedDevStartup.cs)另从专属文件取值。现在直接清空会使两个入口失效。

## 2. r1 建议

1. **一次选源。** 保留现有启动命令和业务选项。专属文件不存在或为合法空对象时，默认读取同级 `backend-python/.env`。需要覆盖时显式配置完整的原专属文件，整组优先。残缺、不可读、链接、权限不符、来源冲突或连接失败均停止，不逐字段拼接、不尝试另一库。只显示选用的来源和脱敏错误。联合预检与正式启动必须使用同一目标，变化即停。
2. **只读需要的键。** 按 Python 主库选择规则核 MySQL 已启用且非测试，采用 `MYSQL_HOST/PORT/USER/PASSWORD/DATABASE` 五项对应的应用账号配置。拒绝 root、受保护键的进程覆盖、重复键及无法无歧义解析的输入。以本人私有文件读取，禁止执行或插值，安全构造连接串，不传给前端、命令行、日志或管道。业务权限与开关沿用现有来源和 actions 校验，缺少专属文件时按同一业务输入生成模块参数，不从未验证的管道扩大权限。
3. **保持目标和会话保护。** 建议同一文件补充独立核实的 `MYSQL_SERVER_UUID`，按需提供 `MYSQL_SSL_CA`。两项为拟增的 C# 读取键，不改 Python。[模块绑定](../../backend-python/app/plc_facts/v2_config.py)中的 `PW_TARGET_JSON` 不决定主库，模块仍核各自绑定。保留 [013 的连接校验](../ARCH-PW-013-csharp-local-db-binding/spec.md)，精确回环无 CA 时沿用 Required，其他目标须 VerifyFull，核库名、UUID、用户、上海时间和事务。无专属文件时每次启动用安全随机源在内存独立生成签名和绑定材料各 32 字节，不复用数据库密码或 Python 令牌密钥。重启重新登录。API 仍仅监听 `127.0.0.1:18108`，默认只读，写入仍需原交互 daily 入口。

## 3. 获批后范围与验收

仅限 `backend-csharp/` 的源码业务启动与配置路径、`scripts/local_preflight.py` 和必要的 `scripts/local_business.py` 衔接、现有定向测试、双语 README，结构变化时同步 CODE_INDEX。按 backend-arch 和 backend-script-tooling 执行。不改 Prod、隔离入口、Python、前端、部署脚本或认证协议，不新增配置模式。开发与独立 QA 仅定向编译、合成配置和无库检查。

- AC01 两入口在无专属文件时从同一合成输入取得相同目标和权限。完整专属配置优先，残缺或冲突拒绝。旧命令兼容。
- AC02 错库、无预期 UUID、非回环缺 CA、测试库、root 和不安全文件均按可离线判断的边界拒绝。核默认只读、动作权限、密钥独立、回环监听与错误脱敏。无真实握手或读写结论。
- AC03 核文档、入口差异与回退。保留旧配置时可停用新路径并沿用完整专属配置。清除后需要重新配置才能恢复旧版，禁止自动回写或切换业务连接。

## 4. 待决与历史

r1 依据 Owner 要求以 env 为准、必要时专属配置优先及清理旧配置拟定。请确认是否采用上述默认规则。清理范围另决，建议适配验收后仅清本项目专属文件，先确认其中的签名、绑定材料及模块配置均可弃用。其他项目与全局 User Secrets 不动。本稿未批准实施、读取或删除真实配置、连接数据库、启动服务或切端。
