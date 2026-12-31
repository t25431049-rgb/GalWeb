// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {admit} from './admit.mjs'
import {local,attributes,bytes as read} from '../files.mjs'
import {join} from 'node:path'
const hash=b=>createHash('sha256').update(b).digest('hex')
function shell(raw){
 let ix=-1
 return raw.toString().replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi,(t,s)=>{
 ix++
 if(ix===5)return '<script src="vlfs.js"></script>'
 if(ix===6)return t
 if(ix===7)return '<script>'+s.slice(0,s.indexOf('document.getElementById("space-create-btn")')).replace('new URLSearchParams(window.location.search)','new URLSearchParams()')+'</script><script src="mount.js"></script>'
 if(ix===9)return '<script src="index.js" async></script>'
 return ''
 }).replace(/<link\b[^>]*>/gi,'').replace(/href=https?:[^ >]+/g,'href="#"').replace('</head>','<style>#error-update-btn,#file-picker,#save-space-picker,#drop-zone{display:none!important}</style></head>')
}
export function prepare(input,dir){
 const project=admit(input),root=local(dir)
 const pin=JSON.parse(readFileSync(new URL('./pins.json',import.meta.url)))
 const fixed=Object.keys(pin).sort(),paths=fixed.map(p=>join(root,p));attributes(paths)
 const files=new Map()
 if(fixed.length!==Object.keys(pin).length)throw Error('incomplete runtime')
 for(const path of fixed){
 const bytes=read(join(root,path),32*1024*1024)
 if(hash(bytes)!==pin[path])throw Error('runtime mismatch '+path)
 if(path==='index.html')files.set('',shell(bytes))
 else if(path.startsWith('kag/data/'))files.set('vfs/'+path.slice(4),bytes)
 else if(!path.startsWith('kag/'))files.set(path,bytes)
 }
 for(const [name,text] of project.source)files.set('vfs/data/scenario/'+name,Buffer.from('\uFEFF'+text,'utf16le'))
 files.set('files.json',JSON.stringify([...files.keys()].filter(k=>k.startsWith('vfs/'))))
 attributes(paths)
 const key=hash(JSON.stringify([fixed.map(k=>[k,pin[k]]),project.id]))
 files.set('mount.js','const space='+JSON.stringify('gw65-'+key)+';(async()=>{if(!navigator.locks)throw Error("Web Locks unavailable");await navigator.locks.request(space,{ifAvailable:true},async lock=>{if(!lock)throw Error("本项目已在另一标签页打开，请先关闭旧标签页。");await assetsLoaded;const names=await(await fetch("files.json")).json();for(const n of names){VLFS.registerBlobFile(n.slice(3),await(await fetch(n)).blob())}await selectSpace(space);startGame();await new Promise(()=>{})})})().catch(e=>{document.body.textContent=e.message;document.body.style="color:white;background:black;padding:24px;display:block"})')
 return Object.freeze({key,layout:project.layout,count:project.source.size,start:()=>serve(files)})
}
async function serve(files){
 const port=47564
 const token='/'+randomBytes(20).toString('hex')+'/'
 let host
 const server=createServer((req,res)=>{
 const p=req.url.split('?')[0]
 const key=p.slice(token.length)
 res.setHeader('Cache-Control','no-store')
 if(req.headers.host!==host||!p.startsWith(token)||!files.has(key)||req.method!=='GET'||(req.headers.origin&&req.headers.origin!=='http://'+host)||req.headers['sec-fetch-site']==='cross-site'){res.writeHead(403);res.end();return}
 res.writeHead(200,{'Content-Type':key===''?'text/html; charset=utf-8':key.endsWith('.js')?'application/javascript':key.endsWith('.wasm')?'application/wasm':key.endsWith('.json')?'application/json':'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'self' 'unsafe-eval' 'unsafe-inline' blob:; worker-src 'self' blob:; connect-src 'self' blob:;img-src 'self' blob: data:; style-src 'self' 'unsafe-inline';font-src 'self' blob: data:;frame-ancestors 'none';form-action 'none';base-uri 'none';media-src 'none'"})
 res.end(files.get(key))
 })
 await new Promise((r,j)=>{server.once('error',j);server.listen(port,'127.0.0.1',r)})
 host='127.0.0.1:'+server.address().port
 return {url:'http://'+host+token,stop(){server.close();server.closeAllConnections()}}
}
