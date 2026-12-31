// SPDX-License-Identifier: GPL-3.0-only
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
export function ensure(ok,why='不安全的文件、链接或目录'){if(!ok)throw Error(why)}
export function local(p){
 ensure(process.platform==='win32'&&typeof p==='string'&&p.length<=640&&/^[a-z]:[\\/][^:*?"<>|\x00-\x1f]+$/i.test(p),'仅接受本机固定盘绝对路径')
 ensure(p.slice(3).split(/[\\/]/).every(x=>x&&!/[. ]$/.test(x)&&!/^(?:con|aux|prn|nul|com\d|lpt\d)(?:\.|$)/i.test(x)))
 return path.resolve(p)
}
export function attributes(paths,mode){
 const names=new Set()
 for(const name of paths){
 let p=local(name)
 while(!names.has(p)){names.add(p);const parent=path.dirname(p);if(p===parent)break;p=parent}
 }
 const staticScript="$ErrorActionPreference='Stop';foreach($l in [Console]::In.ReadToEnd().Split([char]10)){if(!$l){continue};$p=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($l)); if([IO.DriveInfo]::new([IO.Path]::GetPathRoot($p)).DriveType -ne [IO.DriveType]::Fixed -or ([IO.File]::GetAttributes($p) -band [IO.FileAttributes]::ReparsePoint)){exit 2}};[Console]::Write('OK')"
 const script=mode==='qlie-local' ? staticScript.replace('-ne [IO.DriveType]::Fixed','-notin @([IO.DriveType]::Fixed,[IO.DriveType]::Removable)') : staticScript
 const q=spawnSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{input:[...names].map(n=>Buffer.from(n).toString('base64')).join('\n'),encoding:'utf8',windowsHide:true,timeout:10000})
 ensure(q.status===0&&q.stdout==='OK','本机设备类型不支持、存在重解析点或组件缺失')
 for(const name of names)ensure(!fs.lstatSync(name).isSymbolicLink()&&fs.realpathSync.native(name).toLowerCase()===name.toLowerCase())
}
export function same(a,b){
 ensure(a.isFile()&&b.isFile()&&a.nlink===1n&&b.nlink===1n&&['dev','ino','size','mtimeNs','ctimeNs'].every(k=>a[k]===b[k]),'文件已变更或有多个硬链接')
}
export function checked(name,limit,consume){
 const p=local(name)
 const st=fs.lstatSync(p,{bigint:true})
 same(st,st);ensure(st.size<=BigInt(limit),'文件超出限制')
 const fd=fs.openSync(p,'r')
 try{
 const verify=()=>{same(st,fs.fstatSync(fd,{bigint:true}));same(st,fs.lstatSync(p,{bigint:true}))}
 verify()
 const result=consume(fd,Number(st.size));verify();return result
 }finally{fs.closeSync(fd)}
}
export function bytes(p,limit){
 return checked(p,limit,(fd,n)=>{const b=Buffer.alloc(n);ensure(fs.readSync(fd,b,0,n,0)===n,'读取中断');return b})
}