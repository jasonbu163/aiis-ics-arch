Task ID: ARCH-ENERGY-010
Revision: r2
Status: owner_accepted
Handoff: Human Owner 已于 2026-12-02 最终验收 ARCH-ENERGY-010 r2，本机 dev 手测证据见文末。
Owner Role: Verification
Allowed Writers: Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# r1 独立验证记录（qa_failed）

2026-11-30，上海时间。fresh-context Verification 从正式 HEAD `2fb1e99677df38354d09f095580dedc067a5139a` 归档前驱，并在另一份归档重放交接补丁。用 SHA-256 逐项比较正式工作树与前驱、重放后像与开发候选。清单 21 项全部相符，新增项前像为空。正式树执行 `git apply --check`、候选执行 `git diff --check` 均退出 0。运行源码差异集中在设备观测的路由与写入 OpenAPI 定义，现有批次服务及数据库结构沿用前驱。

| 固定输入 | SHA-256 |
| --- | --- |
| 已批准 spec.md 前 9346 字节 | `e300ffd0d667808b53b23a50f2c7d891f4cff1627184b4826d405cd0576e9105` |
| 含待批准 r2 附录的完整 spec.md | `d379f5428c9c550ba78db2d5f804e6f9c3a6405c9489f7cac6727a98d6513afc` |
| tasks.md 的 developer_handoff | `00cb0c5955a944ebab6840c5ed277476f3baabf9e9e2d432e98bdc4bd09828fa` |
| ARCH-ENERGY-010-r1.patch | `45c7fd822e79b22cdfb1e0ec651b6a28c90d8dc74ca8dc648e6da1cc4d04f52a` |
| ARCH-ENERGY-010-r1-files.json | `4869ff69d99505d5988666663204ca937c381365c8cb829ab050355a8b1cdb44` |

## 验收证据

| 项目 | 独立观察 |
| --- | --- |
| AC01 通过 | 实际注册仅原路径 POST。标签 Energy，security 为空数组。运行时及发布 OpenAPI 的请求、200 回执均与现行 JSON 向量一致。回环组优先写入 200，旧 /v2 返回 404。 |
| AC02 通过 | 用冻结前驱的路由与请求定义创建两批，两个回执及 14 条样本。候选重放两种入口的既有记录，整份响应含有序 recordId 完全一致。改读数、改任务号各返回 409。保存表全列前后像相同，涵盖回执 ID、摘要、合同及结果版本。 |
| AC03 通过 | 在新时刻发送表计优先正文，得到 422 metric_scope，存量未变。聚焦测试覆盖来源权限、禁用、组合、格式、区间和整包回滚。回环并发等价请求只新增一条回执、七条样本。 |
| AC04 通过 | 来源管理、机器 Bearer、最新、历史及任务用量的聚焦验证通过。在两个归档各用 create_app(testing=True).openapi() 比较，除两个登记路径以外的 129 条路径及 operation 完全一致。另有两份既有测试的造数问题单列如下。 |
| AC05 通过 | 同一合成库上，两个随机回环 Uvicorn 监听分别装配前驱与候选登记路由。候选新包经前驱两种请求及候选原路径重放，三次响应相同，3 条回执、21 条样本全列一致。再次候选新写达到 4 条回执、28 条样本。此项覆盖路由级应用回退，使用相同的批次服务及测试数据库依赖。 |
| AC06 | 无 DB 聚焦 46 passed、2 deselected（18.38 s），四个 MySQL 文件 7 passed（106.13 s），包含上述回环用例。修改的双语 README 本地链接均可解析，JSON 可读，历史两版 JSON OpenAPI 和示例逐字节一致。可恢复的补丁及清单已验证。额外回归与总判定见下。 |

## 命令与环境

在 macOS 的 QA 归档下从仓库 .env.example 准备合成配置，使用正式仓库的锁定 backend/.venv。专属 mysql:8.4.6 以 tmpfs 存储，随机映射 127.0.0.1:51733，核对 UUID 为 9d9e9869-ec6f-11f1-aaf4-d21823afeb80，READ-COMMITTED，+08:00。测试夹具按随机库名建库与删除。使用 OBS010_TEST_PORT、UUID、PASSWORD、ACK 四个同前缀变量以及 ENERGY010_TEST_PREDECESSOR 指向前驱 backend。命令中 P 是下列 uv pytest 命令数组，执行位置为对应归档 backend。未使用正式 .env。

```zsh
export UV_PROJECT_ENVIRONMENT=/Users/jason/Desktop/DreamCode/aiis-ics-arch/backend/.venv
export PYTHONPATH=$PWD PYTHONDONTWRITEBYTECODE=1 MYSQL_PORT=51733
P=(uv --no-cache run --offline --no-sync python -m pytest)
$P -q -m no_db tests/test_energy_{registered_ingest,sampling_groups,task_usage,public_reads,meters,curve_groups}.py tests/test_openapi_router_tags.py -k 'not contains_only and not excludes_disabled'
$P -q --tb=short tests_mysql/test_energy_{registered_ingest,sampling_groups,task_usage,public_reads}_mysql.py
$P -q --tb=short tests_mysql/test_energy_{meters,curve_groups}_mysql.py
$P -q --tb=short tests/test_openapi_router_tags.py -k 'contains_only or excludes_disabled'
```

前两条退出 0。最后一条在前驱和候选均退出 1。两侧同样缺少全局标签 Quality - Defects，归档运行 C2 生成器时同样缺少 Git 对象。用只读正式 GIT_DIR、归档 GIT_WORK_TREE 再执行 `$P -q --tb=short tests/test_openapi_router_tags.py -k excludes_disabled`，两侧同样缺少 ARCH_ACQ002_HISTORICAL_BACKEND，退出 1。这两项未计入聚焦通过数。

## 判定及交接

AC01–AC05 通过。AC06 的聚焦工程检查通过，额外既有 MySQL 回归有两个候选新增失败，因此本次交付的整体 QA 判定为 qa_failed。相同命令、镜像和配置，分别使用独立合成库，前驱 2 passed（47.00 s，退出 0），候选 2 failed（39.57 s，退出 1）。

- test_energy_meters_mysql.py:134，test_meter_migration_permissions_and_atomic_updates 在组优先 batch() 中以表计作为第一层追加一项，得到 422 equipment_observation.metric_scope，断言预期 200。
- test_energy_curve_groups_mysql.py:155，test_curve_migration_guarded_successor_and_http 向原路径发送固定的表计优先包，得到相同的 422，预期 200。

两项均在造数处停止，其后的业务断言本轮未被这两个用例执行。候选按批准合同拒绝旧正文；上述差异证明测试输入需随合同更新。第三条公有读 MySQL 用例通过。提交 Human Owner 决定是否批准 spec.md 的 r2 两文件增量。获批后由 Development 更新两份测试造数，重跑表计、曲线及公有读用例，重新交 fresh-context Verification。正式工作树当前保持冻结前像，真实服务和发送方仍待独立采用窗口。Human Owner 最终验收待后续验证。

## 资源收尾

专用容器 arch-energy-010-qa-zyekrc 已停止并自动删除，按名查询无结果。其 tmpfs 数据、合成库与凭据随容器失效，测试监听已结束。QA 归档、合成配置、日志及本轮 pytest 临时目录已回收。保留 Development 的 /private/tmp/arch-energy-010-r1.qZCw5l/candidate、同目录补丁及逐文件清单，供增量复验与正式整合比对，待整合并固化证据后回收。

## r2 独立验证记录（qa_passed）

2026-11-30（上海时间）。本轮以正式 HEAD `2fb1e99677df38354d09f095580dedc067a5139a` 新建 QA 归档，在归档内重放完整补丁。核对本轮输入的 SHA-256 如下。

| 输入 | SHA-256 |
| --- | --- |
| 批准的 spec.md | `87312cb1f05f66dd5a3d98ce28e9b29d090afab9f7320bf4de23cdecc1c19513` |
| developer_handoff 的 tasks.md | `4a8ed7f45e609866a5ca70158e5b73368815ddc39e9b4b9fcd41133cdbdc6962` |
| r2 补丁 | `c7e5d14b66ca8c9706a272668b686c6d5795b6db567cc389642cc7d70960de9d` |
| r2 前后像清单 | `cf9a881ab00887c25115d7fb1cdbc3defb433d2f203442caa6885a2e5b4ba525` |

正式树和 QA 归档的 `git apply --check --whitespace=error` 均退出 0。用 `git apply --numstat` 核对补丁路径集合，逐项比较正式前像、QA 重放后像、Development 候选与清单，23 项全部匹配。r1 清单摘要与上文一致，21 个文件的 r1/r2 清单条目以及候选后像完全相同，覆盖运行源码和合同。对其余两份 MySQL 测试执行 `diff -U0`，表计第 132 行和曲线第 153 行各修改一条合成赋值，既有断言完整保留。首次辅助检查误计入 diff 文件头，修正行数计数后，全量摘要与两项单行差异检查退出 0。

AC01–AC05 沿用上文 r1 的独立验证。AC06 聚焦复验使用 macOS arm64、仓库锁定的 backend/.venv、归档 .env.example 合成配置、独占 tmpfs MySQL 8.4.6，实际地址 127.0.0.1:65390、READ-COMMITTED、+08:00、服务器 UUID `742202e0-ec83-11f1-9326-524183399b79`。在 QA 归档 backend 下执行：

```zsh
uv --no-cache run --offline --no-sync python -m pytest -q --tb=short --basetemp=../pytest-tmp \
  tests_mysql/test_energy_meters_mysql.py::test_meter_migration_permissions_and_atomic_updates \
  tests_mysql/test_energy_curve_groups_mysql.py::test_curve_migration_guarded_successor_and_http \
  tests_mysql/test_energy_public_reads_mysql.py::test_public_reads_on_mysql_and_loopback_http
```

表计、曲线、公有读取依次通过。三项合并执行，pytest 退出 0，3 passed in 63.71s。r1 的两处 422 造数失败在 r2 已关闭。AC06 通过，r2 判定 `qa_passed`，提交 Human Owner 最终验收。正式工作树在 QA 核验时仍为前像，本机 dev 实际整合及读回由协调者记录。

已回收 QA 容器 `energy010-r2-qa-kdnc9t`，按名查询为空。tmpfs 合成库及凭据已失效。已删除本轮归档 `/private/tmp/energy010-r2-qa.KdNc9T`，包括合成配置及 pytest 临时目录。Development 的 `/private/tmp/arch-energy-010-r1.qZCw5l` 和 `/private/tmp/arch-energy-010-r2.MRtUxn` 继续保留，供协调者整合并固化证据后回收。

## Human Owner 最终验收

2026-12-02（Asia/Shanghai），Human Owner 在本机 dev 完成手测后明确回复：

> 验收 ARCH-ENERGY-010 r2

本机 dev 已于 2026-11-30 采用 r2，整合记录见 [tasks.md](tasks.md)。Human Owner 在端口 `8000` 的 Swagger 向原路径 `POST /api/v1/integration/energy/registered-samples` 重放已核对摘要的组优先旧报文。2026-12-02 09:25:09+08:00 返回 HTTP 200 和原 `receiptId=268`。`meter-01`、`meter-02`、`meter-03` 的 `recordId` 依次为 `54`、`55`、`56`。

协调者核对了完整 Swagger 响应，并通过公开 GET 只读复核 2026-11-30 09:37（上海时间）的 `electricity` 历史，三只表计各有一条记录。Human Owner 据此完成本机 dev 范围的最终验收，状态为 `owner_accepted`。本次由 Verification 登记既有决定，无临时资源。
