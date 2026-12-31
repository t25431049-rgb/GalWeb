// SPDX-License-Identifier: GPL-3.0-only
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {attributes,bytes,ensure} from './files.mjs'
import {pins} from './pinned.mjs'
export function snapshot(){
 const files=new Map()
 const paths=pins.map(([route,file])=>fileURLToPath(new URL(file,import.meta.url)))
 attributes(paths)
 for(let i=0;i<pins.length;i++){
  const [route,,hash,mime]=pins[i],data=bytes(paths[i],1048576)
  ensure(createHash('sha256').update(data).digest('hex')===hash,'Public fixture component hash mismatch')
  ensure(!files.has(route)&&route.startsWith('/')&&!route.includes('..'))
  files.set(route,{data,mime})
 }
 return {serve(route,res){const entry=files.get(route==='/'?'/index.html':route);if(!entry){res.writeHead(403);return res.end()}
 res.writeHead(200,{'Content-Type':entry.mime,'Content-Length':entry.data.length});res.end(entry.data)}}
}

