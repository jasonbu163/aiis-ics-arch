# ARCH-PLC-004 r2 C2 · AC05 开发自检

在仓根设置以下目录，使用正式 DAA 工程的锁文件。所有原始日志、合成 profile 和隔离基线均在当前任务目录内。独立复核时将 dev/c2core 和 dev/daa-target 换为独立目录。

```sh
export CARGO_TARGET_DIR="$PWD/.local/ARCH-PLC-004/r2/dev/daa-target"
export TMPDIR="$PWD/.local/ARCH-PLC-004/r2/dev/c2core"
mkdir -p "$TMPDIR"
cd automation-world/data-acquisition-agent/src-tauri
cargo test --locked --offline --lib -- full_db_tests domain::sample_upload local_scheduler::strict_deadline --nocapture
cargo test --locked --offline --lib full_db_tests::quota -- --ignored --nocapture
```

合成读镜像由 [full_db_tests.rs](../../../../../../automation-world/data-acquisition-agent/src-tauri/src/infrastructure/local_store/full_db_tests.rs) 构造。original 按 synthetic778.tsv 的类型、偏移和位，pressure 按 C0 的 34 BOOL、481 INT、251 REAL、12 STRING[254]，compact 用连续 INT。保留每点 UUID、原布局及长度。INT 用负序号，REAL 用序号加 0.25，BOOL 交替，字符串填满 0x01 以覆盖六字节转义。另有包含负零、精细小数的 precision。实际调用 runtime 4 准入、配置激活、分段、Transport 替身、解码、完整轮 SQLite 事务、重开、派发选择、标记在途与模拟回执。对照预先构造的 ID → 值，逐点取出后剩余集合为空。真 worker 回环另见队列证据。

| 布局 | 点 | 段 | 冻结 UTF-8 字节 | 90 ms/段 | 100 ms/段 | 140 ms/段 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| original | 778 | 33 | 150971 | 3119.773 | 3451.051 | 4773.053 |
| pressure | 778 | 27 | 153991 | 2553.693 | 2829.819 | 3907.865 |
| compact | 1024 | 11 | 177364 | 1043.065 | 1150.392 | 1587.355 |

后三列为一次模拟采集整轮实测毫秒，含调度与解码，不含保存和发送。九轮全部 good，最大 4773.053 ms。40 个不相邻段各 140 ms 时实测 5049.290 ms，6 个超时点留空，已获得的独立正常点保留。替身允许末段返回晚于截止点，截止后的结果丢弃。单调时间 5000 ms 前 1 ns、等于及后 1 ns 分别允许、拒绝、拒绝。缺少跨段片段保留 bad_read，坏头留 bad_decode、bad_string_length，实际冻结为 bad、null、原原因，另外 777 点 good。不能外推现场性能。

- 旧模式 32 段通过、33 段拒绝，显式新版 40 段通过、41 段拒绝。200/201 B 分别为 1/2 段，6400/6401 B 分别为准入/拒绝。最初把 original 和 compact 放入同组，触发 read_budget，保留为负例。正例 original + 128 INT 共 35 段，两份请求分别为 150971 和 22332 B，逐 DB 确认。交换 DB 归属被拒，第二个 INSERT 注入失败后整轮无行。
- 旧本地保守估算每 DB 从 8192 B 起，每点含两份真实 JSON 定义、1024 B 余量和最长字符串转义。组上限含清单及读段，实际提交复核清单和所有 payload 总长。100 B 长名 1021 通过本地 2 MiB，1022 超限。新正文独立预留 2048 B（六个至多 128 B 的受限标识、序号及固定外壳），每点按真实序列化 ID、名称及类型加 144 B 键、质量、带偏移时间和标点，再加值与错误原因互斥上限。非字符串留 770 B 覆盖全转义的 128 B 原因及最长数值，字符串留 1526 B。两组长名均超过保守的 1 MiB 请求预算，触发 encoding_budget。测试用同一组相同定义关闭新版估算，单独核对本地预算的错误码。初版只按采集器当前固定错误码估算，复查合法原因后已修正。实际正文再次计字节。旧无字段配置重编码不增加键，未知版本和旧运行时显式新版均拒绝。
- 专项 16 通过，另一个容量测试单独跑。版本化错误响应覆盖 403、409、410、413、415、422 和两类 503，错版按无效响应处理。精度、原值、舍入和时间沿用并回归现有域测试。C0 文件未改、未重跑。

## 专属 SQLite 容量

400 MiB 配额、100 ms 配置周期。循环直接提交并选择新样本冻结，不等待定时器，不进行网络调用。首个拒绝按一开始计数，停采后确认重开时 pending 和冻结正文总长不变，原配额仍阻断，用 1 GiB 在相同实测用量上重新检查恢复条件通过。没有改写实际环境配额。

```text
original period=100ms elapsed=10.910552541s initial=966656 end=14336000 delta=13369344 journal=0 config=1122304 logs=0 frozen=3019431 reserve=364236120 first_block=22 pending=21
pressure period=100ms elapsed=10.964259125s initial=966656 end=14462976 delta=13496320 journal=0 config=1122304 logs=0 frozen=3079831 reserve=364490320 first_block=22 pending=21
compact period=100ms elapsed=10.990140833s initial=1187840 end=14573568 delta=13385728 journal=0 config=1462272 logs=0 frozen=2837831 reserve=364711720 first_block=18 pending=17
```

长度和预留单位为 B，journal=0 取自事务结束后，预留按页数和 SQLite 扇区另计写前镜像。初始与最终 main 按运行库文件长度加辅助文件分配量，配置库、日志独立计数。四个最大 4 MiB 轮次各放大 16 倍，另留维护和确认各 32 MiB。队列单条投递门槛另见 [AC06](../queue/README.md)。本轮实测用时包含逐轮冻结和读取用量，不是持续高频留存承诺。专项单独执行 1 通过、退出 0。

## 其他回归及限制

- 首次 `cargo test --locked --offline --lib -- --test-threads=4` 在沙箱内 TMPDIR 含 ../，203 通过、45 失败、5 ignored，退出 101。出现路径检查、子进程、锁和回环监听限制。
- 改用上方绝对 TMPDIR，允许合成回环、子进程，`cargo test --locked --offline --lib -- --test-threads=1 --skip profile_contract_tests --skip time_contract_tests` 为 205 通过、2 失败、6 ignored，42 过滤，退出 101。两组历史模块依赖 /private/tmp/daa-008-* 等专属路径，未改其守卫或写入外部目录。该轮在补充清单成员拒绝测试及最终估算前运行，最终专项为上方 16 + 1 项。
- 基线 `git archive HEAD automation-world/data-acquisition-agent/src-tauri automation-world/data-acquisition-agent/tests/fixtures automation-world/shared/tia-import-core contracts` 解包到任务 c2core/base。第一次编译缺少原树被忽略的 flat.db、nested.db、invalid.db，退出 101，仅补入原有这三份合成 TIA 文本夹具。用 `cargo test --locked --offline --lib` 分别过滤 admission_limits_are_checked_at_exact_boundary 及 migration_empty_retry_cas_capacity_lock_and_private_protection，基线同样各退出 101。前者期望 499 ms 无效但既有最短周期 100 ms，后者在 yaml_migration_tests.rs:358 返回 profile_locked。保留这两项历史差异。
