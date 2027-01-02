# GalWeb · 桌面预览版

[English](README.md) | **简体中文**

[GalDeck](https://github.com/t25431049-rgb/GalDeck) 是独立的浏览器扩展。GalWeb 桌面版可以单独使用。

**将 Galgame 的引擎运行能力带给浏览器。**

GalWeb 的目标是构建一个跨引擎、跨平台的 Galgame 兼容层，重点支持用户自己合法拥有的 Steam 游戏库：让用户将自己合法拥有且受支持的游戏交给 GalWeb，由适配器读取剧本与资源、执行剧情、处理交互和存档，并在浏览器中运行。浏览器只提供 WebAssembly、WebGPU 等通用计算和渲染能力，并不会原生理解 Galgame 的引擎、脚本或封包；**为浏览器提供这些游戏特定的运行能力，正是 GalWeb 的核心价值。**

GalWeb 不只是游戏引擎识别器，也不仅是静态文本转换工具。它采用受限脚本转换与真实开源运行器移植等互补路径。例如开发版 15.68 已通过 CrySirror QLIE WebAssembly 解释器，让两款真实游戏在 Chrome 中自原标题进入正文并在重启浏览器后读档。该模块尚未纳入公开 Windows 下载包。跨 Android、iOS/iPadOS、macOS 的统一运行核心是后续目标，尚未经过移动端实机验证。


**GalWeb 是独立应用，不是浏览器插件，不需要安装浏览器扩展。** 当前 Windows 图形版既支持有限脚本转换与离线网页，也提供统一浏览器运行中心，连接用户依法自备的指定版本运行器。各引擎的公开支持范围与本机开发测试记录须分开理解。

这是独立试验项目，与其他同名或名称相近的项目无关联，也不代表任何原引擎的官方网站或官方产品。原创核心及随附示例采用 [GPL-3.0-only](LICENSE)，请同时阅读 [来源与许可](NOTICE.md) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。

## Windows 图形版下载

**[GalWeb Desktop 0.3.5 Preview（Windows x64，约 35.6 MB）](https://github.com/t25431049-rgb/GalWeb/releases/download/v0.3.5-preview/GalWeb-Desktop-0.3.5-preview-win-x64.zip)** · [发布说明、对应源码包与 SHA-256](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.5-preview) · [桌面版文档和构建](desktop/README.zh-CN.md) · [浏览器运行中心](desktop/center/README.zh-CN.md) · [GW1 运行器接口](desktop/RUNNERS.md) · [旧版 0.3.4 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.4-preview) · [旧版 0.3.3 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.3-preview) · [旧版 0.3.2 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.2-preview) · [旧版 0.3.1 Preview](https://github.com/t25431049-rgb/GalWeb/releases/tag/v0.3.1-preview)

**0.3.5 新增**　四个引擎可分别选择组件目录。AGE 和 Ren’Py 可以打开同一份短英文故事 JSON，如 [Northern gate](desktop/age-build/story.json)。Ren’Py 使用原生画面和独立存档槽。保存后等到 Synced 再关闭。新端口不会迁移旧存档。

独立测试已从 Windows 程序入口启动，并在 Chrome 中验证 AGE 与 Ren’Py 分别选择分支、保存和重启恢复。KAG3 与 ONS 本轮验证到运行页响应。系统选文件窗口可以打开，但测试桌面的自动化权限阻止了选文件全程验证。商业作品、移动端和其他电脑兼容性均不据此推断。开发库 35 组中有 17 组原始入口、5 组辅助入口、13 组待解决，含未公开实验。

解压完整 ZIP，双击 `GalWeb.exe`。需要 Windows 10/11 x64、.NET Framework 4.8 和现代浏览器，随包提供固定 Node.js 24.24.0。无需浏览器扩展、全局 Node 或管理员权限。程序未签名。首次使用可直接打开主窗口的两份原创示例，无需额外下载引擎。

- **Steam 本机库（0.3.4 新增）**：选择 Steam 客户端目录，粘贴官方游戏商店链接或输入 App ID，定位所选已安装游戏及构建号，再通过主窗口检查和转换受支持的项目。只读本机安装记录，可选的文件大小对照不是完整性、正版授权或签名验证。不会登录 Steam、启动游戏、修改安装或自动下载内容。Steam 导入不是所有游戏都可以转换的保证。
- **独立进度**：从 Steam 入口导入后，基于 App ID、构建号和转换内容摘要隔离进度；检查、导出、启动本机服务时复核所选安装信息。请手动导出并保管 JSON。不同构建、内容或项目的保存不保证互通，不读取原版或 Steam 云存档。运行中心各引擎的浏览器存档规则独立；移动安装目录或复制便携包并不会自动备份浏览器配置中的存档或释放其缓存。
- **内置可用**：受限明文 Ren’Py/KAG、标准未保护单索引纯脚本 XP3 转换、独立 HTML、本机运行和可信 GW1 配对。
- **统一运行中心**：按照固定版本和内容清单接入用户自备 Ren’Py Web 8.5.3、ONScripterYuri 0.7.7beta、Kirikiroid2 Web + KAG3 for Z 和 OpenMaidEngine 的受限 AGE 适配器。外部引擎不随包提供，须依法自行取得并通过校验；仅接受文档所列输入子集。运行中心的标准纯脚本 XP3 支持有限续索引和共享段，未知语法、保护标志和校验失败依旧拒绝。
- **其他入口**：授权明文交接、两份原创 RPG Maker MV/MZ 有限事件示例；Unity 仅作已有 Web 导出静态诊断，不运行原 Unity 游戏。不是完整 RPG Maker 或 Unity 引擎。

此前验证范围：同一 Windows x64 机器、桌面 Chrome 和原创示例。独立从干净解压的 Windows 桌面界面验证了模拟 Steam 记录、合法商店 URL/App ID、生成原创项目网页、真实浏览器分支与关闭重开手动进度恢复，以及不同 App ID、构建号、内容的进度拒绝；保留旧版功能与明确适配范围。未验证其他机器、默认系统浏览器实际弹窗、SmartScreen、真实文件链接的全部负例、移动平台或完整商业游戏。详细见 [桌面版说明](desktop/README.md)；发布 ZIP 为对应源码及 Windows 二进制便携包，不等同 GitHub 自动生成的仓库源码归档。外部组件须按各自许可取得。

## 引擎模块开发预览（15.65，仅源码）

[统一运行中心 15.65 源码与使用说明](runtime-preview/15.65/README.md) · [许可与外部组件说明](runtime-preview/15.65/NOTICE.md) · [源码 SHA-256 清单](runtime-preview/15.65/SHA256SUMS.txt)

本快照是运行中心的较早开发源版本，与最终下载包的范围不同。新增统一模块界面：KiriKiri/KAG3、Ren’Py、ONScripterYuri 的有限 Web 运行路径，QLIE/AGES 合法明文交接及封包诊断，RPG Maker MV/MZ 的受限原创事件，以及 Unity Web 导出静态诊断。外部运行器需要用户自行依法取得指定版本并配置；本快照不提供完整运行时、商业游戏或新的 Windows 安装包，也不增加已验证的商业原始入口数量。验证范围见源码说明，不能据此认定全部商业游戏可运行。

## 浏览器运行基础技术预览（15.69，仅部分源码）

[源码与原创运行示例](runtime-preview/15.69-foundation/README.md) · [固定上游与构建说明](runtime-preview/15.69-foundation/BUILD.md) · [许可证说明](runtime-preview/15.69-foundation/NOTICE.md) · [SHA-256 清单](runtime-preview/15.69-foundation/SHA256SUMS.txt)

公开可复用的文件内容与运行版本身份、浏览器独立存档、同项目并发锁、固定静态资源等运行基础，以及部分 CrySirror 上游改动和构建配方。原创 Two signals 示例可实际选择、存读档和重新打开页面恢复，已在 Windows Chrome 验证。此源码预览不包含完整商业 QLIE 封包访问适配器、WASM 二进制、私有游戏数据或安装包，不能直接运行下文的两款商业 QLIE 游戏；完整 Rust/WASM 干净重建也尚未认证。它与当前 Windows 下载版和下文的本机开发测试记录是不同的交付范围。

## 快速开始

使用 Node.js 24.24.0。没有外部依赖，不需要安装 npm 包、Python、服务器或原版引擎。在本目录打开终端，执行下列命令。

```sh
node --version
node test/smoke.mjs
node galweb.mjs check demo/renpy
node galweb.mjs check demo/kag
node galweb.mjs build demo/renpy Renpy.html
node galweb.mjs build demo/kag Kag.html
```

在浏览器中分别打开 Renpy.html 和 Kag.html，点击「继续」并选择路线。两个示例都是本项目自行编写的虚构短篇。用「导出进度」下载 JSON，再通过「导入进度」重新打开。读取时先重放选择与推进记录，检查项目标识、引擎、版本和源位置。验证失败保留当前会话。进度不能在两个项目或引擎之间混用。生成文件若已存在，构建会拒绝覆盖，改用新的文件名即可。

## 本地项目

将以上命令中的 demo/renpy 或 demo/kag 替换成自有项目目录。默认检查不会遍历选择。build 将解析后的文字和使用的静态图片嵌入新网页。请只处理有权使用的项目，生成物不应包含无权分发的内容。

### 路线检查的范围

基本命令 `check` 检查引擎识别、支持的语法、静态跳转目标和初始可见状态。后续选项若引用未赋值变量或陷入循环，基本检查仍可能成功。`build` 只应用基本检查。

用 `node galweb.mjs check demo/renpy --routes` 或 `node galweb.mjs check demo/kag --routes` 从入口逐一重放受支持的选择序列。结果包含完成的序列数、不同结束位置数和累计推进次数。错误信息给出从 1 开始的选项序号。最多 256 条序列、每条 64 层菜单、累计 250000 次推进，播放器本身的步数限制仍生效。发现错误或超过上限时命令以非零状态退出。检查只覆盖当前转换出的逻辑与初始值，不能验证原作功能、画面或全部结局。


不提供 project.json 时，目录内须有唯一的标准单文件入口。支持 script.rpy、game/script.rpy、first.ks、scenario/first.ks 或 data/scenario/first.ks。此模式只读该文件，项目标识随文本改变。多个模块或图片需要明确的项目清单。

参照 [Ren’Py 配置](demo/renpy/project.json) 和 [KAG 配置](demo/kag/project.json)。转换器依据列出的扩展名选用适配器，不接受两种语言混合。

| 配置 | 要求 |
| --- | --- |
| id | 小写字母开头，2 至 48 个小写字母、数字、短横线或下划线。各项目请使用不同标识 |
| revision | 正整数。修改剧本或选项顺序时递增 |
| title | 1 至 100 字的显示标题 |
| scripts | 1 至 32 个同一引擎的 UTF-8 明文文件 |
| images | 可选的本地 PNG 路径，最多 128 个，仅嵌入引用项 |

路径相对项目目录，使用 / 分隔。文件名以英文、数字、下划线或短横线开头，可包含点和空格。不接受父目录、符号链接、重定向、绝对路径和大小写重名。读取总预算 16 MiB，单个剧本至多 2 MiB，单幅 PNG 至多 4 MiB 且像素面积不超过 16,777,216。仅检查 PNG 文件头和尺寸，像素交给浏览器解码。

## 支持范围

**Ren’Py。** 以 label start 开始。使用四个空格缩进和双引号对白。支持 Character 静态名称、布尔 default、有限 init、if / else、menu、jump 和 return。所有路线需要显式转移或结束。init python 仅识别布尔赋值及有限逻辑条件，不执行 Python。persistent 不连接原作进度。清单可列出 images/sky.png，在源里声明 image sky blue = "images/sky.png"，通过 scene sky blue 显示。部分 with 修饰仅做语法识别。

**KAG。** 以 first.ks 文件开头作为入口。标签用 *name。普通文本每行显示一页，允许行尾等待标记。指令单独占一行，使用 @ 或方括号。支持以 s 收束的连续 link / endlink、jump、同目录 call 与 return、if / else / endif。eval 仅接受 f.name=true 或 f.name=false 形式的常量写入。条件只读已赋值的 f.name 或其逻辑非。image 只接受前页 base 层及清单里的 PNG 路径。没有选项的独立 s 只表示停止点，不能凭此认定游戏结局。具体见 [入口](demo/kag/scenario/first.ks) 和 [子剧情](demo/kag/scenario/relay.ks)。

未实现原引擎的任意脚本、插件、封包、编译脚本、动态图层、音频、视频及专用界面。未知控制语句中止转换。请勿用作不可信目录的隔离工具。

## 游戏兼容性测试记录（开发版）

截至 2026-12-31，GalWeb 开发版已有 **28 个游戏或体验版记录**的浏览器或独立运行器实测（17 个正式游戏原始入口、5 个辅助入口、1 个独立体验版、5 个 AliceSoft 归档样本）；35 个视觉小说标题组的兼容性矩阵中，17 个有原始入口记录、5 个有辅助入口记录、13 个仍待适配。辅助入口仅限章节或事件，不等同于正式新游戏入口。其中 5 款有代表性长路线记录。原始入口通过并不代表核心玩法或完整游戏已适配。下表是开发进度，不是当前公开版的游戏支持承诺：本仓库提供上文所述的 Ren’Py/KAG 明文核心、桌面 Preview 的受限未保护 XP3/KAG 适配器、统一运行中心、外部运行器接口及原创演示；一些测试依赖尚未纳入公开版的专用适配器或独立运行器。未保留真实游戏的原文、画面、音乐、存档或文件于本仓库。

| 游戏 | 引擎 | 实测结果 | 已知限制 |
| --- | --- | --- | --- |
| 少女骑士物语 | QLIE / CrySirror WebAssembly | 原始标题、新游戏、正文推进；关闭 Chrome 与本机服务后重新进入并恢复独立存档 | 15.68 本机开发版；静音，WebGPU 渲染，未验证全剧情、影音或完整通关；未随公开下载包分发 |
| 少女骑士物语 More＆More | QLIE / CrySirror WebAssembly | 原始标题、选择一条路线、正文推进；关闭 Chrome 与本机服务后重新进入并恢复独立存档 | 15.68 本机开发版；仅初测，静音，未验证其他路线、完整影音或原版存档互通；未随公开下载包分发 |
| Lust Theory S1 | Ren’Py | 原始开场；一条主线到片尾并回房间，632 次选择、途中 6 处存读档 | 后段演出简化，非全分支 |
| Lust Theory S3E4 | Ren’Py | 原始开场；城镇任务第 4 阶段，125 次选择、8 处存读档 | 未到结局，部分交互未接入 |
| Moniker Smith's Bloodlines | Ren’Py | 原始开场；跨卷到片尾及路线菜单，读档继续 | 缺图、部分标签缺失，非全分支 |
| 欲望学院 | Ren’Py / RPC2 | 原始开场；两路文字序章、输入、存读档 | 自由探索与交互教程未接入 |
| Once in a Lifetime (1.0.0) | Ren’Py | 原始开场；5 条输入路线到源脚本 return | 静音，演出简化，非全结局 |
| Desert Stalker | Ren’Py | 原始开场；第 14 天，162 次选择、8 次读档 | 后续事件未验证，未到结局 |
| 妹调（meitiaojiao） | NScripter | 原始标题、新游戏；228 条普通路径重放并到回标题位置 | 图片与部分演出缺失 |
| 妹调 FD（sistersexfd） | NScripter | 原始标题；22 条首轮路径与 88 组接续重放到回标题位置 | 附加内容及部分画面未验证 |
| HENPRI | Artemis / PFS | 原始新游戏，简体中文文字版；跨剧本及关闭重开读档。另有文字转换实验：Win32 兼容解释器在浏览器中推进简中 23 页，另两语言各 2 页；重启后恢复第 20–23 页 | 仅基础可读包和转换后的文字层；非原 Artemis 程序渲染，未逐字校验，缺原版界面、音频及演出 |
| LAMUNATION! -international- | KiriKiri Z / KAG | 原始新游戏；四语言菜单、首章续读及关闭重开读档 | 仅文字，路线选择及完整演出未接入 |
| 魔導巧殻 | AGE / OpenMaidEngine | 原始标题、剧情、部署、技能、教学战胜利、战后剧情及关闭重开读档（本机 .NET 桥接）；纯浏览器 WebAssembly 实验已实测原始标题、新游戏菜单与起始系统消息字形渲染，137,544 条原引擎指令、零未知操作码 | 已核对 4.43B；战斗及存读仅由原生桥接验证；Wasm 未验证正式剧情、战斗或真实游戏存档，静音，未纳入公开桌面包 |
| BALDR SKY Dive 1+2 | NeXAS | 非 Steam 版原始标题进入正文，169 条文字路线，浏览器推进及关页重开读档；Steam 版辅助入口及存读档 | 非 Steam 版采用 OpenNeXAS，停在系统菜单；Steam 版尚需手动选择条件和战斗结果，未验证原版战斗或结局 |
| Parfait Remake | NeXAS | 辅助标题、两选、存读档及转换图终点 | 仅文字；非原版结局 |
| BALDR SKY DiveX | NeXAS | 原始标题进入小说篇，OpenNeXAS 脚本机输出 10 章、6,186 条文字并回标题；浏览器推进及关页重开读档 | 仅小说篇文字入口，未在浏览器走完全部章节；其他标题选项、战斗及影音未验证 |
| BALDR HEART | NeXAS | 辅助文字阅读入口、12 个消息位置，第 6 句保存、关页重开恢复并推进第 7 句 | 静态脚本路径转换，未验证原始启动或原版 VM、战斗、演出、结局 |
| WHITE ALBUM（第一作，中文版与英文版） | SDAT | 双语言辅助文本图：19 个事件、973 段对白、3 处选择与 8 选项；两版分别在 Chrome 选择、保存、关闭重开并读档推进 | 日程调度和原始新游戏入口未验证；文字辅助图，非完整路线或原版画面/影音 |
| 玉lian之剑 | Unity | 原始关卡菜单三个入口分别推进 5、4、6 句；首段存档并关页重开恢复、继续 | 仅原菜单与文字序章；动作关、画面与音频未接入，初测部分通过 |
| NightofRevenge（魔女复仇之夜 1.07） | Unity | 原始新游戏→NORMAL→确认；难度及事件位置关页重开读档，继续至四句序章结束 | 仅原菜单和文字事件；其他难度效果、地图、动作玩法及画面未接入，初测部分通过 |
| NUKITASHI（拔作岛） | Artemis / PFS | 正式版辅助章节入口；14 份可读剧本、5,417 个文本节点；简中推进、独立保存、关闭重开恢复及继续 | 未恢复原标题/新游戏流程、原图、音频或完整演出；不是全面兼容，不代表已逐节点验收 |
| NUKITASHI 2（拔作岛 2） | Artemis / PFS | 正式版辅助章节入口；13 份可读剧本、4,600 个文本节点；三个选择进入不同后续脚本并写入不同路线状态，关闭重开恢复及继续 | 非原始新游戏入口；仅限定文本图，无原图、音频及完整演出；不是逐节点或全部路线验证 |
| NUKITASHI 2（体验版） | Artemis / PFS | 独立体验版标题、新游戏、语言及首章续读、关闭重开读档 | 仅体验版文字；正式版当前仅有上述辅助章节入口 |
| Rance 4.1 | AliceSoft System 3 | WebAssembly 原始标题、176 个不同分页、手动存读档 | 未验证完整菜单、战斗及结局 |
| Rance 4.2 | AliceSoft System 3 | WebAssembly 原始标题、多轮菜单、676 次翻页 | 刷新保留已读记录；手动存读及结局未验证 |
| Rance 01 | AliceSoft System 4 | 原始标题菜单及连续画面变化 | 未验证完整剧情及手动存读档 |
| Rance 02 | AliceSoft System 4 | 原始标题；26 次操作，观察到后续纹理与交互菜单 | 影片留空，手动存读及结局未验证 |
| Rance 09 | AliceSoft System 4 | 原始标题；推进、手动保存和读取后继续操作 | 未验证重启后读档、完整战斗及结局 |

另列剧情 RPG 初测（不计入上述 28 项或 35 个视觉小说标题组）：**OVER·DeviL**（RPG Maker MV）已实测明文事件辅助入口、六档难度选择中的第 3 档、关闭重开恢复难度及事件状态，并通过游戏自带序章跳过选项转移至下一张地图、推进 4 条自动对话。未验证原版标题、地图行走、战斗及完整游戏；该适配仍属本机开发版范畴。

**Magical Girl Celesphonia（魔法少女天穹法妮雅）**（RPG Maker MV）已在本机浏览器执行裁剪的开源 MV CoreScript，实际队伍初始化、初始地图事件、问答与两种奖励结算、难度选择、关闭重开继续和游戏内读档；原有明文窗口皮肤仅从本机读取。公共事件自定义脚本条件处停止，未运行安装目录的专有插件，未验证后续地图行走、战斗、结局或完整游戏。

另外，Rance 08 已载入并显示标题，但后续输入未稳定推进；Rance 5D 的运行检查遇到未知指令，均未列入上方 28 项。表中路径重放次数不等于不同结局数量。Agent17 另有官方 Ren’Py Web 引擎上的标题菜单映射测试：简中和英文的新游戏按钮、有限初始化及语言设置跨重启恢复；在原脚本保护指令前停止，未进入正文、未接入原始标题画面或游戏存档，不计入上述 28 项。后续以原始标题、正常新游戏启动和进入实际游戏为主要验收目标，不把章节阅读或仅标题显示计入新的原始入口。

### QLIE 浏览器运行模块（15.68 本机开发版，尚未公开分发）

本机开发版复用 CrySirror 的 Rust QLIE 解释器与浏览器宿主，编译为 WebAssembly，WebGPU 渲染，从用户已经合法取得且有权处理的本机游戏文件按需读取所需区间，浏览器独立存读进度。上述两款的早期实际输入与关闭浏览器和服务后恢复通过独立技术日志审核。仅当前验证的本机环境和版本；未确认全部安装版、原版存档互通、完整剧情或音视频。公主恋人现有安装中的附加包来源未确认，故未启动，不计入新增入口。此运行模块及其第三方运行器还未纳入公开 Windows 下载包或 15.65 源码预览，发布前须另行完成对应源、许可与资源隔离审核。

### 本地运行架构实验（尚未发布）

独立实验使用 Boxedwine 在浏览器中运行 Win32 兼容解释器，并验证原创短篇双分支、跨浏览器与服务重启存读、DirectDraw 8/32 位同色深测试及按需只读数据加载。一个逻辑约 5 GiB 的原创稀疏文件测试，首次运行与重启分别加载约 46 KB、38 KB 项目数据，另有每轮约 102 MB 运行时传输；这是合成测试，不表示所有游戏的体积、内存、性能或兼容性。真实本机游戏的文字预览仍有限制，未证明通用原版 EXE 或纯浏览器完整玩法。该实验组件、第三方运行时、实验源码、游戏资源、存档均未随公开桌面 Preview 分发；未来纳入发布须单独验证兼容、资源边界和对应许可证。

## 测试

离线 smoke 使用两个合成项目，检查 Ren’Py 三条选择路径、KAG 两条路径、调用期间存读、返回目标、跨引擎存档拒绝、危险语法拒绝、页面内容安全策略与输出保护。该脚本不访问网络，不启动浏览器。可在浏览器另行检查生成文件、各选择和进度操作。

## 离线复现

源码固定使用 Node.js 24.24.0。按快速开始逐条运行即可。另可使用配套的 npm 11.6.2。以下命令均在单独的干净源码副本中执行。无需安装任何依赖。

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
npm ls --all --offline
npm test
npm run check
npm run build
node --input-type=module -e "import{readFileSync}from'node:fs';import{createHash}from'node:crypto';for(const f of ['Renpy.html','Kag.html'])console.log(f,createHash('sha256').update(readFileSync(f)).digest('hex'))"
```

在第二份相同的干净副本中重复相同步骤，两个同名页面的 SHA-256 应逐一相同。构建不会嵌入当前时间或工作目录。测试或重新生成前，请确认输出文件名未被占用。

浏览器抽查可在离线环境完成。打开两个生成文件，分别从开头推进至选项。为第一份示例导出进度后换路线，再导回检查菜单。第二份在调用的子剧情中导出，重新打开后导入，推进应返回主剧情。把第一份的进度导入第二份，应提示不匹配并保留当前会话。播放器底部可以展开许可正文。
