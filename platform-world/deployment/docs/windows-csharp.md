# JS and C# on Windows x64

[Storage, compatibility and recovery](storage.md)

Keep the entire directory. The foreground application needs Windows 11 x64, a browser, approved external configuration and a prepared MySQL instance. No shared .NET, Node, Python, Docker or Nginx is required. Native testing requires separate approval. Cross-publishing alone cannot establish Windows operation.

## Build host

Start a fresh PowerShell 7.4+ terminal at the root of a trusted Git checkout. Use Git, .NET SDK 10.0.403, Node 22, pnpm 11.11.0 with no personal build overrides. Default sources are Huawei Cloud NuGet and npmmirror. macOS cross-builds use the same command. Choose a new short alphanumeric identifier each time.

Run `node sources.mjs check native` in platform-world/deployment on the build host. In PowerShell set `$env:PW_SOURCE="official"` for upstream or `$env:PW_SOURCE="cn"` for mirrors. This covers frontend, normal and win-x64 restores. The target needs no package downloads. See `platform-world/deployment/docs/install.md` in the repository.

```powershell
pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01
```

The script compares source hashes in .local/ARCH-BE-017/local01, installs frozen dependencies, checks page access and builds for same-origin /api/v1. Mock data, demo login and scheduling adoption are disabled. Supervisor and operator page lists are empty. Use an authorized administrator for the plan check. Non-admin access needs separately reviewed grants and a rebuild. API authorization remains independent. Both normal and win-x64 locked restores must succeed before self-contained Release publication. Never retry unlocked. Deliver the ZIP, .zip.sha256, manifest.csv and runtime.example.json. Use a trusted channel for hashes and manifest. Keep source copies, build records, caches and live configuration private. Rebuild to update the runtime.

## Application host

1. Use a fresh short path as a standard user. Run in the delivery directory with PowerShell 7.4+ and stop on any failure. Alternatively verify on a trusted administration machine and transfer the whole verified directory. The app itself does not require PowerShell 7.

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

2. Outside the package create C:\AIIS\private. In Properties → Security → Advanced, disable inheritance and remove unrelated grants. Restrict ownership and access to the runtime user, Administrators and SYSTEM. Grant only read and traversal to the runtime user. Check the directory and every file. Avoid shares, links and junctions. Keep the install tree read-only except for a pre-created logs subdirectory with Modify permission for that user. Enter secrets only in a controlled editor. Avoid command lines, .env and User Secrets.
3. Save the template as runtime.json in private alongside the DBA-provided ca.pem. Runtime.ConnectionString accepts only certificate-matching Server, Port, Database, User ID and Password. Independently verify Database, ServerUuid and Account (CURRENT_USER() with user@source IP or restricted CIDR). Require TLS VerifyFull and initially ReadOnly AccessMode with SELECT on that schema only. No root, global privileges, grant option or DDL. Schema preparation belongs to separately authorized Python Alembic operations. Generate independent Base64 values from at least 32 random bytes each for SigningKeyBase64 and BindingKeyBase64. Set Modules, actions in Auth and its two JSON array strings per approval. Keep Asia/Shanghai and scheduling adoption off. Empty Profiles means no site observation catalog. Only if approved put observation.json alongside runtime.json and set Profiles.Observation to its filename. Business admins supply the login, separate from MySQL.

   With MySql.Data 26.10.0, Windows must already trust the target server’s certificate chain. Operations must verify the hostname and complete chain against the supplied ca.pem. Providing ca.pem alone neither guarantees connectivity nor restricts trust to that file. If trust is missing or details disagree, stop and contact the administrator. Do not install certificates, change system trust or weaken TLS checks.

4. Use a clean terminal. Stop on conflicts. Resolve configuration, permissions or target errors without falling back to development settings.

```powershell
Set-Location 'C:\AIIS\版本 01'
if (Get-NetTCPConnection -LocalPort 18108 -State Listen -ErrorAction SilentlyContinue) { throw 'Busy' }
$env:DOTNET_ENVIRONMENT = $env:ASPNETCORE_ENVIRONMENT = 'Production'
$env:AIIS_RUNTIME_CONFIG = 'C:\AIIS\private\runtime.json'
.\AIIS.Backend.Api.exe
# In a second terminal
Get-NetTCPConnection -LocalPort 18108 -State Listen | Select-Object LocalAddress,OwningProcess
Invoke-RestMethod http://127.0.0.1:18108/health
Invoke-RestMethod http://127.0.0.1:18108/ready
```

5. Match the PID and executable in Task Manager. Only 127.0.0.1 may listen. Health proves liveness. Wait for ready before opening http://127.0.0.1:18108/ . Anonymous /api/v1/auth/me must return 401. Sign in, check identity, view plans and refresh /plan/list. Production has no Swagger UI. Avoid logout writes in ReadOnly mode. Check redacted JSONL on stdout and under logs, ACLs, CA, certificate name, grants and module schema without dumping configuration.
6. Drain requests and press Ctrl+C. Check port release before restarting and signing in again. Verify upgrades side by side before stopping the old version. On failure confirm the new process has exited and the database remains compatible before restoring the old directory and configuration. Never run both versions, compensate through another backend, retry uncertain writes automatically or roll back data.
