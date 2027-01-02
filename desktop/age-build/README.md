**English** · [简体中文](README.zh-CN.md)

# Build the external AGE component

GalWeb reads your short branching stories through a limited SYS4443 browser adapter. Six instructions are admitted. It does not load a commercial installation. The adapter and story are GPL-3.0-only under [GalWeb's license](../LICENSE). The separate [LICENSE](LICENSE) here records the MIT notice for OpenMaidEngine.

1. Obtain [OpenMaidEngine at 2a4beb8](https://github.com/OpenMaid/OpenMaidEngine/tree/2a4beb8fcab6d0c879a76ba82b5b619f21cfb6e0) with Git line ending conversion disabled. Use a trusted folder containing engine and LICENSE. The lock lists 381 C# files and the upstream license. Only these sources are used, without invoking the upstream build.
2. Put the original [dotnet-sdk-10.0.405-win-x64.zip](https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-win-x64.zip), [microsoft.net.sdk.webassembly.pack.10.0.16.nupkg](https://www.nuget.org/packages/Microsoft.NET.Sdk.WebAssembly.Pack/10.0.16) and [microsoft.netcore.app.runtime.mono.browser-wasm.10.0.16.nupkg](https://www.nuget.org/packages/Microsoft.NETCore.App.Runtime.Mono.browser-wasm/10.0.16) in packages. See the [SDK release metadata](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/10.0/releases.json) and [runtime sources](https://github.com/dotnet/dotnet/tree/70751fcf866e05a69b085a8d9e233b5da81aef80). Retain all notices with the resulting external component.
3. From the desktop source root on Windows x64 in Windows PowerShell 5.1, choose a new short local output directory. No global SDK install is needed.

```powershell
powershell.exe -NoProfile -File .\age-build\build.ps1 -Upstream .\OpenMaidEngine -Inputs .\packages -Output .\out
```

The offline build checks input hashes, uses a private package source and emits out/components/age-wasm only after matching all 180 pins. Do not edit mismatching hashes. MSB4216 can indicate an unavailable MSBuild task host. Browser thread waits are unsupported. The adapter uses HeadlessWaits.

Select out/components as the AGE parent in GalWeb. Open the AGE player and choose [story.json](story.json). Use the same profile and file to recover the browser-local SAVE.DAT. See [format and limits](../center/README.md). No SDK, upstream implementation or runtime is included.
