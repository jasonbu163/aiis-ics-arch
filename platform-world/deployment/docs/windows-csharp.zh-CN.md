# Windows x64 同机运行 JS 与 C#

[存储、兼容性与恢复](storage.zh-CN.md)

保留完整目录，前台运行。应用机仅需 Windows 11 x64、浏览器、已授权的外置配置和已准备好的 MySQL，不用安装 .NET、Node、Python、Docker 或 Nginx。以下原生操作需单独获批后执行。交叉构建不证明实机通过。

## 构建机

在可信 Git 工作树根目录，使用 Git、PowerShell 7.4+、.NET SDK 10.0.403、Node 22、pnpm 11.11.0。默认使用华为云 NuGet 和 npmmirror。可从 macOS 交叉构建。关闭个人构建覆盖，在独立终端执行。每次改用新的短英文数字标识。

在仓库的 platform-world/deployment 运行 `node sources.mjs check native` 检查构建机。使用官方源时先在当前 PowerShell 执行 `$env:PW_SOURCE="official"`，恢复国内源用 `$env:PW_SOURCE="cn"`。该选择同时作用于前端、普通还原和 win-x64 还原。运行机不需要下载依赖。详见仓库的 `platform-world/deployment/docs/install.zh-CN.md`。

```powershell
pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01
```

脚本在 .local/ARCH-BE-017/local01 下核对源码摘要，冻结安装、检查页面权限并构建同源 /api/v1 前端，关闭 mock、演示登录和排班采用，主管与操作员页面列表为空。用获授权的管理员验计划页。普通角色需要独立审核页面授权并重构建，页面权限不能代替 API 授权。常规锁和 win-x64 专用锁还原后执行 Release 自包含发布。不要解锁重试。分享 ZIP、.zip.sha256、manifest.csv 与 runtime.example.json，校验值和清单通过可信渠道交付。源码副本、构建记录、缓存和配置不分发。运行时更新需重构建。

## 应用机

1. 用普通账号准备全新短路径。以下在交付文件所在目录用 PowerShell 7.4+ 验包，任一步失败即停。无 PowerShell 7 时可在可信运维机完成验包并完整转入，应用本身无需 PowerShell 7。

```powershell
$ErrorActionPreference = 'Stop'
$zip = 'AIIS-PW-csharp-js-win-x64.zip'
if ((Get-FileHash $zip).Hash -ne (Get-Content "$zip.sha256" -Raw).Trim()) { throw 'ZIP' }
$target = 'C:\AIIS\版本 01'
if (Test-Path $target) { throw 'Exists' }
Expand-Archive $zip $target
$expected = Import-Csv ./manifest.csv
$files = Get-ChildItem $target -Recurse -Force -File
if ($files.Count -ne $expected.Count) { throw 'Count' }
foreach ($item in $expected) {
  $file = Get-Item -LiteralPath (Join-Path $target $item.Path)
  if ($file.Length -ne [long]$item.Size -or (Get-FileHash -LiteralPath $file.FullName).Hash -ne $item.SHA256) { throw $item.Path }
}
```

2. 运维在包外新建 C:\AIIS\private，属性 → 安全 → 高级，禁用继承，去掉无关授权，仅允许运行账号、Administrators 和 SYSTEM，所有者同限。运行账号只需读取和遍历，管理员维护。目录和每个文件均核对，不使用共享路径、链接或联接。安装目录保持只读，预建其 logs 子目录并授予运行账号修改权。秘密只在受控编辑器填写，不用命令行、.env 或 User Secrets。
3. 将模板另存为 private 下的 runtime.json。同目录放 DBA 提供的 ca.pem。Runtime.ConnectionString 仅含证书匹配的 Server、Port、Database、User ID 和 Password。单独核对 Database、ServerUuid、Account（CURRENT_USER() 对应的用户名@来源 IP 或受限 CIDR）。TLS VerifyFull，首次 AccessMode 为 ReadOnly，仅目标库 SELECT，无全局、转授或 DDL 权限。不要使用 root。结构由另批 Python Alembic 准备。密钥管理员分别生成两个不同的至少 32 随机字节的 Base64 值填 SigningKeyBase64、BindingKeyBase64。按批准设置 Modules、Auth 的 actions 及两个 JSON 数组字符串，保持 Asia/Shanghai、排班未采用。Profiles 留空时无站点观测目录。获批才把 observation.json 放在同目录并设 Profiles.Observation 为该文件名。业务账号由业务管理员提供，不能用数据库账号登录。

   使用 MySql.Data 26.10.0 时，Windows 必须已信任目标服务器的证书链。运维须核对主机名、完整证书链及其与 ca.pem 的匹配关系。仅放置 ca.pem 不能保证连接成功，也不限定驱动只信任该文件。若信任不足或信息不符，停止并交管理员处理，不自行安装证书、修改系统信任或降低 TLS 校验。

4. 在新终端确认端口空闲，冲突即停。缺配置、权限或目标不匹配时先修正，不回落开发配置。

```powershell
Set-Location 'C:\AIIS\版本 01'
if (Get-NetTCPConnection -LocalPort 18108 -State Listen -ErrorAction SilentlyContinue) { throw 'Busy' }
$env:DOTNET_ENVIRONMENT = $env:ASPNETCORE_ENVIRONMENT = 'Production'
$env:AIIS_RUNTIME_CONFIG = 'C:\AIIS\private\runtime.json'
.\AIIS.Backend.Api.exe
# 另开终端
Get-NetTCPConnection -LocalPort 18108 -State Listen | Select-Object LocalAddress,OwningProcess
Invoke-RestMethod http://127.0.0.1:18108/health
Invoke-RestMethod http://127.0.0.1:18108/ready
```

5. 用任务管理器核对 PID 和路径，仅监听 127.0.0.1。health 仅证存活，ready 返回 ready 后打开 http://127.0.0.1:18108/ 。匿名 /api/v1/auth/me 应为 401。登录核对本人、计划列表及刷新 /plan/list。生产不提供 Swagger。只读模式不执行退出写入。排障检查 stdout 和 logs 中脱敏 JSONL、ACL、CA、证书名、账号权限与模块结构，不打印配置。
6. 排空后 Ctrl+C，确认端口释放再复启并重新登录。升级先并排解压校验，停旧再启新。失败时确认新进程已退出且库兼容，恢复原目录和原配置。禁止双开、换端补写、自动重试结果未知的请求或回滚数据。
