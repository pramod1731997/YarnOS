# YarnOS 3.2 Windows backup receiver. Run this file under your normal user account.
# The task reads only the latest encrypted file. Never enter a login or decryption password here.
[CmdletBinding()]
param([switch]$Pull,[string]$Server,[string]$Folder)
$ErrorActionPreference = 'Stop'
$base = Join-Path $env:LOCALAPPDATA 'YarnOS\Receiver'
$configPath = Join-Path $base 'settings.json'
$scriptPath = Join-Path $base 'Backup-YarnOS.ps1'
$account = [Security.Principal.WindowsIdentity]::GetCurrent()
$name = 'YarnOS-Nightly-' + $account.User.Value

function Receive-YarnOSArchive($Config) {
    $url = [uri]$Config.Website
    if ($url.Scheme -ne 'https' -or $url.UserInfo -or $url.PathAndQuery -ne '/' -or $url.Fragment) {
        throw 'Enter the exact HTTPS website root.'
    }
    $encrypted = ConvertTo-SecureString -String $Config.Protected
    $secret = [Net.NetworkCredential]::new('', $encrypted).Password
    if ($secret -cnotmatch '^[0-9a-f]{64}$') { throw 'Invalid pairing code.' }
    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $client = [System.Net.Http.HttpClient]::new($handler)
    $temp = Join-Path $Config.Folder ([guid]::NewGuid().ToString() + '.tmp')
    try {
        $client.DefaultRequestHeaders.Authorization = [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $secret)
        $response = $client.GetAsync([uri]::new($url,'/api/pc-copy')).GetAwaiter().GetResult()
        if ([int]$response.StatusCode -ne 200) { throw "Backup failed with HTTP $([int]$response.StatusCode). Check your pairing." }
        $expected = @($response.Headers.GetValues('X-YarnOS-SHA256'))[0]
        if ($expected -notmatch '^[0-9a-f]{64}$') { throw 'Missing backup checksum.' }
        [IO.File]::WriteAllBytes($temp, $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult())
        if ((Get-FileHash -Path $temp -Algorithm SHA256).Hash -ne $expected) { throw 'Download failed its checksum.' }
        $info = [IO.File]::ReadAllText($temp) | ConvertFrom-Json
        if ($info.format -ne 'YarnOS32' -or !$info.wrapped -or !$info.payload) { throw 'Unexpected backup format.' }
        $stamp = [DateTimeOffset]::Parse($info.date).UtcDateTime
        $dest = Join-Path $Config.Folder ('YarnOS-' + $stamp.ToString('yyyyMMdd-HHmmss') + '-' + $expected.Substring(0,12) + '.json')
        if (Test-Path -LiteralPath $dest) {
            if ((Get-FileHash -LiteralPath $dest).Hash -ne $expected) { throw 'Existing copy differs. Keep both for review.' }
        } else {
            [IO.File]::Move($temp, $dest)
        }
        Add-Content -LiteralPath (Join-Path $base 'backup.log') -Value "$(Get-Date -Format s) OK $dest"
        Write-Host "Saved and checked $dest"
        if ($stamp -lt [datetime]::UtcNow.AddHours(-28)) { throw 'Latest server copy is old. Check YarnOS Backups.' }
    } finally {
        $client.Dispose()
        if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp }
    }
}

Add-Type -AssemblyName System.Net.Http
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
if ($Pull) {
    try {
        Receive-YarnOSArchive (Get-Content -Raw -LiteralPath $configPath | ConvertFrom-Json)
    } catch {
        Add-Content -LiteralPath (Join-Path $base 'backup.log') -Value "$(Get-Date -Format s) Failed. Check connection, disk space, server copy and pairing."
        throw
    }
    exit 0
}

if (!$Server) { $Server = Read-Host 'Enter the exact YarnOS HTTPS website address' }
if (!$Folder) { $Folder = Read-Host 'Full destination folder, for example D:\YarnOS-Backups' }
if ($Folder -notmatch '^[A-Za-z]:\\') { throw 'Select a folder on your local drive.' }
$Folder = [IO.Path]::GetFullPath($Folder)
Write-Host "Verify the address before entering the pairing code: $Server"
$code = Read-Host 'PC pairing code from YarnOS Backups' -AsSecureString
$settings = [pscustomobject]@{Website=$Server;Folder=$Folder;Protected=(ConvertFrom-SecureString $code)}
[IO.Directory]::CreateDirectory($base) | Out-Null
[IO.Directory]::CreateDirectory($Folder) | Out-Null
Receive-YarnOSArchive $settings
if ($PSCommandPath -ne $scriptPath) { Copy-Item -LiteralPath $PSCommandPath -Destination $scriptPath -Force }
$settings | ConvertTo-Json | Set-Content -LiteralPath $configPath -Encoding UTF8
$action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -Argument ('-NoProfile -NonInteractive -File "' + $scriptPath + '" -Pull')
$night = New-ScheduledTaskTrigger -Daily -At '01:15'
$login = New-ScheduledTaskTrigger -AtLogOn -User $account.Name
$who = New-ScheduledTaskPrincipal -UserId $account.Name -LogonType Interactive -RunLevel Limited
$options = New-ScheduledTaskSettingsSet -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 15) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -Action $action -Trigger @($night,$login) -TaskName $name -Principal $who -Settings $options -Force | Out-Null
Write-Host "Scheduled at 01:15 and on sign-in. Log: $base\backup.log"
