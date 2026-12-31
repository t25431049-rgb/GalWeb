// SPDX-License-Identifier: GPL-3.0-only
// No login, network, game writes, archive reads or native execution. Select one AppID.
import {parse} from './vendor/vdf.ts'
import {depot} from './depot.mjs'
import {join,resolve,parse as parts,sep} from 'node:path'
import {lstatSync,openSync,closeSync,fstatSync,readFileSync,readdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
function must(b,msg='Steam 清单信息不完整或存在歧义。'){if(!b)throw new Error(msg)}
function number(s){must(typeof s==='string'&&/^[1-9]\d{0,19}$/.test(s));return s}
function leaf(s){
 must(typeof s==='string'&&s.length<=180&&!/[<>:"/\\|?*\x00-\x1f]/.test(s)&&!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])($|\.)/i.test(s)&&s.length&&!/[ .]$/.test(s),'目录或文件名不安全。')
 return s
}
function folder(raw){
 must(typeof raw==='string'&&/^[a-z]:[\\/]/i.test(raw)&&!/(?:^|[\\/])\.{1,2}(?:$|[\\/])/.test(raw),'请选择本地 Steam 客户端目录。')
 let p=parts(resolve(raw)).root
 for(const name of resolve(raw).slice(p.length).split(sep)){
  p=join(p,leaf(name))
  const st=lstatSync(p)
  must(st.isDirectory()&&!st.isSymbolicLink(),'不跟随目录链接。')
 }
 return p
}
function get(path,limit=2<<20){
 const a=lstatSync(path,{bigint:true})
 must(a.isFile()&&a.size<=limit&&a.nlink===1n,'文件超限或为链接。')
 const fd=openSync(path,'r')
 try{
  const compare=()=>{const x=fstatSync(fd,{bigint:true});must(['dev','ino','mtimeNs','ctimeNs','size','nlink'].every(k=>x[k]===a[k]),'Steam 正在更新，请等更新完成再选。')}
  compare()
  const b=readFileSync(fd)
  compare()
  return b
 }finally{closeSync(fd)}
}
function read(dir,name){
 const b=get(join(folder(dir),leaf(name)))
 try{return parse(new TextDecoder('utf-8',{fatal:true}).decode(b))}
 catch{throw Error('Steam 配置不符合受支持的 KeyValues 格式。')}
}
export function appNumber(value){
 const m=typeof value==='string'&&/^(?:([1-9]\d{0,9})|https:\/\/store\.steampowered\.com\/app\/([1-9]\d{0,9})(?:[/?#][^\s\\]*)?)$/i.exec(value)
 must(m&&Number(m[1]||m[2])<=4294967295,'请输入数字 App ID 或 Steam 官方商店游戏页链接。')
 return m[1]||m[2]
}
export function installed(base,value,audit=false){
 const app=appNumber(value)
 const client=folder(base)
 const libs=read(join(client,'steamapps'),'libraryfolders.vdf').libraryfolders
 must(libs&&!Array.isArray(libs)&&typeof libs==='object')
 const entries=Object.entries(libs).filter(([k,v])=>/^\d+$/.test(k)&&Object.hasOwn(v?.apps??{},app))
 must(entries.length===1,entries.length?'同一 App ID 位于多个库，请改用手动选择目录。':'当前客户端库没有登记此 App ID。')
 const apps=folder(join(folder(entries[0][1].path),'steamapps'))
 const a=read(apps,'appmanifest_'+app+'.acf').AppState
 must(a?.appid===app&&typeof a.name==='string'&&a.name.length<160&&!/[\x00-\x1f]/.test(a.name))
 must(a.StateFlags==='4'&&(!a.TargetBuildID||a.TargetBuildID==='0'||a.TargetBuildID===a.buildid),'客户端显示安装未就绪或版本待更新。')
 const root=folder(join(apps,'common',leaf(a.installdir)))
 const result={ok:true,app,name:a.name,build:number(a.buildid),root,registeredBytes:number(a.SizeOnDisk),verifiedBySteam:false}
 if(!audit){result.note='仅定位安装目录，未验证许可、内容完整性或引擎兼容性。';return result}
 const depots=Object.entries(a.InstalledDepots??{})
 if(depots.length!==1){result.note='多内容库安装，未做单库大小核对。';return result}
 const [id,d]=depots[0]
 if(number(d.size)!==a.SizeOnDisk){result.note='含共享内容，无法仅按主库核对。';return result}
 const manifest=number(d.manifest)
 const cache=join(client,'depotcache',number(id)+'_'+manifest+'.manifest')
 let m
 try{folder(join(client,'depotcache'));m=depot(get(cache,32<<20),id,manifest,d.size)}
 catch(e){if(e.code==='ENOENT'){result.note='无本机内容清单缓存。';return result}throw e}
 const sizes=new Map(m.sizes),dirs=[root],extra=[]
 let count=0,match=0,bytes=0n
 while(dirs.length){
  const dir=dirs.pop()
  for(const name of readdirSync(dir)){
   must(++count<100001&&dirs.length<5000,'目录超出核对上限。')
   const p=join(dir,leaf(name)),st=lstatSync(p,{bigint:true})
   must(!st.isSymbolicLink(),'目录含链接，停止核对。')
   if(st.isDirectory()){dirs.push(p);continue}
   must(st.isFile()&&st.size>=0n)
   bytes+=st.size
   if(sizes.get(st.size)>0){match++;sizes.set(st.size,sizes.get(st.size)-1)}
   else extra.push(st.size)
  }
 }
 result.cache={depot:id,manifest,entries:m.count,matchingSizes:match,missingSizes:m.count-match,unmatchedSizes:extra.length,unmatchedBytes:String(extra.reduce((x,y)=>x+y,0n)),actualBytes:String(bytes),signatureSection:m.signedSectionPresent,authenticated:false}
 result.note='按大小及重复次数比较，无法证明文件内容、来源、授权或可运行性。'
 return result
}
export function checkSteam(link,root){
 if(link==null)return
 try{
  const a=installed(link.base,link.app)
  if(a.app===link.app&&a.build===link.build&&a.root===root)return
 }catch{}
 throw Error('Steam 安装位置、清单或版本已变化，请重新从 Steam 本机库选择。')
}
export function saveScope(story,hash,link){
 if(link==null)return story
 const id='steam-'+number(link.app)+'-'+number(link.build)+'-'+hash
 return {...story,id}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{
  const {base,app,audit}=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
  const res=installed(base,app,audit===true)
  process.stdout.write(JSON.stringify(res))
 }catch(e){process.stdout.write(JSON.stringify({ok:false,message:e.code?'请核对目录及读取权限，未更改源文件。':/[\u4e00-\u9fff]/.test(e.message)?e.message:'Steam 清单无法读取。'}))}
}
