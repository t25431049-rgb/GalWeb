// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {createHash, createHmac, randomBytes, timingSafeEqual} from 'node:crypto'
import {createServer,request} from 'node:http'
import {readFileSync,realpathSync} from 'node:fs'
import {resolve} from 'node:path'
import {checkSteam,saveScope} from './steam.mjs'
import {createInterface} from 'node:readline'
import {importFolder} from './adapters.mjs'
import {makeSession} from './core/src/player.mjs'
import {directory} from './directory.mjs'

const host='127.0.0.1', hex=()=>randomBytes(32).toString('hex'), max=320000
const mac=(key,s)=>createHmac('sha256',Buffer.from(key,'hex')).update(s).digest('hex')
const equal=(a,b)=>typeof a==='string'&&/^[a-f0-9]{64}$/.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const stamp=story=>createHash('sha256').update(JSON.stringify(story)).digest('hex')
const bad=msg=>{throw Error(msg)}
export function project(root){
 if(typeof root!=='string'||!root||/^[\\/]/.test(root))bad('请选择本地项目。本机运行不接受网络路径。')
 const {story}=importFolder(realpathSync(directory(resolve(root))))
 return {story,hash:stamp(story)}
}
function valid(inputs){
 return Array.isArray(inputs)&&inputs.length<=50000&&inputs.every(i=>i===null||Number.isSafeInteger(i)&&i>=0&&i<50000)
}
function handle({story,hash},data){
 if(data.op==='probe')return {version:1,hash,engine:story.engine,capabilities:['state','replay']}
 if(data.op!=='state'||data.hash!==hash||!valid(data.inputs))bad('请求与项目不符。')
 const session=makeSession(story)
 for(const i of data.inputs)session.advance(i)
 const op=session.current
 return {kind:op.kind,at:op.at,speaker:op.speaker||'',text:op.text||'',options:op.options?.map(o=>o.title)||[],background:session.background}
}
async function read(stream,limit){
 let size=0;const chunks=[]
 for await(const b of stream){
  if((size+=b.length)>limit)bad('数据量超过限制。')
  chunks.push(b)
 }
 return Buffer.concat(chunks).toString('utf8')
}
async function listen(route){
 const srv=createServer({maxHeaderSize:8192,requestTimeout:6000,headersTimeout:5000},async(req,res)=>{
  const origin='http://'+host+':'+srv.address()?.port
  const reply=(status,body='',type='application/json')=>{
   if(res.headersSent||res.destroyed)return
   res.writeHead(status,{'Content-Type':type+';charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"})
   res.end(body)
  }
  try{
   if(req.headers.host!==origin.slice(7)||(req.headers.origin&&req.headers.origin!==origin))return reply(403)
   if(req.method==='POST'&&req.headers['content-type']!=='application/json')return reply(415)
   await route(req,reply,origin)
  }catch{reply(400)}
 })
 srv.maxConnections=12
 srv.setTimeout(8000,s=>s.destroy())
 await new Promise((ok,no)=>{srv.once('error',no);srv.listen(0,host,ok)})
 return {port:srv.address().port,stop(){srv.close();srv.closeAllConnections()}}
}
// A provider never receives a file name or a browser token.
export async function provider(p){
 const key=hex()
 const srv=await listen(async(req,reply)=>{
  if(req.method!=='POST'||req.url!=='/galweb/v1'||req.headers.origin)return reply(403)
  const body=await read(req,max)
  if(!equal(req.headers['x-galweb'],mac(key,'Q'+body)))return reply(403)
  const data=JSON.parse(body)
  if(typeof data.nonce!=='string'||!/^[a-f0-9]{64}$/.test(data.nonce))return reply(400)
  const result=JSON.stringify(handle(p,data))
  reply(200,JSON.stringify({result,proof:mac(key,'R'+data.nonce+result)}))
 })
 return {...srv,code:'GW1-'+srv.port+'-'+key}
}
function pair(code){
 const m=/^GW1-([1-9]\d{3,4})-([a-f0-9]{64})$/.exec(code)
 if(!m||+m[1]<1024||+m[1]>65535)bad('配对码格式错误。请粘贴运行器提供的 GW1 配对码。')
 const port=+m[1],key=m[2]
 return data=>new Promise((ok,no)=>{
  const nonce=hex(),body=JSON.stringify({...data,nonce})
  const fail=()=>no(Error('连接失败。请检查运行器是否仍在运行、配对码是否正确。'))
  const r=request({hostname:host,port,method:'POST',path:'/galweb/v1',agent:false,headers:{
   'Content-Type':'application/json','X-GalWeb':mac(key,'Q'+body)
  }},async res=>{
   try{
    if(res.statusCode!==200){res.destroy();return fail()}
    const {result,proof}=JSON.parse(await read(res,1024*1024))
    if(typeof result!=='string'||!equal(proof,mac(key,'R'+nonce+result)))return fail()
    ok(JSON.parse(result))
   }catch{fail()}
  })
  const t=setTimeout(()=>{fail();r.destroy()},3500)
  r.on('error',fail);r.on('close',()=>clearTimeout(t));r.end(body)
 })
}
export async function bridge(p,code='',steam=null){
 const {story,hash}=p,call=code?pair(code):async data=>handle(p,data)
 const saved=saveScope(story,hash,steam)
 const info=await call({op:'probe'})
 if(info?.version!==1||!Array.isArray(info.capabilities)||!['state','replay'].every(c=>info.capabilities.includes(c)))bad('运行器缺少 v1 状态或读档能力。')
 if(info.hash!==hash||info.engine!==story.engine)bad('运行器与所选项目或版本不匹配。请重新配对。')
 async function view(inputs){
  if(!valid(inputs))bad('进度格式错误。')
  const v=await call({op:'state',hash,inputs})
  if(!['say','choice','end'].includes(v?.kind)||!Array.isArray(v.options)||!v.options.every(t=>typeof t==='string')||
    ![v.text,v.speaker,v.at].every(t=>typeof t==='string')||(v.background!==null&&(!Object.hasOwn(story.media,v.background)||typeof v.background!=='string')))bad('运行器返回格式不符。')
  const art=v.background===null?null:story.media[v.background]
  return {kind:v.kind,title:story.title,text:v.text,speaker:v.speaker,options:v.options,art,
   save:{format:1,id:saved.id,revision:story.revision,engine:story.engine,at:v.at,inputs}}
 }
 await view([])
 const token=hex()
 const page=readFileSync(new URL('./room.html',import.meta.url))
 const js=readFileSync(new URL('./room.js',import.meta.url))
 const srv=await listen(async(req,reply,origin)=>{
  if(req.method==='GET'&&req.url==='/')return reply(200,page,'text/html')
  if(req.method==='GET'&&req.url==='/room.js')return reply(200,js,'text/javascript')
  if(req.method!=='POST'||req.url!=='/state'||req.headers.origin!==origin||!equal(req.headers['x-session'],token))return reply(403)
  const data=JSON.parse(await read(req,max))
  const loaded=Object.hasOwn(data,'load')
  if(loaded)makeSession(saved,data.load)
  const v=await view(loaded?data.load.inputs:data.inputs)
  if(loaded&&v.save.at!==data.load.at)return reply(409)
  reply(200,JSON.stringify(v))
 })
 return {...srv,token}
}
if(import.meta.main){
 if(process.argv[2]==='--desktop'){
  const input=createInterface({input:process.stdin})
  let active,ended=false
  input.on('close',()=>{ended=true;active?.stop()})
  input.once('line',async line=>{
   try{
    const {root,stamp:checked,code,steam}=JSON.parse(line)
    checkSteam(steam,root)
    const p=project(root)
    if(p.hash!==checked)bad('项目内容已变更，请重新检查。')
    active=await bridge(p,code,steam)
    if(ended)return active.stop()
    console.log(JSON.stringify({ok:true,port:active.port,token:active.token}))
   }catch(e){console.log(JSON.stringify({ok:false,message:e.message}));input.close();process.stdin.pause()}
  })
 }else{
  if(process.argv.length!==3)bad('请指定一个受支持的本地项目文件夹。')
  const s=await provider(project(process.argv[2]))
  console.log('仅与本机 GalWeb 配对。请勿分享。按 Ctrl+C 结束。')
  console.log(s.code)
 }
}
