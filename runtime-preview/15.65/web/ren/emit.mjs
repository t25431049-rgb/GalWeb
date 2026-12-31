// SPDX-License-Identifier: GPL-3.0-only
// Restricted GalWeb data to generated Ren'Py control flow. No source code import.
export function emit({story:s,hash}){
 const data=[],labels=new Map(Object.keys(s.labels).map((k,i)=>[k,'gw_l'+i]))
 if(s.engine!=='renpy'||!labels.has(s.entry)||!/^[\da-f]{64}$/.test(hash)||labels.size>100)throw Error('RenPy bounded entry required')
 const vars=new Map()
 const variable=k=>{if(!vars.has(k))vars.set(k,'gw_v'+vars.size);return vars.get(k)}
 const bool=v=>{if(typeof v!=='boolean')throw Error('boolean only');return v?'True':'False'}
 const val=t=>{if(typeof t!=='string'||t.length>8192)throw Error('text');return data.push(t)-1}
 const target=k=>{if(!labels.has(k))throw Error('label');return labels.get(k)}
 let count=0,stats={}
 const gen=(ops,d=1)=>{
  if(d>12)throw Error('depth limit')
  const pad='    '.repeat(d),lines=[],add=x=>lines.push(pad+x)
  for(const op of ops){
   if(++count>500)throw Error('size limit')
   stats[op.kind]=(stats[op.kind]??0)+1
   add('$ gw_mark('+val(op.at)+')')
   switch(op.kind){
    case 'end':add('$ gw_end()');break
    case 'say':add('$ gw_who = '+val(op.speaker||''));add('gw_tell "T'+val(op.text)+'"');break
    case 'scene':add('$ gw_bg = '+val(op.path));break
    case 'set':add('$ '+variable(op.key)+' = '+bool(op.value));break
    case 'test':
     add('if '+variable(op.key)+' is None:'); add('    $ gw_stop(None)'); add('if '+variable(op.key)+' == '+bool(op.expect)+':')
     lines.push(gen(op.yes,d+1))
     if(op.no.length){add('else:');lines.push(gen(op.no,d+1))}
     break
    case 'choice':
     if(!op.options.length||op.options.length>32)throw Error('choice limit')
     add('menu:')
     for(const opt of op.options){
      add('    "T'+val(opt.title)+'":')
      lines.push(gen(opt.body,d+2))
     }
     break
    case 'go':add('jump '+target(op.label));break
    default:throw Error('unsupported '+op.kind)
   }
  }
  if(!ops.length)add('pass')
  return lines.join('\n')
 }
 const init=new Map(Object.entries(s.initial))
 for(const k of init.keys())variable(k)
 const labelsText=Object.entries(s.labels).map(([k,ops])=>'label '+target(k)+':\n'+gen(ops)).join('\n')
 const reset=[...vars].map(([k,n])=>'    $ '+n+' = '+(init.has(k)?bool(init.get(k)):'None')).join('\n')
 const body=Buffer.from(JSON.stringify(data)).toString('base64')
 const script=[
 'define config.name = "GalWeb GW1"',
 'define config.save_directory = "gw1_'+hash.slice(0,24)+'"',
 'define config.has_sound = False','define config.has_music = False','define config.has_voice = False',
 'define config.autosave_on_choice = False','define config.rollback_enabled = False',
 'define config.screen_width = 640','define config.screen_height = 360',
 'init python:',
 '    import json as gw_json, base64 as gw_b64, emscripten as gw_web',
 '    gw_data = gw_json.loads(gw_b64.b64decode("'+body+'").decode("utf-8"))',
 '    def gw_send(message):',
 '        raw = gw_json.dumps(message, ensure_ascii=True)',
 '        gw_web.run_script_string("window.gwReceive(" + gw_json.dumps(raw) + ")")',
 '    def gw_mark(n):',
 '        global gw_at, gw_ticks',
 '        gw_at = gw_data[n]',
 '        gw_ticks += 1',
 '        if gw_ticks > 512: gw_stop(None)',
 '    def gw_stop(result):',
 '        gw_send(dict(id=gw_req["id"], state=result, trace=gw_trace, ticks=gw_ticks))',
 '        renpy.jump("gw_wait")',
 '    def gw_interact(kind, who="", text="", options=None):',
 '        global gw_index',
 '        gw_trace.append([kind, gw_at])',
 '        if gw_index == len(gw_req["inputs"]):',
 '            gw_stop(dict(kind=kind, at=gw_at, speaker=who, text=text, options=options or [], background=gw_data[gw_bg] if gw_bg is not None else None))',
 '        z = gw_req["inputs"][gw_index]',
 '        gw_index += 1',
 '        if kind=="say" and z is None: return None',
 '        if kind=="choice" and type(z)==int and 0<=z<len(options): return z',
 '        gw_stop(None)',
 '    def gw_tell(what, *args, **kwargs):',
 '        return gw_interact("say", gw_data[gw_who], gw_data[int(what[1:])])',
 '    def gw_menu(items, *args, **kwargs):',
 '        i = gw_interact("choice", options=[gw_data[int(t[1:])] for t,v in items])',
 '        return items[i][1].value',
 '    def gw_end():',
 '        gw_interact("end")',
 '    menu = gw_menu',
 'label main_menu:',
 '    jump start',
 'label start:',
 '    $ gw_send(dict(ready=renpy.version()))',
 'label gw_wait:',
 '    $ gw_req = gw_json.loads(gw_web.run_script_string("window.gwPoll()"))',
 '    if gw_req is None:',
 '        $ renpy.pause(0.04, hard=True)',
 '        jump gw_wait',
 '    $ gw_trace, gw_index, gw_ticks, gw_bg = [], 0, 0, None',
 reset,
 '    jump '+target(s.entry),
 labelsText,''].join('\n')
 return {script,stats}
}
