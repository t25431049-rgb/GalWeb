// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {gzipSync,brotliCompressSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {probeUnity,startUnityServer} from './unity-web-intake.mjs';
const target=fileURLToPath(new URL('./unity-web-intake.mjs',import.meta.url));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'galweb-unity2-fixture-'));
const wasm=Buffer.from([0,97,115,109,1,0,0,0]);
function write(root,rel,b){const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)}
const script='var buildUrl="Build";var config={dataUrl:buildUrl+"/fixture.data.gz",frameworkUrl:buildUrl+"/fixture.framework.js.br",codeUrl:buildUrl+"/fixture.wasm",streamingAssetsUrl:"StreamingAssets",productVersion:"fixture-v2"};createUnityInstance(document.getElementById("screen"),config);';
const html=(s=script,loader='Build/fixture.loader.js')=>'<html><canvas id="screen"></canvas><script src="'+loader+'"></script><script>'+s+'</script></html>';
function fixture(label,s=script,loader='Build/fixture.loader.js'){const r=path.join(tmp,label);write(r,'index.html',html(s,loader));write(r,'Build/fixture.loader.js','// original inert synthetic loader, NOT Unity');write(r,'Build/fixture.data.gz',gzipSync('synthetic only'));write(r,'Build/fixture.framework.js.br',brotliCompressSync('// synthetic only'));write(r,'Build/fixture.wasm',wasm);write(r,'StreamingAssets/present.bin','data only');write(r,'StreamingAssets/hidden.js','// not read or exposed');write(r,'StreamingAssets/hidden.mp3','synthetic marker; not audio');return r}
const skipped=[];
async function linkCheck(label,setup,verify){
 try{setup()}catch(e){
  if(!['EPERM','ENOTSUP','EACCES','ENOSYS'].includes(e.code))throw e;
  skipped.push([label,e.code]);console.log('SKIP '+label+' link creation '+e.code);return;
 }
 await test(label,verify)
}
const records=[];function test(name,fn){return Promise.resolve().then(fn).then(()=>{records.push({name,pass:true});console.log('PASS '+name)})}
function blocked(r,code){const p=probeUnity(r);assert.equal(p.status,'blocked',JSON.stringify(p));assert(p.diagnostics.some(x=>x.code===code),JSON.stringify(p.diagnostics));assert.equal(p.capabilities.host,false);return p}
try{
 const m=fixture('modern');
 await test('strict modern static declaration with exact file roles, metadata and hash',()=>{const p=probeUnity(m,{hash:true});assert.equal(p.status,'needs-review',JSON.stringify(p));assert.equal(p.capabilities.webVersion,'modern-config');assert.equal(p.capabilities.host,false);assert.equal(p.capabilities.runtimeVerified,false);assert.equal(p.metadata.productVersion,'fixture-v2');assert.equal(p.files.length,5);assert.match(p.digest,/^[a-f0-9]{64}$/);for(const f of p.files)assert.match(f.sha256,/^[a-f0-9]{64}$/);assert(!p.files.some(x=>x.path.includes('StreamingAssets')))});
 await test('explicit approved streaming binary only; implicit subtree and JS/media excluded',()=>{const p=probeUnity(m,{streaming:['StreamingAssets/present.bin']});assert.equal(p.status,'needs-review');assert.equal(p.files.length,6);for(const f of ['hidden.js','hidden.mp3']){const r=probeUnity(m,{streaming:['StreamingAssets/'+f]});assert.equal(r.status,'blocked');assert(r.diagnostics.some(x=>x.code==='STREAMING_TYPE'))}});
 await test('static-only host direct and CLI fail even with arbitrary digest',async()=>{await assert.rejects(startUnityServer(m,{approval:'a'.repeat(64)}),{code:'HOST_DISABLED_SAFETY'});const p=spawnSync(process.execPath,[target,'serve',m,'a'.repeat(64)],{encoding:'utf8'});assert.equal(p.status,1);assert.equal(JSON.parse(p.stdout).code,'HOST_DISABLED_SAFETY')});
 await test('unknown loader dynamic/multi template and conflicting declarations reject',()=>{
 const cases=[['duplicate',script.replace('productVersion:"fixture-v2"','productVersion:"fixture-v2",dataUrl:"other.data"'),'DUPLICATE_FIELD'],['reassign',script.replace('createUnityInstance','config={};createUnityInstance'),'UNKNOWN_TEMPLATE'],['multicall',script+'createUnityInstance(document.getElementById("screen"),config);','MULTIPLE_CALLS'],['dynamic',script.replace('buildUrl+"/fixture.data.gz"','chooseFile()'),'DYNAMIC_DECLARATION'],['wrong-binding',script.replace(',config);',',differentConfig);'),'UNKNOWN_TEMPLATE']];
 for(const [name,body,code] of cases)blocked(fixture(name,body),code)});
 await test('external, parent paths and type mismatch reject',()=>{blocked(fixture('external',script.replace('buildUrl+"/fixture.data.gz"','"https://example.invalid/file.data"')),'EXTERNAL_LINK');blocked(fixture('traversal',script.replace('buildUrl+"/fixture.data.gz"','"../file.data"')),'INVALID_PATH');blocked(fixture('type',script.replace('buildUrl+"/fixture.wasm"','buildUrl+"/fixture.data.gz"')),'UNSUPPORTED_TYPE')});
 await test('unrecognized/malformed HTML scripts and hidden extra loader reject',()=>{const p=fixture('extra');write(p,'index.html',html().replace('<canvas','<script src="extra.js"></script><canvas'));blocked(p,'UNKNOWN_TEMPLATE');const q=fixture('external-loader',script,'https://example.invalid/a.loader.js');blocked(q,'EXTERNAL_LINK')});
 await test('legacy exact single call and strict JSON duplicate rejection',()=>{const p=path.join(tmp,'legacy');write(p,'index.html','<div id="screen"></div><script src="Build/UnityLoader.js"></script><script>UnityLoader.instantiate("screen","Build/player.json",{});</script>');write(p,'Build/UnityLoader.js','// synthetic');const j='{"dataUrl":"data.unityweb","wasmCodeUrl":"code.unityweb","wasmFrameworkUrl":"framework.unityweb","unityVersion":"synthetic-legacy"}';write(p,'Build/player.json',j);for(const x of ['data','code','framework'])write(p,'Build/'+x+'.unityweb','synthetic');const r=probeUnity(p);assert.equal(r.status,'needs-review',JSON.stringify(r));assert.equal(r.capabilities.webVersion,'legacy-json');assert.equal(r.files.filter(x=>x.compression==='unityweb-fallback').length,3);write(p,'Build/player.json',j.replace('"dataUrl":','"dataUrl":"other.unityweb","dataUrl":'));blocked(p,'DUPLICATE_FIELD')});
 await test('root relative and UNC reject',()=>{assert.equal(probeUnity('.').diagnostics[0].code,'ROOT_ABSOLUTE_LOCAL_REQUIRED');assert.equal(probeUnity('\\\\nonexistent.invalid\\share').diagnostics[0].code,'ROOT_ABSOLUTE_LOCAL_REQUIRED')});
 {const p=fixture('hardlink');await linkCheck('hardlinked member rejected',()=>fs.linkSync(path.join(p,'Build/fixture.wasm'),path.join(p,'copy.wasm')),()=>blocked(p,'HARDLINK'))}
 {const p=fixture('redirect');fs.renameSync(path.join(p,'Build'),path.join(p,'backup'));await linkCheck('directory junction rejected',()=>fs.symlinkSync(path.join(p,'backup'),path.join(p,'Build'),process.platform==='win32'?'junction':'dir'),()=>assert.equal(probeUnity(p).status,'blocked'))}
 await test('compression header mismatch rejected',()=>{const q=fixture('bad-gzip');write(q,'Build/fixture.data.gz','not gzip');blocked(q,'COMPRESSION_HEADER')});
 await test('native folder and missing Web dependency reject; no external read',()=>{const p=path.join(tmp,'native');write(p,'Game.exe','MZ synthetic marker');blocked(p,'NO_WEB_ENTRY');const q=fixture('missing');fs.unlinkSync(path.join(q,'Build/fixture.wasm'));blocked(q,'MISSING_MEMBER')});
 await test('bounded hash size; oversized synthetic sparse file not read',()=>{const p=fixture('huge'),f=path.join(p,'Build/fixture.data.gz');const fd=fs.openSync(f,'r+');try{fs.ftruncateSync(fd,64*1024*1024+1)}finally{fs.closeSync(fd)};const q=probeUnity(p,{hash:true});assert.equal(q.status,'blocked');assert(q.diagnostics.some(x=>x.code==='HASH_BUDGET'));assert(q.bytesRead<1024*1024)});
 await test('CLI machine status JSON and redacted path on error',()=>{const p=spawnSync(process.execPath,[target,'probe',m],{encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(JSON.parse(p.stdout).status,'needs-review');const q=spawnSync(process.execPath,[target,'probe',path.join(tmp,'non-existing')],{encoding:'utf8'});assert.equal(q.status,1);assert.equal(JSON.parse(q.stdout).status,'blocked');assert(!q.stdout.includes(tmp))});
 console.log(JSON.stringify({schema:1,kind:'synthetic-v2-static-only',pass:records.length,skipped,fail:0,officialUnityRuntimeVerified:false,host:false,records}));
}finally{const resolved=fs.realpathSync.native(tmp),parent=fs.realpathSync.native(os.tmpdir());if(path.dirname(resolved).toLowerCase()===parent.toLowerCase()&&path.basename(resolved).startsWith('galweb-unity2-fixture-'))fs.rmSync(tmp,{recursive:true,force:true})}

