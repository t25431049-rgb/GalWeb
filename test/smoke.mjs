// SPDX-FileCopyrightText: 2026 GalWeb Source Alpha contributors
// SPDX-License-Identifier: GPL-3.0-only
// See LICENSE for terms. This program comes without warranty.
// Local fixtures only, no HTTP server or network requested.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,unlinkSync,existsSync} from 'node:fs'
import {fileURLToPath}from'node:url'
import {loadProject,command,checkRoutes}from'../galweb.mjs'
import {compileKag}from'../src/kag.mjs'
import {makeSession,mount} from '../src/player.mjs'
import {compile}from'../src/story.mjs'
import {render}from'../src/page.mjs'
const demo=fileURLToPath(new URL('../demo/renpy',import.meta.url))
const story=loadProject(demo)
assert.deepEqual(story.stats,{modules:2,blocks:2,labels:4,choices:2,lines:7,pictures:0,engine:'renpy'})
assert.equal(story.initial.can_wade,true)
const end=new Set()
for(const path of [[0],[1,0],[1,1]]){
 const run=makeSession(story)
 let index=0,steps=0
 while(run.current.kind!=='end'){
  assert(++steps<15)
  const save=JSON.parse(JSON.stringify(run.save()))
  const loaded=makeSession(story,save)
  assert.deepEqual(loaded.current,run.current)
  assert.deepEqual(loaded.save(),run.save())
  if(run.current.kind==='choice')run.advance(path[index++])
  else run.advance()
 }
 assert.equal(index,path.length)
 end.add(run.current.at)
 assert.equal(makeSession(story,run.save()).current.kind,'end')
}
assert.equal(end.size,2)
const key=makeSession(story).save()
for(const patch of [{inputs:[100]},{id:'other'},{revision:2},{at:'other'},{format:0}]){
 assert.throws(()=>makeSession(story,{...key,...patch}))
}
const source=s=>new Map([['demo.rpy',s]])
const ref=compile(source("image town blue = 'images/sky.png'\nlabel start:\n    scene town blue with fade\n    return"),['images/sky.png'])
assert.deepEqual(ref.pictures,['images/sky.png'])
assert.throws(()=>compile(source('label start:\n    scene sky\n    return'),['a/sky.png','b/sky.png']))
for(const script of [
 'label start:\n    jump missing',
 'label start:\n    $ fn()\n    return',
 'label start:\n    if unknown:\n        return\n    return',
 'label start:\n    scene expression dynamic\n    return',
 'label start:\n    "line"',
 'init python:\n    if False:\n        fn()\nlabel start:\n    return',
 'default __proto__ = True\nlabel start:\n    return'
])assert.throws(()=>compile(source(script)))
assert.throws(()=>makeSession(compile(source('label start:\n    jump start'))))
const generated=render({...story,title:'</script><img src=x onerror=alert(1)>'})
assert(!generated.includes('<img src=x'))
assert(generated.includes('GPL-3.0-only'))
const gpl=readFileSync(new URL('../LICENSE',import.meta.url))
assert.equal(createHash('sha256').update(gpl).digest('hex'),'3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986')
const terms=generated.split('<pre>')[1].split('</pre>')[0].replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&')
assert.equal(terms,gpl.toString('utf8'))
assert.equal(render(story),render(loadProject(demo)))
for(const [,str]of generated.matchAll(/<(?:style|script)>([\s\S]*?)<\/(?:style|script)>/g)){
 assert(generated.includes('sha256-'+createHash('sha256').update(str).digest('base64')))
}
const out=fileURLToPath(new URL('./smoke-'+process.pid+'.html',import.meta.url))
assert(!existsSync(out))
let written=false
try{
 command(['build',demo,out]);written=true
 assert.throws(()=>command(['build',demo,out]),{code:'EEXIST'})
 const text=readFileSync(out,'utf8')
 assert.equal(text,render(story))
 const data=JSON.parse(text.split('id="story">')[1].split('</script>')[0])
 assert.deepEqual(JSON.parse(JSON.stringify(story)),data)
 // DOM contract test. Deliberately not a substitute for a browser run.
 const element=()=>({children:[],replaceChildren(){this.children=[]},
   append(n){this.children.push(n)},removeAttribute(){},click(){this.onclick()}})
 const ids=new Map()
 globalThis.document={createElement:element,getElementById(k){
   if(!ids.has(k))ids.set(k,element())
   return ids.get(k)
 }}
 mount(data,makeSession)
 for(const i of [0,0,1,0,1,0])ids.get('controls').children[i].click()
 assert.equal(ids.get('line').textContent,'���½���')
 ids.get('controls').children[0].click()
 assert.equal(ids.get('line').textContent,makeSession(story).current.text)
}finally{
 delete globalThis.document
 if(written)unlinkSync(out)
}
console.log('PASS 3 input paths, 2 endings, replay, UI contract, CSP, refusal cases and exclusive output')

const kag=loadProject(fileURLToPath(new URL('../demo/kag',import.meta.url)))
assert.equal(kag.engine,'kag')
const outcomes=new Set()
for(const choice of [0,1]){
  const k=makeSession(kag)
  k.advance();k.advance()
  assert.equal(k.current.kind,'choice')
  k.advance(choice)
  const saved=k.save()
  assert.match(saved.at,/relay\.ks:/)
  const restored=makeSession(kag,saved)
  assert.throws(()=>makeSession(kag,{...saved,engine:'renpy'}))
  restored.advance()
  assert.match(restored.current.at,/first\.ks:/)
  restored.advance();restored.advance()
  assert.equal(restored.current.kind,'end')
  outcomes.add(restored.current.at)
}
assert.equal(outcomes.size,2)
for(const body of ['@eval exp="f.a=doSomething()"','@jump target=*missing','@return','@call target=*loop','[link target=*loop]x[endlink]','[iscript]','[if exp="f.missing"]\n[s]\n[endif]','@jump storage="../escape.ks"']){
 assert.throws(()=>makeSession(compileKag(new Map([['first.ks','*loop\n'+body+'\n']]))))
}
console.log('PASS KAG choices, static labels, conditional call and return, replay inside call, negative controls')

// Both scripts admit a first visible state. Only one option in each is safe.
assert.equal(checkRoutes(story).routes,3)
assert.equal(checkRoutes(kag).routes,2)
assert.deepEqual(command(['check',demo,'--routes']).checked,checkRoutes(story))
const loop=compile(source('label start:\n    menu:\n        "East":\n            return\n        "West":\n            jump spin\nlabel spin:\n    jump spin'))
const missing=compileKag(new Map([['first.ks','*start\n[link target=*ok]A[endlink]\n[link target=*bad]B[endlink]\n[s]\n*ok\n[s]\n*bad\n@if exp="f.missing"\n[s]\n@endif\n[s]']]))
for(const [data,pattern] of [[loop,/ѡ������ 2 .*����/],[missing,/ѡ������ 2 .*δ��ֵ/]]){
  assert.equal(makeSession(data).current.kind,'choice')
  assert.throws(()=>checkRoutes(data),pattern)
}
const cycle=compile(source('label start:\n    menu:\n        "Go":\n            jump start\n        "Leave":\n            return'))
assert.throws(()=>checkRoutes(cycle),/64 ��/)
console.log('PASS bounded route checks, invalid alternate routes and depth stop')
