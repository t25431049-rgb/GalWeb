[English](README.md) · **简体中文**

# GalWeb 运行中心 · Windows x64 · 0.3.5 Preview

从主窗口点击“浏览器运行中心”。可以先选择外部组件目录，或留空点“打开运行中心”。组件需合法自备，应用没有自动下载功能。默认路径相对于 center 目录。只选择自己有权使用的可信本地普通目录，使用时不要修改输入。不支持网络共享、链接或重解析点。只读检查不能代替安全沙箱。

页面提供原创试用入口和本地项目选择。加载项目前会核对组件，缺文件、版本不符或内容超出允许范围时停止。只有受支持的输入才有运行链接。保存后先关闭游戏页，再停止服务。关闭桌面程序也会终止服务。不要分享含令牌的本机链接。控制页使用 127.0.0.1:47665。运行页使用 47661、47664、47666、47667 等本机端口。

## 用户自行准备的运行器

只需要目标引擎的组件。控制页右上角可在当前会话选择组件父目录。默认目录名为 components，Ren’Py、ONS 与 AGE 可共用一个父目录，指定 ONS 或 AGE 的独立父目录时优先使用该目录，KAG 可以单独选择。手动选择的原文件只读。未经核对的版本和缺失文件会被拒绝。

- AGE 使用独立构建的 age-wasm 子目录。选择包含该子目录的父目录，打开 AGE / OpenMaid，启动播放器，再打开运行页。可以选择自己的 galweb.age/1 明文 JSON，或试读原创《夜港》。故事文件只由浏览器读取。每幕最多两个向后推进的选项。浏览器将 VM 原生的 SAVE.DAT 字节按文件内容和组件版本隔离保存于 127.0.0.1:47666。更换文件、换浏览器配置或更换组件会得到新的存档空间。不要清除站点数据。同一项目同时只能有一个标签页操作。此模块不接收商业安装、原始游戏指令、插件、素材或外部存档。AGES 7 属于另一引擎。构建方法见[外部组件构建](../age-build/README.zh-CN.md)。
- Ren’Py 8.5.3 使用原始 SDK 根目录 renpy-8.5.3-sdk 和同版网页套件目录 web。534 个 SDK 成员和 5 个 Web 文件逐项核验。原生模式支持同一 galweb.age/1 故事文件的短英文子集（标题 32、正文 100、选项 25 个字符，允许英文字母、数字、空格与常见标点）。选择故事 JSON 后打开运行页，点 New story，点右上 Save 01 并等 Synced，重新打开选择 Load 01。一次一槽。明文项目模式仅接受 GalWeb 受限静态工程，浏览器运行官方 Web 引擎解释自动生成的控制流。游戏提供的 Python、类与插件不会在本机执行。浏览器启动可能需要几十秒。
- ONScripterYuri 0.7.7beta 为用户独立提供的 GPL v2 组件，不与本工具合并分发。启动时 需要 onsyuri_web 目录的 onsyuri.js 与 onsyuri.wasm，父目录另放 LiberationMono-Regular.ttf 2.1.0。只支持通过 web/ons/project.mjs 白名单的外部明文项目和原创示例。具体约束见 web/ons/project.mjs。使用引擎内存档菜单，保存后等待浏览器同步。
- KiriKiri 需要单独取得 [Kirikiroid2 Web](https://github.com/fenghengzhi/kirikiroid2-web/tree/443ccb37b181cebe2cdc4472f0aa8c58b88ed51e) 的已核部署文件及 [KAG3 for Z](https://github.com/krkrz/kag3/tree/1f3ab309106d210e3169bbbe0fb4e066ae463b42)。以 kag/pins.json 的 35 个相对路径和摘要为准。默认放在 components/kag。没有包含第三方部署文件，也没有验证从源码重建同一份 WASM。KAG3 使用独立明文目录、data/scenario、scenario 或标准 XP3 中的 first.ks。仅允许静态文字、受限链接、跳转、书签等。拒绝保护标记、校验失败、项目 TJS、动态表达式、原生插件、音视频与未支持的封包条目。新的存档区由框架及 JS/WASM 等全部 35 个内容摘要与规范化剧本共同决定；同内容共享，版本改变会隔离，未迁移旧档。

## 受限能力和静态检查

- QLIE / AGES 7 的 PACK 与 RIO.ICI 只核对格式线索，绝不据此执行封包。授权方已转换且未受保护的 KAG 或 Ren’Py 明文可通过 intake.json 交接，参照 examples.mjs 和 arc/test-delta.mjs。声明需逐文件 SHA-256。每次交接在本用户临时目录 GalWebHub-* 生成独立副本，耗时可达数分钟。若需清理请先退出并核对目录。必须同时具备本次 stage 正常退出、handoffReady 为真及 requireComplete 成功，才会调用核心 check --routes。自动路线最多 256 条。成功时使用 GalWeb 限定播放器，不能等同源游戏启动。
- RPG 事件入口只读 rpg/trusted.json 固定的两份原创 demo JSON。支持 MV 1.6.2 的 356 与 MZ 1.9.0 的 357 中有限 GalWebLab 1.0.0 指令。对话、选择、装备和变量的进度可导出导入。任意插件、355、655、媒体和未知命令不运行。不实现完整地图、并行事件、战斗或 RPG Maker 原生存档。
- Unity Web v2 仅检查本机已有 Web 导出目录。不执行加载器，不托管任何导出文件，结构符合也仍为 needs-review。其他未接纳输入没有运行按钮。


## 本地数据与测试

在原生设置页选的组件路径仅在桌面进程存活期间保留。浏览器页面临时切换的路径在停止服务后失效。不读取旧开发版的私有设置。不同浏览器、运行器和项目版本之间不保证进度互通。浏览器清理站点数据可能删除存档。

从 center 目录可运行 ../runtime/node.exe test.mjs 及 test-linked.mjs。构建时还会运行 arc/test-delta.mjs、unity/test-unity.mjs。测试使用原创材料，会在临时目录写入样本。若系统不允许创建真实文件链接，相关测试单列 SKIP，不影响应用对链接的拒绝。完整运行器测试需要用户自备相应组件。见 [来源](NOTICE.md) 和 [许可证](LICENSE)。
