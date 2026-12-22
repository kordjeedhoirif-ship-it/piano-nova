import {arrangeScore} from '../dist/score.js'
import assert from 'node:assert/strict'
function one(p,opts={}){
 return {width:1,notes:[{p,h:1,at:0,length:1,start:false,stop:false,staff:1,voice:1}],meter:[4,4],rests:[],changes:[],directions:[],...opts}
}
const arrange=bars=>{const parts=[{id:'P1',bars}];return arrangeScore({parts,all:parts})}
const score=arrange([one(60,{start:true}),one(62,{ending:[1],times:2}),one(64,{ending:[2]}),one(65,{start:true}),one(67,{times:2})])
assert.deepEqual(score.notes.map(n=>n.p),[60,62,60,64,65,67,65,67])
const a=one(60,{directions:[{at:0,bpm:120}]}),b=one(60,{directions:[{at:0,bpm:60}]})
a.notes[0].start=true;b.notes[0].stop=true
assert.deepEqual(arrange([a,b,one(64)]).notes.map(n=>[n.p,n.t,n.d]),[[60,0,1.5],[64,1.5,1]])
console.log('MusicXML repeat, alternate endings, ties and tempo tests passed.')
import {label} from '../dist/engine.js'
assert.equal(label(68,false,true,true),'La♭4')
assert.equal(label(68,true,false,true),'A♭')
assert.equal(label(68,false),'Sol♯4')
