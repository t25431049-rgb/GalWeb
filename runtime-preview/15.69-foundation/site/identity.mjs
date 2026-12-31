// SPDX-License-Identifier: GPL-3.0-only
// Digest raw File slices in the browser. No source bytes or digests go to the server.
const chunk = 4*1024*1024
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const digest=async bytes=>hex(await crypto.subtle.digest('SHA-256',bytes))
const record=data=>digest(new TextEncoder().encode(JSON.stringify(data)))
function requireOk(ok){if(!ok)throw Error('浏览器文件与当前清单不一致，已停止。')}
export async function identity(data,status=()=>{}){
 const {build,install,layout,selected,project}=data
 requireOk([build,install].every(s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s)))
 requireOk(Array.isArray(selected)&&selected.length>0&&selected.length<=1024&&layout.files.length===selected.length)
 const roots=[], total=layout.files.reduce((sum,[,n])=>sum+n,0)
 requireOk(Number.isSafeInteger(total)&&total>0)
 let bytes=0,last=-1
 for(let i=0;i<selected.length;i++){
  const file=selected[i], [path,size,stamp]=layout.files[i]
  requireOk(file instanceof File && file.name.toLowerCase()===path.split('/').at(-1).toLowerCase() &&
    Number.isSafeInteger(size)&&size>=0&&file.size===size&&Math.abs(file.lastModified-stamp)<=2)
  const chunks=[]
  for(let at=0;at<size;at+=chunk){
   const end=Math.min(at+chunk,size)
   const part=await file.slice(at,end).arrayBuffer()
   requireOk(part.byteLength===end-at)
   chunks.push(await digest(part))
   bytes+=part.byteLength
   const pct=Math.floor(100*bytes/total)
   if(pct!==last){status(pct);last=pct}
  }
  roots.push(await record(['GW-file-v1',path,size,chunk,chunks]))
 }
 requireOk(bytes===total)
 const key=await record(['GalWeb-15.69-browser-v1',build,install,project,layout,roots])
 // Preserve the compiled host's expected prefix. The version lives inside the digest.
 return 'galweb67-'+key
}