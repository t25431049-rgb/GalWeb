# 来源与修改

0.3.3 Preview 集成自有 XP3 读取、原创夹具和运行中心，移除了私有清单及本机配置。已对照 [KiriKiri Z 归档读取实现](https://github.com/krkrz/krkrz/blob/master/base/XP3Archive.cpp) 核查格式，未移植其代码。未重新分发第三方运行器。

Copyright (C) 2026 GalWeb contributors. SPDX-License-Identifier: GPL-3.0-only. 见 LICENSE。无担保。原有各源文件的版权声明保留。

- 控制页、模块调度、文件校验、演示生成、交接及测试由 GalWeb 贡献者提供。web/ 来自 GalWeb 15.63 的原创源码子集，保留上游 GalWeb 声明。该目录中旧说明涉及的独立配置窗口、验证脚本和构建命令不属于这套子集。本版构建与启动方式以根目录 README.md 为准。Ren’Py、ONS、字体与 Node 来源详见 [外部组件说明](web/THIRD_PARTY_NOTICES.md)。
- arc/ 复用 GalWeb ArchiveIntake rev3，修正测试命令指向 test-delta.mjs。unity/ 为 GalWeb Unity v2 的静态检查器，不引入旧托管器。rpg/ 为 GalWeb 原创模块 0.02，page.mjs 在原生成器基础上返回内存页面。rpg/README.md 旧独立测试统计仅为来源说明，未附独立私有报告。交接和事件示例均为原创。
- kag/ 沿用 GalWeb 15.64 的 XP3 校验、脚本准入及页面适配。15.65 增加固定盘、重解析点、单链接及读取前后身份检查，限定为通过准入的闭包启动，加入完整依赖指纹和浏览器写入锁。
- Kirikiroid2 Web 是第三方部署，参考其[上游许可与多方声明](https://github.com/fenghengzhi/kirikiroid2-web/blob/443ccb37b181cebe2cdc4472f0aa8c58b88ed51e/LICENSE)和[部署站点](https://krkr2.fenghengzhi.com/)。部署标记 443ccb37b181cebe2cdc4472f0aa8c58b88ed51e-40426910458-1。外部 KAG3 for Z 见 [W.Dee 与贡献者说明](https://github.com/krkrz/kag3/blob/1f3ab309106d210e3169bbbe0fb4e066ae463b42/README.md)。不附其脚本、引擎、资源包、字体或二进制，不主张可将第三方部署原样再分发。
- 本源码集只含 GalWeb 源和原创测试，第三方组件仅提供接口与摘要。外部组件与用户文件各按其原许可使用。不得将个人配置、商业项目、存档或测试记录加入发布包。

- 0.3.5 Preview AGE 适配器由 GalWeb 贡献者提供。OpenMaidEngine 的 MIT 源码及微软 .NET 构建组件由使用者自备，固定版本见配套的 ../age-build/README.md。运行组件旁保留原作者许可和 .NET 第三方声明。
