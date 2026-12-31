// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync,realpathSync,lstatSync,mkdirSync,writeFileSync,closeSync,openSync,unlinkSync} from 'node:fs'
import {relative,resolve,join,isAbsolute,parse,sep} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import {diagnosis} from './diagnosis.mjs'
import {importFolder} from './adapters.mjs'
import {checkRoutes} from './core/galweb.mjs'
import {render} from './core/src/page.mjs'
let selected
function fail(s){throw Error(s)}
function directory(name,create=false){
 if(typeof name!=='string'||!/^[a-z]:[\\/]/i.test(name)||name.length>208||/[\0-\x1f"<>|*?:]/.test(name.slice(2)))fail('请选择本地盘符下的目录，路径不超过 208 个字符。')
 const path=resolve(name)
 if(parse(path).root===path)fail('请选择项目文件夹，不要选择整个盘符。')
 let cur=parse(path).root
 for(const part of path.slice(cur.length).split(sep)){
  if(!part||/[ .]$/.test(part))fail('请检查目录名称。')
  cur=join(cur,part)
  const info=lstatSync(cur,{throwIfNoEntry:false})
  if(!info&&create)continue
  if(!info?.isDirectory()||info.isSymbolicLink())fail('目录不存在或经过链接，请直接选择本地文件夹。')
 }
 return path
}
function execute(args){
 const {op,root,out,routes,stamp}=args
 if(!['check','build'].includes(op))fail('操作无效。')
 const base=realpathSync(directory(root))
 selected=base
 const {story,adapter,format}=importFolder(base)
 const digest=createHash('sha256').update(JSON.stringify(story)).digest('hex')
 const info={ok:true,playback:'unverified',title:story.title,stamp:digest,...story.stats}
 info.engine=format;info.adapter=adapter
 if(routes===true)info.check=checkRoutes(story)
 if(op==='build'){
  if(digest!==stamp)throw Object.assign(Error('项目内容已变更，请重新检查再生成。'),{diagnostic:'changed'})
  const dir=directory(out,true)
  const diff=relative(base,dir)
  if(!diff||(!isAbsolute(diff)&&diff!=='..'&&!diff.startsWith('..'+sep)))fail('请选择项目目录之外的输出文件夹。')
  const page=render(story)
  mkdirSync(dir,{recursive:true})
  const target=join(realpathSync(directory(dir)),'GalWeb-'+story.id.slice(0,18)+'-'+randomUUID().slice(0,8)+'.html')
  const fd=openSync(target,'wx')
  try{try{writeFileSync(fd,page,'utf8')}finally{closeSync(fd)}}catch(e){try{unlinkSync(target)}catch{}throw e}
  info.path=target
 }
 return info
}
try{
 const request=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
 process.stdout.write(JSON.stringify(execute(request)))
}catch(error){
 const why=({EACCES:'没有文件权限，请选择可读写的本地目录。',EPERM:'没有访问权限。',ENOENT:'清单指定的文件不存在。',ENOSPC:'磁盘空间不足。',EEXIST:'输出已存在，未覆盖。',ENAMETOOLONG:'路径太长，请缩短路径。'})[error.code]
 const msg=why||(error instanceof SyntaxError?'项目清单 JSON 无效，请检查格式。':String(error.message).slice(0,320))
 const finding=diagnosis(selected,error)
 process.stdout.write(JSON.stringify({ok:false,message:finding?.message??msg,finding}))
 process.exitCode=1
}