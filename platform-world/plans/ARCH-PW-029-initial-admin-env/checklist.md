Task ID: ARCH-PW-029
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Verification → Human Owner，待 r1 离线范围终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 与单站 Prod 首次创建管理员
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## 独立验证

2026-12-28（上海时间）在独立新上下文按 [r1 规格](spec.md) 和 [Development 交接](tasks.md) 复核。正式工作树基线为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，含其他任务未提交改动。交接清单 15/15 项与工作树一致。对照前态逐项检查 13 个修改文件，另通读新增的 [首装模块](../../deployment/bootstrap.mjs) 和 [定向测试](../../deployment/bootstrap.test.mjs)。已整合至正式工作树，未提交。

环境为 macOS arm64、Darwin 24.6.0、Node v22.19.0。在 `platform-world/deployment` 执行以下命令，均退出 0。

```sh
for f in dev.mjs init-db.mjs project.mjs bootstrap.mjs dev.test.mjs bootstrap.test.mjs; do node --check "$f"; done
node --test bootstrap.test.mjs
node --test --test-name-pattern='ARCH-PW-027 Dev create|ARCH-PW-028 create|^(legacy|bind) Dev rejects invalid inputs' dev.test.mjs
awk 'length($1)==64' ../plans/ARCH-PW-029-*/tasks.md | shasum -a 256 -c -
(cd ../../.local/ARCH-PW-029/r1/before && shasum -a 256 -c ../before.sha256)
git diff --check -- dev.mjs init-db.mjs project.mjs bootstrap.mjs dev.test.mjs bootstrap.test.mjs README{,.zh-CN}.md linux-dev{,.zh-CN}.md storage{,.zh-CN}.md windows{,.zh-CN}.md .env.dev.example ../../CODE_INDEX.md
git check-ignore .env.dev ../../runtime/platform-world/dev/initial-admin.txt
```

## 验收证据

| 验收项 | 结果与依据 |
| --- | --- |
| AC01 | 通过。两套 Dev 的 create 在调用引擎前拦截重复输入，未就绪时以 stdin 调用同一 init-dev ts。合成初始化覆盖默认用户名、仅自定用户名和显式凭据。仅随机分支以 wx、0600 写入 initial-admin.txt 并提示，显式分支无额外密码文件。 |
| AC02 | 通过。两个模拟单站目录分别通过 ts 和 js 入口，模板各有两项空字段。旧空站缺密码、仅填用户名均在首个 Docker 调用和写入前失败。未从环境或其他站点补值。单引号内的美元符号、井号按原值传入。另用 `node --input-type=module` 在内存核对空用户名和控制字符、歧义写法、跨键引用，退出 0。对照 main.py 和 ensure_admin_user.py，维护进程以 admin 角色创建，关闭重置及其他角色首装。只接受成功退出和唯一、完整、与实际用户名一致的 created 记录。缺失、附加字符、重复、exists、重置及进程失败均被阻断。 |
| AC03 | 通过。合成标记仅进入指定输入，维护调用用 stdin、-i、禁用日志驱动，Python 在导入应用前设置进程内变量。检查 schema、命令参数、子进程环境、生成物、异常和提示，未见标记泄漏。静态核对构建、服务定义和挂载均无两键引用或整份首装输入注入。app.env 默认关闭初始化。legacy、bind 的日常 up、switch、rebuild 模拟在 Compose 配置调用处截获，移除或修改两键均不透传。另核对 ready 分支跳过初始化，stop、status、logs 不加载 .env.dev，单站日常 Compose 不调用维护。 |
| AC04 | 通过。6 项语法检查通过，新增测试 4/4、原有定向测试 4/4 通过。前态清单 15/15 匹配，`diff -u` 的退出 1 对应预期文本差异。双语 README、linux-dev、storage、windows 说明一致。以 `node --input-type=module` 核对 8 份文档的 244 处本地文件引用、根 CODE_INDEX.md 两条新增链接、两个新增文件的行尾空白与末尾换行，退出 0。 |

## 结论及限制

`qa_passed`，无阻塞或返工。Human Owner 终验待定。未读取真实配置、访问网络、运行 Docker 或 Compose、构建镜像、连接数据库、操作实例或登录。实际容器、平台 ACL 和登录效果未验证。Win11 与 Linux 托管式 Prod 暂缓。目标环境未变更。

Dev 创建后自动继续启动，成功提示不会等待清空密码。单站 Prod 应在启动前清空密码。操作者仍需保护私有文件、及时清空明文并在首次登录后改密，避免转储 Compose 环境。失败时保留现场，禁止自动重试或重置。

临时资源已核对。测试自动移除本轮合成 test-* 站点，残留 0。保留仓根 `.local/ARCH-PW-029/r1/` 下的 before/、before.sha256、handoff.sha256 供终验比对，notifier/ 归协调者管理。由协调者在终验且无依赖后按归属清退。
