import {fingering} from './fingers.js'
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
export const black=p=>[1,3,6,8,10].includes(p%12)
export function label(p,letters=false,oct=true,flat=false){
 if(flat&&black(p))return label(p+1,letters,false)+'♭'+(oct?Math.floor(p/12)-1:'')
 const a=letters?['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']:['Do','Do♯','Ré','Ré♯','Mi','Fa','Fa♯','Sol','Sol♯','La','La♯','Si']
 return a[p%12]+(oct?Math.floor(p/12)-1:'')
}
export function lower(a,t){
 let i=0,j=a.length
 while(i<j){const m=(i+j)>>>1;if(a[m].t<t)i=m+1;else j=m}
 return i
}
export class Lesson {
 constructor(song,hands=[true,true]){
  this.song=song
  this.groups=[]
  for(const n of song.notes){
   if(!hands[n.h])continue
   let g=this.groups.at(-1)
   if(!g||n.t-g.t>.038){g={t:n.t,notes:[]};this.groups.push(g)}
   if(!g.notes.some(x=>x.p===n.p))g.notes.push(n)
  }
  this.notes=this.groups.flatMap(g=>g.notes)
  this.fingers=fingering(this.groups)
  this.seek(0)
 }
 seek(sec){
  this.t=clamp(sec,0,this.song.duration)
  this.idx=lower(this.groups,this.t-.001)
  if(this.idx===this.groups.length&&this.groups.length){this.idx--;this.t=this.group.t}
  this.found=new Set()
  this.wrong=null
  this.finished=false
 }
 get group(){return this.groups[this.idx]}
 get due(){return this.group?.notes.filter(n=>!this.found.has(n.p))||[]}
 get waiting(){return !!(this.group&&(this.t>=this.group.t-.0001||this.wrong!==null))}
 hit(p){
  const g=this.group
  if(!g)return 'free'
  if(this.found.has(p))return 'again'
  if(!g.notes.some(n=>n.p===p)){this.wrong=p;return 'wrong'}
  this.wrong=null
  this.t=g.t
  this.found.add(p)
  if(this.found.size===g.notes.length){this.idx++;this.found.clear();return 'right'}
  return 'part'
 }
 advance(dt,guided,perform){
  if(this.finished)return
  if(guided&&this.wrong!==null)return
  const to=Math.min(this.song.duration,this.t+dt)
  if(guided&&this.group){this.t=Math.min(to,this.group.t);return}
  while(!guided&&this.group&&this.group.t<=to){
   perform(this.group.notes)
   this.idx++
  }
  this.t=to
  if(!this.group&&this.t>=this.song.duration-.00001)this.finished=true
 }
}
// Tempered pitch estimator for a live single-note input. Difference function
// with cumulative mean normalization and sub-sample interpolation.
export function detect(buf,rate){
 let power=0
 for(let j=0;j<buf.length;j++)power+=buf[j]*buf[j]
 const rms=Math.sqrt(power/buf.length)
 if(rms<.004)return {p:null,rms}
 const max=Math.min(Math.floor(buf.length/2),Math.ceil(rate/26))
 const min=Math.floor(rate/4400),m=buf.length-max
 let total=0,best=1,k=0
 const f=new Float32Array(max+1)
 f[0]=1
 for(let lag=1;lag<=max;lag++){
  let v=0
  for(let i=0;i<m;i++){const d=buf[i]-buf[i+lag];v+=d*d}
  total+=v; f[lag]=total>0?v*lag/total:1
  if(lag>min&&f[lag-1]<.155&&f[lag]>=f[lag-1]){k=lag-1;best=f[k];break}
  if(lag>=min&&f[lag]<best){k=lag;best=f[k]}
 }
 if(best>.28||k<2||k>=max)return {p:null,rms}
 const tau=k+.5*(f[k-1]-f[k+1])/(f[k-1]+f[k+1]-2*f[k]||1)
 const value=69+12*Math.log2(rate/(440*tau)),p=Math.round(value)
 return {p:p>=21&&p<=108&&Math.abs(value-p)<.47?p:null,rms}
}

export class Piano {
 constructor(){
  this.buffers=new Map();this.pending=new Map();this.voices=new Map();this.gain=.8
 }
 init(){
  if(!this.ctx){
   const C=window.AudioContext||window.webkitAudioContext
   const c=this.ctx=new C({latencyHint:'interactive'})
   this.master=c.createGain();this.master.gain.value=this.gain*.55
   // The dry path has neither look-ahead nor convolution latency.
   const clip=c.createWaveShaper()
   clip.curve=Float32Array.from({length:513},(_,i)=>Math.tanh(1.05*(i/256-1)))
   this.master.connect(clip);clip.connect(c.destination)
   const delay=c.createDelay(.4),wet=c.createGain()
   delay.delayTime.value=.083;wet.gain.value=.066
   this.master.connect(delay);delay.connect(wet);wet.connect(clip)
  }
  if(['suspended','interrupted'].includes(this.ctx.state))this.ctx.resume().catch(()=>{})
  return this.ctx
 }
 setVolume(value){this.gain=value;if(this.master)this.master.gain.setTargetAtTime(value*.55,this.ctx.currentTime,.01)}
 root(p){return clamp(Math.round(p/3)*3,21,108)}
 load(p){
  const k=this.root(p)
  if(!this.pending.has(k))this.pending.set(k,fetch('media/p'+k+'.mp3').then(r=>r.arrayBuffer()).then(a=>this.ctx.decodeAudioData(a)).then(b=>this.buffers.set(k,b)).catch(()=>this.pending.delete(k)))
  return this.pending.get(k)
 }
 prepare(notes){
  if(!this.ctx||this.prepared===notes)return
  this.prepared=notes
  for(const p of new Set(notes.map(n=>this.root(n.p))))this.load(p)
 }
 stop(id){
  const stop=this.voices.get(id)
  if(stop){stop();this.voices.delete(id)}
 }
 silence(){for(const k of [...this.voices.keys()])this.stop(k)}
 sound(p,id,duration=0,vel=.8){
  const c=this.init(),now=c.currentTime
  this.stop(id)
  const out=c.createGain(),all=[],k=this.root(p),b=this.buffers.get(k)
  out.connect(this.master)
  out.gain.setValueAtTime(vel,now)
  if(b){
   const s=c.createBufferSource();s.buffer=b;s.playbackRate.value=2**((p-k)/12)
   s.connect(out);s.start(now);all.push(s)
  }else{
   this.load(p)
   const freq=440*2**((p-69)/12)
   for(let i=1;i<=5&&i*freq<c.sampleRate/2;i++){
    const a=c.createGain(),osc=c.createOscillator()
    osc.frequency.value=freq*i*(1+.00013*i*i)
    a.gain.setValueAtTime(.0001,now)
    a.gain.linearRampToValueAtTime([0,.36,.15,.076,.033,.019][i],now+.005)
    a.gain.exponentialRampToValueAtTime(.0001,now+3.8/i)
    a.connect(out);osc.connect(a);osc.start(now);osc.stop(now+4);all.push(osc)
   }
  }
  const release=()=>{
   const at=c.currentTime
   out.gain.cancelScheduledValues(at)
   out.gain.setTargetAtTime(0,at,.055)
   for(const a of all)try{a.stop(at+.35)}catch{}
  }
  this.voices.set(id,release)
  if(duration) {
   out.gain.setTargetAtTime(0,now+duration,.075)
   for(const a of all)a.stop(now+duration+.5)
  }
  all[0].onended=()=>{if(this.voices.get(id)===release)this.voices.delete(id);out.disconnect()}
 }
 click(first){
  const c=this.init(),o=c.createOscillator(),g=c.createGain(),t=c.currentTime
  g.gain.setValueAtTime(.26,t);g.gain.exponentialRampToValueAtTime(.0001,t+.065)
  o.frequency.value=first?1480:975;o.connect(g);g.connect(this.master);o.start();o.stop(t+.075)
 }
}

