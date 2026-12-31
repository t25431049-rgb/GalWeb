// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync,realpathSync,mkdirSync,writeFileSync,closeSync,openSync,unlinkSync} from 'node:fs'
import {relative,join,isAbsolute,sep} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import {diagnosis} from './diagnosis.mjs'
import {importFolder} from './adapters.mjs'
import {checkRoutes} from './core/galweb.mjs'
import {render} from './core/src/page.mjs'
import {directory,fail} from './directory.mjs'
import {checkSteam,saveScope} from './steam.mjs'
let selected
function execute(args){
 const {op,root,out,routes,stamp}=args
 if(!['check','build'].includes(op))fail('操作无效。')
 checkSteam(args.steam,root)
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
  checkSteam(args.steam,root)
  const page=render(saveScope(story,digest,args.steam))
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
