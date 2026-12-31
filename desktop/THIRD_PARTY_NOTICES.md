# 第三方组件

- Steam 清单解析使用 Hubert Walczak 和 [steam-game-path](https://github.com/osztenkurden/steam-game-path/tree/a77da51b5870bafda993d5dc26324b0e816cdc1e) 贡献者的 [tsc/vdf.ts](https://github.com/osztenkurden/steam-game-path/blob/a77da51b5870bafda993d5dc26324b0e816cdc1e/tsc/vdf.ts)。[原始源码](vendor/vdf.ts)与 [MPL-2.0 全文](vendor/LICENSE) 同包提供，保留原许可，未修改。没有运行 npm 安装或构建脚本。
- `depot.mjs` 根据 [SteamKit2 的文件格式说明和实现](https://github.com/SteamRE/SteamKit/blob/master/SteamKit2/SteamKit2/Types/DepotManifest.cs) 及 [公开的内容清单结构](https://github.com/SteamDatabase/Protobufs/blob/master/steam/content_manifest.proto) 独立编写，仅限本机元数据比较。没有包含 Steam 客户端、Steamworks SDK 或 SteamKit 二进制。GalWeb 独立开发，未经 Valve 背书。

XP3 容器结构根据 [KiriKiri Z 标准格式读入端](https://github.com/krkrz/krkrz/blob/master/base/XP3Archive.cpp) 和自制数据进行核对。js 实现及测试为本项目原创，使用 Node 内置 zlib，未分发原引擎代码、游戏数据或外部解包工具。

- runtime/node.exe 是官方 [Node.js v24.24.0，Windows x64](https://nodejs.org/dist/v24.24.0/win-x64/node.exe)。构建时对照[官方 SHA-256](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt) 校验。摘要为 48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e。仅作为独立进程执行本包中的 JavaScript 模块。
- Node.js 本身为 MIT 授权，其他组件各依其原有条款。便携包保留[该版本完整许可和通知](https://github.com/nodejs/node/blob/v24.24.0/LICENSE)，见 runtime/NODE-LICENSE.txt。该文件 SHA-256 为 0d3371e921ea91519c5fb046f169eb2fb3ac3a9cee53d06a7e87604425dc491b。[上游源代码](https://nodejs.org/dist/v24.24.0/node-v24.24.0.tar.xz) SHA-256 为 8ee4652b61182ed3770d20d2d2e3ac9cdab571328ebd3f0289359ae2392fbbdd。
- 源码包没有 runtime 目录。构建时下载上述两个文件或由构建者提供。未使用 npm 包、第三方控件或外部图标。
- Windows、.NET Framework 4.8、编译器、PowerShell、系统字体和浏览器由用户的系统提供，不随包附带。core 目录的 [第三方说明](core/THIRD_PARTY_NOTICES.md) 只针对独立脚本转换核心。


运行中心附带原创代码和受信版本清单。Web 运行器、SDK、游戏素材和字体均不在发行包中，须单独遵守其许可。详见 [外部组件来源](center/web/THIRD_PARTY_NOTICES.md) 和 [运行中心声明](center/NOTICE.md)。
