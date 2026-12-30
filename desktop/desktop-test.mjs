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
 mkdirSync(root);run({op:'check',root},false)
 writeFileSync(join(root,'script.rpy'),'label start:\n    $ import os\n    return\n')
 run({op:'check',root},false)
 console.log('Worker check, routes, export, stale check, no overwrite and rejection passed.')
}finally{rmSync(temp,{recursive:true,force:true})}