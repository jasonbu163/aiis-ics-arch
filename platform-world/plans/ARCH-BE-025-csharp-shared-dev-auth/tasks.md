Task ID: ARCH-BE-025
Revision: r8
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: r8 §8 正式源码已整合并完成一次日常换版，交 fresh Verification 只核差异与证据，028 暂停，待本人终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r8 正式交接

核准 [§8](spec.md) SHA256 e95f1775961edfda76683390826dca7116987d9739a6f5d7ad6e4f249d501d3b。正式工作树 HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e，含既有未提交内容。本人已保存，批准一次换版。当前正式入口为 http://127.0.0.1:5190/ → 回环 18108 → 原 3307，日常读写就绪。请重新登录。未代登录、未做业务写入、真实 CRUD 或业务 SQL 核账，未证明实际持久化。028 仍暂停，未操作其资源。

## 前像与差异

.local/ARCH-BE-025/r8/status 为 git status --short -uall 既有 33 项，before/ 保存触达文件的既有内容，before.sha SHA256 b5da91cc6eb8ee553dbb2632222a2fda520cb3aea1963ad8c641090fdce5b4b3。以 r7/files 的 194 个路径逐项比较正式树与 r5/base，包含新增与缺失状态，全相等。仅整合 r7/work 的 11 件 C#、测试及清单，核正式 .cs/.txt 164 件与 r7 全同。LocalBusinessBoundary 中 83 个唯一查询及 74 个唯一日常动作与原版相同，后者与 r7/daily.txt 逐行相等。原登录与授权元数据条件、非本机行为、机器和维护拒绝面未扩展。另以正式脚本替代临时运行链，更新双语 README 和 CODE_INDEX。未改前端、Python、配置、依赖锁及数据库。

candidate.sha SHA256 19010b429d3ca3a867192ddf28a6bf64a4c72e7cac648af812aef7fb36be9e2e，candidate.patch SHA256 201797121873f83e1b8661451e796eb8eef41cf8808f51a5f393aba822d00e53。r5/base 中 git apply --check ../../r8/candidate.patch 无报错。正式增量如下。

```text
ef90cf07e7f79558db7064912efb4f84116b055eb30ae3f38df72e2d4ce46bf9  platform-world/backend-csharp/CODE_INDEX.md
8091ce087c44f67cda388ef875ec0402a52282db830b70f9fd66e248e7a90790  platform-world/backend-csharp/Common/Errors/LocalBusinessBoundary.cs
39bb9533d40c18443eeab2d38fee14c823b1367b53cd021f8957e02128398af8  platform-world/backend-csharp/Configuration/LocalQuerySettings.cs
089599c2802cd7573e789a417ea94450527c2fdf4c09338c32c2e3c4ddbba5fb  platform-world/backend-csharp/Configuration/SharedDevStartup.cs
864d62844020997805ce28b04d8c407600ecf97f171c1fb92231405fb6f38572  platform-world/backend-csharp/Configuration/TaskModules.cs
5822a569956de1c50365823f85072c80bd3e86680fd1b42029bfea01d7021b53  platform-world/backend-csharp/Infrastructure/Persistence/SharedDatabase.cs
a3174d71c676033587b68c71a1935d807827a2bcba5d190005696b6ba96d7ef2  platform-world/backend-csharp/Program.cs
8f5a96cb3d7801ee316e761be89e1451b848994a66650619a71350e0170ab946  platform-world/backend-csharp/README.md
2d7e4ae310bb37a741bce5d7e0efd3171cc09d78371915ca5f02aaa290baa7a6  platform-world/backend-csharp/README.zh-CN.md
4ac7a23ef5c88cc128aa4f00a0f663495df999cfde1c19a9cf00048fb9338737  platform-world/backend-csharp/app/Acquisition/Endpoint.cs
591f97940535f9e810c2824a6eb7feea6813a16860b98abd426458c4b93f52b4  platform-world/backend-csharp/app/Observation/Profile.cs
735bab1c491557fc0841c9a0dab5f72bd262f6390dbf20be6b6f3e3cabe9bcb3  platform-world/backend-csharp/read-columns.txt
dd8b259d3ab5564e1863202d0e6683ceff2e57dd351ec7a762b777f078a2e6a2  platform-world/backend-csharp/scripts/local_business.py
fd27c634c525a04d3214f3742818e8bcb0e8580105cf299828041c6ef3c5b8cf  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/SessionTests.cs
a0e1dbe0afedde6e6ca747cb1dfbc79a2e0e3a43a7cf69c32d9246bba547a4fb  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs
31e918d0a69762e25cefc524c13a999ed89517cd8fa4b48c53c0bfa61a21cf6e  platform-world/backend-csharp/scripts/local_preflight.py
```

## 构建与定向验证

在正式 platform-world/backend-csharp 执行以下命令。首次还原因沙箱 DNS 报 NU1301、退出 1。获权访问官方源后锁定还原 0，Release 构建 0，零警告、零错误。bin/Release/net10.0/AIIS.Backend.Api.dll SHA256 d2d8a1cc9bd2ae96eb793ef732efe98d5926f77fe22db6c078c52e1a08b424a1。

```sh
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config -p:NuGetAudit=false
dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false
```

仓根 ruff check --no-cache platform-world/backend-csharp/scripts 通过，README 两版与索引相对链接存在，git diff --check 无错。platform-world/backend-python/.venv/bin/python -IB platform-world/backend-csharp/scripts/local_business.py 裸调用仅帮助，附 check 退出 0。正式工程 Vite 开发配置另有显式 loadEnv，故使用正式 JS 目录的 Node 与 Vite API，禁用 configFile 和 envFile，复用 Vue、@ 别名、Registry 和 parseRolePageAccess。进程仅选取两项页面权限、排班采用及固定 API 相对地址、mock 与演示关闭，resolved 配置核无额外 VITE_、回环严格端口、固定代理和演示关闭。C# 仅用既有专用 HOME、独立签名和受限投影。换版前与正式启动时均见 vite config ok、profile projected、target_schema_grants_catalog_ok。核目标、有效授权、结构和目录，未取业务数据。继续保留库级广权、数据库端口暴露和 TLS Required 不验服务端身份的开发风险。

## 一次切换与收尾

经 platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r8/switch.py 核 r7 主管与 DLL 指纹、命令、UID、父子链、工作目录、监听及三次 API 无在途，定向 TERM 旧主管 98549，子进程 98626、98661、98685 随同退出，旧主管返回 0。一次性脚本以 execv 转为正式 local_business.py daily。新主管 11796 持续运行，lsof 核 cwd 为仓根，API 11845 为正式 backend-csharp，Node 11876 为正式 frontend-javascript，分别仅监听 127.0.0.1:18108、127.0.0.1:5190。启动冒烟仅 GET /health 200、首页 200、经 5190 代理 /api/v1/auth/me 401。未跑全量或写入测试。

按 [正式说明](../../backend-csharp/README.zh-CN.md) 保存并确认无在途后 Ctrl+C 联合停止，托管场景先核当前进程归属再仅 TERM 主管。端口释放后在仓根运行 platform-world/backend-python/.venv/bin/python -IB platform-world/backend-csharp/scripts/local_business.py read-only 恢复只读。仅本人显式选择 daily。原 r7/run.py --read-only 保留应急回退。重启后重新登录，回退不撤销提交，未知结果不重试或换端补写。

交 fresh Verification 仅复核差异和脱敏证据，不连库、不启动、换版或重跑测试。已停止旧 r7 进程，已回收 r8 临时组装脚本。保留 .local/ARCH-BE-025/r8/ 前像、换版脚本、摘要、补丁及协调者通知记录供复核，r5–r7 原资源供回退，待本人终验并确认停止依赖后定向清退。正式服务、构建产物、个人专用 HOME 与配置持续使用，不随临时资源回收。

# r7 开发记录

核 [批准稿 §7](spec.md) SHA256 a94e013fabaaa9db73ac33e10b48bc69cff890a0ad3fae7385deb003c46cc8a3，HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。仅本文件和 .local/ARCH-BE-025/r7/。保留 r5/r6 回退与本人专用 HOME，复用 5190、18108 和 3307，无独立新库。本人已确认保存，仍须核换版前在途、身份与许可。本人专属非持久浏览器确认登录后方可尝试一条维保样本，出现异常不重试。028 暂停。

## r7 developer_handoff

Owner 后续指示「不用过度qa，接通就行了。其实就是API对了就可以了」。协调者确认沿用 r7，收窄到 API 接通。未启动真实浏览器、未登录、未提交真实写请求、未创建样本、未做业务 SQL 核账，无样本残留。r6 本人查询反馈不外推到 r7 写入。

### 已接通范围

按 §7.2 页面顺序和实际组件调用核对，以下编号对应下方精确模板行。继承登录、模块采用、角色授权和对象保护，缺少对应权限拒绝。全部 74 项只做无库双模式边界验证，角色和语义仅定向抽验，未逐项验证合法写入或持久化。

- 57–59 个人资料保存、本人改密、退出，限本人有效会话，退出写 access 撤销记录，前端本地清空不能证明撤销成功。60–63 用户新增、修改、重置密码和删除按 user.write 管理员及本人和角色保护，删除为停用。
- 34–35 实绩保存反馈、计划新增修改和补计划，按 performance.write、plan.write 和既有字段、实绩锁及冲突检查，计划仅管理员和主管，操作员不可写计划。53–56 管理员字段配置保存、单删、批删及本地批删保留版本和历史引用保护，无整单删除。
- 36–38 质量新增和编辑按 quality.write，字段保存限管理员，SPC 仅查询。39–52 已采用排班的记录新增、字段修改按 scheduling.write，版本增改复制生效停用、班次增改启停、班组及字段增改按 scheduling.config，保留生效保护。
- 20–31 维保和故障增改删按 maintenance.records.write，停机按 maintenance.stop_records.write，三类物理删除均保留目标与冲突检查，字段和类型配置限管理员。
- 12–19、32–33、64–66、70–71 设备组、指标、槽位、卡片和监控曲线增改、快照与历史标注、设备来源增改启停及逻辑删除。1–8、67–69、72 能源表、指标、采样组、v2 曲线增改、消耗样本修改和能源来源增改启停及逻辑删除。均按原管理权限，来源保留历史与存储标识。9–11 价格项目增改限管理员，小时单价按 energy.pricing.write。
- 73–74 已采用采集来源新增及修改限管理员，影响后续接收，不操作设备。无页面调用的 refresh、项目及字典写入、旧曲线、孤立开关和机器接口不开放，不恢复派工和别名。

```text
1 PATCH /api/v1/energy/curve-configs-v2/{curveGroupKey}
2 PATCH /api/v1/energy/meters
3 PATCH /api/v1/energy/metric-configs
4 PATCH /api/v1/energy/sampling-groups
5 POST /api/v1/energy/curve-configs-v2
6 POST /api/v1/energy/meters
7 POST /api/v1/energy/metric-configs
8 POST /api/v1/energy/sampling-groups
9 PATCH /api/v1/energy/pricing/items/{itemKey}
10 POST /api/v1/energy/pricing/hours
11 POST /api/v1/energy/pricing/items
12 PATCH /api/v1/equipment/card-configs/{key}
13 PATCH /api/v1/equipment/metric-configs/{metric_key}
14 PATCH /api/v1/equipment/metric-groups/{key}
15 PATCH /api/v1/equipment/metric-slot-bindings/{target}/{group_key}/{slot_no}
16 POST /api/v1/equipment/card-configs
17 POST /api/v1/equipment/metric-configs
18 POST /api/v1/equipment/metric-groups
19 POST /api/v1/equipment/metric-slot-bindings
20 DELETE /api/v1/maintenance/fault-logs/{id}
21 POST /api/v1/maintenance/fault-logs
22 PUT /api/v1/maintenance/fault-logs/{id}
23 PUT /api/v1/maintenance/field-configs
24 DELETE /api/v1/maintenance/logs/{id}
25 POST /api/v1/maintenance/logs
26 PUT /api/v1/maintenance/logs/{id}
27 DELETE /api/v1/maintenance/stop-records/{id}
28 POST /api/v1/maintenance/stop-records
29 PUT /api/v1/maintenance/stop-records/{id}
30 POST /api/v1/maintenance/type-configs
31 PUT /api/v1/maintenance/type-configs/{code}
32 PATCH /api/v1/monitor/curve-configs/{key}
33 POST /api/v1/monitor/curve-configs
34 POST /api/v1/performances/upsert
35 POST /api/v1/plans/upsert
36 PUT /api/v1/quality/field-config
37 POST /api/v1/quality/results
38 POST /api/v1/quality/results/upsert
39 POST /api/v1/scheduling/fields
40 PUT /api/v1/scheduling/fields/{id}
41 PATCH /api/v1/scheduling/records/{id}/fields
42 POST /api/v1/scheduling/records
43 PATCH /api/v1/scheduling/shifts/{id}/enabled
44 POST /api/v1/scheduling/versions/{id}/shifts
45 PUT /api/v1/scheduling/shifts/{id}
46 POST /api/v1/scheduling/teams
47 PUT /api/v1/scheduling/teams/{id}
48 POST /api/v1/scheduling/versions
49 POST /api/v1/scheduling/versions/{id}/activate
50 POST /api/v1/scheduling/versions/{id}/copy
51 POST /api/v1/scheduling/versions/{id}/disable
52 PUT /api/v1/scheduling/versions/{id}
53 POST /api/v1/task-field-configs/batch-delete
54 POST /api/v1/task-field-configs/delete
55 POST /api/v1/task-field-configs/local/batch-delete
56 PUT /api/v1/task-field-configs
57 PATCH /api/v1/auth/me
58 PATCH /api/v1/auth/me/password
59 POST /api/v1/auth/logout
60 DELETE /api/v1/users/{user_id}
61 PATCH /api/v1/users/{user_id}/password
62 POST /api/v1/users
63 PUT /api/v1/users/{user_id}
64 POST /api/v1/equipment/write-sources
65 PATCH /api/v1/equipment/write-sources/{sourceKey}
66 DELETE /api/v1/equipment/write-sources/{sourceKey}
67 POST /api/v1/energy/write-sources
68 PATCH /api/v1/energy/write-sources/{sourceKey}
69 DELETE /api/v1/energy/write-sources/{sourceKey}
70 PATCH /api/v1/equipment/admin/latest-snapshots/{record_id}
71 PATCH /api/v1/monitor/admin/history-samples/{record_id}
72 PATCH /api/v1/energy/admin/consumption-samples/{identity}
73 POST /api/v1/admin/acquisition-sources
74 PATCH /api/v1/admin/acquisition-sources
```

### 副本、命令与证据

仅 .local/ARCH-BE-025/r7/，work 相对 r6/work 的差异如下。candidate.sha 摘要 8d444383b4fbde74d0857302daa554ef708d6c04a08845697a822f02082524c2，candidate.patch 摘要 d236da3ecdfeefaa24ff657c82850b05694973a1b111508aad6924941ad52e03。shasum -a256 -c ../candidate.sha 八件一致，r6/work 中 git apply --check ../../r7/candidate.patch 返回 0。

```text
8091ce087c44f67cda388ef875ec0402a52282db830b70f9fd66e248e7a90790  platform-world/backend-csharp/Common/Errors/LocalBusinessBoundary.cs
39bb9533d40c18443eeab2d38fee14c823b1367b53cd021f8957e02128398af8  platform-world/backend-csharp/Configuration/LocalQuerySettings.cs
089599c2802cd7573e789a417ea94450527c2fdf4c09338c32c2e3c4ddbba5fb  platform-world/backend-csharp/Configuration/SharedDevStartup.cs
5822a569956de1c50365823f85072c80bd3e86680fd1b42029bfea01d7021b53  platform-world/backend-csharp/Infrastructure/Persistence/SharedDatabase.cs
a3174d71c676033587b68c71a1935d807827a2bcba5d190005696b6ba96d7ef2  platform-world/backend-csharp/Program.cs
735bab1c491557fc0841c9a0dab5f72bd262f6390dbf20be6b6f3e3cabe9bcb3  platform-world/backend-csharp/read-columns.txt
fd27c634c525a04d3214f3742818e8bcb0e8580105cf299828041c6ef3c5b8cf  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Auth/SessionTests.cs
a0e1dbe0afedde6e6ca747cb1dfbc79a2e0e3a43a7cf69c32d9246bba547a4fb  platform-world/backend-csharp/tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs
```

files、base.sha 为 194 件 C# 基底清单，后者摘要 9942a4083e28134f04ce0b3134620e50a3a555c01f265278669c496a34c003c3。js.sha 为 r5 现用 JS 对正式树 259 件比对，摘要 2aedc68535ecd950a5434542bb4e96e18ee54455fcc50faa64e1a78be24f3dd6。daily.txt 摘要 7d7b0ac024278d9d0d1c1694ba33324542dc002a52f0afb870ccc4a20d6df31b。辅助脚本如下，prepare.py、launcher_edit.py 仅副本构造历史，不重放。

```text
c55a76eaf273c3f0795b803225525b954838d6b787f6ff435e28acc0b1ecd0a1 catalog.py
fdd2c14925d301e2e9550f1ad3b6f596a0048e73da388732a4500da61c4ba2e5 check.py
335b532fcf08ceee9c2c8d5e250fd16964c534da235dc9b7894ad2fbec526fd4 launcher_edit.py
4b9573163fa5364abb775eb59b36673831536d277be479d3c51f0447d29c062e prepare.py
694a68554150378d4da1d8f3e785d5b07f3e39528ae11182ce1dbfae794235bf run.py
a0edf229dc4fd0414dff5bdb909d48cbb5798e1bf91245adeed242c45a03abeb test_preflight.py
f7f36e2673c76f33f445f5c13bb536ea6f7e3746d750a465b111575d0e504932 verify.py
```

在 work/platform-world/backend-csharp，N 为本任务 r5/nuget 绝对路径。锁定还原 0，首次编译重复 Daily 报 CS0102 退出 1，去重后编译 0，警告和错误均 0。以下筛选 36/36，涉及失效、撤销、越权、身份、字段批量保护、排班、价格、台账与来源。后因取消实测移除未用的 local-audit 分支，重新编译 0，未重复 36 项，最终 DLL 以切换前合成宿主复核。

```sh
dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --source "$N" --packages "$N" -p:NuGetAudit=false
dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false
TMPDIR=$PWD/../../../tmp dotnet test tests/AIIS.Backend.Tests -c Release --no-build --filter 'FullyQualifiedName~LocalBusinessTests|FullyQualifiedName~SessionTests|FullyQualifiedName~SharedDevTests|FullyQualifiedName~FoundationTests.DeniedTargets|FullyQualifiedName~FoundationTests.PasswordPolicy|FullyQualifiedName~FieldTests.BatchRejects|FullyQualifiedName~SchedulingTests.VersionLifecycle|FullyQualifiedName~SchedulingTests.AdoptionBoundary|FullyQualifiedName~EnergyTests.PriceAndTime|FullyQualifiedName~RecordTests.TimeAndPermissions|FullyQualifiedName~ObservationTests.StableIdentity'
```

仓根以 platform-world/backend-python/.venv/bin/python -IB 执行 r7/test_preflight.py（20 个合成判定，1 正常、2 受限、17 拒绝）、verify.py（目录投影）、check.py --metadata（真实只读）均 0。核对目标、授权、TLS、上海时间、507 列及潜在联动，未改结构和权限。catalog.py 保留既有能源定价权限。协作开发者在 ui/ 执行 node --check run.cjs 与 node offline.cjs 均 0，仅合成 Vue 及替身存储，初始匹配错误已修，未用于真实接入。

### 运行与交接

2026-12-23 上海 18:53 以仓根 platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r7/run.py --replace-r6-daily 启动，持续运行。确认私有 HOME、目标及授权和目录，三次核无在途 API，核旧任务 PID 68672/68776/68778/68817、摘要和监听后联合停换，旧托管退出 0。最终 DLL 摘要 207cb96897171c0c0d3cff1f38cfcbb4106217ce180b555b5cdc14de7fa6f6d6。无库宿主逐条验证上述 74 项只读 403、日常匿名 401，错票退出、计划和保养新增均 401，refresh、机器、项目、字典及结构维护拒绝 403。真实仅 health 200、JS 首页 200、代理匿名 me 401。托管 PID 98549，pnpm 98661，回环 node 98685 对应 http://127.0.0.1:5190/，dotnet 98626 对应 18108，复核监听一致。每连接核身份、权限、TLS、时区与读写模式。沿用 r5 B 共库账号的较宽库权限、3307 非仅回环暴露及 TLS Required 未校验服务端身份的开发风险。仅本机使用，切换重新登录，单次提交，不向 Python 回落或补写。

需停止时先保存并确认无在途，核实本任务托管 PID、工作目录、脚本摘要和监听归属后仅向该托管进程发 TERM，手动前台启动可 Ctrl+C。确认两端口空闲后，在仓根显式执行 platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r7/run.py --daily，改用 --read-only 恢复只读，或 .local/ARCH-BE-025/r6/run.py --read-only 同解释器回退。无自动重启，回退不撤销业务写入。

交 fresh Verification 仅审副本差异和脱敏证据、独立无库定向复核，不运行真实 check.py、run.py、浏览器或连库。正式源码未整合，028 继续暂停。已回收合成宿主、临时 HOME 和离线浏览器资料。保留 r7/work、辅助脚本、ui、tmp、协调者 notifier、r5 前端及 NuGet、r6 回退与专属 HOME 供当前使用及复核。待解冻、正式整合、终验及本人结束使用确认后定向回收。

# r6 QA1 F-R6-01 返工交接

[QA1 退回](checklist.md)后仅修改 .local/ARCH-BE-025/r6/check.py，新增同目录 test_preflight.py 及本记录。check.py SHA256 fdd2c14925d301e2e9550f1ad3b6f596a0048e73da388732a4500da61c4ba2e5，test_preflight.py SHA256 a0edf229dc4fd0414dff5bdb909d48cbb5798e1bf91245adeed242c45a03abeb。run.py SHA256 4fc7779b189740de6447afda3eeac90b02546156569af2fcc246a929c7ce3eb1，API DLL SHA256 c0756961adca4eb4a7b5b42d0494be1377c992fdc677caa4221ff17c3ddb132e，均与 QA1 相同。

- 核对 LocalQuerySettings.Verify 在连接身份、授权、结构及事务回滚通过后才返回 4 与唯一 catalog_unavailable。仅精确匹配该组合且 stderr 为空时，明确提示目录依赖查询关闭并剔除 profile，保留原有独立读设置。正常分支要求 0、唯一完整成功标记、无错误输出及有效目录对象。其他组合拒绝。Energy/Endpoint.cs:76、86 的定价分支跳过目录加载，采集、计划、实绩不依赖该目录。
- 仓根 `platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r6/test_preflight.py` 退出 0。直接调用主管所用 check()，合成临时 HOME、投影和子进程结果，1 个完整通过，缺目录及错目标 2 个受限通过，17 个错码、重标、混标、缺标或错误输出等组合拒绝。请新上下文仅复核该差异，禁连库与重启。
- 本人已就新版设备、监控、能源、采集反馈「这些页面都能正常查询」，仅代表这四类页面查询。细项、其他页面及终验不外推。返工未读私有配置、未连库、未启停真实进程。新辅助分支在下次启动生效。已回收合成 HOME，原有 r5/r6 资源按下文保留。

# r6 开发记录

已核 [批准稿 §6](spec.md) SHA256 03198d1cd2b9e5374fb31b84c8fcaf2531df5464ef3788985d077209a140e432。HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。本人批准全部已有授权页面只读，028 暂停。只写本记录与 .local/ARCH-BE-025/r6/，从 r5/work 已核候选取公开 C# 192 件，base.sha 摘要 77dc7967be80f14e2b60abec03b944ff3affd63f39fc5462092e7a4fd31a53ca。核 r5/candidate.sha 10/10。保留 r5 及其独立 HOME，无新增私密配置。原主管任一子进程退出即同时停止另一个，需定向重启 5190 保持原代理，复用同一 JS 副本。首次核 r5 进程组、监听和工作目录一致，API 在途 0。JS 实时使用 latest/browse，未见页面调用 PW010，保持禁用。
- r6/work/platform-world/backend-csharp 下 dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config --packages 本任务 r5/nuget -p:NuGetAudit=false 0。项目 Python -IB verify.py --private 0，合成目录、重键、时间、引用、摘要隔离及受保护真实目录在内存投影，不记录内容。

## r6 Developer handoff · 2026-12-23 上海时间

**交接对象**　仅本任务未提交的 .local/ARCH-BE-025/r6/ 副本与本记录，正式树未整合。以 r5/work 为前像，r6/candidate.patch SHA256 c0a084d9f3c81bb67298ba8c7d43dda37ebdb4789e43c8c20e827d9b95645830，r6/candidate.sha 清单 SHA256 61f6c5fb1b40f7aaf29e03259c77f73652df449a9d90bb824f70dc8d3f5b0f9e。r6/work 下 shasum -a256 -c ../candidate.sha 九件通过，r5/work 下 git apply --check ../../r6/candidate.patch 0。工作副本 backend-csharp 的 Program.cs、Configuration/{SharedDevStartup,TaskModules,LocalQuerySettings}.cs、Common/Errors/LocalBusinessBoundary.cs、app/Acquisition/Endpoint.cs、app/Observation/Profile.cs、tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs 和元数据预检列清单 read-columns.txt。r6/ 辅助为 catalog.py、verify.py、check.py、run.py、files、base.sha、candidate.patch 和 candidate.sha。API DLL SHA256 c0756961adca4eb4a7b5b42d0494be1377c992fdc677caa4221ff17c3ddb132e。

- 仅本机只读生效。catalog.py 使用 Python 公开纯校验规则在文件边界校验，拒绝链接、重键、替换及非私有文件。匿名管道只传指定业务投影、保留命名空间碰撞 ID 及已有授权。不传机器令牌、摘要、映射、PLC 旧参数。恢复四类已有读授权，未恢复管理写权。设备按角色目录和同库有效来源合并，已删除来源查询仅 admin。表计同名以库内目录覆盖，按实际角色范围读，定价独立判断。采集缺少主管或操作员服务端细分读授权，仅允许 admin，实时默认 options、历史 view=history、详情含 fullSample=true，均走本端有效会话。PW010、机器、Integration、租约、消费者、登记写、退出撤销、续期和 daily 均禁止。
- DEV 自检。初版编译 CS0104，删除冲突 using 后 dotnet build tests/AIIS.Backend.Tests -c Release --no-restore -p:UseSharedCompilation=false 0，零警告错误。dotnet test tests/AIIS.Backend.Tests -c Release --no-build --filter FullyQualifiedName~LocalBusinessTests 0，3/3。仓根项目 Python -IB .local/ARCH-BE-025/r6/check.py --metadata 0。只用既有专用 HOME，保留驱动连接验证并核有效授权、实际目标、采集六类只读结构及新增查询依赖 207 列，事务回滚，无业务行。未另取密码。
- 同一项目 Python -IB .local/ARCH-BE-025/r6/run.py --replace-r5。首次因 lsof 额外 f 描述符行退出 1，原服务未动。仅过滤描述符行后复核四个属主、父子、目录、监听和启动摘要，连续三次 API 无在途，原始只读，无已知未保存反馈，不窥探本人浏览器。仅定向 SIGTERM 旧主管，正常退出 0。替换窗口 18108 在无库合成替身下执行 §6.3 新增 12 GET、两类 options、价格、计划及实绩，无票和错票均 401，禁用 GET 和 POST 各五项 403。临时合成 HOME 和测试进程已回收。
- 18:25 换版就绪。主管 PID 68672，工具长会话 52989，dotnet 68776 使用 r6/work/platform-world/backend-csharp，pnpm 68778、node 68817 复用 r5/work/platform-world/frontend-javascript。lsof 仅回环 18108 和 5190。健康 200、JS / 200、代理 /api/v1/auth/me 未登录 401。未代登录或查看业务结果，r6 本人手测待反馈。r5 本人反馈不能替代本轮结果。
- 已运行时勿重复启动。确认本人未使用且无在途后，复核主管、工作目录、启动摘要及监听，再仅停止本任务主管。两端口均已空闲时在仓根执行 `platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r6/run.py --read-only`，前台保持终端。该入口重新核元数据，使用原专属配置，无需输入密码。本人用新浏览器上下文访问 http://127.0.0.1:5190 。回退仅在两端口已空闲时用 r5/start.py --read-only（完整命令见下文）。不注册自动重启。仍有 3307 通配、TLS 不核证书和本库广权风险。
- fresh Verification 仅用副本代码、合成测试及脱敏证据。可从独立测试目录按锁还原，执行上述 LocalBusinessTests 和仓根项目 Python -IB .local/ARCH-BE-025/r6/verify.py（无参数仅合成），不得加 --private，不执行 check.py、run.py 或真实启动器，不读取私有配置、不连接服务或数据库。028 保持暂停。待本人页面确认和正式整合，不据此授予终验。
- 已回收 r5 旧进程及本次无库替身。保留 r6/work、启动辅助、清单及 tmp 供当前服务与交接，r5/work、r5/nuget、r5/tmp、辅助与前像供 JS、还原和回退，专属 HOME 保留供本人使用。通知由协调者管理。待 028 解冻、正式整合、终验且本人确认不再依赖后定向回收。

# r5 B 开发记录

2026-12-23 上海时间。已核 [批准稿](spec.md) SHA-256 b69efb3bbf6cd19c02f7a2a0c30a85ddb6a194370dc335786d9b3b181d36cb27。Owner 批准 025 r5 B，确认上述条件，直接用 .env 里的账号。HEAD fb5498572c03d76dfaa472e4ac24d1aa53d76b6e。仅本文件及 .local/ARCH-BE-025/r5/，预留 5190 和 18108，本人配置仅在全部前置通过后定向写入批准的独立 HOME。028 QA1 F01–04 返工并行，未改正式源码。

- 旧等待。shasum -a256 匹配下文 r3 摘要。沙箱 ps 拒绝，提权 ps、lsof、pgrep 复核同属主、精确绝对路径、终端、waiting_confirmation、无子进程和网络连接。首次路径检查退出 1 未发信号。精确匹配后仅对该进程 kill -INT，17:01:41 cancelled，复核退出，检查命令 0。未输入或重放。lsof 仅见 3307 通配监听，5190、18108、5191、8000 未监听。
- git status --short、git ls-files、shasum -a256 留存 status、files、base.sha，公开前像 base 与 work，初始 362 文件复核一致。r3/c11 的 check.py、once、status.json 在记录后清退。两轮 notifier 由协调者管理。
- 仓根 platform-world/backend-python/.venv/bin/python -IBS .local/ARCH-BE-025/r5/pre.py --metadata。容器客户端显式 socket 参数失败三次 1（脱敏定位 2047），改用 r3 的 localhost UNIX 客户端 0。定向核目标配置及来源、容器标签、双栈映射、版本、非零 UUID、严格模式、上海秒差、TLS 能力、认证两表及四唯一键、无认证触发器。单一同名主体，无全局实权、动态授权、角色边、默认或强制角色、代理、表列或例程单独授权。partial_revokes 关闭，唯一库授权按转义字面匹配，无转授权，有 SELECT、INSERT、UPDATE、DELETE 及 CREATE、ALTER、DROP、INDEX。只读事务已回滚。仅 B 初筛，未取应用密码、未核应用连接、未启动或写库。

## r5 B 隔离副本和连接预检

- r3 通知结束由协调者核对并定向回收，已无 r3 目录。收到 028 r6 正式整合通知后刷新基底（初期 22 件摘要已改变，另纳入新件和公开 JSON、MJS）。git ls-files -co --exclude-standard 按公开源码筛选，tar 定向复制，445 件 base.sha 清单 SHA256 d87c9c4246d66dce02299fbd4533f58f03ed8d7cea5835ecfe6040bf6b5995c6。shasum -a256 -c 核 base、正式源均一致。保留 status 与 base 前像。工作副本 work/platform-world/backend-csharp 的 Configuration/{TaskModules,SharedDevStartup}.cs、Program.cs、Infrastructure/Persistence/SharedDatabase.cs、Common/Errors/LocalBusinessBoundary.cs、tests/AIIS.Backend.Tests/Configuration/LocalBusinessTests.cs 已实现本机模式及合成测试，未改 JS 源码。
- 项目 Python -IB pre.py --schema 两轮 0，模型从公开 database/base.py 及模型包加载，禁 settings。比对 57 表元数据与 SQLAlchemy，类型别名、字符集、精度、列、声明排序规则、索引、唯一性、CHECK 与 FK 数量。InnoDB，存在附加普通索引。maintenance_logs、stop_records.updated_at 实库比模型更严为 NOT NULL，RecordService.Write 显式填值，未验证写入。仅三项触发器与 a1c307f8d2e4 的时点、动作和正文匹配，仅采集历史写及同库事件，不开放该路径。无视图、例程、事件、匿名主体。认证撤销写上海到期与创建秒，Python 按到期界限显式清理，未运行清理或查历史。账号本库 CRUD 与锁读授权齐备，未试写。
- SDK 10.0.403。副本 dotnet restore tests/AIIS.Backend.Tests --locked-mode --configfile NuGet.Config -p:NuGetAudit=false 首次 NU1301，提权指定 --packages 本任务 nuget 后官方源重试成功。dotnet build tests/AIIS.Backend.Tests --no-restore -c Release 成功 0 警告 0 错误，API DLL SHA256 6891bb79509fe161435d17d00259dc8a407bf3889b2705080233bdc3a64af3bf。JS 离线安装缺包，首次联网审批超时，重试 pnpm install --frozen-lockfile 0。VSTest 沙箱 socket 拒绝，提权 dotnet test tests/AIIS.Backend.Tests --no-build -c Release --filter FullyQualifiedName~LocalBusinessTests 0，2/2。项目 Python -IB setup.py --synthetic 0，仅合成无库 18108，health 200，me/计划/实绩 401，退出、计划写、集成、采集、维护与控制拒绝 403，已停并删除合成 secrets。
- 项目 Python -IB activate.py --verify-and-fill。首次端口探查 OSError 1，调整复用已关闭连接后复核无监听。正式驱动独立 probe 使用同一 Release SharedDatabase、MySql.Data，回环 TCP 通过 SSL、目标、UUID、账号与完整匹配 host、CURRENT_ROLE、SHOW GRANTS、严格模式、上海 +08:00/28800、只读事务与认证 schema 核验，已回滚。首次写后比对因 .NET UTF-8 BOM 解析失败 1，已撤回文件，合成复现后按 utf-8-sig 修正，重跑 0，定向内存管道 dotnet user-secrets set --id aiis-ics-arch-backend-dotnet-dev，专属 HOME ~/.local/share/aiis/ARCH-BE-025-r5/ 下目录 0700、文件 0600，凭据只在 User Secrets 保留。TLS Required 不核服务器证书，3307 通配，数据库账号持有本库广权。
- Python action 权限、JS 两角色页面数组均存在，排班两侧采用，采集已采用但匿名查询、租约和接入禁止，ControlAgent、SchemaMaintenance 禁用。观测目录元数据为本人私有外部文件；profile.py 允许 producers 携带机器令牌摘要，未确认无秘密及同目标，未读取内容；观测、能源及相应角色权限保持关闭。开放 User、Service 健康、用户管理、项目、字典、任务字段、计划、实绩、排班、质量、维保的授权查询，默认仅允许登录 POST。未做本人页面或真实业务验证。

## r5 B 本人使用记录

- 仓根 `platform-world/backend-python/.venv/bin/python -IB .local/ARCH-BE-025/r5/start.py --read-only`，主管 44789、dotnet 44790、pnpm 44791、node 44829，由本次会话前台托管，仍运行。lsof 核对目录与 127.0.0.1:18108、127.0.0.1:5190 监听。/health 200、JS / 200、代理 /api/v1/auth/me 未登录 401 在 API 路由记录对应，无 8000 回落。仅在两个端口空闲且原实例已停时按上面命令免密码重启。用户使用中不替换，不注册自动启动。
- 2026-12-23 上海时间 Owner 反馈「登录和本人信息正常，计划及实绩列表正常」。本人使用的是 025 独立副本，未授予终验。授权日志归类仅按匹配模板与状态，本轮最初观察到 /api/v1/auth/login 200 一次、task-field-configs 200 十二次、plans 200 一次、performances 200 三次。本人信息按本人反馈，未另见登录后 me。其他模块未见进入日志中间件，前置拒绝无法从此日志统计，不推断有无业务数据或登录角色。JS 的 401 清本地票并跳登录，未发现自动退出或刷新，菜单退出即使 403 也清本地会话，不能证明撤销。建议使用后关闭独立上下文。
- 副本追加 scripts/local_business.py、双语 README、CODE_INDEX。脚本裸调用显示帮助 0。项目 Python -IB test_script.py 核新增链接、语法、合成私有写入和拒绝重用。初次 .NET 新 HOME 缺临时路径导致 NuGet-Migrations 失败，指定私有 TMPDIR 后通过。本人未开启 daily，未验证真实写入。禁止 Agent 代操作。
- 当前候选差异及摘要保留 candidate.patch、candidate.sha、base.sha、status、base 与 work。待 028 解冻逐项比对合并，再核正式构建和运行版本。CLI、probe、无库合成测试只作本次 DEV 验证。清退合成目录、驱动编译副本及生成器，保留最小源码与锁定依赖用于整合。主管仍使用 work、tmp、start.py、setup.py，保留至本人同意停用或替换。本人专用配置未经确认不删除。未改正式源码、真实数据、授权、TS、Python、Docker 或现场。

# r3 C1.1 恢复记录

2026-12-23 上海时间。[批准稿](spec.md) SHA-256 e7eea4fc1f2bf01b6fc2820787f93afb7630c125ace2e4cf4cc04fe09747bad6。协调者转达 Human Owner「那就先不改 3307 的端口绑定，继续 ARCH-BE-025 r3 C1.1，先只读核对一下 Python 现在用的数据库账号权限，看看 C# 能不能直接共用。」正式工作树基线及实现同下，仍仅更新本文件。

- 仓根执行 platform-world/backend-python/.venv/bin/python -IBS .local/ARCH-BE-025/r3/c11/check.py --screen。协调者启动本机独立 Terminal，最后通知阶段为 waiting_confirmation，进程等待本人操作，尚无连接或权限结论。须本人确认可信网络、双栈通配风险和 Python 现用目标及来源后输入 YES，再在 /dev/tty 无回显提供库名、应用账号。禁止输入密码、root 或发送原值。取消或失败停止，禁止重放。
- 入口限单次，先核对本地 UNIX context、指定容器状态、标签、镜像与映射。预定使用既有管理通道、只读事务和回滚，核对目标、严格模式、会话偏移、TLS 能力、两表列、四个单列唯一键及触发器，再仅筛查候选同名主体和直接明显超权。按 [MySQL 8.4 TLS 状态](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-tls-channel-status-table.html)和[权限字段](https://dev.mysql.com/doc/refman/8.4/en/grant-tables.html)审查 SQL。若无阻塞仍需进一步审查角色和完整授权，并由本人私下进行应用连接校验。本次未启动服务，未更改映射或数据库。
- DEV 离线自检。项目 Python -IBS 裸运行仅帮助退出 0，非终端拒绝退出 1，合成非法标识均拒绝。首次模拟测试因沙箱拒绝 /dev/tty、驱动等待读取而中断，已定向停止驱动。获准终端仅打开并关闭 /dev/tty 退出 0。改用 Python -IBS 内联合成伪终端，在临时副本以伪终端描述符替代 /dev/tty、模拟容器与数据库返回，检查无回显、取消和 DDL 停报分别退出 2、重复执行退出 1，状态文件权限 0600，驱动退出 0。未以模拟结果判定真实权限或 SQL 可执行性。
- 已回收模拟测试目录和进程。保留 .local/ARCH-BE-025/r3/c11/ 下 check.py（SHA-256 fba48bda8a8269c2df6ca36f8134fd3e915d62bba826d46122a660cfe56ba73b）、once、status.json 与交互终端供本人本轮继续，任务目录至 c11 均 0700。完成、取消或失败立即确认进程与连接关闭，持久化脱敏结果后、交接前定向清退上述本轮辅助文件。notifier/ 由协调者管理。

## r3 首次暂停及 r2 历史原文

以下原文 SHA-256 为 dc52150acf754452db81da810f9d7c54642f64140d7dc25f658c616345c89665。

Task ID: ARCH-BE-025
Revision: r3
Status: dev_blocked
Owner Role: Development
Allowed Writers: Development
Handoff: 按 Human Owner 要求停在本机检查，待 Owner / DBA 确认目标与网络，未进入 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r3 C1.1 本机检查暂停

截至上海时间 2026-12-22 23:57:41 +08:00。[批准稿](spec.md) SHA-256 e7eea4fc1f2bf01b6fc2820787f93afb7630c125ace2e4cf4cc04fe09747bad6，仅 C1.1。协调者转达 Human Owner 原话「目标或网络不确定，先停在本机检查」。正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交，仅更新本文件。

1. shasum -a256 与 git rev-parse HEAD 退出 0。[连接检查](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs)和[结构检查](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) SHA-256 分别为 d244a2357934c290ad2f4b03c6136c26bf7596d4a1b3ec2412a5cd4c47b14f8f、20cdf24a3e91e60f0684ace8709a00b8d98656099f8717e97b05b2369fb78283。仅审阅源码。
2. docker context inspect <本机上下文> --format '{{.Endpoints.docker.Host}}' 管道 grep -q ^unix: 退出 0。docker --context <本机上下文> container inspect --format <运行状态、Compose 项目和服务比对、3306/tcp 映射> <指定容器> 沙箱因 socket 权限退出 1，获准同命令退出 0。运行中，项目及服务与 [database-only 定义](../../deployment/docker-compose.database-only.yml)一致。3307 分别绑定 IPv4、IPv6 通配，包含回环，存在非回环暴露风险。未探测外部可达性，未确认网络可信或实际 Python 目标。
3. 未连库，未读真实配置、账号、凭据或日志。未验证实例、库名、严格模式、时区、TLS、表结构、四个唯一键、触发器、实际身份、角色及完整权限。未判定账号是否超权或可复用。未建号改权、写库、启停服务、启动 C# 或调整端口。C1.2 与 C2 未批准。
4. 恢复前须由 Owner / DBA 私下确认现用 Python 目标与应用账号来源，确认当前网络可信且接受通配暴露风险，并由 Owner 明确继续。若需改绑定或调整权限，须另批。当前无 QA 交接。首次 python3 -IBS 内联检查误判 c11 目录应不存在，退出 1。核对仅含协调者 notifier 后，按本角色资源范围重新检查历史字节、链接与新增行空白及 git diff --check -- 本文件退出 0。未创建辅助入口，无临时资源。协调者通知目录未触碰。

## r2 历史原文

以下原文 SHA-256 为 6da9ae3671dab8cf5cf04b607768948c29ea63d3a2326b5b8a4b1b6f767dabc4。

Task ID: ARCH-BE-025
Revision: r2
Status: dev_blocked
Owner Role: Development
Allowed Writers: Development
Handoff: C1.1 未能确认合规专用账号，停交 Human Owner / DBA 核实，未进入 Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# C1.1 只读预检

2026-12-22 22:36:10–22:37:56 +08:00。[批准稿](spec.md) SHA-256 61c0a77b80916de9f2535facbcbc0bb1781debd0db7effdd615caf6d990acf1f，仅 C1.1。正式工作树 HEAD 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1，未提交，仅本文件。shasum -a256 核对批准稿、历史及正式源码，退出 0。[SharedDatabase](../../backend-csharp/Infrastructure/Persistence/SharedDatabase.cs) 与 [SharedSchema](../../backend-csharp/Infrastructure/Persistence/SharedSchema.cs) SHA-256 依次为 137aa3a258dc368c750664e2927e893dba79e5a6f1c503b8a408ecf6fff0d475、20cdf24a3e91e60f0684ace8709a00b8d98656099f8717e97b05b2369fb78283。

## DEV 自检与停止依据

1. docker context inspect <本机上下文> --format '{{.Endpoints.docker.Host}}' 管道匹配 UNIX 前缀，退出 0。docker --context <本机上下文> container inspect --format <运行状态及数据库端口映射 JSON> <指定容器> 管道经 grep -Fxq 比对运行且唯一回环映射，沙箱与提权管道均退出 1，未据此单独判定原因。
2. 提权后同一定向 container inspect 退出 0。首次字段判断运行 true，两项 HostPort 均符合，HostIp 均非独占回环。初判暂停后核对 [Compose](../../deployment/docker-compose.database-only.yml)，原定义未限制独占回环。按协调者确认修正判据，同一命令限定运行状态、Compose 项目和服务标签、3306/tcp 映射，退出 0。三项匹配，3307 各有一项 IPv4、IPv6 通配，包含 IPv4 回环。未验证外部可达性，存在非回环暴露风险，未改绑定。
3. docker --context <本机上下文> exec -i <目标容器> sh -c '<仅容器内用已注入管理凭据原地认证并 exec mysql>'。先用 --no-defaults --no-login-paths --protocol=SOCKET --skip-reconnect -uroot -BN <库>，再用 --protocol=socket -uroot --batch --skip-column-names --skip-reconnect，均退出 1，未返回查询结果。本机 mysql-client errmsg.h 与项目 PyMySQL constants/CR.py 确认客户端 2047 为未知协议，未报认证拒绝，未更换凭据。修正为 --no-defaults --host=localhost -uroot --batch --skip-column-names --skip-reconnect，退出 0。标准输入 USE 指定库，START TRANSACTION READ ONLY，以下仅 SELECT，最后 ROLLBACK。连接已关闭。
4. DATABASE()、VERSION()、@@port 与既定目标一致，MySQL 8.4.6。单连接内 @@server_uuid 经 IS_UUID、长度 36 和非零检查，无历史 UUID 明文可比。会话严格模式符合，全局与会话均 SYSTEM，观测偏移 28800 秒。TLSv1.2 在配置中，performance_schema.tls_channel_status 主通道启用，未强制安全传输。未验证 .NET 加密连接、历史时间或清理策略。
5. information_schema 限当前库 users、token_blacklist。TABLES 两表引擎和排序规则匹配，COLUMNS 按 SharedSchema 对列类型、可空性、文本排序规则、自增、生成及撤销时间默认约束汇总匹配 14/14。STATISTICS 共 6 行，4 行符合预期唯一索引行判据（唯一、首列、无前缀、可见、主键 id 或指定用户名索引或非主键 token）。未独立证明另两行非唯一、所有索引均单列或四目标逐一唯一，结构仅部分确认。TRIGGERS 两表计数 0。
6. @@mandatory_roles 为空。mysql.tables_priv 限目标库两表、FIND_IN_SET 判断 Select，按 User、Host 分组要求两张不同表同时满足，外层 COUNT 为 0。无直接满足者可核准，立即停止。未展开分拆角色或混合授权，不能断言无间接读权。未确认任何主体的专用来源、授权主机、可启用或继承角色、其他表、列、库级、全局、动态、管理和转授权边界。禁用广权或管理主体代替。请 Owner / DBA 补核既有专用主体及完整有效权限，确认仅两表 SELECT 和无附加权限的 USAGE。复跑、建号、改权另批。
7. 未查认证材料或业务行，未写库、启停服务或修改配置，未启动 C#。C1.2、C2 未执行。python3 -B 内联检查历史字节 SHA-256、链接和新增行空白，git diff --check -- tasks.md 均退出 0。本目录未跟踪，另以文件内容核对。无临时资源。

## r1 A+B 历史原文

Task ID: ARCH-BE-025
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: ARCH-BE-025 r1 A+B DEV1 已整合，交 fresh-context Verification 独立复核
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# 开发记录

[批准稿](spec.md) SHA256 ef35a49a1b959d78a6fa11eaf3494d34b4e6387d00101551cee4bdab8da860ce。基线 47ea2fe62b4ae9a7a4454c6a47115ea74edaefd1 加正式树未提交的 024 等变更。先配置、共享适配及身份，再无库和隔离自检、文档、差异及交接。C1/C2 未批。
预登记 .local/ARCH-BE-025/dev/、desktop-linux mysql:8.4.6 容器 be025-dev-mysql、网络 be025-dev-net、卷 be025-dev-data、库 be025_dev、be025_dev_ro 和 be025_dev_web。仅回环 3325、18108、18109、5192。

## DEV1 正式交付

未提交，基线见上。相对开工前 baseline.json，除本文件外仅 [C#](../../backend-csharp/README.zh-CN.md) 下 14 项。开发副本 src 与正式交付逐文件相同。下列清单的整体验证指纹为 .local/ARCH-BE-025/dev/diff.json 的 SHA-256 `7b509b2de2eac4bc3fdac2d9b02516a033e20218383c8ea835500883b0caf2ba`。可从仓根用 Python 对下列 14 项仓根相对路径排序，将路径至文件 SHA-256 小写 hex 的字典用 json.dumps(..., indent=2) 编码为 UTF-8（无尾换行），再算 SHA-256。

- Configuration/{StartupConfiguration,UserStartup,SharedDevStartup}.cs。Store 与显式开关决策，专属 secrets 来源检查和注册。
- Infrastructure/Persistence/{SharedDatabase,SharedSchema}.cs。限制连接字段、隔离目标和 TLS，每次借出时检查实例、授权账号名、会话模式、时区、两表列与唯一键。
- Infrastructure/Auth/SessionTokens.cs、app/User/{AuthService,Contracts,ModuleManifest,SharedAccounts}.cs。独立签发域和撤销前缀，绑定数据库、实例、身份及摘要。沿用原入口及端点，按 id 重查，分别提交 access 和可选 refresh。
- tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs、README.md、README.zh-CN.md、CODE_INDEX.md。无库负例、双语配置与风险、源码索引。未改任务索引、024 白名单、维护、Plan、JS、Python、历史任务、依赖与个人配置。

## 命令与复跑依据

macOS arm64，SDK 10.0.403。D=.local/ARCH-BE-025/dev，以下临时驱动仅为本轮执行记录。由独立验证者在专属 QA 目录重建，不读取 DEV 的密钥或复用其库。正式可复用入口为 [测试](../../backend-csharp/tests/AIIS.Backend.Tests/Auth/SharedDevTests.cs)、[原 HTTP 回归](../../backend-csharp/tests/scripts/auth-check.mjs)和[原浏览器检查](../../backend-csharp/tests/scripts/persistent-auth-check.mjs)。

1. A。仓根执行 bash "$D/build.sh"、python3 -B "$D/a.py" 均 0。复制正式 C# 至隔离 src，排除 bin、obj、logs、.env 系列与个人设置，隔离 HOME、DOTNET_CLI_HOME、TMPDIR、NUGET_PACKAGES。对 tests/AIIS.Backend.Tests 与 tests/AIIS.Backend.AuthHost 依次执行下列还原和编译（含 API 工程），源为协调者按三锁准备的 92 包。零警告、零错误。无库 58/58。两种权限规则均实测 401/403/204，原 Plan health、文档别名及无认证探针回归通过。未运行其他任务的 MySQL 用例。

```sh
dotnet restore "$project" --locked-mode --source "$offline" -p:NuGetAudit=false
dotnet build "$project" --no-restore
dotnet test tests/AIIS.Backend.Tests --no-build --filter "TestCategory!=MySQL"
node tests/scripts/auth-check.mjs
node tests/scripts/auth-check.mjs formal
```

2. [配置约定](../../backend-csharp/README.zh-CN.md)的隔离 secrets 位于独立 HOME 下 .microsoft/usersecrets/aiis-ics-arch-backend-dotnet-dev/secrets.json。Development 环境在副本根执行 `dotnet bin/Debug/net10.0/AIIS.Backend.Api.dll`。无数据库仍启动，两份 OpenAPI 均为 User - Authentication 四项和 health，Plan 返回 404。逐项去掉连接、库、账号、UUID、任一密钥、隔离选择，以及 Store 覆盖、User 关闭、Plan 开启、账号或写开关环境覆盖、非开发、通配 URLS 共 14 个进程均退出 1。首轮 VSTest 沙箱绑定失败 1，改为获准回环执行。初次负例使用低优先级 ASPNETCORE_URLS 超时退出 1，改测实际生效的 URLS。
3. B。python3 -B "$D/mysql.py" 退出 0。desktop-linux 本地 mysql:8.4.6 镜像 869218921e61，网络与卷按预登记，回环映射 3325:3306，独立管理员随机秘密，容器 TZ=Asia/Shanghai，系统会话初值 SYSTEM。独立复跑时先检查端口及资源名无占用，按批准稿替换整套轮次名称，使用 docker network create、docker volume create、docker run --pull=never -d --name "$container" --network "$network" -v "$volume:/var/lib/mysql" -p "127.0.0.1:$port:3306" -e MYSQL_ROOT_PASSWORD -e TZ=Asia/Shanghai mysql:8.4.6。仅由本轮管理员在新建的 utf8mb4_0900_ai_ci 库内执行以下夹具，分别授予只读和追加账号两表 SELECT，追加账号额外仅 token_blacklist INSERT，SHOW GRANTS 复核。实际默认返回 now()、DEFAULT_GENERATED。

```sql
CREATE TABLE users(id INT AUTO_INCREMENT PRIMARY KEY,username VARCHAR(50) NOT NULL,
 password VARCHAR(255) NOT NULL,name VARCHAR(100) NOT NULL,role VARCHAR(20) NOT NULL,
 phone VARCHAR(20),email VARCHAR(100),is_active TINYINT(1) NOT NULL,
 created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL,UNIQUE KEY ix_users_username(username)) ENGINE=InnoDB;
CREATE TABLE token_blacklist(id INT AUTO_INCREMENT PRIMARY KEY,token VARCHAR(500) NOT NULL UNIQUE,
 expires_at DATETIME NOT NULL,created_at DATETIME NOT NULL DEFAULT (now())) ENGINE=InnoDB;
```

4. 仓根依次 bash "$D/run.sh" 后接 b、matrix、browser、fault、inject、end 各 0。用项目 backend-python/.venv/bin/python -B 通过 runpy.run_path 单独加载 core/security.py 的 hash_password，不加载 Python 应用或配置。生成随机密码、24 个三字节中文字符密码及异常摘要夹具，用户包括合成 operator、带重音和中文用户名，联系方式 NULL，创建秒固定为上海 2026-01-01 00:01:02。预置普通 UUID 和合成旧键。各矩阵前后对 SHOW CREATE TABLE（排除变化的自增计数）、SHOW GRANTS、按 id 排序用户及原两条撤销做内存摘要对照。故障夹具恢复后相同。多轮累计新增 24 个不同 pw-cs- 规范键，原记录保留。只读登录、me、刷新正常，有效退出 503 零写入。
5. 在 /api/v1/auth 下，POST login 传 username/password。大小写及重音等价返回库内原名和 sub，尾空格不等，72 字节成功、73 字节和错误凭据及异常摘要 401，缺字段 422 detail 数组。GET me 用 Bearer，POST refresh 用 refresh_token。UTC 与 Asia/Shanghai 两实例共用本轮密钥，URLS 分别指向 18108、18109。资料一致，空联系方式和 +08:00 正确，寿命 900/86400。类型互换、篡改、过期、错误 issuer/audience、普通 UUID、错误绑定、id 及原名错配均拒绝。跨端采用合成异域声明，未启动 Python 服务。改角色即时降权，停用、未知角色、改名、同秒换摘要、删除及同名新 id 时旧票 401，完整恢复原行可复现旧票恢复，单独轮换任一密钥后均拒绝旧票。
6. POST logout 无正文和 {} 仅撤销 access，有效同身份 refresh_token 再撤销一条，成功 data=null。无效及其他人 refresh 返回 401 且首条保留。受保护 401 均有 Bearer。四并发跨实例最终 200/200/401/401，仅一行。重启后仍拒绝已撤销票，expires_at 与 exp 上海秒值相同，created_at 在实际操作秒附近。
7. 浏览器按批准稿设置所有 VITE 变量，仅 Vite 子进程，隔离 JS 无 .env，按原锁由协调者准备。运行 `pnpm --config.verify-deps-before-run=false dev --host 127.0.0.1 --strictPort`。仅使用本轮 _web、AllowLogoutInsert=true、合成 operator，设置 AUTH_CHECK_ROUND 为 dev（独立轮为 qa），AUTH_PLAYWRIGHT 为本机 Playwright 模块绝对路径，AUTH_CHROME 为本机 Chrome 可执行文件。私有生成器通过标准输入传入口令给 `node tests/scripts/persistent-auth-check.mjs`。真实非持久 Chrome 两个上下文，JS 错密 401、登录 200、重载 me 200、无正文退出 200、旧 access 重放 401、重登后外部退出再重载 me 401 回登录。Swagger 登录 200、Authorize 后 me 200、无正文退出 200、同票 me 401、清授权。新增三条。未迁移的 GET /api/v1/monitor/observation-options 返回 404，业务页不可据此验收。首次合成口令超 JS 20 字符上限失败 1，临时驱动缩进错误 1，修正并使用 20 字符夹具后通过，结束恢复用户。
8. 错库名和账号与连接不符启动退出 1，错实例、只读账号强开写入、撤回 SELECT、改变 name 长度、用户名唯一前缀、去掉 token 唯一、改变用户名排序规则均实测脱敏 503。管理员临时 BEFORE INSERT 触发器仅对指定第二条置 NULL，实测退出 503、access 401、refresh 仍可用，随后移除。首次恢复显式 COLLATE 造成 SHOW CREATE 不同退出 1，改为初始隐式排序规则后复验通过。另在 injected 单独副本将 SET SESSION 改为 +00:00、在真实 CommitAsync 返回后模拟抛 IOException，分别观察登录 503、退出 503 且重放 401。该项为故障注入，未模拟真实网络中断时序。正式副本在 docker stop 后断库登录 503。仅在已释放的 3325 回环端口用合成 MySQL 无 TLS 握手验证 503，客户端未发凭据。成功路径的非空 Ssl_cipher 由每次连接校验。TLS Required 不认证主机身份。
9. git diff --check -- platform-world/backend-csharp、python3 -B "$D/audit.py" 均 0。核对交付与 src、相对链接，解析正式副本 509 条及故障副本 14 条 JSONL，未命中合成秘密、用户名、摘要、JWT、堆栈、查询及插入语句标记。未留截图、响应、trace 或 HAR。

## 交接与限制

请 fresh-context Verification 在 3326 独立复现，不复用本轮服务、账号、数据、密钥和结论。仅隔离开发验证。真实 dev 未读写，3307 未接入，C1/C2 仍需独立批准。DBA 另核实授权主机、触发器、历史时间和清理策略。完整复刻及提前删除撤销的风险见双语说明。原 JS 无自动续期。未发布、推送或部署。

已关闭浏览器、Vite、两个 API、测试进程和临时握手监听，删除每次运行的隔离 secrets.json。专属容器 be025-dev-mysql 已 stop 并核对 exited，3325、18108、18109、5192 可重新绑定。保留该容器、be025-dev-net、be025-dev-data 与 .local/ARCH-BE-025/dev/（含 JS 副本、隔离 HOME、私有合成夹具、构建、日志、驱动、差异指纹及故障副本），用于复核。终验完成且确认整合和证据后由协调者按授权定向清退。公共离线源、基线和通知资源归协调者。
