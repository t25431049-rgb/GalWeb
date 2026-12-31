// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
import {readdirSync,readFileSync,realpathSync,writeFileSync,lstatSync} from 'node:fs'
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
    if(!w||!h||w*h>16777216)fail('图片尺寸无效')
    return 'data:image/png;base64,'+b.toString('base64')
  }
  fail('只接受有 PNG 文件头的本地图片')
}
export function loadProject(root){
  if(!root||!lstatSync(root).isDirectory())fail('请选择独立项目目录')
  const base=realpathSync(root)
  let budget=16*1024*1024
  function local(name,max){
    if(typeof name!=='string'||name.length>180||
      !name.split('/').every(s=>/^[\w-][\w. -]*$/.test(s)&&!/[ .]$/.test(s)&&
        !/^(con|nul|prn|aux|(?:com|lpt)\d)(?:\.|$)/i.test(s)))fail('拒绝不安全的相对路径')
    let p=base
    for(const part of name.split('/')){
      p=join(p,part)
      if(lstatSync(p).isSymbolicLink())fail('不允许链接或目录重定向')
    }
    const delta=relative(base,realpathSync(p)),s=lstatSync(p)
    if(isAbsolute(delta)||delta.startsWith('..')||!s.isFile()||s.size>max||(budget-=s.size)<0)
      fail('文件类型或大小超出范围')
    const bytes=readFileSync(p)
    if(bytes.length!==s.size)fail('文件读取时发生变化')
    return bytes
  }
  function present(name){
    let p=base
    for(const part of name.split('/')){
      p=join(p,part)
      const st=lstatSync(p,{throwIfNoEntry:false})
      if(!st)return false
      if(st.isSymbolicLink())fail('拒绝目录重定向')
    }
    return true
  }
  const configured=present('project.json')
  const candidates=configured?[]:['script.rpy','game/script.rpy','first.ks','scenario/first.ks','data/scenario/first.ks'].filter(present)
  if(!configured&&!candidates.length){
    const dirs=present('game')&&lstatSync(join(base,'game')).isDirectory()?[base,join(base,'game')]:[base]
    const compiled=dirs.some(dir=>readdirSync(dir,{withFileTypes:true}).some(e=>e.isFile()&&/\.rp(?:yc|a)$/i.test(e.name)))
    fail((compiled?'检测到 .rpyc 或 .rpa，未找到明文入口。':'未找到明文入口。')+'当前明文模式支持 script.rpy 或 first.ks。请核对目录，或试用内置示例。')
  }
  if(!configured&&candidates.length>1)fail('检测到多个入口。请改选只含一个入口的目录，或用 project.json 的 scripts 明确指定剧本。')
  const config=configured?JSON.parse(decode(local('project.json',65536))):{id:'wg-auto',revision:1,title:'GalWeb',scripts:candidates}
  if(!config||typeof config!=='object'||Array.isArray(config))fail('需要项目配置')
  const {id,revision,title,scripts,images=[]}=config
  if(Object.keys(config).some(k=>!['id','revision','title','scripts','images'].includes(k)))fail('未知配置项')
  if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{1,47}$/.test(id)||!Number.isSafeInteger(revision)||revision<1||
     typeof title!=='string'||!title.trim()||title.length>100)fail('请检查项目标识、版本和标题')
  if(!Array.isArray(scripts)||scripts.length<1||scripts.length>32||
     !Array.isArray(images)||images.length>128)fail('清单数量无效')
  const names=new Set()
  for(const [list,ext]of [[scripts,/\.(?:rpy|ks)$/i],[images,/\.png$/i]])for(const key of list){
    if(typeof key!=='string'||!ext.test(key)||names.has(key.toLowerCase()))fail('清单格式或名称重复')
    names.add(key.toLowerCase())
  }
  const source=new Map(scripts.map(n=>[n,decode(local(n,2*1024*1024))]))
  const engine=scripts.every(n=>/\.ks$/i.test(n))?'kag':scripts.every(n=>/\.rpy$/i.test(n))?'renpy':null
  if(!engine)fail('请分开配置不同引擎')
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
        if(++steps>250000)throw Error('检查超过 250000 次推进，未穷尽路线')
        if(session.current.kind==='say'){session.advance();continue}
        const count=session.current.options.length
        if(!count||path.length>=64)throw Error('菜单为空或超过 64 层选择，未穷尽路线')
        const index=path.length
        if(index>=prefix.length){
          if(routes+pending.length+count>256)throw Error('超过 256 条路线，未穷尽路线')
          for(let i=count-1;i>0;i--)pending.push([...path,i])
        }
        const option=prefix[index]??0
        path.push(option)
        session.advance(option)
      }
      ends.add(session.current.at)
      routes++
    }catch(error){
      throw Error('选项序列 '+(path.map(x=>x+1).join(' → ')||'初始')+' · '+error.message)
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
  catch(e){console.error(e.code?'操作未完成：'+e.code:e.message);process.exitCode=1}
}
