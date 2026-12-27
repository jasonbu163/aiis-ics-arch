#requires -Version 7.4
# Windows x64 同源目录包。只在本次独占副本还原、构建和解压核验。
[CmdletBinding()]
param([switch]$Build, [string]$RunId)
if (!$Build) { Write-Output 'pwsh -NoProfile -File ./platform-world/backend-csharp/scripts/package-windows.ps1 -Build -RunId local01'; return }
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
# 仅当前打包进程选源，原始配置和两份锁文件保持不变。
$source = $env:PW_SOURCE
if (!$source) { $source = 'cn' }
if ($source -cnotin 'cn','official') { throw 'PW_SOURCE must be cn or official' }
$mirror = 'https://mirrors.huaweicloud.com/repository/nuget/v3/index.json'
$nuget = if ($source -ceq 'official') { 'https://api.nuget.org/v3/index.json' } else { $mirror }
$env:pnpm_config_registry = if ($source -ceq 'official') { 'https://registry.npmjs.org/' } else { 'https://registry.npmmirror.com/' }
if ($RunId -cnotmatch '^[A-Za-z0-9][A-Za-z0-9_-]{0,47}\z' -or $RunId -match '^(CON|PRN|AUX|NUL|COM\d|LPT\d)$') { throw 'Invalid RunId' }
$repo = (Resolve-Path "$PSScriptRoot/../../..").Path
$pw = "$repo/platform-world"
$run = "$repo/.local/ARCH-BE-017/$RunId"
foreach ($dir in @("$repo/.local","$repo/.local/ARCH-BE-017")) {
    if ((Test-Path $dir) -and (Get-Item -Force $dir).LinkType) { throw 'Linked output root' }
    [void][IO.Directory]::CreateDirectory($dir)
}
New-Item -ItemType Directory -Path $run | Out-Null
$api = "$run/backend-csharp"
$js = "$run/frontend-javascript"
$out = "$run/publish"
function Get-RegularFiles($dir) {
    if ((Get-Item -LiteralPath $dir -Force).LinkType) { throw "Linked directory: $dir" }
    foreach ($item in Get-ChildItem -LiteralPath $dir -Recurse -Force) {
        if ($item.LinkType -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Linked entry: $item" }
        if (!$item.PSIsContainer) { $item }
    }
}
function Get-Digest($file) { (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash }
function Copy-Input($name) {
    $from = "$pw/$name"
    $to = "$run/$name"
    for ($item = [IO.Path]::GetFullPath($from); $item -ne $repo; $item = [IO.Path]::GetDirectoryName($item)) {
        if ((Get-Item -Force -LiteralPath $item).LinkType) { throw "Linked input: $name" }
    }
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($to))
    Copy-Item -LiteralPath $from -Destination $to
    $hash = Get-Digest $from
    if ($hash -ne (Get-Digest $to)) { throw "Source changed: $name" }
    "$hash  $name" | Add-Content "$run/sources.sha256" -Encoding utf8
}
git -C $repo rev-parse HEAD | Set-Content "$run/commit.txt"
git -C $repo status --short --untracked-files=all -- platform-world/backend-csharp platform-world/frontend-javascript platform-world/deployment/windows-csharp* | Set-Content "$run/changes.txt"
foreach ($file in 'AIIS.Backend.Api.csproj','global.json','Directory.Packages.props','NuGet.Config','packages.lock.json','packages.win-x64.lock','Program.cs','appsettings.json','read-columns.txt','scripts/package-windows.ps1') {
    Copy-Input "backend-csharp/$file"
}
foreach ($file in 'package.json','pnpm-lock.yaml','pnpm-workspace.yaml','index.html','vite.config.js') { Copy-Input "frontend-javascript/$file" }
foreach ($dir in 'backend-csharp/Common','backend-csharp/Configuration','backend-csharp/Infrastructure','backend-csharp/Maintenance','backend-csharp/app','frontend-javascript/public','frontend-javascript/scripts','frontend-javascript/src') {
    # Git 不保留已清空的 Maintenance 目录。
    if ($dir -eq 'backend-csharp/Maintenance' -and !(Test-Path -LiteralPath "$pw/$dir")) { continue }
    foreach ($file in Get-RegularFiles "$pw/$dir") {
        $name = [IO.Path]::GetRelativePath($pw,$file.FullName).Replace('\','/')
        if ($name -match '/\.|/(tests?|logs|bin|obj|node_modules|dist)/') { continue }
        if ($dir.StartsWith('backend-')) {
            if ($name -notmatch '\.cs$|/(Contract|Layout|TaskSchemas)\.json$') { continue }
        } elseif ($name -notmatch '\.(js|mjs|css|vue|json|svg)$') { continue }
        Copy-Input $name
    }
}
foreach ($file in 'windows-csharp.md','windows-csharp.zh-CN.md','windows-csharp/runtime.example.json') { Copy-Input "deployment/$file" }

# 在 -File 独立进程中清除继承的前端覆盖值，再设置公开白名单。
Get-ChildItem Env:VITE_* | Remove-Item
Remove-Item Env:NODE_OPTIONS,Env:NODE_ENV,Env:RuntimeIdentifier,Env:RuntimeIdentifiers -ErrorAction SilentlyContinue
$env:VITE_API_BASE_URL = '/api/v1'
$env:VITE_REQUEST_TIMEOUT = '10000'
$env:VITE_FRONTEND_MOCK_ENABLED = $env:VITE_LOGIN_DEMO_ACCOUNTS_ENABLED = $env:VITE_SCHEDULING_ADOPTED = 'false'
$env:VITE_SUPERVISOR_PAGE_ACCESS_JSON = $env:VITE_OPERATOR_PAGE_ACCESS_JSON = '[]'
$env:VITE_SYSTEM_NAME_ZH_CN = $env:VITE_SYSTEM_NAME_EN_US = 'AIIS'
$env:VITE_BRAND_LOGO_FILE = 'demo-organization-logo.svg'
$env:VITE_BRAND_LOGO_ALIGN = 'center'
$env:VITE_BRAND_GLOW_LEFT = 'light'
$env:VITE_BRAND_GLOW_CENTER = $env:VITE_BRAND_GLOW_RIGHT = 'accent'
Push-Location $js
try {
    if ((node --version) -notmatch '^v22\.' -or (pnpm --version) -ne '11.11.0') { throw 'Node 22 and pnpm 11.11.0 required' }
    pnpm install --frozen-lockfile
    pnpm check:access --mode production
    pnpm build
    $foundApi = $false
    foreach ($file in Get-RegularFiles "$js/dist") {
        $name = [IO.Path]::GetRelativePath("$js/dist",$file.FullName).Replace('\','/')
        if ($name -cnotmatch '^(index\.html|icons\.svg|favicon\.svg|assets/[\w.-]+\.(js|css|svg))$') { throw "Unexpected web file: $name" }
        $body = [IO.File]::ReadAllText($file.FullName)
        # Axios 仅在没有浏览器时回退到裸 origin。仍拒绝带端口或路径的开发目标。
        if (($body -replace 'window\.location\.href\|\|"http://localhost"','') -match 'https?://(localhost|127\.0\.0\.1|backend:)|VITE_PROXY_TARGET|sourceMappingURL=|BEGIN .*PRIVATE KEY|AIIS_RUNTIME_CONFIG|SigningKeyBase64') { throw "Unsafe web content: $name" }
        if ($body.Contains('/api/v1')) { $foundApi = $true }
    }
    if (!$foundApi -or !(Test-Path dist/index.html)) { throw 'Missing frontend' }
} finally { Pop-Location }
Push-Location $api
try {
    $config = [xml](Get-Content -Raw NuGet.Config)
    if (@($config.configuration.packageSources.add).Count -ne 1 -or !$config.configuration.packageSources.SelectSingleNode('clear')) { throw 'Unexpected sources' }
    if ((dotnet --version) -ne '10.0.403' -or $config.configuration.packageSources.add.value -cne $mirror) { throw 'Check SDK and NuGet source' }
    dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --source $nuget --locked-mode
    # -r 只设 RuntimeIdentifiers。显式固定单数属性，避免锁中混入构建机 RID。
    $env:RuntimeIdentifier = 'win-x64'
    dotnet restore AIIS.Backend.Api.csproj --configfile NuGet.Config --source $nuget -r win-x64 -p:SelfContained=true -p:Configuration=Release --lock-file-path packages.win-x64.lock --locked-mode
    dotnet publish AIIS.Backend.Api.csproj -c Release -r win-x64 --self-contained true --no-restore -o $out
} finally { Pop-Location }

# SDK 的构建元数据、调试符号及 IIS 配置不随前台版交付。
foreach ($name in 'NuGet.Config','global.json','AIIS.Backend.Api.pdb','web.config','AIIS.Backend.Api.staticwebassets.endpoints.json') {
    if (Test-Path "$out/$name") { Remove-Item -LiteralPath "$out/$name" }
}
Copy-Item -Recurse -LiteralPath "$js/dist" -Destination "$out/wwwroot"
Copy-Item "$run/deployment/windows-csharp*.md" $out
Copy-Item "$run/deployment/windows-csharp/runtime.example.json" $run
foreach ($name in 'AIIS.Backend.Api.exe','AIIS.Backend.Api.dll','AIIS.Backend.Api.deps.json','AIIS.Backend.Api.runtimeconfig.json','appsettings.json','read-columns.txt','coreclr.dll','hostfxr.dll','hostpolicy.dll','wwwroot/index.html','windows-csharp.md','windows-csharp.zh-CN.md') {
    if (!(Test-Path "$out/$name" -PathType Leaf)) { throw "Incomplete publish: $name" }
}
function Get-Manifest($root) {
    foreach ($file in Get-RegularFiles $root | Sort-Object FullName) {
        $path = [IO.Path]::GetRelativePath($root,$file.FullName).Replace('\','/')
        if ($path -cnotmatch '^([\w.-]+\.dll|AIIS\.Backend\.Api\.(exe|deps\.json|runtimeconfig\.json)|createdump\.exe|appsettings\.json|read-columns\.txt|windows-csharp(\.zh-CN)?\.md|Common/Contracts/TaskSchemas\.json|app/(\w+/)+(Contract|Layout)\.json|wwwroot/(index\.html|icons\.svg|favicon\.svg|assets/[\w.-]+\.(js|css|svg)))$' -or
            $path -match '(^|\.)Tests?\.|TestHost|\.secrets\.') { throw "Unexpected output: $path" }
        [pscustomobject]@{ Path = $path; Size = $file.Length; SHA256 = Get-Digest $file.FullName }
    }
}
$settings = Get-Content -Raw "$out/appsettings.json" | ConvertFrom-Json
if ($settings.PSObject.Properties.Name | Where-Object { $_ -notin 'Urls','Modules','Auth','BusinessTimeZone','LoggingOptions','Logging' }) { throw 'Unexpected settings' }
if ((Get-Content -Raw "$out/appsettings.json") -match 'password|secret|connectionstring|signingkey|bindingkey') { throw 'Unsafe settings' }
foreach ($line in Get-Content "$run/sources.sha256") {
    $hash,$name = $line -split '  ',2
    if ($hash -ne (Get-Digest "$pw/$name") -or $hash -ne (Get-Digest "$run/$name")) { throw "Input changed: $name" }
}
$manifest = Get-Manifest $out
$manifest | Export-Csv "$run/manifest.csv" -NoTypeInformation
$zip = "$run/AIIS-PW-csharp-js-win-x64.zip"
$partial = "$run/archive.partial"
[IO.Compression.ZipFile]::CreateFromDirectory($out,$partial)
[IO.Compression.ZipFile]::ExtractToDirectory($partial,"$run/verify")
if (Compare-Object $manifest (Get-Manifest "$run/verify") -Property Path,Size,SHA256 -CaseSensitive) { throw 'ZIP contents differ' }
Get-Digest $partial | Set-Content "$zip.sha256" -Encoding ascii
Move-Item -LiteralPath $partial -Destination $zip
Write-Output "Verified $($manifest.Count) files: $zip"
