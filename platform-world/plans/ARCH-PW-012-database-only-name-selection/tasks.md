Task ID: ARCH-PW-012
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: Development → fresh-context Verification，仅限本次离线合成复核
Workflow Mode: STD
Execution Mode: agent_team_same_session

# 托管独立库首建选名

2026-12-27，依据 [r1 §6](spec.md)「批准 ARCH-PW-012 r1，按你的建议推进，控制测试范围，只做离线验证。现有的 database-only 不要动，暂不执行迁移。」获批规格 SHA-256 为 `2287e342dc605f10f427b3dddce51a174f24cadc8e8bfb972167bc5ffe4aea00`。正式 Mac 工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，直接整合，未提交。保留其他预存改动。

## 实现与 DEV 自检

- AC01 / R01–02。首建解析在引擎前拒绝非法参数。合成默认 bind、含下划线显式卷及两种选项顺序。核对省略端口、重复参数、保留名、尾换行、已有站点、pending 到正式登记和旧默认名兼容。Dev 原参数调用无新增字段。
- AC02 / R02–04。内存夹具运行实际管理器及登记函数，替换文件、对象、命令和 SQL 返回。检查登记与环境冲突、模型拒绝、重复项、实际选库、空结果、超时、UUID 偏差、脱敏。核对 socket、独立参数、固定查询和 15 秒客户端上限。保留挂载、网络、镜像、大小写与上海时差核对。
- AC03 / R03–05。验证停机不启、运行前检失败不擅停、重建新 ID 及原 UUID、ID 漂移、查询期间停机、显式停机与新启失败停回。仅对核定 ID 发出一次正常停机请求，客户端等待 120 秒，随后即使超时仍用 10 秒上限复核同 ID 退出。冲突或未确认时转人工。检查帮助、双语范围与恢复限制。

在 `platform-world/deployment/`，Node v22.19.0。先检查测试顶层与导入，真实 Compose 调用位于未选测试回调。准备测试里出现的下载及构建文本来自模拟返回。

```sh
node --test --test-name-pattern='^(ARCH-PW-012 offline|database-only checks the actual object|failed preparation cannot register)' dev.test.mjs sources.test.mjs
for f in database-only.mjs storage.mjs dev.test.mjs; do node --check "$f"; done
for f in database-only.mjs storage.mjs dev.test.mjs storage.md storage.zh-CN.md sources.test.mjs; do git diff --no-index --check "../../.local/ARCH-PW-012/baseline/$f" "$f"; echo "$f $?"; done
shasum -a 256 database-only.mjs storage.mjs dev.test.mjs storage.md storage.zh-CN.md
```

最终定向测试退出 0，3/3。语法与摘要退出 0。逐文件差异检查前五项各 1（有差异，无空白错误），sources.test.mjs 为 0，未改。另用 `python3 -` 以 pathlib 和正则提取两份 storage 文档相对链接、断言路径存在，退出 0。开发中同一筛选或单项前缀曾退出 1，修正 JSON 键正则转义、VM 截取范围、模拟 Dev 路径、帮助脱敏断言与停机后复核夹具后重新验证。一次截断诊断输出触发 EPIPE，最终运行未截断。

## 交接快照

除本 tasks.md 外，变更文件均在 `platform-world/deployment/`，SHA-256 如下。

```text
5b9e695da4789cb47ab5914b0debdfa3f48257ce36dca448b12e4f95d01f2793  database-only.mjs
6ab2063e4dc6947122ade6c4ce2dd0c696a2de9b9a39253926d777664e62a503  storage.mjs
d5c91bef079821f1f152b9eddd3f5b5c62fa76016593f37ba18aa274f6ade20d  dev.test.mjs
b0056af52e9ec8e1d591ab88d9ad4e3d368b16c9afd65aa069cf946cef6e0b3b  storage.md
d4ce07d705563bcb7fb57f8c218051d0717b147272dbff3caf5082f6879936b2  storage.zh-CN.md
```

仅证明离线行为。未运行真实 Docker、Compose 或 SQL，未探测端口、访问已有站点与凭据、启停服务、迁移或切换。目标环境未验证。下划线授权通配符、触发器及恢复留给 011 另批。保留自选名兼容管理器，旧工具无法接管。多处登记与容器同时被替换仍有风险。请独立复核以上快照和合成边界，勿整文件运行。

临时资源：Development 无临时资源。协调方保留 `.local/ARCH-PW-012/baseline/` 六个原文件供差异审计与独立复核，验收及证据留存后由协调方定向清退。
