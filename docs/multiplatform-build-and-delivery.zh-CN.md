# 多平台自动构建与版本交付设计

[English](multiplatform-build-and-delivery.md) · [源码版本模型](../README.zh-CN.md#源码版本模型)

**规划中。** 一个源码版本可以交付多个独立应用。先以 SMA 的三个桌面包演练。本文只定义选择、核对和拒绝规则，未访问 GitHub，未构建、安装、签名或部署。任何版本发布都不会自动更新现场。

## 1. 先确定版本和交付范围

| 身份 | 确定方式 |
| --- | --- |
| 源码 | 继续使用全仓 `vX.Y.Z`。仅 Human Owner 经单独批准可手工快进对应维护线（如 `release/1.x.x`）和发布不可变的 annotated tag。记录解引用后的完整 commit。流水线不得创建、移动、删除或重建 tag，不给历史版本补发包。 |
| 应用 | 多个 AW 应用仍声明 `0.1.0`。正式构建在隔离副本中用去掉 v 的版本统一显示和安装版本，保留原声明及映射。读回包元数据与应用显示值，对照上次安装版本。格式无法表达、升级顺序倒退或值不一致即拒绝，仅改文件名无效。 |
| 批次 | 每次运行及重试有唯一批次号。手动试包以 commit 和批次标识，禁止冒用正式版本。同一批包必须来自同一获准 commit 和批次。 |

沿用 `config-api` 的锁定依赖、并行矩阵与集中汇总思路。每次先冻结必选清单，每项指定应用、系统、架构、格式和验证要求。另列暂缓项与原因。不得在失败后把必选改为可选。

## 2. 哪些结果可以进入草稿

先核验触发事件。手动 `workflow_dispatch` 只允许预选的源码、应用和目标，拒绝无效组合。正式入口只接受新 tag 的 push，核验精确三段数字版本、annotated 类型和获批 commit。构建作业只读源码，仅上传临时 Artifact，不持有发布或签名凭据。授权签名步骤独立执行。

| 纸面场景 | 处理结果 |
| --- | --- |
| 手动选择有效 tag | 仍为试包。只保留临时产物，无 Release 写权限。 |
| 合规 tag 且三项必选全部通过 | 仅获授权的汇总作业可写 Release，只接收已核准的包。按 tag 串行核对后创建草稿，由 Human Owner 复核并手工公开。 |
| 缺少 Linux 必选包 | 保留诊断，阻止整批发布。失败、重复、出现清单外包、混入其他来源或校验不符也同样停止。 |
| 重跑发现同名包 | 先核对已有草稿，停止同名写入，禁止覆盖。已公开版本禁止替换。若修复需要改源码，另定新版本。 |

## 3. 分批验证

首批三个目标为 Windows x64 NSIS EXE、macOS ARM64 DMG 和 Linux x64 DEB。下表列出规划及本地依据。各目标分别记录编译、安装、运行、升级、分发审查、现场采用的证据，前一项成功不推断后一项。

| 候选 | 当前依据与下一步原生验证 |
| --- | --- |
| 1 · SMA | [已启用打包](../automation-world/semantic-mapping-agent/src-tauri/tauri.conf.json)，[默认配置查找](../automation-world/semantic-mapping-agent/src-tauri/src/config/mod.rs)仍引用编译目录。验证无源码机器上的离线首装、配置发现、退出重开、保留配置升级。 |
| 2 · DAA、FFS | 逐项评估首批三个目标。两者均启用 `rust-snap7-driver`，须验证驱动加载、模拟通信及 Snap7 再分发许可。DAA 依赖 [TIA 导入库](../automation-world/data-acquisition-agent/src-tauri/Cargo.toml)，[点表导出](../automation-world/data-acquisition-agent/src-tauri/src/services/catalog_export.rs)在非 Unix 返回不支持，须复核导入导出。FFS 升级须保持 [应用标识](../automation-world/field-flow-studio/src-tauri/tauri.conf.json) `com.aiis.ics.controlagent`，验证默认编辑器与旧兼容入口分离。 |
| 3 · DS | 先测 macOS ARM64 动态库随包加载。[原生构建](../automation-world/device-simulator/runtime/build.rs)只接受该目标，且[打包关闭](../automation-world/device-simulator/src-tauri/tauri.conf.json)。Windows x64 和 Linux x64 均须先移植，当前不可交付。 |
| 3 · Field Flow Rust | [独立运行时](../automation-world/field-flow-rust/BUILD.zh-CN.md)依赖 Unix IPC、文件锁和信号。macOS ARM64 与 Linux x64 候选用 tar.gz 保留执行权限，验证解压、子进程回收与锁释放。Windows x64 ZIP 需先移植，当前不可交付。排除测试夹具。 |
| 后续 · PW | [Web 静态包](../platform-world/deployment/README.zh-CN.md#独立现场交付)将 `dist/` 内容交给 `wwwroot/`。核对公开构建输入、模块、页面范围和 API 兼容性后再复用，验证代理和刷新。Python 镜像或独立包、C# 各目标发布包分别设计并验证独立启动，均不捆入 AW。 |

四个桌面应用均引用 [CU 共享源码](../automation-world/console-ui/README.zh-CN.md)。构建时取同一 commit 的应用及全部共享依赖，使用各工程自己的锁文件。CU 工作台按需单发。Linux ARM64、AppImage、RPM、MSI 和具体国产系统待明确需求后另验。单个 Rust 服务的 musl 或静态 CRT 经验不能证明 Tauri 兼容。

Windows 需在断网机器验证 WebView2 安装，macOS 需核验签名和公证，Linux 需核对目标 glibc 与 WebKitGTK。试点前重查工具版本、平台要求和许可。

## 4. 三个包怎样核对

以下 `manifest.json` 和 `SHA256SUMS.txt` 是同一虚构批次。顶层字段适用于全部包。文件名、工具链、字节数及摘要均为示例，未验证、不可发布。正式交付在签名和最终封装完成后读取字节数、计算 SHA-256。两份文件仅列最终包，不对自身计算摘要。

```json
{
  "example": true,
  "app": "sma",
  "tag": "v9.8.7",
  "declared": "0.1.0",
  "display": "9.8.7",
  "installer": "9.8.7",
  "commit": "1234567890123456789012345678901234567890",
  "batch": "example-01",
  "toolchain": "Node 22.19.0, pnpm 11.11.0, Rust 1.89.0, Tauri CLI 2.8.4",
  "extraFeatures": [],
  "signature": "unsigned",
  "verification": "not-run",
  "packages": [
    {
      "file": "aiis-sma-9.8.7-windows-x64.exe",
      "os": "windows",
      "arch": "x64",
      "format": "NSIS EXE",
      "compiler": "MSVC 19.4",
      "bytes": 150000000,
      "sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
    },
    {
      "file": "aiis-sma-9.8.7-macos-arm64.dmg",
      "os": "macos",
      "arch": "arm64",
      "format": "DMG",
      "compiler": "Apple Clang 17",
      "bytes": 12500000,
      "sha256": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    },
    {
      "file": "aiis-sma-9.8.7-linux-x64.deb",
      "os": "linux",
      "arch": "x64",
      "format": "DEB",
      "compiler": "GCC 12",
      "bytes": 9200000,
      "sha256": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
    }
  ]
}
```

```text
aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  aiis-sma-9.8.7-windows-x64.exe
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb  aiis-sma-9.8.7-macos-arm64.dmg
cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc  aiis-sma-9.8.7-linux-x64.deb
```

按文件名一一匹配，核对获批 commit、批次、目标、字节数和两处摘要，再核验实际文件与签名。commit 错误或摘要不符时隔离并阻止发布。仅允许许可覆盖的依赖、必要声明、脱敏示例和说明随包交付。发现真实 `.env`、密钥、客户配置、点表、SQLite、队列或日志时拒绝整批，隔离并调查泄露风险。

## 5. 从试点到现场

1. **另批 SMA 手动试点。** 先确定最低 Windows 版本、Linux 基线、ARM64 需求和测试产物保留期。在隔离 profile 中只用模拟回环，禁用真实采集和上报。保留各目标离线安装、启动、重开、升级前后配置对比与卸载影响记录。应用打开时自动采集、随系统启动、无人登录服务须分别验证。
2. **另批正式发布。** 分别审议 tag 工作流、托管写权限、签名主体与证书、具体版本发布。复核必选清单、原生验证记录、分发许可、签名和摘要后再决定公开。
3. **另批现场采用。** 安装目录与可写 profile 分离。升级前停写并确认进程退出，备份配置、数据库及队列，核对应用身份、profile 路径和数据兼容性。升级后复核历史与未发送记录，再按授权启用。禁止用空库替换历史。若旧程序不能读取新数据，停止直接降级，保留原件并另批恢复方案。
