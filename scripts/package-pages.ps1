$ErrorActionPreference = 'Stop'
$project = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$release = Join-Path $project 'release'
[System.IO.Directory]::CreateDirectory($release) | Out-Null
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$output = Join-Path $release 'Idleon-Compass-GitHub-Source.zip'
$stream = [System.IO.File]::Open($output, [System.IO.FileMode]::Create)
try {
 $archive = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $true)
 try {
  $paths = @('src','public','scripts','portable','relay','.github','.gitignore','AGENTS.md','index.html','package.json','package-lock.json','postcss.config.cjs','tailwind.config.cjs','tsconfig.json','vite.config.ts','README.md')
  foreach ($path in $paths) {
   $item = Get-Item -LiteralPath (Join-Path $project $path)
   $files = if ($item.PSIsContainer) { Get-ChildItem -LiteralPath $item.FullName -Recurse -File -Force } else { $item }
   foreach ($file in $files) {
    $relative = $file.FullName.Substring($project.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $relative, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
   }
  }
 } finally { $archive.Dispose() }
} finally { $stream.Dispose() }
Write-Host "GitHub source ZIP created at $output"
