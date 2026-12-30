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
  if(!ok) throw Error(at+' �� '+why)
}
export function compile(modules,pictures=[]) {
  ensure(modules instanceof Map&&modules.size>0&&modules.size<=32,'project','��Ҫ 1 �� 32 ������ģ��')
  const speakers=new Map(), defaults=new Map(), files=[], rows=[], declarations=[], init=new Map()
  let total=0
  for(const [file,src] of modules){
    ensure(typeof src==='string'&&(total+=src.length)<=2_000_000,file,'�ı���������')
    let inInit=false
    const lines=src.replace(/^\uFEFF/,'').split(/\r?\n/)
    const base=[]
    for(const [index,line] of lines.entries()){
      const at=file+':'+(index+1)
      const s=line.trim()
      if(!s||s.startsWith('#'))continue
      ensure(line.length<=2048&&!/[\x00-\x1f]/.test(line),at,'ʹ�ÿո������������ 2048 �ַ�')
      const pad=line.length-line.trimStart().length
      ensure(pad%4===0&&line.startsWith(' '.repeat(pad)),at,'Ҫ��ÿ���ĸ��ո�')
      if(!pad)inInit=/^init\b/.test(s)
      if(inInit){base[index]=line;continue}
      if(!pad){
        const a=actor.exec(s)
        if(a){
          ensure(ident.test(a[1])&&!speakers.has(a[1]),at,'�ظ�����Ч��ɫ��')
          speakers.set(a[1],literal(a[2]));continue
        }
        const d=/^default +([A-Za-z_]\w*) *= *(True|False)$/.exec(s)
        if(d){
          ensure(ident.test(d[1])&&!defaults.has(d[1]),at,'�ظ�����Ч��ֵ')
          defaults.set(d[1],d[2]==='True');continue
        }
        if(s.startsWith('image ')){
          const match=/^image +([\w-]+(?: +[\w-]+){0,5}) *= *(["'])([a-zA-Z0-9_ ./-]+\.(?:png|webp|jpe?g))\2$/i.exec(s)
          ensure(match&&pictures.includes(match[3]),at,'ͼƬ�����嵥�еľ�̬·��')
          declarations.push(s);continue
        }
      }
      rows.push({s,level:pad/4,at,file})
      ensure(rows.length<=30000,at,'������')
    }
    init.set(file,base.join('\n'))
    files.push(file)
  }
  const {values:initial,blocks}=booleanInit(init)
  for(const [k,v]of defaults){
    ensure(!Object.hasOwn(initial,k)&&!['constructor','prototype','__proto__','True','False','None'].includes(k),'default','�ֶ���Ч���ͻ')
    initial[k]=v
  }
  const metrics={},images=namesFor(Object.fromEntries(pictures.map(k=>[k,1])),declarations,metrics,true)
  const labels=new Map(),targets=[],used=new Set()
  let pos=0, choices=0,lines=0
  function parse(level,file,origin){
    ensure(level<=16,origin,'Ƕ�׹���')
    const ops=[]
    while(pos<rows.length&&rows[pos].level>=level){
      const {s,level:d,at,file:owner}=rows[pos++]
      ensure(level===d&&file===owner,at,'������ģ��߽��쳣')
      ensure(!['end','go'].includes(ops.at(-1)?.kind),at,'������ת��֮�������')
      const emit=(kind,data={})=>ops.push({kind,at,...data})
      let m
      if(s==='return')emit('end')
      else if(m=/^jump +([A-Za-z_]\w*)$/.exec(s)){
        targets.push({label:m[1],at});emit('go',{label:m[1]})
      }else if(s==='menu:'){
        const options=[]
        while(rows[pos]?.level===level+1){
          const r=rows[pos++],o=arm.exec(r.s)
          ensure(o&&r.file===file&&options.length<12,r.at,'ѡ����Ϊ��̬���������� 12 ��')
          const title=literal(o[1]);ensure(title.trim(),r.at,'ѡ���Ϊ��')
          options.push({title,body:parse(level+2,file,r.at)})
        }
        ensure(options.length,at,'�ղ˵�')
        emit('choice',{options});choices++
      }else if(m=/^if +(not +)?((?:persistent\.)?[A-Za-z_]\w*):$/.exec(s)){
        ensure(Object.hasOwn(initial,m[2]),at,'����ȱ�پ�̬������ֵ')
        const yes=parse(level+1,file,at)
        let no=[]
        if(rows[pos]?.level===level&&rows[pos].s==='else:'){
          ensure(rows[pos].file===file,at,'else ���ļ�')
          no=parse(level+1,file,rows[pos++].at)
        }
        emit('test',{key:m[2],expect:!m[1],yes,no})
      }else if(m=/^\$ +([A-Za-z_]\w*) *= *(True|False)$/.exec(s)){
        ensure(Object.hasOwn(initial,m[1]),at,'����ȱ�ٲ�����ֵ')
        emit('set',{key:m[1],value:m[2]==='True'})
      }else if(s.startsWith('scene ')){
        const path=literalScene(s,images,metrics)
        ensure(path&&!/\bonlayer\b/.test(s),at,'����ͼƬȱʧ�������������̬�﷨')
        used.add(path);emit('scene',{path})
      }else if(m=say.exec(s)){
        ensure(!m[1]||speakers.has(m[1]),at,'��ɫδ����')
        const text=literal(m[2])
        ensure(!/[{}[\]]/.test(text),at,'δ֧���ı���ǩ�Ͳ�ֵ')
        emit('say',{speaker:speakers.get(m[1])||'',text});lines++
      }else throw Error(at+' �� ��֧�ִ���䣬ת��ֹͣ')
    }
    ensure(ops.length,origin,'ȱ����������')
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
    ensure(level===0&&m&&ident.test(m[1])&&!labels.has(m[1]),at,'��ҪΨһ�Ķ����ǩ')
    const body=parse(1,file,at)
    ensure(terminal(body),at,'����·������Ҫ��ʽ jump �� return')
    labels.set(m[1],body)
  }
  ensure(labels.has('start'),'entry','ȱ�� start ��ǩ')
  for(const t of targets)ensure(labels.has(t.label),t.at,'��תĿ��δ����')
  return {entry:'start',initial,labels:Object.fromEntries(labels),pictures:[...used],
    stats:{modules:files.length,blocks,labels:labels.size,choices,lines,pictures:used.size}}
}
