# ARCH-PLC-004 r2 C2 · QA1 返工开发自检

以下在仓根设置，再使用 DAA 正式工程。工具链为 macOS arm64、rustc 1.89.0、Cargo 离线锁定依赖。独立复核请在本任务 QA 目录另设临时根和编译目录。

```sh
export CARGO_TARGET_DIR="$PWD/.local/ARCH-PLC-004/r2/dev/daa-target"
export TMPDIR="$PWD/.local/ARCH-PLC-004/r2/dev/c2core/rework"
mkdir -p "$TMPDIR"
cd automation-world/data-acquisition-agent/src-tauri/src
cargo test --locked --offline --lib -- full_db_tests domain::sample_upload local_scheduler::strict_deadline runtime2_and_3_keep_local_collection reporting_settings_are_atomic full_context_is_original fair_groups_skip_ticks long_string_requires --nocapture
cargo test --locked --offline --lib -- infrastructure::local_store::sample_upload_tests domain::sample_upload infrastructure::local_store::delivery_tests::daa018_legacy_batch_context --test-threads=1
cargo test --locked --offline --lib full_db_tests::quota -- --ignored --nocapture
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
rustfmt --edition 2021 --check domain/local_configuration.rs services/{local_scheduler,local_supervisor}.rs infrastructure/local_store/{full_db_tests,runtime,sample_upload_tests,schema}.rs
```

[实测输出摘录](results.txt)按上述测试命令排列。25 通过、1 ignored，34 通过、1 ignored，容量和混合队列分别单跑 1 通过，格式检查通过，均退出 0。各组有重复覆盖，不累加。历史及容量专项运行在末点取 finished_at 顺序收紧之前，最终采集专项与混合回环覆盖收紧后的源码。历史组的外部接收端四布局 ignored 入口没有重复执行，C3 未启动。

- F-C2-001。sample_chunk 直接读取同 ID 冻结行的 contract。对比两版 prepared 和重开后的 acknowledged 列表、投递详情、首段和所有续段，重组上下文核对摘要。未绑定轮保留 local_only，runtime 2/3 无新版投递对象，旧 v1 已冻结批次仍保留原分片。3 MiB 按最终 JSON 再检查，专属 SQLite 注入高转义数据验证 3145728 B 可读、3145729 B 返回 query_limits。真实配置源的三字节汉字从零基偏移 65535 开始，首块在此前截断，续块从完整汉字开始，65536、65537 和越界偏移拒绝。仅验证实际存储服务输出，未启动原生 WebView。
- F-C2-002。runtime 4 草稿和新激活分别套用 524288 B 与 1048576 B，保留 encoding_budget。默认 512 紧凑短名可激活。相同点数和布局换成 100 B 名称，合法 128 个 U+0001 原因、bad、null 共 528683 B，超过 v2 限额 4395 B。使用本次合成身份，长度与 QA1 不同。新激活拒绝；测试在任务双库写入旧版已激活原文与 SHA，保存两轮，一轮已冻结、一轮尚未构造，两次重开确认历史不被新门禁阻断，首轮重试原文相同、第二轮仍按 v2 构造，ACK 后再次重开。历史恢复仅豁免新增的 v2 预估，实际组包限额仍在。
- F-C2-003。按 DB 和点末尾偏移排列，在最后一个所需段读回后立即拼接、解码、加入轮次并复核截止。末点先取 finished_at，再判断单调时钟。确定性测试两段三点，所有读均在截止前完成。第二点解码完成时到 5000 ms 前 1 ns 全部 good，等于和晚 1 ns 时首点仍 good，另两点 bad_timeout、null 并保留原因。40 段每段 140 ms 时保留先前正常点，末尾 6 点超时。测试替身允许末段越过截止才返回，不代表物理调用能在指定时间内取消。
- 过程差异。最初测试复用已经激活的源 ID 改写内容触发 source_identity_conflict，改在首次激活前准备合成源。v1 断言曾误取 batch_id 导致编译失败，已按实际结构更正。二者初次退出 101。第一次组合命令的自动权限审核超时，未运行。改为单独申请回环后首次运行第二场景接收端读请求返回 WouldBlock，退出 101，未修改接收端或阈值，复跑退出 0。历史全量限制见[首次开发记录](../core/README.md)。
