// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {createInterface} from 'node:readline'
import {channel} from './ren/channel.mjs'
import {onsyuri,renpy} from './components.mjs'
export async function serve(engine){
 const root='/'+randomBytes(24).toString('hex')+'/'
 const isRen=engine.id==='ren'
 let origin,closed=false
 const link=isRen?channel(engine.p):null
 const server=createServer({maxHeaderSize:8192,headersTimeout:5000,requestTimeout:7000},async(req,res)=>{
  const send=(status,b='',mime='application/json',vm=false)=>{
   if(res.destroyed||res.headersSent)return
   const scripts=vm?"'unsafe-inline' 'unsafe-eval'":"'wasm-unsafe-eval'"
   const ancestors=vm?"'self'":"'none'"
   res.writeHead(status,{'Cache-Control':'no-store','Content-Type':mime,'Content-Length':Buffer.byteLength(b),
    'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"default-src 'none'; script-src 'self' "+scripts+"; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data: blob:; media-src 'none'; frame-src 'self'; frame-ancestors "+ancestors+"; base-uri 'none'; form-action 'none'"})
   res.end(b)
  }
  try{
   if(closed||req.headers.host!==origin.slice(7)||!req.url.startsWith(root)||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')return send(403)
   let k=req.url.slice(root.length)
   if(req.method==='POST'&&link&&k.startsWith('api/')){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
    const chunks=[];let count=0
    for await(const buf of req){if((count+=buf.length)>320000)return send(413);chunks.push(buf)}
    const v=await link.call(k.slice(4),req.headers['x-session'],JSON.parse(Buffer.concat(chunks).toString('utf8')))
    return v===null?send(409):send(200,JSON.stringify(v))
   }
   if(req.method!=='GET')return send(405)
   if(!isRen){
    if(k==='')return send(200,'<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="ons/ui.css"><main><h1>GalWeb · '+engine.caption+'</h1><p>ONScripterYuri Web · 点击选项，回车推进。使用游戏自己的保存菜单后请等待同步，再关闭页面。</p><a href="ons/">进入标题画面</a></main>','text/html;charset=utf-8')
    if(!k.startsWith('ons/'))return send(404)
    k=k.slice(4)
   }
   const b=engine.files.get(k)
   if(!b)return send(404)
   const mime=k===''||k.endsWith('.html')?'text/html; charset=utf-8':k.endsWith('.js')?'text/javascript; charset=utf-8':k.endsWith('.css')?'text/css':k.endsWith('.wasm')?'application/wasm':k.endsWith('.json')?'application/json':'application/octet-stream'
   send(200,b,mime,k.startsWith('vm/'))
  }catch{send(400)}
 })
 server.maxConnections=18
 server.setTimeout(9000,s=>s.destroy())
 try{await new Promise((ok,no)=>{server.once('error',no);server.listen(isRen?0:47661,'127.0.0.1',ok)})}
 catch(e){link?.stop();throw e}
 origin='http://127.0.0.1:'+server.address().port
 return {url:origin+root,stop(){if(closed)return;closed=true;link?.stop();server.close();server.closeAllConnections()}}
}
if(import.meta.main){
 const input=createInterface({input:process.stdin,crlfDelay:Infinity})
 let active,done=false
 input.once('close',()=>{done=true;active?.stop()})
 input.once('line',async line=>{
  try{
   if(process.versions.node!=='24.24.0')throw Error('需要 Node.js 24.24.0。')
   const opts=JSON.parse(line)
   if(!['ren','ons'].includes(opts.engine)||typeof opts.start!=='boolean')throw Error('未知配置。')
   const engine=opts.engine==='ons'?onsyuri(opts):renpy(opts)
   if(opts.start)active=await serve(engine)
   if(done){active?.stop();return}
   console.log(JSON.stringify({ok:true,stamp:engine.p?.hash||engine.stamp||null,summary:engine.title,url:active?.url||''}))
  }catch(e){
   const message=e.code==='EADDRINUSE'?'本机 47661 端口占用。请关闭另一份 ONS 服务，避免切换存档来源。':e.code?'无法读取本地组件或启动服务。请核对访问权限。':String(e.message).slice(0,250)
   console.log(JSON.stringify({ok:false,message}))
  }
  if(!active){input.close();process.stdin.pause()}
 })
}