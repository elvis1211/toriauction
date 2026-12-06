param([ValidateSet('Seed','Verify')][string] $Step = 'Verify')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$pg = 'C:/Program Files/PostgreSQL/17/bin'
$env:PGCLIENTENCODING = 'UTF8'
$env:PGPASSWORD = (Get-Content -LiteralPath .local/pg-password -Raw).Trim()
$target = @('-h','127.0.0.1','-p','5544','-U','torii_app','-d','torii_db')
$psql = Join-Path $pg 'psql.exe'
if ($Step -eq 'Seed') {
    $models = Import-Csv -LiteralPath scripts/data/torii-dev-models.tsv -Delimiter ([char]9) -Encoding utf8
    foreach ($model in $models) {
        if ($model.slug -notmatch '^[a-z0-9]+$' -or !(Test-Path -LiteralPath ("frontend/public/images/qa-catalog/" + $model.slug + ".webp"))) {
            throw 'Thiếu ảnh minh họa hợp lệ cho catalog QA.'
        }
    }
    $passwordFile = '.local/torii-dev-qa-password.txt'
    if (!(Test-Path -LiteralPath $passwordFile)) {
        'Torii-QA-' + [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(20)) |
            Set-Content -LiteralPath $passwordFile -NoNewline
    }
    $env:TORII_DEV_QA_PASSWORD = (Get-Content -LiteralPath $passwordFile -Raw).Trim()
    if ($env:TORII_DEV_QA_PASSWORD.Length -lt 16) { throw 'Mật khẩu QA phải có tối thiểu 16 ký tự.' }
    $snapshot = '.local/pre-dev-catalog-' + (Get-Date -Format 'yyyyMMddHHmmssfff') + '.dump'
    & (Join-Path $pg 'pg_dump.exe') @target -Fc -f $snapshot
    if ($LASTEXITCODE) { throw 'Sao lưu torii_db thất bại.' }
    $contents = @(& (Join-Path $pg 'pg_restore.exe') --list $snapshot)
    if ($LASTEXITCODE -or !($contents -match 'TABLE DATA public products')) {
        throw 'Không xác minh được bản sao lưu torii_db.'
    }
    Write-Output ("Bản sao lưu " + $snapshot)
    & $psql -X @target -v ON_ERROR_STOP=1 -f scripts/torii-development-catalog.sql
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
}
& $psql -X @target -v ON_ERROR_STOP=1 -f scripts/torii-development-verify.sql
exit $LASTEXITCODE
