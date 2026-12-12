$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
npm.cmd ci
if ($LASTEXITCODE) { exit $LASTEXITCODE }
if (-not (Test-Path '.venv/Scripts/python.exe')) {
    python -m venv .venv
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
& ./.venv/Scripts/python.exe -m pip install -r backend/requirements.txt -c backend/constraints-windows-py313.txt
if ($LASTEXITCODE) { exit $LASTEXITCODE }
$env:DATABASE_URL = 'sqlite:///./configurauto.db'
Set-Location backend
& ../.venv/Scripts/python.exe -m scripts.migrate
if ($LASTEXITCODE) { exit $LASTEXITCODE }
& ../.venv/Scripts/python.exe -m scripts.seed
exit $LASTEXITCODE
