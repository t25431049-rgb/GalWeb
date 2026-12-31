// SPDX-License-Identifier: GPL-3.0-only
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {requireComplete} from './intake.mjs'
import {tmpdir} from 'node:os'
const root=fileURLToPath(new URL('.',import.meta.url)),lab=fs.mkdtempSync(path.join(tmpdir(),'galweb-archive-qa-'))
const src=path.join(lab,'source'),out=path.join(lab,'staged');fs.mkdirSync(src)
const put=(f,b)=>fs.writeFileSync(path.join(src,f),b,{flag:'wx'})
function cli(args,code){const p=spawnSync(process.execPath,[path.join(root,'cli.mjs'),...args],{encoding:'utf8'});assert.equal(p.status,code,p.stdout+p.stderr);return JSON.parse(p.stdout)}
const good=Buffer.from('FilePackVer1.0','ascii'),bad=Buffer.from(good);bad[0]|=128
for(const [f,b] of [['good.pack',good],['highbit.pack',bad]])put(f,Buffer.concat([Buffer.alloc(16),b,Buffer.alloc(14)]))
assert.equal(cli(['detect',src,'good.pack'],2).blocker.code,'INDEX_NOT_ADMITTED')
assert.equal(cli(['detect',src,'highbit.pack'],2).blocker.code,'FORMAT_UNCONFIRMED')
const script='*start\nOriginal QA sample.[p]\n[s]\n'
put('first.ks',script);put('intake.json',JSON.stringify({schema:1,family:'QLIE',variant:'author export',source:{kind:'authored',reference:'original sample',version:'1',authorized:true,protection:'none'},dialect:'kag',title:'Original test',files:[{path:'first.ks',sha256:createHash('sha256').update(script).digest('hex')}]}))
const data=cli(['stage',src,'intake.json',out],0)
assert(data.capability.handoffReady);assert(requireComplete(out));assert(!fs.existsSync(path.join(out,'INTAKE-INCOMPLETE')))
fs.writeFileSync(path.join(out,'INTAKE-INCOMPLETE'),'original negative',{flag:'wx'})
assert.throws(()=>requireComplete(out),{code:'STAGE_INCOMPLETE'})
console.log(JSON.stringify({cliChecks:3,expectedRefused:2,expectedAdmitted:1,completeGateChecks:2,highBitRefused:true,exactMarkerControl:true,markerBlocks:true,stageSuccess:true,originalOnly:true,fixture:path.basename(lab)}))

