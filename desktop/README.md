# GalWeb Desktop Alpha 0.2.0

Windows x64 的本地明文剧本转换工具。解压完整 ZIP 后双击 **GalWeb.exe**。保留同目录的 runtime、core 和 worker.mjs。使用 Windows 10 或 11、.NET Framework 4.8 和现代浏览器。无需另装 Node.js、npm、Python 或管理员权限。可执行文件未签名。

1. 点击「纸船的回信」或「山顶的两盏灯」试用。自己的项目可拖入窗口、浏览选择，或粘贴目录后点「检查项目」。
2. 选择项目目录以外的输出文件夹。默认放在文档目录的 GalWeb 文件夹。检查通过后点击「生成网页」，每次写一个新文件。
3. 点击「在浏览器中打开」，用「继续」和选项推进。点击「导出进度」保存 JSON。下次打开同一网页，通过「导入进度」恢复。

## 兼容范围

| 输入 | 条件 |
| --- | --- |
| Ren’Py 明文 | script.rpy 或 game/script.rpy。有限对白、布尔变量、条件、选择、跳转、返回 |
| KAG 明文 | first.ks、scenario/first.ks 或 data/scenario/first.ks。有限标签、条件、选择、调用和返回 |
| 多文件 | 显式 project.json 清单，UTF-8 剧本，相对引用的 PNG。详见 [核心说明](core/README.md) |
| 未接入 | 加密、封包、二进制脚本、原生插件、任意 Python / TJS、动态图层、音频、视频、战斗与原游戏存档 |

额外路线检查上限为 256 条、64 层和 250,000 次推进。检查通过只表示当前转换模型中的路径到达停止位置。基本检查只检查初态与静态目标。转换超过 45 秒停止。未知语法会显示失败信息。两款原创示例用于验证公开包，其他原型或单独测试记录不代表本版支持范围。

只使用有权处理的可信本地项目。应用不会主动上传数据或启动游戏程序。项目根路径和输出目录可含中文和空格。清单内相对路径仍受核心的字符和长度限制。请选择本地盘，避开网络映射、目录链接或同步盘。生成的 HTML 包含项目文字和被引用的图片，请自行保管。

## 构建

使用 Windows PowerShell 5.1 在本目录执行 `./build.ps1`。默认从 Node.js 官方站和源码仓库下载固定版本运行时与许可，校验后测试、编译并生成新目录 dist-* 和 ZIP。也可提供两个已下载文件以便离线构建。

```powershell
./build.ps1 -NodePath './runtime/node.exe' -LicensePath './runtime/NODE-LICENSE.txt'
```

使用系统 .NET Framework C# 编译器。构建时按 core-pinned.txt 校验 24 个上游文件。若修改核心，请一并审查和更新清单。ZIP 中 SHA256SUMS.txt 列出除清单自身外的全部文件。不同构建时间、编译器标记和压缩元数据可能导致文件哈希变化。

本项目采用 [GPL-3.0-only](LICENSE)，参阅 [来源声明](NOTICE.md) 和 [第三方许可](THIRD_PARTY_NOTICES.md)。不附带商业游戏资料。
