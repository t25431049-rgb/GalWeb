// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {ensure,bytes,attributes} from '../files.mjs'
import {verifiedKit,hash} from './components.mjs'
import {extend} from './ren/webzip.mjs'

const local=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const template=local('ren/story.rpy'),boot=local('ren/boot.js')
export function compileStory(buf){
 ensure(buf.length<=65536,'故事不能超过 64 KiB。')
 let data
 try{data=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(buf))}
 catch{throw Error('请选择 UTF-8 JSON 故事。')}
 const valid=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&/^[a-zA-Z0-9 .,!?'"():;\/+-]+$/.test(v)
 const object=(v,size)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===size
 ensure(object(data,3)&&data.format==='galweb.age/1'&&valid(data.title,32)&&Array.isArray(data.nodes)&&data.nodes.length>=2&&data.nodes.length<=128,'需要 galweb.age/1 英文故事，标题不超过 32 字符，2 至 128 幕。')
 const reached=new Set([0])
 for(const [i,n] of data.nodes.entries()){
  ensure(reached.has(i)&&object(n,2)&&valid(n.text,100)&&Array.isArray(n.choices)&&n.choices.length<=2,'请检查第 '+(i+1)+' 幕的可达性、短英文文字及选项数。')
  for(const c of n.choices){
   ensure(Array.isArray(c)&&c.length===2&&valid(c[0],25)&&Number.isInteger(c[1])&&c[1]>i&&c[1]<data.nodes.length,'第 '+(i+1)+' 幕需要短英文选项和向前的目标序号。')
   reached.add(c[1])
  }
 }
 // Project strings never occur in source syntax or screen/action names.
 const encoded=Buffer.from(JSON.stringify(data)).toString('base64')
 const init='init -10 python:\n    import json, base64\n    story = json.loads(base64.b64decode("'+encoded+'"))\n    config.name = story["title"]\n'
 let code=init+template.replace('@ID@',hash(buf))+'\nlabel main_menu:\n    call screen cover("PROLOGUE", config.name, "Choose a new story or restore your saved place.", "New story", Return(1), "Load 01", FileLoad(1,page="1",confirm=False))\n    return\n\nlabel start:\n    jump scene_0\n'
 for(const [i,n] of data.nodes.entries()){
  const key='story["nodes"]['+i+']'
  const option=j=>j<n.choices.length?key+'.get("choices")['+j+'][0], Return('+(j+1)+')':j===0?'"Title", Return(0)':'"Load 01", FileLoad(1,page="1",confirm=False)'
  code+='\nlabel scene_'+i+':\n    call screen cover("STORY    /    '+(i+1)+'", config.name, '+key+'["text"], '+option(0)+', '+option(1)+')\n'
  for(const [j,c] of n.choices.entries())code+='    if _return == '+(j+1)+':\n        jump scene_'+c[1]+'\n'
  code+='    return\n'
 }
 return {count:data.nodes.length,script:Buffer.from(code)}
}
export async function nativePlayer(opts,path){
 attributes([path])
 const story=compileStory(bytes(path,65536))
 attributes([path])
 const {files,runtime}=verifiedKit(opts)
 const map=new Map([...files].map(([k,v])=>[k.slice(3),v]))
 const html=map.get('index.html').toString().replace(/<link [^>]+>/g,'')
  .replace(/<script>\s*\/\/ The URL to game.zip[\s\S]*?<\/script>/,'<script src="boot.js"></script>')
  .replace('web-presplash.jpg','data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
  .replace(/<a href=[^>]*>[\s\S]*?<\/a>/g,'').replace(/<input id="ID_SavegamesImport"[^>]*><\/input>/,'')
  .replace('id="ContextContainer"','id="ContextContainer" hidden').replace('oncontextmenu="event.preventDefault()"','')
  .replace('<script async type="text/javascript" src="renpy.js"></script>','<output id="gw-status" style="position:fixed;left:12px;top:6px;z-index:99999;color:white;background:#132539;font:16px sans-serif" aria-live="polite"></output><script src="launch.js"></script>')
 const pre=map.get('renpy-pre.js').toString().replace('FS.mount(IDBFS','window.mountProject(); FS.mount(IDBFS')
  .replace('printMessage("Error syncing IDBFS: " + err);','reportError("Save storage unavailable.",err); return;')
 ensure(!/serviceWorker|https?:\/\/|onchange=|<script>/i.test(html)&&html.includes('src="boot.js"')&&html.includes('src="launch.js"')&&pre.includes('window.mountProject()')&&pre.includes('Save storage unavailable.'),'Web 模板不符。')
 map.delete('index.html')
 map.set('',Buffer.from(html));map.set('renpy-pre.js',Buffer.from(pre))
 map.set('launch.js',Buffer.from('window.launchStory()'))
 map.set('game.zip',extend(runtime,[['game/script.rpy',story.script]]))
 const id=hash(JSON.stringify([hash(boot),...[...map].map(([k,v])=>[k,hash(v)])]))
 map.set('boot.js',Buffer.from(boot.replace('@ID@',id)))
 const base='/'+randomBytes(24).toString('hex')+'/',host='127.0.0.1:47667',origin='http://'+host
 const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src data: blob: 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  const site=req.headers['sec-fetch-site']
  if(req.method!=='GET'||req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||!req.url.startsWith(base)||site==='cross-site'||site==='same-site'&&req.url!==base){res.writeHead(403);res.end();return}
  const k=req.url.slice(base.length)
  if(!map.has(k)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',k===''?'text/html;charset=utf-8':k.endsWith('.js')?'text/javascript':k.endsWith('.wasm')?'application/wasm':'application/octet-stream')
  res.setHeader('Content-Length',map.get(k).length)
  res.end(map.get(k))
 })
 await new Promise((ok,no)=>{server.once('error',no);server.listen(47667,'127.0.0.1',ok)})
 return {id,count:story.count,url:origin+base,stop(){server.close();server.closeAllConnections()}}
}
