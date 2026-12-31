// SPDX-License-Identifier: GPL-3.0-only
const frame=document.createElement('iframe')
frame.tabIndex=-1
frame.title='Ren’Py Web'
let key='',current='',connected=false
async function api(name,body={}){
 const r=await fetch('api/'+name,{method:'POST',mode:'same-origin',credentials:'omit',redirect:'error',headers:{'X-Session':key,'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!r.ok)throw Error(r.status===409?'存档与当前项目或运行状态不符。':'会话中断或请求未完成。请刷新页面重新连接。')
 return r.json()
}
function failed(){
 connected=false
 el('pair').disabled=true
 el('pin').hidden=true
 el('info').textContent='运行器连接中断。可先导出进度，再重新打开页面。'
}
async function next(){
 try{
  while(connected){
   const q=await api('next')
   if(!q.id)continue
   current=q.id
   frame.contentWindow.postMessage({gw:q},location.origin)
   break
  }
 }catch{failed()}
}
const boot=setTimeout(()=>{if(!connected)el('note').textContent='未能启动 Web 引擎，请检查当前浏览器的 WebAssembly 和 WebGL 支持。'},45000)
window.addEventListener('message',async e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow||!e.data?.gw)return
 const v=e.data.gw
 try{
  if(v.ready&&!connected){
   key=(await api('claim',{version:v.ready})).key
   clearTimeout(boot)
   connected=true
   document.querySelector('small').textContent='浏览器本机 · '+v.ready
   next()
   await run({inputs:[]})
   el('pair').disabled=false
  }else if(connected&&current&&v.id===current){
   current=''
   await api('result',{id:v.id,state:v.state})
   next()
  }
 }catch{failed()}
})
el('pair').onclick=async()=>{
 const b=el('pair')
 b.disabled=true
 try{
  const data=await api('pair',{enable:el('pin').hidden})
  el('pin').hidden=!data.code
  el('pin').value=data.code||''
  b.textContent=data.code?'停止配对':'启用桌面配对'
  el('info').textContent=data.code?'仅限本人。请保持此页运行。桌面端选择同一项目文件夹（内置项目为 ren/demo），检查后粘贴此码。两边分别保存。':'桌面配对已停止。'
  if(data.code)el('pin').select()
 }catch{failed()}
 finally{b.disabled=!connected}
}
frame.src='vm/index.html'
document.body.append(frame)