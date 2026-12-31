// GalWeb contributors, GPL-3.0-only. Audit the source, never translate it.
import {join,parse,resolve,sep,isAbsolute} from 'node:path'
import {lstatSync,readdirSync,fstatSync,openSync,closeSync,readSync} from 'node:fs'
import {createHash} from 'node:crypto'
const fail=s=>{throw Error(s)}
const sha=b=>createHash('sha256').update(b).digest('hex')
const decode=(b,file)=>{
 if(!b.length||b.subarray(0,3).equals(Buffer.from([239,187,191]))||b.includes(0))fail(file+' 需要 UTF-8 明文，无 BOM、无 NUL。')
 try{return new TextDecoder('utf8',{fatal:true}).decode(b)}catch{fail(file+' 需要 UTF-8 明文。')}
}
function safeRoot(dir){
 if(typeof dir!=='string'||!isAbsolute(dir)||dir.length>540||/^[/\\]{2}/.test(dir)||
   /(?:^|[/\\])\.{1,2}(?:[/\\]|$)/.test(dir)||dir.includes('\0')||
   process.platform==='win32'&&!/^[a-z]:[\\/][^:*?"<>|]+$/i.test(dir))fail('请选择本地项目目录，不接受 URL、共享或相对路径。')
 const base=resolve(dir),root=parse(base).root
 if(base===root)fail('不接受整盘。')
 let p=root
 for(const k of base.slice(root.length).split(sep)){
  p=join(p,k)
  const s=lstatSync(p,{throwIfNoEntry:false})
  if(!s||s.isSymbolicLink()||!s.isDirectory())fail('ONS 项目目录不存在或经过链接。')
 }
 return base
}
function file(root,rel,max){
 let path=root,st
 for(const part of rel.split('/')){
  path=join(path,part)
  st=lstatSync(path,{throwIfNoEntry:false,bigint:true})
  if(!st||st.isSymbolicLink())fail('缺少普通文件或路径包含链接 · '+rel)
 }
 if(!st.isFile()||st.nlink!==1n||st.size>BigInt(max))fail('文件类型、链接数或长度异常 · '+rel)
 const fd=openSync(path,'r')
 try{
  const stable=()=>{
   const cur=fstatSync(fd,{bigint:true})
   if(['ino','dev','size','mtimeNs','ctimeNs','nlink'].some(k=>cur[k]!==st[k]))fail('读取期间文件变化 · '+rel)
  }
  stable()
  const bytes=Buffer.alloc(Number(st.size))
  let pos=0
  while(pos<bytes.length){
   const n=readSync(fd,bytes,pos,bytes.length-pos,pos)
   if(!n)fail('文件不完整 · '+rel)
   pos+=n
  }
  stable()
  return bytes
 }finally{closeSync(fd)}
}
function picture(b,n){
 const u=i=>b.readUInt32LE(i)
 if(b.length!==921654||b.toString('hex',0,2)!=='424d'||u(2)!==b.length||u(6)||u(10)!==54||u(14)!==40||
    u(18)!==640||u(22)!==480||u(26)!==0x00180001||u(30)||![0,921600].includes(u(34))||u(46)||u(50))
  fail('只支持 640×480、24 位、未压缩的标准 BMP · '+n)
}
const asset=/^(?:[a-z][a-z0-9_-]{0,30}\/){0,3}[a-z][a-z0-9_-]{0,30}\.bmp$/
const reserved=/^(?:con|prn|aux|nul|com\d|lpt\d|constructor|prototype|uoncur|uoffcur|doncur|doffcur|cursor[01])(?:\.|$)/
const label=/^\*([a-z][a-z0-9_]{0,30})$/
const safeTitle=/^[A-Za-z0-9][A-Za-z0-9 .!?,()_+'-]{0,62}$/
function windowOk(s){
 const f=s.slice(10).split(',')
 if(f.length!==16||!/^#[\da-fA-F]{6}$/.test(f[11]))return false
 if(f.some((v,i)=>i!==11&&!/^(?:0|[1-9][0-9]{0,2})$/.test(v)))return false
 const [x,y,cols,rows,w,h,dx,dy,speed,bold,shadow,,left,top,right,bottom]=f.map(Number)
 return w>=8&&w<=36&&h>=8&&h<=36&&cols>=1&&rows>=1&&dx<=12&&dy<=12&&
  speed<=200&&bold<=1&&shadow<=1&&left<=x&&top<=y&&right<640&&bottom<480&&
  x+cols*(w+dx)-dx<=right+1&&y+rows*(h+dy)-dy<=bottom+1
}
function audit(b){
 const lines=decode(b,'0.txt').split(/\r?\n/),images=new Set(),labels=new Map(),ops=[]
 let phase=0,caption='',slots=0,menu=0
 const once=new Set()
 function add(i,mode='next',targets=[]){ops.push({i,mode,targets})}
 for(let i=0;i<lines.length;i++){
  const raw=lines[i],s=raw.trim()
  const bad=why=>fail('0.txt 第 '+(i+1)+' 行 · '+why)
  if(raw.length>512||/[^\x20-\x7e]/.test(raw))bad('仅支持单行 ASCII 文字及命令，每行最多 512 字符。')
  if(!s)continue
  if(raw!==s)bad('请移除行首或行尾的多余空格。')
  if(s===';mode640'&&!i)continue
  if(/^; [a-zA-Z0-9 .,'?!_-]*$/.test(s))continue
  if(phase===0){if(s!=='*define')bad('需要标准 *define 入口。');phase=1;continue}
  if(phase===1){
   if(s==='game'){phase=2;continue}
   const k=s.split(' ')[0]
   if(once.has(k))bad('重复定义。')
   once.add(k)
   if(/^caption "[^"]+"$/.test(s)&&safeTitle.test(s.slice(9,-1)))caption=s.slice(9,-1)
   else if(s==='savenumber 1')slots=1
   else if(!/^selectcolor #[0-9a-fA-F]{6},#[0-9a-fA-F]{6}$/.test(s))bad('未支持的定义。只允许 caption、savenumber 1 和 selectcolor。')
   continue
  }
  if(phase===2){if(s!=='*start')bad('game 后需要 *start。');phase=3}
  if(label.test(s)){
   if(s==='*define'||labels.has(s))bad('重复标签。')
   labels.set(s,ops.length)
   continue
  }
  if(/^select /.test(s)){
   const choices=s.slice(7).split('",*')
   const targets=[],part=/"([^"]+)",(\*[a-z][a-z0-9_]{0,30})(?:,|$)/gy
   let pos=7
   part.lastIndex=pos
   while(pos<s.length){
    const m=part.exec(s)
    if(!m||!safeTitle.test(m[1])||m[1].length>36||targets.length>=5)bad('需要 1 至 5 个静态短选项与标签。')
    targets.push(m[2]);pos=part.lastIndex
   }
   if(s.endsWith(',')||!targets.length||targets.length!==choices.length-1)bad('选项格式不符。')
   add(i,'menu',targets);menu++;continue
  }
  if(/^goto \*/.test(s)&&label.test(s.slice(5))){add(i,'go',[s.slice(5)]);continue}
  const branch=/^if %[0-9]{1,2}=[0-9]{1,5} goto (\*[a-z][a-z0-9_]{0,30})$/.exec(s)
  if(branch){add(i,'if',[branch[1]]);continue}
  if(/^bg "/.test(s)){
   const name=s.slice(4,-3)
   if(!s.endsWith('",1')||!asset.test(name)||name.split('/').some(k=>reserved.test(k)))bad('背景须使用安全的小写相对路径和 BMP 文件。')
   images.add(name)
   if(images.size>32)bad('最多 32 张背景。')
  }else if(s.startsWith('setwindow ')){
   if(!windowOk(s))bad('仅支持 640×480 画面内的静态单色文本窗口。')
  }else if(/^save|^loadgame/.test(s)){
   if(!slots||!/^(?:saveon|saveoff|savefileexist %[0-9]{1,2},1|savegame 1|loadgame 1)$/.test(s))bad('需要 savenumber 1，且只允许原生 1 号档。')
  }else if(s==='end'){add(i,'end');continue}
  else if(!/^(?:mov %[0-9]{1,2},[0-9]{1,5}|bg #[0-9A-Fa-f]{6},1)$/.test(s)
    &&!/^\x60[A-Za-z0-9][A-Za-z0-9 .,'?()_-]{0,118}\\$/.test(s))
   bad('命令或文本超出静态白名单。拒绝动态路径、音视频、插件及脚本调用。')
  add(i)
 }
 if(phase!==3||!menu||!ops.length||ops.length>2048)fail('需要 *define、game、*start、可交互的 select，且不超过 2048 条指令。')
 for(const [k,index]of labels)if(index>=ops.length)fail('空的末尾标签 · '+k)
 const edges=ops.map(({i,mode,targets},n)=>{
  const jumps=targets.map(k=>{
   if(!labels.has(k))fail('0.txt 第 '+(i+1)+' 行缺少标签 · '+k)
   return labels.get(k)
  })
  if(mode==='menu'||mode==='end')return []
  if(mode!=='go'){
   if(n+1===ops.length)fail('末行需要 end、goto 或 select。')
   jumps.push(n+1)
  }
  return jumps
 })
 // Every cycle must cross an explicit menu. No interpreter or jump simulation.
 const counts=new Uint16Array(ops.length)
 for(const row of edges)for(const v of row)counts[v]++
 const pending=[]
 counts.forEach((v,i)=>{if(!v)pending.push(i)})
 for(let n=0;n<pending.length;n++)for(const v of edges[pending[n]])if(--counts[v]===0)pending.push(v)
 if(pending.length!==ops.length)fail('存在未经过菜单的跳转循环。')
 return {caption,images:[...images].sort(),menu}
}
export function readProject(dir){
 const root=safeRoot(dir)
 const names=readdirSync(root,{withFileTypes:true})
 if(names.length>100)fail('目录过大，请选择独立的明文项目。')
 for(const e of names){
  if(e.isSymbolicLink())fail('项目根目录不接受链接。')
  if(e.isFile()&&/^(?:nscript\..*|nscr_sec\.dat|\d+\.txt|.*\.(?:dat|nt2|nt3|nsa|sar|arc|xp3|rpa|exe|dll|js|wasm|lua|com|cmd|bat|vbs|ps1|html?|py|sig|pck))$/i.test(e.name)&&e.name!=='0.txt')
   fail('含有封包、附加脚本、可执行文件或存档。请改选独立的未保护明文目录。')
 }
 if(!names.some(x=>x.isFile()&&x.name==='0.txt'))fail('请选择包含单个 0.txt 的 ONS 明文目录。')
 const script=file(root,'0.txt',256*1024)
 const {caption,images,menu}=audit(script)
 let id='script-'+sha(script).slice(0,24)
 if(names.some(x=>x.name==='galweb-ons.json')){
  let data
  try{data=JSON.parse(decode(file(root,'galweb-ons.json',512),'galweb-ons.json'))}catch{fail('galweb-ons.json 格式或文件异常。')}
  if(!data||Object.keys(data).join()!=='id'||typeof data.id!=='string'||!/^[a-z][a-z0-9_-]{1,47}$/.test(data.id))fail('galweb-ons.json 只接受小写项目 id。')
  id=data.id
 }
 const files=new Map([['0.txt',script]])
 for(const name of images){
  const bytes=file(root,name,921654)
  picture(bytes,name)
  files.set(name,bytes)
 }
 return {files,id,menu,caption:caption||id}
}
export function identity(id,files){
 const list=[...files].map(([name,bytes])=>[name,bytes.length,sha(bytes)]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)
 return sha(JSON.stringify(['galweb-ons-v1',id,list]))
}