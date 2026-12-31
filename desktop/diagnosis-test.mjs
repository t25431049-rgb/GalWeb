// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
const dir=mkdtempSync(join(tmpdir(),'GalWeb 检查 ')),cwd=fileURLToPath(new URL('.',import.meta.url))
let cases=0
function sample(members){
 const root=join(dir,'case '+(++cases))
 mkdirSync(root)
 for(const [name,data] of Object.entries(members)){
  const p=join(root,name)
  mkdirSync(dirname(p),{recursive:true})
  writeFileSync(p,data)
 }
 return root
}
function processFolder(root,extra={}){
 const before=readdirSync(root,{recursive:true}).sort()
 const input=JSON.stringify({op:'check',routes:true,root,...extra})
 const job=spawnSync(process.execPath,['--no-addons','--no-global-search-paths','worker.mjs'],{cwd,encoding:'utf8',input,timeout:8000})
 const result=JSON.parse(job.stdout)
 assert.equal(job.status,result.ok?0:1)
 assert.deepEqual(readdirSync(root,{recursive:true}).sort(),before)
 return result
}
function refused(files,code){
 const r=processFolder(sample(files))
 assert(!r.ok&&r.finding&&!r.path&&!r.stamp,JSON.stringify(r))
 assert.equal(r.finding.code,code)
 assert.equal(r.finding.playback,'unverified')
 assert.equal(r.finding.canBuild,false)
 assert(!JSON.stringify(r).includes('case '))
 return r.finding.engine
}
try{
 const win={'Test.exe':'','UnityPlayer.dll':''}
 const mono={...win,'Test_Data/Managed/Placeholder.dll':''}
 const web={'index.html':'','Build/Test.loader.js':'throw Error()','Build/Test.wasm.br':'','Build/Test.data.br':''}
 assert.match(refused(mono,'unity-player'),/Mono/)
 assert.match(refused({...win,'GameAssembly.dll':'','Test_Data/il2cpp_data/placeholder':''},'unity-player'),/IL2CPP/)
 refused({...win,'Wrong_Data/Managed/Placeholder.dll':''},'unknown')
 refused(web,'unity-web')
 refused({'index.html':'','Build/Test.wasm':''},'unknown')
 refused({'game/test.rpa':''},'renpy-compiled')
 refused({'test.pfs.001':''},'package-pfs')
 refused({...web,...mono},'multiple')
 refused({'scenario.xp3':fixture({protected:true})},'blocked-flags')
 refused({'data.xp3':fixture({wrongSum:true})},'checksum')
 const good=sample({...mono,'script.rpy':'label start:\n    "Ready"\n    return\n'})
 const checked=processFolder(good)
 assert(checked.ok&&checked.stamp)
 assert.equal(checked.playback,'unverified')
 writeFileSync(join(good,'script.rpy'),'label start:\n    "Changed"\n    return\n')
 const out=join(dir,'unused')
 const stale=processFolder(good,{op:'build',stamp:checked.stamp,out})
 assert.equal(stale.finding.code,'changed')
 assert(!existsSync(out))
 console.log(cases+' synthetic directories, stale export and unknown playback verified.')
}finally{rmSync(dir,{recursive:true,force:true})}
