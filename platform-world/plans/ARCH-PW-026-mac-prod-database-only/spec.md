Task ID: ARCH-PW-026
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 r1 阶段Ⅰ和Ⅱ，含必要时先串行补读源码四页
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Mac 手工 Python + TS Prod 复用本机 database-only bind
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-022 r4, ARCH-PW-023, ARCH-PW-024, ARCH-PW-025

# Mac 手工 Prod 复用原库与四页只读补测

[022 r4 验证记录](../ARCH-PW-022-python-runtime-configuration-simplification/checklist.md)中，源码 B 经宿主回环可读，Prod C 直连 `mysql:3306` 遭 MySQL 1130 拒绝。2026-12-28 旧生产镜像单网探测经 Docker Desktop 宿主入口命中原库和既有授权，已恢复停机。该镜像缺少后续修正，未启动 Prod，双网络和四页仍待验证。

## Ⅰ　离线调整

1. **R1 / AC1　方案 A。** 仅 Mac Docker Desktop 手工 Python + TS Prod 复用同机已登记 bind 库。保留 [Prod Compose](../../deployment/python-typescript/docker-compose.prod.yml) 叠加 [app-private](../../deployment/docker-compose.app-private.yml)。相对原应用连接仅在私有 `app.env` 替换 `MYSQL_HOST=host.docker.internal` 和 `MYSQL_PORT=3307`，端口按已核实的宿主回环发布值。源码仍用 `127.0.0.1:3307`。不改共享模板生效默认值、网络或授权，不增开关、自动探测切换或失败回退。
2. **R2 / AC2　文件边界。** 仅改下表所列文件，路径相对 `platform-world/`。保持 Python + TS、C# + JS 主力组合及 Python + JS 兼容，保持 Docker Dev、其他平台、外置 MySQL 和数据库管理流程不变。禁止修改实际站点文件、Compose、程序和历史任务。

| 允许文件 | 验收 |
| --- | --- |
| `deployment/python-typescript/{.env.prod.example,app.env.example}` | 用注释给出可复制的 Mac 参数和两行连接示例。部署参数写明独立项目、镜像、私有文件与日志绝对路径、dist、既有库网络、私有配置卷和回环 Web 绑定。连接及秘密只进私有应用文件。 |
| `deployment/{README,install,python-typescript/README}`、`docs/backend-configuration-guide` 各自的 `.md` 和 `.zh-CN.md` | 两种语言一致，保留可用锚点，区分源码、Mac 手工 Prod 与原内网场景。写清登记核对、叠加检查、探测、登录和停止条件。 |
| `deployment/dev.test.mjs` | 用合成值离线验证示例分工、端口和共享默认值，运行相关离线回归，核对双语链接及 diff。不得访问真实配置、Docker 或数据库。 |

## Ⅱ　另批现场补测

3. **R3 / AC3　先核目标。** 仅本机，先核 [B 记录](../ARCH-PW-022-python-runtime-configuration-simplification/tasks.md)及获准的脱敏证据、登记、原状态、挂载、网络和回环发布。缺同筛选、同上海时间窗、同样本依据时说明缺口并停下。仅另批 B 补读后可先用当前源码只读重建对照，停 B 应用再开 Prod。不得猜样本或造数。
4. **R4 / AC4　先探测再启动。** 在 `.local/ARCH-PW-026/` 隔离配置、日志和构建输入。核正式候选与镜像、TS dist 一致，无法证明则按锁文件重新构建。仅原管理器按需启停原登记库。独立应用项目仅 Nginx 发布回环端口，使用任务专属私有配置卷。叠加会清除基础 `extra_hosts`，须用实际后端镜像、配置及 default + 既有库网络做一次只读探测，核解析、UUID、业务库、应用账号精确来源、库级权限和上海时区。任何不符或拒绝立即停止，不换路、不扩权。
5. **R5 / AC5　逐页对照。** 启动任一应用前排除 bootstrap、后台写入、定时清理与令牌黑名单变更。关闭 mock 和演示登录，每端独立会话，通知并等待 Human Owner 手动登录一次，仅容许必要会话副作用。登录后只许同源只读请求。逐页关联首轮必要请求、业务响应、界面值和 B 对照，记录业务键、值和时间的脱敏匹配结果。缺证、空态或仅 HTTP 200 均不通过。

| 页面 | 对照内容 |
| --- | --- |
| 过程监控 | 选项、默认上下文、历史点与曲线 |
| 设备状态 | 任务、最新值、时间与卡片 |
| 能耗统计 | 表计、指标、曲线组、样本、服务端汇总与图表 |
| 采集数据 | 选项、实时列表与匹配点位行 |

**风险与回退。** 防止连错库、隐式写入及敏感信息泄露。无法限定副作用立即停。禁止业务写入、迁移、初始化、改授权或登记、复制或重建库、接现场设备。成功或中断均定向清退任务应用、探测容器、临时凭据、卷、网络及专属构建资源，核原库恢复初态，保留原挂载、外部网络和脱敏证据。离线回退仅撤销本任务差异。026 单列结果，不改写 022 历史或推定其已解阻。

## 审批与交接

- 2026-12-28（上海时间），Human Owner 批准 ARCH-PW-026 r1。待审稿 SHA-256 为 `5547409b26490011dc9cb4cda0c4bec820f1abcfa549dddcac7a0e53a7d33021`。

> 可以，批准 ARCH-PW-026 r1，阶段Ⅰ和Ⅱ一起执行，允许必要时先串行补读源码四页。原库只读，允许临时构建、启停和清退，验证完恢复原状，需要我登录的时候通知我。

- Development 按 `project-governance`、`project-tooling` 和现场适用的 `backend-arch` 记录实际范围与自检。交接后 fresh-context Verification 独立复核候选、四页证据和恢复结果，不自动重复现场操作。最终验收归 Human Owner。
