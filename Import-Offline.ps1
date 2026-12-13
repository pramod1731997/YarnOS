# For the first server start only. Use a JSON backup from the single-device page.
[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$File)
$ErrorActionPreference = 'Stop'
$path = (Resolve-Path -LiteralPath $File).Path
$secure = Read-Host 'YarnOS backup password' -AsSecureString
try {
  $env:YARNOS_IMPORT_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
  & node (Join-Path $PSScriptRoot 'server\start.mjs') restore $path
  if ($LASTEXITCODE -ne 0) { throw 'Restore failed. Existing records were not replaced.' }
} finally {
  Remove-Item Env:\YARNOS_IMPORT_PASSWORD -ErrorAction SilentlyContinue
  $secure.Dispose()
}
