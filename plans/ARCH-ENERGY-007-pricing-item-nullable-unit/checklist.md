Task ID: ARCH-ENERGY-007
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: Human Owner 已验收并批准合并，正式整合由协调者安排
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: 单价项目计价单位可空及已有价格项目清空单位
Owner: Core 能耗管理
Acceptance Chain Reference: 精确范围批准 → Development handoff → fresh-context Verification → Human Owner 最终验收
Related Task: ARCH-ENERGY-001、ARCH-ENERGY-006

# ARCH-ENERGY-007 r1 独立验证

[规格](spec.md) SHA-256 为 `76d1c20ef35e9af1a6b256333a4b23475d9f17fedf019550152c0a33897e4088`，[开发交接](tasks.md) 为 `7a3f57690030ce6a33f85e43a2e98f1584f2ff534bce9a3b9f2eda6a0264e3cd`。QA 从基线 `56968df59256f480e50fffb41aae852c06a87f3d` 执行 git archive，在独立副本应用[交接补丁](evidence/r1-candidate/ARCH-ENERGY-007-r1.patch)，逐项核对[清单](evidence/r1-candidate/ARCH-ENERGY-007-r1.sha256.tsv)的 16 个前像及后像，全部匹配规格范围。正式树 git apply --check 成功。补丁 SHA-256 为 f8194fa47c84653fa9ee68b46eecd9666caa508215c4dd6a0529924f77621298，清单为 6b4876643011a3388268b492bbc0456255d4c38b7fb79e28ba0450ecb355d2a5。正式树尚未应用该补丁。

## 命令与观察

- 在候选 backend 目录以仓库 Python venv、示例环境、PYTHONPATH=.、MYSQL_PORT=1 执行 `python -m pytest -q -p no:cacheprovider -m no_db tests/test_energy_price_api.py tests/test_energy_price_migration.py tests/test_energy_price_service.py tests/test_core_migration_baseline.py`。66 passed，70.64 秒。首次缺少示例配置导致设置校验失败，补齐后通过。
- 在候选目录执行 `node --test frontend-js/tests/module-registry/price-page.test.mjs`。首次未链接已安装依赖，补齐只读依赖路径后 9 passed。
- MySQL 8.4.6 专属实例 127.0.0.1:61503，UUID fed0e57b-e971-11f1-8524-c6466d75e652，fixture 验证 UUID 并新建随机 schema。独立运行 `python -m pytest -q -p no:cacheprovider --basetemp=../dbtmp tests_mysql/test_energy_pricing_mysql.py -k nullable_unit --tb=short`，1 passed、4 deselected，25.27 秒。
- AC01 有数据前驱升级通过。原非空串与两个空格保留，零字节串归一为 SQL NULL；列类型、字符集和排序规则、默认值、注释均保留。协调者在本轮 QA 夹具创建零表 energy007qa_ui，以 alembic -x obs_r10_writers_quiesced=yes upgrade head 升级成功，QA 独立 SQL 查询 head 为 32ab7e787d26。
- AC02 聚焦 ASGI 创建输入覆盖省略、null、空串、空白及带外部空格的非空串；断言 ORM 写入对象。真实 MySQL 对有价项目清空及禁止回填通过。QA 在临时 extra_test.py 对同一真实路由补充五组 POST，并逐行 SELECT 对账。前四组响应均为空串、数据库均为 SQL NULL，第五组响应与数据库均为 CNY/L。命令同 MySQL 用例，指定 -c pyproject.toml、../extra_test.py 和独立 basetemp；1 passed，4 deselected，26.33 秒。
- AC03 聚焦用例包含发布 OpenAPI 与运行时比对；真实 ASGI/MySQL 实测工业用水 PATCH 和 items、current、hours columns 均返回空字符串。
- AC04 通过，浏览器操作与数据库对账见下。
- AC05 真实接口清空前后逐字段对比价格头和明细，并与同项目新增录价并发执行。两请求成功，最终单位为空且价格记录保留。
- AC06 触发器在 DDL 后阻断归一化，确认前驱 revision 和已可空列，再移除触发器重跑。降级后原列属性恢复，SQL NULL 变为空串，降级前后价格事实全量匹配。
- AC07 QA 执行 pnpm --config.verify-deps-before-run=ignore run build --outDir ../qa-dist --emptyOutDir，首次缺少角色页面访问配置，按示例为 supervisor、operator 均设置 [] 后构建成功（6.36 秒，仅有包体积提示）。独立解析 backend/app/energy 与 contracts/published/http-api/energy-pricing-v1 四份 README 的 Markdown 相对链接，全部目标存在。正式树仍为前像，候选可恢复；上述候选 qa_passed。Human Owner 最终验收及实际采用待另行确认。

协调者按 QA 请求在本轮独立夹具执行浏览器操作。Chrome 从隔离预览 61881 登录，配置管理中已有价工业用水一次保存双语名称与空单位。重开后单位为空；改写名称后点击遮罩 (16,16) 关闭，原名称保留。1440×900 和 1024×768 各测浅、深主题，标题页脚可达，正文 overflow:auto，无横向溢出。中英文现价卡、录价字段、历史列和详情各显示指定名称，单位只出现一次，电价保留原单位。QA 另查隔离 API 日志确认 login 与 PATCH 200；utf8mb4 查库确认「工业用水（元/m³）」和「Industrial Water (CNY/m³)」、unit IS NULL、原价 2.5432、原小时及明细备注 QA hour note / QA item note、admin、记录时间 2026-11-24 12:05:00 均保留。

协调者已关闭独立浏览器、API 61880 和预览 61881。QA 已停止并回收专属 MySQL 容器 energy007qa-iylje2。独立 QA 临时源码及构建产物 /private/tmp/energy007qa.IyljE2 已回收；交接候选和正式 evidence 留供 Human Owner 核对。未触达真实库及现有服务。

## Human Owner 最终验收

2026-11-26（Asia/Shanghai），Human Owner 在隔离手测入口 `127.0.0.1:50780` 确认 ARCH-ENERGY-007 r1 效果符合要求。手测使用新建隔离库和已有价格的工业用水样例。Human Owner 原话为「可以，就是这个效果。验收，合并。」

本次验收对应独立验证结论 `qa_passed` 的候选补丁，SHA-256 为 `f8194fa47c84653fa9ee68b46eecd9666caa508215c4dd6a0529924f77621298`。当前状态为 `owner_accepted`。记录时正式工作树仍为前像，`git apply --check` 通过。正式 8000、5190 服务从该工作树热加载，协调者需安排已获批准的源码合并时点；3307 真实库迁移与正式服务切换仍须另行批准。

## 2026-11-27 本机 dev 采用复核

当前状态为 `owner_accepted`，本机 dev 已采用 r1。QA 核对[采用记录](tasks.md)和[采用证据](evidence/r1-dev-adoption.json)的 SHA-256，分别为 `ea24329b4b0a13008a4de370040ab98fd1df463c686501ce779922d02cc773ad` 和 `4682ee3e8185ace1c9e73516f681d126ba6e9fbeaa03699800e703ee32af3c37`。

- 正式源码位于本地 main 工作树。QA 用 Python hashlib 按交接清单逐一比对 16 个文件，全部匹配后像；git apply --reverse --check 退出 0。此次采用未创建提交。
- QA 对备份文件重新计算 SHA-256，得到 `e1b866528b83ab6df5de64e5824c34fd5444b9fe219162176eea78a9143f6eb0`。文件长 2,035,442 字节，权限 0600。采用记录覆盖 71 张表、2,506 行和 3 个触发器。恢复演练未执行。
- QA 复核采用证据中的数据库前后快照。同一 3307 端点、schema 和服务器 UUID 摘要下，MySQL 8.4.6 从 6d2e8c4a1b70 升至 32ab7e787d26，unit 由 NOT NULL 改为可空。采用方对账显示小时头和价格明细各 1 行，金额、备注与时间保留；4 个项目的其他字段一致，此次归一空串 0 条。此次 QA 未重复查询业务库。
- API 于上海时间 08:14:57 恢复。QA 用 lsof 实查 8000 的监听 PID 为 22053、22057，5190 为 98598，与采用证据一致。协调者在 5190 浏览器观察到配置列表 4 项、现价卡 4 张、最近历史 1 条；工业用水现价 3.6，价格详情一致。项目配置、现价、小时历史三项经身份认证的 GET 均返回 200，业务写入 0。

本次复核无临时资源。采用过程中产生的资源由协调者收尾。
