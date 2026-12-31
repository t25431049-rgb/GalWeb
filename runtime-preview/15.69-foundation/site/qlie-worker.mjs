// SPDX-License-Identifier: GPL-3.0-only
import {writer} from './writer.mjs'
// The worker owns this exclusive lock until the host terminates the worker.
export async function qlieWorker(data,threaded) {
 const project=JSON.parse(data.project)
 const clients=project.clients
 if(!clients?.some(c=>c.adapter==='qlie'))return
 const c=clients[0]
 if(threaded||!crossOriginIsolated||!navigator.locks||clients.length!==1||
    c.adapter!=='qlie'||c.config?.script!=='startup.s'||c.program?.length||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(c.game)||!/^[a-zA-Z0-9_-]{1,64}$/.test(c.name)||
    !/^galweb67-[a-f0-9]{64}$/.test(data.saveKey)||data.scripts?.length||data.library)
   throw Error('QLIE requires a reviewed single-client loose project, cooperative WASM, and storage isolation')
 const namespace=data.saveKey+'/qlie/'+c.game+'/'+c.name
 await new Promise((ready,reject)=>{
   navigator.locks.request(namespace,{ifAvailable:true},async lock=>{
     if(!lock)throw Error('project busy')
     const broker=new Worker('./qlie-storage.mjs',{type:'module'})
     const channel=new MessageChannel()
     await new Promise((ok,fail)=>{
       const timer=setTimeout(()=>fail(Error('broker startup timeout')),12000)
       broker.onerror=()=>{clearTimeout(timer);fail(Error('broker error'))}
       broker.onmessage=e=>{clearTimeout(timer);e.data===true?ok():fail(Error('broker unavailable'))}
       broker.postMessage({namespace,port:channel.port1},[channel.port1])
     })
     const commit=writer(channel.port2)
     globalThis.galwebCommit=(zone,key,bytes)=>{
       if(zone!==namespace)throw Error('namespace mismatch')
       commit(key,bytes)
     }
     ready()
     await new Promise(()=>{})
   }).catch(reject)
 })
}