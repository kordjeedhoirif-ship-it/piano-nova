import {identify,musical} from '../dist/scan.js'
import assert from 'node:assert/strict'
const w=800,h=220,gray=new Uint8Array(w*h).fill(255)
for(let r=0;r<5;r++)for(let x=20;x<780;x++)gray[(60+r*12)*w+x]=0
for(let k=0;k<8;k++){
 const cy=120-6*k,cx=125+k*85
 for(let x=-8;x<=8;x++)for(let y=-6;y<=6;y++)if((x/7)**2+(y/5)**2<=1)gray[(cy+y)*w+cx+x]=0
 for(let y=-38;y<=0;y++)gray[(cy+y)*w+cx+6]=gray[(cy+y)*w+cx+7]=0
}
const {dots,staves}=identify(gray,w,h)
assert.equal(staves.length,1)
assert.deepEqual(musical(dots,staves,'treble',90).map(n=>n.p),[60,62,64,65,67,69,71,72])
assert.deepEqual(musical(dots,staves,'bass',90).map(n=>n.p),[40,41,43,45,47,48,50,52])
console.log('Optical staff and scale test passed for both clefs.')
import {tilt} from '../dist/scan.js'
const tilted=new Uint8Array(gray.length).fill(255)
for(let i=0;i<gray.length;i++)tilted[i+w*Math.round(.05*(i%w-w/2))]=gray[i]
assert.ok(Math.abs(tilt(tilted,w,h)-Math.atan(.05))<.002)
assert.equal(tilt(gray,w,h),0)
assert.deepEqual(musical(dots,staves,'treble',90,1).map(n=>n.p),[60,62,64,66,67,69,71,72])
import {balance} from '../dist/scan.js'
const shadow=gray.map((v,i)=>(v?1:.46)*(78+170*(i%w)/w))
const corrected=identify(balance(shadow,w,h),w,h)
assert.deepEqual(musical(corrected.dots,corrected.staves,'treble',90).map(n=>n.p),[60,62,64,65,67,69,71,72])
console.log('Uneven light OK')
import {guide} from '../dist/scan.js'
const manual=identify(gray,w,h,[guide(108,60,w)])
assert.deepEqual(musical(manual.dots,manual.staves,'treble',90).map(n=>n.p),[60,62,64,65,67,69,71,72])
assert.throws(()=>guide(20,25,w))
const narrow=new Uint8Array(w*h).fill(255)
for(let r=0;r<5;r++)narrow.fill(0,(60+r*12)*w+30,(60+r*12)*w+170)
assert.equal(identify(narrow,w,h).staves.length,1)
console.log('Manual staff and short lines OK')
