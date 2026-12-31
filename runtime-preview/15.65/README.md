# GalWeb 15.65 · Windows 本地运行中心

这是独立的 Windows 源码开发预览，不是商业游戏转换完成版。GalWeb.exe 打开本地浏览器控制页。程序不启动游戏目录内的 EXE，不下载组件，不上传游戏。只有明确启动后才读取所选输入以及需要的外部组件。请只选择合法取得、可信、无人同时改写的本地普通目录。禁止使用网络共享、符号链接、目录联接或硬链接作为输入。这些为使用前提，不是全部路径均可自动强制执行的承诺。KAG、ArchiveIntake、Unity 使用各自的较严格准入；沿用的 web/components.mjs 在组件读取时检查路径符号链接、大小及打开时 ino/dev 身份并核对 SHA-256，但未逐文件检查 nlink、ctime 或全部 Windows 重解析点。Ren’Py 通用核心的项目读取也不具备这些完整检查。请在本人可信、无人同时改写的普通本机目录中运行；不能把此工具当作操作系统沙箱，也不保证抵御并发路径替换。

## 启动与编译

1. 将对应源码解压至本人可写的新目录。在 Windows 10/11 x64 和 .NET Framework 4.8 上双击 Build.cmd，使用系统自带的 C# 编译器生成 GalWeb.exe。无需 npm。构建命令在 GalWeb.exe 已存在时拒绝构建，请使用新的独立目录；不会自动覆盖已有程序。
2. 准备 [Node.js 24.24.0 Windows x64](https://nodejs.org/dist/v24.24.0/)，将官方 node.exe 置于 components/runtime/node.exe，或首次启动时用选择器指定。也可在本机私有 node.local 第一行写其绝对路径。程序核对 SHA-256 并使用确切路径，不从 PATH 寻找 Node。
3. 双击 GalWeb.exe。若默认浏览器没有打开，把窗口首行复制到支持 WebAssembly、WebGL 和 JSPI 的现代 Chrome。保持桌面窗口开启，按 Enter 退出。控制端只在本机 47565 监听，运行页使用 47561、47564 或动态本地端口。不要分享会话链接。
4. 左侧选择模块，右侧选择项目或试用原创示例。准备完成后点“打开运行页”。在项目内保存进度，关游戏标签页，再停止服务。关闭服务不会撤销已下载到旧标签页的内容。KAG3 同项目同时写入由浏览器 Web Locks 限制，换项前请关闭旧页。
5. 运行器能力和游戏库初测状态分开记录。若没有私有记录，页面不显示商业游戏数量。源码集不包含原作、商业识别列表、运行时、游戏存档或私有配置。默认不发布任何安装版本。

## 用户自行准备的运行器

只需要目标引擎的组件。控制页右上角可在当前会话选择组件父目录。默认目录名为 components，Ren’Py 和 ONS 共用一个父目录，KAG 可以单独选择。手动选择的原文件只读。未经核对的版本和缺失文件会被拒绝。

- Ren’Py 8.5.3 使用原始 SDK 根目录 renpy-8.5.3-sdk 和同版网页套件目录 web。534 个 SDK 成员和 5 个 Web 文件逐项核验。仅接受 GalWeb 受限静态工程，浏览器运行官方 Web 引擎解释自动生成的控制流。游戏提供的 Python、类与插件不会在本机执行。浏览器启动可能需要几十秒。
- ONScripterYuri 0.7.7beta 需要 onsyuri_web 目录的 onsyuri.js 与 onsyuri.wasm，父目录另放 LiberationMono-Regular.ttf 2.1.0。只支持通过 ons/project.mjs 白名单的外部明文项目和原创示例。具体约束见 web/ons/project.mjs。使用引擎内存档菜单，保存后等待浏览器同步。
- KiriKiri 需要单独取得 [Kirikiroid2 Web](https://github.com/fenghengzhi/kirikiroid2-web/tree/443ccb37b181cebe2cdc4472f0aa8c58b88ed51e) 的已核部署文件及 [KAG3 for Z](https://github.com/krkrz/kag3/tree/1f3ab309106d210e3169bbbe0fb4e066ae463b42)。以 kag/pins.json 的 35 个相对路径和摘要为准。默认放在 components/kag。没有包含第三方部署文件，也没有验证从源码重建同一份 WASM。KAG3 使用独立明文目录、data/scenario、scenario 或标准 XP3 中的 first.ks。仅允许静态文字、受限链接、跳转、书签等。拒绝保护标记、校验失败、项目 TJS、动态表达式、原生插件、音视频与未支持的封包条目。新的存档区由框架及 JS/WASM 等全部 35 个内容摘要与规范化剧本共同决定；同内容共享，版本改变会隔离，未迁移旧档。

## 受限能力和静态检查

- QLIE / AGES 7 的 PACK 与 RIO.ICI 只核对格式线索，绝不据此执行封包。授权方已转换且未受保护的 KAG 或 Ren’Py 明文可通过 intake.json 交接，参照 examples.mjs 和 arc/test-delta.mjs。声明需逐文件 SHA-256。每次交接在本用户临时目录 GalWeb65-* 生成独立副本，耗时可达数分钟。若需清理请先退出并核对目录。必须同时具备本次 stage 正常退出、handoffReady 为真及 requireComplete 成功，才会调用核心 check --routes。自动路线最多 256 条。成功时使用 GalWeb 限定播放器，不能等同源游戏启动。
- RPG 事件入口只读 rpg/trusted.json 固定的两份原创 demo JSON。支持 MV 1.6.2 的 356 与 MZ 1.9.0 的 357 中有限 GalWebLab 1.0.0 指令。对话、选择、装备和变量的进度可导出导入。任意插件、355、655、媒体和未知命令不运行。不实现完整地图、并行事件、战斗或 RPG Maker 原生存档。
- Unity Web v2 仅检查本机已有 Web 导出目录。不执行加载器，不托管任何导出文件，结构符合也仍为 needs-review。其他未接纳输入没有运行按钮。

## 状态和检查

会话内同源 status 返回版本、catalog、history、busy、active 和 current。运行链接只在会话内有效，切勿外传。catalog.level 取 runtime、limited、static 或 blocked，分别表示真实运行器、受限模块、静态诊断、未接纳。历史标记 original、auxiliary、pending 分别代表原始入口、辅助入口和未解决。示例和诊断不写入历史。

可在本机自行创建 settings.local.json，kit 和 kiri 为可选组件目录绝对路径，matrix 为可选私有进度清单绝对路径。无清单时仍可使用模块。清单仅用于显示。需要 totals.titleGroups、originalEntry、auxiliary、pending 以及 pending 数组。数组中每条包含 module、title、summary、need。该文件不应随源码或运行时分发。

在解压后的空白工作副本用固定 Node 运行 test.mjs。另可运行 arc/test-delta.mjs、unity/test-unity.mjs。它们使用原创输入，可能生成测试目录。干净目录中的完整启动与浏览器运行器测试还需要用户自备、单独校验的固定版本组件、现代浏览器和本机私有配置；此源码包没有这些配置或二进制，不能仅凭解压即复现完整运行验收。见 NOTICE.md 与 LICENSE。

## 此开发预览的实际核验范围

- KAG3 原创明文 / 标准 XP3：两类入口、两条测试路线和选择按钮、同项目重复标签页写入锁。未验证商业游戏或旧档迁移。
- ONScripterYuri：原创样例标题和新游戏按钮；Ren’Py：原创样例官方 Web 运行器首句。
- ArchiveIntake：两个已转换的原创明文项目（KAG / Ren’Py）静态各一条路线，运行页仅核到首句。原 PACK/ICI 不解码，不证明原引擎运行。
- RPG：原创 MV/MZ 窄事件选择、状态导出及重新加载页面后导入相同状态。此处未验证关闭并重开 Chrome、原生 RPG 存档或商业工程。
- Unity：静态 needs-review，不托管、不执行导出物。

以上为该候选随附源码对应的既有本机开发验收范围。本次发布候选只修正文档、构建不得覆盖已有 EXE 的入口；未新增商业标题验证，未复测既有运行器流程，也不承诺跨电脑复现或完整游戏可运行。
