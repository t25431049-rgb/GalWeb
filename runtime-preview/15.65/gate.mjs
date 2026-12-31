// SPDX-License-Identifier: GPL-3.0-only
import {requireComplete,detect} from './arc/intake.mjs'
import {loadProject,checkRoutes} from './web/core/galweb.mjs'
import {render} from './web/core/src/page.mjs'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import {join,dirname,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {ensure,attributes} from './files.mjs'
import {createHash,randomUUID} from 'node:crypto'
const path=n=>fileURLToPath(new URL(n,import.meta.url))
const c=path('web/core/galweb.mjs')
const run=(file,args)=>spawnSync(process.execPath,[file,...args],{windowsHide:true,encoding:'utf8',timeout:90000,maxBuffer:1048576})
export function metadata(file){
 attributes([file])
 const r=detect(dirname(file),basename(file))
 return {family:r.family,variant:r.variant,reason:r.blocker?.code||'NOT_ADMITTED',nativeRuntime:false,sourceArchiveDecode:false}
}
export function gate(exit,result,dir){
 ensure(exit===0,'交接进程未成功')
 ensure(result?.capability?.handoffReady===true&&!result.blocker,'未取得有效交接确认')
 ensure(requireComplete(dir)===true,'交接未完成')
}
export function handoff(file,session){
 attributes([file,session])
 const out=join(session,'stage-'+randomUUID())
 ensure(!fs.existsSync(out))
 const stage=run(path('arc/cli.mjs'),['stage',dirname(file),basename(file),out])
 let record
 try{record=JSON.parse(stage.stdout)}catch{throw Error('交接进程没有返回合法结果')}
 if(stage.status!==0)throw Error('拒绝交接 · '+(record.blocker?.code||'INCOMPLETE'))
 gate(stage.status,record,out)
 function verify(){
 gate(stage.status,record,out)
 const manifest=JSON.parse(fs.readFileSync(join(out,'project.json'),'utf8'))
 ensure(JSON.stringify(manifest)===JSON.stringify(record.manifest),'清单已变化')
 ensure(manifest.scripts.length===record.inputs.length)
 for(const item of record.inputs){
 ensure(manifest.scripts.includes(item.path)&&createHash('sha256').update(fs.readFileSync(join(out,item.path))).digest('hex')===item.sha256,'文件摘要发生变化')
 }
 }
 verify()
 const routes=run(c,['check',out,'--routes'])
 ensure(routes.status===0,'GalWeb 明文路线检查未通过')
 const {checked}=JSON.parse(routes.stdout)
 ensure(checked?.routes>0,'无可验证路线')
 verify()
 const story=loadProject(out)
 ensure(story.id===record.manifest.id&&JSON.stringify(checkRoutes(story))===JSON.stringify(checked),'交接与运行时结果不一致')
 verify()
 return {html:render(story),summary:record.family+' · 授权明文交接 · '+checked.routes+' 条受限路线',evidence:{family:record.family,stageExit:stage.status,handoffReady:true,complete:true,checked,nativeRuntime:false,sourceArchiveDecode:false}}
}