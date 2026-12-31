// SPDX-License-Identifier: GPL-3.0-only
// Copyright (C) 2026 GalWeb contributors
export function fixture(engine){
 const version=engine==='MV'?'1.6.2':'1.9.0';
 const c=(code,parameters=[],indent=0)=>({code,parameters,indent});
 const plugin=(value)=>engine==='MV'?c(356,['GalWebLab Equip 1 '+value],1):c(357,['GalWebLab','Equip','Equip',{id:'1',value:String(value)}],1);
 return {id:'original-lab-'+engine,revision:1,engine,version,map:1,event:1,page:0,protectedMedia:false,plugins:[{name:'GalWebLab',version:'1.0.0',enabled:true}],commands:[
 c(101),c(401,['A quiet workshop opens. Choose a toolkit.']),c(102,[['Copper','Glass']]),
 c(402,[0]),plugin(10),c(121,[1,1,0],1),c(402,[1]),plugin(20),c(122,[2,2,0,0,7],1),
 c(404),c(230,[6]),c(101),c(401,['The toolkit has been recorded.']),c(0)]};
}

