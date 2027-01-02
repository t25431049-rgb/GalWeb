// SPDX-License-Identifier: GPL-3.0-only
import {dotnet} from './_framework/dotnet.js'
const $=id=>document.getElementById(id), status=x=>$('status').textContent=x
const utf=new TextEncoder(), digest=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')
const test=(t,s='项目格式不符')=>{if(!t)throw Error(s)}
const text=(s,max)=>typeof s==='string'&&s.length<=max&&s.trim()&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(s)&&s.isWellFormed()
function parse(raw){
 test(raw.byteLength<=65536)
 const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))
 test(p.format==='galweb.age/1'&&Object.keys(p).length===3&&text(p.title,80)&&Array.isArray(p.nodes)&&p.nodes.length>=2&&p.nodes.length<=128)
 const reached=new Set([0])
 for(const [i,n] of p.nodes.entries()){
  test(reached.has(i)&&text(n.text,300)&&Array.isArray(n.choices)&&n.choices.length<=2&&Object.keys(n).length===2)
  for(const a of n.choices){
   test(Array.isArray(a)&&a.length===2&&text(a[0],64)&&Number.isInteger(a[1])&&a[1]>i&&a[1]<p.nodes.length)
   reached.add(a[1])
  }
 }
 return p
}
let vm,version,key,story,release,busy=false
const run=async f=>{
 if(busy)return
 busy=true
 try{await f()}catch(e){status('操作未完成。请核对项目、文字编码、当前标签页或存档版本。');console.error(e)}finally{busy=false}
}
function view(raw,label){
 const [at,steps,branch,lines]=JSON.parse(raw)
 $('where').textContent='第 '+(at+1)+' 幕　/　'+story.nodes.length
 $('title').textContent=story.title
 $('text').textContent=lines[0]
 $('choices').replaceChildren()
 lines.slice(1).forEach((line,i)=>{
  const b=document.createElement('button');b.textContent=line
  b.onclick=()=>run(()=>view(vm.Choose(i),'已推进'))
  $('choices').append(b)
 })
 if(lines.length===1)$('choices').textContent='故事结束'
 $('load').disabled=!localStorage.getItem(key)
 $('picker').hidden=true;$('game').hidden=false
 status(label+' · OpenMaidEngine · '+steps+' 条显示指令 / '+branch+' 条控制指令')
}
async function open(raw){
 const project=parse(raw)
 const id=await digest(utf.encode(version+':'+await digest(raw)))
 key='galweb:age:v1:'+id
 await new Promise((ok,no)=>navigator.locks.request(key,{ifAvailable:true},lock=>{
  if(!lock){no(Error('project busy'));return}
  return new Promise(done=>{release=done;ok()})
 }).catch(no))
 try{story=project;view(vm.Open(JSON.stringify(story),id),'项目已打开')}catch(e){release();throw e}
}
$('switch').onclick=()=>{if(!busy)location.reload()}
$('restart').onclick=()=>run(()=>view(vm.Open(JSON.stringify(story),key.split(':').pop()),'已从头开始'))
$('save').onclick=()=>run(async()=>{
 const raw=vm.Save(), sum=await digest(utf.encode(key+raw))
 localStorage.setItem(key,JSON.stringify({raw,sum}));$('load').disabled=false
 status('已保存 · SAVE.DAT · '+atob(raw).length+' 字节')
})
$('load').onclick=()=>run(async()=>{
 const {raw,sum}=JSON.parse(localStorage.getItem(key))
 test(typeof raw==='string'&&raw.length<=65536&&sum===await digest(utf.encode(key+raw)))
 view(vm.Restore(raw),'进度已恢复')
})
$('file').onchange=()=>run(async()=>{
 const f=$('file').files[0];$('file').value=''
 if(!f)return
 test(f.size<=65536&&/\.json$/i.test(f.name))
 await open(await f.arrayBuffer())
})
$('demo').onclick=()=>run(async()=>open(await (await fetch('harbor.json')).arrayBuffer()))
try{
 version=await (await fetch('revision')).text()
 test(/^[\da-f]{64}$/.test(version)&&navigator.locks)
 const runtime=await dotnet.withDiagnosticTracing(false).create()
 vm=(await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName)).GalWeb.Age.Program
 $('file').disabled=$('demo').disabled=false
 status('引擎就绪 · OpenMaidEngine / '+version.slice(0,12))
}catch(e){status('浏览器引擎未就绪，请使用桌面 Chrome 并重新检查组件。');console.error(e)}