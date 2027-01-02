# Copyright (C) 2026 GalWeb contributors
# SPDX-License-Identifier: GPL-3.0-only
# Windows PowerShell 5.1 or newer, .NET Framework 4.8, no npm packages.
param([string]$NodePath,[string]$LicensePath,[string]$Destination)
$ErrorActionPreference = 'Stop'
$src = $PSScriptRoot
if(!$Destination){$Destination = Join-Path $src ('dist-'+[guid]::NewGuid().ToString('N').Substring(0,8))}
if(Test-Path -LiteralPath $Destination){throw 'Destination exists. Choose a fresh build directory.'}
$dist=(New-Item -ItemType Directory -Path $Destination).FullName
$bin=Join-Path $dist 'GalWeb'
$runtime=Join-Path $bin 'runtime'
New-Item -ItemType Directory -Path $runtime | Out-Null
function Install-Checked([string]$Local,[string]$Uri,[string]$Sha,[string]$Out){
    if($Local){Copy-Item -LiteralPath $Local -Destination $Out}
    else{
        [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -Uri $Uri -OutFile $Out -UseBasicParsing
    }
    if((Get-FileHash -LiteralPath $Out -Algorithm SHA256).Hash -ne $Sha){throw "SHA-256 mismatch: $Out"}
}
$node=Join-Path $runtime 'node.exe'
Install-Checked $NodePath 'https://nodejs.org/dist/v24.24.0/win-x64/node.exe' '48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E' $node
Install-Checked $LicensePath 'https://raw.githubusercontent.com/nodejs/node/v24.24.0/LICENSE' '0D3371E921EA91519C5FB046F169EB2FB3AC3A9CEE53D06A7E87604425DC491B' (Join-Path $runtime 'NODE-LICENSE.txt')
foreach($r in (Get-Content -LiteralPath (Join-Path $src 'core-pinned.txt'))){
    if($r -notmatch '^(core/[a-zA-Z0-9_./-]+) ([A-F0-9]{64})$' -or $r.Contains('..')){throw 'Invalid core manifest'}
    $rel=$Matches[1];$hash=$Matches[2]
    $item=Join-Path $src $rel
    if((Get-FileHash -LiteralPath $item).Hash -ne $hash){throw "Core drift: $rel"}
    $target=Join-Path $bin $rel
    New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force|Out-Null
    Copy-Item -LiteralPath $item -Destination $target
}
foreach($r in (Get-Content -LiteralPath (Join-Path $src 'center-pinned.txt'))){
    if($r -notmatch '^(center/[a-zA-Z0-9_./-]+) ([A-F0-9]{64})$' -or $r.Contains('..')){throw 'Invalid center manifest'}
    $rel=$Matches[1];$hash=$Matches[2]
    $item=Join-Path $src $rel
    if((Get-FileHash -LiteralPath $item).Hash -ne $hash){throw "Center drift: $rel"}
    $target=Join-Path $bin $rel
    New-Item -ItemType Directory -Path (Split-Path $target -Parent) -Force|Out-Null
    Copy-Item -LiteralPath $item -Destination $target
}
foreach($name in @('Center.cs','center-pinned.txt','adapters.mjs','diagnosis.mjs','diagnosis-test.mjs','xp3.mjs','fixture.mjs','xp3-test.mjs','worker.mjs','directory.mjs','runner.mjs','room.html','room.js','runner-test.mjs','RUNNERS.md','GalWeb.cs','GalWeb.manifest','build.ps1','core-pinned.txt','README.md','README.zh-CN.md','LICENSE','NOTICE.md','THIRD_PARTY_NOTICES.md','desktop-test.mjs','.gitattributes','.gitignore')){
    Copy-Item -LiteralPath (Join-Path $src $name) -Destination $bin
}
New-Item -ItemType Directory -Path (Join-Path $bin 'age-build') | Out-Null
foreach($name in @('AgeKit.csproj','build.ps1','LICENSE','locked.json','main.mjs','pins.json','Program.cs','README.md','README.zh-CN.md','story.json')){
    Copy-Item -LiteralPath (Join-Path $src ('age-build/'+$name)) -Destination (Join-Path $bin 'age-build')
}
foreach($name in @('Steam.cs','steam.mjs','depot.mjs','steam-test.mjs')){
    Copy-Item -LiteralPath (Join-Path $src $name) -Destination $bin
}
New-Item -ItemType Directory -Path (Join-Path $bin 'vendor') | Out-Null
foreach($name in @('vdf.ts','LICENSE')){
    $file=Join-Path $src ('vendor/'+$name)
    $expected=if($name -eq 'vdf.ts'){'1B4C9F6106E5E93576D57F732C4B6751F837EF488F2E466D8150651295271A87'}else{'9221C2F936159B8446D329249FB4C0F25BE510F447383A0F13336AC7985668A3'}
    if((Get-FileHash -LiteralPath $file).Hash -ne $expected){throw "Unexpected Steam parser component: $name"}
    Copy-Item -LiteralPath $file -Destination (Join-Path $bin 'vendor')
}
# Original vector mark, rendered by the framework. Store it as ICO with a PNG image.
Add-Type -AssemblyName System.Drawing
$ico=Join-Path $dist 'brand.ico'
$bitmap=New-Object Drawing.Bitmap 128,128
$g=[Drawing.Graphics]::FromImage($bitmap)
$g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([Drawing.Color]::FromArgb(25,43,62))
$pen=New-Object Drawing.Pen ([Drawing.Color]::FromArgb(153,228,203)),15
$g.DrawArc($pen,23,23,82,82,-46,-278)
$g.DrawLine($pen,64,68,105,68);$g.DrawLine($pen,98,67,98,94)
$ms=New-Object IO.MemoryStream
$bitmap.Save($ms,[Drawing.Imaging.ImageFormat]::Png)
$w=New-Object IO.BinaryWriter ([IO.File]::Create($ico))
try{
    $w.Write([byte[]](0,0,1,0,1,0,128,128,0,0,1,0,32,0))
    $w.Write([int]$ms.Length);$w.Write([int]22);$w.Write($ms.ToArray())
}finally{$w.Dispose();$ms.Dispose();$pen.Dispose();$g.Dispose();$bitmap.Dispose()}
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$previousOptions=$env:NODE_OPTIONS
$previousPath=$env:NODE_PATH
Push-Location $bin
try{
    & $compiler /nologo /target:winexe /platform:x64 /optimize+ /debug- /codepage:65001 /utf8output /win32manifest:GalWeb.manifest "/win32icon:$ico" /out:GalWeb.exe /r:System.dll /r:System.Core.dll /r:System.Web.Extensions.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll GalWeb.cs Center.cs Steam.cs
    if($LASTEXITCODE -ne 0){throw 'C# compile failed'}
    $env:NODE_OPTIONS=$null
    $env:NODE_PATH=$null
    & $node --no-addons core/test/smoke.mjs
    if($LASTEXITCODE -ne 0){throw 'Core tests failed'}
    & $node --no-addons xp3-test.mjs
    if($LASTEXITCODE -ne 0){throw 'XP3 tests failed'}
    & $node --no-addons diagnosis-test.mjs
    if($LASTEXITCODE -ne 0){throw 'Diagnosis tests failed'}
    & $node --no-addons runner-test.mjs
    if($LASTEXITCODE -ne 0){throw 'Runner tests failed'}
    Push-Location (Join-Path $bin 'center')
    try {
        foreach($t in @('test.mjs','arc/test-delta.mjs','unity/test-unity.mjs','test-linked.mjs','web/test-native.mjs')){
            & $node --no-addons $t
            if($LASTEXITCODE -ne 0){throw "Engine center test failed: $t"}
        }
    } finally {Pop-Location}
    & $node --no-addons desktop-test.mjs
    if($LASTEXITCODE -ne 0){throw 'Desktop tests failed'}
    & $node --no-addons steam-test.mjs
    if($LASTEXITCODE -ne 0){throw 'Steam tests failed'}
}finally{
    $env:NODE_OPTIONS=$previousOptions
    $env:NODE_PATH=$previousPath
    Pop-Location
}
$files=Get-ChildItem -LiteralPath $bin -Force -Recurse -File|Sort-Object FullName
$lines=foreach($file in $files){(Get-FileHash -LiteralPath $file.FullName).Hash+'  '+$file.FullName.Substring($bin.Length+1).Replace('\','/')}
[IO.File]::WriteAllLines((Join-Path $bin 'SHA256SUMS.txt'),[string[]]$lines,[Text.Encoding]::ASCII)
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=Join-Path $dist 'GalWeb-Desktop-0.3.5-preview-win-x64.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($bin,$zip,[IO.Compression.CompressionLevel]::Optimal,$true)
Write-Output $zip
Write-Output (Get-FileHash -LiteralPath $zip).Hash
