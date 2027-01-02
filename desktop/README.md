**English** · [简体中文](README.zh-CN.md)

# GalWeb Desktop 0.3.5 Preview

GalWeb is a standalone Windows x64 player and conversion tool. Extract the complete portable ZIP and run **GalWeb.exe**. It needs .NET Framework 4.8 and a modern browser. No administrator rights, global Node installation or browser extension required. The interface is in Chinese. The independent [GalDeck](https://github.com/t25431049-rgb/GalDeck) browser extension has its own library and setup. This unsigned preview targets Windows. Mobile platforms are unverified.

## Play a project

- For a quick offline start choose an original sample in the main window, check the project (检查项目), then generate a web page (生成网页). The limited reader accepts supported plain KAG / Ren’Py text and a narrow KS-only XP3 subset. Export and import progress as JSON. If multiple entries exist select a narrower directory or supply an explicit project.json. Compiled and protected games are outside this path.
- For a native engine open **浏览器运行中心** and select your own trusted, pinned components. Ren’Py, ONS and AGE can share a parent or use different folders. KAG3 has its own directory. Click **打开运行中心** and choose an engine, project and **打开运行页**. See the [component guide](center/README.md). Try [Northern gate](age-build/story.json) in AGE and Ren’Py native story mode. The engines run in ordinary browser pages and save independently. Do not clear site storage. Save and close the tab before stopping a service. New origins do not migrate old saves.
- The main window retains local sessions and [GW1 pairing](RUNNERS.md). Do not share tokenized links. The browser center also offers a limited RPG event reader and a converted-text handoff. Unity checks a Web export layout only.
- Steam 本机库 reads local Steam library manifests. Pick the Steam client folder, enter an App ID or store link, use 查找安装 and check the exact installation before choosing 使用此目录. No Steam login, download, entitlement check or executable launch is performed. Finding an installation says nothing about its playability.

Only use lawfully obtained, trusted and unchanged local inputs. The preview does not ship games, audio, external engines, private QLIE code or a Steam client. The development inventory of 35 title groups records 17 original entries, 5 assisted entries and 13 unresolved. These figures combine separate development setups. They do not measure compatibility of this download or certify complete games.

## Build on Windows

In Windows PowerShell 5.1 run `./build.ps1` from this directory. It obtains hash-pinned Node.js 24.24.0 x64 and its license, checks the core and center manifests, compiles with the system C# compiler, runs offline tests and creates a new dist-* directory. For a fully offline build with those two official files:

```powershell
./build.ps1 -NodePath './runtime/node.exe' -LicensePath './runtime/NODE-LICENSE.txt'
```

Use a fresh destination. The ZIP includes SHA256SUMS.txt for its contents except the checksum file. Build dates and compiler metadata can change ZIP digests. [AGE build instructions](age-build/README.md) are separate. No SDK is needed to build the desktop host. See [GPL-3.0-only](LICENSE), [notices](NOTICE.md), [third-party terms](THIRD_PARTY_NOTICES.md) and [engine origins](center/NOTICE.md).
