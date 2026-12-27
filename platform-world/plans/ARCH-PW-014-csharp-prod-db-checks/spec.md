Task ID: ARCH-PW-014
Revision: r1
Status: draft
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Human Owner 审阅 ARCH-PW-014 r1，尚未批准实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: C# Production 容器的数据库连接和就绪检查
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-013

# C# Prod 数据库校验简化

**建议每次连接核身份和会话，启动核公共表和模块依赖，持续探针核公共可用性。** 有效授权由 DBA 在接入和权限变更时核实。应用不再依据两行授权文本判断权限是否合规。请 Owner 重点审阅这一责任调整及探针范围。

## 1. 适用入口与排期

[Linux](../../deployment/linux-prod.sh) 和 [Windows](../../deployment/windows/external.ps1) 的外置库 csharp-js 均经 [external.mjs](../../deployment/windows/external.mjs) 生成 Runtime 配置，由 [csharp.mjs](../../deployment/windows/csharp.mjs) 组合 [Prod Compose](../../deployment/csharp-javascript/docker-compose.prod.yml)。只按已核实的容器标志与 Production 环境共同选择新规则。其他使用同一 Production 容器入口的站点也会受影响，不能按脚本、库名或存储方式推断来源。

[Docker Dev](../../deployment/csharp-javascript/docker-compose.dev.yml) 和 Windows 原生包外入口也走 [RuntimeStartup](../../backend-csharp/Configuration/RuntimeStartup.cs)。仅凭 Runtime 或 CA 存在无法区分。两者保持原检查，源码业务入口按 [013 r4](../ARCH-PW-013-csharp-local-db-binding/spec.md) 独立推进。沿用原 runtime.json、ca.pem、单一目标和账号，不加配置项，不改监听、密钥、登录、模块或业务权限。

014 与部署脚本通用化 ARCH-PW-015 均在 Linux 部署前分别审定、处理，不阻塞 013 或 [011 Mac 迁移](../ARCH-PW-011-mac-database-only-bind-migration/spec.md)的准备、审批和执行。脚本仍可能先拒绝角色授权、不同账号或只读实例。014 单独通过不能证明脚本或现场已支持这些情况。

## 2. 建议范围

| 编号与时机 | 当前行为与调整 |
| --- | --- |
| R1 每次打开连接 | [SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 继续要求 VerifyFull、可信 CA、证书链及目标名称匹配、非空加密套件、库名和非空 UUID 一致、非 root 登录名与实际授权账号匹配。沿用 Prod 配置的精确 user@来源 IP 或网段，复用首次 CURRENT_USER() 结果。相比 013 保留来源约束和全程 VerifyFull，防止匹配到其他授权主体。失败拒绝，不降级、不换库。 |
| R2 授权 | 去掉逐连接 SHOW GRANTS 两行及固定顺序匹配、CURRENT_ROLE() 必须 NONE 和 partial_revokes 必须 0。角色存在不能说明越权。保留 actions、业务写白名单及数据库实际拒绝。接入和授权漂移时由 DBA 核直接及角色有效权限、可激活角色、撤销项、来源与目标范围。ReadOnly 仅业务库 SELECT，Daily 按需增 INSERT、UPDATE、DELETE。禁止跨库、管理权、DDL 和转授权。无法确认不放行，不为探测扩权或试写。 |
| R3 读写模式 | 缺 AccessMode 仍为 ReadOnly，脚本默认显式 Daily 不变。ReadOnly 可用只读实例。Daily 在启动、探针和业务重连遇 read_only 或 super_read_only 即拒绝，即使本次预检只读。保持会话 transaction_read_only 与用途一致、autocommit=1、严格模式、上海 +08:00 和实际偏移。不得调整全局开关、自动提权或重试未知写结果。 |
| R4 公共身份表 | 将逐连接 [SharedSchema](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) 严格比对改为启动时复用 013 r4 的 users、token_blacklist 兼容性规则。保留读取字段、类型、可空与比较语义、InnoDB、id 主键及 username、token 完整单列唯一性。Daily 另核自增、写入字段与省略列默认行为。允许无害附加列和等效索引改名。普通请求不扫表，不设全库 revision 门槛。 |
| R5 启动与探针 | [Program](../../backend-csharp/Program.cs) 当前两处共用 Ready。监听前只读执行 R1–R4、有效管理员检查和现有按模块筛选的 read-columns.txt 检查各一次，清单中两张公共表由 R4 覆盖，避免重复。Prod 保留模块启动检查以便发布前发现缺表。运行中 GET /ready 只执行只读连接检查 R1–R3、有效管理员查询与两张公共表必要列的无数据读取，管理员查询已覆盖的列不重复查。不重扫元数据、清单或授权。保持 7 秒上限、成功 200、失败 503、启动失败拒启、日志脱敏及 GET /health 仅存活。 |

**风险与回退。** 就绪成功不证明全部模块、写权限、唯一约束或最小权限持续有效。超额授权可能不再被应用发现，启动后结构变化可能到使用时才报错。计划变更先停写，复核有效权限和受影响结构，再重启预检并确认实际路径。异常立即停放行，保留旧制品与原配置，另批恢复前确认旧版严格授权、结构、实例状态仍兼容。不得为回退扩大权限、切库或覆盖数据。

## 3. 批准后最小实施与验收

Development 按 backend-arch 和现有 .NET 锁定工具链，仅改 platform-world/backend-csharp/ 下的 Program.cs、Configuration/RuntimeStartup.cs、Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs、[RuntimeStartupTests.cs](../../backend-csharp/tests/AIIS.Backend.Tests/Configuration/RuntimeStartupTests.cs) 和双语 README。角色记录按 STD 分阶段维护。基于 013 正式交接的兼容规则核对差异，超范围回 PM。排除脚本、部署清单、依赖、真实配置、Python、迁移、网络和实际接入。

1. **AC01** 定向离线编译与合成配置覆盖 Production 容器、Dev 容器、Windows 原生及源码隔离。核旧配置默认只读、显式 Daily、来源不匹配、错误 UUID、缺 CA 和模拟 TLS 失败拒绝，无凭据泄漏。
2. **AC02** 无库替身核命令与结果。新入口不查授权文本和活动角色，拒绝会话、时区或身份异常。只读实例按 R3 区分两模式，动作越权仍拒绝。核附加可空列和等效索引通过，缺必要列、前缀唯一拒绝，额外必填无默认列仅阻断受影响的 Daily。
3. **AC03** 同一组替身记录启动、连续两次探针和普通重连的查询次数。启动缺启用模块依赖或有效管理员拒启。探针目标、公共读取、管理员或超时失败返回 503，成功 200，结构扫描仅启动一次。核双语说明、链接和白名单差异。仅作定向离线复核，不启服务、不操作 Docker、不联网或连库，不宣称实机 TLS、账号或部署通过。

## 4. 审批记录

r1 仅获授权出方案。待 Human Owner 明确批准精确 Revision 后再由 Development 实施和交接，独立 fresh-context Verification 复核后提交 Owner 最终验收。真实接入与部署另批。现有 database-only 保持原状。
