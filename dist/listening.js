import {Poly} from './live.js'
// The audio tap, independent analysis worker and fall-back analyser use the same tracker.
const pitchMidi=hz=>69+12*Math.log2(hz/440)
export class PianoTracker{
 constructor(rate,threshold=.0024){
  this.rate=rate;this.amp=threshold;this.step=0
  this.ring=new Float32Array(Math.ceil(.104*rate))
  this.d=new Float32Array(Math.ceil(rate/24)+2)
  this.lo=new Float32Array(Math.ceil(rate*.1));this.noise=0;this.lastLevel=0
  this.prev=null;this.active=null;this.streak=0;this.muted=0;this.lastAt=-1000
  this.elapsed=0;this.attack=-999;this.dip=0;this.peak=0;this.invalid=0
 }
 estimate(buf,start,length,rate,low,high,tolerance){
  const max=Math.min(length>>1,Math.ceil(rate/low)),begin=Math.max(2,Math.floor(rate/high))
  const d=this.d,n=length-max
  let sum=0,best=1,lag=0
  d[0]=1
  // Compare backwards so the rising edge carries more weight than the preceding key.
  for(let k=1;k<=max;k++){
   let f=0
   for(let j=start+length-1,stop=j-n;j>stop;j--){let diff=buf[j]-buf[j-k];f+=diff*diff}
   sum+=f;d[k]=sum>0?f*k/sum:1
   if(k>begin&&d[k-1]<.14&&d[k]>=d[k-1]){lag=k-1;best=d[lag];break}
   if(k>=begin&&d[k]<best){lag=k;best=d[k]}
  }
  if(best>tolerance||lag<=1||lag===max)return
  const exact=lag+.5*(d[lag-1]-d[lag+1])/(d[lag-1]+d[lag+1]-2*d[lag]||1)
  const hz=rate/exact,number=pitchMidi(hz)-(this.offset||0)/100,p=Math.round(number)
  if(hz<low||hz>high||p<21||p>108||Math.abs(number-p)>.48)return
  return {p,cents:Math.round((number-p)*100),confidence:1-best}
 }
 inspect(){
  const data=this.ring,rate=this.rate
  // A short full-rate pass resolves high notes, followed by two lower-band passes.
  const short=Math.round(rate*.020)
  let q=this.estimate(data,data.length-short,short,rate,520,4380,.16)
  const div=Math.max(1,Math.round(rate/12500)),r=rate/div,len=Math.floor(data.length/div)
  for(let j=len-1,i=data.length;j>=0;j--){
   let sum=0;for(let k=0;k<div;k++)sum+=data[--i]
   this.lo[j]=sum/div
  }
  const mid=Math.round(.031*r)
  let a=this.estimate(this.lo,len-mid,mid,r,92,Math.min(2300,r*.3),.24)
  if(q&&q.p>89&&(q.confidence>.94||q.confidence>.87&&a&&q.p-a.p===19&&q.confidence+.035>a.confidence))return q
  if(a&&(!q||a.p===q.p||a.confidence>q.confidence-.055)){
   if(a.p>57||a.confidence>.93)return a
  }else if(q)return q
  let b=this.estimate(this.lo,len-Math.round(.062*r),Math.round(.062*r),r,43,850,.24)
  if(b&&(!a||b.confidence>a.confidence+.015))return b
  if(a)return a
  return this.estimate(this.lo,0,len,r,25,400,.23)
 }
 push(chunk){
  const buf=this.ring,n=chunk.length;this.samples=n
  if(n>=buf.length)buf.set(chunk.subarray(n-buf.length))
  else {buf.copyWithin(0,n);buf.set(chunk,buf.length-n)}
  const ms=1000*n/this.rate
  this.elapsed+=ms
  let pow=0
  for(let i=0;i<n;i++)pow+=chunk[i]*chunk[i]
  const rms=Math.sqrt(pow/n)
  const threshold=Math.max(this.amp,this.noise*2.35)
  const rise=rms>Math.max(this.lastLevel*1.72,threshold*1.4)
  if(rise)this.attack=this.elapsed
  this.lastLevel=.6*this.lastLevel+.4*rms
  if(rms<threshold){
   this.muted+=ms;this.noise=.95*this.noise+.05*Math.min(rms,this.amp*1.5)
   this.streak=0;this.prev=null
   if(this.muted>=15.5){this.active=null;this.peak=0}
   return {rms}
  }
  if(this.muted>360)this.lastKey=null
  this.muted=0
  const cand=this.inspect()
  if(!cand){
   this.invalid+=ms;this.prev=null;this.streak=0
   if(this.invalid>75){this.active=null;this.peak=0}
   return {rms}
  }
  const {p,confidence}=cand
  this.invalid=0
  if(p===this.prev)this.streak++
  else{this.prev=p;this.streak=1}
  if(rms<this.peak*.43)this.dip=this.elapsed
  const age=this.elapsed-this.lastAt
  const isTransient=this.elapsed-this.attack<58
  const repeat=this.active===p&&age>113&&isTransient&&this.attack>this.lastAt+85&&
      (this.dip>this.lastAt&&this.attack>=this.dip-12||rms>this.peak*1.55)
  const change=this.active!==p
  // Ignore a single overtone or the dying tail of a chord.
  const harmonic=this.active!==null&&[12,19,24].includes(Math.abs(this.active-p))
  let need=(confidence<.82||harmonic&&!isTransient)?3:2
  if(!isTransient&&change&&this.active!==null&&rms<this.peak*.2)need=5
  let hit=false
  if(this.streak>=need&&age>50&&(change||repeat)){
   if(!isTransient&&harmonic&&rms<this.peak*.15)return {...cand,rms}
   // A slow rebound in a ringing string often crosses the level threshold twice.
   if(this.lastKey===p&&age<720&&!isTransient&&rms<this.lastHitLevel*.48)return {...cand,rms}
   this.lastKey=p;this.lastHitLevel=Math.max(rms,this.lastLevel)
   this.lastAt=this.elapsed;this.active=p;this.peak=rms;this.dip=0;hit=true
  }
  this.peak=Math.max(this.peak*.986,rms)
  return {...cand,rms,hit}
 }
}
export async function listen(ctx,stream,amp,receive){
 const node=ctx.createMediaStreamSource(stream)
 const mute=ctx.createGain();mute.gain.value=0;mute.connect(ctx.destination)
 let processor,worker,timer,watch,tracker,dead=false,sensitivity=amp,offset=0
 function stop(){
  dead=true;clearInterval(timer);clearTimeout(watch);worker?.terminate();processor?.disconnect();node.disconnect();mute.disconnect()
 }
 function fallback(){
  if(dead||timer)return
  clearTimeout(watch)
  worker?.terminate();worker=null;processor?.disconnect();node.disconnect()
  const scope=ctx.createAnalyser()
  scope.fftSize=2048;node.connect(scope);scope.connect(mute)
  const a=new Float32Array(scope.fftSize)
  tracker=new PianoTracker(ctx.sampleRate,sensitivity);tracker.offset=offset
  const poly=new Poly(ctx.sampleRate)
  let at=ctx.currentTime
  timer=setInterval(()=>{
   const now=ctx.currentTime,n=Math.min(a.length,Math.round((now-at)*ctx.sampleRate))
   if(n<ctx.sampleRate*.006||dead)return
   at=now;scope.getFloatTimeDomainData(a)
   receive(poly.push(tracker,tracker.push(a.subarray(a.length-n))))
  },10)
 }
 try{
  if(!ctx.audioWorklet||!window.Worker)throw Error()
  await ctx.audioWorklet.addModule(new URL('./mic-tap.js',import.meta.url))
  const channel=new MessageChannel()
  processor=new AudioWorkletNode(ctx,'nova-input',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
  worker=new Worker(new URL('./mic-worker.js',import.meta.url),{type:'module'})
  // Some mobile engines create a worklet but silently drop the transferred port.
  watch=setTimeout(fallback,1000)
  worker.onmessage=e=>{clearTimeout(watch);if(!dead)receive(e.data)}
  worker.onerror=processor.onprocessorerror=fallback
  worker.postMessage({rate:ctx.sampleRate,amp,port:channel.port1},[channel.port1])
  processor.port.postMessage(channel.port2,[channel.port2])
  node.connect(processor);processor.connect(mute)
 }catch{fallback()}
 return {stop,tune(value){offset=value;if(tracker)tracker.offset=value;worker?.postMessage({offset})},set(value){sensitivity=value;if(tracker)tracker.amp=value;worker?.postMessage({amp:value})}}
}
