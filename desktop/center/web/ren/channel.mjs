// SPDX-License-Identifier: GPL-3.0-only
import {randomBytes} from 'node:crypto'
import {provider} from './provider.mjs'
import {validate,matches} from './guard.mjs'
import {makeSession} from '../core/src/player.mjs'
const error=()=>{throw Error('session unavailable')}
export function channel({story,hash}){
 let owner='',peer,waiting,job,live=true,connecting=false,lastSeen=0
 const invalidate=()=>{
  peer?.stop();peer=null;owner=''
  waiting?.({});job?.fail()
 }
 function dispatch(){
  if(waiting&&job&&!job.sent){
   job.sent=true
   waiting({id:job.id,inputs:job.inputs})
  }
 }
 function query(inputs){
  if(!live||!owner||job||Date.now()-lastSeen>12000||!Array.isArray(inputs)||inputs.length>128||
    inputs.some(n=>n!==null&&(!Number.isInteger(n)||n<0||n>31)))error()
  return new Promise((ok,no)=>{
   const id=randomBytes(16).toString('hex')
   const timer=setTimeout(()=>{if(job?.id===id)invalidate()},2850)
   job={id,inputs,fail(){clearTimeout(timer);job=null;no(Error('stopped'))},
    done(v){clearTimeout(timer);job=null;ok(v)}}
   dispatch()
  })
 }
 async function call(name,key,data){
  if(!live)error()
  if(name==='claim'&&data.version==="Ren'Py 8.5.3.26051504"){
   invalidate();owner=randomBytes(32).toString('hex');lastSeen=Date.now()
   return {key:owner}
  }
  if(!owner||key!==owner)error()
  if(name==='next'){
   if(waiting)error()
   lastSeen=Date.now()
   return new Promise(ok=>{
    const t=setTimeout(()=>waiting?.({}),3000)
    waiting=v=>{clearTimeout(t);waiting=null;ok(v)}
    dispatch()
   })
  }
  if(name==='result'&&job&&data.id===job.id){
   try{job.done(validate(data.state,story))}catch{job?.fail()}
   return {}
  }
  if(name==='state'){
   const load=Object.hasOwn(data,'load')
   let ref
   if(load&&data.load?.digest!==hash)return null
   if(load){try{ref=makeSession(story,data.load)}catch{return null}}
   const inputs=load?data.load.inputs:data.inputs
   const v=await query(inputs)
   const {kind,at,speaker,text,options,background}=v
   const displayed={title:story.title,kind,speaker,text,options,art:background===null?null:story.media[background],
    save:{digest:hash,engine:story.engine,format:1,id:story.id,revision:story.revision,inputs,at}}
   if(ref&&!matches(story,ref,displayed))return null
   return displayed
  }
  if(name==='pair'&&typeof data.enable==='boolean'&&!connecting){
   peer?.stop();peer=null
   if(!data.enable)return {}
   connecting=true
   try{
    const service=await provider(async req=>{
     if(!live||owner!==key||Date.now()-lastSeen>12000)error()
     if(req.op==='probe')return {version:1,engine:story.engine,hash,runnerId:'renpy-8.5.3-browser',capabilities:['state','replay']}
     if(req.op!=='state'||req.hash!==hash)error()
     return query(req.inputs)
    })
    if(!live||owner!==key){service.stop();error()}
    peer=service;return {code:peer.code}
   }finally{connecting=false}
  }
  error()
 }
 const reap=setInterval(()=>{if(owner&&Date.now()-lastSeen>12000)invalidate()},3000)
 return {call,stop(){live=false;clearInterval(reap);invalidate()}}
}