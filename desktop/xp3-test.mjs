// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {strict as assert} from 'node:assert'
import {mkdtempSync,rmSync,writeFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fixture} from './fixture.mjs'
import {importFolder} from './adapters.mjs'
import {checkRoutes} from './core/galweb.mjs'
import {render} from './core/src/page.mjs'
const dir=mkdtempSync(join(tmpdir(),'GalWeb-XP3-'))
try{
 const pack=join(dir,'scenario.xp3')
 function load(opt){writeFileSync(pack,fixture(opt));return importFolder(dir)}
 const a=load(),b=load({plain:true})
 assert.equal(a.adapter,'kag-xp3@1')
 assert.deepEqual(checkRoutes(a.story),{routes:2,steps:12,terminalLocations:2})
 assert.equal(render(a.story),render(b.story))
 for(const [opts,why] of [[{path:'../bad.ks'},/路径/],[{protected:true},/保护/],[{overlap:true},/重叠/],[{wrongSum:true},/校验/],[{path:'scenario/FIRST.ks'},/重复/]]){
  assert.throws(()=>load(opts),why)
 }
 const zip=fixture()
 for(const k of [0,18,19,zip.length-1]){
  writeFileSync(pack,zip.subarray(0,k))
  assert.throws(()=>importFolder(dir))
 }
 const z=Buffer.from(zip)
 z[Number(z.readBigUInt64LE(11))]=128
 writeFileSync(pack,z)
 assert.throws(()=>importFolder(dir),/多索引/)
 assert.deepEqual(readdirSync(dir),['scenario.xp3'])
 writeFileSync(join(dir,'patch.xp3'),zip)
 assert.throws(()=>load(),/多个来源/)
 console.log('XP3 v1: 2 layouts, 2 paths, 11 refusals, no files extracted.')
}finally{rmSync(dir,{recursive:true,force:true})}