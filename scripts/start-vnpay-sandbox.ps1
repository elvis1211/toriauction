param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$local = Join-Path $root '.local'
$domainFile = Join-Path $local 'vnpay-sandbox-origin.txt'
$relayPort = 8784
$backendPort = 8184

if (!(Test-Path -LiteralPath $domainFile -PathType Leaf)) {
    throw 'Lưu địa chỉ HTTPS ngrok của Torii trong .local/vnpay-sandbox-origin.txt trước khi chạy.'
}
$origin = $null
$savedOrigin = [IO.File]::ReadAllText($domainFile).Trim()
if (![Uri]::TryCreate($savedOrigin, [UriKind]::Absolute, [ref]$origin) -or
    $origin.Scheme -ne 'https' -or !$origin.IsDefaultPort -or
    $origin.HostNameType -ne [UriHostNameType]::Dns -or $origin.AbsolutePath -ne '/' -or
    $origin.UserInfo -or $origin.Query -or $origin.Fragment) {
    throw 'Địa chỉ ngrok phải là một tên miền HTTPS, ví dụ https://ten-mien.ngrok-free.dev.'
}
$publicOrigin = $origin.GetLeftPart([UriPartial]::Authority)
$ipnUrl = $publicOrigin + '/api/v1/payments/vnpay/ipn'
$jar = Join-Path $root 'backend/target/torii-backend-1.0.0-SNAPSHOT.jar'
if (!(Test-Path -LiteralPath $jar -PathType Leaf)) { throw 'Hãy build JAR backend Torii trước khi chạy VNPAY Sandbox.' }

function Test-LocalPort([int] $Port) {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $client.Connect('127.0.0.1', $Port)
        return $true
    } catch [Net.Sockets.SocketException] {
        return $false
    } finally {
        $client.Dispose()
    }
}

if (Test-LocalPort $backendPort) {
    throw 'Backend Torii đang chạy trên cổng 8184. Dừng bằng Ctrl+C trong cửa sổ backend rồi chạy lại lệnh này.'
}
if (Test-LocalPort $relayPort) { throw 'Cổng chuyển tiếp Torii 8784 đang được sử dụng.' }

$node = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$ngrok = (Get-Command ngrok.exe -CommandType Application | Select-Object -First 1).Source
$relayLog = Join-Path $local "vnpay-relay-$PID.log"
$ngrokLog = Join-Path $local "vnpay-tunnel-$PID.log"
$previousIpn = $env:VNPAY_IPN_URL
$relay = $null
$tunnel = $null
$backendExit = 1

try {
    $relay = Start-Process -FilePath $node -ArgumentList @('scripts/vnpay-ipn-relay.mjs', $relayPort) `
        -WorkingDirectory $root -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $relayLog -RedirectStandardError ("$relayLog.stderr")
    $ready = $false
    for ($attempt = 0; $attempt -lt 40 -and !$relay.HasExited; $attempt++) {
        if (Test-LocalPort $relayPort) { $ready = $true; break }
        Start-Sleep -Milliseconds 250
    }
    if (!$ready) { throw "Bộ chuyển tiếp IPN chưa khởi động được. Xem $relayLog.stderr" }

    $ngrokArguments = @('http', "127.0.0.1:$relayPort", "--url=$publicOrigin",
        '--traffic-policy-file=scripts/vnpay-ipn-ngrok-policy.yml', '--inspect=false', '--log=stdout', '--log-format=json')
    $tunnel = Start-Process -FilePath $ngrok -ArgumentList $ngrokArguments `
        -WorkingDirectory $root -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $ngrokLog -RedirectStandardError ("$ngrokLog.stderr")
    $ready = $false
    for ($attempt = 0; $attempt -lt 80 -and !$tunnel.HasExited -and !$relay.HasExited; $attempt++) {
        foreach ($line in Get-Content -LiteralPath $ngrokLog -ErrorAction SilentlyContinue) {
            $entry = ConvertFrom-Json -InputObject $line -ErrorAction SilentlyContinue
            $localAddress = if ($entry.addr -is [string]) { $entry.addr } else {
                "$($entry.addr.Scheme)://$($entry.addr.Host)"
            }
            if ($entry.msg -eq 'started tunnel' -and $entry.url -eq $publicOrigin -and
                $localAddress -eq "http://127.0.0.1:$relayPort") {
                $ready = $true
                break
            }
        }
        if ($ready) { break }
        Start-Sleep -Milliseconds 250
    }
    if (!$ready) { throw "Không mở được đường dẫn IPN của Torii. Xem $ngrokLog và $ngrokLog.stderr" }

    $env:VNPAY_IPN_URL = $ipnUrl
    Write-Output "Torii đang nhận IPN Sandbox tại $ipnUrl"
    & (Join-Path $PSScriptRoot 'start-backend.ps1') -Packaged
    $backendExit = $LASTEXITCODE
} finally {
    $env:VNPAY_IPN_URL = $previousIpn
    foreach ($process in @($tunnel, $relay)) {
        if ($null -ne $process -and !$process.HasExited) {
            Stop-Process -InputObject $process -ErrorAction SilentlyContinue
            [void]$process.WaitForExit(3000)
        }
    }
}
exit $backendExit
