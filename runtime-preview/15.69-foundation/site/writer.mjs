// SPDX-License-Identifier: GPL-3.0-only
// Worker-only synchronous result boundary for the player's ClientStorage.
export function writer(port){
 let poisoned=false
 return (name,src)=>{
   if(poisoned||!(self instanceof DedicatedWorkerGlobalScope)||!self.crossOriginIsolated||
      !(src instanceof Uint8Array)||src.byteLength>4194304)throw Error('writer unavailable')
   const bytes=Uint8Array.from(src)
   const receipt=new SharedArrayBuffer(4), state=new Int32Array(receipt)
   port.postMessage({receipt,name,bytes},[bytes.buffer])
   const deadline=performance.now()+12000
   while(true){
     const s=Atomics.load(state,0)
     if(s===2)return
     if(s<0)throw Error('commit rejected')
     const remain=deadline-performance.now()
     if(remain<=0){poisoned=true;throw Error('commit unknown; reopen')}
     Atomics.wait(state,0,s,remain)
   }
 }
}