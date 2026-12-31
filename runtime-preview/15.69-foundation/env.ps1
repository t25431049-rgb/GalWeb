# SPDX-License-Identifier: GPL-3.0-only
param([Parameter(Mandatory=$true)][string]$Checkout,[Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference='Stop'
$Checkout=(Resolve-Path -LiteralPath $Checkout).Path
if(!(Test-Path -LiteralPath (Join-Path $Checkout 'Cargo.toml'))){throw 'Provide the fixed official checkout'}
$Output=[IO.Path]::GetFullPath($Output)
if((Test-Path -LiteralPath ($Output+'-target')) -or (Test-Path -LiteralPath $Output)){throw 'Choose a new output directory'}
if(!(rustc --version).StartsWith('rustc 1.101.0 ')){throw 'Rust 1.101.0 required'}
if(!(cargo --version).StartsWith('cargo 1.101.0 ')){throw 'Cargo 1.101.0 required'}
if((wasm-bindgen --version) -ne 'wasm-bindgen 0.2.129'){throw 'wasm-bindgen 0.2.129 required'}
if(!(rustup target list --installed | Where-Object {$_ -eq 'wasm32-unknown-unknown'})){throw 'Install matching wasm32-unknown-unknown standard library separately'}
$env:CARGO_TARGET_DIR=($Output+'-target')
$env:CARGO_PROFILE_RELEASE_DEBUG='0'
$env:CARGO_PROFILE_RELEASE_OPT_LEVEL='1'
$env:CARGO_PROFILE_RELEASE_CODEGEN_UNITS='32'
$env:CARGO_PROFILE_RELEASE_LTO='false'
$env:CARGO_INCREMENTAL='0'
$env:CARGO_NET_OFFLINE='true'
function LfHash($f){$v=[IO.File]::ReadAllText($f,[Text.UTF8Encoding]::new($false)).Replace("`r`n","`n");$h=[Security.Cryptography.SHA256]::Create();[BitConverter]::ToString($h.ComputeHash([Text.UTF8Encoding]::new($false).GetBytes($v))).Replace('-','').ToLower()}


