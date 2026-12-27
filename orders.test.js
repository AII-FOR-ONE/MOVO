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
