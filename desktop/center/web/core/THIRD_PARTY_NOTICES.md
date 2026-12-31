# 第三方声明

## 随源码提供

唯一附带的外部文本为 [GNU GPL 第 3 版正文](https://www.gnu.org/licenses/gpl-3.0.txt)，版权归 Free Software Foundation, Inc.，2007。LICENSE 保留原文字节。SHA-256 为 `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986`。

不附带第三方库、原引擎代码、SDK、插件、字体、二进制、原作素材或其他游戏的脚本、翻译、存档和报告。Ren’Py 和 KAG 仅描述支持的有限明文语法。此包不含其他同名项目代码。

## 外部工具

- 编译命令和测试通过本机自行提供的 Node.js 24.24.0 执行。使用内置模块 node:fs、node:url、node:path、node:crypto，测试另用 node:assert/strict。浏览器端依靠 DOM、JSON、Blob 等标准能力。
- npm 11.6.2 可选，仅用于运行 package.json 中的本地命令。锁文件仅列本项目。没有运行时、构建、开发或可选 npm 包依赖。
- Node.js、npm、浏览器及外部自动化工具各按其本身条款使用，均未包含在源码或输出网页中。可用 `npm ls --all --offline` 检查本地依赖树。

## 排除范围

本包未并入 GPL-2.0-only 的代码，也未并入来源或许可尚未确认的实现。GNU 的[版本兼容说明](https://www.gnu.org/licenses/quick-guide-gplv3.pdf#page=4)区分只允许第二版的授权与明确允许后续版本的授权。不能将只允许 GPL 第二版的代码直接当成本项目的 GPL 第三版代码。以后如需外部组件，须逐项核实来源、可选授权、署名和对应源码义务。
