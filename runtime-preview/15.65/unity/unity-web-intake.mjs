// Copyright (C) 2026 GalWeb contributors
// SPDX-License-Identifier: GPL-3.0-only
// STATIC-ONLY candidate. No HTTP listener, browser launch, execution or network.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const TEXT_MAX=1024*1024, FILE_MAX=64*1024*1024, TOTAL_MAX=128*1024*1024, FILE_COUNT=128;
const MIME={'.html':'text/html;charset=utf-8','.js':'application/javascript','.json':'application/json','.wasm':'application/wasm','.data':'application/octet-stream','.mem':'application/octet-stream','.unityweb':'application/octet-stream','.css':'text/css;charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain;charset=utf-8','.bin':'application/octet-stream','.bundle':'application/octet-stream'};
const fail=(code)=>Object.assign(new Error(code),{code});
const eq=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b;
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const shaOk=/^[a-f0-9]{64}$/;
const codes=new Set(['ROOT_ABSOLUTE_LOCAL_REQUIRED','ROOT_REDIRECT','REPARSE_OR_NETWORK','HARDLINK','PATH_ESCAPE','INVALID_PATH','MISSING_MEMBER','WRONG_TYPE','INPUT_CHANGED','TEXT_LIMIT','HASH_BUDGET','FILE_LIMIT','UNKNOWN_TEMPLATE','MULTIPLE_CALLS','EXTERNAL_LINK','DUPLICATE_FIELD','DYNAMIC_DECLARATION','MISSING_DECLARATION','UNKNOWN_FIELD','INVALID_JSON','INVALID_ENCODING','COMPRESSION_HEADER','WASM_HEADER','UNSUPPORTED_TYPE','STREAMING_NOT_DECLARED','STREAMING_TYPE','SYNTAX','NO_WEB_ENTRY','ROOT_IO','IO']);
function publicCode(e){return codes.has(e?.code)?e.code:'IO'}
function localChain(abs){
 // On Windows ask the OS for the drive type and every component's ReparsePoint attribute.
 // Fixed command and single environment value; no command is constructed from a path.
 if(process.platform==='win32'){
  if(!/^[A-Za-z]:\\/.test(abs)||abs.startsWith('\\\\'))throw fail('ROOT_ABSOLUTE_LOCAL_REQUIRED');
  const script='try {$p=[IO.Path]::GetFullPath($env:GALWEB_V2_CHECK_PATH);$r=[IO.Path]::GetPathRoot($p);$d=[IO.DriveInfo]::new($r);if($d.DriveType -ne [IO.DriveType]::Fixed){exit 3};$q=$r;$parts=@($p.Substring($r.Length).Split([char]92,[System.StringSplitOptions]::RemoveEmptyEntries));$i=Get-Item -LiteralPath $q -Force -ErrorAction Stop;if(($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){exit 4};foreach($part in $parts){$q=[IO.Path]::Combine($q,$part);$i=Get-Item -LiteralPath $q -Force -ErrorAction Stop;if(($i.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){exit 4}};exit 0}catch{exit 5}';
  const p=spawnSync(path.join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,GALWEB_V2_CHECK_PATH:abs},windowsHide:true,stdio:'ignore',timeout:10000});
  if(p.status!==0)throw fail('REPARSE_OR_NETWORK');
 }else if(process.platform==='linux'){
  // Fail closed for unfamiliar/network filesystem types.
  const t=fs.statfsSync(abs,{bigint:true}).type;
  if(![0xef53n,0x01021994n,0x58465342n,0x9123683en,0x794c7630n].includes(t))throw fail('REPARSE_OR_NETWORK');
 }else throw fail('REPARSE_OR_NETWORK');
 let p=abs;for(;;){const s=fs.lstatSync(p);if(s.isSymbolicLink()||!eq(fs.realpathSync.native(p),p))throw fail('ROOT_REDIRECT');const next=path.dirname(p);if(next===p)break;p=next}
}
function safeRoot(input){
 if(typeof input!=='string'||!path.isAbsolute(input)||input.startsWith('\\\\')||input.startsWith('//')||process.platform==='win32'&&!/^[A-Za-z]:[\\/]/.test(input))throw fail('ROOT_ABSOLUTE_LOCAL_REQUIRED');
 const root=path.resolve(input);
 if(root===path.parse(root).root)throw fail('ROOT_ABSOLUTE_LOCAL_REQUIRED');localChain(root);if(!fs.lstatSync(root).isDirectory())throw fail('ROOT_ABSOLUTE_LOCAL_REQUIRED');return root;
}
function rel(raw,base=''){
 if(typeof raw!=='string'||!raw.length||raw.length>1024)throw fail('INVALID_PATH');
 if(/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(raw))throw fail('EXTERNAL_LINK');
 if(raw.startsWith('./'))raw=raw.slice(2);
 if(/[\\?#\x00-\x1f\x7f]/.test(raw)||/%(?:2f|5c|00|25)/i.test(raw))throw fail('INVALID_PATH');
 let v;try{v=decodeURIComponent(raw)}catch{throw fail('INVALID_PATH')}
 if(v.split('/').some(x=>!x||x==='.'||x==='..'||/[<>:"|?*#%\\\x00-\x1f\x7f]/.test(x)||/[. ]$/.test(x)||/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(x)))throw fail('INVALID_PATH');
 return [base,v].filter(Boolean).join('/');
}
function pathPart(root,p){const a=path.join(root,...p.split('/'));if(!eq(a.slice(0,root.length+1),root+path.sep))throw fail('PATH_ESCAPE');return a}
function snapshot(root,p,{full=false,text=false,hashing=false,budget}){
 const abs=pathPart(root,p);localChain(path.dirname(abs));let before;
 try{before=fs.lstatSync(abs,{bigint:true})}catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')throw fail('MISSING_MEMBER');throw e}
 if(!before.isFile())throw fail('WRONG_TYPE');if(before.nlink!==1n)throw fail('HARDLINK');localChain(abs);
 const size=Number(before.size);if(!Number.isSafeInteger(size)||size<1)throw fail('WRONG_TYPE');
 const length=full||hashing?size:Math.min(size,8);
 if(text&&size>TEXT_MAX)throw fail('TEXT_LIMIT');if((hashing||full)&&size>FILE_MAX||budget.used+length>TOTAL_MAX)throw fail('HASH_BUDGET');
 budget.used+=length;
 const fd=fs.openSync(abs,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));
 try{
  const equal=(x,y)=>x.isFile()&&x.dev===y.dev&&x.ino===y.ino&&x.size===y.size&&x.nlink===1n&&x.mtimeNs===y.mtimeNs&&x.ctimeNs===y.ctimeNs;
  const start=fs.fstatSync(fd,{bigint:true});if(!equal(start,before))throw fail('INPUT_CHANGED');
  const bytes=Buffer.alloc(length);let pos=0;while(pos<length){const n=fs.readSync(fd,bytes,pos,length-pos,pos);if(!n)throw fail('INPUT_CHANGED');pos+=n}
  if(!equal(fs.fstatSync(fd,{bigint:true}),start)||!equal(fs.lstatSync(abs,{bigint:true}),start))throw fail('INPUT_CHANGED');
  // No handle ever escapes, no path is re-opened for hosting.
  return {size,bytes,sha256:hashing?hash(bytes):null};
 }finally{fs.closeSync(fd)}
}
function encoding(p){const low=p.toLowerCase(),ext=path.posix.extname(low),enc=ext==='.gz'?'gzip':ext==='.br'?'br':null;return {mime:MIME[path.posix.extname(enc?low.slice(0,-ext.length):low)]??null,encoding:enc,compression:ext==='.unityweb'?'unityweb-fallback':enc??'none'}}
function tokenize(s){
 let i=0,ts=[];
 while(i<s.length){
  if(/\s/.test(s[i])){i++;continue}
  if(s.startsWith('//',i)){i=s.indexOf('\n',i);if(i<0)break;continue}
  if(s.startsWith('/*',i)){const z=s.indexOf('*/',i+2);if(z<0)throw fail('SYNTAX');i=z+2;continue}
  if(s[i]==='"'||s[i]==="'"){let q=s[i++],v='';while(i<s.length&&s[i]!==q){if(s[i]==='\\'||s[i]==='\n'||s[i]==='\r')throw fail('DYNAMIC_DECLARATION');v+=s[i++]}if(s[i++]!==q)throw fail('SYNTAX');ts.push({type:'string',v});continue}
  const m=/^[A-Za-z_$][A-Za-z0-9_$]*/.exec(s.slice(i));if(m){ts.push({type:'id',v:m[0]});i+=m[0].length;continue}
  const n=/^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?/.exec(s.slice(i));if(n){ts.push({type:'number',v:n[0]});i+=n[0].length;continue}
  if('{}[]().,;:=+'.includes(s[i])){ts.push({type:'punct',v:s[i++]});continue}
  throw fail('UNKNOWN_TEMPLATE');
 }return ts;
}
const FIELDS=new Set(['dataUrl','frameworkUrl','codeUrl','streamingAssetsUrl','symbolsUrl','companyName','productName','productVersion','unityVersion','matchWebGLToCanvasSize','devicePixelRatio','showBanner']);
const LEGACY_FIELDS=new Set(['dataUrl','wasmCodeUrl','wasmFrameworkUrl','wasmMemoryUrl','asmCodeUrl','asmFrameworkUrl','asmMemoryUrl','streamingAssetsUrl','symbolsUrl','productName','companyName','productVersion','unityVersion','TOTAL_MEMORY','graphicsAPI','splashScreenStyle','backgroundColor','developmentBuild','multithreading','useWasm','webglContextAttributes']);
const URL_KEYS=new Set(['dataUrl','frameworkUrl','codeUrl','wasmCodeUrl','wasmFrameworkUrl','wasmMemoryUrl','asmCodeUrl','asmFrameworkUrl','asmMemoryUrl','symbolsUrl']);
function strictTemplate(src,externalLoader){
 const ts=tokenize(src),variables=new Map(),configuration=new Map();let i=0;
 const value=()=>ts[i]?.v,take=x=>{if(value()!==x)throw fail('UNKNOWN_TEMPLATE');i++},id=()=>{const t=ts[i++];if(t?.type!=='id')throw fail('SYNTAX');return t.v};
 const literal=()=>{let v='';for(;;){const t=ts[i++];if(t?.type==='string')v+=t.v;else if(t?.type==='id'&&typeof variables.get(t.v)==='string')v+=variables.get(t.v);else throw fail('DYNAMIC_DECLARATION');if(value()!=='+')return v;i++}};
 const getElement=()=>{take('document');take('.');const method=id();if(!['getElementById','querySelector'].includes(method))throw fail('UNKNOWN_TEMPLATE');take('(');const key=literal();take(')');if(!/^[#A-Za-z0-9_-]+$/.test(key))throw fail('UNKNOWN_TEMPLATE');return key.replace(/^#/,'')};
 const parseConfig=()=>{take('{');while(value()!=='}'){const k=ts[i++];if(!k||!['id','string'].includes(k.type)||!FIELDS.has(k.v))throw fail('UNKNOWN_FIELD');if(configuration.has(k.v))throw fail('DUPLICATE_FIELD');take(':');
  let v;if(['matchWebGLToCanvasSize','devicePixelRatio'].includes(k.v)){const t=ts[i++];if(t?.type==='number')v=Number(t.v);else if(['true','false'].includes(t?.v))v=t.v==='true';else throw fail('DYNAMIC_DECLARATION')}
  else if(k.v==='showBanner')throw fail('UNKNOWN_TEMPLATE');else v=literal();
  configuration.set(k.v,v);if(value()===','){i++;if(value()==='}')break;}else break}take('}')};
 if(ts.filter(t=>t.type==='id'&&t.v==='createUnityInstance').length+ts.filter(t=>t.type==='id'&&t.v==='instantiate').length>1)throw fail('MULTIPLE_CALLS');
 if(value()==='UnityLoader'){
  if(!externalLoader||!/(?:^|\/)UnityLoader\.js$/i.test(externalLoader))throw fail('UNKNOWN_TEMPLATE');
  take('UnityLoader');take('.');take('instantiate');take('(');const element=literal();take(',');const manifest=literal();if(value()===','){i++;take('{');take('}')}take(')');if(value()===';')i++;if(i!==ts.length)throw fail('UNKNOWN_TEMPLATE');return {family:'legacy-json',element,manifest};
 }
 // Only declarations of buildUrl, loaderUrl, canvas, config are accepted, one assignment each.
 while(['const','let','var'].includes(value())){
  i++;const name=id();if(variables.has(name)||!['buildUrl','loaderUrl','canvas','config'].includes(name))throw fail('DYNAMIC_DECLARATION');take('=');
  if(name==='config'){parseConfig();variables.set(name,true)}else if(name==='canvas'){variables.set(name,getElement())}else variables.set(name,literal());
  take(';');
 }
 if(!variables.has('config'))throw fail('MISSING_DECLARATION');
 // Direct loader tag only: dynamic script insertion and callbacks intentionally unsupported.
 if(!externalLoader||! /\.loader\.js$/i.test(externalLoader))throw fail('UNKNOWN_TEMPLATE');
 if(variables.has('loaderUrl')&&rel(variables.get('loaderUrl'))!==rel(externalLoader))throw fail('DYNAMIC_DECLARATION');
 take('createUnityInstance');take('(');let element;
 if(value()==='canvas'){take('canvas');element=variables.get('canvas');if(!element)throw fail('MISSING_DECLARATION')}else element=getElement();
 take(',');take('config');take(')');if(value()===';')i++;if(i!==ts.length)throw fail('UNKNOWN_TEMPLATE');
 return {family:'modern-config',element,configuration};
}
function parseLegacy(text){
 // JSON.parse silently accepts duplicate keys, so independently parse the object structure and reject dupes everywhere.
 let i=0;const ws=()=>{while(/\s/.test(text[i]??''))i++};
 function str(){ws();if(text[i]!=='"')throw fail('INVALID_JSON');const start=i++;while(i<text.length){if(text[i]==='\\'){i+=2;continue}if(text[i++]==='"'){try{return JSON.parse(text.slice(start,i))}catch{throw fail('INVALID_JSON')}}}throw fail('INVALID_JSON')}
 function read(depth=0){if(depth>20)throw fail('INVALID_JSON');ws();if(text[i]==='{'){i++;const o=Object.create(null),seen=new Set();ws();if(text[i]==='}'){i++;return o}for(;;){const k=str();if(seen.has(k))throw fail('DUPLICATE_FIELD');seen.add(k);ws();if(text[i++]!==':')throw fail('INVALID_JSON');o[k]=read(depth+1);ws();const c=text[i++];if(c==='}')return o;if(c!==',')throw fail('INVALID_JSON')}}
 if(text[i]==='['){i++;const a=[];ws();if(text[i]===']'){i++;return a}for(;;){a.push(read(depth+1));ws();const c=text[i++];if(c===']')return a;if(c!==',')throw fail('INVALID_JSON')}}
 if(text[i]==='"')return str();const m=/^(true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(i));if(!m)throw fail('INVALID_JSON');i+=m[0].length;return JSON.parse(m[0])}
 const j=read();ws();if(i!==text.length||!j||Array.isArray(j)||typeof j!=='object')throw fail('INVALID_JSON');const m=new Map(Object.entries(j));for(const k of m.keys())if(!LEGACY_FIELDS.has(k))throw fail('UNKNOWN_FIELD');return m;
}
function attr(tag,k){const m=new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27)','i').exec(tag);return m?.[1]??m?.[2]}
function htmlDeclaration(html){
 html=html.replace(/<!--[\s\S]*?-->/g,'');
 if(/<(?:base|iframe|frame|object|embed|form|svg|math)\b|\bon[a-z]+\s*=|\bhttp-equiv\s*=|\bsrcset\s*=|\bstyle\s*=/i.test(html))throw fail('UNKNOWN_TEMPLATE');
 let loader=null,inline=null;
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  const a=m[1].trim(),src=attr(a,'src');
  if(src!==undefined){if(loader||m[2].trim()||!/^src\s*=\s*(?:"[^"]*"|'[^']*')$/i.test(a))throw fail('UNKNOWN_TEMPLATE');loader=src}
  else{if(a||inline!==null)throw fail('UNKNOWN_TEMPLATE');inline=m[2]}
 }
 if(inline===null||!loader)throw fail('UNKNOWN_TEMPLATE');
 const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'');
 if(/<script\b|<\/script\b/i.test(markup))throw fail('UNKNOWN_TEMPLATE');
 // Strict profile does not fetch template CSS/images/audio or permit unreviewed document links.
 if(/<(?:link|img|source|video|audio)\b|\b(?:href|src)\s*=/i.test(markup))throw fail('UNKNOWN_TEMPLATE');
 return {loader:rel(loader),inline,markup};
}
const decode=b=>{try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch{throw fail('INVALID_ENCODING')}};
export function probeUnity(input,{hash:hashing=false,streaming=[]}={}){
 const files=new Map(),diagnostics=[],budget={used:0},capabilities={staticIntake:true,webVersion:'unknown',runtimeVerified:false,conversion:false,host:false,approvedLoopback:false};
 let root,metadata={},streamRoot=null;
 const diag=(severity,code,ref=null)=>diagnostics.push({severity,code,...(ref?{field:ref}:{})});
 const report=()=>{const status=diagnostics.some(d=>d.severity==='error')?'blocked':'needs-review',result={schema:2,adapter:'unity-web-intake-static@2',status,capabilities,metadata,diagnostics,files:[...files.values()].map(x=>x.public),bytesRead:budget.used};
 if(hashing&&status==='needs-review'){result.manifest=result.files.map(x=>[x.path,x.bytes,x.sha256]).sort((a,b)=>a[0].localeCompare(b[0]));result.digest=hash(JSON.stringify(result.manifest))}return result};
 function add(p,role,text=false){
  const rawExt=path.posix.extname(p.toLowerCase().replace(/\.(?:gz|br)$/i,''));
const permitted=role==='loader'?['.js']:role==='build-manifest'||role==='symbolsUrl'?['.json']:role==='dataUrl'?['.data','.unityweb']:['frameworkUrl','wasmFrameworkUrl','asmCodeUrl','asmFrameworkUrl'].includes(role)?['.js','.unityweb']:['codeUrl','wasmCodeUrl'].includes(role)?['.wasm','.unityweb']:['wasmMemoryUrl','asmMemoryUrl'].includes(role)?['.mem','.unityweb']:null;
if(permitted&&!permitted.includes(rawExt))throw fail('UNSUPPORTED_TYPE');
if(files.has(p)){const f=files.get(p);if(!f.public.roles.includes(role))f.public.roles.push(role);if(text&&!f.text)throw fail('UNKNOWN_TEMPLATE');return f}
  if(files.size>=FILE_COUNT)throw fail('FILE_LIMIT');const info=encoding(p);if(!info.mime)throw fail('UNSUPPORTED_TYPE');
  const s=snapshot(root,p,{hashing,full:text,text,budget});
  if(info.encoding==='gzip'&&(s.bytes.length<2||s.bytes[0]!==31||s.bytes[1]!==139))throw fail('COMPRESSION_HEADER');
  if(info.mime==='application/wasm'&&!info.encoding&&(s.bytes.length<8||!s.bytes.subarray(0,8).equals(Buffer.from([0,97,115,109,1,0,0,0]))))throw fail('WASM_HEADER');
  const item={text:text?decode(s.bytes):null,public:{path:p,roles:[role],bytes:s.size,...info,...(hashing?{sha256:s.sha256}:{})}};files.set(p,item);return item;
 }
 try{
  root=safeRoot(input);let page;try{page=add('index.html','entry',true)}catch(e){if(e.code==='MISSING_MEMBER')throw fail('NO_WEB_ENTRY');throw e}
  const doc=htmlDeclaration(page.text),parsed=strictTemplate(doc.inline,doc.loader);capabilities.webVersion=parsed.family;
  const element=parsed.element;if(typeof element!=='string'||!element||!/<(?:canvas|div)\b/i.test(doc.markup)||!Array.from(doc.markup.matchAll(/<(?:canvas|div)\b([^>]*)>/gi)).some(m=>attr(m[1],'id')===element))throw fail('UNKNOWN_TEMPLATE');
  add(doc.loader,'loader');let props=parsed.configuration,relation='';
  if(parsed.family==='legacy-json'){const f=rel(parsed.manifest);props=parseLegacy(add(f,'build-manifest',true).text);relation=path.posix.dirname(f)==='.'?'':path.posix.dirname(f)}
  const required=parsed.family==='legacy-json'?(props.has('wasmCodeUrl')?['dataUrl','wasmCodeUrl','wasmFrameworkUrl']:['dataUrl','asmCodeUrl','asmFrameworkUrl']):['dataUrl','frameworkUrl','codeUrl'];
  for(const k of required)if(!props.has(k))throw fail('MISSING_DECLARATION');
  for(const [k,v] of props)if(URL_KEYS.has(k))add(rel(v,relation),k);
  for(const k of ['productVersion','unityVersion'])if(typeof props.get(k)==='string'){const v=props.get(k);if(/^[A-Za-z0-9._+-]{1,80}$/.test(v))metadata[k]=v;else diag('warning','VERSION_UNVERIFIED',k)}
  // No implicit enumeration, no media, executable files or HTML/JS in StreamingAssets.
  if(props.has('streamingAssetsUrl')){streamRoot=rel(props.get('streamingAssetsUrl'),relation);diag('warning','STREAMING_UNMAPPED','streamingAssetsUrl')}
  if(streaming.length>FILE_COUNT)throw fail('FILE_LIMIT');
  const allowed=new Set(['.json','.txt','.bin','.bundle','.data','.unityweb']);
  for(const raw of streaming){if(!streamRoot)throw fail('STREAMING_NOT_DECLARED');const p=rel(raw);if(!p.startsWith(streamRoot+'/'))throw fail('STREAMING_NOT_DECLARED');if(!allowed.has(path.posix.extname(p).toLowerCase()))throw fail('STREAMING_TYPE');add(p,'explicit-streaming-data')}
  diag('warning','LOADER_NOT_EXECUTED');diag('warning','RUNTIME_UNVERIFIED');diag('warning','HOST_DISABLED_SAFETY');if([...files.values()].some(x=>x.public.compression==='br'))diag('warning','BROTLI_SUFFIX_ONLY');
 }catch(e){diag('error',publicCode(e))}
 return report();
}
export async function startUnityServer(){throw fail('HOST_DISABLED_SAFETY')}
function cli(){
 const [cmd,root,...args]=process.argv.slice(2);
 if(cmd==='serve'){console.log(JSON.stringify({status:'blocked',code:'HOST_DISABLED_SAFETY',runtimeVerified:false}));process.exitCode=1;return}
 if(cmd!=='probe'||!root||args.some(x=>x!=='--hash'&&!x.startsWith('--stream='))){console.log(JSON.stringify({status:'blocked',code:'USAGE'}));process.exitCode=2;return}
 const p=probeUnity(root,{hash:args.includes('--hash'),streaming:args.filter(a=>a.startsWith('--stream=')).map(x=>x.slice(9))});console.log(JSON.stringify(p,null,2));if(p.status==='blocked')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)cli();

