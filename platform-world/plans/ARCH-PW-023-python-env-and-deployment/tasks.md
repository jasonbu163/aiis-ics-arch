Task ID: ARCH-PW-023
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: A 已终验，B 本机源码配置 Development → fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: root
Capability: Python 后端与部署环境配置归属
Owner: Platform World
Acceptance Chain Reference: PM → Human Owner 范围批准 → Development → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-PW-018, ARCH-PW-022

# r1 A 开发记录

核对 [获批规格](spec.md) SHA256 `6d744ed50085a457aa04b92fec622c1fe9778adc328fa9a6c7195f7e2953648a`。以正式工作树现有 ARCH-PW-022 候选为基线，不回退该任务，不更改本机真实配置。B 仅由协调者只读核对，后续写入等待 Human Owner 确认。

1. 整理 Python 容器模板和 Dev 输入。用合成文件验证角色变更、端口和旧入口。
2. 调整托管 Prod 的配置读取及文档。核对升级、撤权、恢复、私有输入与双语说明。
3. 对比正式树，汇总离线结果和保留资源后交独立复验。未授权 Docker 实跑、服务、数据库或 1130 补测。

## 实施范围

下列路径除根索引外均相对 `platform-world/`。

- `backend-python/.env.example` 保持 18 项。移出 `backend-python/.env.docker.{dev,prod}.example`，旧 JS 完整 65 项模板见 [python-javascript/.env.docker.dev.example](../../deployment/python-javascript/.env.docker.dev.example)，容器主模板见 [python-typescript/app.env.example](../../deployment/python-typescript/app.env.example)。主模板保留 18 个基本键及既有启动、身份与维护检查需要的 `BACKEND_WORKERS`、`PRIMARY_DATABASE`、`MYSQL_ENABLED` 和 `ADMIN_BOOTSTRAP_ENABLED`。实际连接值按容器设置。更新 `backend-python/tests/test_mapping_compatibility.py` 的当前模板检查，未改历史快照及摘要。
- Dev 涉及 `deployment/{.env.dev.example,dev.mjs,dev.test.mjs,init-db.mjs}` 和 `deployment/python-typescript/{test_rehearse_storage.py,verify_empty_mysql.py}`。只从部署目录 .env.dev 取 Python 两项角色覆盖。保持 private app.env 的单角色沿用和显式撤权，更新授权时保留当前同组应用的监听绑定。旧 JS 仍只在使用时将旧版示例复制到原路径。独立库和旧裸模板维持原有入口。
- 托管 Prod 涉及 `deployment/windows/{build,operations,external,endpoints,permissions,checks.test}.mjs` 和 `deployment/python-typescript/.env.prod.example`。Win/Linux 外置站点只用对应部署参数文件覆盖 Python 两项权限，未指定地址、端口沿用，旧站只开 Web 时仅改角色不增加 API 端口。生成、更新、恢复及源文件指纹使用对应模板。手工 Compose 继续只读挂载 `PW_ENV_FILE`。仅升级前显式调用 `node windows/permissions.mjs check-migration dev` 或 `prod` 比对旧权限，缺失、冲突或歧义须暂停迁移。日常入口不回退到旧文件。
- 根 `CODE_INDEX.md` 及 11 对中英文说明。具体为 `backend-python/README`、`docs/backend-configuration-guide` 和 `deployment/` 下的 `README`、`linux-dev`、`linux-prod`、`permissions`、`windows`、`windows/external`、`python-javascript/README`、`python-typescript/README`、`standalone/python-typescript/README`。

## 离线自检

Mac arm64，Node v22.19.0，项目锁定 Python 3.13.3。以下结果为 Development 自检。仅使用公开模板、合成素材和命令替身。

| 位置和执行方法 | 结果 |
| --- | --- |
| `deployment/` 内 9 个改动的 mjs 分别 `node --check`，`node dev.mjs`、`node init-db.mjs`、`node windows/permissions.mjs` 裸入口。后端 .venv/bin/python -B 内联 compile() 核三份改动 Python。 | 均退出 0。裸入口仅帮助。 |
| `deployment/` 中 `node --test --test-name-pattern='Python templates\|Python Dev keeps\|Dev rejects\|managed versions\|database-only checks\|ARCH-PW-012\|mounted local\|new volumes\|registered paths\|only new sites' dev.test.mjs` | 退出 0，11 通过。核 Dev 两种存储、生成凭据、权限、绑定保留、C# 隔离、模拟角色变更及裸模板。未运行调用 Docker 的用例。 |
| `deployment/python-typescript/` 中 `../../backend-python/.venv/bin/python -B -m unittest test_rehearse_storage.py` | 初次 19 通过，增加验证后退出 0，20 通过。实际 Settings 核安全默认、临时自举覆盖及拒绝损坏设置。PyYAML 核旧 JS、裸库、手工 Prod 挂载。恢复演练使用模拟调用。 |
| `backend-python/` 中 `uv run --offline --locked --no-sync python -B -m pytest --noconftest -p no:cacheprovider -q tests/test_mapping_compatibility.py::test_retired_equipment_and_monitor_mapping_settings_absent` | 退出 0，1 通过。仅测当前模板，不加载会读取真实配置的测试初始化。 |
| `deployment/` 中 `PW006_TEST_DIR=<repo>/.local/ARCH-PW-023/prod node --test windows/checks.test.mjs` | 初轮新增前端断言遗漏空的 Operator 字段，1 失败。修正断言后退出 0，34 通过，1 因缺少 pwsh 跳过。覆盖首装、权限更新、撤销、监听、回滚、资料隔离及脱敏。 |
| Prod Development 另用 `node --input-type=module` 在合成目录测试 CLI。 | 退出 0，10 个场景。含帮助、缺旧或缺新、冲突、隐含读等价、脱敏。 |
| 文档 Development 用 `python3 -B` 内联核 23 份说明，`git grep` 排查现行文档中失效模板引用。仓根 `git diff --check`，对新示例另作 `git diff --no-index --check`。 | 707 个本地链接及锚点通过，现行文档无失效模板路径。空白检查通过。首次本地检查的 zsh 循环变量碰撞 PATH，改用 file 后重跑成功。新文件 no-index 退出 1 只表示文件差异，无空白错误。 |

## Developer handoff

正式工作树 HEAD `7542a4ea33d5660af6bceaa0be1c862c4b9a2420` 上既有未提交变更保留，A 已整合，未提交。仓根 `python3 -B .local/ARCH-PW-023/audit.py` 对照本轮起点 before.json，排除本任务目录和四个索引，退出 0。A 共 41 项，含新增、删除和修改，按文件路径及前后内容 SHA256 计算的差异摘要为 `54cc407630032ed5713a4ebc3255450c7b6a770d4168e0c23487504039e93af9`。请独立 Verification 核对上述候选和测试证据。没有切换本机旧权限、部署、启动服务、执行 Docker 或访问实库，不代表站点升级或生产可用。现有 022 来源授权阻塞不在 A 内解决。B 清单由协调者交给本人审阅，未批准备份、改写或归档。

## 临时资源

已回收部署合成站点、测试临时子目录和 CLI 夹具。保留 `.local/ARCH-PW-023/` 内 `dev/` 的离线结果和缓存、`prod/results`、`before.json`、`audit.py` 与 `notifier/` 供复验及计时，终验且证据持久化后按授权定向清退。协调者负责仅本人可读的本机迁移清单，确认处理后再清理。无新增容器、网络、数据库、分支或服务。

# r1 B 本机源码配置开发交接

A 阶段以上记录保留当时边界。A 已终验，B 第 1 步清单经本人确认后，按 [更新的规格](spec.md) 第 2、3 步完成本机配置迁移。规格 SHA256 为 `c1f1b8583b4bee44e17481c1ed6458c6a17d4a6f62b73d4b0345b3a0e0aeeb60`。正式工作树 HEAD 沿用 A 的基线，未提交。B 交付对象仅为当前 Mac 的 `platform-world/backend-python/.env` 和同目录 `.env.backup`，另更新本记录。

- 仓根 `git check-ignore platform-world/backend-python/.env{,.backup}` 迁移前后均命中两文件，退出 0。使用项目解释器执行 `platform-world/backend-python/.venv/bin/python -B .local/ARCH-PW-023/b-apply.py`，退出 0。先以排他新建方式保存完整原件，逐字节比对通过。原件共 73 个赋值键，无重复。确认同盘临时副本及原件未变后原子替换，重新读取实际文件核验。两份文件权限均为 0600。
- 副本及落盘后均按实际 Settings、角色策略与模块声明离线比对。18 键及顺序与源码示例一致，主管显式补齐一项已有隐含读权，操作员原值不变。两角色有效授权及会话能力一致。主库、同步和异步连接、JWT、本机应用名、调试、日志、测试、进程数与驱动开关不变。描述回到默认值。其余 55 项原值保留于完整备份，未启用备用库或初始化。旧裸 Compose 如需管理凭据须另外提供。
- 请独立 Verification 只读比对完整备份和当前源码配置，不输出私有内容或文件摘要。两份旧 Docker 文件、部署输入和其他配置未动。未访问网络或实库，未启停服务、执行 Docker 或补测 Prod。仅确认配置已落盘，未验证运行中的进程已加载。

已回收本次候选和临时写入脚本，未产生额外临时凭据副本。原件备份按本人要求长期保留供回溯。协调者的只读核对脚本、迁移清单及计时记录由协调者在复验和终验后清退。
