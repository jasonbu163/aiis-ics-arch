Task ID: DAA-021
Revision: r1
Status: developer_handoff
Owner Role: Development
Allowed Writers: Development
Handoff: DAA-021 r1 已整合至正式工作树并完成 Development 隔离自检，交 fresh-context Verification
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch

# DAA-021 r1 Development 记录

## 范围与实现

Human Owner 明确批准「批准 DAA-021 r1，按 STD 实施」。[获批规格](spec.md) SHA-256 为 `142724f7091fb9bce565c527fc53b398303ddcab378c4f3f691ee41dc54d8064`。正式源码工作树为 `/Users/jason/Desktop/DreamCode/aiis-ics-arch`，基线 HEAD 为 `2b4c529bb2980e8a57655834ea8216c3fcda5173`。候选已经在正式工作树中，尚未提交。协调者提供的实施前逐路径工作树清单 SHA-256 为 `6445bdd02ee7ec70dd72bd30a9ee2ca6173ed982018ea7eb1d6fce446fd87a97`。下表只列 Development 的交付源码和说明。

| 改动文件 | SHA-256 |
| --- | --- |
| [profile_contract.rs](../../src-tauri/src/infrastructure/local_store/profile_contract.rs) | `ace4f3cc01483363dd58a2f13027d19c01d5cd5edeea3e70f253b5bb6b03bdb8` |
| [profile_contract_tests.rs](../../src-tauri/src/infrastructure/local_store/profile_contract_tests.rs) | `5fadb8a98900d7d6cc06923eb82c8938cedd47791f5efdef1160f1dd2f9a9bce` |
| [README.md](../../src-tauri/src/infrastructure/local_store/README.md) | `9a3d95fb067d698adfdadcc4e6f99b8962a7507a0364bf55e7c8b158b2df1027` |
| [README.zh-CN.md](../../src-tauri/src/infrastructure/local_store/README.zh-CN.md) | `6c457d1e12580a5feb4ba2e20a4213255f700f0b85eca8d5acdfc990fc63bf26` |

上述四个文件相对基线的补丁 SHA-256 为 `7eb8720e82ba170bac3d5d3fe9f193485bc5a156bd1a46e42ab3231795e0ea40`。本 `tasks.md` 记录 Development 的实施和自检。

macOS 已封存资料在原始快照通过辅助文件检查且没有 rollback journal 后，凭据与当前对象绑定仍比较两个目录和两个 SQLite 文件的 inode。仅这次绑定可以忽略凭据里的历史 `st_dev`。锁前捕获的条件同时用于准入后的复核。已有两处上报结构检查根据各自在锁内捕获的合格快照使用同一规则。保持现有工厂接线、文件格式、路径、权限、DDL 指纹、实例、时间和完整账本检查。实时对象和快照连续性仍比较当前 `st_dev` 和 inode。安装凭据及热回滚的绑定仍严格比较两个字段。结构已经兼容时保留凭据原字节。

在现有 `pnpm tauri dev` 产品链中，Tauri 配置传入 `rust-snap7-driver`，Rust `run` 调用 `local_recovery::open`，继而进入 `LocalEngine::open` 和 `Stores::open`。测试直接执行后者，由真实工厂依次执行准入、两个结构兼容检查及存储连接。

## 隔离自检

环境为 macOS 15.8.3 (24H241) arm64，Rust 和 Cargo 1.89.0。实验只在 `/private/tmp/daa-021-r1.7M1Drm/dev` 的角色专用目录上读写合成资料。合成采集使用内存 transport，冻结请求和回执使用合成数据及内存响应。配置的回环 URL 只是队列字段，未启动监听器或执行 HTTP POST。

命令中的 `M` 是正式工作树的 `automation-world/data-acquisition-agent/src-tauri/Cargo.toml`。定向命令的 `TMPDIR` 是本角色准备的 `$DEV/daa-008-r2-a-daa-008-r1-a-dev`，`DEV` 是上段列出的根目录。

| 条款 | 命令和实际结果 |
| --- | --- |
| AC01 旧候选 | 初次只添加合成回归并保持旧生产文件，执行 `cargo test --offline --locked --manifest-path "$M" --lib --features local-validation,rust-snap7-driver profile_contract_macos_device_drift_reopens_cold_and_preserves_data -- --test-threads=1 --nocapture`，返回 101。旧生产实现遇到四个历史设备号漂移时，真实 `Stores::open` 返回 `profile_contract_invalid`。随后用最终测试文件复跑，改用基线 HEAD 的隔离源码副本 `$DEV/old`、基线专用 `TMPDIR=$DEV/daa-008-r2-a-daa-008-r1-a-baseline` 和已存在的本机 Cargo 缓存 `CARGO_TARGET_DIR="$PWD/automation-world/data-acquisition-agent/src-tauri/target"`。最终测试文件 SHA-256 与正式候选相同，旧 `profile_contract.rs` SHA-256 为 `4d3f56e16ba0deb522b7842d817d0afdc7a600b20d8a59d939479fd163c520d5`。编译用合成资源 `flat.db`、`nested.db`、`invalid.db` 随归档副本补齐，这三项是本机已存在且被忽略的测试输入。最终旧候选仍返回 101，同错误。 |
| AC01–03 新候选 | `cargo test --offline --locked --manifest-path "$M" --lib --features local-validation,rust-snap7-driver profile_contract_ -- --test-threads=1 --nocapture`。35 通过，0 失败，退出 0。无漂移对照经工厂打开，再仅更改四个凭据设备号及其派生摘要。随后同路径、同 inode 正常打开并关闭两次，同进程重复打开仍返回 `profile_locked`。 |
| AC02 数据对账 | 同一新候选的非空配置草稿和两个配置版本、活动选择、四次采集轮次、八条采集样本，以及来源身份、顺序和完整运行账本，逐表逐行保持一致。三个冻结投递证据的状态为 `prepared`、`unknown`、`acknowledged`，逐行比较同时覆盖冻结正文原字节及其摘要、目标、请求尝试、回执和摘要。每次重开双库 `integrity_check` 为 `ok`，结构符合原指纹。两次重开均逐字节比较凭据。该次凭据 SHA-256 为 `70ea8fd85d8e8fa779f66c0fd704f2f903c2e4c7a55905244026ce3ef007931f`，逐行双库账本 SHA-256 为 `1c26c0238c0c277230a949794da1f9d833f883cd440df122e9eab1e0899c6865`。 |
| AC03 异常和热回滚 | 同一套件含新测试的 15 个叠加漂移拒绝条件。覆盖路径、四个 inode、缺库、同路径替代库、凭据摘要、已知但不符的指纹、WAL/SHM、初始化及升级未完成标记、双库实例不一致和非法账本。每项拒绝后完整存储快照一致。热回滚测试用真实子进程在 SQLite 事务中强制退出，证明存在真实 journal 且只读触发原始扩展码 776。改动凭据历史设备号后工厂拒绝并保持快照。既有的严格热回滚、进程间锁、同进程目录占用和锁前后快照变化回归通过。 |
| AC04 原结构兼容 | `cargo test --offline --locked --manifest-path "$M" --lib --features local-validation,rust-snap7-driver upgrade -- --test-threads=1 --nocapture`。5 通过，0 失败，退出 0。四项既有回归分别覆盖原兼容分支保留样本、冻结正文和 inode，以及两处阶段中断和标记保护。新增回归用旧 runtime4 指纹和历史设备号漂移，同时经过原有两步升级，核对实例、库身份以及升级后凭据仅有预期指纹变化。 |
| AC04 产品编译 | `cargo check --offline --locked --manifest-path "$M" --no-default-features --features rust-snap7-driver --bin aiis-data-acquisition-agent` 退出 0。 |
| AC04 静态 | 两份改动 Rust 文件的 `rustfmt --edition 2021 --check`、限定改动面的 `git diff --check` 均退出 0。全量 `cargo fmt --manifest-path "$M" --check` 退出 1，输出和实施前逐字节一致，`cmp` 退出 0。既有差异只涉及 `local_decode.rs` 和 `sample_upload_tests.rs`。本材料相对链接按正式工作树路径检查。 |

日志位于 `$DEV`。以下摘要保留证据指向，即使临时环境已经回收也可定位同次自检结果。

| 日志 | SHA-256 |
| --- | --- |
| `baseline-red.log` | `62b6a496b1f543a75d2bd19439d917d0852efac7d63f66f858a2c109a7c1fb8f` |
| `baseline-final-test.log` | `73781718bcadd4f8fd90f72d1179ab0c973c7521bbaa84f7a2d28091c85450e4` |
| `profile-contract.log` | `04431475847ac00eb0565f5c899ed5e6129bb0241c1f6b6182195ac585cc05f4` |
| `upgrades.log` | `3df3899d4c18ed26624670e5f021c08bcd58c65c1df1d6b9646ae6ad5f0e946f` |
| `product-check.log` | `5d12f8cd4fa98d6b1d1b9914afa5a5abad363e68421c58b34692b6035c116784` |
| `fmt-after.log` | `0fc898943e1f90acda26633f11822ef1bd3869b22b1eb02eedf743e60d1cbc5f` |
| `static.log` | `07ec53ec2a1a95d1cbc1806aa74c39705141549891812332004de6886e7e822e` |

## 交接与临时资源

以上为 Development 的候选和自检。移交 fresh-context Verification 在单独的隔离目录重跑并核对同一候选。正式源码已经整合，当前结果只证明 macOS 合成环境的冷重开。实际 macOS 重启、真实 `.local/dev` 和其他平台仍未经本任务实测。Development 保留现有真实配置、历史和上报队列，并未启动 GUI、DS、SMA、真实 PLC 或后端网络服务。目标 profile 的真实启动、抽查和最终验收由 Human Owner 控制。使用仍有旧设备号的凭据时，若将来出现需回滚的 journal，仍应完整留存材料并另行评估恢复。

新增通过用例自行回收自己的合成资料，使用现有 Cargo 缓存且无留存服务或监听器。旧候选源码副本、原有测试保留的合成资料与日志、两组隔离 `TMPDIR` 和补丁留在 `/private/tmp/daa-021-r1.7M1Drm/dev`，供交接核对。协调者在独立验证和源码核对完成后回收该任务专用临时根。
