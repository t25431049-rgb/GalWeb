// SPDX-License-Identifier: GPL-3.0-only
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {fixture} from './kag/fixture.mjs'
import {sample} from './kag/samples.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
export function examples(base){
 const out={}
 function put(k,name,b){
 const folder=join(base,k)
 fs.mkdirSync(folder,{recursive:true})
 fs.writeFileSync(join(folder,name),b,{flag:'wx'})
 return folder
 }
 for(const [name,b] of Object.entries(sample('River Station','North pier','South pier')))out.kag=put('kag',name,b)
 out.xp3=join(put('xp3','data.xp3',fixture({continuation:true,files:sample('Tide Station','West quay','East quay')})),'data.xp3')
 for(const [id,family,dialect,file,source] of [
 ['qlie','QLIE','kag','first.ks','*start\nThe pilot returned.[p]\n[s]\n'],
 ['ages','AGES7/rUGP','renpy','script.rpy','label start:\n    "The train arrives."\n    return\n']]){
 put(id,file,source)
 out[id]=join(put(id,'intake.json',JSON.stringify({schema:1,family,variant:'original export',source:{kind:'authored',reference:'GalWeb original',version:'1',authorized:true,protection:'none'},dialect,title:'GalWeb - '+id,files:[{path:file,sha256:hash(source)}]})),'intake.json')
 }
 out.pack=join(put('meta','sample.pack',Buffer.concat([Buffer.alloc(16),Buffer.from('FilePackVer1.0'),Buffer.alloc(14)])),'sample.pack')
 out.ici=join(put('meta','sample.rio.ici','inert'),'sample.rio.ici')
 const script='var buildUrl="Build";var config={dataUrl:buildUrl+"/sample.data",frameworkUrl:buildUrl+"/sample.framework.js",codeUrl:buildUrl+"/sample.wasm",productVersion:"fixture-v2"};createUnityInstance(document.getElementById("screen"),config);'
 out.unity=put('unity','index.html','<html><canvas id="screen"></canvas><script src="Build/sample.loader.js"></script><script>'+script+'</script></html>')
 for(const [s,b]of [['loader.js','// inert'],['data','inert'],['framework.js','// inert'],['wasm',Buffer.from([0,97,115,109,1,0,0,0])]])put('unity/Build','sample.'+s,b)
 return out
}
