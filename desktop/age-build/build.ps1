# SPDX-License-Identifier: GPL-3.0-only
# Run in a fresh PowerShell process from a trusted local checkout.
param([Parameter(Mandatory)][string]$Upstream,[Parameter(Mandatory)][string]$Inputs,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Output=[IO.Path]::GetFullPath($Output)
$Upstream=(Resolve-Path -LiteralPath $Upstream).Path
$Inputs=(Resolve-Path -LiteralPath $Inputs).Path
if((Test-Path -LiteralPath $Output) -or $Output -notmatch '^[A-Za-z]:\\' -or $Output -match '[,;=&%]'){throw 'New simple local output directory required'}
if((Get-FileHash "$PSScriptRoot/locked.json").Hash -ne 'CAD5794B8464CEA1DED6AD6F4ACB1EB2D847923420AFBA87170850702D490120'){throw 'Source lock changed'}
$lock=Get-Content -LiteralPath "$PSScriptRoot/locked.json" -Raw|ConvertFrom-Json
$dir=Join-Path $Output 'build'
$null=New-Item -ItemType Directory -Path $dir,"$dir/feed","$dir/project","$dir/tmp"
foreach($item in $lock.files){
 $dst=Join-Path "$dir/feed" $item.name
 Copy-Item -LiteralPath (Join-Path $Inputs $item.name) -Destination $dst
 if((Get-FileHash -LiteralPath $dst -Algorithm SHA512).Hash -ne $item.sha512){throw "Wrong SDK or package: $($item.name)"}
 if($item.name.EndsWith('.zip')){[IO.Compression.ZipFile]::ExtractToDirectory($dst,"$dir/sdk")}
}
$compile=foreach($item in $lock.src){
 $file=Join-Path "$dir/project" $item.path
 $null=[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file))
 $b=[IO.File]::ReadAllBytes((Join-Path $Upstream $item.path))
 if($b.Length -ne $item.size -or [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($b)).Replace('-','') -ne $item.sha256){throw "Incorrect upstream file (use unmodified LF sources): $($item.path)"}
 [IO.File]::WriteAllBytes($file,$b)
 if($item.path.EndsWith('.cs')){'<Compile Include="'+$item.path+'"/>'}
}
if($compile.Count -ne 381){throw 'Missing C# files'}
[IO.File]::WriteAllText("$dir/project/Sources.props",'<Project><ItemGroup>'+($compile -join '')+'</ItemGroup></Project>')
foreach($n in 'AgeKit.csproj','Program.cs','main.mjs'){Copy-Item -LiteralPath "$PSScriptRoot/$n" -Destination "$dir/project"}
[IO.File]::WriteAllText("$dir/project/NuGet.Config",'<configuration><packageSources><clear/><add key="offline" value="../feed"/></packageSources></configuration>')
[IO.File]::WriteAllText("$dir/project/global.json",'{"sdk":{"version":"10.0.405","rollForward":"disable"}}')
$env:DOTNET_ROOT="$dir/sdk"
$env:DOTNET_CLI_HOME="$dir/home"
$env:TEMP=$env:TMP="$dir/tmp"
$env:NUGET_PACKAGES="$dir/packages"
$env:NUGET_HTTP_CACHE_PATH="$dir/cache"
$env:NUGET_SCRATCH="$dir/scratch"
$env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
$env:DOTNET_SKIP_FIRST_TIME_EXPERIENCE='1'
$env:DOTNET_GENERATE_ASPNET_CERTIFICATE='false'
$env:DOTNET_CLI_WORKLOAD_UPDATE_NOTIFY_DISABLE='true'
$env:DOTNET_ADD_GLOBAL_TOOLS_TO_PATH='0'
$env:DOTNET_MULTILEVEL_LOOKUP='0'
$env:DOTNET_NOLOGO='1'
Set-Location -LiteralPath "$dir/project"
$exe="$dir/sdk/dotnet.exe"
if((& $exe --version) -ne '10.0.405'){throw 'SDK version'}
& $exe build AgeKit.csproj -c Release --configfile NuGet.Config --disable-build-servers -p:UseSharedCompilation=false -p:ImportDirectoryBuildProps=false -p:ImportDirectoryBuildTargets=false -p:ImportDirectoryPackagesProps=false -p:ImportDirectoryBuildRsp=false -v:minimal
if($LASTEXITCODE){throw 'build failed'}

$assets=Join-Path $dir 'project/bin/Release/net10.0/wwwroot/_framework'
if((Get-FileHash "$PSScriptRoot/pins.json").Hash -ne '3215978EE67E5167AF8FB7D3A5EA2820E540C43E91463BB7BBF8A5A8CD2FCFDF'){throw 'Bad asset lock'}
$pins=(Get-Content "$PSScriptRoot/pins.json" -Raw|ConvertFrom-Json).psobject.properties
$stage="$dir/age-wasm"
$null=New-Item -ItemType Directory -Path $stage
foreach($pin in $pins){
 $f=$pin.Name
 if($f -notmatch '^[a-zA-Z0-9_.-]+\.(wasm|js|dat)$'){throw 'Invalid runtime asset'}
 $p=Join-Path $assets $f
 if(!(Test-Path -LiteralPath $p) -or (Get-Item -LiteralPath $p).Length -ne $pin.Value[0] -or (Get-FileHash -LiteralPath $p).Hash -ne $pin.Value[1]){throw "Rebuild mismatch: $f"}
 Copy-Item -LiteralPath $p -Destination $stage
}
if((Get-ChildItem $stage -File).Count -ne 180){throw 'Missing runtime assets'}
Copy-Item "$dir/project/LICENSE" "$stage/OpenMaid-MIT.txt"
foreach($f in 'LICENSE.TXT','THIRD-PARTY-NOTICES.TXT'){
 Copy-Item "$dir/packages/microsoft.netcore.app.runtime.mono.browser-wasm/10.0.16/$f" $stage
}
$null=New-Item -ItemType Directory -Path "$Output/components"
Move-Item -LiteralPath $stage -Destination "$Output/components/age-wasm"
Write-Output ("OK - 180 matched files. Choose this folder in GalWeb: "+$Output+"\components")
