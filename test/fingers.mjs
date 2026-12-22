import {Lesson} from '../dist/engine.js'
import {acceptArrival} from '../dist/live.js'
import music from '../dist/music.js'
import hits from '../dist/hits.js'
import assert from 'node:assert/strict'
for(const song of [...music,...hits]){
 const l=new Lesson(song)
 for(const g of l.groups)for(const h of [0,1]){
  const ns=g.notes.filter(n=>n.h===h).sort((a,b)=>a.p-b.p)
  if(ns.length>5||ns.at(-1)?.p-ns[0]?.p>12)continue
  let prev=h?0:6
  for(const n of ns){
   const f=l.fingers.get(n)
   assert(f>=1&&f<=5&&(h?f>prev:f<prev))
   prev=f
  }
 }
}
assert(!acceptArrival(60,{at:0},170,{}))
assert(!acceptArrival(60,{at:0},100,{renewed:[60]}))
assert(acceptArrival(60,{at:0},170,{renewed:[60]}))
console.log('Fingers and repeated note gate OK')
