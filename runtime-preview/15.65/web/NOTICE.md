# GalWeb 本机运行器配置 · 来源

Copyright (C) 2026 GalWeb contributors

原创部分按 GNU GPL version 3 only（GPL-3.0-only）提供，完整许可见 [根目录 LICENSE](../LICENSE)。在适用法律允许范围内不提供担保。本项目独立开发，项目名称和引擎标识不表示上游背书。

- Config.cs 与 Build.cmd 是 Windows 配置窗口及编译入口。host.mjs、components.mjs、check.mjs 实现本地服务、组件核对及基础测试。verify-sdk.mjs 是可选的只读 ZIP 条目检查器。
- core/ 沿用 GalWeb 原 GPL-3.0-only 通用解析器与进度代码。保留它自己的来源及许可说明。其中提及的旧项目示例、测试、npm 元数据不属于本次源码集。
- ren/ 是 GalWeb 的受限数据生成器、ZIP 组装、GW1 服务和浏览器页面。ren/sdk.json 仅包含官方组件所需的相对文件名、长度、摘要。ren/demo/ 为原创剧本。
- ons/ 为 GalWeb 的原创脚本、图形生成器、页面、外部明文目录审核和画布接入代码。make-mail.mjs 和 check-ons.mjs 为原创外部项目生成器与测试。此目录不含 ONScripterYuri 引擎实现或打包后的引擎。
- 本目录为继承的源码子集，独立构建/测试工具、外部引擎运行时和私有配置不在其中；构建步骤见 [根目录 README.md](../README.md)。保持文件原始编码与换行。用户选入的其他材料不在本项目的许可范围内。请独立核实其来源和使用条件。

本预览沿用的 components.mjs 版本核对路径可检查符号链接、大小、打开时的 ino/dev 与内容 SHA-256，并非所有文件均检查 nlink、ctime 或 Windows 重解析属性；通用 Ren’Py 核心也不具备这类完整检查。按根目录 README 的可信本机目录和独占使用限制操作。
