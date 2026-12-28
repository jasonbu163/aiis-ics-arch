Task ID: ARCH-PW-028
Revision: r1
Status: qa_passed
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Verification → Human Owner，待 r1 离线范围终验
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: Docker Dev 宿主机 Web 和 API 发布地址
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收

## 独立复核

依据 [r1 规格](spec.md) 和 [Development 交接](tasks.md)，在独立新上下文核对正式工作树、实施前副本与 027 QA2 摘要。正式源码已整合，未提交。环境为 macOS arm64、Node v22.19.0、Python 3.9.6。以下命令在 `platform-world/deployment` 执行，均退出 0。

```sh
node --check dev.mjs
node --check dev.test.mjs
node --test --test-name-pattern='ARCH-PW-028|^(legacy|bind) Dev rejects invalid inputs' dev.test.mjs
awk 'length($1)==64' ../plans/ARCH-PW-028*/tasks.md | shasum -a 256 -c -
git diff --check -- $(awk 'length($1)==64{print $2}' ../plans/ARCH-PW-028*/tasks.md)
shasum -a 256 ../../.local/ARCH-PW-027/dev2.sha256
```

| 验收项 | 结果与证据 |
| --- | --- |
| AC01 | 通过。定向测试共 3/3 通过。两组合的模拟 create 覆盖缺文件、缺键、空值、回环、指定网卡及自定义端口、非法地址与 shell 冲突。默认 Web/API 分别为 Python + TS 的 5191/8000 和 C# + JS 的 5190/18108，均发布到 `0.0.0.0`。核对 dev.mjs 182–191、236–241、254–255、320–321、404，端口预检与 Compose 使用一致的地址及端口，非法地址在预检前拒绝。 |
| AC02 | 通过。模拟 legacy 和 bind 的 up、switch、rebuild。Python 同组合仅改权限时，未填绑定保留已核实的 127.0.0.2 和 15201/18001，显式地址覆盖且保留未填端口及另一角色权限。切换 C# 时缺省使用新默认。仅 create 调用 freePorts。dev.sh 和 dev.ps1 透传，示例和四条映射一致。内置 MySQL 无宿主发布，健康检查、容器监听、代理、database-only 启动器回环限制和 Prod 保持原样。 |
| AC03 | 通过。交接 15/15 项 SHA-256 一致。对 15 项逐一执行 `diff -U1` 比较 before 与交付文件，退出 1 表示预期差异，未发现越界改动。027 的 dev2.sha256 摘要为 `bbcfd7dd2ea93ca05d861466c0f6f9caac5ef790d8a0c7915bb1e98f465865a6`。用 `python3 -B -` 按该清单核对 8 个共享文件前态和 12 个非共享文件现态，20/20 一致。027 命名断言和实现保留。用 pathlib 和正则检查 10 份双语说明的 297 处本地文件引用，目标均存在，脚本退出 0。复核启动提示及升级、单网卡、回环和访问说明。 |

## 结论与终验

`qa_passed`，无阻塞或返工。仅验证离线配置一致性，未执行 Docker 或 Compose 解析，未读取真实配置、探测端口、访问网络、连接数据库、启停服务或操作现有实例。各平台实际发布与内网可达性未验证。重新发布可能使 Vite 源码和 API 对所有 IPv4 网卡可见，仅限可信内网。若只允许本机访问，启动前在 `platform-world/deployment/.env.dev` 明确设置 `DEV_BIND_IP=127.0.0.1`。

Human Owner 终验待定。QA 未新建或回收临时资源。保留仓根 `.local/ARCH-PW-028/before/` 供终验比对，`.local/ARCH-PW-028/r1/notifier/` 由协调者管理，终验且无依赖后按归属定向回收。027 证据仍归原任务。
