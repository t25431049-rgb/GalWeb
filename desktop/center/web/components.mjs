// SPDX-License-Identifier: GPL-3.0-only
import {createHash} from 'node:crypto'
import {readFileSync,lstatSync,openSync,closeSync,fstatSync} from 'node:fs'
import {parse,join,isAbsolute,resolve,sep} from 'node:path'
import {zip,extend} from './ren/webzip.mjs'
import {prepare} from './ren/projects.mjs'
import {readProject,identity} from './ons/project.mjs'
import {draw,names} from './ons/lamps.mjs'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const source=k=>readFileSync(new URL(k,import.meta.url))
const fail=m=>{throw Error(m)}
function local(s,title){
 if(typeof s!=='string'||!isAbsolute(s)||!s.trim()||s.length>600||s.startsWith('\\\\')||s.startsWith('//')||s.includes('\0')||
   (process.platform==='win32'&&!/^[a-z]:[\\/][^:*?"<>|]+$/i.test(s)))fail('请选择本机的'+title+'。')
 const file=resolve(s),root=parse(file).root
 if(file===root)fail('请选择具体的'+title+'，不要选择整盘。')
 let path=root
 for(const part of file.slice(root.length).split(sep)){
  path=join(path,part)
  const st=lstatSync(path,{throwIfNoEntry:false})
  if(!st)fail('未找到'+title+'。请检查选择位置。')
  if(st.isSymbolicLink())fail(title+' 经过目录链接，请选择实际位置。')
 }
 return file
}
function verified(file,title,digest,length){
 const path=local(file,title)
 const st=lstatSync(path)
 if(!st.isFile()||st.size>(length??32*1024*1024)||length!==undefined&&st.size!==length)fail(title+' 大小或类型不符。请核对版本及完整性。')
 const fd=openSync(path,'r')
 try{
  const actual=fstatSync(fd)
  if(!actual.isFile()||actual.size!==st.size||actual.ino!==st.ino||actual.dev!==st.dev)fail(title+' 已变化，请重新检查。')
  const bytes=readFileSync(fd)
  if(hash(bytes)!==digest.toLowerCase())fail(title+' 的 SHA-256 不匹配，未加载。请使用说明中的原始版本。')
  return bytes
 }finally{closeSync(fd)}
}
const web={
 'index.html':'B123414E9DCF348EC51FE358A892BAD463EF8AC542E991D234B4FEA522835706',
 'renpy-pre.js':'AEF6C9D0AEE065BC33E19C5E0CBEA4D3E1FD0D1ABC08FECC30C1A2A1212C3820',
 'renpy.data':'808C0C14B9DABD1D4B36558C9D775DE5E8390EA7DB167523FF0A72A82227FC8C',
 'renpy.js':'D19F196ABDA8E5FAA38BA5A6708C13844050E02DBE37ED1808E2ECA0B3B6571A',
 'renpy.wasm':'8469117271D5143B4A9959DFADE7D6896912921FE3F399B8826E290D24DA4FEF'
}
const ons={
 'onsyuri.js':'80F4D57510F749857BB7E34844AEB373C0AC40E58D47A865AF34D32ECDC7BDA1',
 'onsyuri.wasm':'FFF65BA749CC17D194139162D272DB58975EB374DB54A0BDF41A93DE6D2660CC'
}
const sdkHash='b97ddff1c5efdbbe353c8ae7d3775507099b1c9e3043fb8076a5e8d896a64f92'
export function onsyuri({onsDir,font,projectDir,start,stamp}){
 const files=new Map(),root=local(onsDir,'ONScripterYuri 0.7.7beta Web 目录')
 for(const [name,h] of Object.entries(ons))files.set(name,verified(join(root,name),'ONS 0.7.7beta / '+name,h))
 files.set('default.ttf',verified(font,'Liberation Mono Regular 字体','c167f1b3eee09463f58470a47b9939c17c58ace9f63b6aecd35666bd038e0dba',314844))
 const ext=projectDir?readProject(projectDir):null
 const project=ext?.id||'night-signal'
 const caption=ext?.caption||'夜航信号'
 if(ext){
  for(const [name,bytes]of ext.files)files.set(name,bytes)
 }else{
  const script=source('ons/0.txt')
  if(hash(script)!=='a77a8dae63ea2056af830748adb365a06eac2cee20f31c2282ca6a5903bad61d')fail('自带样例 0.txt 有变动。')
  files.set('0.txt',script)
  names.forEach((n,i)=>files.set(n+'.bmp',draw(i)))
 }
 const paths=['0.txt','default.ttf',...(ext?[...ext.files.keys()].slice(1):names.map(n=>n+'.bmp'))]
 const key=identity(project,files)
 if(start&&key!==stamp)fail('ONS 项目或组件有变动。请先重新检查。')
 // Existing bundled saves retain their original namespace. Imported
 // projects include both JS and WASM in addition to the data and font.
 const save=ext?'/gwo1_'+key:'/gw_'+hash(Buffer.from(paths.map(n=>hash(files.get(n)).toUpperCase()).join('')+ons['onsyuri.wasm'])).slice(0,24).toUpperCase()
 files.set('game.json',Buffer.from(JSON.stringify({files:paths,save,caption,project})))
 for(const name of ['canvas.js','ui.css'])files.set(name,source('ons/'+name))
 files.set('',source('ons/ons.html'))
 return {files,id:'ons',save,stamp:key,caption,title:'ONS 0.7.7beta · '+project+' · '+(paths.length-2)+' 张图 · '+key.slice(0,12)}
}
export function renpy({sdkDir,webDir,projectDir,stamp,start}){
 const {p,script,routes}=prepare(projectDir?local(projectDir,'项目目录'):null)
 if(start&&stamp!==p.hash)fail('项目内容变化，请重新检查后再启动。')
 const {files,runtime}=verifiedKit({sdkDir,webDir})
 files.set('vm/game.zip',extend(runtime,[['game/script.rpy',script]]))
 const html=files.get('vm/index.html').toString().replace(/<link [^>]+>/g,'')
   .replace(/\/\/ Register the service worker\.[\s\S]*?<\/script>/,'</script>')
   .replace('web-presplash.jpg','data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
   .replace(/<a href=[^>]*>[\s\S]*?<\/a>/g,'').replace('<head>','<head><script src="callbacks.js"></script>')
 if(!html.includes('src="callbacks.js"')||/serviceWorker|https?:\/\//i.test(html))fail('Web 入口不符。')
 files.set('vm/index.html',Buffer.from(html));files.set('vm/callbacks.js',source('ren/callbacks.js'))
 files.set('client.js',source('ren/client.js'));files.set('room.js',source('ren/room.js'));files.set('',source('ren/index.html'))
 return {files,p,title:'Ren’Py 8.5.3 · 534 + 5 项已核对 · '+routes+' 条静态路线 · '+p.hash.slice(0,12),id:'ren'}
}


export function verifiedKit({sdkDir,webDir}){
 const files=new Map(),sdk=local(sdkDir,'Ren’Py 8.5.3 SDK 根目录'),dir=local(webDir,'Ren’Py Web 8.5.3 的 web 目录')
 for(const [name,h] of Object.entries(web))files.set('vm/'+name,verified(join(dir,name),'Web 8.5.3 / '+name,h))
 const catalog=source('ren/sdk.json')
 if(hash(catalog)!=='400581025ad71fdd4bc4e1ec1fbfecb628b2dae3da598f1b0b7f9282bb579597')fail('SDK 清单异常，请重新解压工具。')
 const rows=JSON.parse(catalog).map(([key,size,digest])=>{
  const output=(key==='renpy.py'?'main.py':key).replace('__pycache__/','').replace('.cpython-312.pyc','.pyc')
  return [output,verified(join(sdk,key),'SDK 8.5.3 / '+key,digest,size)]
 })
 const runtime=zip(rows)
 if(hash(runtime)!==sdkHash)fail('SDK 整包核对失败，请检查 Node 版本。')
 return {files,runtime}
}
