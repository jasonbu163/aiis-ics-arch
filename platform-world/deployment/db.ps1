# Invoke the prepared Python maintenance environment without invoking deployment tools.
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Join-Path $PSScriptRoot '../backend-python')
try {
    if (-not (Get-Command uv -CommandType Application -ErrorAction SilentlyContinue)) {
        [Console]::Error.WriteLine('Prepare uv first.')
        exit 127
    }
    if (-not (Test-Path -LiteralPath '.venv/Scripts/python.exe' -PathType Leaf)) {
        [Console]::Error.WriteLine('Prepare backend-python/.venv first.')
        exit 2
    }
    & uv run --offline --no-sync --no-python-downloads python scripts/maintenance/db.py @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
