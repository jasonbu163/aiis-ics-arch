Task ID: ARCH-ENERGY-008
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Handoff: Human Owner 已最终验收。

# 采样任务用量独立验证

2026-11-27（上海时间），Verification 在独立上下文中验证 [批准规格](spec.md) 与 [Development 交接](tasks.md)。结论适用于可恢复的隔离候选。正式工作树的 25 项在验证时全部匹配前像，正式环境采用待协调。最终验收由 Human Owner 决定。

## 对象及环境

- 批准记录所在 spec SHA-256 为 `ec70143f6e3211fd912c03753944bb3a456278cbd5dbbd45d54b28d1f2c18d05`，handoff SHA-256 为 `d4b5f4c126478862e1d4e83c1a833fb08a5acdfc25fb8778d82cf51aba7b1e7e`。
- 从独立基线 `7542680b01d17dcbc4f2737411206c1f484c7a28` 用 `git archive` 导出两份，再向其中一份 `git apply`。补丁 SHA-256 为 `3dbf0dff90e1475498fe34b1b23c2426a2230e747006d0eebb86b7e161dad8e8`。对照 SHA-256 为 `a4d78d5ed1040dc54f5e00561e67f562319d5f8300909bfb0868b5afda8983d5` 的清单，25/25 前像和 25/25 后像匹配，含新增文件原先不存在的检查。审阅涉及的四个原回归文件，分别为唯一 head 及前驱断言、公开路径集合、SQLite 结构夹具及公开鉴权集合，旧行为断言保留。[补丁](evidence/r1-candidate/ARCH-ENERGY-008-r1.patch) · [清单](evidence/r1-candidate/ARCH-ENERGY-008-r1-files.json)
- macOS，使用项目 uv 管理的 backend/.venv，PYTHONPATH 与工作目录均指向被测副本，配置从公开 .env.example 生成。独占 MySQL 8.4.6 实例只绑定 127.0.0.1:61569，服务 UUID 为 `6ce65e61-ea11-11f1-86f9-4e676abda729`，会话时区 +08:00，READ COMMITTED。OBS010 指纹和各迁移守卫均绑定该实例及各自合成库。真实服务、共享库和设备均未参与。
- 正常入口由同一项目解释器执行旧版与候选版的 `run.py`，实际 Uvicorn + 回环 TCP + MySQL。旧版 62213、候选版 62237、回退旧版 62246，后续恢复与只读复核另用动态端口。聚焦路由矩阵另以 FastAPI ASGI 实际分派和独占 MySQL 执行。

## 验收结果

| 标准 | 独立观察 |
| --- | --- |
| AC01 | 旧版对空库执行全链到真实前驱 32ab7e787d26，以旧版登记及 Bearer HTTP 写入共 3 行样本、2 行回执。候选执行实际 Alembic 到 b5a134be681f，全量比较两表原列逐行相等，新归属全为 SQL NULL。按 ID 排序、对原列查询结果 repr 作 SHA-256，样本为 c6960de4b65edd58745ebf0b0cb86de9f3a45338f8ac08c2bbecc03dc319b301，回执为 057adefe2b72969e0c09068277269786cbf23d7511dd68a2936b1488e1d8f755。原索引与 fk_energy_sample_receipt 存在，任务筛选的 EXPLAIN 选用 ix_energy_sample_task_meter_time。另一空库从零全链到候选 head 成功。MySQL 用例另覆盖无关后继，原 profile 继续可读。 |
| AC02 | 实际 HTTP 的单表、双表写入可用，旧 Bearer 成功重放。ASGI/MySQL 检查同一包的每个表／组共享任务号，独立于计划表，含前导零、乱序、非法类型／过长与显式 null。旧读历史在升级前后完整 JSON 相同。新样本的历史 GET 按时间返回 1010、1000，latest GET 返回 1010，二者记录均无 taskNo。旧鉴权、分页及公开响应快照在聚焦回归通过。 |
| AC03 | 真实旧版生成持久回执后升级，原包、显式 null 的完整回包均与原回执相等；同一事件新增标签返回 409。新包等价重放、改／删标签冲突、并发一回执、第二条写失败全包回滚以及提交确认丢失的 503 后重试均由 MySQL 路由测试通过。 |
| AC04 | 网络 GET 返回 amount=10、latest=1010，对应 11:01 与 11:03（+08:00）。聚焦矩阵验证真零、单时刻、同刻一致／冲突、回拨、质量、缺值、连续性及间隔。MySQL 事实 SELECT 前提交无归属样本，仅执行目标身份 SELECT 加一条含配置与归属边界的 CTE/UNION 事实语句，结果 task_boundary、latest=1010；同一场景无单位返回 unit_unknown，其他组独立。 |
| AC05 | 区间单段 2.5、相接增量、缺口、重叠、缺指标及端点、外部区间相交／仅相接均通过。瞬时值网络回包 amount=null、latest=0。数值超限只使对应指标未知。同名指标按表计／组及单位分别返回，见实际 HTTP 复核。 |
| AC06 | 旧版与候选 OpenAPI、发布文件及合成向量按聚焦用例核对候选对应操作；新 GET 属于 Energy、security=[]。免鉴权与附无效头结果一致，中文百分号编码、大小写、点号、空结果、422、关闭／错配／实际表不可用的 503 均通过。实际 HTTP 使用三个筛选键按 SMA 指针读取数字、0、null 及带 +08:00 的采集时间，未命中返回空数组。对比读前后样本、配置、回执各表全部列，结果一致。Uvicorn 对正常及非法 taskNo 均只记录路径和 200／422；旧 history 与 latest 的访问日志仍保留其原查询参数。 |
| AC07 | MySQL 实测仅新列存在时补齐索引、重复升级、全空归属降级和错误 UUID 拒绝。带归属的样本拒绝结构降级，原行保留。通过 run.py 将应用回退为旧源码，保留新结构，原历史与旧登记包仍能读取／重放；再启用候选，原带归属回执和记录 ID 一致。60 个文档本地链接可解析，新用量锚点及源码索引存在。 |

## 主要验证命令及限制

在相应副本 backend 下执行，以下 python 为正式项目虚拟环境解释器。合成库环境变量省略口令。

```sh
python -m pytest -q --tb=short -m no_db -k 'not test_openapi_contains_only_public_core_operation_tags and not test_openapi_excludes_disabled_hr_routes_and_c2_stays_clean' tests/test_energy_task_usage.py tests/test_energy_public_reads.py tests/test_energy_registered_ingest.py tests/test_equipment_observation_r10_flow.py tests/test_energy_price_migration.py tests/test_openapi_router_tags.py tests/test_core_migration_baseline.py
python -m pytest --noconftest -q --tb=short tests_mysql/test_energy_task_usage_mysql.py tests_mysql/test_energy_registered_ingest_mysql.py tests_mysql/test_energy_public_reads_mysql.py
python -m alembic -x obs_r10_writers_quiesced=yes upgrade head
python run.py
```

前两条分别为 71 passed、2 deselected、1 条既有 SQLite datetime adapter 弃用提示，及 4 passed，退出均为 0。空库及有历史的 Alembic、正常入口和回退脚本退出 0。首次收集因隔离副本缺设置失败；初次候选 HTTP 因 QA 将合成 profile 放在候选目录内而返回 503。将合成设置和规范化的仓库外 profile 配好后以新的合成库完整重跑。

另对基线、候选分别运行上述两条 deselected 宽范围用例。两版的 Core 总标签集合断言均失败；归档缺 Git 历史时 C2 无法读取历史 ref，指定正式只读 GIT_DIR 后两版均报告缺 ARCH_ACQ002_HISTORICAL_BACKEND。两者不计入已通过数量。已验证的容量与时序为合成场景，正式数据量的索引 DDL 时间及查询耗时待目标窗口评估。正式业务源码、真实库迁移、服务切换及发送方采用待另行协调。

## 资源收尾与交接

QA 启动的 Uvicorn 及重载进程全部退出；专属容器 energy008-qa-yinllxze 已 stop 并随 --rm 回收，合成库随容器移除。已回收 QA 重放树、基线副本、临时配置、仓库外合成 profile、pytest 临时目录与运行日志。Development 候选 `/private/tmp/arch-energy-008-r1.Z7RTbbYj/candidate` 及任务目录中的补丁和摘要清单仍由协调者保管，供正式整合与前后像核对。候选 QA 通过，交 Human Owner 最终验收；正式采用窗口及真实环境使用条件仍待确认。

## Human Owner 最终验收（2026-12-02，Asia/Shanghai）

Human Owner 对所选五项已通过 QA 的任务明确回复「这几个验收。」其中包括 ARCH-ENERGY-008 r1。Verification 据此登记为 `owner_accepted`。

上文独立 QA 核对了采样任务归属、用量计算及回归。随后本机 dev 采用记录确认正式工作树 25 个文件后像一致，并记录了只读回归结果。[本机 dev 采用记录](evidence/r1-dev-adoption.json)
