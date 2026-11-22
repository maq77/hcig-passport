# Set the TMASI Partner QR admin password without showing it on screen or in any log.
# Run in your own PowerShell window:  powershell -ExecutionPolicy Bypass -File tmasi-partners\scripts\set-password.ps1
$root = Split-Path -Parent $PSScriptRoot
$php = Join-Path $root '.tools\php\php.exe'
$secure = Read-Host -AsSecureString 'New admin password (at least 10 characters)'
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
$env:TMASI_QR_DATA = Join-Path $root 'server\.data'
$plain | & $php (Join-Path $root 'server\tools\set-password.php')
$plain = $null
