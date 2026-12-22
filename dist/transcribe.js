import {detect} from './engine.js'
// Local short-time spectral analysis. The dominant-voice pass favors strong
// fundamentals. The piano pass keeps up to four independent spectral peaks.
import {spectrum,peaks} from './spectrum.js'
function guessTempo(events){
 const intervals=[]
 for(let i=1;i<events.length;i++){
  const gap=events[i].t-events[i-1].t
  if(gap>=.16&&gap<1.6)intervals.push(gap)
  if(intervals.length>500)break
 }
 if(!intervals.length)return 90
 let best=0,bpm=90
 for(let b=60;b<=156;b++){
  const sum=intervals.reduce((sum,t)=>{
   const q=t*b/60
   return sum+Math.exp(-((q*2-Math.round(q*2))**2)/.027)*(1+(Math.round(q*2)%2===0?.12:0))
  },0)*(1-.05*Math.abs(b-100)/60)
  if(sum>best){best=sum;bpm=b}
 }
 return bpm
}
export function transcribe(a,sr,poly=false,progress=()=>{}){
 const len=Math.round(.105*sr),hop=Math.round(.024*sr),dt=hop/sr
 const nfft=2**Math.ceil(Math.log2(len*1.6)),analyse=spectrum(nfft,len)
 const events=[],active=new Map(),lowBand=new Float32Array(len>>1)
 let peak=0
 for(let i=0;i<a.length;i+=3)peak=Math.max(peak,Math.abs(a[i]))
 if(peak<.0001)throw Error('Le fichier est silencieux. Essaie une piste de piano bien audible.')
 const gate=peak*.007
 function finish(n){
  active.delete(n.p)
  if(n.frames<(poly?5:3)||n.max<gate)return
  const t=Math.max(0,n.start*dt-.012)
  events.push({p:n.p,t,d:Math.max(.085,(n.end-n.start+.92)*dt),h:poly&&n.p<60?0:1,v:Math.min(.94,.47+Math.sqrt(n.max/peak))})
 }
 for(let frame=0;frame*hop<a.length;frame++){
  const spectrum=analyse(a,frame*hop-(len>>1))
  const picks=peaks(spectrum,sr/nfft,poly?4:1)
  // The second or third partial can dominate the lowest piano strings.
  // Check periodicity independently before folding a harmonic down.
  if(!poly&&picks.length&&picks[0].p<=60){
   const start=frame*hop-(len>>1)
   for(let j=0;j<lowBand.length;j++)lowBand[j]=((a[start+j*2]||0)+(a[start+j*2+1]||0))*.5
   const ref=detect(lowBand,sr/2).p
   if(ref!=null&&ref>=27&&[12,19,24,28,31].includes(picks[0].p-ref))picks[0].p=ref
  }
  for(const {p,power} of picks){
   if(power<gate*.48)continue
   let note=active.get(p)
   if(note&&frame-note.start>6&&power>note.last*1.85&&power>note.max*.29){finish(note);note=null}
   if(!note){note={p,start:frame,end:frame,frames:0,max:0};active.set(p,note)}
   note.frames++;note.last=power;note.max=Math.max(note.max,power);note.end=frame
  }
  for(const n of active.values())if(frame-n.end>(poly?2:1))finish(n)
  if(frame%64===0)progress(frame*hop/a.length)
 }
 for(const n of active.values())finish(n)
 events.sort((a,b)=>a.t-b.t||a.p-b.p)
 if(!events.length)throw Error('Pas de hauteur stable détectée. Essaie une mélodie plus isolée ou un fichier MIDI.')
 const notes=[],begin=events[0].t
 let chord=-1
 for(const n of events){
  n.t-=begin
  if(poly){
   if(n.t-chord<.072)n.t=chord
   else chord=n.t
  }
  const prev=notes.at(-1)
  if(prev&&!poly){
   const gap=n.t-prev.t-prev.d
   if(prev.p===n.p&&gap>.032&&gap<.103&&n.v<prev.v+.018){
    prev.d=n.t-prev.t+n.d
    continue
   }
   prev.d=Math.min(prev.d,n.t-prev.t)
  }
  notes.push(n)
 }
 const bpm=guessTempo(notes)
 return {notes,bpm,beats:4}
}
if(typeof self!=='undefined'&&typeof document==='undefined')self.onmessage=({data})=>{
 try{
  const result=transcribe(data.audio,data.rate,data.poly,value=>self.postMessage({value}))
  self.postMessage({result})
 }catch(e){self.postMessage({error:e.message})}
}

