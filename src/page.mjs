// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {makeSession,mount} from './player.mjs'
const license=readFileSync(new URL('../LICENSE',import.meta.url),'utf8')
  .replace(/\r\n?/g,'\n').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const css=`
*{box-sizing:border-box}details{margin:1.2rem 0;font-size:.85rem;color:#bad0de}summary{cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}body{margin:0;background:#10202b;color:#eff9ff;font:17px/1.7 system-ui,sans-serif}main{width:min(94%,820px);margin:7vh auto}header,footer,#controls{display:flex;align-items:center;gap:12px;flex-wrap:wrap}header{justify-content:space-between}h1{font:500 1.7rem/1.4 Georgia,serif;margin:0}article{border:1px solid #547889;border-radius:18px;background:#19313f;overflow:hidden;margin:25px auto}section{padding:clamp(20px,5vw,40px)}#speaker{font-weight:700;color:#a3ecda}#line{font-size:1.25rem;min-height:5rem;white-space:pre-wrap;overflow-wrap:anywhere}button,label{display:inline-block;font:inherit;background:#20485b;color:inherit;border:1px solid #719da9;padding:8px 20px;cursor:pointer;border-radius:12px}button:hover,label:hover,button:focus-visible,label:focus-within{outline:2px solid white}#controls button{color:#123133;background:#a3ecda;font-weight:650}img{display:block;max-height:45vh;width:100%;object-fit:contain}img[hidden]{display:none}small{opacity:.82}input{width:1px;position:absolute;opacity:0}
`
const digest=s=>createHash('sha256').update(s).digest('base64')
export function render(story){
  const data=JSON.stringify(story).replaceAll('<','\\u003c')
  const code=('('+mount.toString()+')(JSON.parse(document.getElementById("story").textContent),'+makeSession.toString()+')').replace(/\r\n?/g,'\n')
  const policy="default-src 'none'; script-src 'sha256-"+digest(code)+"'; style-src 'sha256-"+digest(css)+"'; img-src data:; base-uri 'none'; form-action 'none'"
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GalWeb �� �����Ķ�</title><style>${css}</style></head>
<body><main><header><h1 id="title"></h1><small>GalWeb �� Source Alpha</small></header>
<article><img id="art" alt="" hidden><section>
<div aria-live="polite"><div id="speaker"></div><p id="line"></p></div><div id="controls"></div>
</section></article>
<footer><button type="button" id="save">��������</button><label>�������<input id="load" type="file" accept=".json,application/json"></label><small id="note" role="status"></small></footer>
<details><summary>GalWeb ������ �� GPL-3.0-only �� �޵���</summary>
<p>? 2026 GalWeb Source Alpha contributors. ���������� GNU GPL �� 3 ����Ȩ�����������޸ĺ��ٷַ����ⲿ����ľ籾��ͼƬ��������ԭ�����ɡ�</p>
<pre>${license}</pre></details>
</main><script type="application/json" id="story">${data}</script><script>${code}</script></body></html>`
}
