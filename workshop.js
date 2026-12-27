import {order} from './orders.js'
import {requests} from './customers.js'

export const activities = {
  build:'ต่อวงจร', rush:'งานด่วน', repair:'งานซ่อม', solder:'บัดกรี', signal:'ทดสอบไฟ'
}
const repairs=[2,7,11]
const urgent=[1,5,9,13]
const extras=[
  ['solder',0,1],['signal',0,3],['solder',1,6],
  ['signal',1,8],['solder',2,11],['signal',2,13],
]
const jobs={
  solder:[
    ['ขั้วไฟหน้าร้าน','ช่วยบัดกรีขั้วไฟให้หน่อยค่ะ',3],
    ['แผงควบคุมประตู','ขั้วบนแผงประตูหลุดไปสี่จุด!',4],
    ['แผงไฟรันเวย์','ช่วยบัดกรีบอร์ดสำรองให้ครบเลยครับ',6]
  ],
  signal:[
    ['ไฟรหัสผ่าน','จำไฟที่กะพริบ แล้วกดตามให้หน่อยครับ',3],
    ['แผงส่งสัญญาณ','ช่วยทวนลำดับไฟบนแผงนี้ทีค่ะ',4],
    ['รหัสปล่อยยาน','ทวนรหัสไฟก่อนปล่อยยานกัน!',5]
  ]
}

export function schedule(filter='all'){
 const list=[]
 for(let id=0;id<15;id++){
  const kind=urgent.includes(id)?'rush':repairs.includes(id)?'repair':'build'
  list.push({kind,id})
  for(const [extra,n,after] of extras)if(after===id)list.push({kind:extra,id:n})
 }
 return list.filter(item=>filter==='all'||filter===item.kind)
}

export function shuffle(source){
 const array=[...source]
 for(let n=array.length-1;n>0;n--){
  const i=Math.floor(Math.random()*(n+1))
  ;[array[n],array[i]]=[array[i],array[n]]
 }
 return array
}

export function mission({kind,id},mode){
 if(jobs[kind]){
  const [title,request,size]=jobs[kind][id]
  const total=size+(kind==='signal'?mode:0)
  const seconds=mode?Math.ceil(total*[0,9,6,4][mode]):0
  const pads=shuffle([0,1,2,3,4,5]).slice(0,size)
  const sequence=[]
  while(sequence.length<total){
   const key=Math.floor(Math.random()*4)
   if(key!==sequence.at(-1))sequence.push(key)
  }
  return {kind,id,title,request,total,seconds,pads,sequence,special:true}
 }
 const pins=shuffle(Array.from({length:12},(_,i)=>i+2)).slice(0,5).sort((a,b)=>b-a)
 const job=order(id,mode,pins)
 let request=requests[id]
 let units=job.steps.length
 if(kind==='rush'){
  job.seconds=Math.ceil(job.seconds*.65)
  request='ด่วน! '+request
 }
 if(kind==='repair'){
  units=repairs.indexOf(id)+1
  job.seconds=mode?Math.ceil((units+1)*[0,23,16,11][mode]):0
  request=['กริ่งเสีย ช่วยเช็กสายทีครับ','ไฟที่ประตูเพี้ยนไปสองจุด!','ไฟรันเวย์เสียสามจุด ช่วยหน่อยครับ'][units-1]
 }
 return {...job,kind,id,request,total:units}
}

// Pin equivalence for the practice strip. A through E share one column.
// A rail is continuous. Buttons, resistors and jumpers work in either direction.
export function net(pin){
 if(pin.startsWith('GND'))return 'GND'
 if(/^[A-E]\d+$/.test(pin))return 'strip'+pin.slice(1)
 if(/^[−+]\d+$/.test(pin))return pin[0]
 return pin
}
export function matches(actual,plan){
 if(!actual||actual.type!==plan.type)return false
 if(plan.type==='led'&&actual.part!==plan.part)return false
 const a=net(actual.a), b=net(actual.b)
 return (a===net(plan.a)&&b===net(plan.b))||
  (!['led','tone'].includes(plan.type)&&b===net(plan.a)&&a===net(plan.b))
}

export function inspection(steps,placed){
 const missing=steps.map((_,i)=>i),faults=[],links=[]
 placed.forEach((p,i)=>{
  if(!p)return
  const match=missing.findIndex(j=>matches(p,steps[j]))
  if(match<0)faults.push(i)
  else links[missing.splice(match,1)[0]]=i
 })
 return {missing,faults,links,passed:!missing.length&&!faults.length}
}
export function damaged(job){
 const placed=job.steps.map(s=>({...s}))
 const signals=placed.filter(p=>p.a.startsWith('IO'))
 // Avoid overlapping intact pins or connecting to an absent digital pin.
 const used=new Set(signals.slice(job.total).map(s=>s.a))
 signals.slice(0,job.total).forEach(s=>{
  const pin=job.steps.find(plan=>plan.b===s.b&&plan.a.startsWith('IO')).a
  s.a=Array.from({length:12},(_,j)=>'IO'+(j+2)).find(p=>!used.has(p)&&p!==pin)
  used.add(s.a)
 })
 return placed
}
export function heatZone(level,step,station){
 const duration=[2300,1950,1640,1480][level]
 const width=[34,26,20,16][level]
 const start=30+((step*13+station*7)%28)
 return {start,end:start+width,duration}
}
export function reward(job,level,ms,chain,errors){
 const base=job.total*(job.kind==='repair'?75:job.special?32:20)*(level+1)
 return Math.max(10,base+Math.ceil(ms/1000)-errors*10)*(job.kind==='rush'?2:1)+Math.min(5,chain)*15
}
