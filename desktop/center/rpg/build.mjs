// SPDX-License-Identifier: GPL-3.0-only
import {createSession} from './engine.mjs';import {fixture} from './fixture.mjs';import {writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
function mount(project,make){
 const $=id=>document.getElementById(id);let s,timer,generation=0,busy=false;
 function reset(next){clearTimeout(timer);generation++;s=next;draw()}
 function draw(){const c=s.current;$('status').textContent=c.kind;$('text').textContent=c.text??c.reason??c.kind;$('state').textContent=JSON.stringify(s.state);$('actions').replaceChildren();$('save').disabled=!['say','choice','end'].includes(c.kind);
 const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>{if(!busy)fn()};$('actions').append(b)};
 if(c.kind==='say')button('Continue',()=>{s.input(null);draw()});
 if(c.kind==='choice')c.options.forEach((x,i)=>button(x,()=>{s.input(i);draw()}));
 if(c.kind==='wait'){const g=generation;timer=setTimeout(()=>{if(g===generation){s.input(null);draw()}},c.frames*1000/60)}
 }
 $('new').onclick=async()=>{if(busy)return;busy=true;try{reset(await make(project))}finally{busy=false}};
 $('save').onclick=async()=>{if(busy||!s)return;busy=true;try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(await s.save())],{type:'application/json'}));a.download='rpg-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}finally{busy=false}};
 $('load').onchange=async e=>{if(busy)return;busy=true;try{const f=e.target.files[0];e.target.value='';if(!f||f.size>100000)throw Error('bad file');const next=await make(project,[],JSON.parse(await f.text()));if(next.current.kind==='blocked')throw Error(next.current.reason);reset(next)}catch(e){$('status').textContent='Load refused'}finally{busy=false}};
}
for(const engine of ['MV','MZ']){
 const data=JSON.stringify(fixture(engine)).replaceAll('<','\\u003c');
 const script='('+mount.toString()+')('+data+','+createSession.toString()+')';
 const hash=createHash('sha256').update(script).digest('base64');
 writeFileSync('RPG-Lab-'+engine+'.html','<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-'+hash+'\'; base-uri \'none\'; form-action \'none\'; object-src \'none\'"><title>GalWeb RPG Lab '+engine+'</title><h1>Original workshop '+engine+'</h1><button id="new">New game</button><p id="status">Title</p><p id="text"></p><div id="actions"></div><button id="save" disabled>Export save</button><label>Import save <input type=file id=load accept=".json"></label><pre id=state></pre><script>'+script+'</script>');
}
