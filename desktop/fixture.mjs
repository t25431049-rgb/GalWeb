// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
// Fixed synthetic archive for testing. The only stories come from our demos.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const concat=(...values)=>Buffer.concat(values)
function word(n,k=4){const b=Buffer.alloc(k);b.writeUIntLE(n,0,Math.min(k,6));return b}
const chunk=(key,b)=>concat(Buffer.from(key),word(b.length,8),b)
function checksum(bytes){
 let lo=1,hi=0
 for(let i=0;i<bytes.length;i++){lo+=bytes[i];hi+=lo}
 return hi%65521*65536+lo%65521
}
export function fixture(opt={}){
 const rows=[],segments=[]
 let at=19
 for(const f of ['first.ks','relay.ks']){
  const second=f==='relay.ks'
  const name=second&&opt.path?opt.path:'scenario/'+f
  const raw=readFileSync(new URL('core/demo/kag/scenario/'+f,import.meta.url),'utf8')
  const original=Buffer.from(second?'\ufeff'+raw:raw,second?'utf16le':'utf8')
  const half=Math.floor(original.length/2),parts=[original.subarray(0,half),original.subarray(half)]
  const table=[]
  let stored=0
  for(const [index,segment] of parts.entries()){
   const encoded=index?deflateSync(segment):segment
   table.push(concat(word(index),word(opt.overlap&&second?19:at,8),word(segment.length,8),word(encoded.length,8)))
   at+=encoded.length;stored+=encoded.length;segments.push(encoded)
  }
  const info=concat(word(opt.protected&&second?0x80000000:0),word(original.length,8),word(stored,8),word(name.length,2),Buffer.from(name,'utf16le'))
  rows.push(chunk('File',concat(chunk('info',info),chunk('segm',concat(...table)),chunk('adlr',word(opt.wrongSum&&second?0:checksum(original))))))
 }
 const idx=concat(...rows),encoded=opt.plain?idx:deflateSync(idx)
 const header=concat(Buffer.from('XP3\r\n \n\x1a\x8bg\x01','latin1'),word(at,8))
 return concat(header,...segments,word(opt.plain?0:1,1),word(encoded.length,8),opt.plain?Buffer.alloc(0):word(idx.length,8),encoded)
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(!process.argv[2])throw Error('Specify an empty demo directory')
 const dest=resolve(process.argv[2])
 mkdirSync(dest)
 writeFileSync(join(dest,'scenario.xp3'),fixture(),{flag:'wx'})
}
