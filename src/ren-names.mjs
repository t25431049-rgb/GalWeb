// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// Static filenames only. No expression, transform or plugin evaluation.
const picture=/\.(?:png|webp|jpe?g|bmp)$/i
const tidy=name=>name.trim().replace(/[ \t]+/g,' ').toLowerCase()
export function namesFor(files,rows,metrics={},quoted=false){
 const byBase=new Map(),declared=new Set(),byPath=new Map()
 for(const path of Object.keys(files)){
  if(!picture.test(path))continue
  const exact=path.toLowerCase()
  byPath.set(exact,byPath.has(exact)?null:path)
  if(!/^gui\//i.test(path)){
   const name=tidy(path.split('/').at(-1).replace(picture,''))
   byBase.set(name,byBase.has(name)?null:path)
  }
 }
 let gui=0
 for(const line of rows){
  const m=/^\s*image\s+([\w-]+(?:[ \t]+[\w-]+){0,5})\s*(?:=|:)\s*(.*)$/.exec(line)
  if(!m)continue
  const name=tidy(m[1])
  const q=quoted?/^(?:"([^"\\[\]{}]+)"|'([^'\\[\]{}]+)')\s*(?:#.*)?$/.exec(m[2]):/^["']([^\\'"[\]{}]+)["']\s*(?:#.*)?$/.exec(m[2])
  let path=null
  if(q&&!declared.has(name)&&picture.test(q[1]||q[2])){
   const n=(q[1]||q[2]).toLowerCase()
   path=byPath.has(n)?byPath.get(n):byPath.get('images/'+n)||null
   if(path&&/^gui\//i.test(path))gui++
  }
  declared.add(name);byBase.set(name,path)
 }
 Object.assign(metrics,{guiDeclarations:gui,declared:declared.size,multi:0,hits:0,ambiguous:0,missing:0})
 return byBase
}
export function literalScene(raw,index,counter){
 if(!raw.startsWith('scene '))return
 const m=/^scene\s+([\w-]+(?:[ \t]+[\w-]+){0,5}?)(?:\s+onlayer\s+(?:screens|master))?(?:\s+with\s+(?:\w+|Dissolve\(\s*[\d.]+\s*\)))?\s*(?:#.*)?$/.exec(raw)
 if(!m||/\b(?:expression|with|as|at|zorder|onlayer|behind)\b/.test(m[1]))return
 const name=tidy(m[1]),path=index.get(name)
 if(counter){
  if(name.includes(' '))counter.multi++
  if(path)counter.hits++
  else if(path===null)counter.ambiguous++
  else counter.missing++
 }
 return path
}
