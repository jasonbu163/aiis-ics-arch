# ARCH-REL-002 r1 双语设计独立验证

Task ID: ARCH-REL-002
Revision: r1
Status: owner_accepted
Owner Role: QA / Verification
Allowed Writers: QA / Verification, Human Owner
Workflow Mode: STD
Execution Mode: agent_team_same_session
Fresh Context: yes
Handoff: Human Owner 已终验 r1 双语设计与本地静态验证，交协调者同步索引。SMA 试点按独立任务推进。

## 验证对象

2026-12-19（上海时间），独立 Verification 在 [Development 交接](tasks.md)后从新上下文复核[已批准规格](spec.md)、[英文设计](../../docs/multiplatform-build-and-delivery.md)、[中文设计](../../docs/multiplatform-build-and-delivery.zh-CN.md)、目录和关联源码。正式工作树 HEAD 为 `6049b814fada14acc3e31d45af643fa4b3f5f6a3`，候选已落入工作树，尚未提交。开发记录中的五个 SHA-256 全部匹配，另核得 `tasks.md` SHA-256 为 `366943bfbcb822829354471637cde3d7e90318139377571b4f2befc8a104ae1e`。

## 验收结果

| 标准 | 判定 | 独立复核 |
| --- | --- | --- |
| AC01 | pass | 逐节对读两版第 1–5 节，均标明规划状态，关键规则和示例一致。两份 docs 目录各新增一行，互链与依据可达。另核对 PM 规格及协调者四个索引行，交接时均指向本任务。仅审计本任务增量，未将其他工作树差异归入本任务。 |
| AC02 | pass | 第 1–2 节保留 Owner 单独获批手工快进和不可变 annotated tag、完整 commit、原声明与显示及安装版本映射、重试独立批次。纸面推演手动选 tag 仅得临时产物，合规新 tag 全胜才可按 tag 串行建草稿，缺 Linux 整批阻断，同名重跑先查草稿并停止覆盖。构建只读，签名隔离，只有授权汇总可写 Release，公开仍由 Owner 手工决定。 |
| AC03 | pass | 第 3 节各目标与下列本地证据一致。三平台仅为 SMA 候选，DS 与 Field Flow Rust 的 Windows 交付均须先移植。编译、安装、运行、升级、分发、现场采用分别取证。 |
| AC04 | pass | 第 4 节虚构批次逐项匹配，见下表。签名与封装后才计算实际摘要，清单不自引。错 commit 或摘要不符即隔离、阻断，夹带现场数据则整批拒绝并调查。第 5 节要求停写、备份并检查身份与数据兼容性，禁止空库替换历史，旧程序无法读取新数据时停止降级，保留原件另批恢复。 |
| AC05 | pass | 第 5 节分开批准隔离回环试点、正式发布与现场采用。分别要求原生离线安装和升级记录、权限与签名及分发审查、配置和历史数据核查。开发记录有命令、退出码及限制。双语均未声称已访问 GitHub、构建、安装、签名或部署。 |

### AC03 源码依据

- SMA 的 `src-tauri/tauri.conf.json` 启用 bundle，`src-tauri/src/config/mod.rs:15–28` 默认按编译目录找配置，另有应用数据目录回退。脱离源码首装、重开和升级保留设置仍待验证。SMA 中文 README 第 25–31 行的应用内自启与系统启动、无人登录服务分开评估。
- DAA 与 FFS 的 Tauri 配置启用 `rust-snap7-driver`。DAA 的 Cargo 依赖指向共享 TIA 库，`catalog_export.rs:544–546` 非 Unix 返回不支持。FFS 配置和中文 README 第 7–11 行确认原应用标识、默认编辑器和旧桌面入口。
- DS 默认构建启用 `native-s7` 且关闭 bundle，`runtime/build.rs` 在该特性下只接受 `aarch64-apple-darwin`，链接动态库。Field Flow Rust 的 `driver_process.rs:14`、`infrastructure/posix.rs:22`、`commands.rs:95` 分别使用 UnixStream、flock、Unix 信号，与 BUILD 中文版第 26、51–55 行的产品和夹具分离、平台限制一致。
- 四个应用的 Vite 配置均指向 CU 源码，各有 pnpm 和 Cargo 锁文件。PW 部署中文说明第 307、313 行确认公开输入、模块、页面、API 兼容条件及 `dist/` 内容交入 `wwwroot/`。Python 与 C# 后续独立交付，未纳入 AW 包。

### AC04 模拟清单

两版 JSON 和摘要块逐字一致。顶层为 SMA、`v9.8.7`、原声明 `0.1.0`、显示与安装版本 `9.8.7`、同一 40 位模拟 commit 及 `example-01`。已核工具链、额外特性和各平台编译器。状态为 `example=true`、`unsigned`、`not-run`。以下仅为示例文本比对，未生成包或计算实物摘要。

| 文件 | 格式 | 示例字节数 | 两处摘要 |
| --- | --- | ---: | --- |
| `aiis-sma-9.8.7-windows-x64.exe` | NSIS EXE | 150000000 | 64 个 a，匹配 |
| `aiis-sma-9.8.7-macos-arm64.dmg` | DMG | 12500000 | 64 个 b，匹配 |
| `aiis-sma-9.8.7-linux-x64.deb` | DEB | 9200000 | 64 个 c，匹配 |

## 检查方法与限制

仓库根目录，Darwin arm64、zsh、Python 3.9.6。以下本地只读检查退出 0。

```sh
git --no-optional-locks rev-parse HEAD
git --no-optional-locks diff --no-ext-diff --numstat HEAD -- PLAN*.md plans/README*.md docs/README*.md
git --no-optional-locks diff --check HEAD -- PLAN*.md plans/README*.md docs/README*.md
shasum -a 256 docs/{README,multiplatform-build-and-delivery}*.md plans/ARCH-REL-002*/*.md
cat automation-world/*/src-tauri/tauri.conf.json
rg -n 'console-ui/src/ui' automation-world/*/vite.config.ts
rg -n 'snap7|tia' automation-world/{data-acquisition-agent,field-flow-studio}/src-tauri/Cargo.toml
cat automation-world/device-simulator/runtime/build.rs
```

另以 `git --no-optional-locks status --short -uall` 过滤任务路径，结合实际 diff 及未跟踪文件全文检查。六个已跟踪索引各增一行。以 `rg` 和 `sed` 查上述源码及手册。用 `python3 -B -` 内联只读检查 SHA、行尾、章节和表格、相对链接及标题锚点，解析 JSON，以系统与架构匹配预期格式和文件名，再逐包要求摘要清单唯一对应。输出 `SHA 5`、`PASS`，退出 0。正文各 12 个链接，规格 12 个，开发记录 5 个，六个新增索引行共 10 个，全部可达。

**结论为 qa_passed，仅覆盖 r1 文档静态验证。** 无阻塞或返工项。未联网或访问 GitHub，未执行 Git 写操作、安装、构建、签名、服务或设备操作、部署，未更改实现、配置或运行环境。目标平台可用性未验证。试点前须另批并复核工具、平台基线、许可和实际源码。协调者可据此同步索引。

## Human Owner 最终验收

2026-12-23（上海时间），Human Owner 在项目总控会话 `01a1a441-38ff-7942-9d15-13537a819355` 明确“验收通过 ARCH-REL-002 r1”，并要求“不要过度QA，暂不操作GitHub、不推tag、不发布。”据此登记 `owner_accepted`，仅覆盖双语设计与 AC01–AC05 本地静态验证。沿用 2026-12-19 的 `qa_passed` 证据，未重测，未记录风险例外。

本次终验不含真实构建产物、离线安装启动与升级、签名、发布或现场采用。ARCH-REL-003 r1 A 的独立批准仅适用于该试点的本地工作流与合成验证。

无临时资源。
