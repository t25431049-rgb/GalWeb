// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
'use strict'
const el=id=>document.getElementById(id)
const key=location.hash.slice(1)
history.replaceState(null,'','/')
let state,busy=false
async function run(data){
 if(busy)return
 busy=true
 try{
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('请从桌面窗口重新打开，刷新不会恢复会话。')
  const r=await fetch('/state',{method:'POST',redirect:'error',credentials:'omit',mode:'same-origin',
    headers:{'Content-Type':'application/json','X-Session':key},body:JSON.stringify(data)})
  if(!r.ok)throw Error(data.load?'无法恢复。请检查项目版本、存档和运行器。':'操作失败，请检查本机运行器或剧本指令。')
  const v=await r.json()
  el('title').textContent=v.title
  el('speaker').textContent=v.speaker
  el('line').textContent=v.kind==='say'?v.text:v.kind==='choice'?'请选择':'已到剧本停止点'
  el('art').hidden=!v.art
  if(v.art)el('art').src=v.art
  else el('art').removeAttribute('src')
  const controls=el('controls')
  controls.replaceChildren()
  function button(text,inputs){
   const b=document.createElement('button')
   b.textContent=text;b.onclick=()=>run({inputs});controls.append(b)
  }
  if(v.kind==='say')button('继续',[...v.save.inputs,null])
  if(v.kind==='choice')v.options.forEach((o,i)=>button(o,[...v.save.inputs,i]))
  if(v.kind==='end')button('重新开始',[])
  state=v.save;el('save').disabled=false
  el('note').textContent=state.at
 }catch(e){el('note').textContent=e instanceof TypeError?'连接中断，请在桌面端重新启动。仍可导出当前进度。':e.message}
 finally{busy=false}
}
el('load').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f||busy)return
 try{
  if(f.size>300000)throw Error()
  await run({load:JSON.parse(await f.text())})
 }catch{el('note').textContent='请选择有效的 JSON 存档。'}
}
el('save').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:'application/json'}))
 a.download='GalWeb-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
run({inputs:[]})