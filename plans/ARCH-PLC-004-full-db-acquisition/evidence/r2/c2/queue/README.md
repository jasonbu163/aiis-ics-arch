# ARCH-PLC-004 r2 C2 · AC06 Development 自检

正式工作树基线 `02791c400e42283d85a4cc9cba2d37a1e203aaa0`，未提交。macOS，rustc / Cargo 1.89.0。变更位于 DAA 的 `src-tauri/src/`，包括 `infrastructure/facts_http.rs`、`infrastructure/local_store/sample_upload.rs`、`infrastructure/local_store/sample_upload_tests.rs`、`services/local_delivery.rs` 和 `services/local_delivery_tests.rs`。不改表和 schema 版本。样本详情和列表提供每条合同，来源确认列出启用组与历史积压的合同集合。

## 复测

从仓库根目录运行。另开验证时将 dev 换成独立目录。监听仅需本机回环权限。

```sh
export CARGO_TARGET_DIR="$PWD/.local/ARCH-PLC-004/r2/dev/daa-target"
export TMPDIR="$PWD/.local/ARCH-PLC-004/r2/dev/c2queue"
mkdir -p "$TMPDIR"
cd automation-world/data-acquisition-agent/src-tauri
cargo test --locked --offline --lib -- sample_upload local_delivery facts_http --test-threads=1
cargo test --locked --offline --lib ac06_worker_mixed_queue_http -- --ignored --nocapture
cargo test --locked --offline --lib ac06_crash_rebind_and_ack_reserve -- --nocapture
```

- 原有 v1 证据链、runtime 4 旧配置、来源、未知记录、回执与 HTTP 测试和新增进程中断测试一同运行。沙箱首轮并行回归退出 101，两个回环监听被拒，另有既有 pending_save_that_later_fails_remains_paused_until_explicit_resume 在等待线程返回 Ok 时断言失败。放行本机回环后首次串行复测 68 通过，2 项显式回环另跑。冻结校验合并后再测有一次 67 通过，1 失败，同一断言重现。两个存储请求分别等待 10 秒，保存调用返回时先释放 actor 会让阻塞调用在其超时前成功。测试改为先等待阻塞调用超时，再释放 actor，保留全部原断言和产品超时设置。早期合成测试改为对照激活后不可变 revision，避免把保存前草稿与激活后规范化数据误作同一份原文。
- 每次从两轮各两 DB 的同一来源开启真实 LocalEngine worker。旧轮在新版激活之前提交，重开后才构造。旧服务 v2 命中 /custom/samples，新版 GET 404 后无试写，旧版仍完成两条。随后覆盖 302、无效 JSON、错误上限和能力恢复。另一轮从一开始即支持新版，两种合同均完成。服务端断言每次新版 POST 前有同源成功 GET，逐次对比请求原字节。断开、错合同回执、路由 404 后原文重放，最终重开按四个样本 ID 核对 URL、摘要、尝试数和 ACK。接收端以样本 ID 去重模拟历史，未对此处的合成服务做真实 PW 数据库入账声明。
- 子进程在 inflight 后直接 exit(73)，父进程重开核对 unknown、未尝试 v2 迁到自定义路径、已尝试 v3 只经显式重绑改投同合同路径，保留原新 URL。模拟零可用量拒绝新增尝试，模拟 70% 用量且采集预留不足时仍允许单条重放，注入 SQLite 回执语句失败，重开后匹配 duplicate 才提交。实测文件长度与计数见 results.txt。高频物理阻断另见 full_db_tests::quota。未模拟主机断电或实际耗尽系统磁盘。
- runtime 4 串行投递重算写入预算，单条最大正文 1 MiB 乘 16 替换采集专用四轮 4 MiB 乘 16，保留 journal、维护 32 MiB、ACK 32 MiB、卷余量及 90% 门禁。采集准入不变。每条新版 POST 前增加一次 GET，网络时延计入实际吞吐。旧账本完整性冲突仍沿用现有 profile 全检失败关闭路径，不按当前配置修复或删除。

## 后续回环复用

仅对已单独准备的任务专属合成接收端启用。端口须为 1024–65535，固定 127.0.0.1。每个 kind 使用独立 profile，DB 1，来源依次为 instance-{kind}、plc-{kind}、generation-{kind}。对端先按上述身份登记，每轮使用干净隔离历史或新的独立接收端，避免复用序列。未给口令直接返回，未生成工件不算已执行。

```sh
export DAA_C2_RUN=SYNTHETIC_LOOPBACK
export DAA_C2_PORT="${SYNTHETIC_RECEIVER_PORT:?}"
export TMPDIR="$(mktemp -d "$TMPDIR/run.XXXXXXXX")"
for kind in original pressure compact precision
do
  DAA_C2_KIND="$kind" cargo test --locked --offline --lib ac06_worker_external_loopback -- --ignored --nocapture || exit 1
done
```

在 `$TMPDIR/{kind}-worker/` 独占新建目录，expected.json 按 pointId 提供独立期望值，sample.json 是原始冻结 UTF-8 字节，receipt.json 是已确认回执，detail.json 含 URL、正文摘要、尝试与重绑。接收端应直接比较请求体与 sample.json，并按 sampleId 关联后续读取。本次 Development 用 Python 标准库 HTTPServer 绑定随机回环端口，只接受固定 GET/POST，核对原文字节及点数后回匹配 created。未启动 PW、现场设备、Docker 或真实数据库。

临时接收端与 worker 均已退出。保留 `.local/ARCH-PLC-004/r2/dev/c2queue/` 内测试日志、合成 profile 与逐点输出，以及共用 daa-target，供独立核对，待任务验收且无依赖后定向清退。

最终结果见 [results.txt](results.txt)，串行 68 项通过、2 项忽略另跑，混合队列回环 1 项通过，进程退出复跑 1 项通过，四类独立原文回环各 1 项通过，均退出 0。仅涉及上述五个源码文件的 git diff --check 退出 0，交接摘要见 [working-tree.sha256](working-tree.sha256)。真实超时等待未单独注入，GET 使用现有客户端 3 秒连接、15 秒总体超时，失败与其他传输错误共用暂停路径。
