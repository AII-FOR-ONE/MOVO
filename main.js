import '@fontsource/kanit/thai-400.css'
import '@fontsource/kanit/thai-500.css'
import '@fontsource/kanit/thai-600.css'
import '@fontsource/exo-2/latin-900-italic.css'
import '@fontsource/space-grotesk/latin-700.css'
import './style.css'
let models
function stopModel(){models?.stopModel()}
async function showModel(host,still){
 host.classList.add('backup')
 if(still)return
 try{
  models??=await import('./models.js')
  if(!host.isConnected)return
  models.showModel(host,false)
  if(host.querySelector('canvas'))host.classList.remove('backup')
 }catch(err){console.warn(err)}
}
import {createElement, Play, Settings, Trophy, Volume2, VolumeX, Maximize, Minimize, X, ChevronRight, ArrowLeft, Clock, Infinity as Unlimited, Zap, Check, Pause, Undo2, Lightbulb, Cable, AudioLines, CircleDot, Cpu, Send, RotateCcw, House, MousePointerClick, BookOpen, ListChecks, CircleHelp, Wrench, Plus, Minus} from 'lucide'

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
document.onfullscreenchange=()=>{const c=document.querySelector('.controls');if(c)c.innerHTML=controls()}
document.querySelector('#stars').innerHTML=Array.from({length:90},(_,i)=>`<i style="left:${(i*73.444)%100}%;top:${(i*i*11.371)%100}%;opacity:${.2+(i%5)*.14};width:${i%3+1}px"></i>`).join('')
function home(){
 screen='home';stopModel()
 app.innerHTML=`<div class="landing"><header>${logo}<div class="controls">${controls()}</div></header>
 <section class="hero">
 <div class="intro">
 <div class="eyebrow"><span></span> ARDUINO SIMULATOR</div>
 <h1><span>CIRCUIT</span><br><strong>RUSH</strong><svg viewBox="0 0 95 110" aria-hidden="true"><path fill="currentColor" d="M41 3h49L55 43h33L5 108l28-53H6z"/></svg></h1>
 <p>สวมบทวิศวกร ต่อวงจร Arduino<br>พิชิตทุกออเดอร์ให้ทันเวลา!</p>
 <div class="actions">${btn('play',icon(Play,27)+'เริ่มเล่น','primary play')}${btn('settings',icon(Settings,24)+'ตั้งค่า','secondary')}</div>
 </div>
 <div class="art" aria-hidden="true">
 <div class="orbit"></div><b class="star a"></b><b class="star b"></b><b class="star c"></b><b class="star d"></b>
 <svg class="rays" viewBox="0 0 90 90" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"><path d="M51 48 26 20M71 34 65 8M37 68 7 61"/></svg>
 </div></section>
 <footer><div class="score">${icon(Trophy,20)} สถิติสูงสุด <b>${best.toLocaleString()}</b> คะแนน</div><div class="footmark">MOVO LABS <i></i> V1.0</div></footer></div>`
 showModel(document.querySelector('.art'),still)
}
home()

import {modes,names,colors,orders,order,sketch,sequence} from './orders.js'
import {renderBoard,pinName} from './board.js'
let level=0,index=0,score=0,job,count=0,tool,origin,remaining,deadline,running=false
let hints=read('hints',true),tutorial=0,selectedPins,zoom=false,previewID,playing=false
const symbols={wire:Cable,r:AudioLines,led:Lightbulb,button:CircleDot,tone:AudioLines}
const tools=Object.keys(names)
const pop=(content,canClose=true)=>{
 modal.innerHTML=(canClose?small('close',X,'ปิด'):'')+content
 modal.setAttribute('aria-label',modal.querySelector('h2')?.innerText||'MOVO')
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function settings(){
 const toggle=(k,title,value)=>btn(k,title+`<i class="switch ${value?'on':''}"></i>`,'row')
 pop(`<div class="kicker">PREFERENCES</div><h2>ตั้งค่า</h2>
 ${toggle('sound','เสียงเอฟเฟกต์',sound)}${toggle('hint','ไฮไลต์จุดที่ต้องต่อ',hints)}${toggle('motion','ลดการเคลื่อนไหว',still)}
 ${btn('close','เสร็จสิ้น','primary wide')}`)
}
function modesMenu(){
 pop(`<div class="kicker">SELECT MODE</div><h2>เลือกระดับความยาก</h2>
 ${modes.map(([name,seconds,info],i)=>btn('level'+i,`<span class="difficulty level${i}">${Array.from({length:4},(_,j)=>'<i class="'+(j<=i?'lit':'')+'"></i>').join('')}</span><span>${name}<small>${info}</small></span>${icon(ChevronRight)}`,'level')).join('')}
 <p class="note">15 ออเดอร์ต่อรอบ • โหมดจับเวลาจะนับถอยหลังแยกแต่ละงาน เวลาต่อขั้นจะลดลงเรื่อย ๆ</p>`)
}
function guide(i){
 tutorial=i
 const pages=[
  ['รับออเดอร์','ดูเป้าหมายและขั้นตอนในใบงาน ตัวเลขบนบอร์ดสีน้ำเงินคือขา Arduino ส่วนบนเบรดบอร์ดให้อ่านตัวอักษรแถวคู่กับเลขคอลัมน์ บอร์ดจำลองนี้แสดงเฉพาะขาที่ใช้ฝึก','<img src="/board.webp" alt="บอร์ดสีน้ำเงินอยู่ด้านบน เบรดบอร์ดอยู่ด้านล่าง">'],
  ['เลือกเครื่องมือแล้วต่อสาย','เลือกอุปกรณ์ที่ระบุ แล้วแตะจุดเริ่มและจุดปลายตามลำดับ เช่น แตะ GND บนบอร์ดสีน้ำเงิน แล้วแตะช่อง 16 บนรางลบ (−) ใช้ปุ่ม + เพื่อซูมได้',`<div class="sample">${icon(Cable,30)} GND ${icon(ChevronRight)} − 16</div>`],
  ['ตรวจวงจรแล้วส่งงาน','ถ้าต่อผิด ให้ทำตามคำแนะนำแล้วลองใหม่ กดปุ่มย้อนกลับเพื่อถอดชิ้นล่าสุด เมื่อต่อครบให้กดส่งงานเพื่อดูวงจรทำงานและเปิดโค้ดตัวอย่าง',`<div class="sample">${icon(Send,34)} ส่งงาน</div>`]
 ]
 const [title,desc,art]=pages[i]
 pop(`<div class="kicker">วิธีเล่น • ${i+1} / 3</div><h2>${title}</h2>
 <div class="example">${art}</div><p>${desc}</p>
 <div class="mode-note">${icon(level?Clock:Unlimited,19)} ${modes[level][0]} · ${level?'เริ่มจับเวลาเมื่อเข้าโต๊ะงาน':'ไม่มีเวลาจำกัด'}</div>
 <div class="pair">${btn('prev',icon(ArrowLeft),'','ย้อนกลับ')}${btn('next',i===2?'เริ่มงาน':'ถัดไป'+icon(ChevronRight),'primary')}</div>`,false)
}
function start(retry=false){
 modal.close();stopModel();clearInterval(previewID);screen='game'
 if(!retry){
  selectedPins=Array.from({length:12},(_,i)=>i+2)
  for(let n=selectedPins.length-1;n>0;n--){
   const r=Math.floor(Math.random()*(n+1))
   ;[selectedPins[r],selectedPins[n]]=[selectedPins[n],selectedPins[r]]
  }
  selectedPins=selectedPins.slice(0,5).sort((a,b)=>a-b)
 }
 job=order(index,level,selectedPins)
 remaining=job.seconds*1000;count=0;tool=origin=null;zoom=false;window.scrollTo(0,0)
 app.innerHTML=`<div class="work">
 <header><div class="ident">${logo}<span>${modes[level][0]}</span></div>
 <div class="hud"><span>${icon(Trophy,19)} <b id="points">${score}</b></span><span id="clock"></span></div>
 <div class="controls">${small('pause',Pause,'พักเกม')}</div></header>
 <section class="tables">
 <aside class="box kit"><h3>${icon(Wrench,18)} เครื่องมือ</h3><div id="tools"></div></aside>
 <section class="desk"><div class="benchhead"><b>${icon(Cpu,19)} Arduino UNO</b><div>${small('undo',Undo2,'ย้อนกลับ')}${small('zoom',Plus,'ซูมเข้า')}${small('help',CircleHelp,'วิธีเล่น')}</div></div>
 <div class="viewer"><div id="board"></div></div>
 <div role="status" id="msg"></div></section>
 <aside class="box ticket"></aside></section></div>`
 paint();resume()
}
const el=s=>document.querySelector(s)
const current=()=>job.steps[count]
function showMsg(text,error=false){
 el('#msg').classList.toggle('wrong',error)
 el('#msg').textContent=text
 if(error)beep(155,.22)
}
function toolName(s){return names[s.type]+(s.part?' สี'+colors[s.part][0]:s.type==='r'?' 330 Ω':'')}
function paint(){
 const s=current(),total=job.steps.length,ok=!s
 const target=s&&(origin?s.b:s.a)
 el('#tools').innerHTML=tools.map(k=>btn('tool-'+k,icon(symbols[k],25)+names[k],(k===tool?'selected ':s?.type===k?'wanted ':'')+k)).join('')
 el('#board').innerHTML=renderBoard(job.steps.slice(0,count),target,origin,hints)
 el('[data-act=undo]').disabled=!origin&&!count
 el('.ticket').innerHTML=`<div class="kicker">ออเดอร์ ${String(index+1).padStart(2,'0')} / ${orders.length}</div>
 <h2>${job.title}</h2><p class="goal">${job.goal}</p>
 <div class="progress"><div style="width:${count/total*100}%"></div></div>
 <div class="stepno"><span>${ok?'ครบทุกขั้นแล้ว':'ขั้นตอนที่ '+(count+1)+' / '+total}</span>${btn('list',icon(ListChecks,17)+' ทุกขั้น','link')}</div>
 ${ok?`<div class="step ready">${icon(Check)} วงจรพร้อมทดสอบ</div>`:`
 <div class="step"><b>${toolName(s)}</b>
 <div class="links"><span class="${!origin?'now':''}">${pinName(s.a)}</span>${icon(ChevronRight,17)}<span class="${origin?'now':''}">${pinName(s.b)}</span></div>
 <p>${s.tip}</p></div>`}
 ${btn('submit',icon(Send,20)+' ส่งงาน','wide '+(ok?'primary':''))}`
 const submit=el('[data-act=submit]')
 submit.disabled=!ok
 showMsg(ok?'ต่อครบแล้ว กดส่งงานได้เลย':!tool?'เลือก'+toolName(s)+' จากเครื่องมือ':(origin?'แตะปลายที่ ':'แตะจุดเริ่มที่ ')+pinName(target))
 if(zoom&&target&&hints)focusPin(target)
}
function focusPin(id){
 const pin=el('[data-act="pin-'+id+'"]'),view=el('.viewer')
 if(pin&&view)view.scrollTo({left:pin.offsetLeft-view.clientWidth/2,top:pin.offsetTop-view.clientHeight/2,behavior:still?'instant':'smooth'})
}
function wire(id){
 const s=current()
 if(!s||!running)return
 if(!tool)return showMsg('เลือก'+toolName(s)+' ก่อน',true)
 const target=origin?s.b:s.a
 if(id!==target)return showMsg('แตะ '+pinName(id)+' แล้ว ลองใหม่ที่ '+pinName(target),true)
 if(!origin){origin=id;beep(520)}
 else{count++;origin=tool=null;beep(870,.16)}
 paint()
}
function clock(){
 if(!running||!level)return
 remaining=Math.max(0,deadline-performance.now())
 const sec=Math.ceil(remaining/1000)
 const clock=el('#clock')
 const value=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 if(clock.textContent!==value)clock.innerHTML=icon(Clock,19)+value
 clock.classList.toggle('red',sec<=10)
 if(!remaining){
  running=false;beep(130,.4)
  pop(`<div class="kicker">TIME UP</div><h2>หมดเวลา</h2><p>${job.title} • ต่อได้ ${count} จาก ${job.steps.length} ขั้น</p>
  ${btn('again',icon(RotateCcw)+' ลองงานเดิมอีกครั้ง','primary wide')}${btn('home','กลับหน้าหลัก','wide')}`,false)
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
 if(!level)el('#clock').innerHTML=icon(Unlimited)+' ไม่จำกัด'
 clock()
}
function pause(){
 if(running&&!freeze())return
 pop(`<div class="kicker">PAUSED</div><h2>พักเกม</h2>
 ${btn('resume',icon(Play)+' เล่นต่อ','primary wide')}${btn('settings',icon(Settings)+' ตั้งค่า','wide')}${btn('home',icon(House)+' กลับหน้าหลัก','wide')}`,false)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
function list(help){
 if(!freeze())return
 pop(`<div class="kicker">${help?'วิธีเล่น':'รายการต่อวงจร'}</div><h2>${job.title}</h2>
 ${help?'<p>เลือกเครื่องมือตามใบงาน แตะรูแรกแล้วแตะรูที่สอง เช่น B7 หมายถึงแถว B ช่อง 7 รู A–E ในคอลัมน์เดียวกันเชื่อมกัน ส่วนรางลบเชื่อมกันในแนวนอน กด + เพื่อขยายแล้วเลื่อนดูบอร์ดได้</p>':''}
 <ol>${job.steps.map((s,i)=>`<li class="${i===count?'active':i<count?'done':''}">${toolName(s)}<small>${pinName(s.a)} → ${pinName(s.b)}</small></li>`).join('')}</ol>
 ${btn('resume','กลับไปต่อวงจร','primary wide')}`)
}
function submit(){
 if(current()||!freeze())return
 const gain=job.steps.length*20*(level+1)+Math.ceil(remaining/1000)
 score+=gain
 best=Math.max(best,score);save('best',best)
 screen='preview';zoom=false;el('.viewer').classList.remove('zoom')
 el('#points').textContent=score
 const button=job.devices.find(d=>d.kind==='button')
 const last=index===orders.length-1
 el('.kit').classList.add('finished')
 el('.ticket').innerHTML=`<div class="kicker">+ ${gain} คะแนน</div><h2>${last?'ครบทั้ง 15 งานแล้ว!':'ส่งงานสำเร็จ!'}</h2>
 <p class="goal">${job.goal}</p>
 ${button?btn('test','จำลองการกดปุ่มค้าง','wide test'):''}
 ${btn('code',icon(BookOpen,19)+' ดูโค้ด Arduino','wide')}
 ${btn('advance',(last?'สรุปคะแนน':'ออเดอร์ถัดไป')+icon(ChevronRight,19),'wide primary')}`
 el('.benchhead div').innerHTML='<span class="kicker">● SIMULATION</span>'
 el('.controls').innerHTML=small('sound',sound?Volume2:VolumeX,'เสียง')
 showMsg(button?'กดปุ่มสีแดงบนบอร์ดเพื่อทดสอบ':job.title+' • กำลังทำงาน')
 playing=!button
 const states=sequence(job)
 let tick=0
 function update(){
  const state=playing?states[tick++%states.length]:[]
  for(const d of job.devices){
   const node=el('[data-part="'+(d.kind==='led'?'D'+(d.n+1):'C'+d.n)+'"]')
   const active=d.kind==='button'?playing:state.includes(d)
   node.classList.toggle('litpart',active)
   node.style.setProperty('--glow',colors[d.part]?.[1]||'#fe847c')
   if(d.kind==='tone'&&active&&tick<=6&&!modal.open&&!document.hidden)beep(880,.35)
   if(d.kind==='button'){
    node.dataset.act='test'
    el('.test').setAttribute('aria-pressed',playing)
    el('.test').textContent=playing?'ปล่อยปุ่ม':'จำลองการกดปุ่มค้าง'
   }
  }
 }
 el('#board').querySelectorAll('button').forEach(b=>b.remove())
 el('#board').classList.add('preview')
 toggleTest=()=>{playing=!playing;tick=0;showMsg(playing?'กำลังกดปุ่ม • สัญญาณ LOW':'ปล่อยปุ่ม • สัญญาณ HIGH');update()}
 beep(1100,.2)
 update()
 previewID=setInterval(update,500)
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
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&running&&!modal.open){e.preventDefault();pause()}})
document.addEventListener('click',e=>{
 const node=e.target.closest('[data-act]')
 if(!node)return
 const id=node.dataset.act
 if(running){clock();if(!running)return}
 if(id.startsWith('pin-'))return wire(id.slice(4))
 if(id.startsWith('tool-')){
  if(!running||!current())return
  if(id.slice(5)!==current().type)return showMsg('ขั้นนี้ต้องใช้'+toolName(current()),true)
  tool=current().type;beep(470);paint();return
 }
 if(id!=='sound'&&id!=='test')beep(600,.05)
 if(id.startsWith('level')){level=Number(id.at(-1));index=score=0;guide(0);return}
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
  if(screen==='home')home()
  settings();break
 case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});break
 case 'play':modesMenu();break
 case 'prev':if(tutorial)guide(tutorial-1);else modesMenu();break
 case 'next':if(tutorial<2)guide(tutorial+1);else start();break
 case 'zoom':
  zoom=!zoom;el('.viewer').classList.toggle('zoom',zoom);node.innerHTML=icon(zoom?Minus:Plus)
  node.title=zoom?'ซูมออก':'ซูมเข้า';node.setAttribute('aria-label',node.title)
  if(zoom&&current()&&hints)focusPin(origin?current().b:current().a)
  break
 case 'undo':if(!origin&&count)count--;tool=origin=null;paint();break
 case 'pause':pause();break
 case 'help':case 'list':list(id==='help');break
 case 'resume':resume();break
 case 'again':start(true);break
 case 'home':running=false;modal.close();clearInterval(previewID);home();break
 case 'submit':submit();break
 case 'test':toggleTest();break
 case 'code':pop(`<div class="kicker">ARDUINO UNO</div><h2>${job.title}</h2><p>โค้ดตัวอย่างตามขาที่ใช้ในงานนี้</p><pre><code>${sketch(job)}</code></pre>${btn('close','กลับ','wide')}`);break
 case 'advance':advance();break
 }
})
