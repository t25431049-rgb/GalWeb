// SPDX-License-Identifier: GPL-3.0-only
// SteamKit2 framing, publicly documented ContentManifestPayload / Metadata.
// No interpretation of filenames, chunk tables, signatures or encrypted data.
const requireThat=(b)=>{if(!b)throw Error('清单格式或大小不符合预期，停止核对。')}
function varint(buf,p){
 let n=0n
 for(let i=0;i<10;i++){
  requireThat(p.off<buf.length)
  const u=buf[p.off++]
  if(i===9) requireThat(u<2)
  n|=BigInt(u&127)<<BigInt(i*7)
  if(u<128)return n
 }
 throw Error('无效清单')
}
function* fields(b){
 const p={off:0}
 while(p.off<b.length){
  const tag=Number(varint(b,p));requireThat(tag>=8&&tag<=0xffffffff)
  const id=Math.floor(tag/8), wire=tag&7
  if(wire===0){yield [id,varint(b,p)];continue}
  requireThat([1,2,5].includes(wire))
  const len=wire===2?Number(varint(b,p)):wire===1?8:4
  requireThat(len<=b.length-p.off)
  const data=b.subarray(p.off,p.off+len);p.off+=len
  if(wire===2)yield [id,data]
 }
}
function readFields(b,ids){
 const obj={}
 for(const [id,v] of fields(b)){
  if(!ids.includes(id))continue
  requireThat(!Object.hasOwn(obj,id))
  obj[id]=v
 }
 return obj
}
export function depot(b,id,gid,bytes){
 requireThat(b.length<32*1024*1024)
 let pos=0
 function section(tag){
  requireThat(pos+8<=b.length&&b.readUInt32LE(pos)===tag)
  const n=b.readUInt32LE(pos+4);pos+=8;requireThat(n<=b.length-pos)
  const data=b.subarray(pos,pos+n);pos+=n;return data
 }
 const payload=section(0x71f617d0),meta=readFields(section(0x1f4812be),[1,2,4,5])
 const signedSectionPresent=section(0x1b81b817).length>0
 requireThat(pos+4===b.length&&b.readUInt32LE(pos)===0x32c415ab)
 requireThat(meta[1]===BigInt(id)&&meta[2]===BigInt(gid)&&meta[5]===BigInt(bytes))
 const sizes=new Map()
 let count=0,total=0n
 for(const [i,raw] of fields(payload)){
  if(i!==1)continue
  requireThat(Buffer.isBuffer(raw))
  const row=readFields(raw,[2,3])
  const flags=row[3]??0n, size=row[2]??0n
  requireThat(typeof flags==='bigint'&&typeof size==='bigint')
  if(flags&64n)continue
  requireThat(++count<=100000)
  total+=size
  sizes.set(size,(sizes.get(size)||0)+1)
 }
 requireThat(total===meta[5]&&count>0)
 return {sizes,count,total,signedSectionPresent,authenticated:false}
}
