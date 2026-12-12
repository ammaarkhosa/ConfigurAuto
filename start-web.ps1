$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$env:VITE_API_BASE_URL = 'http://127.0.0.1:8000'
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
exit $LASTEXITCODE
