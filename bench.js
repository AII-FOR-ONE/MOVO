import {heatZone} from './workshop.js'

const fallbackKeys=['1','2','3','4']
export function createBench({root,job,level,canPlay,begin,complete,miss,beep}){
 const el=selector=>root.querySelector(selector)
 const hot=job.kind==='solder'
 const aborter=new AbortController()
 const listen=(element,event,run)=>element.addEventListener(event,run,{signal:aborter.signal})
 const timers=new Set()
 let frame,pressed,started,zone,progress=0,phase='waiting',replays=0
 function after(fn,delay){
  const timer=setTimeout(()=>{timers.delete(timer);fn()},delay)
  timers.add(timer)
 }
 function cancel(){
  cancelAnimationFrame(frame)
  for(const timer of timers)clearTimeout(timer)
  timers.clear()
  pressed=null
 }
 const pads=[0,1,2,3,4,5].map(i=>{
  const pos='left:'+(21+(i%3)*29)+'%;top:'+(i<3?30.46875:69.53125)+'%'
  return `<button class="joint" aria-label="จุด J${i+1}" style="${pos}" type="button"></button>`
 }).join('')
 const keys=fallbackKeys.map((n,i)=>`<button class="lens k${i}" aria-label="ไฟ ${n}" style="left:${i%2?73:27}%;top:${i<2?31.25:68.75}%"></button>`).join('')
 el('.surface').innerHTML=`<div class="device ${hot?'pcb':'sequence'}">
 <img class="deviceArt" draggable="false" src="/${hot?'pads':'relay'}.webp" alt="${hot?'แผงบัดกรี':'แผงทดสอบไฟ'}">
 ${hot?pads+'<div class="iron"><img src="/iron.webp" draggable="false" alt=""></div>':keys}
 </div>`
 el('.dock').innerHTML=`<div class="console">
 <div class="miniStatus"><b role="status"></b><span class="segments">${Array.from({length:job.total},()=>'<i></i>').join('')}</span></div>
 ${hot?'<div class="heat"><i></i><span></span></div><button class="primary hold">กดค้างเพื่อบัดกรี</button>':
 '<button class="primary replay">ดูสัญญาณ</button>'}</div>`
 const info=el('.miniStatus b')
 const controls=Array.from(root.querySelectorAll(hot?'.joint':'.lens'))
 function updateSegments(){
  root.querySelectorAll('.segments i').forEach((dot,i)=>dot.classList.toggle('filled',i<progress))
 }
 function finish(){
  phase='done';cancel()
  if(hot)el('.iron').hidden=true
  complete()
 }
 function charge(p){
  el('.heat span').style.left=p+'%'
  el('.heat').classList.toggle('exact',p>=zone.start&&p<=zone.end)
 }
 function prepare(){
  phase='waiting'
  zone=heatZone(level,progress,job.id)
  const i=job.pads[progress]
  controls.forEach((button,j)=>{
   button.disabled=i!==j
   button.classList.toggle('aim',i===j)
  })
  const tip=el('.iron')
  tip.style.top=controls[i].style.top;tip.style.left=controls[i].style.left
  tip.classList.toggle('fromLeft',i%3===2)
  el('.heat i').style.cssText='left:'+zone.start+'%;width:'+(zone.end-zone.start)+'%'
  el('.hold').disabled=false
  el('.hold').textContent='กดค้างเพื่อบัดกรี'
  charge(0)
  info.textContent='J'+(i+1)+' · ปล่อยในแถบเขียว'
 }
 function release(){
  if(phase!=='holding'||!canPlay())return
  const p=(performance.now()-started)*100/zone.duration
  cancelAnimationFrame(frame);pressed=null
  phase='result';charge(Math.min(p,100))
  el('.device').classList.remove('touching')
  const ok=p>=zone.start&&p<=zone.end
  if(ok){
   const pad=controls[job.pads[progress]]
   pad.classList.remove('aim')
   pad.classList.add('joined')
   progress++;updateSegments()
   beep(960,.15)
   if(progress===job.total)return finish()
   prepare()
  }else{
   miss();beep(138,.16)
   info.textContent=p<zone.start?'เร็วไป · กดให้นานขึ้น':'ร้อนเกิน · ปล่อยให้เร็วขึ้น'
   el('.hold').textContent='ลองอีกครั้ง'
   phase='waiting'
  }
 }
 function tick(){
  if(phase!=='holding')return
  const p=(performance.now()-started)*100/zone.duration
  if(p>=100)return release()
  charge(p)
  frame=requestAnimationFrame(tick)
 }
 function startHold(id){
  if(phase!=='waiting'||!begin())return
  started=performance.now();pressed=id;phase='holding'
  el('.device').classList.add('touching')
  el('.hold').textContent='ปล่อยในแถบเขียว'
  info.textContent='J'+(job.pads[progress]+1)+' · กำลังบัดกรี'
  tick()
 }
 function interrupt(){
  if(phase==='done')return
  if(hot&&phase==='holding'){
   cancel()
   el('.device').classList.remove('touching')
   prepare()
  }else if(!hot&&phase==='showing'){
   cancel()
   phase='waiting'
   controls.forEach(control=>control.classList.remove('shine'))
   info.textContent='ดูไฟแล้วกดตามลำดับ'
   el('.replay').disabled=false
   el('.replay').textContent='ดูสัญญาณอีกครั้ง'
  }
 }
 function flash(key,duration){
  const button=controls[key]
  button.classList.add('shine')
  beep(650,.085)
  after(()=>button.classList.remove('shine'),duration)
 }
 function replay(){
  if(phase==='showing'||phase==='done'||!begin())return
  cancel()
  controls.forEach(control=>control.classList.remove('shine'))
  if(replays++>0)miss()
  phase='showing';progress=0;updateSegments()
  const spacing=[900,780,650,545][level]
  const action=el('.replay')
  action.disabled=true;action.textContent='จำลำดับไฟ'
  info.textContent='ดูไฟให้ครบ '+job.total+' ครั้ง'
  job.sequence.forEach((key,i)=>after(()=>flash(key,spacing*.69),240+i*spacing))
  after(()=>{
   phase='input'
   info.textContent='ตาคุณแล้ว'
   action.disabled=false;action.textContent='ดูซ้ำ  −10'
  },230+job.total*spacing)
 }
 function hit(key){
  if(phase!=='input'||!canPlay())return
  if(job.sequence[progress]!==key){
   miss();beep(135,.15)
   progress=0;info.textContent='ผิดลำดับ · เริ่มกดใหม่'
  }else{
   flash(key,175);progress++
   info.textContent='ถูกต้อง '+progress+' / '+job.total
  }
  updateSegments()
  if(progress===job.total){
   controls.forEach(item=>item.classList.add('shine'))
   finish()
  }
 }
 if(hot){
  prepare()
  for(const button of [el('.hold'),...controls]){
   listen(button,'pointerdown',event=>{
    if(event.button!==0||!event.isPrimary||phase!=='waiting')return
    event.preventDefault()
    button.setPointerCapture(event.pointerId)
    startHold(event.pointerId)
   })
   listen(button,'pointerup',event=>{if(pressed===event.pointerId)release()})
   listen(button,'pointercancel',event=>{if(pressed===event.pointerId)interrupt()})
  }
  listen(window,'blur',interrupt)
  listen(document,'keydown',e=>{
   if(e.code!=='Space'||e.repeat||document.querySelector('dialog[open]')||phase==='done')return
   e.preventDefault();startHold('key')
  })
  listen(document,'keyup',e=>{if(pressed==='key'&&e.code==='Space')release()})
 }else{
  info.textContent='ดูไฟแล้วกดตามลำดับ'
  listen(el('.replay'),'click',replay)
  controls.forEach((button,i)=>listen(button,'click',()=>hit(i)))
  listen(document,'keydown',e=>{
   if(!e.repeat&&fallbackKeys.includes(e.key)&&!document.querySelector('dialog[open]'))hit(Number(e.key)-1)
  })
 }
 return {interrupt,dispose(){cancel();aborter.abort()}}
}
