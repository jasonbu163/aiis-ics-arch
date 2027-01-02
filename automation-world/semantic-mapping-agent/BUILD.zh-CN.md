# SMA 三平台试包

[English](BUILD.md) · [使用入口](README.zh-CN.md) · [手动工作流](../../.github/workflows/aw-packaging.yml)

日常开发使用 `pnpm tauri dev`。本地已改用 AW 手动工作流。参阅[交付手册](../../docs/multiplatform-build-and-delivery.zh-CN.md)核对授权、下载及回退步骤。远端切换和九件试包待另批，尚无托管结果。获批后由 Owner 一次全选，逐件核对 `aw-SMA-<platform>-<attempt>` 内的安装包、`receipt.json` 与同次汇总。

## 历史 SMA 试点（以下旧命令已退出，请勿执行）

父提交 `6c8e0784f38358c5785d1e064150c22323555c9d` 保存了 `.github/workflows/sma-manual-build.yml` 和 `.github/workflows/unified-packaging.yml`。下文仅记录当时流程。

### A · 本地检查

仅批准工作流实现与合成验证。未运行 GitHub Actions，未生成真实安装包，未执行 B、C。日常开发仍用 `pnpm tauri dev`。在仓库根用已有 Node 22.19.0 和 Ruby 执行以下离线检查。

```sh
ruby -ryaml -e 'p YAML.load_file(ARGV[0]).keys' .github/workflows/sma-manual-build.yml
node --test .github/scripts/sma-artifacts.test.mjs
```

应解析出 on、permissions、jobs 等键，合成测试全通过。测试在 `.local/ARCH-REL-003/test-*` 独占子目录创建虚构字节，结束自动清理。失败时按用例定位，异常中断只清理确认归属的遗留目录。YAML 解析不能确认托管语义。

### B · 另批托管试包

1. A 终验后，Owner 单独批准仓库、默认分支落地方式和执行者、最终完整 commit、触发人、单次预算、超时、可见范围和留存。先核对官方说明、许可、工具链与 runner 可用性。在进入默认分支前核验来源并将候选 actions/checkout@v4、actions/setup-node@v4、pnpm/action-setup@v4、actions/upload-artifact@v4、actions/download-artifact@v4 固定到完整提交，复审差异。候选超时为每平台 60 分钟、汇总 10 分钟，留存 14 天。
2. 在 Actions → SMA manual test packages → Run workflow 选默认分支，expected_sha 填其获批的 40 位小写 SHA。触发一次。分支已推进则停止并重新确认。使用同一提交的 SMA、CU 共享源码和冻结锁，Node 22.19.0、pnpm 11.11.0、Rust 1.89.0。只读源码，无发布凭据。禁止 Tag、发布分支、Release、正式签名和公证。
3. 核对原生作业。Windows x64 的 NSIS EXE 用临时覆盖嵌入离线 WebView2，解包核实 x64 应用与离线资源。macOS ARM64 挂载 DMG 检查标识、主程序与签名状态。Linux x64 检查 DEB 的 amd64、ELF、glibc 及 WebKitGTK 4.1。三者须核对应用及版本 0.1.0，界面显示值留给 C。软件包布局、签名状态与工具兼容性待实测，检查失败不得跳过。
4. 下载同批三个 `sma-test-<SHA>-<runID>-<attempt>-<平台>` Artifact，各含一个包和 record.json。平台后缀分别为 windows-x64.exe、macos-arm64.dmg、linux-x64.deb。另取同批 sma-summary 的 manifest.json 和 SHA256SUMS.txt。按清单核对工具、来源和字节数，将三个包与摘要表放在同一隔离目录，用 `shasum -a 256 -c SHA256SUMS.txt` 复算，须恰好三项 OK。汇总不执行下载内容。
5. 缺件、混批、校验失败或同名冲突均停止，不覆盖。没有成功汇总时单件仅用于诊断。若怀疑泄露，禁止上传，已上传则隔离并报告 Owner。重试须另批全量运行，新尝试号禁止补入旧包。到期前保存运行链接、批次、产物 ID、日志摘要与复算记录，C 若需延长留存提前申请，按批准范围清退测试副本。

### C · 另批断网验证

确认最低系统、旧包、隔离目标机、窗口和恢复方案。使用 B 已核对的精确包，目标机不含源码或开发工具。Linux 预置 DEB Depends 及其传递依赖，确认 glibc 符号版本和 WebKitGTK 4.1。Windows 断网验证 WebView2，macOS 遵循系统安全策略，受阻记录原因，禁止绕过。

使用干净账户和独立 profile，只允许模拟回环，禁用真实采集与上报。断网首装、启动、退出重开，核对版本及配置发现，确认不依赖编译目录。再用独立快照验证升级前后的配置、历史与启动偏好，缺旧包则记录升级未验证。分平台记录卸载影响，异常停测并保留证据，按授权恢复快照和清退隔离数据。禁止生产部署或现场接入。
