$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$env:VITE_TORII_DEMO = 'false'
$env:TORII_DEMO_SERVER = 'false'
$env:VITE_USE_MOCK_API = 'false'
$env:VITE_API_BASE_URL = '/api/v1'
npm.cmd run dev
exit $LASTEXITCODE
