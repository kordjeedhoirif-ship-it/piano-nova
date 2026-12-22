import assert from 'node:assert/strict'
import originals from '../dist/music.js'
import hits from '../dist/hits.js'
const songs=[...originals,...hits]
import {detect,Lesson} from '../dist/engine.js'
import {readMidi,writeMidi} from '../dist/midi.js'
import {transcribe} from '../dist/transcribe.js'
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'

assert.equal(songs.length,213)
let groups=0,chords=0
for(const song of songs){
 assert.ok(song.duration>10 && song.notes.every(n=>n.t>=0&&n.p>=21&&n.p<=108&&n.d>0&&n.t+n.d<=song.duration+.001),song.name)
 const decoded=readMidi(writeMidi(song).buffer)
 assert.equal(decoded.bpm,song.bpm)
 assert.equal(decoded.notes.length,song.notes.length,song.name)
 const L=new Lesson(song)
 while(L.group){
  const g=L.group
  L.advance(999,true)
  assert.equal(L.t,g.t)
  if(g.notes.length>1)chords++
  groups++
  const wrong=[36,67,84,108].find(p=>g.notes.every(n=>n.p!==p))
  assert.equal(L.hit(wrong),'wrong')
  L.advance(99,true);assert.equal(L.group,g);assert.equal(L.t,g.t)
  for(const n of g.notes.slice(0,-1)){
   assert.equal(L.hit(n.p),'part')
   assert.equal(L.hit(n.p),'again')
   L.advance(80,true)
   assert.equal(L.group,g)
  }
  assert.equal(L.hit(g.notes.at(-1).p),'right')
 }
 L.advance(999,true);assert.equal(L.finished,true)
 L.seek(0)
 let played=0
 L.advance(999,false,ns=>played+=ns.length)
 assert.equal(played,L.notes.length,song.name)
 for(const h of [0,1]){
  const filtered=new Lesson(song,[h===0,h===1])
  assert.ok(filtered.notes.length&&filtered.notes.every(n=>n.h===h))
 }
}
console.log('Guided and listen tests passed for all songs, including MIDI round trips.',groups,'steps and',chords,'chords.')
const rate=16000
function audio(p,rate=16000){
 const chunk=execFileSync('ffmpeg',['-v','error','-i','dist/media/p'+p+'.mp3','-f','f32le','-t','0.49','-ar',rate+'','-'])
 return new Float32Array(chunk.buffer,chunk.byteOffset,chunk.length/4)
}
let file=new Float32Array(rate*12),target=[]
for(let p=36;p<=93;p+=3){
 const a=audio(p)
 file.set(a,9600*((p-36)/3));target.push(p)
 const b=audio(p,48000)
 const results=[.03,.095,.15,.25,.35].map(t=>detect(b.subarray(t*48000,t*48000+4096),48000).p)
 assert.ok(results.every(n=>n===p),JSON.stringify({p,results}))
}
assert.equal(detect(new Float32Array(4096),48000).p,null)
assert.throws(()=>transcribe(new Float32Array(rate),rate))
console.log('Pitch detection matched 100 frames from 20 piano samples.')
console.time('transcribe12s')
let score=transcribe(file,rate,false)
console.timeEnd('transcribe12s')
console.log('Detected melody',score.notes.map(n=>n.p))
let chord=new Float32Array(rate)
for(let p of [48,60,63,69])audio(p).forEach((v,i)=>chord[i]+=v*.24)
const four=transcribe(chord,rate,true).notes.map(n=>n.p).sort()
assert.deepEqual(four,[48,60,63,69])
console.log('Detected piano chord',four)
if(process.argv[2]){
 const dir=process.argv[2]
 writeFileSync(dir+'/canon.mid',writeMidi(songs[0]))
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar','16000','-ac','1','-i','-',dir+'/piano.wav'],{input:Buffer.from(file.buffer)})
}
assert.deepEqual(score.notes.map(n=>n.p),target)
