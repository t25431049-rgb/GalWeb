// GalWeb canvas session. No script translation or frame streaming.
'use strict'
var g_onsyuri_module, g_onsyuri_index={}, g_onsyuri_filemap={}
function scale_full(){} // CSS keeps the native aspect ratio.
function fetch_file(){throw Error('No lazy source')}
function playVideo(){throw Error('No video on this profile')}
const canvas=document.getElementById('canvas')
const statusLine=document.getElementById('status')
const flushButton=document.getElementById('flush')
const ready=s=>statusLine.textContent=s
canvas.addEventListener('contextmenu',ev=>ev.preventDefault())
let fs,dir,pending=Promise.resolve(),fatal=false
function sync(populate){
 return new Promise((ok,no)=>fs.syncfs(populate,err=>err?no(err):ok()))
}
function failed(){
 fatal=true;ready('无法同步或启动。请保留此页并检查浏览器存储。')
 flushButton.disabled=true
}
function flush_save(){
 if(fatal||!dir)return
 ready('正在同步…')
 pending=pending.then(async()=>{
  if(fatal)return
  await sync(false)
  ready(fs.readdir(dir).includes('save1.dat')?'已同步 · 存档 01':'已同步 · 暂无游戏存档')
 }).catch(failed)
 return pending
}
flushButton.onclick=()=>{flush_save();canvas.focus()}
document.getElementById('back').onclick=async e=>{
 e.preventDefault()
 await flush_save()
 if(!fatal)location.replace('../')
}
async function start(){
 const cfg=await fetch('game.json',{redirect:'error'}).then(r=>r.json())
 document.title=cfg.caption+' · GalWeb'
 if(!navigator.locks)throw Error('Storage locks unavailable')
 await navigator.locks.request(cfg.save,{ifAvailable:true},async lock=>{
  if(!lock){ready('该游戏已在另一个标签页运行，请关闭它再重试。');return}
  const mod={canvas,noInitialRun:true,onAbort:failed}
  g_onsyuri_module=mod
  await onsyuri(mod)
  fs=mod.FS
  fs.mkdir('/game')
  fs.mkdir(cfg.save)
  fs.mount(mod.IDBFS,{},cfg.save)
  await sync(true)
  dir=cfg.save
  for(const name of cfg.files){
   const r=await fetch(name,{redirect:'error'})
   if(!r.ok)throw Error('resource')
   if(name.includes('/'))fs.mkdirTree('/game/'+name.slice(0,name.lastIndexOf('/')))
   fs.writeFile('/game/'+name,new Uint8Array(await r.arrayBuffer()))
  }
  flushButton.disabled=false
  canvas.focus()
  ready(fs.readdir(dir).includes('save1.dat')?'已恢复 · 存档 01':'本地存档就绪')
  mod.callMain(['--root','/game','--font','/game/default.ttf','--save-dir',dir,'--enc:utf8'])
  await new Promise(()=>{})
 })
}
start().catch(e=>{console.error(e.message);failed()})