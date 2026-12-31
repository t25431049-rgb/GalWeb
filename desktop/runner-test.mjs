// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict'
import {bridge,provider,project} from './runner.mjs'
import {request,createServer} from 'node:http'
import {randomBytes,createHmac} from 'node:crypto'
function send(s,body,extra={},method='POST',path='/state'){
 return new Promise((ok,no)=>{
  const req=request({host:'127.0.0.1',port:s.port,path,method,agent:false,headers:{
   Origin:'http://127.0.0.1:'+s.port,'Content-Type':'application/json','X-Session':s.token??'',...extra
  }},r=>{
   let content=''
   r.setEncoding('utf8');r.on('data',b=>content+=b)
   r.on('end',()=>ok({status:r.statusCode,cache:r.headers['cache-control'],content}))
  })
  req.on('error',no);req.end(body?JSON.stringify(body):undefined)
 })
}
// A deliberately incompatible provider. Only the probe should reach it.
async function unsupported(){
 const key=randomBytes(32)
 const server=createServer(async(req,res)=>{
  let data=''
  for await(const b of req)data+=b
  const q=JSON.parse(data)
  assert.equal(q.op,'probe')
  assert.deepEqual(Object.keys(q).sort(),['nonce','op'])
  const result=JSON.stringify({version:1,capabilities:['state']})
  const proof=createHmac('sha256',key).update('R'+q.nonce+result).digest('hex')
  res.end(JSON.stringify({result,proof}))
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 try{
  await assert.rejects(bridge(a,'GW1-'+server.address().port+'-'+key.toString('hex')),/读档能力/)
 }finally{server.close();server.closeAllConnections()}
}
const a=project('core/demo/renpy'),b=project('core/demo/kag')
const services=[]
const own=s=>{services.push(s);return s}
try{
 await unsupported()
 const ext=own(await provider(a)),local=own(await bridge(a)),peer=own(await bridge(a,ext.code)),other=own(await bridge(b))
 const v=async(s,q)=>{const r=await send(s,q);assert.equal(r.status,200);assert.equal(r.cache,'no-store');return JSON.parse(r.content)}
 for(const inputs of [[],[null],[null,null],[null,null,0],[null,null,1]]){
  assert.deepEqual(await v(local,{inputs}),await v(peer,{inputs}))
 }
 const opt=await v(peer,{inputs:[null,null]})
 assert.equal(opt.options.length,2)
 assert.deepEqual(await v(local,{load:opt.save}),opt)
 assert.equal((await send(other,{load:opt.save})).status,400)
 assert.equal((await send(local,{load:{...opt.save,at:'wrong'}})).status,400)
 assert.equal((await send(peer,{inputs:[12]})).status,400)
 assert.equal((await send(peer,{inputs:[]},{Origin:'https://invalid.example'})).status,403)
 assert.equal((await send(peer,{inputs:[]},{Host:'invalid.example'})).status,403)
 assert.equal((await send(peer,{inputs:[]},{'X-Session':other.token})).status,403)
 assert.equal((await send(peer,null,{},'GET','/project.json')).status,403)
 assert.equal((await send(ext,{}, {},'POST','/galweb/v1')).status,403)
 await assert.rejects(bridge(b,ext.code),/不匹配/)
 await assert.rejects(bridge(a,'https://invalid.example'),/格式/)
 await assert.rejects(bridge(a,ext.code.slice(0,-1)+(ext.code.endsWith('a')?'b':'a')),/连接失败/)
 ext.stop()
 assert.equal((await send(peer,{inputs:[]})).status,400)
 assert.equal((await v(local,{inputs:[]})).kind,'say')
 peer.stop()
 await assert.rejects(send(peer,{inputs:[]}))
 console.log('GW1 local/paired states, saves, boundaries and shutdown passed')
}finally{for(const s of services)s.stop()}