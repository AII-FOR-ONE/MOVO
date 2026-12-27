import '@fontsource/kanit/thai-400.css'
import '@fontsource/kanit/thai-500.css'
import '@fontsource/kanit/thai-600.css'
import '@fontsource/exo-2/latin-900-italic.css'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
import {createElement, Play, Settings, Trophy, Volume2, VolumeX, Maximize, Minimize, X, ChevronRight, ArrowRight, Clock, Infinity as Unlimited, Check, Pause, Undo2, Send, RotateCcw, House, BookOpen, CircleHelp} from 'lucide'

const app=document.querySelector('main'), modal=document.querySelector('dialog')
const icon=(symbol,size=22)=>createElement(symbol,{width:size,height:size,'stroke-width':2.3}).outerHTML
const btn=(id,content,cl='',title='')=>`<button data-act="${id}" class="${cl}" ${title?'aria-label="'+title+'" title="'+title+'"':''}>${content}</button>`
const small=(id,sym,title)=>btn(id,icon(sym,21),'sq',title)
const logo=`<div class="logo"><svg viewBox="0 0 53 32" width="47" fill="currentColor"><path d="M0 30 12 2h10l3 13L37 2h11L36 30H25l5-12-10 10-3-11-6 13Z"/><path d="M41 30l4-9h8l-4 9Z"/></svg>MOVO</div>`
function read(k,d){try{return JSON.parse(localStorage.getItem('movo.'+k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem('movo.'+k,JSON.stringify(v))}catch{}}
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
import {modes,names,colors,orders,order,sketch,sequence} from './orders.js'
import {layout,renderBoard,pinName} from './board.js'
import {customer,requests,thanks} from './customers.js'

const el=s=>document.querySelector(s)
const narrow=matchMedia('(max-aspect-ratio: 1/1)')
const current=()=>job.steps[count]
const tools=Object.keys(names)
const bolt='<svg viewBox="0 0 95 110" aria-hidden="true"><path fill="currentColor" d="M41 3h49L55 43h33L5 108l28-53H6z"/></svg>'
let level=0,index=0,score=0,job,count=0,tool,origin,remaining,deadline,running=false
let hints=read('hints',true),selectedPins,previewID,playing=false,speechID,toastID,runPreview
const pop=(content,canClose=true)=>{
 modal.innerHTML=(canClose?small('close',X,'ปิด'):'')+content
 modal.setAttribute('aria-label',modal.querySelector('h2')?.innerText||'MOVO')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function home(){
 screen='home';running=false
 clearInterval(previewID);clearTimeout(speechID);modal.close()
 app.innerHTML=`<div class="landing">
 <header>${logo}<div class="controls">${controls()}</div></header>
 <img class="hero" src="/hero.webp" alt="โมเดล Arduino UNO R3">
 <section class="intro">
 <div class="eyebrow"><i></i> ARDUINO <em>LAB</em> <i></i></div>
 <h1>CIRCUIT<br><strong>RUSH</strong>${bolt}</h1>
 <div class="actions">${btn('play',icon(Play,29)+'เริ่มเล่น','primary play')}${btn('settings',icon(Settings,27),'metal','ตั้งค่า')}</div>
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
function guide(){
 pop(`<h2>วิธีเล่น</h2><div class="how">
 <span><img src="/wire.webp" alt="">เลือกอุปกรณ์</span>
 <span><b class="route">GND ${icon(ArrowRight,20)} − 16</b>แตะ 2 จุดตามลำดับ</span>
 <span>${icon(Send,32)}ต่อครบแล้วส่งงาน</span></div>
 ${btn('begin',icon(Play)+'เริ่มงาน','primary wide')}`,false)
}
function start(retry=false){
 modal.close();clearInterval(previewID);clearTimeout(speechID);screen='game';running=false
 if(!retry){
  selectedPins=Array.from({length:12},(_,i)=>i+2)
  for(let n=selectedPins.length-1;n>0;n--){
   const r=Math.floor(Math.random()*(n+1))
   ;[selectedPins[r],selectedPins[n]]=[selectedPins[n],selectedPins[r]]
  }
  selectedPins=selectedPins.slice(0,5).sort((a,b)=>b-a)
 }
 job=order(index,level,selectedPins)
 remaining=job.seconds*1000;count=0;tool=origin=null
 app.innerHTML=`<div class="work">
 <header>${logo}
 <div class="hud"><span>${icon(Trophy,19)} <b id="points">${score}</b></span><span id="clock"></span></div>
 <div class="controls">${small('pause',Pause,'พักเกม')}</div></header>
 <section class="desk"><div class="orderBar">
 <div class="number"><b>#${String(index+1).padStart(2,'0')}</b> / 15</div>
 <div class="clients">${btn('speak',customer(index),'client','ดูออเดอร์อีกครั้ง')}${index+1<orders.length?'<div class="queue">'+customer(index+1)+'</div>':''}</div>
 <button class="speech" data-act="dismiss" aria-live="polite"></button>
 </div>
 <div class="surface"><div id="board"><img src="/uno.webp" class="uno" alt="Arduino UNO R3" draggable="false"><img class="bread" src="/bread.webp" alt="เบรดบอร์ด" draggable="false"><div id="wiring"></div></div><span id="msg" role="status"></span></div>
 </section>
 <div class="dock">
 <div class="task"></div>
 <section class="case" aria-label="กล่องเครื่องมือ">
 <div id="tools">${tools.map(k=>btn('tool-'+k,`<img src="/${k}.webp" draggable="false" alt=""><span>${({wire:'สายไฟ',r:'ตัวต้านทาน',led:'LED',button:'ปุ่มกด',tone:'เพียโซ'})[k]}</span>`,'tool',names[k])).join('')}</div>
 </section></div></div>`
 paint()
 el('#clock').innerHTML=level?icon(Clock,19)+time(job.seconds):icon(Unlimited,24)
 speak(true)
}
function speak(initial=false){
 const bubble=el('.speech')
 clearTimeout(speechID)
 bubble.textContent=screen==='preview'?thanks[index%3]:requests[index]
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
 clearTimeout(toastID);toastID=setTimeout(()=>note.className='',1350)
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
 layer.innerHTML=renderBoard(box,job.steps.slice(0,count),s&&(origin?s.b:s.a),origin,hints,screen==='preview')
}
function fitBoard(){
 if((screen==='game'||screen==='preview')&&el('#wiring').dataset.frame!==String(narrow.matches?800:1720)){
  draw()
  if(screen==='preview')runPreview(false)
 }
}
narrow.addEventListener('change',fitBoard)
window.addEventListener('resize',fitBoard)
function paint(){
 const s=current(),total=job.steps.length
 draw()
 for(const k of tools){
  const item=el('[data-act=tool-'+k+']')
  item.classList.toggle('wanted',s?.type===k&&!tool)
  item.classList.toggle('selected',tool===k)
  item.disabled=!s
 }
 el('#msg').className=''
 el('.task').innerHTML=small('undo',Undo2,'ย้อนกลับ')+(s?`
 <div class="step" aria-live="polite">
 <small>${count+1}/${total}</small><b>${toolName(s)}</b>
 <span class="${!origin?'now':''}">${pinName(s.a)}</span>${icon(ArrowRight,17)}<span class="${origin?'now':''}">${pinName(s.b)}</span>
 </div>${small('help',CircleHelp,'ดูวิธีต่อ')}`:
 btn('submit',icon(Send,21)+' ส่งงาน','primary send'))+
 `<div class="progress"><i style="width:${count*100/total}%"></i></div>`
 el('[data-act=undo]').disabled=!origin&&!count&&!tool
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
 const s=current()
 if(!s||screen!=='game'||modal.open)return
 dismiss()
 if(!running)return
 const target=origin?s.b:s.a
 if(id!==target&&!(target.startsWith('GND')&&id.startsWith('GND')))return showMsg('ลองแตะ '+pinName(target),true)
 if(!origin){
  tool=s.type
  if(target.startsWith('GND'))s.a=id
  origin=id;beep(480)
 }else{
  count++;origin=tool=null;beep(850,.13)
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
  running=false;beep(130,.4)
  pop(`<div class="kicker">TIME UP</div><h2>หมดเวลา</h2><p>${job.title} • ต่อได้ ${count} จาก ${job.steps.length} ขั้น</p>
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
 if(running&&!freeze())return
 pop(`<div class="kicker">PAUSED</div><h2>พักเกม</h2>
 ${btn('resume',icon(Play)+' เล่นต่อ','primary wide')}${btn('settings',icon(Settings)+' ตั้งค่า','wide')}${btn('home',icon(House)+' กลับหน้าหลัก','wide')}`,false)
}
function help(){
 if(!freeze())return
 pop(`<h2>${job.title}</h2><p>${job.goal}</p>
 <div class="lesson"><b>${toolName(current())} · ${pinName(current().a)} → ${pinName(current().b)}</b><p>${current().tip}</p></div>
 <details><summary>ดูทุกขั้น</summary><ol>${job.steps.map((s,i)=>`<li class="${i===count?'active':i<count?'done':''}">${toolName(s)} · ${pinName(s.a)} → ${pinName(s.b)}</li>`).join('')}</ol></details>
 ${btn('resume','เล่นต่อ','primary wide')}`)
}
function submit(){
 if(current()||!freeze())return
 const gain=job.steps.length*20*(level+1)+Math.ceil(remaining/1000)
 score+=gain;best=Math.max(best,score);save('best',best)
 screen='preview'
 el('#points').textContent=score
 const button=job.devices.find(d=>d.kind==='button')
 const last=index===orders.length-1
 el('.dock').innerHTML=`<div class="results"><div class="reward">${icon(Check)} ส่งสำเร็จ <b>+${gain}</b></div>
 <div class="choices">${button?btn('test','กดปุ่ม','test'):''}
 ${btn('code',icon(BookOpen,19)+' โค้ด')}
 ${btn('advance',(last?'สรุปคะแนน':'งานต่อไป')+icon(ChevronRight,19),'primary')}</div></div>`
 el('.controls').innerHTML=small('sound',sound?Volume2:VolumeX,'เสียง')
 el('#clock').innerHTML=icon(Check)
 el('#clock').className=''
 draw();speak()
 playing=!button
 const states=sequence(job)
 let tick=0
 runPreview=(audible=true)=>{
  const state=playing?states[tick++%states.length]:[]
  for(const d of job.devices){
   const node=el('[data-part="'+(d.kind==='led'?'D'+(d.n+1):'C'+d.n)+'"]')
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
 clearInterval(previewID)
 if(++index<orders.length){start();return}
 screen='end'
 pop(`<div class="kicker">CIRCUIT RUSH</div><h2>สุดยอดวิศวกร!</h2><p>ส่งครบ 15 ออเดอร์ • ระดับ${modes[level][0]}</p>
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
  if(id.slice(5)!==current().type)return showMsg('เลือก'+toolName(current()),true)
  tool=current().type;beep(470);paint();return
 }
 if(id!=='sound'&&id!=='test')beep(600,.05)
 if(id.startsWith('level')){level=Number(id.at(-1));index=score=0;guide();return}
 switch(id){
 case 'settings':settings();break
 case 'close':close();break
 case 'sound':
  sound=!sound;save('sound',sound);beep()
  if(modal.open)settings()
  if(screen==='home')el('.controls').innerHTML=controls()
  if(screen==='preview')node.innerHTML=icon(sound?Volume2:VolumeX)
  break
 case 'hint':hints=!hints;save('hints',hints);settings();if(screen==='game')paint();break
 case 'motion':
  still=!still;save('still',still);document.body.classList.toggle('still',still)
  settings();break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});break
 case 'play':modesMenu();break
 case 'begin':start();break
 case 'speak':if(el('.speech').classList.contains('open'))dismiss();else speak();break
 case 'dismiss':dismiss();break
 case 'undo':if(!tool&&!origin&&count)count--;tool=origin=null;paint();break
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
