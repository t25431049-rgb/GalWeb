[English](README.md) · **简体中文**

# AGE / OpenMaid 组件重建

此目录提供 GalWeb 0.3.5 适配层及两张锁表。浏览器只执行六种被允许的 SYS4443 指令。输入为自有 galweb.age/1 明文，不读取商业游戏安装。不要把 AGE 与 AGES 7、QLIE 或 KiriKiri 混用。

## 源与许可

- [OpenMaidEngine 源码快照](https://github.com/OpenMaid/OpenMaidEngine/tree/2a4beb8fcab6d0c879a76ba82b5b619f21cfb6e0)。上游 MIT 原文见本目录 LICENSE。locked.json 列出编译所需 381 份 C# 和 LICENSE 的 Git blob ID、长度及 SHA-256。按 Git 原始字节读取，无换行转换。只将这 381 份源文件编入自己的独立项目，不运行上游构建脚本，不嵌入游戏识别配置。用 Git 取得时应使用可信目录、禁用自动 CRLF 转换，检出上述提交，再将包含 engine 和 LICENSE 的根目录作为 Upstream。
- GalWeb 的 Program.cs、构建脚本、适配器和原创项目按 GPL-3.0-only 提供，全文见 ../LICENSE。OpenMaidEngine 的 MIT 声明随组件保留。不要将上游的开源许可用于任何原作资源。
- [微软 .NET SDK 10.0.405 Windows x64 ZIP](https://builds.dotnet.microsoft.com/dotnet/Sdk/10.0.405/dotnet-sdk-10.0.405-win-x64.zip) 的摘要取自 [官方发布清单](https://dotnetcli.blob.core.windows.net/dotnet/release-metadata/10.0/releases.json)。另需 NuGet [WebAssembly.Pack 10.0.16](https://www.nuget.org/packages/Microsoft.NET.Sdk.WebAssembly.Pack/10.0.16) 和 [Mono.browser-wasm 10.0.16](https://www.nuget.org/packages/Microsoft.NETCore.App.Runtime.Mono.browser-wasm/10.0.16)。两份 nupkg 的 nuspec 均指向 [dotnet/dotnet 固定源码](https://github.com/dotnet/dotnet/tree/70751fcf866e05a69b085a8d9e233b5da81aef80)。SDK 只用于构建。运行组件保留 .NET 运行时 LICENSE.TXT 和 THIRD-PARTY-NOTICES.TXT。源码包不含 SDK、NuGet 包、上游实现或预编译运行文件。

## 在受信任的 Windows x64 上离线构建

将以下三份官方原始文件放在同一目录，使用锁表中的文件名。不要解压、重新打包或使用开发版替代。无需全局安装 .NET、Emscripten 或 wasm-tools 工作负载。

- dotnet-sdk-10.0.405-win-x64.zip
- microsoft.net.sdk.webassembly.pack.10.0.16.nupkg
- microsoft.netcore.app.runtime.mono.browser-wasm.10.0.16.nupkg

在本源码根目录、Windows PowerShell 5.1 的新进程中执行下列命令。替换两个输入目录，Output 选本机可写的新短路径。仅在自己信任的目录和构建环境中使用，不要把工作目录设在游戏目录内。

```powershell
powershell.exe -NoProfile -File .\age-build\build.ps1 -Upstream .\OpenMaidEngine -Inputs .\packages -Output .\out
```

脚本先校验 SDK 和两份包的 SHA-512，解压至新目录并按 SHA-256 复制源。用空缓存、单一本地 NuGet 源和固定 SDK 编译。只有 180 项输出全部匹配 pins.json 才会生成 out\components\age-wasm。锁不匹配时不要手工改摘要。若 MSBuild 报 MSB4216，需允许本机受信任的 .NET 构建任务宿主正常通信。12 条平台兼容警告仍在，其中含浏览器不支持的阻塞等待。适配器使用 HeadlessWaits，不支持线程化的商业游戏等待逻辑。

桌面端用根目录的 build.ps1 和 README 所列 Node 24.24.0 x64 及原许可构建。此步骤独立于 AGE 组件。双击桌面程序，点「浏览器运行中心」，AGE 组件父目录选择 out\components，点「打开运行中心」→「AGE / OpenMaid」→「启动 AGE 故事播放器」→「打开运行页」。也可将整个已校验的 age-wasm 目录放入便携程序的 center\components 下，让组件选择框保持空白。浏览器可选择本套源码的 story.json。使用同一浏览器配置、未变更的文件和组件版本读取进度。

## 输入与存档

64 KiB 以内的 UTF-8 JSON，format 固定为 galweb.age/1，title 为 1 至 80 个 UTF-16 单位，nodes 按顺序有 2 至 128 幕。每幕含 text 和 choices，文字最多 300 单位。每幕有 0 至 2 个二元数组选项，依次给出最多 64 单位的文字和目标幕的零基下标。目标严格大于当前下标，所有幕必须从起点可达。文本必须能被 SYS4443 字符集无损表示。首幕下标 0，零选项表示终点。项目不能提供脚本、任意指令、插件或媒体。

应用内 WebAssembly VM 生成 SAVE.DAT 字节。本机站点 127.0.0.1:47666 的浏览器存储按运行组件、适配页和项目内容区分，同一项目用 Web Locks 限制多页并发。修改文件或切换浏览器配置可能得到空进度。此功能不提供原版存档导入或 Steam Cloud 同步。