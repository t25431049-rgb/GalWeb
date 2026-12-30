// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// Static KAG projection. Only literal paths, labels and boolean fields.
// No TJS evaluator, plug-ins, embedded code, archive logic or macros.
const fail=(at,why)=>{throw Error(at+' · '+why)}
const id=/^[A-Za-z_]\w{0,62}$/
const label=/^\*([A-Za-z_]\w{0,62})(?:\|[^|[\]]{0,96})?$/
const attrs=(text,allowed,at)=>{
  const values=new Map()
  let rest=text.trim()
  while(rest){
    const m=/^([a-z]+)\s*=\s*(?:"([^"\\]*)"|([*a-zA-Z_0-9!./-]+))(?:\s+|$)/.exec(rest)
    if(!m||!allowed.includes(m[1])||values.has(m[1]))fail(at,'属性未知或重复')
    values.set(m[1],m[2]??m[3])
    rest=rest.slice(m[0].length)
  }
  return values
}
function transfer(s,file,at,kind){
  const a=attrs(s,['storage','target'],at)
  let destination=file
  if(a.has('storage')){
    const storage=a.get('storage')
    if(!/^[a-zA-Z_0-9-]+\.ks$/i.test(storage))fail(at,'只允许同目录中的静态脚本名')
    destination=file.slice(0,file.lastIndexOf('/')+1)+storage
  }
  const key=a.get('target')
  if(key!==undefined&&(!key.startsWith('*')||!id.test(key.slice(1))))fail(at,'跳转标签不符合受限语法')
  if(!key&&!a.has('storage'))fail(at,'缺少跳转目标')
  return {kind,at,label:destination+'#'+(key?.slice(1)||'')}
}
export function compileKag(modules,pictures=[]){
  if(!(modules instanceof Map)||modules.size<1||modules.size>32)fail('entry','需要 1 到 32 份明文脚本')
  const start=[...modules.keys()].filter(k=>/^(?:data\/scenario\/|scenario\/)?first\.ks$/i.test(k))
  if(start.length!==1)fail('entry','需要唯一标准 first.ks')
  const blocks=new Map(),used=new Set(),references=[]
  let choices=0,lines=0,nodes=0,total=0
  for(const [file,source]of modules){
    if(typeof source!=='string'||(total+=source.length)>2000000)fail('input','文本长度超限')
    let root=[],ops=root,current=file+'#',pending=[],stack=[]
    const emit=op=>{
      if(++nodes>30000)fail(op.at,'总指令超限')
      ops.push(op)
      if(op.kind==='call'||op.kind==='go')references.push(op)
    }
    const save=at=>{
      if(stack.length||pending.length)fail(at,'分支或选择未闭合')
      if(!ops.length)fail(at,'空标签或模块')
      if(blocks.has(current))fail(at,'重复标签')
      blocks.set(current,root)
    }
    const say=(text,at)=>{
      if(!text||text.includes('[')||text.includes(']'))fail(at,'只处理纯文本和行尾等待标记')
      emit({kind:'say',at,speaker:'',text});lines++
    }
    const rows=source.replace(/^\uFEFF/,'').split(/\r?\n/)
    for(let i=0;i<rows.length;i++){
      const s=rows[i].trim(),at=file+':'+(i+1)
      if(!s||s.startsWith(';'))continue
      if(s.length>2048||/[\x00-\x1f]/.test(s))fail(at,'行长度或控制字符不符')
      const link=/^\[link +([^\]]+)\]([^[]+?)\[endlink\](?:\[r\])?$/.exec(s)
      if(link){
        if(pending.length>=12||!link[2].trim()||link[2].includes(']'))fail(at,'选择标题或数量不符')
        const jump=transfer(link[1],file,at,'go')
        references.push(jump)
        pending.push({title:link[2],body:[jump]})
        continue
      }
      if(pending.length){
        if(s!=='@s'&&s!=='[s]')fail(at,'静态链接组必须以 s 结束')
        emit({kind:'choice',at,options:pending})
        pending=[];choices++;continue
      }
      if(s.startsWith('*')){
        if(stack.length)fail(at,'条件跨标签')
        const key=label.exec(s)
        if(!key)fail(at,'不支持的标签名')
        const next=file+'#'+key[1]
        if(!['end','go','back','choice'].includes(ops.at(-1)?.kind))emit({kind:'go',label:next,at})
        save(at)
        current=next;root=[];ops=root;continue
      }
      if(!s.startsWith('[')&&!s.startsWith('@')){
        say(s.replace(/(?:\[r\]|\[l\]|\[p\]){1,3}$/,''),at);continue
      }
      const command=s.startsWith('@')?s.slice(1):/^\[([^\[\]]+)\]$/.exec(s)?.[1]
      const m=/^([a-z]+)(?: +(.*))?$/.exec(command||'')
      if(!m)fail(at,'混合标签或未知语法')
      const op=m[1],args=m[2]||''
      if(op==='jump'||op==='call')emit(transfer(args,file,at,op==='call'?'call':'go'))
      else if(op==='image'){
        const a=attrs(args,['layer','page','storage'],at)
        const path=a.get('storage')
        if(a.get('layer')!=='base'||(a.get('page')??'fore')!=='fore'||!pictures.includes(path))
          fail(at,'只接受图片清单中的静态前页背景')
        emit({kind:'scene',path,at});used.add(path)
      }else if(op==='eval'||op==='if'){
        const exp=attrs(args,['exp'],at).get('exp')||''
        if(op==='eval'){
          const pair=/^f\.([A-Za-z_]\w{0,62})\s*=\s*(true|false)$/.exec(exp)
          if(!pair)fail(at,'仅接受布尔常量赋值')
          emit({kind:'set',at,key:'f.'+pair[1],value:pair[2]==='true'})
        }else{
          const test=/^(!?)f\.([A-Za-z_]\w{0,62})$/.exec(exp)
          if(!test||stack.length>=16)fail(at,'只支持简单布尔条件且深度至多 16')
          const branch={kind:'test',at,key:'f.'+test[2],expect:!test[1],yes:[],no:[]}
          emit(branch);stack.push({ops,branch});ops=branch.yes
        }
      }else if(args)fail(at,'未支持的指令或属性')
      else if(op==='else'){
        const top=stack.at(-1)
        if(!top||ops!==top.branch.yes)fail(at,'多余的 else')
        ops=top.branch.no
      }else if(op==='endif'){
        if(!stack.length)fail(at,'多余的 endif')
        ops=stack.pop().ops
      }else if(op==='return')emit({kind:'back',at})
      else if(op==='s')emit({kind:'end',at})
      else if(!['cm','ct','r','p','l'].includes(op))fail(at,'未支持的 KAG 指令')
    }
    save(file)
  }
  for(const ref of references)if(!blocks.has(ref.label))fail(ref.at,'缺少跳转目标')
  return {entry:start[0]+'#',initial:{},labels:Object.fromEntries(blocks),pictures:[...used],
    stats:{modules:modules.size,blocks:0,labels:blocks.size-modules.size,choices,lines,pictures:used.size}}
}
