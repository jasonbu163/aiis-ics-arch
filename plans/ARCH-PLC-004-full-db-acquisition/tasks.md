Task ID: ARCH-PLC-004
Revision: r1
Status: developer_handoff
Owner Role: Development
Handoff: aiis-ics-arch::ARCH-PLC-004 r1 C0 正式工作树与离线测量证据交由 fresh-context Verification 独立复核 AC01–02。
Allowed Writers: Development
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# C0 离线容量测量 · AC01–02

**建议下一版只评审 40 段、每 DB 1–1024 点且逐项预算通过的方案。** 两组 778 和紧凑 1024 在 100 ms/段、另留 500 ms 时均能表达。旧程序仍拒绝超过 512 点。1024 并非任意合法配置均可激活，时限也没有设备保证。C0 止于测量，C1–C3 另审，D 不动。

## 实施与复算

Development 在正式工作树 HEAD 2dd517de3b112229d1a0bef725c751d5e0e935cf 上执行 [已批准规格](spec.md)，SHA256 7ccc5b43810c8dc68ca6bde1ba066fea6161eb7a5b45e107575a1fd0edf829af。变更仅本文件与 evidence/c0/ 下 [run.py](evidence/c0/run.py)、[probe.py](evidence/c0/probe.py)、[measure.rs](evidence/c0/measure.rs)、[result.json](evidence/c0/result.json)。无提交。主协调另管索引。

Darwin arm64，Python 3.9.6 标准库，Cargo / rustc 1.89.0，已有离线缓存。以下命令在 evidence/c0 执行，全部退出 0。QA 用 `python3 run.py qa` 即可独立生成 stdout，与 result.json 比较。禁用 Python 优化模式以保留断言。

```sh
python3 run.py dev > result.json
python3 run.py dev > ../../../../.local/ARCH-PLC-004/dev/result.json
cmp result.json ../../../../.local/ARCH-PLC-004/dev/result.json
rustfmt --edition 2021 --check measure.rs
git diff --check
shasum -a 256 *
```

两次结果一致，SHA256 6a73602123eae107b0de48b1e0561d32a8871d7af0ca592a9dd6e3c7fb438b0c。各组共用以上版本、环境和命令，cases.input 是有序 DB 数组紧凑 JSON 的 SHA256，每行依次为技术名、类型、偏移、位、值、原因、备注。plans 给出独立预期数量、半开区间 runs、[起点,长度] parts、跨段点零基序号 cross。Python 用字节集合复算，逐段断言等于 Rust 结果。

- 原代码实测。probe.py 从 DAA Cargo.toml 选依赖并复制锁文件，在隔离目录 cargo run --offline --quiet。直接引用原 domain 模块，完整保留 sample_upload.rs，另加私有字节函数调用入口。复用 two_db_fixture 初值，重建唯一 UUID、手工点、匿名来源与同轮清单。调用 validate_for_runtime(4)、segments、encode 和 build_with_identity。issues 为准入错误集合，build 为各 DB 实际组包结果。两个函数各自独立测量，配置拒绝时不会激活或提交。序列化读耗时固定 0，沿用夹具短身份、固定上海毫秒时间，未执行导入、调度或落库。
- 模型。按原 Point、Sample 字段独立生成上传 JSON，所有组包成功项均逐字节比对，含 512。旧拒绝后仅在 Python 计算同形候选，v2/v3 等长。IPC、PW、队列、时延与 fit40/48 均为估算，未调用服务。

## AC01 · 点数与读取

| 组 | 实际段/有效 B | runtime4 预算错误 | v2 组包 | 模型请求 B | 候选 40 / 48 |
|---|---:|---|---|---:|---|
| 0 | 0/0 | 无 | sample_incomplete | 307 | 拒/拒 |
| 1 | 1/2 | 无 | 成功 | 481 | 可/可 |
| 512 | 6/1024 | 无 | 成功 | 89906 | 可/可 |
| 513 | 6/1026 | 点数 | sample_incomplete | 90081 | 可/可 |
| regression 778 | 33/4552 | 点数、读取 | sample_incomplete | 139519 | 可/可 |
| pressure 778 | 27/5043 | 点数 | sample_incomplete | 140020 | 可/可 |
| 1024 | 11/2048 | 点数 | sample_incomplete | 179506 | 可/可 |
| 1025 | 11/2050 | 点数 | sample_incomplete | 179681 | 拒/拒 |

两组均全启用，BOOL 34、INT 481、REAL 251、STRING 12。回归直接消费公开 synthetic778.tsv，末字节 4563，12 个单字节空隙，1 + 10×453 + 13 + 8，字符串宽度 10×256、7、8。压力按位打包 BOOL [0,5)，INT [6,968)，REAL [968,1972)，12×256 字节满串 [1980,5052)，末字节 5051，空隙 1+8。最长段均 200，跨段点分别 10、17，含全部压力长串。multi 加第二 DB 128 INT，同组 35 段 4808 B，两份样本分别判定。普通 INT 取 -32768，REAL -123.25，BOOL true，满串 A。escape 改为 ASCII 0x01，每字节转义占 6 B，压力请求增至 155260。lreal 原构造覆盖正负最大有限值、最小正次正规、负零和 1.0000000000000002，不证明设备解码。

| 边界 | 原门禁实测 | 候选预期 |
|---|---|---|
| s32/33/40/41/48/49，BYTE 间隔一字节 | 仅 32 通过读取 | 40 档至 40，48 档至 48，另核时间 |
| b200/201 | 1 段 / 2 段 | 保持 200+1 |
| b6400/6401 | 32 段通过 / 33 段拒绝 | 两档仍拒 6401 |
| 524287/524288/524289 B | 可/可/拒 | 可/可/可 |
| 1048575/1048576/1048577 B | 拒/拒/拒 | 可/可/拒 |

正文表只比较 check_body_size 与候选字节门禁。body 记录逐份摘要，使用 512 或 1024 个唯一点、100 UTF-8 字节名称（33 个测加 A）、STRING[254] 内控制字符和 A 精确构造 JSON。此为接口层样本，无法同时满足读取范围，未测 HTTP。DAA 手工技术名仅 ASCII 标识符。wireOnly 分别测最长转义名称、128 字节带引号标识、六位微秒、最大序号、全满转义串或 128 字节转义坏原因，1024 good/bad 请求 2545344/1770176 B，均须拒绝。不得据此把协议极值等同可采集地址。

## AC02 · 容量与时限

| 组 | 配置估算 | 实际样本 | manifest | 实际轮 | 上下文 | IPC 最大 | history | latest 批/回包 | browse | 详情 / next |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 512 | 958378 | 288154 | 21440 | 309594 | 234347 | 421144 | 89601 | 218113/164403 | 38202 | 90051/90361 |
| 回归 | 1472032 | 441167 | 36115 | 477282 | 356478 | 620866 | 139716 | 334994/252852 | 38504 | 139664/139974 |
| 压力 | 1471282 | 441289 | 35169 | 476458 | 356103 | 619938 | 140217 | 335495/253353 | 38168 | 140165/140475 |
| 1024 | 1909674 | 576410 | 42208 | 618618 | 468331 | 767132 | 179201 | 436225/328755 | 38204 | 179652/179962 |

单位 B。估算每 DB 和每组各起算 8192，每点加两倍定义 JSON、1024，字符串再加 1524。实际轮为各样本加 manifest。100 字节技术名时 long1021/1022 分别 2096048/2098094，故此布局上界 1021；1024 估算 2102186 超 5034，实包 672666，估实差 1429520。500 字节备注另测 2933674 对 1088410。沿用 2 MiB/DB、4 MiB/轮双重检查，不按平均值放行。固定这组 INT 定义和时间时，即使每个 -32768 换 null、good 换 bad_timeout、null 原因换 128 字节全六倍转义文本，每点增量低于 780，long 样本小于 1471386 B。此界仅适用固定夹具。其他身份、来源、故障和上下文无统一实证上界，须在激活前按实际定义和最坏转义核算，无法证明时拒绝，不能承诺全域 1024。

IPC 按 runtime.rs 3 MiB 内部预算、首段显示值、每次最多 65536 B 上下文模拟，断言本地上下文全 ASCII。db.ipc 包括重复的原包、清单及二次转义，假定 pending、空 deliveries、无上传详情。实际状态、非 ASCII 切块和 WebView 限额待测。平台用紧凑 UTF-8，历史浮点存文本，latestBatch 为更新行的近似 JSON，沿用响应的字段名及 sourceType，实际 advance_latest 的 14 列无 sourceType，不能视作 SQL 包。latest 重复来源，微秒时间，browse 首 100，详情保留原点，next 含 UUID 目标和事件包装。普通 duplicate 回执 191 B，created 少 2 B。上述四组 next 距 SMA 4 MiB 至少 4014342 B。HTTP 流式 524288、代理、实际授权回包、MySQL 包/锁/事务、吞吐与 SMA 实读尚未验证。

整轮 5000 ms，模拟预留连接与解码合计 500 ms，分段平均必须严格小于 4500/段数。回归、压力分别约 136.364、166.667 ms，100 ms 时总计 3800/3200，140 ms 时 5120 超时/4280 可容。40 段要求低于 112.5，48 段低于 93.75，后者 90 ms 时 4820 ms 可、100 ms 时 5300 ms 超时。恰到 5000 视为超时。slots 仅段数，fit 包含 100 ms 模拟。40 为覆盖目标的最小候选。连接重试、设备与解码实际耗时未知，超时停止推进。

断网模型按 1 GiB 配额、初始主库 16 MiB 已含上下文、无活动 journal、卷余量充足、每秒一轮、未确认零清退（独立高频压力假设，与每段 100 ms 的时延场景分开）。每轮净增假定为轮加各冻结正文的两倍向上取整到 4096 页字节，非物理保证。旧页 P、扇区 S 时预留 P×(4096+8+S)+S，另四轮×4 MiB×16、维护 32 MiB、ACK 32 MiB（含 256 KiB 辅助子预算，模型按未分配）。使用量加预留须严格低于 90%，故反算页上界 floor((floor(0.9Q)−320 MiB−S−1)/(8200+S))。两组 778 各 4453171200 B/h，S=4096/65536 时约 156/14 秒。紧凑 1024 为 5750784000 B/h，121/11 秒。拒绝组的增长仅为假设成本。实际达 80% 告警，90% 停采或预留先阻断，恢复低于 70% 且仍满足预留。配置库含 journal 小于 64 MiB、日志不超 32 MiB，卷剩余大于 512 MiB 加预留、两倍配置占用及 96 MiB，准备上下文另计三倍。无真实断网、磁盘、重启或 ACK 证明。

## Developer handoff

交主协调启动 fresh-context Verification，复跑 AC01–02 并复核正式差异。正式树已整合离线证据，产品、合同、已有测试与依赖未动，未启动服务或访问网络、设备、数据库、客户材料。目标环境仍用旧限额，未发布、部署或迁移。本交接无 QA 或 Owner 结论。

临时资源未回收。仅保留仓库根 .local/ARCH-PLC-004/dev/ 的隔离 crate、锁文件副本、构建缓存与复跑输出供复核，Owner 验收且无复核依赖后由主协调定向清退。
