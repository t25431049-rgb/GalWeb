// SPDX-License-Identifier: GPL-3.0-only
// Local contract for bounded, stateless GW1. No self-reported string establishes provenance.
const text=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s)
const reject=()=>{throw Error('外部状态不符合 GW1 文本、选项或资源限制。')}
export function validate(v,story){
 if(!v||!['say','choice','end'].includes(v.kind)||!text(v.at,256)||!v.at.trim()||!text(v.speaker,128)||!text(v.text,8192)||
   !Array.isArray(v.options)||v.options.length>32||v.options.some(s=>!text(s,256)||!s.trim())||
   ((v.kind==='choice')!==(v.options.length>0))||v.kind!=='say'&&(v.speaker||v.text)||
   v.background!==null&&(!text(v.background,256)||!Object.hasOwn(story.media,v.background)))reject()
 return v
}
export function matches(story,session,v){
 const op=session.current
 return v.save.at===op.at&&v.kind===op.kind&&v.speaker===(op.speaker||'')&&v.text===(op.text||'')&&
  JSON.stringify(v.options)===JSON.stringify(op.options?.map(o=>o.title)||[])&&
  v.art===(session.background===null?null:story.media[session.background])
}