#Requires -RunAsAdministrator
# Run from the Windows factory PC in elevated PowerShell. Use PowerShell 7.2+ with Windows PKI or OpenSSL 3.
# This creates a dedicated CA. Keep its encrypted private key off the tablet.
[CmdletBinding()]
param(
 [Parameter(Mandatory)][ipaddress]$Address,
 [string]$HostName,
 [string]$DataDir = "$env:USERPROFILE\YarnOS-data",
 [ValidateRange(1,65535)][int]$Port = 8787
)
$ErrorActionPreference = 'Stop'
$ip = $Address.IPAddressToString
if ($Address.AddressFamily -ne 'InterNetwork' -or $ip -notmatch '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)') {
 throw 'Use a static private IPv4 address.'
}
$nic = @(Get-NetIPAddress -IPAddress $ip -AddressFamily IPv4 -AddressState Preferred)
if ($nic.Count -ne 1 -or $nic[0].PrefixOrigin -ne 'Manual') { throw 'Set a static IP on one local interface before continuing.' }
$nic = $nic[0]
$profile = Get-NetConnectionProfile -InterfaceIndex $nic.InterfaceIndex
if ($profile.NetworkCategory -ne 'Private') { throw 'This interface must use the Private profile.' }
$prefix = $nic.PrefixLength
$minimum = if ($ip.StartsWith('10.')) { 8 } elseif ($ip.StartsWith('172.')) { 12 } else { 16 }
if ($prefix -lt $minimum -or $prefix -gt 30) { throw 'Check the LAN subnet mask.' }
$octets = $Address.GetAddressBytes()
for ($i=0; $i -lt 4; $i++) {
 $bits = [Math]::Min(8,[Math]::Max(0,([int]$prefix - 8*$i)))
 $octets[$i] = $octets[$i] -band (255 -shl (8-$bits))
}
$subnet = ($octets -join '.') + '/' + $prefix
$san = "IP:$ip"
if ($HostName) {
 if ($HostName -notmatch '^(?=.{1,253}$)[A-Za-z0-9]([A-Za-z0-9.-]*[A-Za-z0-9])?$' -or
     [Uri]::CheckHostName($HostName) -ne 'Dns' -or
     $ip -notin ([Net.Dns]::GetHostAddresses($HostName) | ForEach-Object { $_.IPAddressToString })) {
   throw 'The factory DNS hostname must resolve to the selected private IP.'
 }
 $san += ",DNS:$HostName"
}
# PowerShell 7.2+ can use Windows PKI and .NET's PEM export without additional tools.
$native = $PSVersionTable.PSVersion -ge [version]'7.2' -and
          $null -ne (Get-Command New-SelfSignedCertificate -ErrorAction SilentlyContinue) -and
          $null -ne (Get-Command Export-PfxCertificate -ErrorAction SilentlyContinue)
if (-not $native) {
 $openssl = (Get-Command openssl.exe -CommandType Application -ErrorAction Stop).Source
 if ((& $openssl version) -notmatch '^OpenSSL 3\.') { throw 'Use PowerShell 7.2+ with Windows PKI or OpenSSL 3.' }
}
function New-FactoryCertificates {
 $secret = Read-Host 'Choose a strong password for the CA archive' -AsSecureString
 if ($secret.Length -lt 16) { throw 'Use at least 16 characters for the CA archive.' }
 $ca = $null
 $rsa = $null
 try {
   $params = @{
     Type = 'Custom'
     Subject = "CN=YarnOS Factory Root $([guid]::NewGuid().ToString('N').Substring(0,8))"
     CertStoreLocation = 'Cert:\CurrentUser\My'
     KeyAlgorithm = 'RSA'
     KeyLength = 3072
     KeyExportPolicy = 'Exportable'
     HashAlgorithm = 'SHA256'
     KeyUsage = @('CertSign','CRLSign')
     TextExtension = @('2.5.29.19={critical}{text}ca=1&pathlength=0')
     NotAfter = (Get-Date).AddYears(10)
   }
   $ca = New-SelfSignedCertificate @params
   Export-PfxCertificate -Cert $ca -FilePath 'root.pfx' -Password $secret -CryptoAlgorithmOption AES256_SHA256 | Out-Null
   Export-Certificate -Cert $ca -Type CERT -FilePath 'YarnOS-Factory-RootCA.cer' | Out-Null
   $rsa = [Security.Cryptography.RSA]::Create(2048)
   $req = [Security.Cryptography.X509Certificates.CertificateRequest]::new(
      "CN=$ip",$rsa,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
   $names = [Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
   $names.AddIpAddress($Address)
   if ($HostName) { $names.AddDnsName($HostName) }
   $req.CertificateExtensions.Add($names.Build())
   $req.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false,$false,0,$true))
   $usage = [Security.Cryptography.OidCollection]::new()
   [void]$usage.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
   $req.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($usage,$false))
   $issued = $req.Create($ca,[DateTimeOffset]::Now,[DateTimeOffset]::Now.AddDays(365),[Security.Cryptography.RandomNumberGenerator]::GetBytes(16))
   $issued.ExportCertificatePem() | Set-Content -Path factory-cert.pem -Encoding ascii
   $rsa.ExportPkcs8PrivateKeyPem() | Set-Content -Path factory-key.pem -Encoding ascii
   $issued.Dispose()
 } finally {
   if ($rsa) { $rsa.Dispose() }
   $secret.Dispose()
   if ($ca -and (Test-Path root.pfx)) {
     # Remove only the temporary CA created above, after exporting its password-protected archive.
     Remove-Item -LiteralPath ("Cert:\CurrentUser\My\" + $ca.Thumbprint) -DeleteKey
   }
 }
}
function Invoke-FactoryOpenSSL {
 & $openssl @args
 if ($LASTEXITCODE -ne 0) { throw 'OpenSSL failed. Inspect the partial files before retrying.' }
}
$ruleName = "YarnOS-Factory-$Port"
if (Get-NetFirewallRule -Name $ruleName -ErrorAction SilentlyContinue) { throw 'Review existing YarnOS firewall rule before replacing it.' }
New-Item -Path $DataDir -ItemType Directory -Force | Out-Null
$work = Join-Path $DataDir 'factory-authority'
foreach ($file in @('factory-authority','factory-cert.pem','factory-key.pem','YarnOS-Factory-RootCA.cer')) {
 if (Test-Path -LiteralPath (Join-Path $DataDir $file)) { throw "Will not overwrite $file" }
}
New-Item -Path $work -ItemType Directory | Out-Null
$userSid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
& icacls.exe $work /inheritance:r /grant:r "*${userSid}:(OI)(CI)F" '*S-1-5-18:(OI)(CI)F' | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Unable to secure the certificate directory.' }
Push-Location $work
try {
 if ($native) { New-FactoryCertificates } else {
 Write-Host 'Choose a unique CA password and store it securely. Re-enter it when signing.'
 Invoke-FactoryOpenSSL req -x509 -newkey rsa:3072 -sha256 -days 3650 -keyout root.key -out root.pem -subj '/CN=YarnOS Factory Root' -addext 'basicConstraints=critical,CA:TRUE,pathlen:0' -addext 'keyUsage=critical,keyCertSign,cRLSign'
 Invoke-FactoryOpenSSL req -new -newkey rsa:2048 -noenc -keyout factory-key.pem -out server.csr -subj "/CN=$ip"
 @('basicConstraints=critical,CA:FALSE','keyUsage=critical,digitalSignature,keyEncipherment','extendedKeyUsage=serverAuth',"subjectAltName=$san") | Set-Content -Path server.ext -Encoding ascii
 Invoke-FactoryOpenSSL x509 -req -in server.csr -CA root.pem -CAkey root.key -CAcreateserial -days 365 -sha256 -extfile server.ext -out factory-cert.pem
 Invoke-FactoryOpenSSL verify -CAfile root.pem -purpose sslserver -verify_ip $ip factory-cert.pem
 Invoke-FactoryOpenSSL x509 -in root.pem -outform der -out YarnOS-Factory-RootCA.cer
 }
 & icacls.exe factory-key.pem /inheritance:r /grant:r "*${userSid}:F" '*S-1-5-18:F' | Out-Null
 if ($LASTEXITCODE -ne 0) { throw 'Unable to secure server key.' }
 Move-Item -Path factory-cert.pem,factory-key.pem,YarnOS-Factory-RootCA.cer -Destination $DataDir
} finally { Pop-Location }
New-NetFirewallRule -Name $ruleName -DisplayName "YarnOS private factory $Port" -Direction Inbound -Action Allow -Profile Private -Protocol TCP -LocalAddress $ip -LocalPort $Port -RemoteAddress $subnet -InterfaceAlias $nic.InterfaceAlias -EdgeTraversalPolicy Block
Get-FileHash (Join-Path $DataDir 'YarnOS-Factory-RootCA.cer') -Algorithm SHA256
Write-Host "Use https://${ip}:$Port after installing the verified public CA on managed devices."
