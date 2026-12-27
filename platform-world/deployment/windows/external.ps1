# Win11 外置 MySQL。仅管理应用，不启停数据库。
[CmdletBinding()]
param(
  [Parameter(Position=0)][ValidateSet('help','check','attach','init-db','bootstrap','deploy','update','update-backend','update-ports','update-web','rollback','start','stop','status')][string]$Action='help',
  [Parameter(Position=1)][ValidateSet('python-ts','csharp-js')][string]$Pair,
  [switch]$ReadOnly,
  [string]$DbHost,
  [ValidateRange(1,65535)][int]$Port
)
$ErrorActionPreference='Stop'
if ($Action -eq 'help') {
  Write-Output 'external.ps1 check [-DbHost name] [-Port 3306] | attach | init-db | bootstrap | deploy/update/update-backend/update-ports/update-web/rollback/start python-ts|csharp-js [-ReadOnly] | stop | status'
  exit 0
}
if (!$IsWindows -or $PSVersionTable.PSVersion -lt [version]'7.4') { throw 'Windows PowerShell 7.4+ required' }
if (($Action -in @('deploy','update','update-backend','update-ports','update-web','rollback','start')) -ne [bool]$Pair) { throw 'Specify a pair for deploy, update, rollback or start only' }
if ($ReadOnly -and ($Action -ne 'deploy' -or $Pair -ne 'csharp-js')) { throw 'ReadOnly only applies to deploy csharp-js' }
if ($Action -notin @('check','attach') -and ($PSBoundParameters.ContainsKey('DbHost') -or $PSBoundParameters.ContainsKey('Port'))) { throw 'Host and port are fixed at check' }
$site=Join-Path $env:LOCALAPPDATA 'AIIS/PW-External'
if (!(Test-Path -LiteralPath $site)) {
  if ($Action -notin @('check','attach')) { throw 'Run check first' }
  New-Item -Type Directory -Path $site | Out-Null
  $sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
  icacls $site /inheritance:r /grant:r "*${sid}:(OI)(CI)F" | Out-Null
  if ($LASTEXITCODE) { throw 'ACL failed' }
}
$acl=Get-Acl -LiteralPath $site
if (((Get-Item -LiteralPath $site).Attributes -band [IO.FileAttributes]::ReparsePoint) -or !$acl.AreAccessRulesProtected -or
  @($acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference.Value -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value }).Count) { throw 'Private site ACL required' }
$req=@{action=$Action.ToLowerInvariant();pair="$Pair".ToLowerInvariant();hostName=$DbHost;port=$Port;readOnly=[bool]$ReadOnly}
if ($Action -in @('check','attach','init-db','bootstrap','deploy','update','update-backend','update-ports','update-web')) {
  $req.commit=git -C $PSScriptRoot rev-parse HEAD
  if ($LASTEXITCODE -or $req.commit -notmatch '^[a-f0-9]{40}$') { throw 'Missing Git commit' }
  $dirty=git -C $PSScriptRoot status --porcelain --untracked-files=all
  if ($LASTEXITCODE -or $dirty) { throw 'Use a clean checkout' }
}
if ($Action -eq 'attach') { $req.uuid=Read-Host 'Verified UUID of the already initialized pw_ics server' }
if ($Action -eq 'init-db') {
  $state=Get-Content (Join-Path $site 'external.json') -Raw | ConvertFrom-Json
  Write-Host "Target $($state.hostName):$($state.port)/pw_ics UUID $($state.uuid)"
  if ((Read-Host 'Confirm approved empty database, paused writers and DBA present with INIT pw_ics') -cne 'INIT pw_ics') { throw 'Cancelled' }
  $req.migration=Read-Host 'pw_ics_mig password' -MaskInput
}
if ($Action -in @('check','attach','init-db','bootstrap')) { $req.app=Read-Host 'pw_ics_app password' -MaskInput }
if ($Action -in @('init-db','bootstrap')) { $req.admin=Read-Host 'New admin password (12-20 characters)' -MaskInput }
if ($ReadOnly) { $req.reader=Read-Host 'pw_ics_ro password' -MaskInput }
$OutputEncoding=[System.Text.UTF8Encoding]::new($false)
$req | ConvertTo-Json -Compress | & node "$PSScriptRoot/external.mjs" $site
exit $LASTEXITCODE
