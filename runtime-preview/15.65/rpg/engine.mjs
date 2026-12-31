// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 GalWeb contributors
export async function createSession(project,replay=[],restore=null){
 const validObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
 const exact=(o,keys)=>validObject(o)&&Object.keys(o).sort().join(',')===keys.split(',').sort().join(',');
 const n=(v,min=0,max=9999)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 const text=(v,max=4096)=>typeof v==='string'&&v.length<=max;
 const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':validObject(v)?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
 const sha=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical(v)))),x=>x.toString(16).padStart(2,'0')).join('');
 const p=validObject(project)?project:{},cmd=Array.isArray(p.commands)?p.commands:[];
 const state={switches:{},variables:{},equipment:{},clock:0,pc:0,branch:{},inputs:[]};
 const blocked=(reason,i=0)=>({state,current:{kind:'blocked',reason,location:{map:p.map??null,event:p.event??null,page:p.page??null,index:i+1,code:cmd[i]?.code??null}}});
 if(!['MV','MZ'].includes(p.engine)||p.version!==({MV:'1.6.2',MZ:'1.9.0'})[p.engine])return blocked('unsupported-engine-profile');
 if(!exact(p,'id,revision,engine,version,map,event,page,commands,protectedMedia,plugins')||!text(p.id,80)||!p.id||!n(p.revision,1)||!n(p.map,1)||!n(p.event,1)||!n(p.page)||typeof p.protectedMedia!=='boolean'||!Array.isArray(p.commands)||cmd.length===0||cmd.length>1000||!Array.isArray(p.plugins)||p.plugins.length>16)return blocked('invalid-project');
 if(!Array.isArray(replay)||replay.length>1000||!replay.every(x=>x===null||n(x,0,7)))return blocked('invalid-replay');
 const registry=new Map();
 for(const a of p.plugins){if(!exact(a,'name,version,enabled')||!text(a.name,80)||!text(a.version,32)||typeof a.enabled!=='boolean'||registry.has(a.name))return blocked('invalid-plugin-declaration');registry.set(a.name,a)}
 function plugin(c){
  const a=c.parameters;let name,command,args;
  if(p.engine==='MV'&&c.code===356){if(a.length!==1||!text(a[0],100))return {reason:'invalid-mv-command'};const t=a[0].split(' ');if(t.length!==4)return {reason:'invalid-mv-command'};[name,command]=t;args={id:t[2],value:t[3]}}
  else if(p.engine==='MZ'&&c.code===357){if(a.length!==4||!text(a[0],80)||!text(a[1],80)||!text(a[2],80)||!exact(a[3],'id,value'))return {reason:'invalid-mz-command'};[name,command,,args]=a}
  else return {reason:'engine-command-mismatch'};
  if(name!=='GalWebLab')return {reason:'unknown-plugin'};
  const d=registry.get(name);if(!d||!d.enabled||d.version!=='1.0.0')return {reason:'plugin-version-or-disabled'};
  if(!['Equip','SetVariable'].includes(command))return {reason:'unknown-plugin-command'};
  if(typeof args.id!=='string'||typeof args.value!=='string'||!/^\d{1,4}$/.test(args.id)||!/^\d{1,4}$/.test(args.value)||!n(+args.id,1)||!n(+args.value))return {reason:'invalid-plugin-args'};
  return {command,id:+args.id,value:+args.value}
 }
 // Whole graph preflight, including branches not selected. No execution or state changes until complete.
 const stack=[],plans=new Map();let inText=false;
 for(let i=0;i<cmd.length;i++){
  const c=cmd[i];if(!exact(c,'code,indent,parameters')||!n(c.code,0,999)||!n(c.indent,0,16)||!Array.isArray(c.parameters))return blocked('invalid-event-record',i);
  const a=c.parameters,top=stack.at(-1),depth=stack.length;
  if(c.code===402||c.code===404){
   if(!top||c.indent!==depth-1)return blocked('malformed-choice-nesting',i);
   if(c.code===402){if(a.length!==1||a[0]!==top.next||top.next>=top.count)return blocked('invalid-branch-order',i);top.next++;top.hasBranch=true}
   else{if(a.length||top.next!==top.count)return blocked('unclosed-or-incomplete-choice',i);stack.pop()}
   inText=false;continue;
  }
  if(c.indent!==depth||(top&&!top.hasBranch))return blocked('malformed-choice-nesting',i);
  if(c.code===401){if(!inText||a.length!==1||!text(a[0]))return blocked('invalid-text',i);continue}
  inText=false;
  if(c.code===0){if(a.length||depth!==0||i!==cmd.length-1)return blocked('invalid-end',i);continue}
  if(c.code===101){if(a.length||cmd[i+1]?.code!==401)return blocked('missing-or-invalid-text',i);inText=true;continue}
  if(c.code===102){if(a.length!==1||!Array.isArray(a[0])||a[0].length<2||a[0].length>8||!a[0].every(x=>text(x,256)))return blocked('invalid-choice',i);stack.push({count:a[0].length,next:0,hasBranch:false});continue}
  if(c.code===121){if(a.length!==3||!n(a[0],1)||a[0]!==a[1]||![0,1].includes(a[2]))return blocked('unsupported-switch',i);continue}
  if(c.code===122){if(a.length!==5||!n(a[0],1)||a[0]!==a[1]||a[2]!==0||a[3]!==0||!n(a[4]))return blocked('unsupported-variable',i);continue}
  if(c.code===230){if(a.length!==1||!n(a[0],1,120))return blocked('unsupported-wait',i);continue}
  if(c.code===356||c.code===357){const result=plugin(c);if(result.reason)return blocked(result.reason,i);plans.set(i,result);continue}
  if(c.code===355||c.code===655)return blocked('arbitrary-script-forbidden',i);
  if([231,241,245,249,250,261].includes(c.code))return blocked(p.protectedMedia?'protected-media':'media-not-supported',i);
  return blocked('unknown-event-command',i);
 }
 if(stack.length||cmd.at(-1).code!==0)return blocked('unclosed-choice-or-missing-end',cmd.length-1);
 const digest=await sha(p);
 let current;
 function advance(){
  for(let budget=0;budget<=cmd.length;budget++){
   const c=cmd[state.pc],a=c.parameters;
   switch(c.code){
    case 0:current={kind:'end'};return;
    case 101:{const lines=[];while(cmd[state.pc+1]?.code===401)lines.push(cmd[++state.pc].parameters[0]);state.pc++;current={kind:'say',text:lines.join('\n')};return}
    case 102:current={kind:'choice',options:a[0].slice(),indent:c.indent};return;
    case 402:if(state.branch[c.indent]!==a[0]){
      do{state.pc++}while(!(cmd[state.pc].indent===c.indent&&[402,404].includes(cmd[state.pc].code)));continue}break;
    case 404:delete state.branch[c.indent];break;
    case 121:state.switches[a[0]]=a[2]===0;break;
    case 122:state.variables[a[0]]=a[4];break;
    case 230:state.clock+=a[0];state.pc++;current={kind:'wait',frames:a[0]};return;
    case 356:case 357:{const h=plans.get(state.pc);(h.command==='Equip'?state.equipment:state.variables)[h.id]=h.value;break}
   }
   state.pc++;
  }
  throw Error('runtime-budget');
 }
 function input(value){if(state.inputs.length>=1000)throw Error('input-budget');
  if(current.kind==='choice'){if(!n(value,0,current.options.length-1))throw Error('invalid-choice');state.branch[current.indent]=value;state.pc++}
  else if((current.kind==='say'||current.kind==='wait')&&value===null){}
  else throw Error('invalid-next');
  state.inputs.push(value);advance();
 }
 advance();
 const snapshot=()=>JSON.parse(JSON.stringify(state));
 const save=async()=>({schema:'galweb-rpg-lab@2',id:p.id,engine:p.engine,version:p.version,revision:p.revision,digest,inputs:[...state.inputs],pc:state.pc,stateDigest:await sha({state:snapshot(),current})});
 if(restore!==null){
  if(!exact(restore,'schema,id,engine,version,revision,digest,inputs,pc,stateDigest')||restore.schema!=='galweb-rpg-lab@2'||restore.id!==p.id||restore.engine!==p.engine||restore.version!==p.version||restore.revision!==p.revision||restore.digest!==digest||!Array.isArray(restore.inputs)||restore.inputs.length>1000||!restore.inputs.every(x=>x===null||n(x,0,7)))return blocked('save-project-mismatch');
  replay=restore.inputs;
 }
 try{for(const value of replay)input(value)}catch{return blocked('invalid-replay')}
 if(restore!==null){const actual=await save();if(current.kind==='wait'||restore.pc!==actual.pc||restore.stateDigest!==actual.stateDigest)return blocked('save-state-mismatch')}
 return {state,get current(){return current},input,save,digest};
}
