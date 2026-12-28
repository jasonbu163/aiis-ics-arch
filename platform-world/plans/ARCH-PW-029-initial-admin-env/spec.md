Task ID: ARCH-PW-029
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: PM → Development，Human Owner 已批准 ARCH-PW-029 r1，仅离线验证
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 与单站 Prod 首次创建管理员
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-023, ARCH-PW-027, ARCH-PW-028

# 首次初始化从各自的 env 读取管理员账号和密码

Human Owner 原话「可以，那就按你的建议让 PM 出一版 spec，Dev 和 Prod 的管理员初始账号密码统一放到各自的 env 里面配置，只在初始化时使用，正常启动不使用。现有实例不要动，先给我看看方案。」

## 1. 入口和待审决定

[Dev 控制器](../../deployment/dev.mjs)的 Python + TS、C# + JS 共用 Python 初始化。[初始化脚本](../../deployment/init-db.mjs)目前给两套 Dev 和单站 Prod 都生成随机密码、写入 initial-admin.txt，并把成功用户名写死为 admin。建议统一使用 `ADMIN_BOOTSTRAP_USERNAME`（未填默认 `admin`）和 `ADMIN_BOOTSTRAP_PASSWORD`，仅决定**新建应用管理员**，与 MySQL 账号无关。

| 场景 | 输入和时机 | 未填密码 |
| --- | --- | --- |
| Docker Dev 两种组合 | `platform-world/deployment/.env.dev`，仅 `dev.mjs create` 的初始化阶段 | 保留随机密码及站点私有 `initial-admin.txt`，自定用户名仍生效 |
| 单站 Prod，Python + TS 或兼容 Python + JS | `init-db.mjs prepare ts\|js SITE` 在新站点原有 `SITE/compose.env` 中预留两项空字段，操作者在同站 `init` 前填写 | 停止并提示填写，无默认密码、随机回退或密码文件 |

[prepareSite](../../deployment/project.mjs) 仅在新建 Prod 时追加字段。已 prepare 的未初始化空站可手工补两键，禁止重跑 prepare。已初始化站点无需改文件。组合目录的 `.env.prod` 继续用于手工接入已有库等既有用途，不触发 bootstrap。禁止从该文件、其他站点或 shell 回退。另设私有文件能隔离 Compose 解析，但本版不新增文件。

## 2. 需求

1. **首装前检查。** 新站先校验输入，Dev 在创建资源前、Prod 在 init 首次写入前拒绝错误。按两端登录表单限制，用户名 3–20 位，建议限英文字母、数字、下划线、点、短横线。显式密码建议沿用托管首装的 12–20 位及 UTF-8 最多 72 字节，含英文字母和数字。示例仅列键名、默认用户名和空密码，说明引号和特殊字符写法。含 `$`、`#` 等的密码使用单引号包裹，按字面值传入。遇到 Node 与 Compose 无法一致解释的引号或转义组合，明确拒绝并提示改用兼容写法。拒绝重复键、控制字符、纯空白和歧义值，不截断、不展开变量，不将错误输入降级成随机密码。显式密码不另写文件。
2. **只创建一次。** 保留独占空库、UUID、挂载、权限和迁移检查。仅一次性 `bootstrap-users` 收到管理员输入，角色固定 admin，重置为 False，其他账号初始化关闭。不接受 env 覆盖这些开关。按[维护输出](../../backend-python/scripts/maintenance/ensure_admin_user.py)精确确认唯一的 `target=admin_user status=created username=<实际用户名> role=admin` 和成功退出，拒绝前缀命中、exists、reset、缺失或冲突。失败保留现场，禁止自动重跑、重置或补建。
3. **凭据边界。** 通过一次性维护进程的标准输入传递，禁止拼接命令或写入容器环境元数据。排除 shell 同名变量干扰。不得进入 schema、构建参数、命令行、Compose 渲染后的服务定义和挂载、app.env、db.env、前端、长期容器、日志、错误回显或验收证据。私有文件限制本人访问并排除提交。成功后提示在启动应用前清空初始化密码、首次登录改密，脚本不改写用户 env。仅随机分支提示真实生成的文件，旧文件不改不删。明文在清空前仍有本机读取风险。
4. **日常运行。** Dev 可为端口和权限解析整份合法 env，Prod 的 Compose `--env-file` 也会解析 `SITE/compose.env`。仅首装逻辑消费这两键，日常禁止业务读取、校验或透传，禁止其他配置引用这两键。删除或修改初始化值不改变已有用户、角色或密码，不影响 up、start、切换组合、状态或停机，不触发维护，不再无条件提示密码文件。保持运行时 bootstrap 关闭。

## 3. 改动范围与排除项

仅限 `platform-world/deployment/` 的 dev.mjs、init-db.mjs、project.mjs、.env.dev.example、必要的共用首装输入模块及对应 Node 离线测试，按需同步 README、linux-dev、windows、storage、install 和 python-typescript、python-javascript README 的相关中英文段落。结构变化才更新根 CODE_INDEX.md。保留已有工作树更改及项目命名、端口、存储逻辑。

Win11/Linux 托管外置库安装器仍交互取密，暂缓调整。独立手工维护流程、standalone、源码、已有库接入、database-only、后端认证与前端不改。禁止读取真实配置、接触实例、执行 Docker、联网、构建镜像、连库、部署、迁移、重置或清理历史凭据。

## 4. 最小离线验收

- AC01 用合成 env 和替身捕获两套 Dev 的共享初始化调用，验证默认随机、自定账号和密码、仅自定账号，核对密码文件及提示只在随机生成时出现。
- AC02 两个合成 Prod 目录各用自己的 compose.env，核对新模板空字段、旧站兼容和无跨站回退，覆盖 ts、js 入口、空密码拒绝、特殊字符原样传入及非法值在写入前失败。模拟维护输出，验证自定义用户名成功和错误结果阻断。
- AC03 模拟已初始化站点与日常命令，修改或移除初始化字段仍不调用维护、不写密码文件。静态核对 Compose 服务和构建无相关插值、整份站点文件注入或挂载。用合成标记核对命令参数、子进程环境、生成物和错误输出无泄漏，允许指定输入及随机分支的私有交付文件。
- AC04 仅执行相关 Node 语法检查、定向无库测试、双语文档及差异检查。独立 QA 复核同一范围，明确未做实机登录或容器验证。

## 5. 风险、回退与交接

清空前，`docker compose config --environment` 等环境转储可能显示明文，禁止执行或分享此类输出。自定凭据可能跨站复用，文档提示每站独立强密码和及时清空。回退仅撤销本任务脚本、模板和说明差异，不碰数据。初始化中断或账号已写入须另行评估恢复，回退脚本不会撤销账号。

Human Owner 批准原话「批准 ARCH-PW-029 r1，按你的建议推进，控制好测试范围，只做离线验证。现有实例和真实配置不要动，Win11 和 Linux 托管式 Prod 继续暂缓，完成后提交独立 QA。」

Development 按 project-governance、backend-script-tooling 和适用的 docker-project-ops 边界建 tasks.md，交接后 fresh-context Verification 建 checklist.md，最终由 Human Owner 验收。
