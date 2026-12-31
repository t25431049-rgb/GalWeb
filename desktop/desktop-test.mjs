// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,cpSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const base=fileURLToPath(new URL('.',import.meta.url))
const temp=mkdtempSync(join(tmpdir(),'GalWeb 中文 '))
function run(b,ok=true){
 const job=spawnSync(process.execPath,['--no-addons','--no-global-search-paths','worker.mjs'],{input:JSON.stringify(b),encoding:'utf8',cwd:base,timeout:8000})
 assert.equal(job.status,ok?0:1,job.stderr)
 const result=JSON.parse(job.stdout)
 assert.equal(result.ok,ok)
 return result
}
try{
 const out=join(temp,'网页 输出')
 for(const k of ['renpy','kag']){
  const root=join(temp,'目录 '+k)
  cpSync(join(base,'core/demo',k),root,{recursive:true})
  const conf={root,out,routes:true}
  const x=run({...conf,op:'check'})
  assert.equal(x.check.routes,k==='renpy'?3:2)
  const task={...conf,op:'build',stamp:x.stamp}
  const first=run(task),second=run(task)
  assert.notEqual(first.path,second.path)
  assert(readFileSync(first.path).equals(readFileSync(second.path)))
  run({...task,out:root},false)
  run({...task,stamp:'old'},false)
 }
 const root=join(temp,'invalid')
 mkdirSync(root)
 const check={op:'check',root,routes:true}
 const missing=run(check,false).message
 assert.match(missing,/未找到明文入口.*内置示例/)
 assert.doesNotMatch(missing,/多个入口/)
 mkdirSync(join(root,'game'))
 writeFileSync(join(root,'game','script.rpyc'),Buffer.from([0,255,2]))
 assert.match(run(check,false).message,/rpyc.*未找到明文入口/)
 writeFileSync(join(root,'script.rpy'),'label start:\n    "OK"\n    return\n')
 writeFileSync(join(root,'first.ks'),'text\n[s]\n')
 assert.match(run(check,false).message,/多个入口.*project\.json/)
 writeFileSync(join(root,'project.json'),JSON.stringify({id:'gal-pick',title:'Pick',revision:1,scripts:['script.rpy']}))
 assert.equal(run(check).adapter,'manifest@1')
 console.log('Empty, compiled-only, competing entries and explicit selection passed.')
 writeFileSync(join(root,'script.rpy'),'label start:\n    $ import os\n    return\n')
 run({op:'check',root},false)
 console.log('Worker check, routes, export, stale check, no overwrite and rejection passed.')
}finally{rmSync(temp,{recursive:true,force:true})}