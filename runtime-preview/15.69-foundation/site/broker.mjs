// SPDX-License-Identifier: GPL-3.0-only
import {loadFiles,commitFile} from './storage.js'
function valid(name){
 return typeof name==='string' && /^(save|cache)\//.test(name) && name.length<=512 &&
 !/[\\:*?"<>|\x00-\x1f]/.test(name) && name===name.normalize('NFC') &&
 name.split('/').every(c=>c&&!/[. ]$/.test(c))
}
export async function connect(zone,port){
  if(!/^galweb67-[a-f0-9]{64}\/qlie\/[a-zA-Z0-9_-]{1,64}\/[a-zA-Z0-9_-]{1,64}$/.test(zone))throw Error('namespace')
  const data=new Map(await loadFiles(zone))
  if([...data.keys()].some(k=>!valid(k)))throw Error('invalid keys')
  let pending=false
  port.onmessage=async({data:m})=>{
    const state=new Int32Array(m.receipt)
    if(Atomics.compareExchange(state,0,0,1)!==0)return
    const reply=code=>{Atomics.store(state,0,code);Atomics.notify(state,0)}
    if(pending||!valid(m.name)||!(m.bytes instanceof Uint8Array)||m.bytes.length>4194304||
       (!data.has(m.name)&&data.size>=4096)){reply(-1);return}
    let total=m.bytes.length
    for(const [k,v] of data){
      if(k.startsWith(m.name+'/')||m.name.startsWith(k+'/')){reply(-1);return}
      if(k!==m.name)total+=v.length
    }
    if(total>67108864){reply(-1);return}
    pending=true
    try{
      await commitFile(zone,m.name,m.bytes)
      data.set(m.name,m.bytes)
      reply(2)
    }catch{reply(-1)}finally{pending=false}
  }
  return data
}