Task ID: DAA-021
Revision: r1
Status: owner_approved
Owner Role: PM
Allowed Writers: PM, Human Owner
Handoff: Human Owner 已批准 DAA-021 r1，待 Development 按 STD 实施
Workflow Mode: STD
Execution Mode: agent_team_same_session
Task Namespace: aiis-ics-arch
Classification: independent_fix
Capability: macOS 上 DAA 在历史设备号变化后正常重开既有本地资料
Owner: Data Acquisition Agent
Acceptance Chain Reference: aiis-ics-arch::DAA-021 r1
Related Task: aiis-ics-arch::DAA-010 r8

# DAA macOS 本地资料重开时的设备号兼容

## 1. 目标与基线

DAA 正常关闭后，macOS 重启可能改变文件系统报告的设备号 `st_dev`。本次现场诊断中，原路径、两个目录和两份 SQLite 文件的 inode 一致，两个库的只读 `quick_check` 均通过。四者设备号与历史凭据的记录同时出现差异，正常启动在本地资料准入阶段报 `profile_contract_invalid`。当前入口会将凭据中保存的设备号和 inode 一并与当前对象比较。[DAA-010 r8](../DAA-010-sample-facts-upload/spec.md#daa-010-r8相对路径兼容与-mac-受控收尾) [双库准入实现](../../src-tauri/src/infrastructure/local_store/profile_contract.rs)

修复只覆盖 macOS 上既有已封存 profile 的正常冷重开。通过其余现有准入时，允许用户继续沿用原目录中的配置、版本、采集历史、待发送及结果未知队列和历史回执。既有 `.local/dev` 由 Human Owner 保管，Development 与 Verification 使用各自隔离的合成资料。

## 2. 行为要求

1. **历史设备号兼容。** 仅在 macOS 上，既有 v1 封存凭据格式及摘要有效，原规范路径相符，本次未发现 SQLite rollback journal、WAL/SHM 或初始化、升级未完成标记时，凭据中的历史 `st_dev` 差异可单独忽略。父 profile 目录、`local-acquisition-v1` 目录和 `config.sqlite`、`runtime.sqlite` 各自的 inode 仍须吻合。既有权限、文件类型和链接检查、SQLite 头及已知 schema 指纹、双库实例及时间合同、配置、采集和投递完整账本均须通过。沿用现有凭据格式和路径选择规则。
2. **本次打开的身份和锁。** 在现有检查和持锁复核点继续比较当前对象的 `st_dev` 与 inode。保留进程内目录占用、OS 锁、库连接关闭后释放锁的顺序，以及本次打开前后现有的路径、身份和文件快照检查。热回滚仍按现有严格设备号和文件身份准入及后检执行，其他异常材料继续按原条件拒绝。
3. **普通产品入口。** 继续使用 `pnpm tauri dev` 的本地存储链路。`Stores::open` 经过 `admit` 后还有两处既有上报结构检查 `upgrade_reporting` 与 `upgrade_reporting_switches`，同一次正常重开在这些检查中也不得仅因持久旧设备号被拒绝。原来已支持的 schema 兼容分支继续按原条件、持锁、指纹、账本和提交后校验执行。schema 已兼容的正常重开保留凭据原字节和库结构，设备号差异不触发重封、业务数据写回或新迁移。

## 3. 风险、回退与排除范围

- 已成功冷重开且凭据保留原字节时，如果后续产生需要回滚的 journal，当前设备号与历史记录仍有差异就仍会触发严格热恢复拒绝。保留原资料和所有恢复材料，另行审阅恢复方案。
- 当替换导致原路径、inode、实例或账本等其余任一校验不符，继续拒绝。v1 凭据没有持久卷 UUID，inode 相同本身不足以证明跨卷为同一对象。跨卷移动、克隆、恢复、替换、首次初始化竞态、非 macOS 准入变更、新增卷绑定和恢复命令均在本任务范围之外。
- 代码回退可恢复本次改动前的严格准入。对发生设备号漂移的 profile，旧版本可能再次拒绝启动。保留原双库、凭据、标记和队列，遇到拒绝时先记录诊断，恢复或迁移另行批准。

## 4. 获批后的改动范围

- `src-tauri/src/infrastructure/local_store/profile_contract.rs`，及必要时同目录 `mod.rs` 的 `Stores::open` 工厂接线。现有存储工厂和档案路径沿用。[存储目录](../../src-tauri/src/infrastructure/local_store/README.zh-CN.md)
- `src-tauri/src/infrastructure/local_store/profile_contract_tests.rs` 内的定向合成回归。同目录 `README.md` 及 `README.zh-CN.md` 仅同步正常冷重开、严格热回滚及持久凭据的实际行为。[技术说明](../../src-tauri/src/infrastructure/local_store/README.md)
- 本任务 `tasks.md` 和 `checklist.md` 分别由获批后的 Development 与独立 Verification 记录。运行时交接采用 `rust-runtime`，核对 Tauri 产品启动链时同时采用 `desktop-tauri`。任务和交付记录采用 `aiis`、`project-governance`。超出以上范围的必要变更交 PM 起草新 Revision。

## 5. 隔离验收

| 验收项 | 通过条件 |
| --- | --- |
| AC01 旧候选与新候选 | Development 和 fresh-context Verification 各自在 macOS 的自有预建目录构造有效旧格式凭据。用合成的历史设备号及对应合法摘要模拟漂移，原路径和实际 inode 均匹配。除历史设备号及其派生摘要外，复现前后使用同等数据和条件。执行实际 `LocalEngine::open` 或负责准入和升级的 `Stores::open`。现行基线因该差异报 `profile_contract_invalid`，新候选完成正常打开和再次重开。同设备、同资料的无漂移对照正常。 |
| AC02 数据保全 | 在 schema 已兼容的同一合成 profile 中，对比重开前后非空配置草稿、活动及历史版本、点位样本及采集历史、实例与来源身份及序号、待发送、结果未知及已确认记录。冻结请求原字节、目标和回执对账一致。封存凭据原字节、库结构和既有记录保持一致，双库完整性检查通过。 |
| AC03 既有拒绝和恢复 | 覆盖原路径或任一对象 inode 不匹配、缺库或替代库不符合原身份、非法凭据或指纹、双库实例或账本不符；保留 WAL/SHM、未完成标记和 journal 的既有拒绝或严格恢复结果。复跑现有热回滚回归，验证旧设备号漂移时仍不能进入热回滚，并覆盖同进程重复打开、锁持有及既有本次快照身份变化的保护。 |
| AC04 既有兼容路径 | 复跑两处上报结构的现有兼容回归，覆盖正常工厂入口在 `admit` 之后的复核。确认设备号条件不会阻断本来适用的既有兼容路径，旧逻辑仍按原条件校验和保存。运行受影响 Rust 定向测试、格式检查及原 Rust 入口编译检查，记录候选、实际命令、平台和结果。 |

Development 与独立 Verification 各使用任务自有的临时目录、显式隔离的 profile 和合成数据，自动采集及自动上报关闭。验收无须 GUI、DS、PLC、SMA 或后端网络服务。保留真实 `.local/dev`、真实 `.env`、现场运行和其他任务资源。命令、关键结果、摘要和限制写入各自记录。独立验证及源码核对完成后仅清理本任务的临时环境及合成数据。

## 6. 范围批准与最终验收

2026-12-02（Asia/Shanghai）起草。同日，Human Owner 在本会话明确回复「批准 DAA-021 r1，按 STD 实施」。批准前规格 SHA-256 为 `bcf7f4758598966f020d082b3c99b83ced8f9d659b76fc52d6a6ba4506e2a4ec`。

Development 按获批范围实施，随后交 fresh-context Verification 核对同一候选。独立隔离 QA 通过后，是否用现有 `.local/dev` 启动并抽查配置、采集历史和上报队列，由 Human Owner 控制。最终验收由 Human Owner 记录。
