# SPDX-License-Identifier: GPL-3.0-only
# Developer recipe only; no toolchain or dependencies downloaded here.
param([Parameter(Mandatory=$true)][string]$Checkout,[Parameter(Mandatory=$true)][string]$Output,[Parameter(Mandatory=$true)][string]$DependencyArchives,[ValidateSet('more','main')][string]$Variant='more',[switch]$DryRun)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/env.ps1" -Checkout $Checkout -Output $Output
$tree=Get-Content -LiteralPath "$PSScriptRoot/UPSTREAM.json" -Raw | ConvertFrom-Json
foreach($row in $tree.records | Where-Object inPatch){
 if($Variant -eq 'main' -and $tree.mainVariant.path -contains $row.path){continue}
 $expected=$row.publicLfSha256
 $f=Join-Path $Checkout $row.path
 if((LfHash $f) -ne $expected){throw 'Patched source differs; apply required base patch first'}
}
if($Variant -eq 'main'){foreach($row in $tree.mainVariant){if((LfHash (Join-Path $Checkout $row.path)) -ne $row.mainLfSha256){throw 'Apply main variant after base patch'}}}
$depRoot=Join-Path (Split-Path -Parent $Checkout) 'qlie-deps'
foreach($dep in (Get-Content -LiteralPath "$PSScriptRoot/DEPENDENCIES.json" -Raw | ConvertFrom-Json)){
 $name=($dep.repo -split '/')[-1];$archive=Join-Path $DependencyArchives ($name+'.tgz')
 if(!(Test-Path -LiteralPath $archive) -or (Get-FileHash -LiteralPath $archive).Hash.ToLower() -ne $dep.archiveSha256){throw 'Fixed dependency archive missing or hash mismatch'}
 if(!(Test-Path -LiteralPath (Join-Path (Split-Path -Parent $Checkout) ($dep.localPath+'/Cargo.toml')))){throw 'Fixed dependency source directory missing'}
}
$env:CARGO_BUILD_JOBS='7'
Write-Output "Variant=$Variant; Rust and bindgen pinned; build not a commercial launch."
if($DryRun){Write-Output 'Dry run only';exit 0}
Push-Location -LiteralPath $Checkout
try{
 cargo rustc --locked --release --target wasm32-unknown-unknown -p crysirror-web --lib -- -Clink-arg=-zstack-size=33554432
 if($LASTEXITCODE){throw 'Rust compilation failed'}
 $wasm=Join-Path $env:CARGO_TARGET_DIR 'wasm32-unknown-unknown/release/crysirror_web.wasm'
 wasm-bindgen $wasm --target web --out-dir $Output --no-typescript --remove-name-section
 if($LASTEXITCODE){throw 'Binding generation failed'}
}finally{Pop-Location}


