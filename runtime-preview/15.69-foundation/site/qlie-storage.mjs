// SPDX-License-Identifier: GPL-3.0-only
import {connect} from './broker.mjs'
onmessage=async ({data})=>{
  try {await connect(data.namespace,data.port);postMessage(true)}
  catch{postMessage(false)}
}