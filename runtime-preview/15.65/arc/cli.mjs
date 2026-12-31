// SPDX-License-Identifier: GPL-3.0-only
import {detect,admit,stage} from './intake.mjs'
const [op,root,input,out,...rest]=process.argv.slice(2)
try{
 if(rest.length||!root||!input||!['detect','admit','stage'].includes(op)||((op==='stage')!==Boolean(out)))throw Object.assign(new Error('Usage: node cli.mjs detect|admit ROOT INPUT or stage ROOT MANIFEST NEW_OUTPUT'),{code:'USAGE'})
 const result=op==='detect'?detect(root,input):op==='admit'?admit(root,input).record:stage(root,input,out)
 console.log(JSON.stringify(result,null,2));if(result.blocker)process.exitCode=2
}catch(e){console.log(JSON.stringify({family:null,variant:null,inputs:[],blocker:{code:/^(PATH|SIZE|CHANGED|TEXT|MANIFEST|CHECKSUM|PROTECTED_INPUT|NO_VERIFIABLE_ENTRY|STAGE_INCOMPLETE|USAGE)$/.test(e.code||'')?e.code:'REFUSED',reason:/^(PATH|SIZE|CHANGED|TEXT|MANIFEST|CHECKSUM|PROTECTED_INPUT|NO_VERIFIABLE_ENTRY|STAGE_INCOMPLETE|USAGE)$/.test(e.code||'')?e.message:'Input not available or operation refused'},provenance:null,capability:{nativeRuntime:false,sourceArchiveDecode:false,plainHandoff:false},manifest:null},null,2));process.exitCode=2}


