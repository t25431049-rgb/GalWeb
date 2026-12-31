// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 GalWeb contributors
import fs from 'node:fs'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const {resolve,parse,relative,dirname,join,extname,sep}=path
const sha=b=>createHash('sha256').update(b).digest('hex')
const err=(code,message)=>Object.assign(new Error(message),{code})
function need(ok,code,message){if(!ok)throw err(code,message)}
const windows=process.platform==='win32'
const fold=s=>windows?s.toLowerCase():s
const equal=(a,b)=>fold(a)===fold(b)
function absolute(p){
 need(typeof p==='string'&&path.isAbsolute(p)&&!p.startsWith('//')&&!p.startsWith('\\\\')&&(!windows||/^[A-Za-z]:[\\/]/.test(p)),'PATH','Only absolute local paths admitted')
 return resolve(p)
}
// Extra Windows attribute checks: fail closed if OS cannot report them.
// No script from the input is executed; literal path supplied only via an environment variable.
function localAttributes(p){
 if(!windows)return
 const exe=join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe')
 const ps=spawnSync(exe,['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'; $p=$env:GW_INTAKE_PATH; $i=Get-Item -LiteralPath $p -Force; if(($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -or ([IO.DriveInfo]::new([IO.Path]::GetPathRoot($p))).DriveType -eq [IO.DriveType]::Network){exit 2}; exit 0"],{env:{...process.env,GW_INTAKE_PATH:p},windowsHide:true,stdio:'ignore',timeout:5000})
 need(ps.status===0,'PATH','Windows local/reparse attributes not admitted')
}
const same=(a,b)=>a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeNs===b.mtimeNs&&a.nlink===b.nlink
const stat=p=>fs.lstatSync(p,{bigint:true})
const fstat=f=>fs.fstatSync(f,{bigint:true})
function ordinary(p,dir=false){localAttributes(p);const s=stat(p);need(!s.isSymbolicLink()&&(dir?s.isDirectory():s.isFile()&&s.nlink===1n),'PATH','Links or nonregular files refused');return s}
function checkOpen(p,f,pre){const st=fstat(f);need(st.isFile()&&st.nlink===1n&&same(pre,st)&&same(st,ordinary(p)),'CHANGED','File identity changed');return st}
const cap={nativeRuntime:false,sourceArchiveDecode:false,plainHandoff:false}
const base=(family,variant,inputs=[],blocker=null,provenance=null)=>({family,variant,inputs,blocker,provenance,capability:{...cap},manifest:null})
function safeRoot(p){
 const abs=absolute(p),root=parse(abs).root
 need(abs!==root,'PATH','Select a specific directory')
 let cur=root
 for(const part of abs.slice(root.length).split(sep)){
  cur=join(cur,part)
  ordinary(cur,true)
 }
 need(equal(fs.realpathSync.native(abs),abs),'PATH','Directory redirection refused')
 return abs
}
function leaf(root,rel){
 need(typeof rel==='string'&&rel.length>=1&&rel.length<=200&&!rel.includes('\\')&&/^[A-Za-z0-9_. -]+(?:\/[A-Za-z0-9_. -]+)*$/.test(rel),'PATH','Expected portable relative file path')
 let parts=rel.split('/'),p=root
 for(const [i,s] of parts.entries()){
  need(s!=='.'&&s!=='..'&&!s.startsWith('.')&&!/[ .]$/.test(s)&&!/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(s),'PATH','Unsafe path segment')
  p=join(p,s);ordinary(p,i!==parts.length-1)
 }
 need(equal(fs.realpathSync.native(p),p),'PATH','File redirection refused')
 return p
}
function readBound(p,max,where){
 const pre=ordinary(p),f=fs.openSync(p,'r')
 try{
 const s=checkOpen(p,f,pre);need(s.size>=1n&&s.size<=BigInt(max),'SIZE',where+' size limit')
 const b=Buffer.alloc(Number(s.size));need(fs.readSync(f,b,0,b.length,0)===b.length,'SIZE','Short read')
 checkOpen(p,f,s)
 return b
 }finally{fs.closeSync(f)}
}
function asText(b){try{const t=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b);need(!/[\uFEFF\x00-\x08\x0b\x0c\x0e-\x1f]/.test(t),'TEXT','Non-text control bytes');return t}catch(e){if(e.code)throw e;throw err('TEXT','Invalid UTF-8')}}
// JSON.parse alone discards duplicate object names; check syntax tokens and decoded keys first.
function strictJson(t){
 let i=0,n=0
 const ws=()=>{while(/[\x20\t\r\n]/.test(t[i]||'!'))i++}
 const take=c=>{ws();need(t[i++]===c,'MANIFEST','Malformed JSON')}
 function string(){ws();const start=i;take('"');while(i<t.length){const c=t[i++];if(c==='"')return JSON.parse(t.slice(start,i));if(c==='\\')i++}throw err('MANIFEST','Malformed JSON')}
 function value(depth){
  need(depth<=32&&++n<=4096,'MANIFEST','JSON complexity limit');ws()
  if(t[i]==='{'){i++;ws();const seen=new Set;if(t[i]==='}'){i++;return}while(true){const k=string();need(!seen.has(k),'MANIFEST','Duplicate JSON key');seen.add(k);take(':');value(depth+1);ws();if(t[i]==='}'){i++;return}take(',')}}
  else if(t[i]==='['){i++;ws();if(t[i]===']'){i++;return}while(true){value(depth+1);ws();if(t[i]===']'){i++;return}take(',')}}
  else if(t[i]==='"')string()
  else {const m=/^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(t.slice(i));need(m,'MANIFEST','Malformed JSON');i+=m[0].length}
 }
 value(0);ws();need(i===t.length,'MANIFEST','Trailing JSON');return JSON.parse(t)
}
function validHex(s){return typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)}
function exact(o,keys){need(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)),'MANIFEST','Unexpected or missing fields')}
export function detect(root,file){
 root=safeRoot(root);const p=leaf(root,file),st=ordinary(p)
 need(st.size<=BigInt(Number.MAX_SAFE_INTEGER),'SIZE','Archive too large')
 const entry={path:file,bytes:Number(st.size)}
 if(/\.pack$/i.test(file)){
  if(st.size<=28n)return base('unknown','unrecognized',[entry],{code:'FORMAT_UNCONFIRMED',reason:'No complete QLIE footer'})
  const f=fs.openSync(p,'r');let marker
  try{checkOpen(p,f,st);const b=Buffer.alloc(14);need(fs.readSync(f,b,0,14,Number(st.size-28n))===14,'SIZE','Short footer');checkOpen(p,f,st);marker=['FilePackVer1.0','FilePackVer2.0','FilePackVer3.0','FilePackVer3.1'].find(x=>b.equals(Buffer.from(x,'ascii')))}finally{fs.closeSync(f)}
  if(!marker)return base('unknown','unrecognized',[entry],{code:'FORMAT_UNCONFIRMED',reason:'No supported QLIE marker'})
  const v=marker.slice(11),major=+v[0]
  return base('QLIE',v,[entry],{code:major===3?'RESTRICTED_INDEX':'INDEX_NOT_ADMITTED',reason:major===3?'Known restricted variant; exact encryption not established, no archive decoding':'Legacy index version identified only; plaintext placement cannot be established from footer'}, {observed:'FilePackVer footer at EOF-28',claim:'metadata-only'})
 }
 if(/\.rio\.ici$/i.test(file)){
  return base('AGES7/rUGP','ICI-candidate',[entry],{code:'ICI_NOT_ADMITTED',reason:'Filename suggests ICI; protection/variant unconfirmed; requires separately lawful readable input'}, {observed:'RIO ICI file naming metadata',claim:'candidate-only'})
 }
 return base('unknown','unrecognized',[entry],{code:'FORMAT_UNCONFIRMED',reason:'No allowlisted marker'})
}
export function admit(root,manifestFile){
 root=safeRoot(root);const raw=readBound(leaf(root,manifestFile),65536,'Manifest')
 let m;try{m=strictJson(asText(raw))}catch{throw err('MANIFEST','Invalid UTF-8 JSON manifest')}
 exact(m,['schema','family','variant','source','dialect','title','files'])
 need(m.schema===1&&['QLIE','AGES7/rUGP'].includes(m.family)&&typeof m.variant==='string'&&/^[A-Za-z0-9 ._-]{1,40}$/.test(m.variant),'MANIFEST','Family or variant')
 exact(m.source,['kind','reference','version','authorized','protection'])
 need(['authored','official-export','licensed-plaintext'].includes(m.source.kind)&&m.source.authorized===true&&m.source.protection==='none','PROTECTED_INPUT','Need explicit authorized, unprotected plaintext provenance')
 for(const f of ['reference','version'])need(typeof m.source[f]==='string'&&m.source[f].length>0&&m.source[f].length<=180&&!/[\r\n\x00-\x1f]/.test(m.source[f]),'MANIFEST','Source reference required')
 need(['kag','renpy'].includes(m.dialect)&&typeof m.title==='string'&&m.title.length>0&&m.title.length<=100&&!/[\x00-\x1f]/.test(m.title),'MANIFEST','Only common-core KAG or Renpy authored plaintext; native engine scripts require another adapter')
 need(Array.isArray(m.files)&&m.files.length>=1&&m.files.length<=64,'SIZE','File count')
 const files=[],seen=new Set();let totals=0
 for(const f of m.files){
  exact(f,['path','sha256'])
  need(validHex(f.sha256)&&typeof f.path==='string'&&extname(f.path).toLowerCase()===(m.dialect==='kag'?'.ks':'.rpy'),'MANIFEST','Unexpected script entry')
  need(!seen.has(fold(f.path)),'PATH','Duplicate script name');seen.add(fold(f.path))
  const b=readBound(leaf(root,f.path),1024*1024,'Script');totals+=b.length
  need(totals<=8*1024*1024,'SIZE','Script total limit')
  need(sha(b)===f.sha256,'CHECKSUM','Script checksum differs')
  const t=asText(b);need(t.trim().length>0,'TEXT','Empty script')
  files.push({path:f.path,sha256:f.sha256,bytes:b.length,buffer:b})
 }
 const entry=m.dialect==='kag'?path.posix.basename(files[0].path)==='first.ks':path.posix.basename(files[0].path)==='script.rpy'
 need(entry,'NO_VERIFIABLE_ENTRY','First script must be explicitly named first.ks or script.rpy')
 const digest=sha(JSON.stringify({family:m.family,variant:m.variant,source:Object.fromEntries(['kind','reference','version','authorized','protection'].map(k=>[k,m.source[k]])),dialect:m.dialect,title:m.title,files:m.files.map(f=>({path:f.path,sha256:f.sha256}))}))
 const record=base(m.family,m.variant,files.map(({buffer,...rest})=>rest),null,{...m.source,claim:'user supplied; not independently verified',manifestSha256:sha(raw),fingerprint:digest,projectIdBits:160})
 record.capability.plainHandoff=true
 record.manifest={id:'intake-'+digest.slice(0,40),revision:1,title:m.title,scripts:files.map(f=>f.path),images:[]}
 return {record,files}
}
export function requireComplete(dir){
 const root=safeRoot(dir),marker=join(root,'INTAKE-INCOMPLETE')
 try{fs.lstatSync(marker);throw err('STAGE_INCOMPLETE','Incomplete stage marker present; do not import')}catch(e){if(e.code!=='ENOENT')throw e}
 const p=leaf(root,'project.json'),m=strictJson(asText(readBound(p,65536,'Project manifest')))
 exact(m,['id','revision','title','scripts','images'])
 need(/^intake-[a-f0-9]{40}$/.test(m.id)&&m.revision===1&&Array.isArray(m.scripts)&&m.scripts.length>0&&m.scripts.length<=64&&Array.isArray(m.images)&&m.images.length===0,'STAGE_INCOMPLETE','Stage manifest not recognized')
 return true // caller must additionally have observed successful stage exit; this is not an attestation
}
export function stage(root,manifestFile,out){
 const from=safeRoot(root),abs=absolute(out),parent=safeRoot(dirname(abs))
 const contained=(a,b)=>equal(a,b)||fold(a).startsWith(fold(b)+sep)
 need(!fs.existsSync(abs)&&!contained(abs,from)&&!contained(from,abs),'PATH','Output must be a new separate directory')
 const a=admit(from,manifestFile),p0=ordinary(parent,true)
 const pin=()=>{const p=ordinary(parent,true);need(p.dev===p0.dev&&p.ino===p0.ino,'CHANGED','Output parent identity changed')}
 pin();fs.mkdirSync(abs);const d0=ordinary(abs,true)
 function guard(){pin();const d=ordinary(abs,true);need(d.dev===d0.dev&&d.ino===d0.ino&&equal(fs.realpathSync.native(abs),abs),'CHANGED','Output identity changed')}
 function put(rel,b){guard();let target=abs;for(const part of rel.split('/').slice(0,-1)){target=join(target,part);try{fs.mkdirSync(target)}catch(e){if(e.code!=='EEXIST')throw e};ordinary(target,true)}guard();target=join(abs,...rel.split('/'));fs.writeFileSync(target,b,{flag:'wx'});guard();ordinary(target)}
 try{
  put('INTAKE-INCOMPLETE',Buffer.from('Staging incomplete until final project.json and marker removed.\n'))
  for(const f of a.files)put(f.path,f.buffer)
  put('project.json',Buffer.from(JSON.stringify(a.record.manifest,null,2)+'\n'))
  guard();const marker=join(abs,'INTAKE-INCOMPLETE');ordinary(marker);fs.unlinkSync(marker);requireComplete(abs);a.record.capability.handoffReady=true
 }catch{throw err('STAGE_INCOMPLETE','Staging stopped; new directory may remain. Do not import it; inspect or remove it manually.')}
 return a.record
}

