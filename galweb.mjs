// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
import {readFileSync,realpathSync,writeFileSync,lstatSync} from 'node:fs'
import {resolve,join,relative,isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {compileKag} from './src/kag.mjs'
import {compile} from './src/story.mjs'
import {makeSession} from './src/player.mjs'
import {render} from './src/page.mjs'

const fail=why=>{throw Error(why)}
const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
function image(b){
  if(b.length>=24&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.toString('ascii',12,16)==='IHDR'){
    const w=b.readUInt32BE(16),h=b.readUInt32BE(20)
    if(!w||!h||w*h>16777216)fail('ͼƬ�ߴ���Ч')
    return 'data:image/png;base64,'+b.toString('base64')
  }
  fail('ֻ������ PNG �ļ�ͷ�ı���ͼƬ')
}
export function loadProject(root){
  if(!root||!lstatSync(root).isDirectory())fail('��ѡ�������ĿĿ¼')
  const base=realpathSync(root)
  let budget=16*1024*1024
  function local(name,max){
    if(typeof name!=='string'||name.length>180||
      !name.split('/').every(s=>/^[\w-][\w. -]*$/.test(s)&&!/[ .]$/.test(s)&&
        !/^(con|nul|prn|aux|(?:com|lpt)\d)(?:\.|$)/i.test(s)))fail('�ܾ�����ȫ�����·��')
    let p=base
    for(const part of name.split('/')){
      p=join(p,part)
      if(lstatSync(p).isSymbolicLink())fail('���������ӻ�Ŀ¼�ض���')
    }
    const delta=relative(base,realpathSync(p)),s=lstatSync(p)
    if(isAbsolute(delta)||delta.startsWith('..')||!s.isFile()||s.size>max||(budget-=s.size)<0)
      fail('�ļ����ͻ��С������Χ')
    const bytes=readFileSync(p)
    if(bytes.length!==s.size)fail('�ļ���ȡʱ�����仯')
    return bytes
  }
  function present(name){
    let p=base
    for(const part of name.split('/')){
      p=join(p,part)
      const st=lstatSync(p,{throwIfNoEntry:false})
      if(!st)return false
      if(st.isSymbolicLink())fail('�ܾ�Ŀ¼�ض���')
    }
    return true
  }
  const configured=present('project.json')
  const candidates=configured?[]:['script.rpy','game/script.rpy','first.ks','scenario/first.ks','data/scenario/first.ks'].filter(present)
  if(!configured&&candidates.length!==1)fail('�Զ�ʶ����Ҫһ��Ψһ��׼��ڡ����ļ���Ŀ��ʹ�� project.json')
  const config=configured?JSON.parse(decode(local('project.json',65536))):{id:'wg-auto',revision:1,title:'GalWeb',scripts:candidates}
  if(!config||typeof config!=='object'||Array.isArray(config))fail('��Ҫ��Ŀ����')
  const {id,revision,title,scripts,images=[]}=config
  if(Object.keys(config).some(k=>!['id','revision','title','scripts','images'].includes(k)))fail('δ֪������')
  if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{1,47}$/.test(id)||!Number.isSafeInteger(revision)||revision<1||
     typeof title!=='string'||!title.trim()||title.length>100)fail('������Ŀ��ʶ���汾�ͱ���')
  if(!Array.isArray(scripts)||scripts.length<1||scripts.length>32||
     !Array.isArray(images)||images.length>128)fail('�嵥������Ч')
  const names=new Set()
  for(const [list,ext]of [[scripts,/\.(?:rpy|ks)$/i],[images,/\.png$/i]])for(const key of list){
    if(typeof key!=='string'||!ext.test(key)||names.has(key.toLowerCase()))fail('�嵥��ʽ�������ظ�')
    names.add(key.toLowerCase())
  }
  const source=new Map(scripts.map(n=>[n,decode(local(n,2*1024*1024))]))
  const engine=scripts.every(n=>/\.ks$/i.test(n))?'kag':scripts.every(n=>/\.rpy$/i.test(n))?'renpy':null
  if(!engine)fail('��ֿ����ò�ͬ����')
  const data=(engine==='kag'?compileKag:compile)(source,images)
  data.stats.engine=engine
  const media=Object.fromEntries(data.pictures.map(n=>[n,image(local(n,4*1024*1024))]))
  const projectId=configured?id:'wg-'+createHash('sha256').update(JSON.stringify([...source])).digest('hex').slice(0,20)
  const story={id:projectId,engine,revision,title,...data,media}
  makeSession(story)
  return story
}
// Replay the same interpreter as the offline page. A pending prefix denotes
// a new leaf to visit, never an instruction to ignore a runtime error.
export function checkRoutes(story){
  const pending=[[]],ends=new Set()
  let routes=0,steps=0
  while(pending.length){
    const prefix=pending.pop(),path=[]
    try{
      const session=makeSession(story)
      while(session.current.kind!=='end'){
        if(++steps>250000)throw Error('��鳬�� 250000 ���ƽ���δ�·��')
        if(session.current.kind==='say'){session.advance();continue}
        const count=session.current.options.length
        if(!count||path.length>=64)throw Error('�˵�Ϊ�ջ򳬹� 64 ��ѡ��δ�·��')
        const index=path.length
        if(index>=prefix.length){
          if(routes+pending.length+count>256)throw Error('���� 256 ��·�ߣ�δ�·��')
          for(let i=count-1;i>0;i--)pending.push([...path,i])
        }
        const option=prefix[index]??0
        path.push(option)
        session.advance(option)
      }
      ends.add(session.current.at)
      routes++
    }catch(error){
      throw Error('ѡ������ '+(path.map(x=>x+1).join(' �� ')||'��ʼ')+' �� '+error.message)
    }
  }
  return {routes,terminalLocations:ends.size,steps}
}
export function command(args){
  const [action,dir,file]=args
  if(!(action==='check'&&(args.length===2||args.length===3&&file==='--routes')||action==='build'&&args.length===3&&/\.html$/i.test(file)))
    fail('node galweb.mjs check <project> [--routes]  /  node galweb.mjs build <project> <new.html>')
  const story=loadProject(dir)
  if(action==='build')writeFileSync(resolve(file),render(story),{flag:'wx'})
  if(action==='check'&&file==='--routes')return {...story.stats,checked:checkRoutes(story)}
  return story.stats
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{console.log(JSON.stringify(command(process.argv.slice(2))))}
  catch(e){console.error(e.code?'����δ��ɣ�'+e.code:e.message);process.exitCode=1}
}
