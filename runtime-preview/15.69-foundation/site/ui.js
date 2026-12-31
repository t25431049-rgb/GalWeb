// SPDX-License-Identifier: GPL-3.0-only
const $=s=>document.getElementById(s)
let busy=true
const status=s=>$('status').textContent=s
const worker=new Worker('/worker.js',{type:'module'})
function setEnabled(){for(const k of ['blue','amber','save','load'])$(k).disabled=busy}
worker.onmessage=({data:m})=>{
 if(m.type==='state'){$('message').textContent=m.text;document.body.dataset.state=m.state;status(m.status);busy=false;setEnabled()}
 if(m.type==='error'){status(m.message);busy=true;setEnabled()}
}
worker.onerror=()=>status('Worker unavailable')
for(const k of ['blue','amber','save','load'])$(k).onclick=()=>{if(busy)return;busy=true;setEnabled();worker.postMessage({type:k})}
window.addEventListener('pagehide',()=>worker.terminate())
if(!crossOriginIsolated)status('Cross-origin isolation required')
else worker.postMessage({type:'boot'})

