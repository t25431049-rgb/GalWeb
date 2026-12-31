// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
// Only directory entries are inspected here. Never run a player or import a plugin.
import {opendirSync,lstatSync} from 'node:fs'
import {join} from 'node:path'

function names(path){
 const st=lstatSync(path,{throwIfNoEntry:false})
 if(!st||st.isSymbolicLink()||!st.isDirectory())return []
 const d=opendirSync(path),items=[]
 try{
  for(let n=0;n<2048;n++){
   const e=d.readSync()
   if(!e)break
   if(e.isSymbolicLink()||/[\\/:]|[ .]$/.test(e.name))continue
   if(e.isDirectory()||e.isFile())items.push({dir:e.isDirectory(),name:e.name,id:e.name.toLowerCase()})
  }
 }finally{d.closeSync()}
 return items
}
function result(code,state,engine,message,tip){
 return {code,state,engine,message,tip,canBuild:false,playback:'unverified'}
}
const mixed=()=>result('multiple','需要选择入口','多种来源','检测到多个入口或非标准来源。明文项目可用 project.json 指定入口。','请核对目录。单包仅支持 data.xp3 或 scenario.xp3。')
function missing(base,message){
 const root=names(base),file=x=>root.some(e=>!e.dir&&e.id===x)
 const hints=[]
 const has=(items,re)=>items.some(e=>!e.dir&&re.test(e.id))
 const web=items=>has(items,/\.loader\.js$/)&&has(items,/\.wasm(?:\.(?:gz|br|unityweb))?$/)&&has(items,/\.data(?:\.(?:gz|br|unityweb))?$/)
 const build=root.find(e=>e.dir&&e.id==='build')
 if(file('index.html')&&(web(root)||build&&web(names(join(base,build.name)))))
  hints.push(result('unity-web','网页构建候选','Unity Web','发现网页入口、加载器、WASM 和数据文件。未执行脚本或验证资源完整性。','此版本不托管外部网页。请按发行方的本地运行说明启动。'))
 const players=root.filter(e=>e.dir&&e.id.endsWith('_data')&&file(e.id.slice(0,-5)+'.exe'))
 if(players.length>1)return mixed()
 if(file('unityplayer.dll')&&players.length===1){
  const data=names(join(base,players[0].name))
  const mono=data.some(e=>e.dir&&e.id==='managed')
  const il=file('gameassembly.dll')&&data.some(e=>e.dir&&e.id==='il2cpp_data')
  const type=il===mono?'Windows':il?'IL2CPP':'Mono'
  hints.push(result('unity-player','需要对应构建','Unity · '+type,'识别到 Windows 播放器和对应数据目录。无法直接生成网页，也未验证独立启动条件。','请选择受支持的剧本项目，或向发行方确认有无浏览器版本。'))
 }
 if(message.startsWith('检测到 .rpyc 或 .rpa'))hints.push(result('renpy-compiled','缺少明文入口','Ren’Py 候选',message,'请提供同版本、可合法读取的 script.rpy 及其依赖。'))
 if(has(root,/\.pfs(?:\.\d+)?$/))hints.push(result('package-pfs','封包待核对','PFS 候选','仅发现封包文件名，未确认引擎、保护状态或启动顺序。','当前没有此封包适配器。请核对发行方提供的明文项目。'))
 if(hints.length>1)return mixed()
 return hints[0]??result('unknown','未识别入口','未知',message,'请检查项目根目录，或试用右侧的内置示例。')
}
export function diagnosis(base,error){
 const text=String(error.message??'')
 switch(error.diagnostic){
 case 'blocked-flags':return result('blocked-flags','保护或未知属性','KAG · XP3',text,'已停止。请使用有权读取、无保护且属性明确的封包。')
 case 'checksum':return result('checksum','校验不符','KAG · XP3',text,'请核对版本和文件完整性。未跳过校验。')
 case 'changed':return result('changed','项目版本已变','需重新检查',text,'来源与检查结果不同。重新检查后才能生成。')
 }
 if(text.startsWith('检测到多个入口')||text.startsWith('存在多个来源或非标准封包'))return mixed()
 if(base&&(text.startsWith('未找到明文入口。')||text.startsWith('检测到 .rpyc 或 .rpa，未找到明文入口。'))){
  try{return missing(base,text)}catch{return result('inaccessible','无法读取目录','未知','读取目录标记失败。','请核对本地路径与权限。')}
 }
 return null
}