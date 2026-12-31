// SPDX-License-Identifier: GPL-3.0-only
import {fixture} from './fixture.mjs'
import {writeFileSync} from 'node:fs'
export function sample(name,a,b){
return {'first.ks':'*start\n[cm]\n'+name+'[r]\n[link target=*go]New Game[endlink][r]\n[link target=*resume]Continue[endlink][r]\n[s]\n*resume\n[load place=1]\n[s]\n*go\n[jump storage=relay.ks target=*select]\n',
'relay.ks':'*select\n[cm]\nChoose a route[r]\n[link target=*north]'+a+'[endlink][r]\n[link target=*south]'+b+'[endlink][r]\n[s]\n'+['north','south'].map((key,i)=>'*'+key+'|'+key+'\n[cm]\n'+(i?b:a)+' - arrived[r]\n[link target=*save]Save[endlink][r]\n[link target=*finish]Walk on[endlink][r]\n[s]\n').join('')+'*save\n[save place=1]\n[cm]\nBack at the station[r]\n[link target=*title]Return[endlink][r]\n[s]\n*title\n[jump storage=first.ks target=*start]\n*finish\n[cm]\nThe road is clear.[r]\n[s]\n'}
}
if(process.argv.includes('--write')){
 for(const [k,v] of Object.entries(sample('River Station','North pier','South pier')))writeFileSync('samples/河港 目录/data/scenario/'+k,v,{flag:'wx'})
 writeFileSync('samples/列车 XP3/data.xp3',fixture({files:sample('Lantern Express','Hill stop','Lake stop')}),{flag:'wx'})
}