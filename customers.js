export const requests=[
 'ขอไฟเขียวไว้หน้าร้านหน่อยค่ะ',
 'ช่วยทำไฟเหลืองกะพริบตรงทางโค้งที!',
 'อยากได้กริ่งที่กดแล้วดังครับ',
 'ขอกริ่งหมดคาบที่มีไฟกะพริบด้วยค่ะ',
 'ขอไฟฉายสีฟ้าแบบกดค้างหน่อย!',
 'ช่วยทำไฟแดงสลับกันสองดวงให้ที',
 'อยากได้ปุ่มเปิดไฟกับเสียงเตือนถอยหลัง',
 'ขอไฟสองสีสลับกัน แล้วมีเสียงปิ๊บ!',
 'ทำไฟจราจรให้ผมสักชุดได้ไหมครับ',
 'อยากได้ไฟวิ่งสามสีตอนกดปุ่มค่ะ',
 'ขอนาฬิกาปลุกพร้อมไฟกะพริบสามดวง',
 'ขอไฟวิ่งสี่ดวงไว้ที่รันเวย์ครับ',
 'กดปุ่มแล้วไฟไล่สามสี ก่อนส่งเสียงนะคะ',
 'ช่วยทำปุ่มทดสอบไฟยานทั้งสี่ดวงที!',
 'ขอไฟวิ่งห้าดวงให้อุโมงค์ดาวครับ'
]
export const thanks=['ว้าว ตรงใจเลย!','ใช้ได้แล้ว ขอบคุณนะ!','เยี่ยมเลย ขอบคุณครับ!']
// Hand-drawn customer portraits, with work clothes and individual expressions.
export function customer(i){
 const k=i%3,skin=['#f8ba89','#be7445','#ffc489'][k],hair=['#512e2d','#282635','#26232b'][k]
 return `<svg class="face" viewBox="0 0 96 96" aria-hidden="true">
 <circle cx="48" cy="48" r="48" fill="${['#57b9cc','#fbad33','#9e8bf2'][k]}"/>
 <path d="M16 73 Q4 10 48 9 Q90 12 80 74Z" fill="${hair}"/>
 <path d="M12 100 Q12 71 46 70 Q84 70 84 100Z" fill="${['#e4553b','#147381','#3063a5'][k]}"/>
 <rect x="38" y="60" width="20" height="20" rx="8" fill="${skin}"/>
 <path fill="${skin}" d="M21 43C10 36 10 60 23 57Q27 74 48 74Q69 74 73 57C86 60 86 36 75 43L74 31Q71 13 48 13Q22 13 21 43"/>
 <path fill="${hair}" d="M19 47Q17 8 47 8T77 47Q66 42 63 25Q52 37 36 37L44 29Q29 37 19 47"/>
 <g fill="#271e25"><ellipse cx="36" cy="47" rx="3" ry="4"/><ellipse cx="60" cy="47" rx="3" ry="4"/></g>
 <path d="M40 59Q48 64 56 59Q49 72 40 59" fill="#8d3635"/><path d="M42 60Q48 63 54 60" fill="none" stroke="white" stroke-width="2"/>
 ${k===0?'<path d="M17 36Q19 2 50 4Q82 5 79 36Q62 18 17 36" fill="#f8e3c0"/><path d="M18 31Q21 17 39 25Q33 37 18 31M18 31Q4 25 11 14Q22 10 18 31" fill="#fc5649"/>':k===1?'<path d="M17 34Q16 6 48 6T79 34" fill="#ffe361"/><rect x="11" y="28" width="74" height="8" rx="4" fill="#ffbe24"/><rect x="42" y="5" width="12" height="22" rx="4" fill="#fff18b"/>':'<g fill="none" stroke="#202132" stroke-width="3"><circle cx="35" cy="47" r="10"/><circle cx="61" cy="47" r="10"/><path d="M45 47h6"/></g><path d="M20 32Q18 6 47 7Q79 7 77 30L42 23Z" fill="#34619c"/><path d="M22 24Q2 27 9 33L65 26Z" fill="#16385d"/>'}
 <path fill="none" stroke="#fff" stroke-width="4" d="M26 79L31 98M70 79L65 98" opacity=".7"/></svg>`
}
