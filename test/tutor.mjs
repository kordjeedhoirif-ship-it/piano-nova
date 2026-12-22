import {daily,record,plan} from '../dist/tutor.js'
import assert from 'node:assert/strict'
const a={},d=daily(null,'1'),left={p:48,h:0},right={p:60,h:1}
record(a,d,[left,right],55,0,false,60,null)
assert.equal(a.hands[0].miss+a.hands[1].miss,0)
record(a,d,[left],49,2,false,1,.6)
record(a,d,[right],60,3,true,2,.1)
assert.equal(d.seconds,3)
assert.equal(plan(a).weaker,0)
assert.equal(plan(a).at,2)
assert.equal(plan(a).confusion[0],'48-49')
assert.equal(daily(d,'2').seconds,0)
assert.equal(daily(d,'1').seconds,3)
console.log('Tutor OK')
