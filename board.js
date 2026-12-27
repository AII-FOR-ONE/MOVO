import {colors} from './orders.js'
const pins={},labels=[]
function label(x,y,value,fill='#2d3761',size=22){
 labels.push(`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="middle">${value}</text>`)
}
for(let i=0;i<13;i++){
 const x=90+i*45
 pins[i===12?'GND':'IO'+(i+2)]=[x,188]
 label(x,154,i===12?'GND':i+2,'white',i===12?19:24)
}
for(let i=0;i<16;i++){
 const x=60+i*40
 label(x,299,i+1)
 Array.from('ABCDE−').forEach((row,j)=>{
  const y=j===5?555:325+j*40
  pins[row+(i+1)]=[x,y]
  if(!i)for(const side of [29])label(side,y+7,row,j===5?'#1359be':'#2d3761')
 })
}
const defs=`<defs><linearGradient id="body" x2="0" y2="1"><stop stop-color="#f6c88a"/><stop offset=".28" stop-color="#fff1c2"/><stop offset="1" stop-color="#b58051"/></linearGradient>
<radialGradient id="bulb" cx=".33" cy=".25" r=".78"><stop stop-color="#fff" stop-opacity=".93"/><stop offset=".36" stop-color="#fff" stop-opacity=".1"/><stop offset=".6" stop-opacity=".05"/><stop offset="1" stop-opacity=".52"/></radialGradient></defs>`
const line=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
function piece({a,b,type,part}){
 const [x,y]=pins[a],[u,v]=pins[b],h=(x+u)/2
 if(type==='wire'){
  const ground=a==='GND',signal=a.startsWith('IO')
  const d=ground?`M${x} ${y} C750 204 714 516 ${u} ${v}`:signal?
   `M${x} ${y} C${x} 257 ${u+19} 218 ${u+19} 281 Q${u+19} 308 ${u} ${v}`:`M${x} ${y} Q${x+22} 520 ${u} ${v}`
  const color=ground||!signal?'#31334e':['#ec4f6b','#f49c0f','#843bff','#04ae96','#f0499c'][Math.floor((u-60)/120)]
  return `<g transform="translate(3,5)">${line(d,'#1207254a',14)}</g>`+line(d,'#1c1a39',15)+line(d,color,11)+`<g opacity=".4" transform="translate(-2,-1)">${line(d,'white',2)}</g>`+circle(x,y,9,'#11122f')+circle(u,v,9,'#11122f')
 }
 let body=''
 if(type==='r'){
  body=`<rect x="-17" y="-10" width="34" height="20" rx="6" fill="url(#body)"/>`+['#f86818','#f86818','#703824','#cf9e29'].map((c,i)=>line('M'+(-10+i*6.6)+' -8 v16',c,3.5)).join('')
 }else if(type==='led'){
  body=circle(0,0,19,'#5f5063')+circle(0,-3,18,colors[part][1])+circle(0,-3,18,'url(#bulb)')
 }else if(type==='tone'){
  body=circle(0,0,26,'#12152f')+circle(0,-3,23,'#393c53')+circle(0,-3,8,'#080a13')+'<text x="-20" y="-7" fill="white">+</text>'
 }else{
  body='<rect x="-23" y="-21" width="46" height="42" rx="6" fill="#29253f"/>'+circle(0,0,17,'#9d263b')+circle(0,-4,16,'#ff4352')
 }
 return `<g data-part="${a}">${line('M'+x+' '+y+' H'+u,'#3a3c50',7)}${line('M'+x+' '+(y-1)+' H'+u,'#bec6e0',3)}<g transform="translate(${h},${y})">${body}</g></g>`
}
export function pinName(id){
 if(id.startsWith('IO'))return 'ขา '+id.slice(2)
 if(id.startsWith('−'))return 'ราง − '+id.slice(1)
 return id
}
export function renderBoard(done,target,origin,hint){
 let mark=''
 if(target&&hint){
  const [x,y]=pins[target]
  mark=`<g class="marker" transform="translate(${x},${y})">${circle(0,0,20,'#762def')}${circle(0,0,16,'#c2ff49')}${circle(0,0,7,'#302451')}</g>`
 }
 if(origin){
  const [x,y]=pins[origin]
  mark+=circle(x,y,16,'#7433ff')+circle(x,y,9,'#7cfbff')
 }
 const touch=Object.entries(pins).map(([key,[x,y]])=>`<button class="pin" aria-label="${pinName(key)}" data-act="pin-${key}" style="left:${x/7.2}%;top:${y/6}%;"></button>`).join('')
 return `<svg viewBox="0 0 720 600" aria-hidden="true">${defs}${labels.join('')}${done.map(piece).join('')}${mark}</svg>${touch}`
}
