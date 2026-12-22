import {targets,tuning,palm} from '../dist/mentor.js'
import {PianoTracker} from '../dist/listening.js'
import assert from 'node:assert/strict'
assert.equal(tuning([2,35,-11,33,-29]),null)
assert.equal(tuning([15,16,16,18,-35]),16)
for(const sr of [44100,48000]){
 const measure=(p,offset)=>{
  const t=new PianoTracker(sr)
  t.offset=offset
  const freq=440*2**((p-69+.22)/12)
  let r
  for(let i=0;i<16;i++)r=t.push(Float32Array.from({length:384},(_,j)=>.28*Math.sin(2*Math.PI*freq*(i*384+j)/sr)))
  assert.equal(r.p,p)
  return r.cents
 }
 const offset=tuning(targets.map(p=>measure(p,0)))
 assert(Math.abs(offset-22)<4)
 for(const p of targets)assert(Math.abs(measure(p,offset))<4)
 console.log(sr,offset)
}
for(const h of [true,false])assert.equal(palm(h).match(/data-num/g).length,5)
