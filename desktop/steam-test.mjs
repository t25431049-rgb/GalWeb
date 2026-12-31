// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {stringify} from './vendor/vdf.ts'
import {installed,checkSteam,appNumber,saveScope} from './steam.mjs'
import {depot} from './depot.mjs'
import {makeSession} from './core/src/player.mjs'
import {project,bridge} from './runner.mjs'
import {spawnSync} from 'node:child_process'
const dir=mkdtempSync(join(tmpdir(),'GalWeb Steam 测试 '))
const base=join(dir,'Client'),library=join(dir,'Library'),app='9001007',build='102'
const root=join(library,'steamapps','common','钟楼 短篇')
const link={base,app,build}
const list=join(base,'steamapps','libraryfolders.vdf'),acf=join(library,'steamapps','appmanifest_'+app+'.acf')
const entry={path:library,apps:{[app]:'5'}}
const set=(obj={})=>writeFileSync(acf,stringify({AppState:{appid:app,StateFlags:'4',buildid:build,installdir:'钟楼 短篇',name:'钟楼',SizeOnDisk:'5',InstalledDepots:{'20':{manifest:'333',size:'5'}},...obj}}))
const get=(op,stamp)=>JSON.parse(spawnSync(process.execPath,['worker.mjs'],{encoding:'utf8',input:JSON.stringify({op,root,stamp,steam:link,out:join(dir,'output'),routes:true})}).stdout)
const b=(...v)=>Buffer.concat(v.map(x=>Buffer.isBuffer(x)?x:Buffer.from([x])))
const u=n=>{const buf=Buffer.alloc(4);buf.writeUInt32LE(n);return buf}
const section=(n,v)=>b(u(n),u(v.length),v)
const data=b(section(0x71f617d0,b(10,2,16,5)),section(0x1f4812be,b(8,20,16,205,2,40,5)),section(0x1b81b817,b()),u(0x32c415ab))
try{
 for(const v of ['0','9001007/..','https://store.steampowered.com.bad/app/9001007','file:///x','https://store.steampowered.com@app/1','steam://run/7','4294967296'])assert.throws(()=>appNumber(v))
 assert.equal(appNumber('https://store.steampowered.com/app/9001007/name/?l=schinese'),app)
 assert.equal(appNumber(app),app)
 for(const p of [join(base,'steamapps'),root,join(base,'depotcache')])mkdirSync(p,{recursive:true})
 writeFileSync(list,stringify({libraryfolders:{'0':entry,'1':entry}}))
 assert.throws(()=>installed(base,app),/多个库/)
 writeFileSync(list,stringify({libraryfolders:{'1':entry}}))
 for(const bad of [{installdir:'../outside'},{installdir:'..'},{StateFlags:'6'},{TargetBuildID:'103'},{appid:'9001008'}]){
  set(bad);assert.throws(()=>installed(base,app))
 }
 set()
 writeFileSync(join(root,'note.txt'),'hello')
 writeFileSync(join(base,'depotcache','20_333.manifest'),data)
 assert.equal(installed(base,app).cache,undefined)
 assert.equal(installed(base,app,true).cache.matchingSizes,1)
 assert.equal(installed(base,app,true).cache.authenticated,false)
 assert.throws(()=>depot(data.subarray(0,-1),20,333,5))
 assert.throws(()=>depot(data,20,334,5))
 writeFileSync(join(root,'first.ks'),'*start\n风停了。[p]\n[link target=*a]等车[endlink][r]\n[link target=*b]回家[endlink]\n[s]\n*a\n车到了。[p]\n[s]\n*b\n灯亮了。[p]\n[s]\n')
 writeFileSync(join(root,'project.json'),JSON.stringify({id:'clock-a',revision:1,title:'钟楼',scripts:['first.ks'],images:[]}))
 const checked=get('check')
 assert.equal(checked.ok,true,checked.message)
 assert.equal(checked.check.routes,2)
 const p=project(root),story=saveScope(p.story,p.hash,link),s=makeSession(story)
 s.advance();s.advance(1)
 const save=s.save()
 assert.deepEqual(makeSession(story,save).current,s.current)
 for(const bad of [{...link,app:'9001008'},{...link,build:'103'},null])assert.throws(()=>makeSession(saveScope(p.story,p.hash,bad),save))
 assert.throws(()=>makeSession(saveScope(p.story,'other',link),save))
 const server=await bridge(p,'',link)
 try{
  const origin='http://127.0.0.1:'+server.port
  const post=load=>fetch(origin+'/state',{method:'POST',headers:{origin,'content-type':'application/json','X-Session':server.token},body:JSON.stringify({load})})
  const r=await post(save);assert.equal(r.status,200);assert.deepEqual((await r.json()).save,save)
  assert.equal((await post({...save,id:'unrelated'})).ok,false)
 }finally{server.stop()}
 set({buildid:'103'})
 assert.throws(()=>checkSteam(link,root))
 assert.equal(get('build',checked.stamp).ok,false)
 set()
 assert.equal(get('build',checked.stamp).ok,true)
 console.log('Steam lookup, cache bounds, build drift, branch replay and progress separation OK')
}finally{rmSync(dir,{recursive:true,force:true})}
