// Each group of three breadboard columns has its own signal, load and return.
// The teaching board shows one A–E strip and a continuous negative rail.
export const modes=[
 ['ง่าย',0,'ฝึกได้เรื่อย ๆ ไม่จับเวลา'],
 ['ปานกลาง',15,'เริ่มที่ 15 วินาทีต่อขั้น'],
 ['ยาก',10,'เริ่มที่ 10 วินาทีต่อขั้น'],
 ['ยากมาก',7,'เริ่มที่ 7 วินาทีต่อขั้น']
]
export const names={wire:'สายจัมเปอร์',r:'ตัวต้านทาน',led:'หลอด LED',button:'ปุ่มกด',tone:'เพียโซ'}
export const colors={R:['แดง','#ff385f'],Y:['เหลือง','#ffbb12'],G:['เขียว','#09df96'],B:['น้ำเงิน','#2985ff']}
export const orders=[
 ['ไฟหน้าร้าน','เปิดไฟเขียวต้อนรับลูกค้าที่หน้าร้าน','G','on'],
 ['ไฟเตือนทางโค้ง','ทำไฟสีเหลืองให้กะพริบทุกครึ่งวินาที','Y','blink'],
 ['ปุ่มเรียกพนักงาน','กดปุ่มค้างไว้เพื่อเปิดเสียงกริ่ง','PT','press'],
 ['กริ่งหมดคาบ','ให้เพียโซส่งเสียงพร้อมไฟกะพริบ','BT','blink'],
 ['ไฟฉายพกพา','กดปุ่มค้างไว้ให้ไฟสีน้ำเงินสว่าง','PB','press'],
 ['ไฟทางรถไฟ','สลับไฟแดงสองดวงที่ทางข้ามรถไฟ','RR','chase'],
 ['สัญญาณถอยหลัง','ให้ไฟแดงและเสียงเตือนทำงานพร้อมกันเมื่อกดปุ่ม','PRT','press'],
 ['เครื่องเตือนเปิดประตู','สลับไฟสองสีแล้วส่งเสียงสั้น ๆ','YBT','chase'],
 ['ไฟจราจร','จำลองลำดับไฟเขียว เหลือง แดง','GYR','chase'],
 ['คอนโซลเกม','กดปุ่มเพื่อให้ไฟวิ่งผ่านสามสี','PBRG','run'],
 ['นาฬิกาปลุก','ทำไฟกะพริบสามดวงพร้อมเสียงปลุก','YRYT','blink'],
 ['ไฟรันเวย์','เรียงไฟนำทางเครื่องบินทีละดวง','BGYG','chase'],
 ['สัญญาณปล่อยจรวด','กดปุ่มค้างเพื่อไล่ไฟสามสีแล้วส่งเสียง','PRYGT','run'],
 ['แผงควบคุมยาน','กดปุ่มทดสอบไฟสถานะพร้อมกันสี่ดวง','PGYBR','press'],
 ['อุโมงค์ดวงดาว','ประดับอุโมงค์ด้วยไฟวิ่งห้าดวง','BRYGB','chase']
]
export function order(i,mode,pins){
 const [title,goal,parts,pattern]=orders[i]
 const steps=[],devices=[]
 const add=(type,a,b,tip,part='')=>steps.push({type,a,b,tip,part})
 add('wire','GND','−16','ต่อกราวด์ของ UNO เข้ารางลบ รูทุกช่องบนรางลบเชื่อมถึงกัน')
 Array.from(parts).forEach((part,k)=>{
  const n=1+3*k+Math.floor((16-3*parts.length)/2)
  const pin=pins[k],isLed=!!colors[part]
  const kind=isLed?'led':part==='P'?'button':'tone'
  devices.push({pin,kind,part,n})
  if(isLed){
   add('r','B'+n,'B'+(n+1),'ใช้ตัวต้านทาน 330 Ω จำกัดกระแสให้ LED ขาทั้งสองสลับกันได้')
   add('led','D'+(n+1),'D'+(n+2),'เสียบขายาว (+) ฝั่งตัวต้านทานก่อน แล้วเสียบขาสั้น (−) ฝั่งกราวด์',part)
  }else if(kind==='button'){
   add(kind,'C'+n,'C'+(n+2),'ใช้ปุ่ม 2 ขา เมื่อกดปุ่ม ขาทั้งสองจะเชื่อมถึงกัน')
  }else{
   add(kind,'C'+n,'C'+(n+2),'ต่อขา + ของเพียโซพาสซีฟก่อน จากนั้นต่อขา − เพื่อให้สั่นตามสัญญาณเสียง')
  }
  const tip=isLed?'จ่ายสัญญาณผ่านตัวต้านทาน รู A ถึง E เลขเดียวกันเชื่อมกันภายใน':kind==='button'?'ตั้งขานี้เป็น INPUT_PULLUP จึงอ่านค่า LOW เมื่อกดปุ่มลงกราวด์':'ใช้คำสั่ง tone() ที่ขานี้เพื่อสร้างสัญญาณเสียง'
  add('wire','IO'+pin,'A'+n,tip)
  add('wire','E'+(n+2),'−'+(n+2),'เชื่อมขากลับเข้ารางลบที่ต่อกับ GND เพื่อให้วงจรครบ')
 })
 const seconds=Math.ceil((mode?modes[mode][1]-i*.18:0)*steps.length)
 return {title,goal,steps,devices,pattern,seconds}
}
export function sequence({devices,pattern}){
 const out=devices.filter(d=>d.kind!=='button')
 if(['chase','run'].includes(pattern))return out.map(d=>[d])
 if(pattern==='blink')return [out,[]]
 return [out]
}
export function sketch(job){
 const outputs=job.devices.filter(d=>d.kind!=='button')
 const button=job.devices.find(d=>d.kind==='button')
 const states=sequence(job)
 const write=on=>outputs.map(d=>d.kind==='tone'?
  (on.includes(d)?'tone('+d.pin+', 880);':'noTone('+d.pin+');'):
  'digitalWrite('+d.pin+', '+(on.includes(d)?'HIGH':'LOW')+');')
 const code=['void setup() {',...job.devices.map(d=>'  pinMode('+d.pin+', '+(d.kind==='button'?'INPUT_PULLUP':'OUTPUT')+');'),'}','','void loop() {']
 if(button)code.push('  if (digitalRead('+button.pin+') == HIGH) {',...write([]).map(l=>'    '+l),'    return;','  }')
 if(states.length===1)code.push(...write(states[0]).map(l=>'  '+l))
 else{
  code.push('  switch ((millis() / 500UL) % '+states.length+') {')
  states.forEach((s,i)=>code.push('    case '+i+':',...write(s).map(l=>'      '+l),'      break;'))
  code.push('  }')
 }
 return [...code,'}'].join('\n')
}
