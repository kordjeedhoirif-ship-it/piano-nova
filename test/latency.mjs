import {Poly} from '../dist/live.js'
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
function test(b,tracker=new PianoTracker(sr)){
 let hits=[],poly=new Poly(sr)
 for(let j=0;j+block<=b.length;j+=block){
  const r=poly.push(tracker,tracker.push(b.subarray(j,j+block))); if(r.hit)hits.push([r.p,Math.round((j+block)*1000/sr)])
 }
 return hits
}
const keys=Array.from({length:30},(_,i)=>21+3*i)
let prev=[],delays=[],a=0
for(const p of keys){
 const b=sample(p),hits=test(b),soft=test(b.map(x=>x*.035))
 const buf=new Float32Array(b.length+4096);buf.set(b,4096)
 let prevN=null
 for(let j=Math.round(sr/30);j<b.length;j+=Math.round(sr/30)){
  const note=detect(buf.subarray(j,j+4096),sr).p
  if(prevN===p&&note===p){prev.push(Math.round(1000*j/sr));break}
  prevN=note
 }
 if(hits[0]?.[0]===p){delays.push(hits[0][1]);a++}
 assert.deepEqual(hits.map(x=>x[0]),[p]);assert.deepEqual(soft.map(x=>x[0]),[p])
}
function sequence(ps,gap=25,duration=210){
 const len=Math.round((duration+gap)*sr/1000)
 const buf=new Float32Array(len*ps.length)
 ps.forEach((p,i)=>buf.set(sample(p).subarray(0,Math.round(duration*sr/1000)),len*i))
 return test(buf)
}
const melody=[60,60,67,67,69,69,67,65,65,64,64,62,62,60].map(p=>Math.round(p/3)*3)
const med=a=>{a.sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
console.log({sr,a,medianNewMS:med(delays),medianOldMS:med(prev),oldCorrect:prev.length,melody,detected:sequence(melody).map(x=>x[0]),legato:sequence([60,63,66,69,72,75,78,81,69,60],0).map(x=>x[0])})
assert.equal(a,keys.length)
assert.deepEqual(sequence(melody).map(x=>x[0]),melody)
const legato=[60,63,66,69,72,75,78,81,69,60]
assert.deepEqual(sequence(legato,0).map(x=>x[0]),legato)
assert.ok(med(delays)<med(prev))


const missed=[]
for(let p=21;p<=108;p++){
 const root=Math.round(p/3)*3, speed=2**((p-root)/12)
 const x=sample(root)
 const b=new Float32Array(Math.round(sr*.45))
 for(let i=0;i<b.length;i++){
  const t=i*speed,j=Math.floor(t)
  b[i]=(j+1<x.length?x[j]+(x[j+1]-x[j])*(t-j):0)*.17+Math.sin(2*Math.PI*50*i/sr)*.0003+Math.sin(10.27*i*i)*.0005
 }
 const notes=test(b)
 if(notes.length!==1||notes[0][0]!==p)missed.push([p,notes])
}
console.log('Resampled + light noise',sr,88-missed.length,JSON.stringify(missed))

assert.deepEqual(missed,[])
