$ErrorActionPreference='Stop'
$classes=(Get-Content -Raw src/data/toolbox-index.json | ConvertFrom-Json).classes
$mapping=@{}
New-Item -ItemType Directory -Force public/class-icons | Out-Null
for($i=1;$i -le 41;$i++) {
 $name=$classes[$i]
 if($name -in @('Nope','Filler','Rage Basics','Calm Basics','Savvy Basics')){continue}
 $file="public/class-icons/$i.png"
 if(!(Test-Path -LiteralPath $file)) {
  Invoke-WebRequest -UseBasicParsing -Uri "https://raw.githubusercontent.com/Morta1/IdleonToolbox/main/public/data/ClassIcons$i.png" -OutFile $file
  Start-Sleep -Milliseconds 200
 }
 $mapping[$name.ToLowerInvariant()]=$i
}
[System.IO.File]::WriteAllText((Join-Path (Get-Location) 'src/data/class-art.json'),($mapping | ConvertTo-Json))
