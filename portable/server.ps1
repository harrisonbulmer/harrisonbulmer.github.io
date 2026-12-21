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
   $requestHeaders = @{}
   for ($i = 0; $i -lt 100; $i++) {
    $line = $reader.ReadLine()
    if ([string]::IsNullOrEmpty($line)) { break }
    $headerParts = $line -split ':', 2
    if ($headerParts.Length -eq 2) { $requestHeaders[$headerParts[0].Trim()] = $headerParts[1].Trim() }
   }
   $status = '200 OK'
   $contentType = 'application/octet-stream'
   $body = $null
   $targetParts = $parts[1].Split([char]'?')
    if ($parts[0] -notin @('GET','HEAD')) {
    $status = '405 Method Not Allowed'
   } else {
    try {
     $path = [System.Uri]::UnescapeDataString(($parts[1] -split '\?')[0])
     if ($path -in @('/api/toolbox/names','/api/toolbox/profile')) {
      $contentType = 'application/json; charset=utf-8'
      $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"Invalid request."}')
      $status = '400 Bad Request'
      $expectedKey = if ($path.EndsWith('/names')) { 'q' } else { 'name' }
      $value = ''
      foreach ($pair in (($parts[1] -split '\?', 2)[1] -split '&')) {
       $kv = $pair -split '=', 2
       if ($kv.Length -eq 2 -and $kv[0] -eq $expectedKey) { $value = [System.Uri]::UnescapeDataString($kv[1].Replace('+',' ')).Trim(); break }
      }
      $minimum = if ($expectedKey -eq 'q') { 2 } else { 1 }
      $sameOrigin = !$requestHeaders.ContainsKey('Origin') -or $requestHeaders['Origin'] -in @("http://127.0.0.1:$port", "http://localhost:$port")
      if (!$sameOrigin -or $requestHeaders['Sec-Fetch-Site'] -eq 'cross-site') {
       $status = '403 Forbidden'; $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"Origin not allowed."}')
      } elseif ($value.Length -ge $minimum -and $value.Length -le 64 -and $value -notmatch '[\x00-\x1f]') {
       $encoded = [System.Uri]::EscapeDataString($value)
       $upstream = if ($expectedKey -eq 'q') { "https://profiles.idleontoolbox.workers.dev/api/leaderboards/names?q=$encoded" } else { "https://profiles.idleontoolbox.workers.dev/api/profiles/?profile=$encoded" }
       try {
        $result = Invoke-WebRequest -Uri $upstream -Headers @{ Origin = 'https://idleontoolbox.com' } -UseBasicParsing -TimeoutSec 15 -MaximumRedirection 0
        $body = $result.RawContentStream.ToArray(); $status = '200 OK'
       } catch {
        $code = 0
        if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
        if ($code -eq 403) { $status = '403 Forbidden'; $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"This profile is private or unavailable on Toolbox."}') }
        elseif ($code -eq 404) { $status = '404 Not Found'; $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"No shared profile was found."}') }
        else { $status = '502 Bad Gateway'; $body = [System.Text.Encoding]::UTF8.GetBytes('{"error":"Could not reach Toolbox. Try again later."}') }
       }
      }
     } else {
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
