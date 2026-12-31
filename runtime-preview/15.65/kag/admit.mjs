import {local,attributes,bytes} from '../files.mjs'
// SPDX-License-Identifier: GPL-3.0-only
import fs from 'node:fs'
import {resolve,join,parse,relative} from 'node:path'
import {createHash} from 'node:crypto'
import {loadXp3} from './xp3.mjs'
const check=(pass,code,where='')=>{if(!pass)throw Object.assign(Error(code+(where?' · '+where:'')),{diagnostic:code})}
const filename=/^[a-zA-Z0-9_-]{1,64}\.ks$/i
const link=/^\[link target=\*([A-Za-z][A-Za-z0-9_]{0,47})\]([\p{L}\p{N} .,!?'、。！？，：\-]{1,100})\[endlink\](?:\[r\])?$/u
const jump=/^\[jump (?:storage=([a-zA-Z0-9_-]{1,64}\.ks) )?target=\*([A-Za-z][A-Za-z0-9_]{0,47})\]$/
const tag=/^\[(?:cm|s|l|p|r|(?:load|save) place=[1-9])\]$/
const plain=/^[\p{L}\p{M}\p{N} .,!?'、。！？，：。「」《》…（）“”\-]{1,240}(?:\[(?:r|l|p)\])?$/u
function inspect(file){
 const st=fs.lstatSync(file)
 check(!st.isSymbolicLink()&&(st.isDirectory()||st.isFile()&&st.nlink===1),'unsafe-link')
 return st
}
function loadDirectory(dir){
 const found=new Map()
 function walk(base,prefix){
 const names=fs.readdirSync(base)
 check(names.length<=32,'too-many-members')
 attributes(names.map(n=>join(base,n)))
 for(const name of names){
 const path=join(base,name),st=inspect(path),key=prefix+name
 if(st.isDirectory()){
 check(/^(?:data|(?:data\/)?scenario)$/i.test(key),'layout')
 walk(path,key+'/');continue
 }
 check(filename.test(name)&&found.size<32&&st.size<=1024*1024&&st.size>0,'scripts-only')
 const b=bytes(path,1024*1024)
 found.set(key,new TextDecoder(b[0]===255&&b[1]===254?'utf-16le':'utf-8',{fatal:true}).decode(b))
 }
 }
 walk(dir,'');attributes([...found.keys()].map(k=>join(dir,k)))
 return found
}
export function validate(raw,layout){
 const source=new Map(),dirs=new Set(),targets=[],labels=new Set(),auto=new Map()
 let lines=0
 for(const [k,text] of raw){
 const f=k.split('/').at(-1)
 check(filename.test(f)&&!source.has(f.toLowerCase())&&f===f.toLowerCase(),'ambiguous-filename')
 dirs.add(k.slice(0,-f.length).toLowerCase())
 check(!text.includes('\r')||!text.replaceAll('\r\n','').includes('\r'),'line-ending')
 const normal=text.replaceAll('\r\n','\n')
 source.set(f,normal)
 let pending=[],choice=0,end=false
 for(const [i,v]of normal.split('\n').entries()){
 const where=f+':'+(i+1)
 check(++lines<50000&&v.length<=320,'script-limit',where)
 if(!v)continue
 const label=v.match(/^\*([A-Za-z][A-Za-z0-9_]{0,47})(?:\|[\p{L}\p{N} _\-]{1,48})?$/u)
 const target=v.match(link),transfer=v.match(jump)
 if(choice)check(target||v==='[s]','choice-missing-stop',where)
 if(label){
 const name=f+'#'+label[1]
 check(!labels.has(name),'duplicate-label',where)
 labels.add(name);pending.push(name);end=false
 }else if(target){
 check(++choice<=9,'choice-limit',where)
 targets.push([f+'#'+target[1],where]);end=false
 }else if(transfer){
 const ref=(transfer[1]||f)+'#'+transfer[2]
 targets.push([ref,where]);for(const id of pending)auto.set(id,ref)
 pending=[];end=true
 }else{
 check(tag.test(v)||plain.test(v)&&v.trim()===v,'unknown-command',where)
 end=v==='[s]'
 if(end||/\[(?:l|p)\]$/.test(v)){pending=[];choice=0}
 }
 }
 check(end,'missing-stop',f)
 }
 check(dirs.size===1&&source.has('first.ks'),'unique-first-required')
 for(const [name,where]of targets)check(labels.has(name),'unresolved-target',where)
 const done=new Set()
 for(const id of auto.keys()){
 let p=id;const seen=new Set()
 while(auto.has(p)&&!done.has(p)){check(!seen.has(p),'automatic-loop');seen.add(p);p=auto.get(p)}
 for(const x of seen)done.add(x)
 }
 const id=createHash('sha256').update('KAG3-1564\n'+JSON.stringify([...source].sort(([a],[b])=>a<b?-1:1))).digest('hex')
 return {source,layout,id}
}
export function admit(input){
 check(typeof input==='string'&&input.trim()&&!/^[\\/]{2}|^[a-z]+:\/\//i.test(input),'local-only')
 const path=local(input);attributes([path])
 const root=parse(path).root
 check(path!==root&&!path.slice(root.length).includes(':'),'local-only')
 let current=root
 for(const key of relative(root,path).split(/[\\/]/)){current=join(current,key);inspect(current)}
 const dir=inspect(path).isDirectory()
 if(dir){
 const names=fs.readdirSync(path)
 if(names.length===1&&/^data\.xp3$/i.test(names[0]))return admit(join(path,names[0]))
 return validate(loadDirectory(path),'folder')
 }
 check(/\.xp3$/i.test(path),'expected-xp3')
 return validate(loadXp3(path),'xp3')
}