// SPDX-License-Identifier: GPL-3.0-only
import {gate} from './gate.mjs'
import {rpg} from './worker.mjs'
import {fixture as event} from './rpg/fixture.mjs'
import {fixture} from './kag/fixture.mjs'
import {sample} from './kag/samples.mjs'
import {local,same} from './files.mjs'
import {admit,validate} from './kag/admit.mjs'
import {createHash} from 'node:crypto'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const digests={
'arc/intake.mjs':'755384d3c4379649aa3d31cde64745079f40600c2104b4e2735154b1d407c0d8',
'unity/unity-web-intake.mjs':'4ffe24ecba08f5d91a131bb0f89a4500b8fcb06c9adf4bc294b4813ef4280cff',
'rpg/engine.mjs':'fa5530ae8ce27d5bcfdbb817acdce6d9e92aaa6e2cf566a89bbdaa8eb6146419',
'kag/pins.json':'fca309a7693d56cc70daa6be5e6bb250388cf6ce034853de9f536b96dded70ff'}
for(const [n,expected] of Object.entries(digests))assert.equal(createHash('sha256').update(readFileSync(new URL(n,import.meta.url))).digest('hex'),expected)
const st=mkdtempSync(join(tmpdir(),'gw65-'))
const hand={capability:{handoffReady:true}}
writeFileSync(join(st,'INTAKE-INCOMPLETE'),'test')
assert.throws(()=>gate(2,hand,st),/进程/)
assert.throws(()=>gate(0,{capability:{handoffReady:false}},st),/确认/)
assert.throws(()=>gate(0,hand,st),{code:'STAGE_INCOMPLETE'})
const ids={isFile:()=>true,nlink:1n,ino:1n,dev:3n,size:2n,mtimeNs:9n,ctimeNs:2n}
for(const k of ['ino','dev','size','mtimeNs','ctimeNs','nlink'])assert.throws(()=>same(ids,{...ids,[k]:500n}))
for(const bad of ['relative','Z:dir','https://not.local','\\\\host\\share','file:///demo','D:\\x:stream','C:\\x\\..\\d','C:\\nul'])assert.throws(()=>local(bad))
for(const [i,key] of ['wrongSum','protected'].entries()){
 const path=join(st,i+'.xp3')
 writeFileSync(path,fixture({[key]:true,files:sample('Test','One','Two')}))
 assert.throws(()=>admit(path),i?/受保护/:/校验/)
}
assert.throws(()=>validate(new Map([['first.ks','[iscript]\n[s]']]),'folder'),/unknown-command/)
for(const type of ['MV','MZ']){
 for(const code of [355,655,241,261,999]){
 const p=event(type);p.commands[0].code=code;await assert.rejects(rpg(p),/拒绝事件/)
 }
 const p=event(type);p.plugins[0].name='Unknown';await assert.rejects(rpg(p),/GalWebLab/)
 const pr=event(type);pr.protectedMedia=true;await assert.rejects(rpg(pr),/禁止/)
 const html=await rpg(event(type));assert(html.includes('sha256-'))
}
console.log(JSON.stringify({pinned:4,rejectedStage:3,fileIdentityDeltas:6,pathRefusals:8,xp3Refusals:2,scriptRefusals:1,rpgRefusals:14,rpgPages:2}))
