# GalWeb · 来源与许可

Copyright (C) 2026 GalWeb Source Alpha contributors

GalWeb Source Alpha 的原创实现、说明、配置、测试及随附的原创示例采用 **GNU General Public License version 3 only**（SPDX 标识 GPL-3.0-only）。你可以按照 GNU GPL 第 3 版的条款使用、修改和再分发这些内容。提供本程序是希望它能有用，在适用法律允许的范围内不提供任何明示或默示担保。完整条款见 [LICENSE](LICENSE)。

本项目独立开发，与其他同名或名称相近的项目无关联。项目名称不表示任何原引擎的官方身份或背书。名称仅用于识别自有实现及适配的文本语法。package.json 保持 private，防止意外发布到 npm。

## 源码与内容范围

- src/ren-boolean-init.mjs、src/ren-names.mjs 来自本项目已有的通用布尔初始化和静态图名读取模块。
- galweb.mjs、src/story.mjs、src/kag.mjs、src/page.mjs、src/player.mjs 为本项目的双语法转换、离线网页及统一进度逻辑。
- demo/renpy 与 demo/kag 下的剧本和配置均为自行编写的虚构示例。test/smoke.mjs 只测试合成输入。
- 文档、构建元数据及上述文件均归入本源码包的许可范围。LICENSE 文件本身由自由软件基金会按其原文声明许可逐字复制，未作更改。

## 网页输出

生成 HTML 中的播放器代码保留 GPL-3.0-only。若再分发生成的网页，请遵守所含代码适用的许可，提供完整对应源码和构建说明。导入的外部剧本、图片、商标及存档仍由各自权利人决定使用范围，本项目不授予这些材料的任何权利。

外部工具、未纳入组件及核对方法见 [第三方声明](THIRD_PARTY_NOTICES.md)。
