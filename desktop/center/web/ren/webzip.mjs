// SPDX-License-Identifier: GPL-3.0-only
import {crc32,deflateRawSync} from 'node:zlib'
// Ordinary non-ZIP64 in-memory packages only. Every member name is generated or trusted.
export function zip(rows){
 let local=[],index=[],off=0,used=new Set()
 for(let [name,data]of rows){
  if(!/^[^\\:]+$/.test(name)||name.startsWith('/')||name.split('/').includes('..')||used.has(name))throw Error('非法或重复条目')
  used.add(name)
  data=Buffer.from(data)
  const path=Buffer.from(name),compressed=/\.(png|jpg|webp|jpeg)$/i.test(name)?data:deflateRawSync(data,{level:3})
  const l=Buffer.alloc(30),c=Buffer.alloc(46)
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(0x800,6);l.writeUInt16LE(compressed===data?0:8,8);l.writeUInt16LE(0x5021,12)
  l.writeUInt32LE(crc32(data),14);l.writeUInt32LE(compressed.length,18);l.writeUInt32LE(data.length,22);l.writeUInt16LE(path.length,26)
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);l.copy(c,6,4,30);c.writeUInt32LE(off,42)
  off+=30+path.length+compressed.length;local.push(l,path,compressed);index.push(c,path)
 }
 const tail=Buffer.alloc(22),catalog=Buffer.concat(index)
 tail.writeUInt32LE(0x06054b50);tail.writeUInt16LE(rows.length,8);tail.writeUInt16LE(rows.length,10);tail.writeUInt32LE(catalog.length,12);tail.writeUInt32LE(off,16)
 return Buffer.concat([...local,catalog,tail])
}
export function extend(engine,extra){
 const pos=engine.length-22, start=engine.readUInt32LE(pos+16), N=engine.readUInt16LE(pos+10)
 if(engine.readUInt32LE(pos)!==0x06054b50)throw Error('SDK 文件清单校验失败')
 const bundle=zip(extra),e=bundle.length-22,off=bundle.readUInt32LE(e+16)
 const index=bundle.subarray(off,e)
 for(let k=0;k<index.length;){
  if(index.readUInt32LE(k)!==0x02014b50)throw Error('数据目录错误')
  index.writeUInt32LE(index.readUInt32LE(k+42)+start,k+42);k+=46+index.readUInt16LE(k+28)+index.readUInt16LE(k+30)+index.readUInt16LE(k+32)
 }
 const footer=Buffer.from(engine.subarray(pos))
 footer.writeUInt16LE(N+extra.length,8);footer.writeUInt16LE(N+extra.length,10)
 footer.writeUInt32LE(pos-start+index.length,12);footer.writeUInt32LE(start+off,16)
 return Buffer.concat([engine.subarray(0,start),bundle.subarray(0,off),engine.subarray(start,pos),index,footer])
}