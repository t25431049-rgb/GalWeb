# GalWeb Desktop Alpha

0.3.4 Preview 在 0.3.3 基础上加入 Steam 本机安装选择、可选文件大小比较、版本复核和进度分区。改动涉及桌面窗口、worker、runner、构建及文档。新增 Steam.cs、steam.mjs、depot.mjs 和 steam-test.mjs，原创部分为 GPL-3.0-only。vendor/vdf.ts 单独保留 MPL-2.0，见 THIRD_PARTY_NOTICES.md。

0.3.2 Preview 基于 GalWeb v0.3.1-preview。2026-12-31 修改桌面交互、构建、版本、目录校验组织及文档。新增 directory.mjs、runner.mjs、room.html、room.js、runner-test.mjs 和 RUNNERS.md。上述代码和文档由 GalWeb 贡献者提供，采用 GPL-3.0-only。核心文件和第三方依赖不变。

0.3.1 Preview 以 v0.3.0-rc1 源码包为基础。修改桌面界面、版本信息、构建脚本、错误分类及说明。新增 diagnosis.mjs 和 diagnosis-test.mjs，由 GalWeb 贡献者编写并沿用 GPL-3.0-only。core 文件和第三方依赖不变。

Copyright (C) 2026 GalWeb contributors

本桌面界面、静态适配器登记、XP3 读入器与生成样例、转换桥接、测试、图标与构建脚本采用 GNU GPL 第 3 版（仅此版本，GPL-3.0-only），不提供担保。许可全文见 [LICENSE](LICENSE)。图标由构建脚本绘制。桌面应用与其他同名或名称相似的项目无关联。

核心目录基于 [GalWeb 342e224](https://github.com/t25431049-rgb/GalWeb/tree/342e224f48596622a38c6dec5ed22d6e7ad707fe)。2026-12-31 修改了 core/galweb.mjs 的入口提示、桌面帮助和测试。核心的版权、原创示例及许可见 [core/NOTICE.md](core/NOTICE.md)。未包含第三方游戏、私有适配器或用户记录。生成 HTML 含 GPL 播放器。转载前应核对播放器条款和自有素材的授权。

便携包包含本程序的完整对应源码及构建脚本，见 GalWeb.cs、GalWeb.manifest、worker.mjs、adapters.mjs、xp3.mjs、fixture.mjs、xp3-test.mjs、core 和 build.ps1。修改版再分发应保留相应许可、版权声明和对应源码。独立的 Node.js 运行时及包含组件见 [第三方说明](THIRD_PARTY_NOTICES.md)。


新增 0.3.3 Preview 的浏览器运行中心及 Windows 组件设置界面。原创部分沿用 GPL-3.0-only。见 [模块声明](center/NOTICE.md) 和 [外部组件](center/web/THIRD_PARTY_NOTICES.md)。

0.3.3 Preview 更新 Center.cs、GalWeb.cs 和 GalWeb.manifest，附带 center/ 对应源、center-pinned.txt 及更新的构建脚本和测试。仅从 core/README.md 移除早期开发记录并更新 core-pinned.txt，保留所有版权与许可文件。

0.3.5 Preview adds separate session component roots, an optional OpenMaidEngine build recipe and native Ren’Py Web screen and save support for short English story data. See center/NOTICE.md and age-build/README.md. External engines remain user-supplied and are excluded from these archives.
