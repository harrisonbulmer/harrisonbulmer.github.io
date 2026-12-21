$ErrorActionPreference = 'Stop'
$path = Join-Path (Split-Path $PSScriptRoot -Parent) '.secrets/publish-key.dpapi'
$secure = (Get-Content -LiteralPath $path -Raw).Trim() | ConvertTo-SecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
 $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
 Set-Clipboard -Value $key
 Write-Host 'Publish key copied to clipboard. Paste it into the trusted import page.'
} finally {
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
 $key = $null
}
