// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import fs from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import {execFile,fork} from 'node:child_process'
import {promisify} from 'node:util'
import {join,resolve} from 'node:path'
import {attributes,bytes,ensure} from './files.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
ensure(process.versions.node==='24.24.0'&&sha(fs.readFileSync(process.execPath))==='48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e','Node.js 24.24.0 x64 required')
const catalog=JSON.parse(fs.readFileSync('catalog.json'))
const config={kit:resolve('components'),kiri:resolve('components/kag')}
const page=fs.readFileSync('panel.html')
const base='/'+randomBytes(20).toString('hex')+'/'
const origin='http://127.0.0.1:47665'
let busy=false,active,job,current,closing=false
const chooser={native:'Story|*.json',marker:'Archives|*.pack;*.rio.ici',manifest:'Manifest|*.json',event:'Event|*.json',xp3:'XP3|*.xp3'}
async function choose(op){
 const filter=chooser[op]
 const init=filter?"$d=[Windows.Forms.OpenFileDialog]::new();$d.Filter='"+filter+"'":"$d=[Windows.Forms.FolderBrowserDialog]::new();$d.ShowNewFolderButton=$false"
 const code="[void][Reflection.Assembly]::LoadWithPartialName('System.Windows.Forms');[Windows.Forms.Application]::EnableVisualStyles();[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);"+init+";if($d.ShowDialog() -eq 'OK'){[Console]::Write($d."+(filter?'FileName':'SelectedPath')+")};$d.Dispose()"
 const r=await promisify(execFile)(join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-STA','-EncodedCommand',Buffer.from(code,'utf16le').toString('base64')],{windowsHide:true,timeout:180000})
 return r.stdout
}
function run(payload){
 return new Promise((ok,no)=>{
 if(closing)throw Error('已关闭');const w=job=fork('./worker.mjs',[],{silent:true,windowsHide:true,execArgv:['--no-addons','--no-global-search-paths','--max-old-space-size=512']})
 const fail=()=>no(Error('模块未能完成启动，请检查组件与输入。'))
 const timer=setTimeout(()=>{w.kill();fail()},200000)
 w.once('error',fail)
 w.once('exit',()=>{clearTimeout(timer);if(w===active){active=null;current=null}if(w===job){job=null;fail()}})
 w.once('message',result=>{
 clearTimeout(timer);job=null
 if(result.url){
 if(!/^http:\/\/127\.0\.0\.1:\d+\/[a-f0-9]{40,48}\/$/.test(result.url)){w.kill();fail();return}
 active=w
 }
 current={key:payload.key,...result}
 ok(current)
 })
 w.send(payload)
 })
}
async function stop(){
 const child=active
 current=null
 if(child){await new Promise(done=>{child.once('exit',done);if(child.connected)child.disconnect();else child.kill()})}
}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; script-src 'unsafe-inline';style-src 'unsafe-inline';frame-ancestors 'none';base-uri 'none';form-action 'none'")
 function send(n,data){res.writeHead(n,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(data))}
 if(closing||req.headers.host!==origin.slice(7)||!req.url.startsWith(base)||req.headers['sec-fetch-site']==='cross-site'||req.headers.origin&&req.headers.origin!==origin)return send(403,{})
 const r=req.url.slice(base.length)
 if(req.method==='GET'&&r==='panel'){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end(page);return}
 if(req.method==='GET'&&r==='status')return send(200,{api:1,version:'0.3.5-preview',catalog,busy,active:!!active,current})
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-galweb']!=='1'||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0)return send(403,{})
 if(busy)return send(409,{error:'正在检查，请等待当前操作完成。'})
 busy=true
 try{
 if(r==='stop'){await stop();return send(200,{summary:'服务已停止。已经打开的游戏页请手动关闭。'})}
 if(active)return send(409,{error:'请先保存进度，关闭游戏页并停止当前服务。'})
 if(['kit','kiri','ageKit','onsKit'].includes(r)){
 const dir=await choose('folder')
 if(!dir)return send(200,{summary:'已取消。'})
 attributes([dir]);ensure(fs.lstatSync(dir).isDirectory(),'请选择组件目录');config[r]=dir
 return send(200,{summary:'已为本次会话选择目录。启动时将核对固定版本和摘要。'})
 }
 const [key,op,...extra]=r.split('/')
 const item=catalog.find(v=>v.key===key)
 if(extra.length||!item||!Object.hasOwn(item.actions,op))return send(403,{})
 const inBrowser=op.startsWith('demo')||(key==='age'&&op==='player')
 const selected=inBrowser?'':await choose(op)
 if(!selected&&!inBrowser)return send(200,{summary:'已取消。'})
 if(selected)attributes([selected])
 const result=await run({key,op,selected,...config})
 send(result.error?400:200,result)
 }catch(e){send(400,{error:e.code?'操作失败 · '+e.code:e.message})}
 finally{busy=false}
})
server.on('error',()=>process.exit(1))
// One configuration line on the private parent pipe. Never accept paths via HTTP.
let first=''
function configure(chunk){
 first+=chunk
 if(first.length>12000)process.exit(2)
 if(!first.includes('\n'))return
 process.stdin.off('data',configure)
 const prefs=JSON.parse(first)
 for(const key of ['kiri','kit','ageKit','onsKit']){
  const value=prefs[key]
  if(typeof value!=='string'||value.length>620)process.exit(2)
  if(value){attributes([value]);ensure(fs.lstatSync(value).isDirectory(),'directory');config[key]=value}
 }
 first=''
 if(!closing)server.listen(47665,'127.0.0.1',()=>console.log(origin+base+'panel'))
}
process.stdin.setEncoding('utf8')
process.stdin.on('data',configure)
function shutdown(){if(closing)return;closing=true;job?.kill();active?.kill();server.close();server.closeAllConnections();process.exit(0)}
process.stdin.resume();process.stdin.once('end',shutdown);process.once('SIGINT',shutdown)
