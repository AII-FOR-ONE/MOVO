import test from 'node:test'
import assert from 'node:assert/strict'
import {modes,orders,order,sequence,sketch} from './orders.js'
test('all circuits use free holes, current limiting and a shared return',()=>{
 assert.equal(new Set(orders.map(o=>o[0])).size,orders.length)
 for(let m=0;m<modes.length;m++){
  let prior=0
  for(let i=0;i<orders.length;i++){
   const job=order(i,m,[3,5,8,10,12]),used=new Set()
   assert.equal(job.seconds===0,m===0)
   assert.ok(job.steps.length>=prior);prior=job.steps.length
   for(const s of job.steps)for(const hole of [s.a,s.b]){
    assert.ok(!used.has(hole),hole)
    used.add(hole)
   }
   for(const d of job.devices){
    assert.ok(used.has('IO'+d.pin)&&used.has('A'+d.n)&&used.has('−'+(d.n+2)))
    if(d.kind==='led')assert.ok(used.has('B'+d.n)&&used.has('D'+(d.n+1)))
    if(d.kind!=='button')assert.ok(sequence(job).flat().includes(d))
   }
   assert.ok(!sketch(job).includes('undefined'))
  }
 }
})

import {layout,renderBoard} from './board.js'
import {requests} from './customers.js'

test('both projections include every pin used in the customer orders',()=>{
 assert.equal(new Set(requests).size,orders.length)
 for (const portrait of [true,false]){
  const box=layout(portrait)
  for(let i=0;i<orders.length;i++){
   const job=order(i,0,[13,11,9,5,2])
   for (const step of job.steps){
    for (const key of [step.a,step.b]){
     const [x,y]=box.pins[key]
     assert.ok(x>0&&x<box.w&&y>0&&y<box.h)
    }
   }
   const svg=renderBoard(box,job.steps,null,null,true,true)
   assert.ok(!/NaN|undefined/.test(svg))
  }
  for(let k=0;k<13;k++)assert.ok(box.pins['IO'+k][0]>box.pins['IO'+(k+1)][0])
 }
})

import {activities,mission,schedule,damaged,inspection,heatZone,reward,matches} from './workshop.js'

test('all 21 contracts are distinct, easy stays untimed, rush pays double',()=>{
 const all=schedule()
 assert.equal(new Set(all.map(s=>mission(s,0).title)).size,21)
 for(const kind of Object.keys(activities))assert.ok(schedule(kind).length>=3)
 for(const item of all){
  assert.equal(mission(item,0).seconds,0)
  for(const mode of [1,2,3])assert.ok(mission(item,mode).seconds>0)
 }
 const rush=mission(schedule('rush')[0],2)
 assert.equal(reward(rush,2,0,0,0),2*reward({...rush,kind:'build'},2,0,0,0))
})

test('wrong connections stay in the player layout until replaced',()=>{
 const job=mission(schedule('build')[0],0)
 const placed=job.steps.map(s=>({...s}))
 placed[0].b='+16'
 assert.equal(inspection(job.steps,placed).passed,false)
 assert.equal(placed[0].b,'+16')
 placed[0].b='−12'
 assert.ok(inspection(job.steps,placed).passed)
 const led=placed.find(s=>s.type==='led')
 assert.ok(!matches({...led,a:led.b,b:led.a},led))
 const wire=placed.find(s=>s.a.startsWith('IO'))
 assert.ok(matches({...wire,a:wire.b,b:wire.a},wire))
 assert.ok(!matches({...wire,type:'r'},wire))
 assert.ok(!inspection(job.steps,placed.slice(1)).passed)
 assert.ok(inspection(job.steps,placed.reverse()).passed)
})
test('repair tickets contain the intended number of faults and no shared holes',()=>{
 for(let n=0;n<30;n++)for(const item of schedule('repair')){
  const job=mission(item,1),placed=damaged(job)
  assert.equal(inspection(job.steps,placed).faults.length,job.total)
  assert.equal(new Set(placed.flatMap(x=>[x.a,x.b])).size,placed.length*2)
 }
})
test('solder and signal rounds have playable targets',()=>{
 for(const level of [0,1,2,3]){
  for(const item of schedule('solder')){
   const job=mission(item,level)
   assert.equal(new Set(job.pads).size,job.total)
   job.pads.forEach((_,step)=>{
    const z=heatZone(level,step,item.id)
    assert.ok(z.start>0&&z.start<z.end&&z.end<100)
   })
  }
  for(const item of schedule('signal')){
   const job=mission(item,level)
   assert.ok(job.sequence.every((key,i)=>key!==job.sequence[i-1]&&key>=0&&key<4))
  }
 }
})
