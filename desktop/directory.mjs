// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {lstatSync} from 'node:fs'
import {resolve,parse,sep,join} from 'node:path'
export function fail(s){throw Error(s)}
export function directory(name,create=false){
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
