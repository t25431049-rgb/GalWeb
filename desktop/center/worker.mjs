// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync,mkdtempSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {ensure,attributes,bytes} from './files.mjs'
import {prepare} from './kag/engine.mjs'
import {renpy,onsyuri} from './web/components.mjs'
import {serve} from './web/host.mjs'
import {handoff,metadata} from './gate.mjs'
import {probeUnity} from './unity/unity-web-intake.mjs'
import {createSession} from './rpg/engine.mjs'
import {fixture} from './rpg/fixture.mjs'
import {renderLab} from './rpg/page.mjs'
import {examples} from './examples.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
async function page(html){
 const key='/'+randomBytes(24).toString('hex')+'/'
 let origin
 const s=createServer((req,res)=>{
 if(req.url!==key||req.headers.host!==origin.slice(7)||req.method!=='GET'||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'"})
 res.end(html)
 })
 await new Promise((ok,no)=>{s.once('error',no);s.listen(0,'127.0.0.1',ok)})
 origin='http://127.0.0.1:'+s.address().port
 return {url:origin+key,stop(){s.close();s.closeAllConnections()}}
}
export async function rpg(input){
 ensure(input.protectedMedia===false,'禁止受保护媒体')
 ensure(Array.isArray(input.plugins)&&input.plugins.length===1&&input.plugins[0]?.name==='GalWebLab'&&input.plugins[0].version==='1.0.0'&&input.plugins[0].enabled===true,'只支持 GalWebLab 1.0.0')
 const session=await createSession(input)
 ensure(session.current.kind!=='blocked','拒绝事件 · '+session.current.reason)
 return renderLab(input)
}
let active=null
async function execute({key,op,kit,kiri,selected,ageKit,onsKit}){
 if(key==='age'&&ageKit)kit=ageKit
 if(key==='ons'&&onsKit)kit=onsKit
 const builtin=op.startsWith('demo')
 const sample={demo:'kag',demoXP:'xp3',demoQ:'qlie',demoA:'ages',demoP:'pack',demoI:'ici'}
 const session=()=>mkdtempSync(join(tmpdir(),'GalWebHub-'))
 const resolveInput=()=>builtin?examples(session())[key==='unity'?'unity':sample[op]]:selected
 let report={}
 function ready(summary,evidence={}){
 return {summary,level:active?'ready':'diagnostic',originalVerified:false,example:builtin,evidence,url:active?.url||null}
 }
 if(key==='age'&&op==='player'){
 const {serveAge}=await import('./age/host.mjs')
 active=await serveAge(kit)
 return ready('AGE 组件已核验。请打开运行页，在浏览器内选择自己的明文 JSON。',{runtime:'OpenMaidEngine',version:active.version,vm:'SYS4443',wasm:true,commercialProject:false})
 }
 if(key==='ren'||key==='ons'){
 const dir=join(kit,key==='ren'?'renpy-8.5.3-sdk':'onsyuri_web')
 ensure(existsSync(dir),key==='ren'?'未找到 Ren’Py SDK。选择同时包含 renpy-8.5.3-sdk 和 web 的组件父目录。':'未找到 ONS 组件。选择包含 onsyuri_web 和指定字体的父目录。')
 const pick=key==='ons'?onsyuri:renpy
 const opts={projectDir:builtin?undefined:selected,onsDir:join(kit,'onsyuri_web'),font:join(kit,'LiberationMono-Regular.ttf'),sdkDir:join(kit,'renpy-8.5.3-sdk'),webDir:join(kit,'web')}
 attributes(key==='ons'?[opts.onsDir,opts.font]:[opts.sdkDir,opts.webDir])
 if(key==='ren'&&(op==='native'||op==='demoNative')){
  const {nativePlayer}=await import('./web/native.mjs')
  active=await nativePlayer(opts,builtin?join(process.cwd(),'age','harbor.json'):selected)
  return ready('Ren’Py 8.5.3 · 原生画面与存档 · '+active.count+' 幕 · '+active.id.slice(0,12),{runtime:'renpy-web',project:active.id,save:'IDBFS',verifiedFiles:true})
 }
 const engine=pick({...opts,start:false})
 const stamp=engine.p?.hash||engine.stamp
 ensure(stamp,'项目身份未确认')
 active=await serve(engine)
 return ready(engine.title,{runtime:engine.id,project:stamp,verifiedFiles:true})
 }
 if(key==='kag'){
 ensure(existsSync(join(kiri,'index.wasm')),'未找到 KiriKiri 组件。请选择包含 index.wasm 和 kag 的已核版本目录。')
 const p=prepare(resolveInput(),kiri)
 active=await p.start()
 return ready('KAG3 · '+p.layout+' · '+p.count+' 份剧本 · 存档区 '+p.key.slice(0,12),{contentKey:p.key})
 }
 if(key==='unity'){
 const u=probeUnity(resolveInput())
 ensure(u.capabilities.host===false&&u.capabilities.runtimeVerified===false,'诊断器返回意外能力')
 const flags=u.diagnostics.map(d=>d.code)
 return ready((u.status==='needs-review'?'发现导出结构，仍需人工审查':'文件或布局未通过检查')+' · '+flags.join(' / '),{adapter:u.adapter,status:u.status,flags,host:false,runtimeVerified:false})
 }
 if(key==='archive'){
 const file=resolveInput()
 if(['demoP','demoI','marker'].includes(op)){
 report=metadata(file)
 return ready(report.family+' · '+report.variant+' · '+report.reason+' · 没有读取封包内容',report)
 }
 const h=handoff(file,session())
 active=await page(h.html)
 return ready(h.summary+' · 仅转换后剧本',h.evidence)
 }
 if(key==='rpg'){
 let data
 if(builtin)data=fixture(op==='demoMZ'?'MZ':'MV')
 else{
 attributes([selected])
 const buf=bytes(selected,262144)
 attributes([selected])
 const digest=hash(buf)
 const trusted=JSON.parse(readFileSync(new URL('./rpg/trusted.json',import.meta.url)))
 ensure(trusted.includes(digest),'未登记的事件集。仅本机审阅并预先核准的不可变 JSON 可以进入。')
 data=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(buf))
 }
 const html=await rpg(data)
 active=await page(html)
 return ready('RPG Maker '+data.engine+' · GalWebLab 受限事件，独立 JSON 进度',{profile:data.version,eventOnly:true})
 }
 throw Error('未接纳此模块')
}
if(process.send){
 process.once('disconnect',()=>{active?.stop();process.exit(0)})
 process.once('message',async payload=>{
 try{const r=await execute(payload);process.send(r);if(!active)process.disconnect()}
 catch(e){active?.stop();const message=e.code==='EADDRINUSE'?'本机端口占用，请关闭先前的服务。':e.code?'拒绝读取或运行 · '+e.code:e.message.slice(0,200);process.send({error:message});process.disconnect()}
 })
}