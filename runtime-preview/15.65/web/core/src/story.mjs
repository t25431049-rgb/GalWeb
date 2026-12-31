// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// Static, deliberately small script grammar. No source expression evaluation.
import {booleanInit} from './ren-boolean-init.mjs'
import {namesFor,literalScene} from './ren-names.mjs'

const ident=/^[A-Za-z_]\w{0,63}$/
const string='("(?:[^"\\\\]|\\\\["\\\\n])*")'
const say=new RegExp('^(?:([A-Za-z_]\\w*) +)?'+string+'$')
const actor=new RegExp('^define +([A-Za-z_]\\w*) *= *Character\\('+string+'\\)$')
const arm=new RegExp('^'+string+':$')
const literal=s=>JSON.parse(s)
function ensure(ok,at,why) {
  if(!ok) throw Error(at+' · '+why)
}
export function compile(modules,pictures=[]) {
  ensure(modules instanceof Map&&modules.size>0&&modules.size<=32,'project','需要 1 到 32 份明文模块')
  const speakers=new Map(), defaults=new Map(), files=[], rows=[], declarations=[], init=new Map()
  let total=0
  for(const [file,src] of modules){
    ensure(typeof src==='string'&&(total+=src.length)<=2_000_000,file,'文本超过上限')
    let inInit=false
    const lines=src.replace(/^\uFEFF/,'').split(/\r?\n/)
    const base=[]
    for(const [index,line] of lines.entries()){
      const at=file+':'+(index+1)
      const s=line.trim()
      if(!s||s.startsWith('#'))continue
      ensure(line.length<=2048&&!/[\x00-\x1f]/.test(line),at,'使用空格缩进，单行最长 2048 字符')
      const pad=line.length-line.trimStart().length
      ensure(pad%4===0&&line.startsWith(' '.repeat(pad)),at,'要求每级四个空格')
      if(!pad)inInit=/^init\b/.test(s)
      if(inInit){base[index]=line;continue}
      if(!pad){
        const a=actor.exec(s)
        if(a){
          ensure(ident.test(a[1])&&!speakers.has(a[1]),at,'重复或无效角色名')
          speakers.set(a[1],literal(a[2]));continue
        }
        const d=/^default +([A-Za-z_]\w*) *= *(True|False)$/.exec(s)
        if(d){
          ensure(ident.test(d[1])&&!defaults.has(d[1]),at,'重复或无效初值')
          defaults.set(d[1],d[2]==='True');continue
        }
        if(s.startsWith('image ')){
          const match=/^image +([\w-]+(?: +[\w-]+){0,5}) *= *(["'])([a-zA-Z0-9_ ./-]+\.(?:png|webp|jpe?g))\2$/i.exec(s)
          ensure(match&&pictures.includes(match[3]),at,'图片须是清单中的静态路径')
          declarations.push(s);continue
        }
      }
      rows.push({s,level:pad/4,at,file})
      ensure(rows.length<=30000,at,'语句过多')
    }
    init.set(file,base.join('\n'))
    files.push(file)
  }
  const {values:initial,blocks}=booleanInit(init)
  for(const [k,v]of defaults){
    ensure(!Object.hasOwn(initial,k)&&!['constructor','prototype','__proto__','True','False','None'].includes(k),'default','字段无效或冲突')
    initial[k]=v
  }
  const metrics={},images=namesFor(Object.fromEntries(pictures.map(k=>[k,1])),declarations,metrics,true)
  const labels=new Map(),targets=[],used=new Set()
  let pos=0, choices=0,lines=0
  function parse(level,file,origin){
    ensure(level<=16,origin,'嵌套过深')
    const ops=[]
    while(pos<rows.length&&rows[pos].level>=level){
      const {s,level:d,at,file:owner}=rows[pos++]
      ensure(level===d&&file===owner,at,'缩进或模块边界异常')
      ensure(!['end','go'].includes(ops.at(-1)?.kind),at,'无条件转移之后还有语句')
      const emit=(kind,data={})=>ops.push({kind,at,...data})
      let m
      if(s==='return')emit('end')
      else if(m=/^jump +([A-Za-z_]\w*)$/.exec(s)){
        targets.push({label:m[1],at});emit('go',{label:m[1]})
      }else if(s==='menu:'){
        const options=[]
        while(rows[pos]?.level===level+1){
          const r=rows[pos++],o=arm.exec(r.s)
          ensure(o&&r.file===file&&options.length<12,r.at,'选项须为静态标题且至多 12 项')
          const title=literal(o[1]);ensure(title.trim(),r.at,'选项不可为空')
          options.push({title,body:parse(level+2,file,r.at)})
        }
        ensure(options.length,at,'空菜单')
        emit('choice',{options});choices++
      }else if(m=/^if +(not +)?((?:persistent\.)?[A-Za-z_]\w*):$/.exec(s)){
        ensure(Object.hasOwn(initial,m[2]),at,'条件缺少静态布尔初值')
        const yes=parse(level+1,file,at)
        let no=[]
        if(rows[pos]?.level===level&&rows[pos].s==='else:'){
          ensure(rows[pos].file===file,at,'else 跨文件')
          no=parse(level+1,file,rows[pos++].at)
        }
        emit('test',{key:m[2],expect:!m[1],yes,no})
      }else if(m=/^\$ +([A-Za-z_]\w*) *= *(True|False)$/.exec(s)){
        ensure(Object.hasOwn(initial,m[1]),at,'变量缺少布尔初值')
        emit('set',{key:m[1],value:m[2]==='True'})
      }else if(s.startsWith('scene ')){
        const path=literalScene(s,images,metrics)
        ensure(path&&!/\bonlayer\b/.test(s),at,'场景图片缺失、重名或包含动态语法')
        used.add(path);emit('scene',{path})
      }else if(m=say.exec(s)){
        ensure(!m[1]||speakers.has(m[1]),at,'角色未定义')
        const text=literal(m[2])
        ensure(!/[{}[\]]/.test(text),at,'未支持文本标签和插值')
        emit('say',{speaker:speakers.get(m[1])||'',text});lines++
      }else throw Error(at+' · 不支持此语句，转换停止')
    }
    ensure(ops.length,origin,'缺少缩进内容')
    return ops
  }
  function terminal(ops){
    const op=ops.at(-1)
    if(!op)return false
    if(op.kind==='choice')return op.options.every(x=>terminal(x.body))
    if(op.kind==='test')return terminal(op.yes)&&terminal(op.no)
    return op.kind==='go'||op.kind==='end'
  }
  while(pos<rows.length){
    const {s,level,at,file}=rows[pos++],m=/^label +([A-Za-z_]\w*):$/.exec(s)
    ensure(level===0&&m&&ident.test(m[1])&&!labels.has(m[1]),at,'需要唯一的顶层标签')
    const body=parse(1,file,at)
    ensure(terminal(body),at,'所有路径都需要显式 jump 或 return')
    labels.set(m[1],body)
  }
  ensure(labels.has('start'),'entry','缺少 start 标签')
  for(const t of targets)ensure(labels.has(t.label),t.at,'跳转目标未定义')
  return {entry:'start',initial,labels:Object.fromEntries(labels),pictures:[...used],
    stats:{modules:files.length,blocks,labels:labels.size,choices,lines,pictures:used.size}}
}
