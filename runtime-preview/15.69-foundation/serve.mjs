// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import {snapshot} from './static.mjs'
import {ensure} from './files.mjs'
export async function launch(port=31979){
 ensure(Number.isInteger(port)&&port>=1024&&port<=65535,'Invalid local port')
 const assets=snapshot(),origin='http://127.0.0.1:'+port
 const server=createServer((req,res)=>{
  const h=req.headers
  if(req.method!=='GET'||h.host!=='127.0.0.1:'+port||(h.origin&&h.origin!==origin)||!['same-origin','none'].includes(h['sec-fetch-site'])){res.writeHead(403);return res.end()}
  for(const [k,v] of Object.entries({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none';script-src 'self';worker-src 'self';style-src 'self';connect-src 'self';frame-ancestors 'none';base-uri 'none';form-action 'none'"}))res.setHeader(k,v)
  assets.serve(req.url,res)
 })
 await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok))
 return {url:origin+'/',close:()=>new Promise(r=>server.close(r))}
}

