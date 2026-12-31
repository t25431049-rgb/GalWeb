// SPDX-License-Identifier: GPL-3.0-only
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {lstatSync} from 'node:fs'
import {join} from 'node:path'
import {loadProject} from '../core/galweb.mjs'
import {makeSession} from '../core/src/player.mjs'
import {validate} from './guard.mjs'
import {emit} from './emit.mjs'

// No original .rpy, archive or Python is placed in game.zip. The generated
// program has fixed statements, numeric identifiers and a base64 JSON table.
export function prepare(folder){
 const root=folder||fileURLToPath(new URL('./demo/',import.meta.url))
 if(!lstatSync(join(root,'project.json'),{throwIfNoEntry:false})?.isFile())
  throw Error('Ren’Py 项目需要独立的 project.json。请参考 ren/demo。')
 const story=loadProject(root)
 if(story.engine!=='renpy')throw Error('请改选只含 Ren’Py 明文入口的项目。')
 const hash=createHash('sha256').update(JSON.stringify(story)).digest('hex')
 if(!folder&&hash!=='f080852d2e913fb1275cf8cfb7ec419ab13bbc3a26e8024bbef97e84a7183870')
  throw Error('测风站项目已变化。')
 const p={story,hash}
 const {script}=emit(p)
 const active=new Set(),closed=new Set()
 function walk(label){
  if(closed.has(label))return
  if(active.has(label))throw Error('当前运行器不支持循环跳转。请检查标签 '+label)
  active.add(label)
  function scan(ops){
   for(const op of ops){
    if(op.kind==='go')walk(op.label)
    if(op.kind==='test'){scan(op.yes);scan(op.no)}
    if(op.kind==='choice')for(const opt of op.options)scan(opt.body)
   }
  }
  scan(story.labels[label])
  active.delete(label)
  closed.add(label)
 }
 walk(story.entry)
 const stack=[[]]
 let routes=0
 while(stack.length){
  const path=stack.pop(),s=makeSession(story)
  let count=0,choice=0
  for(;;){
   const op=s.current
   try{
    validate({kind:op.kind,at:op.at,speaker:op.speaker||'',text:op.text||'',
     options:op.options?.map(o=>o.title)||[],background:s.background},story)
   }catch{throw Error(op.at+' · 对白、角色名、选项或背景超出 GW1 范围。')}
   if(op.kind==='end')break
   if(++count>128)throw Error(op.at+' · 单条路线超过 128 次输入。')
   if(op.kind==='say'){s.advance();continue}
   if(choice===path.length){
    if(routes+stack.length+op.options.length>256)throw Error(op.at+' · 超过 256 条路线。')
    for(let n=op.options.length-1;n>0;n--)stack.push([...path,n])
    path.push(0)
   }
   s.advance(path[choice++])
  }
  routes++
 }
 return {p,script,routes}
}