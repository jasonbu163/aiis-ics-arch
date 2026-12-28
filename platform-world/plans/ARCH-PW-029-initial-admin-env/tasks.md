Task ID: ARCH-PW-029
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，r1 只限离线
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 与单站 Prod 首次创建管理员
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

Human Owner「批准 ARCH-PW-029 r1，按你的建议推进，控制好测试范围，只做离线验证。现有实例和真实配置不要动，Win11 和 Linux 托管式 Prod 继续暂缓，完成后提交独立 QA。」

## Development 实施与自检

正式工作树已整合，基于 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420` 上既有未提交改动，未提交。对照本次前态检查部署差异，保留命名、监听、存储和空库保护。主会话另管 CODE_INDEX 与任务索引。

- AC01 两套 Dev 在 create 创建资源前校验同一份 .env.dev 快照，仅以 stdin 传递两项至 init-dev。仅未填密码时以 wx、0600 创建站点 initial-admin.txt 并提示。已创建站点不走该分支。Dev create 按原流程自动继续启动，成功提示不会等待人工确认或改写文件。
- AC02 两个单站 Prod 模板各新增两个空字段。仅本站 compose.env 生效，旧空站可手补，空密码在 Docker 调用前拒绝。校验用户名、密码、重复键、解析一致性和引用。显式密码文件核对普通单链接，Unix 核对本人和权限，Windows ACL 依赖操作者。为兼容登录表单，密码至少 12 个 Unicode 码点且至多 20 个 UTF-16 单元，最多 72 UTF-8 字节。禁止空白、嵌套引号及转义，支持空双引号和单引号字面特殊字符。
- AC03 入口清除 shell bootstrap 变量。Python Dockerfile 无 ENTRYPOINT，init 检查实际镜像无入口覆盖。schema 命令复用原流程。一次性维护容器使用 -i 和禁用日志驱动，仅在 Python 进程内从 stdin 设置凭据与固定开关，经 runpy 进入 main.py。成功退出且唯一匹配指定用户和角色才继续。错误不回显维护输出。校验生成的运行配置关闭管理员初始化。对照模板、Compose 及 Dockerfile，未引入凭据插值、构建参数、整份输入文件注入或挂载。合成输出含账号时只在内存匹配。日常 VM 用移除、改坏字段核对原有命令，不重新创建。
- AC04 在 platform-world/deployment、Node v22.19.0 逐项执行以下定向检查，最终均退出 0。首次语法检查发现变量重名并修正。首轮测试的密码文件提示位于 VM 外，调整为由 init 入口输出后通过。4 组新增、4 组已有 VM 通过。Python pathlib 和正则逐项检查下列 8 个 Markdown 的 244 处本地链接文件存在，退出 0。新增文件另以 git diff --no-index --check 对 /dev/null 核对，退出 1 表示新文件有差异，无空白诊断。

```sh
for f in dev.mjs init-db.mjs project.mjs bootstrap.mjs dev.test.mjs bootstrap.test.mjs; do node --check "$f"; done
node --test bootstrap.test.mjs
node --test --test-name-pattern='ARCH-PW-027 Dev create|ARCH-PW-028 create|^(legacy|bind) Dev rejects invalid inputs' dev.test.mjs
git diff --check -- dev.mjs init-db.mjs project.mjs bootstrap.mjs dev.test.mjs bootstrap.test.mjs README{,.zh-CN}.md linux-dev{,.zh-CN}.md storage{,.zh-CN}.md windows{,.zh-CN}.md .env.dev.example
shasum -a 256 -c ../../.local/ARCH-PW-029/r1/handoff.sha256
```

## developer_handoff

ARCH-PW-029 r1，交接当前工作树以下部署文件和本 tasks.md。请 fresh-context Verification 仅复核获批离线边界。未读取真实配置，未运行 Docker、联网、接触实例、启动服务、执行迁移或登录。未证明实际容器及 Windows ACL 行为。明文在手动清空前仍可在本机读取。失败须保留现场，禁止自动重试。托管式 Prod 保持暂缓，未变更已部署环境。

```
334c2b232ee3ffd1594d89a52a322336d04589038d2f7bd36fe74649017c60ce  dev.mjs
cad7e9a0e824a1e38cc10417f1f8e48f94b9d189b3cd0d661d92111a11c5b9dc  init-db.mjs
1587e41474b26766e6cd05b71134354fa5607a5a1130b87c2491e61281587aae  project.mjs
cce9c64dc104ca4fc8ebfeee9285f6efa387d2736e0d56ed914551f5f7e13831  bootstrap.mjs
94040c0a5a661da65d56f6255a24358f2e60360eedb420cf973ecae568189234  dev.test.mjs
e73e896500a3c0c3f0f90f15e138c05f41b4ea4d48289c0fdeca2c803b559949  bootstrap.test.mjs
f4f2f5199ce72de5a37ff54b9444925cd5d2f03b1105fc34ce68dbe5f5f02c87  README.md
0f940b60c2a4d822f80aefc6770591653561693946d4303ca46dfa1116f48b94  README.zh-CN.md
e5f2a27260da6f7bebf4e832bb96e171b8e0caaceb16827a37303e6364ebcf4f  linux-dev.md
38a7efa54bd267354d2c0d3b0581e7106cc80f9ea71cb660c39ab6be6e1a03c9  linux-dev.zh-CN.md
61ef952904df19b5ea7052adf44241b53d221d21c4ca829e7587d88a2159ed4b  storage.md
721224f8671ca38b38b2bc3329793e545351985a810a06489dd6d3ce3ce1af99  storage.zh-CN.md
580d41a654e35705f5050dcc1a6f185b6cb2efe6356cc1f96bee13f9adabaf45  windows.md
31f90b6272f64445bf2e08b4fec5b99afa17bc64121aa57714605377b3a05823  windows.zh-CN.md
2918f0d616c13de5970fbced5b6edbf6b9f2a2cd8928e8c0ecd71677b9afe486  .env.dev.example
```

临时资源：已定向回收每轮合成 test-* 站点。保留根目录 `.local/ARCH-PW-029/r1/before/`、`before.sha256`、`handoff.sha256`，供独立复核与既有工作树区分，Owner 验收且确认无需再用后定向回收。主会话的 notifier 由其管理。
