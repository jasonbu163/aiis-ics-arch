Task ID: ARCH-PW-012
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已终验 r1 离线交付，协调方负责本任务临时资源清退。
Workflow Mode: STD
Execution Mode: agent_team_same_session

# QA1 · 2026-12-27 · 托管独立库首建选名

**qa_passed**。AC01–03 离线复核通过，指定测试 3/3 通过，无待返工项或本轮阻塞。未接触现有 database-only，未迁移。目标环境可用性未经验证。

## 核验对象

独立读取根契约、PW 部署与任务入口、[批准规格](spec.md)、[开发交接及五文件摘要](tasks.md)、正式工作树和改前副本。交接时尚无 checklist。任务为独立的 ARCH-PW-012 r1，未继承 011 的现场授权。macOS 15.8.3 arm64，Node v22.19.0。正式工作树 HEAD `4984dad28eb55418d1dd8ad8ee46803b5c005377`，实现已整合，尚未提交。

用 `git rev-parse HEAD`、限定路径的 `git status --short -uall` 和 `shasum -a 256` 核对，退出均为 0。规格 SHA-256 为 `2287e342dc605f10f427b3dddce51a174f24cadc8e8bfb972167bc5ffe4aea00`，交接文档为 `ddcbe41c21c6c7c357bd42587c6825a9c555ccaad671f5939225f956afdd58dc`。五个交付文件与开发摘要逐一相符，测试后复核未变。六个允许路径原已未跟踪，按协调方提供的六份改前文件审计，未将 HEAD 当作其改前内容。

## 验收证据

| 验收 | 结果与依据 |
| --- | --- |
| AC01 · R01–02 | 通过。database-only.mjs 16–27、96–155，storage.mjs 70–99、161–198、241–248。默认 bind 省略端口为 3307，自选名 `plant_demo` 配显式卷和反序 bind 选项。合成用例核对私有配置、pending 与正式登记，旧登记缺名仅默认名通过、无回填。空值、非法字符、尾换行、过长、系统名、重复、未知或非首建选项均在引擎前拒绝。已有站点不覆盖，准备失败不登记，pending 不能被 up 或 rebuild 接管。 |
| AC02 · R02–04 | 通过。database-only.mjs 29–64、142–166、184–228。逐项替换记录、私有配置、容器环境、模型及查询结果，核对拒绝、无越权启动和错误脱敏。固定查询经核定 ID、本地 socket 和独立选库参数检查同连接的库名、UUID、版本、上海时差与适用的大小写策略，客户端上限 15 秒。核验通过后才完成登记。复核项目、镜像、网络、独占、挂载及回环端口检查。dev.mjs 两处调用均未传新参数，合成 Dev 登记无 database 字段。 |
| AC03 · R03–05 | 通过。database-only.mjs 66–94、155–183、205–235。已停不启并标明 SQL 未核，已运行前检失败不擅停。up 沿用原 ID，重建后改核新 ID 与原 UUID，意外漂移或 UUID 冲突不发停机命令。显式 stop 和新启核验失败时，先核归属及既有保护，再按 ID 仅请求一次 `stop --timeout -1`，客户端 120 秒，随后限 10 秒复查同 ID 正常退出。超时且未退出或退出 ID 不符报未确认，无强停或重试。核对裸命令帮助和双语 storage 说明。 |

## 命令与结果

先静态审查 dev.test.mjs、sources.test.mjs 的顶层、导入和选中回调。真实 Compose 调用在未选测试内。选中路径用 VM 和模拟命令替代站点、引擎、端口、文件写入及 SQL。准备测试的拉取和构建日志来自注入的模拟返回。以下命令在 `platform-world/deployment/` 执行。

```sh
node --test --test-name-pattern='^(ARCH-PW-012 offline|database-only checks the actual object|failed preparation cannot register)' dev.test.mjs sources.test.mjs
for f in database-only.mjs storage.mjs dev.test.mjs; do node --check "$f"; done
for f in database-only.mjs storage.mjs dev.test.mjs storage.md storage.zh-CN.md sources.test.mjs; do
  git diff --no-index -- "../../.local/ARCH-PW-012/baseline/$f" "$f"
  git diff --no-index --check "../../.local/ARCH-PW-012/baseline/$f" "$f"
done
```

- 定向测试退出 0，通过 3、失败 0、跳过 0。三个语法检查各退出 0。逐文件比对与空白检查中，前五项各退出 1，存在预期改动且无空白诊断。sources.test.mjs 退出 0，字节未变。
- 仓库根使用 `python3 -` 配合 pathlib、正则检查两份 storage 说明、spec 与 tasks 的 Markdown 链接，退出 0。共 37 处，35 处本地目标存在，2 处外链未联网检查。

## 限制与交接

只验证离线控制逻辑。未运行 Docker、Compose、真实 SQL、端口探测、整文件或跨平台矩阵，未访问真实站点、配置和凭据，未启停任何服务。未验证镜像实际初始化、真实停机耗时或迁移。多处本地记录和容器同时被替换仍有限制。下划线授权语义、触发器、备份恢复、应用绑定和切换等留给 011 另批。

## Human Owner 最终验收 · 2026-12-27

Human Owner 原话「验收 ARCH-PW-012 r1，清理本次临时资源。然后回到 ARCH-PW-011，让 PM 完善保留原库名的迁移方案，我先看看。现有的 database-only 暂时不要动，先不执行迁移。」

ARCH-PW-012 r1 已获终验（`owner_accepted`）。验收范围为上述源码、双语说明及 AC01–03 离线验证。保留 QA1 结论和限制，本次登记未追加测试。011 仅完善方案供审阅，现有 database-only 保持原状，不执行迁移。

QA 无临时资源。`.local/ARCH-PW-012/baseline/` 六份改前副本无需长期保留，由协调方确认正式源码整合及证据留存后定向清退。清退结果由协调方另行报告。
