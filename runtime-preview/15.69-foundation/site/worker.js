// SPDX-License-Identifier: GPL-3.0-only
// Authored fixture only. No WASM or external game files.
import {identity} from './identity.mjs'
import {qlieWorker} from './qlie-worker.mjs'
import {loadFiles} from './storage.js'
const script='A lantern waits at the crossing. Choose the blue or amber signal.'
const states={start:script,blue:'The blue signal leads you safely home.',amber:'The amber signal reveals a second path.'}
const project=JSON.stringify({clients:[{adapter:'qlie',config:{script:'startup.s'},game:'originalFixture',name:'main'}]})
let current='start',namespace='',ready=false,busy=false
const show=status=>postMessage({type:'state',state:current,text:states[current],status})
function err(){postMessage({type:'error',message:'Fixture operation unavailable or storage lock already held.'})}
async function boot(){
 if(ready||namespace)throw Error('duplicate')
 const build=(await (await fetch('/build.json',{redirect:'error'})).json()).build
 const selected=[new File([script],'fixture.txt',{lastModified:1})]
 const layout={files:[['fixture.txt',selected[0].size,1]]},install='0'.repeat(64)
 const saveKey=await identity({build,install,layout,selected,project})
 await qlieWorker({project,saveKey,scripts:[]},false)
 namespace=saveKey+'/qlie/originalFixture/main';ready=true;show('Ready')
}
async function load(){
 const rows=new Map(await loadFiles(namespace)),b=rows.get('save/fixture.json')
 if(!b){show('No save yet');return}
 const v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))
 if(!v||Object.keys(v).join(',')!=='version,state'||v.version!==1||!Object.hasOwn(states,v.state))throw Error('save shape')
 current=v.state;show('Restored')
}
onmessage=async({data:m})=>{
 if(busy){err();return}busy=true
 try{
 if(m.type==='boot')await boot()
 else if(!ready)throw Error('not ready')
 else if(m.type==='blue'||m.type==='amber'){current=m.type;show('Choice applied')}
 else if(m.type==='save'){galwebCommit(namespace,'save/fixture.json',new TextEncoder().encode(JSON.stringify({version:1,state:current})));show('Saved')}
 else if(m.type==='load')await load()
 else throw Error('unknown')
 }catch{err()}finally{busy=false}
}

