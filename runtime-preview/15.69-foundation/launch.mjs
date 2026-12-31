// SPDX-License-Identifier: GPL-3.0-only
import {launch} from './serve.mjs'
const args=process.argv.slice(2)
if(args.length>1||args[0]&&!/^\d{4,5}$/.test(args[0]))throw Error('Usage: node launch.mjs [port]')
const session=await launch(args.length?Number(args[0]):31979)
console.log(session.url)
console.log('Original browser fixture only; no commercial input or QLIE archive access.')
process.once('SIGINT',()=>session.close().then(()=>process.exit(0)))

