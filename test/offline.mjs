import vm from 'node:vm'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {combine,storeBackup,validate} from '../dist/backup.js'
import hits from '../dist/hits.js'
import songs from '../dist/music.js'
const a={format:'PianoNova/1',stats:{s0:{ok:7,miss:1,step:3,date:234,done:0}},favs:[...hits,...songs].map(t=>t.id),passed:{'s0-1':true},routine:{day:'2026-12-22',minutes:10,seconds:40,correct:1,errors:3}}
const b=structuredClone(a)
b.stats.s0.date=500;b.stats.s0.ok=12
assert.equal(combine(a,b).stats.s0.ok,12)
assert.equal(combine(b,a).stats.s0.ok,12)
assert.throws(()=>validate({...b,favs:['<script>']}))
const memory=new Map()
assert.throws(()=>storeBackup({getItem:k=>memory.get(k)??null,setItem(k,v){if(memory.size===2)throw Error();memory.set(k,v)},removeItem:k=>memory.delete(k)},a))
assert.equal(memory.size,0)
const root='https://test.invalid/',handlers={},cache=new Map()
let offline=false
const context={URL,self:{registration:{scope:root},clients:{claim(){}},skipWaiting(){},addEventListener(k,v){handlers[k]=v}},caches:{open:async()=>({put:(k,r)=>cache.set(k,r),match:k=>cache.get(k)?.clone(),keys:()=>Array.from(cache.keys(),url=>({url}))}),keys:()=>[]},fetch:async url=>{
 if(offline)throw Error('offline')
 return new Response(fs.readFileSync('dist/'+new URL(url).pathname.slice(1)))
}}
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),context)
let job
for(const type of ['install','activate']){handlers[type]({waitUntil:p=>job=p});await job}
offline=true
for(const url of [root,root+'app.js',root+'media/p60.mp3',root+'vendor/pdf.worker.min.mjs']){
 handlers.fetch({request:new Request(url),respondWith:p=>job=p})
 assert((await (await job).arrayBuffer()).byteLength>100)
}
console.log(cache.size,'cached files, offline requests and backup tests passed')
