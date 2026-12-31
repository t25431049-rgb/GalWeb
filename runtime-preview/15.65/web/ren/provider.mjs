// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
const host='127.0.0.1', hex=()=>randomBytes(32).toString('hex'), max=320000
const mac=(key,s)=>createHmac('sha256',Buffer.from(key,'hex')).update(s).digest('hex')
const equal=(a,b)=>typeof a==='string'&&/^[a-f0-9]{64}$/.test(a)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const bad=s=>{throw Error(s)}
async function read(stream,limit){
 let size=0;const chunks=[]
 for await(const b of stream){
  if((size+=b.length)>limit)bad('数据量超过限制。')
  chunks.push(b)
 }
 return Buffer.concat(chunks).toString('utf8')
}
async function listen(route){
 const srv=createServer({maxHeaderSize:8192,requestTimeout:6000,headersTimeout:5000},async(req,res)=>{
  const origin='http://'+host+':'+srv.address()?.port
  const reply=(status,body='',type='application/json')=>{
   if(res.headersSent||res.destroyed)return
   res.writeHead(status,{'Content-Type':type+';charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
    'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"})
   res.end(body)
  }
  try{
   if(req.headers.host!==origin.slice(7)||(req.headers.origin&&req.headers.origin!==origin))return reply(403)
   if(req.method==='POST'&&req.headers['content-type']!=='application/json')return reply(415)
   await route(req,reply,origin)
  }catch{reply(400)}
 })
 srv.maxConnections=12
 srv.setTimeout(8000,s=>s.destroy())
 await new Promise((ok,no)=>{srv.once('error',no);srv.listen(0,host,ok)})
 return {port:srv.address().port,stop(){srv.close();srv.closeAllConnections()}}
}
// A provider never receives a file name or a browser token.
export async function provider(external){
 const key=hex()
 const srv=await listen(async(req,reply)=>{
  if(req.method!=='POST'||req.url!=='/galweb/v1'||req.headers.origin)return reply(403)
  const body=await read(req,max)
  if(!equal(req.headers['x-galweb'],mac(key,'Q'+body)))return reply(403)
  const data=JSON.parse(body)
  if(typeof data.nonce!=='string'||!/^[a-f0-9]{64}$/.test(data.nonce))return reply(400)
  const result=JSON.stringify(await external(data))
  reply(200,JSON.stringify({result,proof:mac(key,'R'+data.nonce+result)}))
 })
 return {...srv,code:'GW1-'+srv.port+'-'+key}
}
