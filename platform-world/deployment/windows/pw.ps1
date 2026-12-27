# Windows 单机运维入口。帮助和参数检查先于一切 I/O。
[CmdletBinding(PositionalBinding=$false)]
param(
  [Parameter(Position=0)][string]$Action,
  [ValidateSet('python','csharp','shared')][string]$Backend='python',
  [ValidateSet('ts','js')][string]$Frontend='ts',
  [switch]$Help
)
$ErrorActionPreference = 'Stop'
if ($Action -ne 'install' -and ($PSBoundParameters.ContainsKey('Frontend') -or $PSBoundParameters.ContainsKey('Backend'))) {
  throw 'Only install takes -Frontend / -Backend.'
}
if (!$Action -or $Help -or $Action -in @('help','--help','-h')) {
  Write-Output @'
pw.ps1 install [-Backend python|csharp] [-Frontend ts|js]
pw.ps1 install -Backend shared  (Python + TS and C# + JS, one new database)
pw.ps1 start-python | start-csharp  (shared only, stop first)
pw.ps1 start | stop | update | backup
Default python + ts. Standalone C# requires approved local images. Shared builds both images. See README before granting installation rights.
'@
  exit 0
}
if ($Action -notin @('install','start','stop','update','backup','start-python','start-csharp')) { throw 'Unknown action. Use pw.ps1 help.' }
if ($PSVersionTable.PSVersion -lt [version]'7.4') { throw 'PowerShell 7.4+ required' }
$test = $IsMacOS -and $env:PW006_REHEARSAL
if (!$IsWindows -and !$test) { throw 'Windows or approved macOS rehearsal only' }
$root = if ($test) { $env:PW006_REHEARSAL } else { Join-Path $env:LOCALAPPDATA 'AIIS/PW' }
$actionName = $Action.ToLowerInvariant()
if ($test -and ($root -notmatch '/\.local/ARCH-PW-006/(dev|qa)/mac/(python|csharp)/(ts|js)/[a-zA-Z0-9_-]+/site$' -or $root.Contains('..'))) { throw 'Invalid rehearsal path' }
foreach ($item in @(Get-ChildItem Env:)) {
  if ($item.Name -match '^(DOTNET_.*|ASPNETCORE_.*|AIIS_.*|RUNTIME__.*|MODULES__.*|PROFILES__.*|AUTH__.*|NODE_OPTIONS|NODE_PATH|VITE_.*|COMPOSE_.*|MYSQL_.*|PW_.*|BUILDX_.*|DOCKER_.*|GIT_.*|NPM_CONFIG_.*)$') {
    if ($item.Name -in @('DOCKER_HOST','DOCKER_CONTEXT')) { throw 'Clear Docker overrides first' }
    Remove-Item "Env:$($item.Name)"
  }
}
$env:POWERSHELL_TELEMETRY_OPTOUT='1'
$env:TZ='Asia/Shanghai'
$env:COREPACK_ENABLE_NETWORK='0'
$env:PNPM_DISABLE_SELF_UPDATE_CHECK='1'
$mode='Daily'
$choice=if ($actionName -eq 'install') { $Backend.ToLowerInvariant() } else { 'stored' }
if ($actionName -in @('install','update')) {
  if ($test) {
    $commit = (Get-Content -LiteralPath "$PSScriptRoot/../../../snapshot.json" -Raw | ConvertFrom-Json).commit
  } else {
    $commit = git -C $PSScriptRoot rev-parse HEAD
    if ($LASTEXITCODE -or $commit -notmatch '^[a-f0-9]{40}$') { throw 'Missing Git HEAD' }
    Write-Host "HEAD $commit"
    if ($choice -ne 'shared' -and (Read-Host 'Confirm approved full commit') -cne $commit) { throw 'Commit mismatch' }
  }
  if ($actionName -eq 'install') {
    if ($test -and !$root.EndsWith("/$choice/$($Frontend.ToLowerInvariant())/$(Split-Path (Split-Path $root) -Leaf)/site")) { throw 'Combination mismatch' }
    if ($choice -eq 'shared' -and ($test -or $PSBoundParameters.ContainsKey('Frontend'))) { throw 'Shared install fixes both frontend pairs on Windows' }
    if ($choice -eq 'shared') {
      if (Test-Path -LiteralPath $root) { throw 'Existing PW directory. Do not reinstall.' }
      $dirty = git -C $PSScriptRoot status --porcelain --untracked-files=all
      if ($LASTEXITCODE -or $dirty) { throw 'Use a clean checkout of the approved commit.' }
      if ((node --version) -ne 'v22.19.0' -or (pnpm --version) -ne '11.11.0') { throw 'Node 22.19.0 and pnpm 11.11.0 required.' }
    }
    if ($choice -in @('csharp','shared')) {
      if ($choice -eq 'csharp') {
        & node "$PSScriptRoot/csharp.mjs" $root $commit
        if ($LASTEXITCODE) { throw 'C# local prerequisites unavailable' }
      }
      $selected=if ($test) { [Console]::ReadLine() } else { Read-Host 'Mode [Daily] or ReadOnly' }
      if ($selected) { $mode=$selected }
      if ($mode -cnotin @('ReadOnly','Daily')) { throw 'Invalid mode' }
      if ($mode -ceq 'Daily') {
        $answer=if ($test) { [Console]::ReadLine() } else { Read-Host 'Confirm single-schema DML with DAILY' }
        if ($answer -cne 'DAILY') { throw 'Daily not confirmed' }
      }
      if ($test -and (($Frontend -eq 'js') -ne ($mode -ceq 'Daily'))) { throw 'Unapproved rehearsal mode' }
    }
    $display=if ($choice -eq 'csharp') { $mode } else { 'DML' }
    if ($choice -eq 'shared') {
      Write-Host "Install Python + TS (CRUD), C# + JS ($mode), same new DB, build both images from $commit"
    } else { Write-Host "Install $choice + $Frontend, $display, commit $commit" }
    Write-Host 'New isolated MySQL. Persistent log-bin-trust-function-creators=ON. Temporary target-schema SELECT, SHOW VIEW, TRIGGER and EVENT. Explicit approval required.'
    if (!$test -and (Read-Host 'Type APPROVED for these rights') -cne 'APPROVED') { throw 'Installation declined' }
    if ($choice -eq 'shared') {
      $mysqlVersion = (Get-Content -Raw (Join-Path $PSScriptRoot '../mysql-policy.json') | ConvertFrom-Json).managed
      foreach ($image in @("mysql:$mysqlVersion",'nginx:1.27-alpine@sha256:65645c7bb6a0661892a8b03b89d0743208a18dd2f3f17a54ef4b76fb8e2f2a10')) {
        docker --context desktop-linux pull $image
        if ($LASTEXITCODE) { throw "Failed to prepare $image" }
      }
    }
  }
  $password = if ($test) { [Console]::ReadLine() } else { Read-Host 'admin password (12–20 characters)' -MaskInput }
  if ($password.Length -lt 12 -or $password.Length -gt 20) { throw 'Use 12–20 characters for admin' }
}
$parent = Split-Path $root
if ($actionName -eq 'install') {
  if (Test-Path -LiteralPath $root) { throw 'Installation already exists. Check state before start.' }
  if (!(Test-Path -LiteralPath $parent)) { New-Item -Type Directory -Path $parent -Force | Out-Null }
}
for ($p=$root; $p; $p=Split-Path $p) {
  if ((Test-Path -LiteralPath $p) -and ((Get-Item -Force -LiteralPath $p).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Linked state directory' }
  if ($p -eq [IO.Path]::GetPathRoot($p)) { break }
}
if ($actionName -eq 'install') {
  New-Item -Type Directory -Path $root | Out-Null
  if ($IsWindows) {
    $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls $root /inheritance:r /grant:r "*${sid}:(OI)(CI)F" | Out-Null
    if ($LASTEXITCODE) { throw 'ACL failed' }
  } else { chmod 700 $root }
}
if (!(Test-Path -LiteralPath $root -PathType Container)) { throw 'Missing installation state' }
$keyPath=Join-Path $root 'key.protected'
if ($IsWindows) {
  $owner=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  $acl=Get-Acl -LiteralPath $root
  if (!$acl.AreAccessRulesProtected -or @($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference.Value -ne $owner }).Count) { throw 'Check private directory ACL' }
  if ((Test-Path -LiteralPath $keyPath) -and ((Get-Item -LiteralPath $keyPath -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Linked key file' }
  if ($actionName -eq 'install') {
    $key=[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    ConvertTo-SecureString $key -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $keyPath -NoNewline
    [IO.File]::WriteAllText((Join-Path $root 'recovery.key'),$key)
    Write-Host 'Move recovery.key to secure offline custody now.'
  } elseif ($actionName -in @('backup','update')) {
    $key=ConvertFrom-SecureString (ConvertTo-SecureString (Get-Content -LiteralPath $keyPath -Raw)) -AsPlainText
  }
}
@{commit=$commit;password=$password;key=$key;mode=$mode} | ConvertTo-Json -Compress | & node "$PSScriptRoot/operations.mjs" $actionName $Frontend.ToLowerInvariant() $root $choice
exit $LASTEXITCODE
