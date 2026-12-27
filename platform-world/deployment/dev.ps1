# PowerShell 7，参数与 dev.sh 一致。
& node (Join-Path $PSScriptRoot 'dev.mjs') @args
exit $LASTEXITCODE
