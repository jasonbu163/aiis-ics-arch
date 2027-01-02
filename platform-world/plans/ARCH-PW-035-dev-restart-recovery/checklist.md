Task ID: ARCH-PW-035
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验通过 ARCH-PW-035 r1，交协调会话同步索引并核对临时资源清退情况
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Linux Docker Desktop 已登记 Python + TS Dev 站点恢复
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 批准范围 → Development → fresh-context Verification → Human Owner 最终验收

## QA1 结论

**qa_failed**。2026-12-28 上海时间，独立 Verification 在 fresh context 复核 [r1 批准范围](spec.md) 和 [Development 交接](tasks.md)。完全注销后普通 stop 失效，重新启用可清除主动停止并覆盖原基准，手动更新可接管来源不符的应用。正式源码已整合、未提交，现场不具备本轮放行依据。Human Owner 未终验。

基线 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。已读根契约、PW 与部署入口、任务及正式树差异，包含未跟踪的模块和测试。登记与实现 SHA-256 如下。

| 文件 | SHA-256 |
| --- | --- |
| spec.md | `2b9b4e1e1556131719f5755a82400f4d67dba68296c6ee4eee293c3e8a16f1b3` |
| tasks.md | `d5dd9772d54aa3e78054a7bafab4751987eac5eb4af9d434ba1a37684ae287a3` |
| dev.mjs | `87a6c1746f77d8cca1fbf587ee971eacdd9e61e674d7d78c76a6e5bc3f1c3c08` |
| lib/recovery.mjs | `cb25cc78e378970725fb188ca34278c589fe29cce11426eb076567b8a28a7389` |
| lib/autostart.mjs | `b3fc5a9d759159cf5346676e0b0f9dfae420329a2a7f8ae03cbad22907d14ffa` |

## 阻断与复现

1. **F-001 · AC1、AC4、AC5**。完全注销保留 `mode=off` 的登记。[dev.mjs](../../deployment/dev.mjs) 第 162–167 行仍拦截 Linux stop，[recovery.mjs](../../deployment/lib/recovery.mjs) 第 415–416 行回调普通流程，只向 operate 传入五个参数。第 208 行 `parseEnv(devSource)` 收到 undefined，在核验和停止原容器前抛出 `ERR_INVALID_ARG_TYPE`。预期注销后可以走原有 stop。用 `node --input-type=module` 和 node:vm 执行 tests/dev.test.mjs 同样截取的入口，argv 设为 Linux stop，lstatSync 模拟登记存在，localEngine 返回 linux/amd64，recovery 模拟 off 分支直接调用 work()，使用真实 node:util.parseEnv。退出 1，栈为 parseEnv → operate → work → recovery → main。
2. **F-002 · AC1、AC3、AC4**。第 396–410 行把保留登记的 off 与首次登记合并处理。第 241、245、262 行跳过旧指纹比对并重采基准，第 328 行置 run=true。独立负例 A 在停止失败、三个服务仍健康后注销并重新启用，未显式恢复或更新，run 从 false 变回 true。负例 B 只在注销后替换同名健康后端完整 ID，再启用并未拒绝。合并复现实测 ID 首位由 2 变 7 且 run=true。要求保护原停用意图和已有基准，不能把重新启用当作接管同名对象的依据。
3. **F-003 · AC3、AC4**。第 463–478 行只在删除后检查一次项目成员。随后 dev.mjs 第 472–476 行执行 create --no-recreate，created 钩子认可任意不同于旧 ID、状态为 created 且符合部分模板特征的同名对象。替身在 afterRemove 后插入来自 `/other/compose.yml` 的两个已创建对象，本次 create 没有创建应用，仍通过启动前校验并在模拟健康后提交新 ID，实测 `backend=7 frontend=8 updating=false`。应在启动和提交前确认新应用确属本次更新，无法证明时保持暂停并拒绝接管。

F-002、F-003 均在 `platform-world/deployment/tests` 使用以下方式从 stdin 运行，每次只取一个负例，复用真实恢复模块和隔离 CLI，不修改测试。A、B、C 各退出 1，分别为运行意图断言失败、Missing expected exception、暂停标志断言失败。

```sh
for which in A B C; do
  (
    sed '/^  const entry=reg()/,$d' recovery.test.mjs
    case "$which" in
      A) echo "fault='stop'; assert.throws(stop); assert(!reg().run); disable(); fault=''; enable(); assert(!reg().run)" ;;
      B) echo "const old=reg().ids[1].id; disable(); nodes[1].Id=hash(7); assert.throws(enable); assert.equal(reg().ids[1].id,old)" ;;
      C) cat <<'NODE'
  recovery('up','python-ts',[],hooks=>{
    hooks.beforeRemove()
    const apps=nodes.splice(1)
    hooks.afterRemove()
    for (const [i,n] of apps.entries()) {
      n.Id=hash(7+i)
      n.Config.Labels[label+'project.config_files']='/other/compose.yml'
      n.State={Status:'created'}
      nodes.push(n)
    }
    hooks.created({})
    nodes.forEach(n=>n.State=healthy())
  })
  assert(reg().updating)
NODE
      ;;
    esac
    echo '})'
  ) | node --input-type=module
done
```

## 其余验收、命令与限制

- AC1、AC4 的常规模式切换、XDG 所有权与冲突、特殊路径、无 PATH、超时、等待时 stop 或注销、重复登录、锁冲突及失败暂停替身通过。额外模拟首次 info 暂不可用、随后就绪，观察到 start1、start2、start3。C# 暂停及切回仅有钩子模拟，受 F-003 限制。
- AC2 在原替身内通过。仅 ID 漂移、退出 0 或 255、组合变化、部分及全部健康均按序处理，在线 UUID 校验和备份后才提交。负例覆盖异常状态、OOM、端口、镜像、卷、TLS、配置、检查后替换、UUID 与登记中断，未见替身越界启动或输出测试密码。AC3 整体因 F-002、F-003 失败。
- 对照 Dev 基础、volume、Python + TS 和 C# + JS Compose、Dockerfile 与启动器。额外试验将新应用 created 时的 NetworkID 置空，启动后填回原网络 ID。第 83–86、469、477 行把动态值纳入前后相等检查，模拟退出 1。原测试复用运行中的网络 ID，不能覆盖此差异。该项为兼容性风险，尚无方德实际 inspect 样本证明现场一定出现。建议返工时区分创建与启动阶段并保持最终网络身份核对。
- AC5 已检查默认入口分流及原有两种存储、两套组合、旧站、准备镜像、database-only、Prod 离线回归。额外 stdin 替身模拟 Darwin、Win32 和 Linux default 原生环境，均拒绝启用且无登记、登录项或启停。首轮替身错误限定所有 context 为 desktop-linux，修正临时替身允许原生 default 及 Linux 元数据后退出 0。完全注销后的 Linux 回退仍受 F-001 阻断。
- Darwin arm64、Node v22.19.0。在 `platform-world/deployment` 执行 `for f in dev.mjs lib/{recovery,autostart,engine}.mjs tests/{recovery,autostart,dev}.test.mjs; do node --check "$f" || exit; done` 和 `node dev.mjs`，退出 0。无参只输出帮助。
- 在 `../../.local/ARCH-PW-035` 建独立空目录 testdir，`PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，共 160 项，159 通过、0 失败、缺 pwsh 跳过 Public help and invalid arguments leave the site untouched。套件包含离线 Compose config 解析，恢复模块使用隔离 HOME、XDG、Socket 和子进程替身。未操作 Docker 引擎或真实登录项。
- `python3 -B -` 扫描十份双语 Markdown 的相对路径、标题与 HTML 锚点，258 处全部通过。帮助和文档命令对应，实际行为偏差见阻断项。`git diff --check` 退出 0，四个未跟踪脚本无行尾空白。核对 `git status --short -uall`、`git diff` 与未跟踪内容，未见范围外实现改动。本轮仅写本清单。

退回 Development 补充入口级回归与身份负例，完成后重新交接独立 QA。实机引擎、镜像内命令、MySQL 崩溃恢复、桌面触发、重启、局域网登录与原样本、Mac、Windows 和原生 Linux 实机回归均未验，须另批。未部署、写库、提交或推送。

临时资源已回收。测试使用的隔离 HOME、XDG、工作树及空的 qa1 子目录均已清理，`.local/ARCH-PW-035/` 确认空后移除。无保留资源。

## QA2 结论

**qa_failed**。2026-12-29 上海时间，ARCH-PW-035 r1 第二次交接。QA1 的 F-001 至 F-003 回归通过。首次登记接受配置来源不符的应用，恢复前已核对的宿主挂载被替换后仍可启动并提交新引擎 ID。AC3 不通过，退回 Development。正式树已整合、未提交，未在目标机部署或启用，Human Owner 未终验。

独立 fresh context 复核根契约、PW 和部署说明、完整三文件、正式树 diff、未跟踪文件及测试。HEAD 为 QA1 同一基线。`shasum -a 256` 核实 spec、autostart 与 QA1 相同，tasks 为 `b6114deb76bdeb6df7f2364645b556cbe5b04ab993c9367f626a10f8edee1fd6`，dev、recovery 及两份对应测试与 [QA2 交接表](tasks.md) 四项完全相同。仅写本清单。

### 阻断与复现

1. **F-004 · R2.1、R2.2 / AC3**。[recovery.mjs](../../deployment/lib/recovery.mjs) 第 88–106、258–262 行首次接入只检查项目、服务、工作目录等，未判别 Compose 配置文件来源。第 465–470 行的配置链检查仅用于后续显式更新。将原健康站点的后端 `com.docker.compose.project.config_files` 单独改为 `/other/compose.yml`，首次启用退出 0、写入 auto 并安装登录项。退出 255 后登录实际得到 `start1,start2,start3` 和成功记录。应在首次接入时拒绝该来源且不落登记或登录项。现有正向替身没有提供这一来源字段。
2. **F-005 · R2.2、R2.3 / AC2、AC3**。第 269–272 行只在探针前解析宿主 bind 源真实路径。第 246–257 行的 guard 复查容器 inspect 字符串及指纹，未再次验证其指向。已登记后模拟原容器全部退出 255、仅引擎 ID 变化，第一次只读探针后把前端 index.html 换为指向 vite.config.ts 的符号链接。下次 guard 时已可离线查明。实际登录仍启动 MySQL、后端、前端，返回成功并将引擎 ID 从 old 改为 changed。在同一时点移走前端 src 也未拒绝。预期在下一次复查时中止，零启动且保留原 ID。替身只证明控制流漏检，不推断现场容器挂载替换后的具体表现。

在 `platform-world/deployment/tests` 执行以下两例，沿用交接的 HOME、XDG、Socket、用户和 CLI 替身，按原样导入隔离副本的 dev.mjs。每例 Node 测试均退出 1，分别为启用返回 0 而非 1、启动序列非空。行号对应本轮交接哈希。

```sh
for mode in config bind; do
  (
    sed '170,$d' recovery.test.mjs
    cat <<'NODE'
  for(const path of ['windows/endpoints.mjs','windows/csharp.mjs']) fs.copyFileSync(join(source,path),join(cwd,path))
  const chain=['docker-compose.dev.yml','docker-compose.volume.yml','python-typescript/docker-compose.dev.yml'].map(k=>join(cwd,k)).join(',')
  for(const n of nodes) n.Config.Labels[label+'project.config_files']=chain
  let round=0
  async function entry(...args){
    const argv=process.argv
    try {
      process.argv=[process.execPath,join(cwd,'dev.mjs'),...args]
      await import(pathToFileURL(join(cwd,'dev.mjs'))+'?r='+ ++round)
      return process.exitCode||0
    } finally {process.argv=argv;process.exitCode=0}
  }
NODE
    case "$mode" in
      config) cat <<'NODE'
  nodes[1].Config.Labels[label+'project.config_files']='/other/compose.yml'
  const rc=await entry('recovery','enable','--auto-start')
  if (!rc) {
    exit()
    await entry('recovery','login',reg().paths.key)
    console.error('config',reg().mode,calls,last().ok)
  }
  assert.equal(rc,1)
NODE
      ;;
      bind) cat <<'NODE'
  assert.equal(await entry('recovery','enable','--auto-start'),0)
  exit()
  const path=join(cwd,'../frontend-typescript/index.html')
  afterProbe=()=>{fs.renameSync(path,path+'.prior');fs.symlinkSync('vite.config.ts',path)}
  engine='changed'
  const rc=await entry('recovery','login',reg().paths.key)
  console.error('link',fs.lstatSync(path).isSymbolicLink(),calls,last().ok,current())
  assert.deepEqual(calls,[])
  assert.equal(rc,1)
NODE
      ;;
    esac
    echo '})'
  ) | node --input-type=module
done
```

### 验收覆盖与命令

- AC1 常规接入、重复、模式转换、离线状态与注销、登录等待和冲突测试通过。另以 stdin 注入第一次 info 暂不可用，随后就绪，观察到原三容器顺序启动。首次接入身份负例见 F-004。
- AC2 常规 ID 漂移、0/255、组合变化和部分或全部健康、顺序、备份、在线 UUID 与禁止动作替身通过。检查后换源时的提交不满足条件，见 F-005。AC3 已覆盖镜像、卷、TLS、配置、OOM、状态错误、异常退出码、超时、容器 ID 替换、引擎再变及写入中断，仍有以上两个阻断。
- AC4 原 stop 回调实参和注销后的普通控制回归通过。另重放停止失败后注销再接入及同名替换，两项通过。手动更新钩子回归拒绝缺本次标记、错误来源、错误或持续为空的网络 ID 及启动后替换，失败时保持暂停。等待期间 stop 或注销、锁冲突、显式恢复、切换 C# 再返回 Python 替身通过。人工更新的完整 Compose 生命周期未作实机验证。
- AC5 默认入口、四类引擎、旧站、两种存储、两套组合、准备镜像、database-only 和 Prod 相关离线回归未见新增失败。另通过上述隔离入口模拟 darwin、win32 和 Linux 设置 default，启用均拒绝且不写登记、登录项或启动容器。对照实际 dev.mjs、三层 Compose 和 Dockerfile，以示例文件、假凭据和不存在的 Engine Socket 运行两套 `docker compose -p aiis-ics-arch-dev -f docker-compose.dev.yml -f docker-compose.volume.yml -f <组合>/docker-compose.dev.yml -f - config --format json`，stdin 叠加两项应用标签，退出 0。标签仅在应用上，Python + TS 环境、挂载数量、镜像与命令匹配。静态模型不能证实真实 inspect 标签及运行态。
- Darwin arm64，Node v22.19.0。部署目录运行 QA1 同一组七份 `node --check`、`node dev.mjs`、`git diff --check` 均退出 0。无参仅帮助。独立空目录下 `PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，共 160 项，159 通过、0 失败，缺 pwsh 跳过 Windows Public help and invalid arguments leave the site untouched。`python3 -B -` 核对十份双语文档 258 处相对链接、标题及 HTML 锚点，四份未跟踪脚本无行尾空白，退出 0。对照命令及三平台导航。未触达真实 Docker 引擎、用户登录项、数据库或目标机。方德重启、局域网登录、样本和其他平台实机回归均须另批。

临时资源已回收。测试自动清理隔离副本、HOME、XDG 和 Windows 测试子目录，主会话已确认移除空的 `.local/ARCH-PW-035/qa2.vlZe0K` 和任务空父目录。无保留资源。

## QA3 结论

**qa_failed**。2026-12-29 上海时间，ARCH-PW-035 r1 第三次交接。F-001 至 F-005 的回归通过。另复现运行中端口缺失仍报告恢复成功、更新中意外变更私有密钥仍刷新基准两项缺陷。退回 Development，修复后重新交接独立 Verification。正式树已整合、未提交，目标环境未部署或启用，Human Owner 未终验。

本轮在 fresh context 独立复核根契约、PW 和部署入口、[批准范围](spec.md)、[第三次交接](tasks.md)、历史清单、正式工作树差异与未跟踪实现及测试。HEAD 仍为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。`shasum -a 256` 核对 spec 和 autostart 与 QA1 相同，tasks 为 `12a86da2f15131092853252f1c2c469bd6dcfe25bd39799705fc5513a5cac548`，dev、recovery 和 recovery.test 同第三次交接表，dev.test 同第二次交接表。本轮仅写本清单。

### 阻断与复现

1. **F-006 · R2.2、R3 / AC2、AC3**。[recovery.mjs](../../deployment/lib/recovery.mjs) 第 121–125 行只比较非空的实际发布项，第 237 行仅确认预设绑定。第 335–377 行健康检查和后续复核允许实际发布项为空。以完整发布的原站点登记，三项退出后登录，模拟后端健康但 `NetworkSettings.Ports['8000/tcp']` 为空数组，`HostConfig.PortBindings` 保持原值。入口仍返回 0，实测 `start1,start2,start3`、`ok=true`。应在后端健康后确认原端口实际发布，缺失时禁止启动前端并报告失败。创建、已退出阶段可以尚未发布。此处证实判断漏检，未断言方德一定出现端口丢失。
2. **F-007 · R1、R2.1–3 / AC3、AC4**。同文件第 565–581 行在手动更新结束时排除 app.env 的文件身份，直接将重新读取的 settings 摘要作为可信值。第 37–56 行检查密钥格式，未核实仍为原值。[dev.mjs](../../deployment/dev.mjs) 第 477–481 行正常授权保存不应轮换 JWT 密钥。在隔离更新钩子已确认新应用健康、尚未提交登记时，仅原子替换合成 app.env 的 JWT_SECRET_KEY，实际得到摘要变化、`updating=false`，随后登录返回 0、`start1,start6,start7`、`ok=true`。应保留原基准、保持暂停并拒绝意外配置漂移，同时允许启动器合法保存授权。此例验证登记控制流，未使用真实密钥或推断业务登录结果。

以下在 `platform-world/deployment/tests` 从 stdin 运行，行号固定到本次交接的 recovery.test.mjs。两个 Node 用例均退出 1，分别为返回码断言和原摘要断言失败。沿用原临时 HOME、XDG、Socket、CLI 和更新钩子替身，不改测试文件。

```sh
for scenario in port credentials; do
  (
    sed -n '1,178p' recovery.test.mjs
    echo 'for (const n of nodes.slice(1)) n.NetworkSettings.Ports=structuredClone(n.HostConfig.PortBindings)'
    echo "assert.equal(await commandLine('recovery','enable','--auto-start'),0)"
    case "$scenario" in
      port) cat <<'NODE'
  exit()
  nodes[1].NetworkSettings.Ports={'8000/tcp':[]}
  const rc=await commandLine('recovery','login',reg().paths.key)
  process.stderr.write(JSON.stringify({rc,calls,backend:nodes[1].State,ports:nodes[1].NetworkSettings.Ports,result:last().ok})+'\n')
  assert.equal(rc,1)
NODE
      ;;
      credentials)
        sed -n '380,403p' recovery.test.mjs
        cat <<'NODE'
    save(file('app.env'),read(file('app.env')).replace(/^JWT_SECRET_KEY=.*$/m,'JWT_SECRET_KEY='+'a'.repeat(64)))
  })
  const originalSettings=reg().settings
  update('python-ts')
  const changed=reg().settings!==originalSettings
  exit()
  calls.length=0
  const rc=await commandLine('recovery','login',reg().paths.key)
  process.stderr.write(JSON.stringify({rc,calls,changed,updating:reg().updating,result:last().ok})+'\n')
  assert.equal(reg().settings,originalSettings)
NODE
      ;;
    esac
    echo '})'
  ) | node --input-type=module
done
```

### 验收覆盖、环境和限制

- AC1 常规接入、重复、登录项冲突、路径转义、缺 PATH、超时、离线查询及注销回归通过。用上述 port 对照例保留两项完整发布，将置空行改为 `waiting=()=>{}` 模拟首次 info 暂不可用。再次就绪登录返回 0，依次启动原三项且记录成功，Node 退出 0。
- AC2、AC3 已覆盖 ID 单变、0/255、组合变化、部分或全部健康、顺序、备份、在线 UUID、无拉取构建及状态、TLS、卷、镜像、配置、超时和登记中断负例。F-004 错误配置来源在首次启用时拒绝，F-005 探针后宿主路径替换、缺失、类型变化和登录项变化均拒绝、零启动、保留旧引擎 ID。命令间正常源码保存可通过。剩余失败见 F-006、F-007。
- AC4 注销后旧入口、停止失败后重启用、同名替换、更新标记和配置链、过期登记、等待期间停止和注销、锁冲突、两次切换及更新中断回归通过，覆盖 F-001 至 F-003。更新采用真实钩子加模拟 Compose 生命周期，意外私有配置变化见 F-007。
- AC5 核对默认分流、两套 Compose、Dev 镜像入口、英中导航、命令和帮助。四类平台、旧站、两种存储、两套组合、准备镜像首建、database-only 与 Prod 现有离线回归未见新增失败，未改 Compose 模板。实际 inspect 结构、容器内探针、MySQL 崩溃恢复、桌面触发、方德重启和局域网样本、其他平台实机回归待另批。
- Darwin arm64、Node v22.19.0。在部署目录执行 QA1 同组七份 `node --check`、无参 `node dev.mjs`、`git diff --check` 均退出 0。以任务下独立空目录执行 `PW006_TEST_DIR="$testdir" node --test tests/*.test.mjs windows/checks.test.mjs` 退出 0，共 160 项，159 通过、0 失败、1 跳过，缺 pwsh 跳过 Windows Public help and invalid arguments leave the site untouched。包含离线 Compose 配置解析，未接触真实引擎、登录项、数据库或现场。`python3 -B -` 核对十份双语文档 258 个本地链接、标题和 HTML 锚点及四份新增脚本行尾空白，退出 0。

临时资源由测试清理隔离副本、HOME、XDG 和 Windows 子目录。主会话已清退 `.local/ARCH-PW-035/qa3.xuYwH3`，已复核任务空父目录也已移除。无保留临时资源。

## QA4 结论

**qa_failed**。2026-12-29 上海时间，ARCH-PW-035 r1 第四次交接。F-001 至 F-007 回归通过。另有两项可复现的阻断。原库已返回不健康状态时仍提交新引擎 ID，同一登录会话重复触发会再次启动刚刚退出 255 的 MySQL。退回 Development 处理 F-008、F-009，返工后重新交接独立 Verification。正式树已整合、未提交。目标机未部署或启用，Human Owner 未终验。

在 fresh context 复核根契约、PW 与部署说明、[r1 规格](spec.md)、[第四次交接](tasks.md)、历史清单、正式树 diff、未跟踪文件与测试。HEAD 仍为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。用 `shasum -a 256` 核实 spec、autostart 同 QA1，dev.test 同第二次交接，dev、recovery 和 recovery.test 均符合第四次交接表。tasks 为 `1ae4b77edc3d5dd0b568a064660c780c111d924f9ab7a63130d9cacc4e79bccc`。仅写本清单。

### 阻断与复现

1. **F-008 · R2.3–4、R3 / AC2、AC3**。[recovery.mjs](../../deployment/lib/recovery.mjs) 第 370–382 行在线核验后执行备份。备份结束时令原库转为 unhealthy，提交前第 378 行 guard 已读取这次状态，但第 301–318 行仅复核身份，调用方也没有核对返回的原库健康状态。实际登录返回 1，仅 start1，失败阶段却是 backend，engine.json 与 recovery.json 的引擎 ID 都已从 old 变成 changed。预期在提交前发现原库已不健康，停止并保留原 ID。这里变化发生在再次 inspect 之前，测试并未要求消除读写之间无法察觉的瞬间竞态。
2. **F-009 · R3、R4 / AC1、AC3**。第 277、363–368、398–409、497–506 行在一次登录恢复内没有循环启动，成功后重复触发也会跳过健康服务。但原 MySQL 退出 255，经自动登录启动后立即再次以 255 退出，首次等待健康失败。保持同一用户、同一登录会话、原容器和登录 key 不变，立即重复触发自动登录。两次返回值均为 1，阶段 mysql，run=true，启动序列为 start1、start1。中间没有重启机器、显式 recover 或手工更新。预期同次登录中只尝试一次，重复触发不能把刚才的异常退出再次作为允许启动的依据。此项未对后续不同登录会话添加新要求。

在 `platform-world/deployment/tests` 分别执行以下两段。行号固定到第四次交接的 recovery.test.mjs。保留原用例的临时 HOME、XDG、用户、Socket、内存 CLI 和实际 dev.mjs 入口，仅通过 stdin 注入时序，未改测试。两段 Node 用例均退出 1，分别失败于原 ID 断言和启动次数断言。

```sh
(
  sed -n '1,193p' recovery.test.mjs
  cat <<'NODE'
  assert.equal(await commandLine('recovery','enable','--auto-start'),0)
  engine='changed'
  exit()
  const rename=fs.renameSync
  t.mock.method(fs,'renameSync',(from,to)=>{
    rename(from,to)
    if(to===file('engine.previous.json')) nodes[0].State.Health.Status='unhealthy'
  })
  syncBuiltinESMExports()
  const rc=await commandLine('recovery','login',reg().paths.key)
  process.stderr.write(JSON.stringify({rc,calls,health:nodes[0].State.Health.Status,stage:last().stage,engine:current(),saved:reg().engine.id})+'\n')
  assert.equal(rc,1)
  assert.deepEqual(calls,['start1'])
  assert.equal(current(),'old')
})
NODE
) | node --input-type=module
```

```sh
(
  sed -n '1,193p' recovery.test.mjs | sed "/^      if (fault==='starting')/a\\
      if (op==='start' && n===nodes[0]) n.State=stopped(255)
"
  cat <<'NODE'
  assert.equal(await commandLine('recovery','enable','--auto-start'),0)
  exit()
  const key=reg().paths.key
  const a=await commandLine('recovery','login',key)
  const b=await commandLine('recovery','login',key)
  process.stderr.write(JSON.stringify({a,b,calls,stage:last().stage,run:reg().run})+'\n')
  assert.deepEqual(calls,['start1'])
})
NODE
) | node --input-type=module
```

### 验收覆盖、命令与边界

- AC1 单命令启用、重复、手动切换、XDG 冲突与撤销、特殊路径、无 PATH、登录等待及超时、离线查询与注销通过。另用上述 stdin 替身设置 `waiting=()=>{}`、移除 PATH，同时模拟引擎 ID 变化和 255。首次 info 暂不可用，随后恢复并依次启动三项，第二次触发无新增启动，退出 0。失败后的重复触发见 F-009。
- AC2、AC3 常规仅 ID 变化、退出 0 或 255、两项同时变化、部分和全部健康、原 ID 启动顺序、在线 UUID、备份与登记中断、卷及挂载、TLS、设置、镜像、端口、异常退出、OOM、健康超时、替换和脱敏回归通过。F-004 的配置链与 F-005 的宿主源变化均拒绝。F-006 的后端发布缺失、错址或额外发布均止于后端，不启动前端。未见恢复替身拉取、构建或补建。新出现的失败见 F-008、F-009。
- AC4 注销后普通 stop、停止失败后注销再接入、旧基准保护、更新标识与来源验证回归通过，覆盖 F-001 至 F-003。F-007 的密钥、密码与授权异常变更保持暂停及原摘要，合法单角色授权和后续登录通过。另覆盖显式恢复、等待期间停止和注销、锁冲突、切换至 C# 暂停及切回 Python 后按新 ID 恢复。更新使用真实钩子和授权转换，Compose 生命周期为模拟。
- AC5 检查默认分流、Compose、两套镜像入口与英中文档。现有两种存储、两套组合、旧站、准备镜像、四类引擎、database-only 与 Prod 离线回归无新增失败。另以 stdin 模拟 darwin、win32、Linux default 原生端点和 Docker 环境覆盖，新增启用均被拒绝，未写登记和登录项，断言退出 0。
- Darwin arm64、Node v22.19.0。在部署目录执行 QA1 所列七份脚本 `node --check` 和无参 `node dev.mjs`，退出 0，帮助与双语命令一致。任务下独立空目录中执行 `PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs`，退出 0。160 项中 159 通过、0 失败，缺 pwsh 跳过 Windows Public help and invalid arguments leave the site untouched。含离线 Compose 配置解析，镜像源错误为替身负例。用 `python3 -B -` 核对十份双语文档的 258 个本地链接、标题和 HTML 锚点、四份新增脚本行尾空白，通过。`git diff --check` 退出 0，核对 `git status --short -uall` 及变更范围。
- 未接触真实引擎、登录项、数据库或目标机，未提交、推送。方德真实 inspect、容器内探针、崩溃恢复、桌面实际触发、重启、局域网登录和原样本，以及其他平台实机回归均待另批。以上两个失败仅针对离线可复现的决策与状态写入。

临时资源由测试清理隔离副本、HOME、XDG 和 Windows 子目录。主会话已清退 `.local/ARCH-PW-035/qa4.wgAbco`，复核任务空父目录也已移除。无保留临时资源。

## QA5 结论

**qa_failed**。2026-12-29 上海时间，ARCH-PW-035 r1 第五次交接。F-001 至 F-009 的回归通过。AC3 仍有一个阻断，应用网络上有两个容器同时声明同一服务名时，首次启用和登录恢复都未拒绝。退回 Development 处理 F-010，返工后重新交接独立 Verification。正式源码已整合、未提交，目标机未部署或启用，Human Owner 未终验。

本轮以 fresh context 独立核对根契约、PW 与部署文档、[r1 批准范围](spec.md)、[第五次交接](tasks.md)、历史清单、正式工作树 diff 及未跟踪实现与测试。HEAD 仍为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。`shasum -a 256` 核实 spec 和 autostart 与 QA1 相同，dev.test 同第二次交接，dev、recovery 及 recovery.test 同第五次交接。tasks 为 `8e4695fbac751a9658ded2ac5b230845d93ad48bb1f0f2cb65712fb9893d2eff`。本轮仅写本清单。

### F-010 · R2.1–3 / AC3 共享网络服务名冲突未拒绝

[Python + TS 模板](../../deployment/python-typescript/docker-compose.dev.yml) 的 VITE_PROXY_TARGET 指向 `http://backend:8000`，MYSQL_HOST 指向 `mysql`。[recovery.mjs](../../deployment/lib/recovery.mjs) 第 84–87、150–164 行仅将网络名和网络 ID 纳入容器指纹，检查每个接口是否包含本服务名，遗漏同一网络上另一个容器同时占用该服务名的情形。第 297–306、363–392 行初次登记、关键操作复查和引擎提交沿用这一判断。即使冲突在复查前已可见，仍会当作目标唯一、身份一致处理。

在 `platform-world/deployment/tests` 从 stdin 导入交接的隔离替身和真实入口。每个接口都保留本容器名、服务名和自身 12 位短 ID，冲突仅增加一个属于同网其他服务的别名。行号固定到第五次交接。四次 Node 测试的实际退出码依次为 0、1、1、1。

| 场景 | 实际观测 | 期望 |
| --- | --- | --- |
| normal 正常多别名 | 启用成功，退出 255 和引擎变化后登录返回 0，start1、start2、start3，登记 changed | 保持通过，允许正常的容器名和短 ID 等附加别名 |
| enroll 首次启用前，web 上的 frontend 同时声明 backend | 入口返回 0，登记和临时 XDG 登录项均已写入 | 拒绝接入，无登记、无登录项 |
| web 已正常登记，首次只读探针后出现同样冲突 | 登录返回 0，start1、start2、start3，登记 changed，ok=true | 复查时拒绝，零启动，保留 old |
| db 已正常登记，恢复前 default 上的 backend 同时声明 mysql | 登录返回 0，start1、start2、start3，登记 changed，ok=true | 启动前拒绝，零启动，保留 old |

```sh
for phase in normal enroll web db; do
  (
    sed -n '1,198p' recovery.test.mjs
    echo "const phase='$phase'"
    cat <<'NODE'
  for (const n of nodes) for (const link of Object.values(n.NetworkSettings.Networks))
    link.Aliases=[n.Name.slice(1), ...link.Aliases, n.Id.slice(0,12)]
  const webConflict=()=>nodes[2].NetworkSettings.Networks[web].Aliases.push('backend')
  if (phase==='enroll') webConflict()
  const rc=await commandLine('recovery','enable','--auto-start')
  if (phase==='enroll') {
    const record=fs.existsSync(file('recovery.json'))
    const entry=record && fs.existsSync(reg().paths.entry)
    process.stderr.write(JSON.stringify({phase,rc,record,entry})+'\n')
    assert(rc===1 && !record && !entry)
    return
  }
  assert.equal(rc,0)
  exit()
  engine='changed'
  if (phase==='web') afterProbe=webConflict
  if (phase==='db') nodes[1].NetworkSettings.Networks[net].Aliases.push('mysql')
  const code=await commandLine('recovery','login',reg().paths.key)
  process.stderr.write(JSON.stringify({phase,code,calls,engine:current(),ok:last().ok})+'\n')
  if (phase==='normal') {
    assert(code===0 && current()==='changed' && last().ok)
    assert.deepEqual(calls,['start1','start2','start3'])
  } else {
    assert(code===1 && current()==='old' && !last().ok)
    assert.deepEqual(calls,[])
  }
})
NODE
  ) | node --input-type=module
done
```

此项证明离线 inspect 已报告服务名冲突时的判断缺口。未在真实网络上验证名称解析结果，也未断言方德重启会自动新增别名。请 Development 对首次登记、恢复复查和应用刷新共用的网络判定覆盖上述冲突，并保留正常多别名兼容性。

### 验收覆盖、命令与边界

- AC1 单命令接入、重复启用、手动模式、XDG 冲突与撤销、特殊路径、就绪超时及离线状态和注销回归通过。另取上述替身前 198 行，启用后移除 PATH，设置 `waiting=()=>{}`、`engine='changed'` 和三项退出 255。首次 info 暂不可用，随后就绪。连续两次登录总共只启动三项各一次，原登记备份为 old，退出 0。
- AC2 仅 ID 变化、退出 0 或 255、组合变化、部分和全部健康、原容器顺序、只读原卷探测、在线 UUID、版本和登记备份回归通过。未见恢复替身拉取、构建、补建或启动替换对象。复跑 QA4 两段命令，仅将截取终点从 193 改为 198，均退出 0。F-008 备份后原库不健康，止于 engine backup and commit，仅 start1，两份 ID 都为 old。F-009 同一登录重复触发返回 1、0，只有一次 start1，保留 run 和失败记录。
- AC3 错误配置链、探针后宿主源变化、运行端口缺失或错址均拒绝，覆盖 F-004 至 F-006。另覆盖卷、TLS、镜像、设置、UUID、目标替换、OOM、错误退出、超时、登记写入中断、自动启动失败和脱敏。网络冲突负例未通过，见 F-010。
- AC4 注销后普通 stop、停用意图、旧基准和更新来源回归通过，覆盖 F-001 至 F-003。F-007 意外替换密钥、密码或授权时保留旧摘要和暂停，合法授权更新成功。另核对停止失败、等待期间停止与注销、锁冲突、显式恢复、切换至 C# 暂停及切回 Python。更新使用真实钩子和授权转换加模拟 Compose 生命周期。
- AC5 检查默认分流、两套 Compose 和镜像入口，原四类引擎、两种存储、两套组合、旧站、准备镜像首建、database-only 与 Prod 离线回归无新增失败。另以 stdin 模拟 darwin、win32、Linux default 原生端点与九种 Docker 或构建环境冲突，启用均拒绝，无登记和登录项，断言退出 0。英中三平台入口、简版命令和帮助一致。
- Darwin arm64、Node v22.19.0。在部署目录执行 QA1 所列七份脚本 `node --check`、无参 `node dev.mjs`，均退出 0。任务下独立空目录执行 `PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs`，退出 0。160 项中 159 通过、0 失败，缺 pwsh 跳过 Windows Public help and invalid arguments leave the site untouched。含离线 Compose config 解析。用 `python3 -B -` 核验十份双语文档 260 处本地路径、标题和 HTML 锚点及四份未跟踪脚本行尾，退出 0。`git diff --check` 退出 0，核查 `git status --short -uall` 及范围。
- 未接触真实 Docker 引擎、登录项、数据库或目标机，未提交或推送。方德实际 inspect 形态、容器内 TLS 和 Settings 探针、MySQL 崩溃恢复、图形桌面登录触发、重启、局域网登录和已有样本、其他平台实机回归仍需另批。

临时资源由测试清理隔离工作树、HOME、XDG 和 Windows 子目录。主会话已移除空的 `.local/ARCH-PW-035/qa5.MfU8cE` 和任务空父目录。无保留临时资源。

## QA6 结论

**qa_failed**。2026-12-29 上海时间，ARCH-PW-035 r1 第六次交接。F-001 至 F-010 回归通过。另复现一项阻断 F-011，已健康容器缺席网络成员清单仍通过，影响 AC2、AC3。退回 Development，修复并重新交接后由新 fresh-context Verification 复核。正式工作树已整合、未提交。目标机未部署或启用，Human Owner 未终验。

本轮以 fresh context 核对根契约、PW 与部署入口、[r1 批准范围](spec.md)、[第六次交接](tasks.md)、历史清单、正式工作树 diff 及未跟踪实现和测试。HEAD 为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。用 `shasum -a 256` 核实 spec 和 autostart 同 QA1，dev.test 同第二次交接，dev、recovery 及 recovery.test 同第六次交接表。tasks 为 `8f183245675dd4060d92169034b1e692afe146aa04e8855d96c2081dc53f27ec`。本轮仅写本清单。

### F-011 · R2.1–4、R3 / AC2、AC3 已健康容器在网络成员清单中缺失仍通过

[recovery.mjs](../../deployment/lib/recovery.mjs) 第 161–178 行逐个检查 `net.Containers` 返回的成员是否属于预期集合，缺少成员甚至空集合也能通过。反向检查仅核对容器自身的网络配置与别名。第 311、319、396–406 行在首次接入及原库健康和提交前的复查中沿用这一判定。容器内健康探测和 MySQL 的 socket 查询都不能证明容器仍接入原网络。

在 `platform-world/deployment/tests` 从 stdin 复用本轮隔离替身及真实 dev.mjs 入口。仅从 network inspect 结果移除一个成员，容器侧仍报告原网络 ID、别名及健康状态。四次 Node 断言退出码依次为 0、1、1、1。

| 场景 | 实测 | 应有结果 |
| --- | --- | --- |
| control 成员完整 | 登录返回 0，依次 start1、start2、start3，登记 changed | 通过 |
| enroll 首次接入时 web 缺健康 backend | 返回 0，写登记及临时登录项 | 拒绝接入，不落登记与登录项 |
| db 已登记，MySQL 启动健康后 default 仍缺 MySQL | 登录返回 0，启动三项，登记 changed，ok=true | 止于 start1，保留 old |
| web 已登记，backend 启动健康后 web 仍缺 backend | 登录返回 0，启动三项，登记 changed，ok=true | 止于 start2，不启动前端，不报告成功 |

```sh
for phase in control enroll db web; do
  (
    sed -n '1,205p' recovery.test.mjs | sed '118a\
      if (fault==="omit-web" && name===web) delete Containers[nodes[1].Id]\
      if (fault==="omit-db" && name===net) delete Containers[nodes[0].Id]
'
    echo "const phase='$phase'"
    cat <<'NODE'
  if (phase==='enroll') fault='omit-web'
  const rc=await commandLine('recovery','enable','--auto-start')
  if (phase==='enroll') {
    const record=fs.existsSync(file('recovery.json'))
    const entry=record && fs.existsSync(reg().paths.entry)
    process.stderr.write(JSON.stringify({phase,rc,record,entry})+'\n')
    assert(rc===1 && !record && !entry)
    return
  }
  assert.equal(rc,0)
  exit()
  engine='changed'
  if (phase!=='control') fault='omit-'+phase
  const code=await commandLine('recovery','login',reg().paths.key)
  process.stderr.write(JSON.stringify({phase,code,calls,engine:current(),ok:last().ok})+'\n')
  if (phase==='control') {
    assert(code===0 && current()==='changed' && last().ok)
    assert.deepEqual(calls,['start1','start2','start3'])
  } else {
    assert(code===1 && !last().ok)
    assert.deepEqual(calls,phase==='db'?['start1']:['start1','start2'])
    if (phase==='db') assert.equal(current(),'old')
  }
})
NODE
  ) | node --input-type=module
  echo "exit=$?"
done
```

请在首次登记、恢复和应用更新的共用网络检查中核实已健康成员与对应网络的一致性。已退出或刚创建的容器可以暂时不在网络成员清单中。上述证据只说明两侧 inspect 持续矛盾时的决策错误，未断言方德一定出现此状态。

### 验收覆盖、命令与边界

- AC1 接入、重复、模式切换、离线查询与注销、XDG 冲突、路径转义、就绪超时通过。另在 stdin 替身中移除 PATH、设置 `waiting=()=>{}`、三项退出 255 和引擎 ID 变化，首次 info 暂不可用，随后就绪。连续两次登录合计只启动原三项各一次，备份 old，登记 changed，退出 0。
- AC2、AC3 正常的 ID 单变、0/255、组合变化、部分或全部健康、原容器顺序、只读探针、在线 UUID 和版本、备份与中断回归通过。配置来源、挂载、端口、卷、TLS、镜像、设置、目标替换、异常退出、OOM、健康超时与脱敏负例通过，覆盖 F-004 至 F-006。未见恢复替身拉取、构建或重建。网络缺失见 F-011。
- 重放 QA4 两段和 QA5 四例 stdin 命令，仅将截取终点调整为 205，六项均退出 0。F-008 备份后原库退化止于 engine backup and commit，仅 start1，两份登记均为 old。F-009 两次登录返回 1、0，仅 start1 一次。F-010 正常多别名成功，首次冲突拒绝且无登记或登录项，探针后 web 冲突和私网 mysql 冲突均零启动、保留 old。
- AC4 注销后普通 stop、停用意图、旧基准、更新来源、授权变更与意外密钥变化回归通过，覆盖 F-001 至 F-003 和 F-007。停止失败、等待期间停止或注销、锁冲突、显式恢复、切换到 C# 再切回 Python 通过。更新使用真实钩子与模拟 Compose 生命周期。
- AC5 核对默认分流、两套 Compose 和镜像入口、英中导航、帮助和操作命令。原四类引擎、两种存储、两套组合、旧站、准备镜像、database-only 与 Prod 离线回归无新增失败。独立 stdin 模拟 darwin、win32、Linux default 原生端点和九种 Docker 或构建环境冲突均拒绝新增启用，无登记、无登录项、无启停。
- Darwin arm64、Node v22.19.0。在部署目录执行 QA1 同组七份 `node --check`、无参 `node dev.mjs`，均退出 0。使用任务独立空目录运行 `PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs`，退出 0。160 项中 159 通过、0 失败，因缺 pwsh 跳过 Windows Public help and invalid arguments leave the site untouched。含离线 Compose config 解析。用 `python3 -B -` 核查十份双语文档 260 处本地路径、标题与 HTML 锚点及四份新增脚本行尾空白，退出 0。`git diff --check` 退出 0，核查 `git status --short -uall` 与范围。
- 实机待验。方德实际网络成员和别名、容器内 TLS 和 Settings 探针、MySQL 崩溃恢复、图形登录触发、重启、原地址和样本、其他平台实机回归均需另批。未接触真实 Docker 引擎、登录项、数据库或现场，未提交或推送。

临时资源由测试清理隔离副本、HOME、XDG 与 Windows 子目录。主会话已清退空的 `.local/ARCH-PW-035/qa6.ia2gC4` 和任务空父目录。无保留临时资源。

## QA7 结论

**qa_passed（r1 离线范围）**。2026-12-29 上海时间，独立 Verification 在 fresh context 复核第七次交接。AC1 至 AC5 在获批离线范围内通过，F-001 至 F-011 回归通过，未发现新的可复现阻断。保留 QA1 至 QA6 原失败记录。正式工作树已整合、未提交。交 Human Owner 最终验收。目标机未部署或启用，尚无实机可用结论。

### 交接与命令

- 已核对根契约、PW 和部署入口、[批准规格](spec.md)、[第七次交接](tasks.md)、完整历史清单、正式树 `git diff`、`git status --short -uall` 及未跟踪模块和测试。HEAD 为 `64e920ae0e607c7fad0f37bab7aee046b7caec89`。以 `shasum -a 256` 在验证前后核实 dev.mjs、lib/recovery.mjs、tests/recovery.test.mjs 与第七次交接表相同，spec 和 lib/autostart.mjs 同 QA1，tests/dev.test.mjs 同第二次交接。tasks.md 为 `6ecb07eec941aafc2368f6c4e66ddc3fe0b1df54234aa332b0d7832f2808c713`。仅写本清单。
- Darwin arm64、Node v22.19.0。在 `platform-world/deployment` 运行 QA1 所列七份脚本的 `node --check`、无参 `node dev.mjs`、`git diff --check` 均退出 0。无参只返回帮助。用 `python3 -B -` 检查十份双语文档中 260 处本地路径、标题和 HTML 锚点及四份新增脚本行尾空白，退出 0。
- 在任务目录下用 `mktemp -d` 分配独立空目录 testdir，运行 `PW006_TEST_DIR="$testdir" DOCKER_HOST="unix://$testdir/absent.sock" node --test tests/*.test.mjs windows/checks.test.mjs`，退出 0。共 160 项，159 通过、0 失败、1 跳过。缺少 pwsh，跳过 Windows 的 Public help and invalid arguments leave the site untouched。包含离线 Compose 配置解析。恢复用例在临时工作树中隔离 HOME、XDG、用户、Socket 与子进程。
- 在部署目录的 tests 下用 `python3 -B -` 取本清单 QA4 至 QA6 的四段 sh 复现命令，改取 recovery.test.mjs 前 221 行，QA6 插入点改为 119，分别经 `bash -ec` 与 `node --input-type=module` 重放。十个 Node 断言用例均退出 0。另用相同的前 221 行从 stdin 追加下述平台、登录等待与端点变更用例，三次 Node 测试均退出 0，未改测试文件。

### 验收结果

| 项目 | 离线核验结果 |
| --- | --- |
| AC1 | 单命令接入、重复启用、手动模式、离线状态与注销、登录项冲突、特殊字符、超时和重复触发通过。额外在启用后删除 PATH，设置 `waiting=()=>{}` 使首次 info 暂不可用，三项退出 255 并改变引擎 ID。连续两次登录合计只启动原三项各一次，备份 old、登记 changed。 |
| AC2 | 仅 ID 变化、仅 255、同时发生、退出 0、部分及全部健康通过。核对完整容器与镜像 ID、原卷、探针只读和无网络、在线 UUID 与版本、备份及原子更新。恢复替身未调用拉取、构建、初始化或重建。额外载入前端 .env.docker.dev.example，模拟 Desktop 挂载前缀、服务别名与短 ID、双侧端点重新分配及未发布的 MySQL 端口。登录依次启动 1、2、3，stop 依次停止 3、2、1，下一次登录无启动，显式恢复依次启动 1、2、3，原指纹保持一致。 |
| AC3 | F-004 至 F-006 的配置链、宿主源替换、实际端口异常均拒绝。卷、镜像、TLS、配置、UUID、目标替换、OOM、错误退出、健康超时、登记写入中断与脱敏负例通过。F-008 备份后库不健康时仅 start1，两份登记保留 old。F-009 启动失败后重复登录只尝试一次。F-010 正常多别名通过，首次冲突拒绝，探针后冲突及私网冲突均零启动。F-011 见下文。 |
| AC4 | F-001 至 F-003 的注销后普通 stop、停用意图及旧基准、更新归属验证通过。F-007 意外替换 JWT、密码或授权时保持暂停和原摘要，合法授权转换通过。另覆盖停止失败、等待期间 stop 或注销、锁冲突、更新中断、切入 C# 后暂停和切回 Python 后恢复。更新采用真实钩子与模拟 Compose 生命周期。 |
| AC5 | 对照入口分流、两套 Compose、镜像启动命令、英中导航与帮助。Mac、Windows、Linux 原生与 Desktop 的默认路径、两种存储、两套组合、旧站、准备镜像首建、database-only 与 Prod 离线回归未见新增失败。另模拟 darwin、win32、Linux default 原生端点和九种 Docker 或构建环境覆盖，新增启用均拒绝，无登记、登录项或容器启停。 |

**F-011 复核**。[网络核验](../../deployment/lib/recovery.mjs) 根据运行态核对两个网络的完整活动成员集合、名称、对应端点和别名。成员完整时登录返回 0，按序启动三项并登记 changed。首次接入时 web 缺后端，返回 1，无登记和登录项。MySQL 启动后缺私网成员，返回 1，仅 start1，保留 old。后端启动后缺 web 成员，返回 1，仅 start1、start2，未启动前端。此时原库已独立通过在线验证并登记 changed，整体恢复记录仍为失败。补充回归亦覆盖多余成员、单侧端点缺失、端点重复、退出或创建态残留成员和手动更新期间成员缺失。

### 限制与交接

未操作真实 Docker 引擎、登录项、数据库或现场，未提交或推送。方德实际 inspect、网络成员与端点转换、容器内 TLS 和 Settings 探针、MySQL 崩溃恢复、XDG 图形登录、重启后原地址登录及已有样本、再次重启保持停止与注销效果均待另批。其他平台实机回归与本机缺失的 PowerShell 用例未验。离线通过不授予部署或现场操作权限。

临时资源由测试清理隔离副本、HOME、XDG 与 Windows 子目录。主会话已清退空的 `.local/ARCH-PW-035/qa7.q2reWH`，复核任务父目录已移除。无保留临时资源。

## Human Owner 最终验收

2027-01-02（上海时间），Human Owner 已终验通过 **ARCH-PW-035 r1**。经协调会话转达，原话如下。

> 好的，验收这次 DIRECT 收尾，ARCH-PW-035 r1 也终验通过。把相关状态同步更新一下，清理临时资源，不用重复测试，暂不提交 Git。

本清单仅登记 ARCH-PW-035 r1 的终验。沿用 QA7 的离线证据和限制，未重复测试。后续方德实机结果单独记录，不计入 QA7。协调会话负责核对本任务临时资源的清退情况。
