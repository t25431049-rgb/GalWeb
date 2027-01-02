// SPDX-License-Identifier: GPL-3.0-only
window.gameZipURL='game.zip'
;(()=>{
 const ns='gw035/@ID@'
 const mark=text=>{
  const box=document.getElementById('gw-status')
  if(box)box.textContent=text
 }
 window.mountProject=()=>{
  const db=IDBFS.getDB
  IDBFS.getDB=(name,cb)=>db.call(IDBFS,ns+name,cb)
 }
 let pending=false,again=false
 window.flushSlot=()=>{
  mark('Saving…')
  if(pending){again=true;return 'busy'}
  pending=true
  const run=()=>{
   if(FS.syncFSRequests>0)return setTimeout(run,75)
   FS.syncfs(false,e=>{
    pending=false
    if(again){again=false;window.flushSlot();return}
    mark(e?'Save sync failed':'Synced')
   })
  }
  setTimeout(run,100)
  return 'ok'
 }
 window.launchStory=()=>{
  if(!navigator.locks)return mark('Web Locks required')
  navigator.locks.request(ns,{ifAvailable:true},async lock=>{
   if(!lock){mark('Already open · 该故事已打开');return}
   const js=document.createElement('script')
   js.src='renpy.js';js.onerror=()=>mark('Runtime unavailable')
   document.head.append(js)
   await new Promise(()=>{})
  }).catch(()=>mark('Storage lock unavailable'))
 }
})()
