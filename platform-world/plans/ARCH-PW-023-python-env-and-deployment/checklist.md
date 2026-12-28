Task ID: ARCH-PW-023
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已分别终验 r1 A 公开改造和 B 本机源码配置迁移
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端与部署环境配置归属
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-022

# r1 B 最终验收

2026-12-28（上海时间），Human Owner 对 ARCH-PW-023 r1 B 的原话如下。

> B 阶段验收通过。

本次 `owner_accepted` 仅覆盖当前 Mac 的 Python 后端源码配置迁移、原件备份及下列离线验证结果。未授权删除两份旧 Docker 配置，未验证运行中进程已加载新配置或实库可用。下文保留各阶段交接时的记录。

# r1 B 本机源码配置独立验证

**2026-12-28（上海时间），B 为 `qa_passed`，无阻断或返工项，待 Human Owner 终验。** 本机正式工作树的源码配置已落盘。仅验证当前 Mac 上的文件和离线解析结果，未核实运行中进程已加载或目标库可用。A 保留原终验结论，以下 A 历史中的 B 待确认状态已由后续批准和本次交接更新。

## 验证依据和命令

独立 Verification 在 B 交接后使用 fresh context。macOS arm64，项目 Python 3.13.3。仓根 `git rev-parse HEAD`、任务目录 `shasum -a 256 *.md`、`git diff --check` 均退出 0。HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`。核对现有工作树差异及配置读取、授权和会话装配源码，未将此前未提交改动计为 B 的修改。三份公开交接文件 SHA256 匹配。

- [获批规格](spec.md) `c1f1b8583b4bee44e17481c1ed6458c6a17d4a6f62b73d4b0345b3a0e0aeeb60`
- [开发交接](tasks.md) `7d820f50ad30e6b4b8ef1ee1fa4f307335072bcb56076ca32ae5ba6109b31719`
- 追加 B 前的 A 验收清单 `ca964c95ca39f8e1eabf205058ab21996aa467b594b7c7f635600a16d712a238`

在 `platform-world/backend-python/` 执行 `git check-ignore -v .env .env.backup`、`git ls-files -- .env .env.backup` 和 `git status --ignored --short -- .env .env.backup`，均退出 0。执行 `env -i .venv/bin/python -B -` 内联只读断言，退出 0。清除进程覆盖，禁止文件写入、网络和启动子进程，仅检查两份授权私有文件。用 dotenv 解析赋值，分别加载 Settings。按 Registry 默认值和 17 份普通模块 manifest 的 AST 字面量取得声明，调用实际的 `build_role_api_permissions` 与 `build_capabilities`，未启动应用。

## B 验收核对

| 验收项 | 结果与证据 |
| --- | --- |
| 第 1 步和替换前证据 | 规格记录本人已确认清单。Development 记录排他新建、逐字节比对、替换前副本验证及原子替换。协调者报告备份与写入前原件摘要一致，其他入口元数据未变。以上为交接证据，QA 未重演写入、故障恢复或读取其他私有配置。 |
| 第 2 步文件与键 | 通过。备份 73 个不同赋值键，现用文件 18 个，全部来自备份且顺序与 `.env.example` 一致，另 55 个仅在备份中。两文件均为当前用户所有的独立普通文件，权限 0600，Git 忽略且未跟踪。复核前后文件元数据稳定。 |
| 第 3 步运行配置 | 通过。源码入口默认加载结果与显式加载现用文件一致。应用名、调试、版本、前缀、监听、时区、进程数、日志、测试、模拟和驱动开关一致。主库、同步及异步连接、JWT 和有效期一致。描述及其他省略字段取 Settings 缺省，备用库、账号初始化与重置均未启用。 |
| 第 3 步权限与会话 | 通过。主管仅多显式列出一项原先隐含且已生效的读权，操作员原始配置相同。两角色策略、过滤结果和会话能力均一致，管理员会话能力一致。 |

旧裸数据库 Compose 缺省仍引用源码 `.env`，需要管理凭据时须另行提供。未重验 A，未启停服务、调用 Docker、访问网络或实库，未执行 ARCH-PW-022 的 Prod 1130 补测。B 交 Human Owner 验收，后续启动仍需核对实际进程覆盖。

本轮 QA 无临时资源。`platform-world/backend-python/.env.backup` 按本人要求长期留存供回溯。协调者在 `.local/ARCH-PW-023/` 下的核对脚本、清单和计时记录由协调者在终验及证据持久化后定向清退。

# r1 A 最终验收

2026-12-28（上海时间），Human Owner 对 ARCH-PW-023 r1 A 的原话如下。

> A 阶段验收通过。

`owner_accepted` 仅适用于以下 QA1 复核的 A 阶段公开改造和离线结果。B 本机迁移清单保留待审，未授权备份、改写或归档真实配置。ARCH-PW-022 及其 1130 补测、实际数据库操作、服务切换、部署和上线均不在本次验收内。

## r1 A 独立验证 QA1

**结论为 `qa_passed`，限 A 的公开改造和离线验收。** 无阻断项，无返工。QA1 交接时正式源码已整合至当前工作树，尚未提交。未切换目标环境，不能据此确认本机已采用、实库可接入或可上线。

## 验证依据

2026-12-28（上海时间），独立 Verification 在 Development 交接后以 fresh context 复核。读取根契约、相关 README 和 PLAN、[获批范围](spec.md)、[开发交接](tasks.md)、实现、差异和脱敏自检结果。验证环境为 macOS arm64、Node v22.19.0、项目 .venv Python 3.13.3。仅使用公开示例、合成文件和替身。没有读取本机真实 env、B 私有清单，未调用 Docker、服务、网络或数据库。

- `git rev-parse HEAD` 和 `shasum -a 256` 均退出 0。HEAD 为 `7542a4ea33d5660af6bceaa0be1c862c4b9a2420`，含先前 ARCH-PW-022 的未提交工作树变更。spec SHA256 为 `6d744ed50085a457aa04b92fec622c1fe9778adc328fa9a6c7195f7e2953648a`，tasks 为 `98d9d6fbf8986d6a33e839b5ec90261a36847a4144c693d992502ec1b4e529fb`。
- 审读审计脚本并执行 `python3 -B .local/ARCH-PW-023/audit.py`，复验前后均为 41 项，差异 SHA256 为 `54cc407630032ed5713a4ebc3255450c7b6a770d4168e0c23487504039e93af9`。起点采用交接的公开文件哈希，排除本任务目录与四份协调者索引。结合 `git diff` 核读改动，未将 022 的差异归给本任务。`git diff --check` 退出 0。

## 按规格核对

| 范围 | 结果和依据 |
| --- | --- |
| 源码和容器模板 | 通过。源码示例 18 项，摘要与起点一致。settings.py 保留进程覆盖及冻结版同目录读取。Dev 和 Prod 共用 22 项应用模板，应用连接指向 mysql:3306。站点生成独立密码和 JWT，root 凭据仅在 db.env，日常自举关闭。初始化和维护保留单独输入。 |
| Dev 角色、重建与切换 | 通过。dev.mjs 从 .env.dev 选择两项，经 Python Compose 仅注入后端。成功启动后才记录授权，继承上一版未指定角色，显式空数组撤权。模拟同组合仅改角色时保留既有 IP 和两个端口。C# 切换取其独立配置。核查健康检查、重建和私有文件写入顺序，未实跑容器。 |
| 手工 Prod、托管首装和更新 | 通过。手工 Compose 仅只读挂载 PW_ENV_FILE 到 /app/.env。托管 external、build、operations 和 endpoints 使用新模板与部署参数。版本 app.env 仅接收两项 API 覆盖，保留已有凭据、JWT 和省略的绑定，旧 Web 单入口仅改权限不会新增 API 映射。仅端口更新沿用旧运行配置。页面、C# 和 MySQL 不消费 Python 新授权。 |
| 迁移、拒绝与回退 | 通过。升级前显式运行 check-migration，只读核对旧文件已配置的角色。日常入口不回读旧文件。核对动作展开、子集、旧显式 actions、无模式排班读权歧义、旧键、缺项、冲突和错误脱敏。切换失败恢复和主动回滚均保留上一版文件及端口，恢复可能重新授予已撤权限。脚本比较不能代替站点逐角色核对旧有效授权。 |
| 兼容入口和交付材料 | 通过。旧 JS 的 65 项模板仍供原路径下的后端、迁移、自举和 MySQL 使用，文档只在缺失时复制。独立库管理器读取 db.env，裸 Compose 仍缺省引用源码 .env。核对 verify_empty_mysql.py、新装脚本、构建源指纹、恢复探针及独立交付复制到 backend/.env.example 后在目标创建私有 backend/.env 的流程。历史夹具和摘要保留。 |
| 双语说明与索引 | 通过。11 对说明和 CODE_INDEX.md 的 707 个本地链接及锚点均可解析。非阻断建议在 python-typescript/.env.prod.example 手工段加注释提示 PW_DB_NETWORK。叠加 docker-compose.app-private.yml 时该项必填，双语 python-typescript/README 已明确指定既有网络，init-db.mjs 也会写入 compose.env。手工 app.env 应放在仓库外的站点私有目录。 |

## 独立执行证据

以下检查均退出 0。部署命令从 `platform-world/deployment/` 执行，QA_DIR 为仓根下 `.local/ARCH-PW-023/qa1/` 的绝对路径。

1. 九份改动 mjs 逐项 `node --check`，裸跑 `node dev.mjs`、`node init-db.mjs`、`node windows/permissions.mjs` 仅输出帮助。
2. `node --test --test-name-pattern='Python Dev keeps|Dev rejects|managed versions|database-only checks|ARCH-PW-012|mounted local|new volumes|registered paths|only new sites' dev.test.mjs` 通过 10 项。排除实际调用 Docker 的测试。另以 `node --input-type=module` 调用 `node init-db.mjs prepare ts SITE` 和相同的 js 入口，断言三个生成文件为 0600、数据库与网络配套、凭据分离、权限默认空、再次准备拒绝覆盖。
3. `PW006_TEST_DIR="$QA_DIR" node --test windows/checks.test.mjs` 通过 34 项。缺 pwsh 跳过 1 项 PowerShell 帮助和非法参数检查。Win/Linux 共享逻辑使用合成文件及命令替身验证，未验证原生安装。
4. `node --input-type=module` 内联使用实际 pythonActions、pythonGrants、pythonApplication、endpoints、checkPythonMigration 及从 dev.mjs 提取的 saveDevGrants。旧 actions 和 CRLF 输入连续执行操作员撤权、主管改读、操作员改读、双方省略、两角色依次撤权共 6 步，逐步比对 Dev 落盘与 Prod 候选、全部非授权字段和自定义端口。Dev、Prod 各拒绝冲突、分别缺一角色、排班歧义、legacy、旧权限键、未知动作共 7 例，各接受 1 例显式补齐隐含读取并重排。共 14 反例、2 正例。
5. 在 python-typescript 中以 `../../backend-python/.venv/bin/python -B -` 导入 test_rehearse_storage，内存中仅将 TemporaryDirectory 的落点指向 QA_DIR，运行 `unittest.main(module=cases)` 通过 20 项。使用复制的 Settings 与合成配置、PyYAML 和模拟恢复命令。后端目录执行 `.venv/bin/python -B -m pytest --noconftest -p no:cacheprovider -q tests/test_mapping_compatibility.py::test_retired_equipment_and_monitor_mapping_settings_absent` 通过 1 项。
6. 仓根 `git grep`、`rg` 核动静态引用、旧夹具和独立交付位置。用 `python3 -B -` 内联提取 23 份改动文档的本地目标，检查文件、标题和显式锚点，缺失均为 0。

## 交接与资源

B 只读清单由协调者单独交付，未批准写入。ARCH-PW-022 的 1130、目标站点权限核实、真实服务和数据库操作均独立于 A。

QA 合成站点、迁移文件和测试临时子目录已随测试回收。保留空目录 `.local/ARCH-PW-023/qa1/` 与 Development 记录的 `.local/ARCH-PW-023/` 下审计材料、离线结果和计时记录供交接核对。终验并持久化证据后由协调者按任务范围清退。无新增容器、卷、网络、服务或数据库。
