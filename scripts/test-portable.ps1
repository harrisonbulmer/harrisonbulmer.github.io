param([Parameter(Mandatory=$true)][string]$Folder)
$ErrorActionPreference = 'Stop'
$server = Join-Path (Resolve-Path -LiteralPath $Folder).Path 'server.ps1'
$process = Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $server + '"'),'-NoBrowser') -WindowStyle Hidden -PassThru
try {
 foreach ($path in @('/','/sw.js','/cards/manifest.json','/collection/sword-stamp.png','/collection/power-statue.png','/systems/manifest.json','/systems/bubble-orange-roid-ragin.png','/printer-items/manifest.json','/profile-items/manifest.json','/manifest.webmanifest')) {
  $request = [System.Net.HttpWebRequest]::Create('http://127.0.0.1:4179' + $path)
  $request.Proxy = $null
  $request.Timeout = 10000
  $response = $null
  for ($attempt = 0; $attempt -lt 10; $attempt++) {
   try { $response = $request.GetResponse(); break } catch {
    if ($process.HasExited -or $attempt -eq 9) { throw }
    Start-Sleep -Milliseconds 500
    $request = [System.Net.HttpWebRequest]::Create('http://127.0.0.1:4179' + $path)
    $request.Proxy = $null
    $request.Timeout = 10000
   }
  }
  try { Write-Host "$path $([int]$response.StatusCode) $($response.ContentType)" } finally { $response.Close() }
 }
 $invalid = [System.Net.HttpWebRequest]::Create('http://127.0.0.1:4179/api/toolbox-profile?name=')
 $invalid.Proxy = $null
 try { $invalid.GetResponse().Close(); throw 'Expected a 400 response for an empty name.' }
 catch {
  if (!$_.Exception.InnerException.Response -or [int]$_.Exception.InnerException.Response.StatusCode -ne 400) { throw }
  Write-Host 'Toolbox import route returned expected 400 for an empty name.'
 }
} finally {
 if (!$process.HasExited) { $process.Kill(); $process.WaitForExit() }
}
