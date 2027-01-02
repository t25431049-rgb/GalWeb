// SPDX-License-Identifier: GPL-3.0-only
import {createServer} from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import {join,extname} from 'node:path'
import {existsSync} from 'node:fs'
import {attributes,bytes,ensure} from '../files.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
export function snapshot(kit){
 const age=join(import.meta.dirname), dir=join(kit,'age-wasm')
 ensure(existsSync(dir),'请选择包含 age-wasm 的组件父目录。此模块使用 GalWeb 0.3.5 单独构建的 OpenMaidEngine 组件，详见 center/README.md。')
 const p=join(age,'pins.json')
 attributes([p,dir])
 const raw=bytes(p,64000)
 ensure(sha(raw)==='3215978ee67e5167af8fb7d3a5ea2820e540c43e91463bb7bbf8a5a8cd2fcfdf','AGE 组件清单版本不符')
 const pins=Object.entries(JSON.parse(raw))
 ensure(pins.length===180&&pins.every(([n,[size,h]])=>/^[\w.-]+\.(wasm|js|dat)$/.test(n)&&!n.includes('..')&&size>=1&&size<8388608&&/^[0-9a-f]{64}$/.test(h)),'组件清单无效')
 const shell=['index.html','reader.mjs','screen.css','harbor.json']
 const paths=[...pins.map(([n])=>join(dir,n)),...shell.map(n=>join(age,n))]
 attributes(paths)
 const items=new Map()
 for(const [n,[size,h]] of pins){
  const data=bytes(join(dir,n),size+1)
  ensure(data.length===size&&sha(data)===h,'AGE 组件摘要不匹配，请重新选择受信构建')
  items.set('_framework/'+n,data)
 }
 const bind=createHash('sha256').update(raw)
 for(const n of shell){
  const data=bytes(join(age,n),131072)
  items.set(n==='index.html'?'':n,data)
  if(n!=='harbor.json')bind.update(n).update(sha(data))
 }
 const version=bind.digest('hex')
 items.set('revision',Buffer.from(version))
 return {items,version}
}
export async function serveAge(kit){
 const {items,version}=snapshot(kit)
 const base='/'+randomBytes(24).toString('hex')+'/',host='127.0.0.1:47666',origin='http://'+host
 const mime={'.wasm':'application/wasm','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json'}
 const srv=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  if(req.method!=='GET'||req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||!req.url.startsWith(base)||(req.headers['sec-fetch-site']==='cross-site'||(req.headers['sec-fetch-site']==='same-site'&&req.url!==base))){res.writeHead(403);res.end();return}
  const n=req.url.slice(base.length)
  if(!items.has(n)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',n===''?'text/html;charset=utf-8':mime[extname(n)]||'application/octet-stream')
  res.end(items.get(n))
 })
 await new Promise((resolve,reject)=>{srv.once('error',reject);srv.listen(47666,'127.0.0.1',resolve)})
 return {url:origin+base,version,stop(){srv.close();srv.closeAllConnections()}}
}