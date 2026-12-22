param([Parameter(Mandatory=$true)][ValidateSet('Hansen2002','Dlorrah','Windmillery')][string]$Account)
$ErrorActionPreference='Stop'
$path=Join-Path (Split-Path $PSScriptRoot -Parent) '.secrets/publish-key.dpapi'
$secure=(Get-Content -LiteralPath $path -Raw).Trim() | ConvertTo-SecureString
$pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
 $secret=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
 $bytes=New-Object byte[] 16
 $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
 try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
 $encode={param([byte[]]$data) [Convert]::ToBase64String($data).TrimEnd('=').Replace('+','-').Replace('/','_')}
 $payload='v1.'+$Account+'.'+(& $encode $bytes)
 $hmac=[System.Security.Cryptography.HMACSHA256]::new([Text.Encoding]::UTF8.GetBytes($secret))
 try{$signature=& $encode ($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($payload)))}finally{$hmac.Dispose()}
 $link='https://harrisonbulmer.github.io/#invite='+$payload+'.'+$signature
 Set-Clipboard -Value $link
 Write-Host "Private invitation for $Account copied. Send it only to that account's owner."
} finally {
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
 $secret=$null; $link=$null
}
