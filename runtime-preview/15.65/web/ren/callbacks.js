// SPDX-License-Identifier: GPL-3.0-only
'use strict'
let request=null
window.gwPoll=()=>{
 const q=request
 request=null
 return JSON.stringify(q)
}
window.gwReceive=s=>{
 parent.postMessage({gw:JSON.parse(s)},location.origin)
 return 'ok'
}
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===parent&&e.data?.gw)request=e.data.gw
})