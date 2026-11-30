Task ID: ARCH-ENERGY-007
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: 精确 r1 隔离候选交 fresh-context Verification，正式采用需另批
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 单价项目计价单位可空及已有价格项目清空单位
Owner: Core 能耗管理
Acceptance Chain Reference: 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-ENERGY-001、ARCH-ENERGY-006

# ARCH-ENERGY-007 r1 Development

Human Owner 已批准精确 r1。获批 [规格](spec.md) SHA-256 为 `76d1c20ef35e9af1a6b256333a4b23475d9f17fedf019550152c0a33897e4088`。

## 实施

- 新增 Alembic `32ab7e787d26`，前驱 `6d2e8c4a1b70`。通过目标列定义保留字符集、排序规则和列注释。升级对零字节空串归一为 SQL NULL，可从 DDL 已提交但归一化未完成的状态接续。降级先归一到空串再恢复非空。
- 修改单价项目模型、请求响应 Schema 和保存 Service。省略 PATCH 单位保留旧值，空输入保存 NULL。所有 v1 响应继续使用字符串表示单位。已有价格时允许清空或提交同值，变更为不同非空值沿用 422 保护。
- 单价项目弹窗对空值容错，提交空单位时发 `null`。中英文提示跟随实际规则。现价、录价和历史复用现有名称选择与空单位显示。更新发布 API 合同、模块采用说明和代码索引。
- 现行 8000 和 5190 直接读取正式工作树。业务修改留在隔离候选，已对正式树运行只读 `git apply --check`。实际迁移、服务切换及正式源码整合等待对应采用窗口批准。

## 候选与复现

- 候选 `/private/tmp/arch-energy-007-r1.jke1O9/candidate`。私有干净基线 commit `56968df59256f480e50fffb41aae852c06a87f3d` 从正式工作树当时实际文件抓取，已包含 006 当前改动。
- 补丁 `/private/tmp/arch-energy-007-r1.jke1O9/handoff/ARCH-ENERGY-007-r1.patch`，SHA-256 `f8194fa47c84653fa9ee68b46eecd9666caa508215c4dd6a0529924f77621298`。
- 16 个文件的前后像清单 `/private/tmp/arch-energy-007-r1.jke1O9/handoff/ARCH-ENERGY-007-r1.sha256.tsv`，SHA-256 `6b4876643011a3388268b492bbc0456255d4c38b7fb79e28ba0450ecb355d2a5`。
- 候选根 `git diff --check HEAD`、候选反向和正式树正向 `git apply --check` 均退出 0。构建和验证以补丁和清单为准。

## Development 自检

| 范围 | 命令与结果 |
| --- | --- |
| 迁移及 MySQL 真实接口 | 在仅回环端口 58383 的专属临时 MySQL 8.4.6，以容器 UUID `8c611276-e96e-11f1-b1c1-beee4d1ade4c` 和 OBS010 fixture 确认值绑定目标。候选后端以 `PYTHONPATH=.` 运行 `uv --no-cache run --offline --no-sync pytest -q -p no:cacheprovider --basetemp=../../dev/mysql-final tests_mysql/test_energy_pricing_mysql.py -k nullable_unit --tb=short`，1 通过，4 未选。覆盖前驱升级、列属性、项目非单位字段、历史全字段、中断重跑、已有价项目的实际清空与同项目并发录价、真实 ASGI 路由响应兼容及保价降级。第一次夹具导入曾取到正式树版本。显式指定候选 PYTHONPATH 后重跑通过。 |
| 空库全链 | 专属容器内新建 `energy007_browser` 合成库，以历史前驱要求的目标、时区和空数据确认值执行 `uv --no-cache run --offline --no-sync alembic -x obs_r10_writers_quiesced=yes upgrade head`。初次因历史 guard 参数未齐停止，补齐后从检查点继续到 `32ab7e787d26`，随后正常 bootstrap 并插入合成价格。 |
| 后端聚焦 | 显式候选 PYTHONPATH 下执行 `uv --no-cache run --offline --no-sync pytest -q -p no:cacheprovider -m no_db --basetemp=../../dev/unit-final tests/test_energy_price_api.py tests/test_energy_price_migration.py tests/test_energy_price_service.py tests/test_core_migration_baseline.py`，66 通过，83.28 秒，退出 0。 |
| 前端 | `node --test frontend-js/tests/module-registry/price-page.test.mjs`，9 通过。`pnpm --config.verify-deps-before-run=ignore run build --outDir ../../dev/dist --emptyOutDir` 构建退出 0，保留 Vite 的包体积提示。两项页面访问环境值均为 `[]`。 |
| 浏览器 | 开发子角色 CUA 浏览器清单为空。协调者在隔离入口 `127.0.0.1:58488` 核对。候选实际服务日志记录登录、工业用水 PATCH、项目列表、现价和小时历史均为 200。分语言及尺寸主题的画面结论由实际观察者提供，交独立 Verification 复核。 |

| 编译和文档 | 逐个编译候选修改的 Python 文件并检查单价 README 的相对链接，退出 0。OpenAPI 发布内容在后端聚焦用例与运行时模型对照通过。 |

## 资源和下一道 gate

本轮没有触达本机实际单价库或 8000/5190 服务。隔离候选、补丁和前后像暂留，正式采用并逐字节核对后清理候选及补丁暂存目录。已结束聚焦测试进程，测试 schema 已由测试 fixture 清理。独立容器 `arch-energy-007-dev-jke1O9`、候选 API PID 56194、前端预览 PID 56074 及 `/private/tmp/arch-energy-007-r1.jke1O9/dev` 暂留供协调者完成当前页面核对。核对后停止本任务的专属进程、清理容器及测试产物。确认采用前保留可恢复源码候选。

## 2026-11-27 本机 dev 正式采用与只读回归

Human Owner 授权核对本机 3307 前驱 `6d2e8c4a1b70`，短停 8000，在备份并核验后迁移至 `32ab7e787d26`。对账现有金额、备注和时间后合入已验收补丁，恢复服务，并在 5190 只读回归配置、现价和历史。本次采用由协调者执行。 [采用证据](evidence/r1-dev-adoption.json)

- 已确认同一目标库的 Alembic 版本从 `6d2e8c4a1b70` 升至 `32ab7e787d26`，单位列已允许 SQL NULL。主机 9.3 备份客户端预检遇到目标库不支持的元数据查询，改用目标容器内的 8.4.6 客户端后，在停机前完成可核验备份。
- 备份覆盖 71 张表、2,506 行和 3 个触发器。各表行数、文件 SHA-256 和 `0600` 权限已核验。恢复演练未执行。
- 历史价格明细和小时头各 1 行，金额、备注、时间等留存字段逐字段一致。4 个项目的其余字段一致，实际归一空串为 0 条。
- 已验收补丁已合入正式工作树，16 个文件的后像摘要均已核对。8000 于上海时间 08:14:57 恢复，5190 继续由原进程服务。
- 通过 5190 登录后只读 GET 项目配置、现价和历史，三个接口均返回 200。浏览器已核对项目配置、4 张现价卡和最近一条历史的价格详情，业务写入为 0。

证据 SHA-256 为 `4682ee3e8185ace1c9e73516f681d126ba6e9fbeaa03699800e703ee32af3c37`。候选资源的核实和回收由协调者记录。
