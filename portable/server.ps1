param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'app'))
$port = 4179
$address = [System.Net.IPAddress]::Loopback
$listener = [System.Net.Sockets.TcpListener]::new($address, $port)
$mime = @{
 '.html' = 'text/html; charset=utf-8'
 '.js' = 'text/javascript; charset=utf-8'
 '.css' = 'text/css; charset=utf-8'
 '.json' = 'application/json'
 '.webmanifest' = 'application/manifest+json'
 '.svg' = 'image/svg+xml'
 '.png' = 'image/png'
 '.ico' = 'image/x-icon'
 '.woff2' = 'font/woff2'
}
if (!(Test-Path -LiteralPath (Join-Path $root 'index.html'))) {
 throw 'The app folder is missing. Extract the entire ZIP before starting.'
}
try {
 $listener.Start()
} catch {
 throw "Could not start on port $port. Close any other Idleon Compass window and try again."
}
try {
 Write-Host "Idleon Compass is running at http://127.0.0.1:$port/"
 Write-Host 'Keep this window open while using the app. Press Ctrl+C to stop.'
 if (!$NoBrowser) { Start-Process "http://127.0.0.1:$port/" }
 while ($true) {
  $client = $listener.AcceptTcpClient()
  try {
   $client.ReceiveTimeout = 5000
   $client.SendTimeout = 10000
   $stream = $client.GetStream()
   $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
   $request = $reader.ReadLine()
   if (!$request -or $request.Length -gt 8192) { continue }
   $parts = $request.Split(' ')
   if ($parts.Length -lt 2) { continue }
   for ($i = 0; $i -lt 100; $i++) {
    $line = $reader.ReadLine()
    if ([string]::IsNullOrEmpty($line)) { break }
   }
   $status = '200 OK'
   $contentType = 'application/octet-stream'
   $body = $null
   $targetParts = $parts[1].Split([char]'?')
   if ($targetParts[0] -eq '/api/toolbox-profile' -and $parts[0] -eq 'GET') {
    $contentType = 'application/json'
    try {
     $query = if ($targetParts.Length -gt 1) { $targetParts[1] } else { '' }
     $name = [System.Uri]::UnescapeDataString((($query -replace '^name=', '') -split '&')[0].Replace('+',' '))
     if ($name -notmatch '^[a-zA-Z0-9 _.-]{1,40}$') {
      $status = '400 Bad Request'; $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"Invalid profile name"}')
     } else {
      $url = 'https://profiles.idleontoolbox.workers.dev/api/profiles/?profile=' + [System.Uri]::EscapeDataString($name)
      $result = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 20
      $body = [System.Text.Encoding]::UTF8.GetBytes([string]$result.Content)
     }
    } catch {
     $status = '502 Bad Gateway'
     $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"Toolbox profile unavailable"}')
    }
   } elseif ($parts[0] -notin @('GET','HEAD')) {
    $status = '405 Method Not Allowed'
   } else {
    try {
     $path = [System.Uri]::UnescapeDataString(($parts[1] -split '\?')[0])
     if ($path -eq '/') { $path = '/index.html' }
     $relative = $path.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
     $file = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
     $prefix = $root.TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
     if (!$file.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) -or !(Test-Path -LiteralPath $file -PathType Leaf)) {
      $status = '404 Not Found'
     } else {
      $extension = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
      if ($mime.ContainsKey($extension)) { $contentType = $mime[$extension] }
      $body = [System.IO.File]::ReadAllBytes($file)
     }
    } catch { $status = '400 Bad Request' }
   }
   if ($null -eq $body) { $body = [System.Text.Encoding]::UTF8.GetBytes($status) }
   $header = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
   $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
   $stream.Write($headerBytes, 0, $headerBytes.Length)
   if ($parts[0] -ne 'HEAD') { $stream.Write($body, 0, $body.Length) }
  } catch {
   # A browser may close a connection before the response is sent.
  } finally { $client.Close() }
 }
} finally { $listener.Stop() }
