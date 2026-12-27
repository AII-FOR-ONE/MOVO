import '@fontsource/kanit/thai-400.css'
import '@fontsource/kanit/thai-500.css'
import '@fontsource/kanit/thai-600.css'
import '@fontsource/exo-2/latin-900-italic.css'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
import {createElement, Play, Settings, Trophy, Volume2, VolumeX, Maximize, Minimize, X, ChevronRight, ArrowRight, Clock, Infinity as Unlimited, Check, Pause, Undo2, Send, RotateCcw, House, BookOpen, CircleHelp, Wrench, Flame, Zap, Activity, CircuitBoard, ScanLine, Trash2, Gamepad2} from 'lucide'

const app=document.querySelector('main'), modal=document.querySelector('dialog')
const icon=(symbol,size=22)=>createElement(symbol,{width:size,height:size,'stroke-width':2.3}).outerHTML
const btn=(id,content,cl='',title='')=>`<button data-act="${id}" class="${cl}" ${title?'aria-label="'+title+'" title="'+title+'"':''}>${content}</button>`
const small=(id,sym,title)=>btn(id,icon(sym,21),'sq',title)
function read(k,d){try{return JSON.parse(localStorage.getItem('circuit-rush.'+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem('circuit-rush.'+k,JSON.stringify(v))}catch{}}
let sound=read('sound',true),still=read('still',matchMedia('(prefers-reduced-motion: reduce)').matches)
let best=read('best',0),screen,ctx
document.body.classList.toggle('still',still)
function beep(freq=660,dur=.08){
 if(!sound)return
 try{
 ctx??=new AudioContext();if(ctx.state==='suspended')ctx.resume()
 const node=ctx.createOscillator(),gain=ctx.createGain()
 node.frequency.value=freq;gain.gain.setValueAtTime(.06,ctx.currentTime)
 gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+dur)
 node.connect(gain).connect(ctx.destination);node.start();node.stop(ctx.currentTime+dur)
 }catch{}
}
function controls(){return small('sound',sound?Volume2:VolumeX,sound?'ปิดเสียง':'เปิดเสียง')+(document.fullscreenEnabled?small('full',document.fullscreenElement?Minimize:Maximize,'เต็มจอ'):'')}
document.onfullscreenchange=()=>{const c=document.querySelector('.controls');if(c&&screen==="home")c.innerHTML=controls()}
import {modes,names,colors,sketch,sequence} from './orders.js'
import {layout,renderBoard,pinName} from './board.js'
import {customer,thanks} from './customers.js'

const el=s=>document.querySelector(s)
const narrow=matchMedia('(max-aspect-ratio: 1/1)')
import {activities,schedule,mission,inspection,reward,damaged} from './workshop.js'
import {createBench} from './bench.js'
const symbols={build:CircuitBoard,rush:Zap,solder:Flame,repair:Wrench,signal:Activity}
const slot=()=>placed.findIndex(p=>!p)
const current=()=>job.steps?.[slot()]
const filled=()=>placed.filter(Boolean).length
let filter='all',route=[],chain=0,faults=0,bench=null,placed=[],history=[],editing=-1,delivered=new Set()
const quick=()=>filter!=='all'
const clean=()=>{bench?.dispose();bench=null;clearInterval(previewID);clearTimeout(speechID)}
const tools=Object.keys(names)
const bolt='<svg viewBox="0 0 95 110" aria-hidden="true"><path fill="currentColor" d="M41 3h49L55 43h33L5 108l28-53H6z"/></svg>'
let level=0,index=0,score=0,job,tool,origin,remaining,deadline,running=false
let hints=read('hints',true),selectedPins,previewID,playing=false,speechID,toastID,runPreview
const pop=(content,canClose=true)=>{
 modal.innerHTML=(canClose?small('close',X,'ปิด'):'')+content
 modal.setAttribute('aria-label',modal.querySelector('h2')?.innerText||'Circuit Rush')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function home(){
 screen='home';running=false
 clean();modal.close()
 app.innerHTML=`<div class="landing">
 <header><div class="controls">${controls()}</div></header>
 <img class="hero" src="/hero.webp" alt="โมเดล Arduino UNO R3">
 <section class="intro">
 <div class="eyebrow"><i></i> ARDUINO <em>LAB</em> <i></i></div>
 <h1>CIRCUIT<br><strong>RUSH</strong>${bolt}</h1>
 <div class="actions">${btn('play',icon(Play,29)+'เริ่มเล่น','primary play')}${btn('settings',icon(Settings,27),'metal','ตั้งค่า')}</div>
 ${btn('choose',icon(Gamepad2,22)+' เลือกงาน '+icon(ChevronRight,18),'selectJobs')}
 <div class="score">${icon(Trophy,19)} สถิติสูงสุด <b>${best.toLocaleString()}</b></div>
 </section><div class="scale"></div>
 </div>`
}
function settings(){
 const toggle=(k,title,value)=>btn(k,title+`<i class="switch ${value?'on':''}"></i>`,'row')
 pop(`<h2>ตั้งค่า</h2>
 ${toggle('sound','เสียง',sound)}${toggle('hint','ชี้จุดต่อสาย',hints)}${toggle('motion','ลดการเคลื่อนไหว',still)}
 ${btn('close','เสร็จ','primary wide')}`)
}
function modesMenu(){
 pop(`<h2>เลือกระดับ</h2>
 ${modes.map(([name,seconds],i)=>btn('level'+i,`<span class="difficulty level${i}">${[0,1,2,3].map(j=>'<i class="'+(j<=i?'lit':'')+'"></i>').join('')}</span>${name}<small>${seconds?'เริ่ม '+seconds+' วิ / ขั้น':'ไม่จับเวลา'}</small>${icon(ChevronRight,18)}`,'level')).join('')}`)
}
function choose(){
 pop(`<h2>เลือกงาน</h2><div class="jobList">${['rush','solder','repair','signal','build'].map(k=>
  btn('pick-'+k,`<span>${icon(symbols[k],28)}</span>${activities[k]}<small>${schedule(k).length} งาน</small>`,'contract '+k)).join('')}</div>`)
}
function guide(){
 const k=filter
 const intro={
  solder:['กดปุ่มบัดกรีค้างไว้','ปล่อยในแถบเขียว','ครบทุกจุดรับคะแนน'],
  signal:['ดูไฟกะพริบ','กดตามลำดับ','กดผิดเริ่มลำดับใหม่'],
  repair:['สแกนหาจุดเสีย','ถอดชิ้นที่ผิด','ต่อใหม่แล้วส่งงาน']
 }[k]
 pop(`<h2>${quick()?activities[k]:'วิธีเล่น'} · ${route.length} งาน</h2><div class="how">${intro?
  intro.map((t,i)=>'<span>'+icon([symbols[k],Activity,Check][i],28)+t+'</span>').join(''):
  `<span><img src="/wire.webp" alt="">เลือกอุปกรณ์</span>
  <span><b class="route">GND ${icon(ArrowRight,20)} − 16</b>แตะสองรูเพื่อต่อ</span>
  <span>${icon(ScanLine,28)}ตรวจแล้วแก้ก่อนส่ง</span>`}
 </div>${k==='rush'?'<p>คะแนนสองเท่า'+(level?' · เวลาลด 35%':'')+'</p>':''}
 ${btn('begin',icon(Play)+'เริ่มงาน','primary wide')}`)
}
function start(retry=false){
 modal.close();clean();screen='game';running=false
 if(!retry)job=mission(route[index],level)
 remaining=job.seconds*1000;tool=origin=null;editing=-1;faults=0;history=[]
 placed=job.special?[]:job.kind==='repair'?damaged(job):job.steps.map(()=>null)
 delivered=new Set(placed.filter(Boolean))
 app.innerHTML=`<div class="work mode-${job.kind}">
 <header><div class="kind ${job.kind}">${icon(symbols[job.kind],19)}${activities[job.kind]}${job.kind==='rush'?'<b>×2</b>':''}</div>
 <div class="hud"><span>${icon(Trophy,19)} <b id="points">${score}</b></span><span id="clock"></span></div>
 <div class="controls">${small('pause',Pause,'พักเกม')}</div></header>
 <section class="desk"><div class="orderBar">
 <div class="number"><b>#${String(index+1).padStart(2,'0')}</b> / ${route.length}
 ${chain>1?'<span class="streak">'+icon(Flame,16)+' ×'+chain+'</span>':''}</div>
 <div class="clients">${btn('speak',customer(index),'client','ดูออเดอร์อีกครั้ง')}${index+1<route.length?'<div class="queue">'+customer(index+1)+'</div>':''}</div>
 <button class="speech" data-act="dismiss" aria-live="polite"></button>
 </div>
 <div class="surface"></div>
 </section>
 <div class="dock"></div></div>`
 if(job.special){
  bench=createBench({root:app,job,level,beep,
   begin(){dismiss();return running},
   canPlay:()=>running&&screen==='game',
   miss(){faults++;chain=0;el('.streak')?.remove()},complete:submit})
 }else{
  el('.surface').innerHTML=`<div id="board"><img src="/uno.webp" class="uno" alt="Arduino UNO R3" draggable="false"><img class="bread" src="/bread.webp" alt="เบรดบอร์ด" draggable="false"><div id="wiring"></div></div><span id="msg" role="status"></span>`
  el('.dock').innerHTML=`<div class="task"></div>
  <section class="case" aria-label="กล่องเครื่องมือ">
  <div id="tools">${tools.map(k=>btn('tool-'+k,`<img src="/${k}.webp" draggable="false" alt=""><span>${({wire:'สายไฟ',r:'ตัวต้านทาน',led:'LED',button:'ปุ่มกด',tone:'เพียโซ'})[k]}</span>`,'tool',names[k])).join('')}</div>
  </section>`
  paint()
 }
 el('#clock').innerHTML=level?icon(Clock,19)+time(job.seconds):icon(Unlimited,24)
 speak(true)
}
function speak(initial=false){
 const bubble=el('.speech')
 clearTimeout(speechID)
 bubble.textContent=screen==='preview'?thanks[index%3]:job.request
 bubble.classList.add('open')
 speechID=setTimeout(()=>dismiss(),initial?3600:2800)
}
function dismiss(){
 clearTimeout(speechID)
 el('.speech')?.classList.remove('open')
 if(!running&&screen==='game'&&!modal.open&&!document.hidden)resume()
}
function showMsg(text,error=false){
 const note=el('#msg')
 note.className=error?'show wrong':'show';note.textContent=text
 clearTimeout(toastID);toastID=setTimeout(()=>note.className='',editing>=0?3400:1350)
 if(error)beep(160,.2)
}
function toolName(s){
 return s.type==='r'?'R 330 Ω':s.type==='led'?'LED '+colors[s.part][0]:s.type==='wire'?'สายไฟ':names[s.type]
}
function draw(){
 const s=current()
 const box=layout(narrow.matches)
 const layer=el('#wiring')
 if(layer.dataset.frame!==String(box.w)){
  layer.dataset.frame=box.w
  for(const [selector,x,y,width] of [['.uno',box.x0,box.y0,box.scale*79],['.bread',box.xB,box.yB,800]]){
   const image=el(selector)
   image.style.cssText='left:'+x*100/box.w+'%;top:'+y*100/box.h+'%;width:'+width*100/box.w+'%'
  }
 }
 layer.innerHTML=renderBoard(box,placed,s&&(origin?s.b:s.a),origin,hints&&editing<0,screen==='preview',editing)
}
function fitBoard(){
 if(!job?.special&&(screen==='game'||screen==='preview')&&el('#wiring').dataset.frame!==String(narrow.matches?800:1720)){
  draw()
  if(screen==='preview')runPreview(false)
 }
}
narrow.addEventListener('change',fitBoard)
window.addEventListener('resize',fitBoard)
function paint(){
 const s=current(),total=job.steps.length,count=filled()
 draw()
 for(const k of tools){
  const item=el('[data-act=tool-'+k+']')
  item.classList.toggle('wanted',s?.type===k&&!tool&&editing<0)
  item.classList.toggle('selected',tool===k)
  item.disabled=!s||editing>=0
 }
 el('#msg').className=''
 const undo=small('undo',Undo2,'ย้อนกลับ')
 const scan=small('scan',ScanLine,'ตรวจวงจร')
 let bar
 if(editing>=0){
  const part=placed[editing]
  bar=small('cancel',X,'ยกเลิก')+
   `<div class="step faultNote"><b>${toolName(part)}</b><span>${pinName(part.a)} → ${pinName(part.b)}</span></div>`+
   btn('remove',icon(Trash2,17)+' ถอด','remove')
 }else if(s){
  bar=undo+`<div class="step" aria-live="polite">
   <small>${count+1}/${total}</small><b>${toolName(s)}</b>
   <span class="${!origin?'now':''}">${pinName(s.a)}</span>${icon(ArrowRight,16)}<span class="${origin?'now':''}">${pinName(s.b)}</span>
   </div>`+(count?scan:'')+small('help',CircleHelp,'ดูวิธีต่อ')
 }else{
  const repair=job.kind==='repair'&&placed.some((part,i)=>delivered.has(part)&&part?.a!==job.steps[i].a)
  bar=undo+btn('submit',icon(repair?ScanLine:Send,21)+(repair?' ตรวจหาจุดเสีย':' ตรวจและส่งงาน'),'primary send')+small('help',CircleHelp,'ดูวิธีต่อ')
 }
 el('.task').innerHTML=bar+`<div class="progress"><i style="width:${count*100/total}%"></i></div>`
 if(el('[data-act=undo]'))el('[data-act=undo]').disabled=!origin&&!history.length&&!tool
}
function clearSelection(){
 editing=-1;tool=origin=null
}
function removePart(){
 if(editing<0)return
 history.push([...placed])
 placed[editing]=null
 clearSelection()
 paint()
}
function inspect(final=false){
 const check=inspection(job.steps,placed)
 if(check.faults.length){
  if(final&&check.faults.some(i=>!delivered.has(placed[i]))){faults++;chain=0;el('.streak')?.remove()}
  // Keep matched components in place. Reassign only their guide slots.
  const aligned=job.steps.map((_,i)=>placed[check.links[i]]??null)
  check.faults.forEach((p,i)=>aligned[check.missing[i]]=placed[p])
  placed=aligned
  editing=check.missing[0]
  const bad=placed[editing],want=job.steps[editing]
  let why=want.type!==bad.type?'ใช้'+toolName(want):'ตรวจขา '+pinName(want.a)+' → '+pinName(want.b)
  if((bad.type==='led'||bad.type==='tone')&&bad.b===want.a&&bad.a===want.b)why='ขั้วกลับด้าน · สลับขา + และ −'
  origin=tool=null;paint()
  showMsg('ผิด '+check.faults.length+' จุด · '+why,true)
  return false
 }
 if(!final)showMsg('ถูกแล้ว '+filled()+' จุด')
 return check.passed
}
function feedback(id){
 if(still)return
 const pin=el('[data-act="pin-'+id+'"]')
 const burst=document.createElement('i')
 burst.className='spark'
 burst.style.left=pin.style.left;burst.style.top=pin.style.top
 el('#board').append(burst)
 setTimeout(()=>burst.remove(),440)
}
function wire(id){
 if(screen!=='game'||modal.open||job.special)return
 dismiss()
 if(!running)return
 if(id===origin){origin=null;paint();return}
 const occupied=placed.findIndex(p=>p&&(p.a===id||p.b===id))
 if(occupied>=0){
  clearSelection();editing=occupied;paint()
  showMsg('แตะถอดเพื่อแก้จุดนี้')
  return
 }
 if(editing>=0||!current())return
 if(!origin){
  tool??=current().type
  origin=id;beep(480)
 }else{
  history.push([...placed])
  const led=current().part||job.steps.find(s=>s.part)?.part||'R'
  placed[slot()]={type:tool,a:origin,b:id,part:tool==='led'?led:''}
  clearSelection();beep(820,.11)
 }
 paint();feedback(id)
}
function time(sec){return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function clock(){
 if(!running||!level)return
 remaining=Math.max(0,deadline-performance.now())
 const sec=Math.ceil(remaining/1000)
 const clock=el('#clock')
 const value=time(sec)
 if(clock.textContent!==value)clock.innerHTML=icon(Clock,19)+value
 clock.classList.toggle('red',sec<=10)
 if(!remaining){
  running=false;chain=0;bench?.interrupt();beep(130,.4)
  pop(`<div class="kicker">TIME UP</div><h2>หมดเวลา</h2><p>${job.title} · ลองอีกครั้งได้</p>
  ${btn('again',icon(RotateCcw)+' ลองใหม่','primary wide')}${btn('home','กลับหน้าหลัก','wide')}`,false)
 }
}
setInterval(clock,150)
function freeze(){
 clock()
 if(!running)return false
 running=false
 return true
}
function resume(){
 modal.close();running=true
 deadline=performance.now()+remaining
 if(!level)el('#clock').innerHTML=icon(Unlimited)
 clock()
}
function pause(){
 bench?.interrupt()
 if(running&&!freeze())return
 pop(`<div class="kicker">PAUSED</div><h2>พักเกม</h2>
 ${btn('resume',icon(Play)+' เล่นต่อ','primary wide')}${btn('settings',icon(Settings)+' ตั้งค่า','wide')}${btn('home',icon(House)+' กลับหน้าหลัก','wide')}`,false)
}
function help(){
 if(!freeze())return
 const step=current()||job.steps[0]
 pop(`<h2>${job.title}</h2><p>${job.goal}</p>
 <div class="lesson"><b>${toolName(step)} · ${pinName(step.a)} → ${pinName(step.b)}</b><p>${step.tip}</p></div>
 <details><summary>ดูทุกขั้น</summary><ol>${job.steps.map((s,i)=>`<li class="${i===slot()?'active':placed[i]?'done':''}">${toolName(s)} · ${pinName(s.a)} → ${pinName(s.b)}</li>`).join('')}</ol></details>
 ${btn('resume','เล่นต่อ','primary wide')}`)
}
function submit(){
 if(!running||screen!=='game')return
 if(!job.special&&!inspect(true))return
 if(!freeze())return
 const gain=reward(job,level,remaining,faults?0:chain,faults)
 chain=faults?0:chain+1
 score+=gain;best=Math.max(best,score);save('best',best)
 screen='preview'
 el('#points').textContent=score
 const button=job.devices?.find(d=>d.kind==='button')
 const last=index===route.length-1
 el('.dock').innerHTML=`<div class="results"><div class="reward">${icon(Check)} ${faults?'ส่งสำเร็จ':'เยี่ยมมาก!'} <b>+${gain}</b></div>
 <div class="choices">${button?btn('test','กดปุ่ม','test'):''}
 ${job.special?'':btn('code',icon(BookOpen,19)+' โค้ด')}
 ${btn('advance',(last?'สรุปคะแนน':'งานต่อไป')+icon(ChevronRight,19),'primary')}</div></div>`
 el('.controls').innerHTML=small('sound',sound?Volume2:VolumeX,'เสียง')
 el('#clock').innerHTML=icon(Check)
 el('#clock').className=''
 speak()
 if(job.special){beep(1080,.22);return}
 draw()
 playing=!button
 const states=sequence(job),{links}=inspection(job.steps,placed)
 let tick=0
 runPreview=(audible=true)=>{
  const state=playing?states[tick++%states.length]:[]
  for(const d of job.devices){
   const n=job.steps.findIndex(s=>s.a===(d.kind==='led'?'D'+(d.n+1):'C'+d.n))
   const node=el('[data-part="'+placed[links[n]].a+'"]')
   const active=d.kind==='button'?playing:state.includes(d)
   node.classList.toggle('litpart',active)
   node.style.setProperty('--glow',colors[d.part]?.[1]||'#fe847c')
   if(d.kind==='tone'&&active&&tick<=6&&audible&&!modal.open&&!document.hidden)beep(880,.32)
   if(d.kind==='button'){
    node.dataset.act='test'
    el('.test').setAttribute('aria-pressed',playing)
    el('.test').textContent=playing?'ปล่อย':'กดปุ่ม'
   }
  }
 }
 toggleTest=()=>{playing=!playing;tick=0;runPreview()}
 beep(1100,.2);runPreview()
 previewID=setInterval(runPreview,500)
}
let toggleTest
function advance(){
 clean()
 if(++index<route.length){start();return}
 screen='end'
 pop(`<div class="kicker">CIRCUIT RUSH</div><h2>สุดยอดวิศวกร!</h2><p>ส่งครบ ${route.length} งาน • ระดับ${modes[level][0]}</p>
 <div class="sample">${icon(Trophy)} ${score.toLocaleString()} คะแนน</div>${btn('play','เล่นรอบใหม่','primary wide')}${btn('home','กลับหน้าหลัก','wide')}`,false)
}
function close(){
 if(screen==='game'){
  if(el('dialog .switch'))return pause()
  return resume()
 }
 modal.close()
 if(screen==='end')home()
}
modal.oncancel=e=>{e.preventDefault();if(el('dialog [data-act=close]'))close();else if(el('dialog [data-act=resume]'))resume()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game'&&!modal.open){clearTimeout(speechID);el('.speech').classList.remove('open');pause()}})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&screen==='game'&&!modal.open){e.preventDefault();dismiss();pause()}})
document.addEventListener('click',e=>{
 const node=e.target.closest('[data-act]')
 if(!node)return
 const id=node.dataset.act
 if(running){clock();if(!running)return}
 if(id.startsWith('pin-'))return wire(id.slice(4))
 if(screen==='game'&&!modal.open&&id!=='speak')dismiss()
 if(id.startsWith('tool-')){
  if(!running||!current())return
  if(tool!==id.slice(5))origin=null
  tool=id.slice(5);beep(470);paint();return
 }
 if(id!=='sound'&&id!=='test')beep(600,.05)
 if(id.startsWith('level')){level=Number(id.at(-1));index=score=chain=0;route=schedule(filter);guide();return}
 if(id.startsWith('pick-')){filter=id.slice(5);modesMenu();return}
 switch(id){
 case 'settings':settings();break
 case 'close':close();break
 case 'sound':
  sound=!sound;save('sound',sound);beep()
  if(modal.open)settings()
  if(screen==='home')el('.controls').innerHTML=controls()
  if(screen==='preview')node.innerHTML=icon(sound?Volume2:VolumeX)
  break
 case 'hint':hints=!hints;save('hints',hints);settings();if(screen==='game'&&!job.special)paint();break
 case 'motion':
  still=!still;save('still',still);document.body.classList.toggle('still',still)
  settings();break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});break
 case 'play':filter='all';modesMenu();break
 case 'choose':choose();break
 case 'scan':inspect();break
 case 'remove':removePart();break
 case 'cancel':clearSelection();paint();break
 case 'begin':start();break
 case 'speak':if(el('.speech').classList.contains('open'))dismiss();else speak();break
 case 'dismiss':dismiss();break
 case 'undo':if(!tool&&!origin&&history.length)placed=history.pop();clearSelection();paint();break
 case 'pause':pause();break
 case 'help':help();break
 case 'resume':resume();break
 case 'again':start(true);break
 case 'home':home();break
 case 'submit':submit();break
 case 'test':toggleTest();break
 case 'code':pop(`<h2>${job.title}</h2><pre><code>${sketch(job)}</code></pre>${btn('close','กลับ','wide')}`);break
 case 'advance':advance();break
 }
})
home()
