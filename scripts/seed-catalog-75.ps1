param(
    [string]$Database = 'torii_db',
    [int]$Port = 5544,
    [switch]$SkipBackup
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root

$pg = 'C:/Program Files/PostgreSQL/17/bin'
$psql = Join-Path $pg 'psql.exe'
$pgDump = Join-Path $pg 'pg_dump.exe'
$env:PGCLIENTENCODING = 'UTF8'
$env:PGPASSWORD = (Get-Content -LiteralPath '.local/pg-password' -Raw).Trim()
$target = @('-h', '127.0.0.1', '-p', "$Port", '-U', 'torii_app', '-d', $Database)

# 1. Verify all local image files referenced by torii-catalog-75.json exist on disk
$catalog = Get-Content -LiteralPath 'scripts/data/torii-catalog-75.json' -Raw -Encoding UTF8 | ConvertFrom-Json
if ($catalog.Count -ne 75) {
    throw "Expected 75 products in scripts/data/torii-catalog-75.json, found $($catalog.Count)"
}
foreach ($item in $catalog) {
    foreach ($img in $item.images) {
        if ($img -match '^https?://') {
            throw "External hotlink forbidden: $img"
        }
        $localPath = Join-Path 'frontend/public' ($img.TrimStart('/').Replace('/', '\'))
        if (!(Test-Path -LiteralPath $localPath)) {
            throw "Missing local image file: $localPath"
        }
    }
}
Write-Output "Verified all 75 catalog items and local image files exist on disk."

# 2. Backup target database before seeding
if (-not $SkipBackup) {
    $snapshot = '.local/pre-catalog75-' + (Get-Date -Format 'yyyyMMddHHmmss') + '.dump'
    & $pgDump @target -Fc -f $snapshot
    if ($LASTEXITCODE -ne 0) { throw "Database backup failed." }
    Write-Output "Backup saved: $snapshot"
}

# 3. Apply idempotent SQL seed
& $psql -X @target -v ON_ERROR_STOP=1 -f 'scripts/torii-catalog-75.sql'
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output "Idempotent 75-product catalog seed applied successfully to $Database (port $Port)."
