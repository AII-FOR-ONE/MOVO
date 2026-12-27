import {colors} from './orders.js'

export function pinName(id){
 if(id.startsWith('GND'))return 'GND'
 if(id.startsWith('IO'))return 'ขา '+id.slice(2)
 if(id.startsWith('+'))return '+ '+id.slice(1)
 if(id.startsWith('−'))return '− '+id.slice(1)
 return id
}

// Positions in millimetres in the same orthographic frame as art/render.py
export function layout(portrait){
 const [w,h,x0,y0,scale,xB,yB]=portrait?[800,868,72,0,656/79,0,498]:[1720,610,0,5,10,910,124]
 const pins={}
 function unoPin(name,x,y){
  pins[name]=[x0+(x+8.5)*scale,y0+(56.5-y)*scale]
 }
 for(let i=0;i<14;i++)unoPin('IO'+i,i<8?63.5-i*2.54:41.656-(i-8)*2.54,50.8)
 unoPin('GND',40.64,2.54)
 for(const [i,label] of ['SCL','SDA','AREF','GND¹'].entries())unoPin(label,18.796+i*2.54,50.8)
 for(const [i,label] of ['NC','IOREF','RESET','3.3V','5V','GND²','GND³','Vin'].entries()){
  if(i!==5)unoPin(label,27.94+2.54*i,2.54)
 }
 for(let i=0;i<6;i++)unoPin('Analog '+i,50.8+2.54*i,2.54)
 for(let i=0;i<16;i++){
  Array.from('ABCDE−+').forEach((r,j)=>pins[r+(i+1)]=[xB+70+44*i,yB+[56,100,144,188,232,292,336][j]])
 }
 return {w,h,pins,portrait,x0,y0,scale,xB,yB}
}
const round=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const stroke=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`
const defs=`<defs>
 <linearGradient id="ceramic" x2="0" y2="1"><stop stop-color="#ba844d"/><stop offset=".32" stop-color="#fff5cf"/><stop offset=".9" stop-color="#b6804c"/><stop offset="1" stop-color="#7d5035"/></linearGradient>
 <radialGradient id="bulb" cx=".32" cy=".24" r=".78"><stop stop-color="white"/><stop offset=".22" stop-color="white" stop-opacity=".35"/><stop offset=".51" stop-opacity=".02"/><stop offset=".86" stop-opacity=".35"/><stop offset="1" stop-opacity=".6"/></radialGradient>
 </defs>`
function connector(x,y){
 return `<g transform="translate(${x},${y})"><rect x="-9" y="-10" width="18" height="22" rx="2.5" fill="#10121a" stroke="#393c42" stroke-width="1.5"/>${round(0,-1,6,'#151921')}</g>`
}
function part(s,layout){
 const {pins,xB,portrait}=layout
 const {a,b,type,part}=s
 let [x,y]=pins[a], [u,v]=pins[b]
 const mid=(x+u)/2
 if(type==='wire'){
  const source=p=>p.startsWith('GND')||p.startsWith('IO')
  const src=source(a)?a:b
  if(source(b)&&!source(a)){[x,y,u,v]=[u,v,x,y]}
  const ground=src.startsWith('GND')&&y>350&&/^[−+]\d+$/.test(source(a)?b:a)
  const signal=src.startsWith('IO')&&/^[A-E]\d+$/.test(source(a)?b:a)
  let d='M'+x+' '+y
  if(ground){
   d+=portrait?` C${x} 507 809 411 809 590 S826 ${v} ${u} ${v}`:` C${x+80} 630 ${u} 608 ${u} ${v}`
  }else if(signal){
   const j=Math.floor((u-xB-70)/132)
   d+=portrait?` C${x} 220 ${u+22} 335 ${u+22} 490 Q${u+22} 526 ${u} ${v}`:` C${x+8} ${2+j*5} ${u} ${36+j*6} ${u} ${v}`
  }else{
   const dy=Math.min(85,Math.abs(x-u)*.35)
   d+=` Q${mid+Math.min(45,Math.abs(y-v)*.45)} ${(y+v)/2-dy} ${u} ${v}`
  }
  const color=signal?['#ed4336','#f7a713','#108ae7','#17ac7f','#ac4fef'][Math.floor((u-xB-70)/132)%5]:'#262933'
  return `<g transform="translate(4,7)">${stroke(d,'#08121d66',17)}</g>${connector(x,y)}${connector(u,v)}${stroke(d,'#17191ccd',14)}${stroke(d,color,11)}<g transform="translate(-1.75,-2)" opacity=".4">${stroke(d,'white',2.2)}</g>`
 }
 let body=''
 if(type==='r'){
  body='<rect x="-18" y="-11" width="36" height="22" rx="8" fill="url(#ceramic)"/>'+['#fa6308','#fa6308','#643516','#d5af37'].map((c,i)=>stroke('M'+(-12+i*7.6)+' -9 v18',c,3.9)).join('')
 }else if(type==='led'){
  body=round(0,0,20,'#454443')+round(0,-2,19,colors[part][1])+round(0,-2,19,'url(#bulb)')+round(-6,-11,3.6,'#fff')
 }else if(type==='tone'){
  body=round(0,0,28,'#14151a')+round(0,-3,25,'#303238')+round(0,-3,7,'#070810')+'<text x="-22" y="0" fill="white">+</text>'
 }else{
  body='<rect x="-24" y="-22" width="48" height="44" rx="5" fill="#9fa1a3" stroke="#3d4046" stroke-width="3"/>'+round(0,0,17,'#801f15')+round(0,-4,16,'#ff4326')+round(0,-4,16,'url(#bulb)')
 }
 const angle=Math.atan2(v-y,u-x)*180/Math.PI
 const polarity=['led','tone'].includes(type)?'<g transform="translate(-20,-18)"><circle r="8" fill="#15222b"/><path stroke="#fff" stroke-width="2.4" d="M-5 0h10M0 -5v10"/></g>':''
 return `<g data-part="${a}">${stroke('M'+x+' '+y+' L'+u+' '+v,'#35393e',8)}${stroke('M'+x+' '+(y-1)+' L'+u+' '+(v-1),'#d6d8dc',4)}<g transform="translate(${mid},${(y+v)/2}) rotate(${angle})">${body}${polarity}</g></g>`
}
export function renderBoard(box,done,target,origin,hints,preview,highlight=-1){
 const {scale,pins,w,h}=box
 let mark=''
 if(target&&hints){
  const [x,y]=pins[target]
  mark=`<g class="target" transform="translate(${x},${y})">${round(0,0,27,'#ffc73580')}${round(0,0,20,'#161b22')}${round(0,0,17,'#ffcb35')}${round(0,0,8,'#282018')}</g>`
 }
 if(origin){
  const [x,y]=pins[origin]
  mark+=round(x,y,14,'#12181f')+round(x,y,11,'#27f7c2')
 }
 if(done[highlight]){
  for(const endpoint of [done[highlight].a,done[highlight].b]){
   const [x,y]=pins[endpoint]
   mark+=`<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#ff5349" stroke-width="5"/>`
  }
 }
 const buttons=preview?'':Object.entries(pins).map(([key,[x,y]])=>{
  const size=key.match(/^[A-E−+]\d+$/)?44:2.54*scale
  return `<button class="pin ${key===target&&hints?'magnet':''}" aria-label="${pinName(key)}" data-act="pin-${key}" style="left:${100*x/w}%;top:${100*y/h}%;width:${100*size/w}%;height:${100*size/h}%"></button>`
 }).join('')
 return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${defs}
 ${done.map((s,i)=>s?`<g class="${highlight===i?'fault':''}">${part(s,box)}</g>`:'').join('')}${mark}</svg>${buttons}`
}
