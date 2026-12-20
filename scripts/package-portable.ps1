$ErrorActionPreference = 'Stop'
$project = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dist = Join-Path $project 'dist'
$portable = Join-Path $project 'portable'
$release = Join-Path $project 'release'
if (!(Test-Path -LiteralPath (Join-Path $dist 'index.html'))) {
 throw 'Build the app first with npm run build.'
}
[System.IO.Directory]::CreateDirectory($release) | Out-Null
$output = Join-Path $release 'Idleon-Compass-Windows.zip'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stream = [System.IO.File]::Open($output, [System.IO.FileMode]::Create)
try {
 $archive = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $true)
 try {
  foreach ($file in Get-ChildItem -LiteralPath $dist -Recurse -File) {
   $relative = $file.FullName.Substring($dist.Length + 1).Replace('\', '/')
   [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, "Idleon Compass/app/$relative", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
  foreach ($file in Get-ChildItem -LiteralPath $portable -File) {
   [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, "Idleon Compass/$($file.Name)", [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
  }
 } finally { $archive.Dispose() }
} finally { $stream.Dispose() }
Write-Host "Portable ZIP created at $output"
