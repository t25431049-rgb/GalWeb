// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// Data-only subset of Ren'Py init. No script callbacks, imports or Python.
// The caller supplies only text modules containing declarative boolean init.
// Absence of a persistent value is false in tests, not a write of false.
const field=/^(?:persistent\.)?[A-Za-z_]\w{0,127}$/
const blocked=new Set(['__proto__','constructor','prototype','True','False','None','if','elif','else','and','not','or','persistent'])
function valid(key){
 return field.test(key)&&!blocked.has(key.split('.').at(-1))
}
function stop(at,why){
 throw new Error('Ren��Py ������ʼ�� '+at+' �� '+why)
}

function predicate(expr,block,at){
 const tokens=expr.match(/[A-Za-z_][\w.]*|[^\s]/g)||[]
 if(!tokens.length||tokens.length>192)stop(at,'����������Ч')
 let i=0
 function term(){
  const t=tokens[i++]
  if(t==='not'){const a=term();return get=>!a(get)}
  if(t==='('){
   const a=or()
   if(tokens[i++]!==')')stop(at,'���Ų�ƥ��')
   return a
  }
  if(t==='True'||t==='False')return ()=>t==='True'
  if(!t||!valid(t))stop(at,'�ǲ�������')
  block.read.add(t)
  return get=>get(t)
 }
 function and(){
  const terms=[term()]
  while(tokens[i]==='and'){i++;terms.push(term())}
  return get=>terms.every(test=>test(get))
 }
 function or(){
  const choices=[and()]
  while(tokens[i]==='or'){i++;choices.push(and())}
  return get=>choices.some(test=>test(get))
 }
 const test=or()
 if(i!==tokens.length)stop(at,'�����д���δ֧�ֵĲ���')
 return test
}

// Validate every arm (also the unreachable ones) before applying any writes.
function parse(rows,block){
 let p=0
 function suite(parent,depth){
  if(depth>16||!rows[p]||rows[p].indent<=parent)stop(rows[p]?.at||block.at,'ȱ���������㼶����')
  const indent=rows[p].indent,ops=[]
  let chain=null
  while(p<rows.length&&rows[p].indent>parent){
   const {s,at,indent:d}=rows[p++]
   if(d!==indent)stop(at,'������һ��')
   const test=/^(if|elif)\s+(.+):$/.exec(s)
   if(test||s==='else:'){
    if(test?.[1]==='if'){chain=[];ops.push({chain})}
    if(!chain)stop(at,'��֧û�ж�Ӧ�� if')
    const when=test?predicate(test[2],block,at):()=>true
    chain.push({when,at,body:suite(indent,depth+1)})
    if(!test)chain=null
    continue
   }
   chain=null
   const pair=/^((?:persistent\.)?[A-Za-z_]\w*)\s*=\s*(True|False)$/.exec(block.python?s:s.replace(/^\$\s*/,''))
   if(!pair||!valid(pair[1])||(!block.python&&!s.startsWith('$')))stop(at,'ֻ������̬������ֵ')
   block.write.add(pair[1])
   ops.push({key:pair[1],value:pair[2]==='True'})
  }
  return ops
 }
 return suite(block.indent,0)
}

function collect(name,text,out){
 if(typeof name!=='string'||typeof text!=='string'||text.length>16*1024*1024)stop('source','���ı����ļ�����')
 if(text.includes('"""')||text.includes("'''"))stop(name,'�����ַ�����Ҫ��������')
 let root=null,current=null
 for(const [index,line] of text.replace(/^\uFEFF/,'').split(/\r?\n/).entries()){
  const lead=/^[ \t]*/.exec(line)[0]
  const content=line.slice(lead.length)
  if(!content||content[0]==='#')continue
  const indent=lead.replace(/\t/g,'    ').length
  if(root===null)root=indent
  if(current&&indent<=current.indent)current=null
  const header=/^init\b/.test(content)
  if(!header&&!current)continue
  const at=name+':'+(index+1)
  if(content.length>4096)stop(at,'������')
  const s=content.split('#',1)[0].trim()
  if(header){
   const m=/^init(?:\s+(-?\d{1,6}))?(?:\s+(python))?\s*:$/.exec(s)
   if(!m||indent!==root||current)stop(at,'�޷�ȷ�ϳ�ʼ������������ȼ�')
   current={name,at,priority:Number(m[1]||0),python:!!m[2],indent,rows:[],read:new Set(),write:new Set()}
   if(out.length>=4096)stop(at,'��ʼ�������')
   out.push(current)
  }else{
   if(current.rows.length>=4096)stop(at,'��ʼ�������')
   current.rows.push({s,indent,at})
  }
 }
}

export function booleanInit(sources,prior={}){
 if(!(sources instanceof Map)||!prior||typeof prior!=='object'||Array.isArray(prior))stop('input','����ӦΪ�ű��ı� Map �Ͳ���״̬����')
 const state=new Map(),blocks=[]
 for(const key of Object.keys(prior)){
  const val=Object.getOwnPropertyDescriptor(prior,key)?.value
  if(!valid(key)||typeof val!=='boolean')stop('prior','��Ч�Ĳ�����¼')
  if(key.startsWith('persistent.'))state.set(key,val)
 }
 for(const [name,text]of sources)collect(name,text,blocks)
 blocks.sort((a,b)=>a.priority-b.priority)
 let priority,read,write
 for(const block of blocks){
  block.ops=parse(block.rows,block)
  if(block.priority!==priority){priority=block.priority;read=new Map();write=new Map()}
  // Cross-module order is not inferred from the directory enumeration.
  const conflict=(map,k)=>map.has(k)&&map.get(k)!==block.name
  for(const k of block.read){
   if(conflict(write,k))stop(block.at,'ͬ���ȼ����ļ���д��ͻ '+k)
   read.set(k,conflict(read,k)?null:block.name)
  }
  for(const k of block.write){
   if(conflict(read,k)||conflict(write,k))stop(block.at,'ͬ���ȼ����ļ���ֵ��ͻ '+k)
   write.set(k,block.name)
  }
 }
 function run(ops){
  for(const op of ops){
   if(!op.chain){state.set(op.key,op.value);continue}
   for(const {when,body,at}of op.chain){
    const yes=when(key=>{
     if(!state.has(key)&&!key.startsWith('persistent.'))stop(at,'δ����ľֲ����� '+key)
     return state.get(key)??false
    })
    if(yes){run(body);break}
   }
  }
 }
 for(const block of blocks)run(block.ops)
 return {values:Object.fromEntries(state),blocks:blocks.length}
}
