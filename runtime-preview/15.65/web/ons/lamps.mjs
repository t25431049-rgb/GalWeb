// Original procedural art. SPDX-License-Identifier: GPL-3.0-only
export const names=['night','harbor','amber','blue','saved','east','west']
export function draw(stage){
 const w=640,h=480,b=Buffer.alloc(54+w*h*3)
 b.write('BM');b.writeUInt32LE(b.length,2);b.writeUInt32LE(54,10);b.writeUInt32LE(40,14)
 b.writeUInt32LE(w,18);b.writeUInt32LE(h,22);b.writeUInt16LE(1,26);b.writeUInt16LE(24,28)
 const sky=[[35,80,118],[61,80,111],[181,98,48],[32,94,163],[55,124,107],[182,82,63],[44,114,162]][stage]
 const light=stage===3||stage===6?[100,221,255]:[255,213,126]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const off=54+((h-1-y)*w+x)*3
  const mix=y<191?.36+.65*y/190:.39-.27*(y-191)/289+.05*Math.cos(y*2+x*.01)
  let color=sky.map(c=>Math.trunc(c*mix))
  if(y<160&&(x*881+y*967+17*x*y)%1381===0)color=[168,201,222]
  if((x-120)**2+(y-80)**2<24**2)color=[255,238,190]
  if(y<194&&y>180-13*Math.sin(x*.016)-5*Math.sin(x*.06))color=[22,43,59]
  const ax=Math.abs(x-475)
  if(y>=97&&y<200&&ax<13+(y-97)*.13)color=y>=135&&y<154?[182,77,51]:[217,222,209]
  if(y>70&&y<83&&ax<1.7*(y-70)||y>=81&&y<=99&&ax<=19||y>=193&&y<206&&ax<54)color=[12,31,45]
  if(y>=85&&y<=94&&ax<=14)color=light
  if(y>=208&&y<259&&ax<13+Math.sin(y*9)*12&&y%3===1)color=light.map(n=>n>>1)
  if(stage>=5)for(let i=0;i<(stage===5?3:7);i++){
   if((x-69-i*42)**2+(y-211)**2<25)color=light
  }
  b[off]=color[2];b[off+1]=color[1];b[off+2]=color[0]
 }
 return b
}