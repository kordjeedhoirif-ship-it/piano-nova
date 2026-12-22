import {PianoTracker} from '../dist/listening.js'
import {detect} from '../dist/engine.js'
import {execFileSync} from 'node:child_process'
const samples=new Map()
import assert from 'node:assert/strict'
const sr=Number(process.argv[2]||48000),block=128*Math.max(2,Math.round(sr*.008/128))
function sample(n){
 if(samples.has(n))return samples.get(n)
 const chunk=execFileSync('ffmpeg',['-v','error','-i','dist/media/p'+n+'.mp3','-f','f32le','-t','0.68','-ar',String(sr),'-'])
 const data=new Float32Array(chunk.buffer,chunk.byteOffset,chunk.length/4)
 samples.set(n,data)
 return data
}
import {Poly} from '../dist/live.js'
function mix(ns){
 const t=new PianoTracker(sr),poly=new Poly(sr),hits=[]
 const out=new Float32Array(sr*.55)
 ns.forEach(([key,ms])=>{
  const data=sample(key)
  for(let i=Math.round(sr*ms/1000),j=0;i<out.length;i++,j++)out[i]+=data[j]*.18
 })
 for(let i=0;i+block<=out.length;i+=block){
  const r=poly.push(t,t.push(out.subarray(i,i+block)))
  if(r.hit||r.arrivals)hits.push([Math.round(t.elapsed),r.hit?r.p:null,r.arrivals])
 }
 return hits
}

const spectra=ns=>mix(ns).flatMap(x=>x[2]||[])
assert.deepEqual(spectra([[60,0],[63,115],[69,230]]),[60,63,69])
assert.deepEqual(spectra([[48,0],[63,0],[69,0]]).sort(),[48,63,69])
assert.deepEqual(spectra([[60,0],[66,0],[69,0]]).sort(),[60,66,69])
assert.deepEqual(mix([[60,0],[60,220]]).map(x=>x[1]).filter(Boolean),[60,60])
console.log('Overlapping key, three-note chord and reattack tests passed at', sr)
