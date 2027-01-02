# 外部组件和核对依据

此目录只提供 GalWeb 原创代码、接口数据及 GNU GPL 第 3 版许可原文。LICENSE 的 SHA-256 为 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986。程序在本机读取用户指定的组件，不在源码中附送下列运行时、编译器、第三方依赖、字体或相应二进制。

| 外部组件 | 版本及来源 | 核对依据 |
| --- | --- | --- |
| Node.js | [官方 v24.24.0 Windows x64](https://nodejs.org/dist/v24.24.0/)，[上游代码及各组件许可](https://github.com/nodejs/node/tree/v24.24.0) | node.exe 为 91081032 字节，SHA-256 48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e。仅使用 Node 内置模块 |
| Ren’Py | [8.5.3 发布与源码](https://www.renpy.org/release/8.5.3)，以原 SDK 的 LICENSE.txt 和各依赖条款为准 | [SDK 534 项](ren/sdk.json) 逐项核对。renpy-8.5.3-web.zip 本机核对来源摘要 954db897e65f51ea63cb2fb7b203d02be0447f4e22069514020bbe6c6691fdfc。代码核对解压后的 5 个文件 |
| ONScripterYuri | [v0.7.7beta 发行](https://github.com/YuriSizuku/OnscripterYuri/releases/tag/v0.7.7beta)，[代码、GPL v2 文本及上游声明](https://github.com/YuriSizuku/OnscripterYuri/tree/v0.7.7beta) | onsyuri_v0.7.7beta_web.7z 本机核对来源摘要 7463f26534a42017f4a015eea342e88c3743b0dac44b4b512d94ba5e06da6e77。代码仅取匹配的 JS 和 WASM |
| Liberation Mono Regular | [Liberation Fonts](https://github.com/liberationfonts/liberation-fonts)，2.1.0，字体元数据标注 SIL OFL 1.1。测试用字体来自[Boxedwine 26R2 的发行页](https://github.com/danoon2/Boxedwine/releases) 所列 TinyCore15Wine11.0-web.zip 文件系统的 usr/local/share/fonts/liberation 目录 | 文件 314844 字节，SHA-256 c167f1b3eee09463f58470a47b9939c17c58ace9f63b6aecd35666bd038e0dba。同名字体不同构建可能不匹配 |


本工具不使用 Boxedwine 或 Wine 运行游戏。只有用户提供的字体文件参与 ONS 执行。需要核对来源时，TinyCore15Wine11.0-web.zip 的 SHA-256 应为 68190b470ffc5147927166bb1caa061cfda7b3207d1aa4e94bef0a7401fc1415，字体归档路径为 usr/local/share/fonts/liberation/LiberationMono-Regular.ttf。

Ren’Py SDK 的来源为[官方版本目录](https://www.renpy.org/dl/8.5.3/)中的 renpy-8.5.3-sdk.zip。用于核对的是归档长度、完整中心目录和末尾记录的摘要、534 个入选成员的原始名称、本地文件头、压缩方式、解压长度、CRC32 与 SHA-256。verify-sdk.mjs 不检查其他成员的文件内容或完整 ZIP 数字签名。没有把 SDK 文件或二进制内容放入源码。

本套件的运行器版本固定在 components.mjs 与 ren/sdk.json，原独立工具的 Config.cs 和 verify-sdk.mjs 未附带。Web 文件在内存中适配本机页面，未改动磁盘原件。Windows、.NET Framework 和用户浏览器由用户自行提供。仅供本机运行，当前没有第三方组件合并发布计划。若将来分发任何第三方代码、二进制或含引擎的生成物，需分别核对授权、兼容性、版权声明、完整对应源与构建要求，不可将此声明视为对组合分发的授权。
