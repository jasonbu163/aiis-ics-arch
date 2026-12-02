Task ID: ARCH-ENERGY-006
Revision: r1
Status: owner_accepted
Owner Role: Verification
Allowed Writers: Verification
Handoff: Human Owner 已最终验收。

# 旧三价退役与动态单价重建 · 独立验证

2026-11-26，Verification 从新上下文读取当前线程的原始 userMessage，核对精确批准「批准 ARCH-ENERGY-006 r1，按 STD 启动 Development。真实库迁移和删除另行批准。」以下结论适用于可重建候选。

## 候选与环境

| 对象 | 独立核对的 SHA |
| --- | --- |
| 正式 Git 基线 | `f0c5e396b01fb109b2c0d84f3d00ebd201eede34` |
| [规格](spec.md) | `af7b410bd5313a940576023123343fa010473fb66fa33ffa9a3ff506c9ee9383` |
| [Development 交接](tasks.md) | `699a76e32b0f896a8759ccf2864444987cc240245b980442dde48669da4665e7` |
| [候选补丁](evidence/r1-candidate/ARCH-ENERGY-006-r1.patch) | `7dbf868555c3738f46f8d75d736b3b1ce69e687df5b049a3290d2ae2f9840e79` |
| [前后像清单](evidence/r1-candidate/ARCH-ENERGY-006-r1.sha256.tsv) | `8a697a13b8186bd07279e45dffdcae806f2decffb9dfe9c73510ef1874a51043` |

使用 `git archive HEAD` 新建临时树，实际执行 `git apply`，对全部 32 条逐一以 Git blob 和落地文件校验 SHA-256，含新增及删除。正式树只读运行 `git apply --check --whitespace=error-all` 退出 0。历史 migration 未改。仅本 checklist 写入正式仓库。

macOS，项目 uv 环境，pnpm，Chrome 1440 × 900。独立 MySQL 8.4.6 tmpfs 容器标签 `ARCH-ENERGY-006-r1-qa-pKsRiG`，回环端口 52894，UUID `6535b0a2-e937-11f1-bbfc-4eb58f263855`。QA API 53309、Vite 53310。按候选入口启动并使用专属 schema、合成账号与仓外 observation profile。首次空库在历史迁移时区检查处被拒绝，设置专用容器为 +08:00 后另建空库，从根重跑成功。浏览器夹具先修正测试密码长度，再按规则外置 profile 并统一合成表计显示名，未修改候选。

## 逐项实测

| 条目 | 独立结果 |
| --- | --- |
| AC01 | 空库运行 `uv run --offline --no-sync alembic -x obs_r10_writers_quiesced=yes upgrade head`。另从 `af6d8b2c4e90` 准备旧行，升级至 001 及新后继。独立读取 SHOW TABLES/SHOW CREATE TABLE，查得规格所列九表，两旧表均已清退。小时头只余四列，ID 主键、唯一小时键正确。价格为 DECIMAL(10,4)，复合主键与两条外键正确。MySQL 聚焦回归逐行比对通用后继前后的受保护数据。合成前驱模拟第一段 ALTER 已提交，直接重试按预期拒绝；使用绑定 schema、UUID、前驱的恢复确认后到达 `6d2e8c4a1b70`，六个现行价格全部保留。 |
| AC02 | 实际运行 `uv run --offline --no-sync python scripts/energy_price_retirement/main.py` 的 basis、plan、apply，使用两个独立合成库及精确清单 SHA。两条来源生成五个候选，执行删除五项和一个空小时，保留已修改电价 2.4000，结构升级后仍可读。另用真实 MySQL 增加混合小时水价及全新小时，生成清单后修改混合小时水价备注，旧清单被拒且八行仍在；另一个连接持有同名 advisory lock 时执行被拒。重新审阅后删除六项与一个空小时，混合小时总备注 second 和逐项备注 retained edit、新小时总备注 new hour 及逐项备注 new item 均保留。测试另覆盖证据缺失、事务回滚与旧清单重试。 |
| AC03 | 从正常登录及单价页面验证。Bearer 创建工业用水，浏览器核对无价 —、已有电价 0、卡片、录价控件和历史列。页面录入 3.60 后卡片与历史为 3.6，未提交电价、逐项及小时总备注保留。停用后三处隐藏，复启恢复。无日期历史显示最近一条，指定日期与 API 相符；前端测试覆盖清空日期。 |
| AC04 | HTTP 核对旧三路 404，OpenAPI 无旧路径，无 Bearer 的动态读写 401。路由回归覆盖越权 403、业务键、精确价格解析、负值/时间拒绝、分页与上海自然日。同小时不同项目并发后两值同在，同项目竞争保留合法终值，未涉及项目值不变；回写历史的 POST 返回该历史价格，随后 GET 现价仍正确。相邻 vibe-l2-front-end 的 frontend-next-js 和 frontend-next-js-collab 源码可见旧三价使用痕迹；其线上调用目标及迁移情况待采用前确认。 |
| AC05 | 管理员 Bearer 配置来源、表计、累计水量和曲线。未带 Token 的登记 POST 写入上海 10:00 和 10:05 的 good 样本 100.0、102.4，重发第二包返回同一回执。匿名 latest 仅第二笔，历史依次为 102.4、100，实际样本页两行。Chrome 选择曲线组和精确起止，读取实际 ECharts series 为 [100, 102.4]；continuityConfirmed=true、maxGapSeconds=300 时 HTTP 和页面均为 2.4 m³。 |
| AC06 | 对实际监听的 API 用登录 Bearer 请求设备实时卡片和过程曲线，均 HTTP 200。机器 Bearer 对 `POST /api/v1/integration/energy/samples` 写入另一时刻并重试，两次 HTTP 200 且回执相同。真实 MySQL 的 ASGI 回归另覆盖业务数据、未登记/停用来源、权限、设备实时及过程读取和合成无关后继；后继前后相同查询返回一致。32 路径中无采样运行时代码变更，新增价格外键均在价格域内。 |
| AC07 | 重建、专项测试与浏览器结果见上。独立生产构建成功，模块清单通过；按补丁新增行核对 12 处 Markdown 相对链接均存在。完成真实与隔离的采用边界核对。 |

## 命令与对照

- 后端按 [tasks.md](tasks.md) 两条聚焦 pytest 命令，在重建候选的 backend 设置 PYTHONPATH=.，以 uv 离线运行并用专用临时目录。普通用例退出 0，72 passed、2 deselected。MySQL 两个文件的命令退出 0，**5 passed**（97.27 秒）。Development 记载 8 passed。该命令在本轮精确候选上只复现五项，协调者转达 Development 已从原执行轨迹确认，原命令另含 test_energy_public_reads_mysql.py、test_energy_curve_groups_mysql.py、test_energy_meters_mysql.py，各一项，交接抄录时遗漏。QA 本轮未独立重跑这三个文件，以上保留本次核验时的 tasks.md SHA。
- `node --test` 运行 price-page、energy-write-sources、energy-curve-groups、equipment-observation-columns、equipment-observation 五个测试文件，45 passed。前端 `pnpm --config.verify-deps-before-run=ignore run build --outDir ../.git/build --emptyOutDir` 在两个角色授权环境值均为 [] 时成功，Vite 有既有的大块体积提示。
- 对候选和另一份干净正式基线各执行 `node --test tests/module-registry/*.test.mjs`，均 122 通过、2 失败，分别为共享角色路由决策和 Core route identity。两份树各执行 `pytest -q -p no:cacheprovider -m no_db tests/test_business_module_reintegration.py tests/test_openapi_router_tags.py`，均 4 通过、4 失败，分别为冻结 58 表断言、performance sync descriptors、全模块 OpenAPI tags、禁用 HR 与外部 C2。以上命令有失败，未作为全仓通过处理。未执行所有历史 MySQL 用例。

## 移交及资源

正式业务源码尚未整合。Development 报告正式 8000 存在自动重载，现行目标旧列 has_builtin 为非空且无默认值，提前切换代码会破坏旧结构录价。本次未连接正式 3307、8000 或 5190，未核验真实备份、真实可删行、外部部署或现场服务。真实目标的身份和证据、清单哈希、停写、迁移、删除、源码整合及服务切换由协调者另行取得批准；5190 上的用户验收待采用后进行。Human Owner 最终验收待定。

QA 自建容器、tmpfs 合成库、浏览器、外置 profile、两监听与临时工作树 `/private/tmp/aiis-energy006-qa.pKsRiG` 均已回收，三个专用回环端口均无监听。保留 Development 自有 `/private/tmp/aiis-energy006-r1-dev.13dLae`，供协调者整合比对后清理。持久复现资料归本 bundle。

## Human Owner 最终验收（2026-12-02，Asia/Shanghai）

Human Owner 对所选五项已通过 QA 的任务明确回复「这几个验收。」其中包括 ARCH-ENERGY-006 r1。Verification 据此登记为 `owner_accepted`。

上文独立 QA 验证了隔离候选。随后协调者在本机 dev 完成旧三价退役、32 个文件前后像核对及 5190 只读回归，采用窗口的结果见[本机 dev 采用记录](evidence/r1-dev-adoption.json)。
