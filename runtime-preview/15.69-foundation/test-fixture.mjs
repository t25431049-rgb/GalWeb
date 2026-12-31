// SPDX-License-Identifier: GPL-3.0-only
// Optional independent browser test; all artifacts from authored fixture only.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {launch} from './serve.mjs'
import {inspect} from './origin.mjs'
const [lib,chrome,portArg]=process.argv.slice(2)
if(!lib||!chrome)throw Error('Pass locally available Playwright module directory and Chromium executable')
const {chromium}=createRequire(import.meta.url)(resolve(lib)),port=Number(portArg||31979)
assert.throws(()=>inspect(),/not included/)
const app=await launch(port),origin=app.url
let browser;const result={originalOnly:true,external:0,media:0,errors:0}
try{
 browser=await chromium.launch({executablePath:resolve(chrome),args:['--disable-sync','--disable-background-networking','--disable-extensions','--disable-default-apps']})
 result.browser=browser.version()
 const ctx=await browser.newContext()
 await ctx.route('**/*',r=>{if(['media','image'].includes(r.request().resourceType())){result.media++;return r.abort()}if(!r.request().url().startsWith(origin)){result.external++;return r.abort()}return r.continue()})
 ctx.on('page',p=>p.on('pageerror',()=>result.errors++))
 const open=async()=>{let p=await ctx.newPage();await p.goto(origin);return p}
 let p=await open();await p.locator('body[data-state="start"]').waitFor()
 await p.locator('#blue').click();await p.locator('body[data-state="blue"]').waitFor()
 await p.locator('#save').click();await p.locator('#status').getByText('Saved',{exact:true}).waitFor()
 await p.locator('#amber').click();await p.locator('body[data-state="amber"]').waitFor()
 await p.locator('#load').click();await p.locator('body[data-state="blue"]').waitFor()
 assert.equal(await p.locator('#status').textContent(),'Restored')
 const peer=await open();await peer.locator('#status').getByText('Fixture operation unavailable or storage lock already held.',{exact:true}).waitFor();result.lockRejected=true;await peer.close()
 assert.equal(await p.evaluate(()=>fetch('/session/private').then(r=>r.status)),403);result.privateRouteRejected=true
 await p.close();await new Promise(r=>setTimeout(r,300));p=await open();await p.locator('body[data-state="start"]').waitFor()
 await p.locator('#load').click();await p.locator('body[data-state="blue"]').waitFor();result.restoreAfterClose=true
 assert.equal(await p.locator('#status').textContent(),'Restored')
 assert.equal(result.errors+result.external+result.media,0);result.commercialArchive=false;console.log(JSON.stringify(result))
}finally{if(browser)await browser.close();await app.close()}

