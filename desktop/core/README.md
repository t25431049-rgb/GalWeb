# GalWeb · Source Alpha

本地明文剧本转换器。它将受限的 Ren’Py 或 KAG 文本编译为统一剧情数据，再生成一份可离线打开的 HTML。两个入口共用播放器、选择、条件、位置记录和进度导入导出。

这是独立试验项目，与其他同名或名称相近的项目无关联，也不代表任何原引擎的官方网站或官方产品。原创核心及随附示例采用 [GPL-3.0-only](LICENSE)，请同时阅读 [来源与许可](NOTICE.md) 和 [第三方声明](THIRD_PARTY_NOTICES.md)。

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
