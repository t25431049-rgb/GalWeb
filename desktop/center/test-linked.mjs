// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict'
import {fixture} from './kag/fixture.mjs'
import {sample} from './kag/samples.mjs'
import {loadXp3} from './kag/xp3.mjs'
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
const temp=mkdtempSync(join(tmpdir(),'GalWebXP3-')),path=join(temp,'data.xp3')
const files=sample('Tide Station','West quay','East quay')
const result={accepted:[],denied:[]}
function test(name,b,err){
 writeFileSync(path,b,{flag:'wx'})
 try{
  if(err){
   assert.throws(()=>loadXp3(path),err)
   result.denied.push(name)
  }else{
   const v=loadXp3(path);assert.equal(v.size,2)
   if(name==='exact-shared')assert.equal(v.get('scenario/first.ks'),v.get('scenario/relay.ks'))
   else for (const [key,text] of Object.entries(files))assert.equal(text,v.get('scenario/'+key))
   result.accepted.push(name)
  }
 }finally{unlinkSync(path)}
}
try{
 const f=o=>fixture({files,continuation:true,...o})
 test('legacy',f({continuation:false}))
 test('linked-packed',f())
 test('linked-uncompressed',f({plain:true}))
 test('protected',f({protected:true}),/受保护/)
 test('checksum',f({wrongSum:true}),/校验失败/)
 test('parent-path',f({path:'../relay.ks'}),/不安全/)
 const edit=(i,v)=>{const b=f();b[i]=v;return b}
 test('unsupported-version',edit(19,2),/版本/)
 test('unsupported-flags',edit(23,130),/不支持/)
 test('not-empty',edit(24,1),/含目录项/)
 test('loop',edit(32,23).fill(0,33,40),/指针/)
 test('tail',Buffer.concat([f(),Buffer.from([1])]),/尾部/)
 const raw=f({plain:true}),i=Number(raw.readBigUInt64LE(32))+9
 const h=raw.indexOf('segm',i)+12,k=raw.indexOf('segm',h)+12
 const copy=Buffer.from(raw);copy.writeBigUInt64LE(27n,h+4)
 test('redirect-as-payload',copy,/分段范围/)
 const overlap=Buffer.from(raw);overlap.writeBigUInt64LE(41n,k+4)
 test('partial-overlap',overlap,/重叠/)
 const shared=Buffer.from(raw)
 shared.set(raw.subarray(h,h+56),k)
 const a=raw.indexOf('info',i)+16,b=raw.indexOf('info',a)+16
 shared.set(raw.subarray(a,a+16),b)
 test('reused-wrong-checksum',shared,/校验失败/)
 shared.set(raw.subarray(raw.indexOf('adlr',h)+12,raw.indexOf('adlr',h)+16),raw.indexOf('adlr',k)+12)
 test('exact-shared',shared)
 const corrupt=Buffer.from(shared)
 corrupt[k+28+12]++;corrupt[b]++
 test('conflicting-length',corrupt,/解码参数冲突/)
 console.log(JSON.stringify({linkedAccepted:result.accepted.length,linkedRefused:result.denied.length}))
}finally{rmdirSync(temp)}
