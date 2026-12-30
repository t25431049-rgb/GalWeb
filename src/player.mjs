// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// The generated page embeds these two trusted functions, never source code
// from a project. Save files contain input history, not executable state.
export function makeSession(story,save){
  const vars=new Map(Object.entries(story.initial))
  const frames=[],calls=[]
  const inputs=[]
  let current=null,background=null,remaining=200000
  function enter(ops){
    if(!Array.isArray(ops))throw Error('ȱ�پ籾�ڵ�')
    frames.push({ops,i:0})
  }
  function read(){
    while(frames.length){
      if(--remaining<0)throw Error('ִ�г�����������')
      const f=frames.at(-1)
      if(f.i>=f.ops.length){frames.pop();continue}
      const op=f.ops[f.i++]
      switch(op.kind){
        case 'go':frames.length=0;enter(story.labels[op.label]);break
        case 'call':
          if(calls.length>=64)throw Error(op.at+' �� ����ջ����')
          calls.push(frames.splice(0));enter(story.labels[op.label]);break
        case 'back':
          if(!calls.length)throw Error(op.at+' �� return ȱ�ٶ�Ӧ�� call')
          frames.length=0;frames.push(...calls.pop());break
        case 'test':
          if(!vars.has(op.key))throw Error(op.at+' �� ��������δ��ֵ')
          enter(vars.get(op.key)===op.expect?op.yes:op.no);break
        case 'set':vars.set(op.key,op.value);break
        case 'scene':background=op.path;break
        case 'choice':case 'say':case 'end':current=op;return
        default:throw Error('δ֪����')
      }
    }
    throw Error('ȱ�ٽ�������')
  }
  function advance(n=null){
    if(inputs.length>=50000)throw Error('��¼��������')
    if(current.kind==='choice'){
      if(!Number.isInteger(n)||n<0||n>=current.options.length)throw Error('��Чѡ��')
      enter(current.options[n].body)
    }else if(current.kind!=='say'||n!==null)throw Error('���������ƽ�')
    inputs.push(n);read()
  }
  enter(story.labels[story.entry]);read()
  if(save!==undefined){
    if(!save||save.engine!==story.engine||save.id!==story.id||save.revision!==story.revision||
      save.format!==1||!Array.isArray(save.inputs)||save.inputs.length>50000)
      throw Error('��������Ŀ��汾����')
    for(const n of save.inputs)advance(n)
    if(save.at!==current.at)throw Error('����λ������Ŀ����')
  }
  return {advance,get current(){return current},get background(){return background},
    save:()=>({format:1,engine:story.engine,id:story.id,revision:story.revision,inputs:inputs.slice(),at:current.at})}
}

export function mount(story,makeSession){
  const byId=k=>document.getElementById(k)
  const line=byId('line'),name=byId('speaker'),controls=byId('controls')
  const note=byId('note'),art=byId('art'),load=byId('load')
  let session
  const guard=fn=>{try{fn()}catch(e){note.textContent=e.message}}
  const button=(label,action)=>{
    const b=document.createElement('button')
    b.type='button';b.textContent=label;b.onclick=()=>guard(action)
    controls.append(b)
  }
  function draw(){
    const op=session.current
    controls.replaceChildren()
    name.textContent=op.speaker||''
    note.textContent=op.at
    if(session.background){
      art.src=story.media[session.background]
      art.hidden=false
    }else{art.hidden=true;art.removeAttribute('src')}
    if(op.kind==='say'){
      line.textContent=op.text
      button('����',()=>{session.advance();draw()})
    }else if(op.kind==='choice'){
      line.textContent='��ѡ��'
      op.options.forEach((o,i)=>button(o.title,()=>{session.advance(i);draw()}))
    }else{
      line.textContent=story.engine==='kag'?'�ѵ��籾ֹͣ��':'���½���'
      button('���¿�ʼ',()=>{session=makeSession(story);draw()})
    }
  }
  byId('save').onclick=()=>guard(()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(session.save())],{type:'application/json'}))
    a.download=story.id+'-save.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  })
  load.onchange=async()=>{
    const f=load.files[0]
    load.value=''
    if(!f)return
    try{
      if(f.size>300000)throw Error('�浵����')
      const next=makeSession(story,JSON.parse(await f.text()))
      session=next;draw()
    }catch(e){note.textContent=e.message}
  }
  byId('title').textContent=story.title
  guard(()=>{session=makeSession(story);draw()})
}
