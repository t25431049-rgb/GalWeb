import {checked,attributes} from '../files.mjs'
// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
// Read-only XP3 scripts. Standard single directory or empty continuation prefix.
// First validate the complete directory. Never execute or extract a member.
import {inflateSync} from 'node:zlib'
import {openSync,closeSync,fstatSync,readSync,lstatSync} from 'node:fs'
function guard(v,msg,diagnostic){if(!v)throw Object.assign(Error('XP3 · '+msg),{diagnostic})}
const u16=new TextDecoder('utf-16le',{fatal:true})
const u8=new TextDecoder('utf-8',{fatal:true})
const MB=1024*1024
function adler32(bytes){
 let a=1,b=0
 for(const c of bytes){a=(a+c)%65521;b=(b+a)%65521}
 return (b*65536+a)>>>0
}
function integer(bytes,at){
 guard(at>=0&&at+8<=bytes.length,'长度字段不完整')
 const n=Number(bytes.readBigUInt64LE(at))
 guard(Number.isSafeInteger(n),'长度超限')
 return n
}
function* chunks(bytes,limit){
 let at=0,count=0
 while(at<bytes.length){
  const label=bytes.toString('latin1',at,at+4),n=integer(bytes,at+4)
  at+=12
  guard(++count<=limit&&n<=bytes.length-at,'索引边界或数量')
  yield [label,bytes.subarray(at,at+n)]
  at+=n
 }
}
function data(b,size,how){
 if(how===0){guard(b.length===size,'存储段长度错误');return b}
 guard(how===1&&size>0,'未知压缩类型')
 let result
 try{result=inflateSync(b,{info:true,maxOutputLength:size})}catch{throw Error('XP3 · Zlib 内容无效')}
 guard(result.engine.bytesWritten===b.length&&result.buffer.length===size,'解压长度不符')
 return result.buffer
}
function directory(read,len){
 const head=read(0,19)
 guard(head.subarray(0,11).toString('hex')==='5850330d0a200a1a8b6701','非标准文件头')
 let offset=integer(head,11),lowest=19
 guard(offset>=19&&offset<len-8,'索引偏移无效')
 // A forward link after a zero-byte, uncompressed index, not a segment.
 // Keep the header, version and link outside all allowed payload ranges.
 if(read(offset,1)[0]===0x80){
  guard(offset===23&&read(19,4).readUInt32LE()===1,'未识别的续索引版本')
  const link=read(offset+1,16)
  guard(integer(link,0)===0,'不支持含目录项的续索引')
  lowest=offset+17
  offset=integer(link,8)
  guard(offset>=lowest&&offset<len-8,'续索引指针无效')
 }
 const idx=read(offset,9),kind=idx[0],n=integer(idx,1)
 guard(kind===0||kind===1,'不支持多索引或扩展头')
 const m=kind===1?integer(read(offset+9,8),0):n,first=offset+(kind?17:9)
 guard(n>0&&m>0&&n<=4*MB&&m<=4*MB&&first+n===len,'索引大小或尾部不符')
 const all=data(read(first,n),m,kind),files=[],names=new Set(),intervals=[]
 let budget=16*MB,compressed=20*MB,segments=0
 for(const [tag,body] of chunks(all,8192)){
  guard(tag==='File','未知目录项')
  const fields=new Map()
  for(const [key,b]of chunks(body,3)){
   guard(['info','segm','adlr'].includes(key)&&!fields.has(key),'未知或重复索引字段')
   fields.set(key,b)
  }
  const h=fields.get('info'),parts=fields.get('segm'),sum=fields.get('adlr')
  guard(h?.length>=24&&sum?.length===4&&parts?.length&&parts.length%28===0,'缺失文件属性或校验码')
  guard(h.readUInt32LE(0)===0,'受保护或未知属性，停止读取','blocked-flags')
  const actual=integer(h,4),packed=integer(h,12),chars=h.readUInt16LE(20)
  guard(chars<=180&&22+chars*2===h.length,'名称长度不符')
  const key=u16.decode(h.subarray(22)).replaceAll('\\','/').normalize('NFC')
  guard(key.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!/[. ]$|[:*?"<>|\x00-\x1f\uFEFF]/.test(s))&&!names.has(key.toLowerCase()),'不安全路径或重复项')
  names.add(key.toLowerCase())
  const spans=[]
  let total=0,stored=0
  for(let at=0;at<parts.length;at+=28){
   const method=parts.readUInt32LE(at),start=integer(parts,at+4),bytes=integer(parts,at+12),encoded=integer(parts,at+20)
   guard(++segments<=16384&&method<=1&&start>=lowest&&start<=offset&&encoded<=offset-start&&(method||bytes===encoded),'分段范围错误')
   if(encoded)intervals.push([start,start+encoded,method,bytes])
   spans.push({method,start,bytes,encoded});total+=bytes;stored+=encoded
   guard(Number.isSafeInteger(total)&&Number.isSafeInteger(stored),'分段长度超限')
  }
  guard(total===actual&&stored===packed,'分段总长不符')
  guard(key.toLowerCase().endsWith(".ks"),"KS only")
  guard(/^(?:(?:data\/)?scenario\/)?[a-zA-Z0-9_-]+\.ks$/i.test(key),'仅支持标准目录下的静态剧本')
  guard(files.length<32&&actual>0&&actual<=2*MB&&(budget-=actual)>=0&&(compressed-=packed)>=0,'超过脚本数量或大小限制')
  files.push({key,spans,checksum:sum.readUInt32LE(0)})
 }
 intervals.sort((a,b)=>a[0]-b[0])
 for(let i=1;i<intervals.length;i++){
  const a=intervals[i-1],b=intervals[i]
  guard(a[1]<=b[0]||a.every((v,k)=>v===b[k]),'分段部分重叠或解码参数冲突')
 }
 guard(files.length,'未发现明文 .ks 剧本')
 return files
}
export function loadXp3(path){
 attributes([path]);return checked(path,2**32,(fd,size)=>{
  function read(at,n){
   guard(at>=0&&n>=0&&n<=20*MB&&at<=size-n,'读取超限')
   const b=Buffer.alloc(n)
   guard(readSync(fd,b,0,n,at)===n,'读取中断');return b
  }
  const list=directory(read,size),source=new Map()
  for(const {key,spans,checksum} of list){
   const bytes=Buffer.concat(spans.map(p=>data(read(p.start,p.encoded),p.bytes,p.method)))
   guard(adler32(bytes)===checksum,'脚本校验失败','checksum')
   let text
   try{text=(bytes[0]===255&&bytes[1]===254?u16:u8).decode(bytes)}catch{throw Error('XP3 · 脚本必须为 UTF-8 或带 BOM 的 UTF-16LE')}
   guard(!text.includes('\0'),'非明文脚本')
   source.set(key,text)
  }
  attributes([path])
  return source
 })
}
