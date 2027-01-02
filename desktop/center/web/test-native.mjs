// SPDX-License-Identifier: GPL-3.0-only
import {compileStory} from './native.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const base=readFileSync(new URL('../age/harbor.json',import.meta.url))
const a=compileStory(base)
assert.equal(a.count,5)
assert(!a.script.toString().includes('lighthouse'))
assert.match(a.script.toString(),/label scene_3:/)
for(const change of [
 p=>p.title='[x]',p=>p.nodes[0].text='{image=...}',p=>p.nodes[0].choices[0][1]=0,
 p=>p.nodes[1].choices.pop(),p=>p.nodes[2].media='a',p=>p.nodes[0].text='x'.repeat(101),
 p=>p.nodes[2].choices[0][0]='x\npython:',p=>p.format='unknown',p=>p.nodes[0].choices[0][1]=1.5
]){
 const p=JSON.parse(base);change(p)
 assert.throws(()=>compileStory(Buffer.from(JSON.stringify(p))))
}
assert.throws(()=>compileStory(Buffer.alloc(65537)))
console.log('RenPy native story schema: 1 admitted, 10 denied')
