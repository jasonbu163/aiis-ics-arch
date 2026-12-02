Task ID: DAA-021
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Handoff: owner_accepted，Human Owner 已最终验收 DAA-021 r1
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# DAA-021 r1 独立验证

2026-12-02，macOS 15.8.3 (24H241) arm64，rustc / cargo 1.89.0。独立 Verification 在 Development 交接后的 fresh context 对正式工作树运行验证。基线 HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。结论覆盖已封存资料的合成冷重开、拒绝与恢复边界以及既有两步结构兼容。无实施失败或验收阻塞。[获批规格](spec.md) · [精确交接](tasks.md)

## 候选和入口

实施前与候选的 SHA-256 清单分别为 `6445bdd02ee7ec70dd72bd30a9ee2ca6173ed982018ea7eb1d6fce446fd87a97` 和 `16916bf49650f921685fbed31416d31dbe4e65022b0982d26a144bc59592a8d9`。在仓库根运行 `python3 -B "$T/snapshot.py" diff "$T/before.json"` 和 `python3 -B "$T/snapshot.py" verify "$T/candidate.json"`。清单覆盖 DAA 和两个共享模块的 532 个路径，排除任务 bundle 和四个协调索引。与实施前仅差两份 profile_contract Rust 文件及存储 README 中英文两份，与候选零差异。`shasum -a 256 -c "$T/dev/candidate-sha256.txt"` 六项通过，含规格 `142724f7091fb9bce565c527fc53b398303ddcab378c4f3f691ee41dc54d8064`、Development 记录 `41ebec615aaa0ec3f9fd1ee5e5bd2b48efe85dfedd766a420d793ab673f8c9a9` 和上述四文件。

核对 package.json 的 tauri 命令、tauri.conf.json 的 rust-snap7-driver、lib.rs 调用 local_recovery、LocalEngine::open 调用 Stores::open，以及工厂在 admit 后依次调用 upgrade_reporting 和 upgrade_reporting_switches。生产差异仅在凭据绑定中为 macOS、有效冷态材料、已有凭据且无 journal 的快照允许历史设备号不同。规范路径解码、四个 inode、库头和严格本次快照复核仍生效。验收直接调用该工厂。自动采集和自动上报未启动，冻结队列及成功和丢失响应由合成调用构造。

## 验收结果

| 条款 | 独立结果 |
| --- | --- |
| AC01 通过 | 将基线源码包复制到 QA 目录，只覆盖最终测试文件。用 git show 核对旧生产文件 SHA-256 为 `4d3f56e16ba0deb522b7842d817d0afdc7a600b20d8a59d939479fd163c520d5`，新旧测试文件均为 `5fadb8a98900d7d6cc06923eb82c8938cedd47791f5efdef1160f1dd2f9a9bce`。无漂移对照先打开并干净关闭，随后仅重编码合法凭据中的四个 dev 和派生摘要。基线在同路径、四 inode 未变的首个漂移冷开报 profile_contract_invalid。候选在自身同条件资料上连续两次成功，持锁时重复打开均报 profile_locked。 |
| AC02 通过 | 两次冷开后按 DDL 枚举全部业务表，按 rowid 对全部列逐值核对。配置有 1 份草稿、2 个版本，活动选择、实例、来源身份和序号均保留。4 次采集和 8 条样本、3 条分别为 prepared、unknown、acknowledged 的投递，连同冻结请求正文、目标、摘要、尝试和回执全部一致。每次双库 integrity_check 均为 ok，DDL 校验通过，凭据逐字节一致。本轮凭据 SHA-256 为 `bbe9a6287565d4779b0ea164c80b9d5e2878a2974b974a5b71d70e6131abe183`，双库逐行账本为 `d220ac8db88b659f2600d05f4cab15aca616eea9396b01a90e3c5ca059bb8a23`。 |
| AC03 通过 | 叠加漂移的 15 个拒绝用例覆盖路径、四种 inode、缺库、替代库、坏摘要、指纹不匹配、WAL、SHM、初始化和升级标记、双库实例、业务账本。逐案比较拒绝前后快照一致。真实 SQLite 事务子进程以 86 退出生成热 journal，只读探测满足原始扩展码 776。漂移时工厂返回 profile_contract_invalid，保留原快照；原有可恢复热回滚、恢复后拒绝、外部进程 OS 锁、同进程占用与锁前后快照变化测试通过。 |
| AC04 通过 | 使用有漂移的旧 runtime4，从实际工厂依次完成两个既有结构升级，升级后实例、目录和数据库身份相同，凭据仅改变预期指纹。两步原有中断标记、样本、冻结原文和 inode 兼容回归通过。定向套件、产品编译、触达文件格式与差异检查均通过。全量格式检查保留两个基线差异，见下表。 |

## 运行命令和证据

从正式仓库根运行。T 为 `/private/tmp/daa-021-r1.7M1Drm`，Q 为 `$T/qa`，R 为 `automation-world/data-acquisition-agent/src-tauri`，S 为 `$R/src/infrastructure/local_store`，M 为 `$R/Cargo.toml`。Cargo 使用 `TMPDIR=$Q/daa-008-r2-a-daa-008-r1-a-qa`，使用已有编译缓存 `CARGO_TARGET_DIR=$PWD/$R/target`。下表 test 参数均追加 `-- --test-threads=1 --nocapture`。

| 实际命令 | 退出码及结果 |
| --- | --- |
| `cargo test --offline --locked --manifest-path "$Q/old/$M" --lib --features local-validation,rust-snap7-driver profile_contract_macos_device_drift_reopens_cold_and_preserves_data` | 101，预期的基线拒绝；old.log SHA-256 为 `dd7c754883558b8a8a9b72e2d2b6038feee44d4bdf9800a031b7520ddae02339`。 |
| `cargo test --offline --locked --manifest-path "$M" --lib --features local-validation,rust-snap7-driver profile_contract_` | 0，35 通过、0 失败；contracts.log SHA-256 为 `bf54b31b62f982913630f158770d9928e026d4c5b2ba83f610a6de763ce4f08c`。 |
| `cargo test --offline --locked --manifest-path "$M" --lib --features local-validation,rust-snap7-driver upgrade` | 0，5 通过、0 失败，两次筛选有一项重合；upgrade.log SHA-256 为 `70317bf34313f3feb87a4535978b33e4ca3f5adcf386c40836c75065076aae96`。 |
| `cargo check --offline --locked --manifest-path "$M" --no-default-features --features rust-snap7-driver --bin aiis-data-acquisition-agent` | 0；check.log SHA-256 为 `dd0378eca13a2af4f13bc68b64750b0b28af58a9810912be6351b676a50e5e79`。 |
| `rustfmt --edition 2021 --check "$S"/profile_contract{,_tests}.rs` 与 `git diff --check -- "$S"` | 均为 0。 |
| `cargo fmt --manifest-path "$M" --check` 及 `cmp "$T/fmt-before.log" "$Q/fmt.log"` | 分别为 1、0。输出逐字节相同，仅 local_decode.rs 与 sample_upload_tests.rs 的既有格式差异。SHA-256 为 `0fc898943e1f90acda26633f11822ef1bd3869b22b1eb02eedf743e60d1cbc5f`。 |

## Human Owner 交接和资源

正式源码已整合。真实 macOS 重启、用户原 .local/dev、GUI 和现场运行未经本次验证，目标资料可用性及最终验收待 Human Owner 确认。若该资料后来产生热 journal 且设备号仍漂移，严格恢复仍会拒绝，须保留原双库、凭据和 journal 另行评估。QA 全程使用合成数据与离线编译，没有访问真实配置、资料或连接 DS、PLC、SMA 和后端。

通过的新用例已自行清除其自有 profile。QA 保留 `/private/tmp/daa-021-r1.7M1Drm/qa` 下的旧源码副本、测试余留合成资料和日志，供协调者最后核对，随后随整个任务临时根回收。无 QA 启动的常驻服务。

## Human Owner 最终验收（DAA-021 r1）

2026-12-02（Asia/Shanghai），Human Owner 在主会话沿用原 `.local/dev` 执行 `pnpm tauri dev` 后报告「好了，启动成功」。随后明确作出最终验收决定：

> 验收通过 DAA-021 r1

Verification 据此登记 `aiis-ics-arch::DAA-021 r1` 为 `owner_accepted`。独立隔离 QA 的 AC01–AC04 结论为 `qa_passed`。原资料的实际启动由 Owner 确认；配置、采集历史与上报队列的数据保全证据见 AC02 的合成双库逐行对账。

协调者已回收任务专用临时根 `/private/tmp/daa-021-r1.7M1Drm`，登记时已核对该路径不存在。本任务无待回收临时资源。
