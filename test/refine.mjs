import {downmix,refine} from '../dist/refine.js'
import assert from 'node:assert/strict'
const left=Float32Array.from({length:320},(_,i)=>Math.sin(i))
assert.deepEqual(downmix(left.slice(),left.map(x=>-x)),left)
const ns=[{p:50,h:0,t:0,d:.7},{p:67,h:1,t:.01,d:.3},{p:65,h:1,t:.52,d:.39}]
const solo=refine(ns,{grid:2,bpm:120,shift:2,solo:true})
assert.deepEqual(solo.map(n=>[n.t,n.p,n.h]),[[0,69,1],[.5,67,1]])
assert.equal(ns[0].p,50)
assert.throws(()=>refine([{p:108,t:0,d:1}],{shift:1}))
console.log('Audio edits OK')
