// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
// Static allowlist. Files in the selected directory are data, never plugins.
import {lstatSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {loadProject} from './core/galweb.mjs'
import {loadXp3} from './xp3.mjs'
export const adapters=Object.freeze([
 {key:'manifest',version:1,label:'明文项目',load:loadProject},
 {key:'kag-xp3',version:1,label:'KAG · XP3',load:loadXp3}
].map(Object.freeze))
function plainEntry(base){
 for(const key of ['project.json','script.rpy','game/script.rpy','first.ks','scenario/first.ks','data/scenario/first.ks']){
  let path=base,found=true
  for(const part of key.split('/')){
   path=join(path,part)
   const s=lstatSync(path,{throwIfNoEntry:false})
   if(!s){found=false;break}
   if(s.isSymbolicLink())throw Error('拒绝目录重定向。')
  }
  if(found)return key
 }
}
export function importFolder(base){
 const key=plainEntry(base)
 const packs=readdirSync(base).filter(x=>/\.xp3$/i.test(x))
 let adapter=adapters[0],input=base
 if(packs.length&&key!=='project.json'){
  if(key||packs.length!==1||!/^(scenario|data)\.xp3$/i.test(packs[0]))throw Error('存在多个来源或非标准封包，不能确定入口或覆盖顺序。')
  adapter=adapters[1]
  input=join(base,packs[0])
 }
 const story=adapter.load(input)
 return {story,adapter:adapter.key+'@'+adapter.version,format:adapter.key==='manifest'?(story.engine==='renpy'?'Ren’Py':'KAG'):adapter.label}
}
