param([switch] $Packaged)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if ([string]::IsNullOrWhiteSpace($env:TORII_DB_PASSWORD)) {
    $secretFile = Join-Path $root '.local/pg-password'
    if (Test-Path -LiteralPath $secretFile) {
        $env:TORII_DB_PASSWORD = [IO.File]::ReadAllText($secretFile).Trim()
    }
}
if ([string]::IsNullOrWhiteSpace($env:TORII_JWT_SECRET)) {
    $secretFile = Join-Path $root '.local/jwt'
    if (Test-Path -LiteralPath $secretFile) {
        $env:TORII_JWT_SECRET = [IO.File]::ReadAllText($secretFile).Trim()
    }
}
if (!$env:TORII_DB_PASSWORD -or !$env:TORII_JWT_SECRET) {
    throw 'Cau hinh TORII_DB_PASSWORD va TORII_JWT_SECRET truoc khi khoi dong.'
}
$providerEnv = Join-Path $root '.local/provider.env'
if (Test-Path -LiteralPath $providerEnv) {
    foreach ($line in Get-Content -LiteralPath $providerEnv) {
        $trimmed = $line.Trim()
        if (-not $trimmed -or $trimmed.StartsWith('#')) { continue }
        $idx = $trimmed.IndexOf('=')
        if ($idx -gt 0) {
            $key = $trimmed.Substring(0, $idx).Trim()
            $val = $trimmed.Substring($idx + 1).Trim()
            if ($key -match '^(VNPAY|GHN|MAIL|TORII)_[A-Z0-9_]+$' -and [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($key))) {
                [Environment]::SetEnvironmentVariable($key, $val, 'Process')
            }
        }
    }
}
if ($Packaged) {
    $jar = 'backend/target/torii-backend-1.0.0-SNAPSHOT.jar'
    if (!(Test-Path -LiteralPath $jar)) { throw 'Chưa có JAR. Hãy build trước hoặc chạy không có tham số Packaged.' }
    $runtimeDir = Join-Path $root '.local/runtime'
    New-Item -ItemType Directory -Path $runtimeDir -Force | Out-Null
    $runtimeJar = Join-Path $runtimeDir ("torii-dev-$PID.jar")
    Copy-Item -LiteralPath $jar -Destination $runtimeJar
    try {
        java -jar $runtimeJar --spring.profiles.active=dev --server.address=127.0.0.1
        $backendExit = $LASTEXITCODE
    } finally {
        Remove-Item -LiteralPath $runtimeJar -ErrorAction SilentlyContinue
    }
    exit $backendExit
}
mvn.cmd -f backend/pom.xml spring-boot:run '-Dspring-boot.run.profiles=dev' '-Dspring-boot.run.arguments=--server.address=127.0.0.1'
exit $LASTEXITCODE
