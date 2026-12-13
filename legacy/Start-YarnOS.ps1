# Windows PowerShell 5.1 or PowerShell 7. Run in a dedicated terminal.
[CmdletBinding()]
param(
    [string]$ProjectPath = (Join-Path $env:USERPROFILE 'YarnOS'),
    [switch]$Stop,
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
$server = $null
$insideProject = $false
$address = 'https://localhost:7289'
$settings = Join-Path $env:LOCALAPPDATA 'YarnOS'
$repository = 'https://github.com/pramod1731997/YarnOS.git'

function New-YarnSecret {
    $bytes = New-Object byte[] 24
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($bytes) } finally { $generator.Dispose() }
    return [BitConverter]::ToString($bytes).Replace('-', '')
}

function Require-YarnSuccess([string]$message) {
    if ($LASTEXITCODE -ne 0) { throw $message }
}

function Get-YarnPassword {
    $file = Join-Path $settings 'postgres.dpapi'
    if (!(Test-Path -LiteralPath $file)) {
        $secret = ConvertTo-SecureString (New-YarnSecret) -AsPlainText -Force
        ConvertFrom-SecureString $secret | Out-File -LiteralPath $file -Encoding ascii -NoClobber
    }
    $encrypted = (Get-Content -LiteralPath $file -Raw).Trim()
    $stored = ConvertTo-SecureString -String $encrypted
    return [System.Net.NetworkCredential]::new('yarnos', $stored).Password
}

try {
    if ((Test-Path (Join-Path $PSScriptRoot 'backend\YarnOS.csproj')) -and !$PSBoundParameters.ContainsKey('ProjectPath')) {
        $ProjectPath = $PSScriptRoot
    }
    Write-Host "YarnOS folder: $ProjectPath"
    $missing = @()
    if (!(Get-Command git.exe -ErrorAction SilentlyContinue)) { $missing += 'Git.Git' }
    if (!(Get-Command docker.exe -ErrorAction SilentlyContinue)) { $missing += 'Docker.DockerDesktop' }
    if (!(Get-Command dotnet.exe -ErrorAction SilentlyContinue) -or !(dotnet --list-sdks | Select-String '^10\.')) {
        $missing += 'Microsoft.DotNet.SDK.10'
    }
    if ($missing.Count) {
        Write-Host 'Install these missing components in PowerShell:'
        foreach ($package in $missing) { Write-Host "winget install --exact --id $package" }
        throw 'Reopen PowerShell after installing. Start Docker Desktop and run this script again.'
    }
    docker compose version
    Require-YarnSuccess 'Docker Compose v2 is required.'
    $engine = docker info --format '{{.OSType}}'
    Require-YarnSuccess 'Open Docker Desktop, wait for Engine running, then retry.'
    if ($engine -ne 'linux') { throw 'Select Linux containers in Docker Desktop.' }
    if ($CheckOnly) { Write-Host 'Prerequisites ready.'; return }

    if ((Test-Path -LiteralPath $ProjectPath) -and !(Test-Path -LiteralPath (Join-Path $ProjectPath '.git'))) {
        throw 'The selected folder already exists. Choose a new folder using -ProjectPath.'
    }
    if (!(Test-Path -LiteralPath $ProjectPath)) {
        if ($Stop) { throw 'Choose the existing project folder with -ProjectPath.' }
        Write-Host 'Cloning your private repository. Sign in to GitHub if prompted.'
        git clone --branch main $repository $ProjectPath
        Require-YarnSuccess 'GitHub clone failed. Check access to pramod1731997/YarnOS.'
    }
    Push-Location -LiteralPath $ProjectPath
    $insideProject = $true
    $origin = git remote get-url origin
    if ($origin -notin @($repository, 'https://github.com/pramod1731997/YarnOS', 'git@github.com:pramod1731997/YarnOS.git')) {
        throw 'Expected your pramod1731997/YarnOS checkout. Choose its folder with -ProjectPath.'
    }
    if (!(Test-Path 'compose.yaml') -or !(Test-Path 'database\local.psql') -or !(Test-Path 'backend\YarnOS.csproj')) {
        throw 'Missing setup files. Check the project folder and update your checkout with git pull --ff-only.'
    }
    if (!(Test-Path -LiteralPath $settings)) { New-Item -ItemType Directory -Path $settings | Out-Null }
    if ($Stop) {
        $env:YARNOS_DB_PASSWORD = 'unused-for-stop'
        docker compose -p yarnos-local -f compose.yaml stop db
        Require-YarnSuccess 'Database stop failed.'
        return
    }
    if (Get-NetTCPConnection -LocalPort 7289 -State Listen -ErrorAction SilentlyContinue) {
        throw "Port 7289 is occupied. Check $address or stop the previous server first."
    }
    Write-Host 'Building the website and account server...'
    dotnet build backend\YarnOS.csproj -c Release
    Require-YarnSuccess 'Build failed. Check the .NET 10 SDK and access to NuGet.'
    dotnet dev-certs https --trust
    Require-YarnSuccess 'The localhost HTTPS certificate needs to be trusted for this Windows user.'

    Write-Host 'Starting the local PostgreSQL database...'
    $env:YARNOS_DB_PASSWORD = Get-YarnPassword
    docker compose -p yarnos-local -f compose.yaml up -d --wait db
    Require-YarnSuccess 'Database startup failed. Check Docker Desktop and port 55432.'
    docker compose -p yarnos-local -f compose.yaml exec -T db psql -X -U yarnos -d yarnos -f /schema/local.psql
    Require-YarnSuccess 'Database preparation failed. Keep the existing volume for recovery.'

    $env:ConnectionStrings__YarnOS = "Host=127.0.0.1;Port=55432;Database=yarnos;Username=yarnos;Password=$env:YARNOS_DB_PASSWORD"
    $env:YARNOS_SETUP = (New-YarnSecret).Substring(0,24)
    $outLog = Join-Path $settings 'server.log'
    $errLog = Join-Path $settings 'server-error.log'
    $server = Start-Process -FilePath 'dotnet.exe' -ArgumentList @('backend\bin\Release\net10.0\YarnOS.dll','--urls',$address) -NoNewWindow -PassThru -RedirectStandardOutput $outLog -RedirectStandardError $errLog
    $state = $null
    $reason = 'No response'
    for ($attempt=0; $attempt -lt 30; $attempt++) {
        Start-Sleep -Seconds 1
        if ($server.HasExited) { throw "Server exited. Check $errLog and $outLog" }
        try {
            $state = Invoke-RestMethod -Method Post -Uri "$address/access" -Headers @{'X-YarnOS'='1'} -ContentType 'application/json' -Body '{"action":"init"}' -TimeoutSec 4
            if ($state.ownerExists -is [bool]) { break }
        } catch {
            $reason = $_.Exception.Message
            if ($_.Exception.Response) { break }
        }
    }
    if ($state.ownerExists -isnot [bool]) { throw "Account service failed: $reason. Check $outLog and $errLog" }
    Write-Host "YarnOS ready at $address" -ForegroundColor Green
    if (!$state.ownerExists) {
        Write-Host "Owner setup key: $env:YARNOS_SETUP" -ForegroundColor Yellow
        Write-Host 'Use this key once on the setup screen. Keep it private.'
    }
    Write-Host 'Leave this window open. Press Ctrl+C here to stop the website.'
    Start-Process $address
    while (!$server.WaitForExit(500)) { Start-Sleep -Milliseconds 50 }
    if ($server.ExitCode -ne 0) { throw "Server stopped. Check $errLog and $outLog" }
} finally {
    if ($server -and !$server.HasExited) { $server.Kill() }
    if ($insideProject) { Pop-Location }
    Remove-Item Env:\YARNOS_DB_PASSWORD,Env:\YARNOS_SETUP,Env:\ConnectionStrings__YarnOS -ErrorAction SilentlyContinue
}
