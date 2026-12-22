import {spectrum,peaks} from './spectrum.js'
// Track independent spectral peaks across windows. Only emit newly arriving notes.
export class Poly{
 constructor(rate){
  this.rate=rate;this.pending=new Map();this.last=-100
  this.len=Math.round(.086*rate);this.size=2**Math.ceil(Math.log2(this.len*1.65))
  this.analyze=spectrum(this.size,this.len)
 }
 push(t,f){
  const x=t.ring,n=Math.min(x.length-2,t.samples)
  let high=0
  for(let j=x.length-n;j<x.length;j++)high+=(x[j]-2*x[j-1]+x[j-2])**2
  high=Math.sqrt(high/n)
  const base=this.smooth||high
  if(high>base*1.48&&t.elapsed-(this.attack||0)>100&&f.rms>t.amp*1.6){
   this.transient={time:t.elapsed,base,p:f.p}
  }
  this.smooth=.82*base+.18*high
  const tr=this.transient
  if(tr&&t.elapsed-tr.time>35)this.transient=null
  if(this.transient&&t.elapsed-tr.time>=7&&high>tr.base*1.45&&f.p!=null&&tr.p===f.p&&t.active===f.p&&t.elapsed-t.lastAt>125&&t.streak>=4){
   f.restrike=true;f.hit=true;t.lastAt=t.elapsed;this.transient=null
  }
  if(f.hit)this.attack=t.elapsed
  // Low difference tones from two overlapping keys have no fundamental here.
  if(f.hit&&f.p<55){
   const freq=440*2**((f.p-69)/12),omega=2*Math.PI*freq/t.rate
   const size=Math.round(Math.min(.078,2.4/freq)*t.rate)
   let a=0,b=0,energy=0
   for(let j=0;j<size;j++){
    const v=x[x.length-1-j]
    a+=v*Math.sin(omega*j);b+=v*Math.cos(omega*j);energy+=v*v
   }
   if((a*a+b*b)<.012*size*energy)f.hit=false
  }
  if(f.hit){
   const prev=this.confirmed
   if(prev&&t.elapsed-prev.time<330&&!f.restrike&&t.elapsed-t.attack>75&&[0,12,19,24].includes(Math.abs(prev.p-f.p)))f.hit=false
   if(f.hit)this.confirmed={p:f.p,time:t.elapsed}
  }
  if(f.hit&&t.elapsed-t.attack<100&&t.elapsed>t.attack)f.attackMs=t.elapsed-t.attack
  if(t.elapsed-this.last<19)return f
  this.last=t.elapsed
  const next=[]
  if(f.rms>=t.amp){
   const a=this.analyze(t.ring,t.ring.length-this.len)
   const all=peaks(a,this.rate/this.size*2**(-(t.offset||0)/1200),7)
   for(const n of all){
    const harmonic=all.some(m=>m.p<n.p&&m.power>n.power*.62&&Math.abs(n.bin/m.bin-Math.round(n.bin/m.bin))<.025*n.bin/m.bin)
    const half=Math.round(n.bin/2)
    if(n.p>=50&&Math.max(a[half-1],a[half],a[half+1])>n.power*.2)continue
    if(harmonic||n.power<t.amp*.32)continue
    const old=this.pending.get(n.p)
    const streak=old&&this.last-old.at<38?old.streak+1:1
    const fresh=!old||this.last-old.at>100||n.power>old.power*2.6
    const renewed=fresh?!!old&&(this.last-old.at>100||t.elapsed-t.attack<70):old.renewed
    const state={renewed,streak,power:n.power,at:this.last,fired:fresh?false:old.fired}
    if(streak>=2&&!state.fired){
     state.fired=true;next.push(n.p);if(renewed)(f.renewed??=[]).push(n.p)
    }
    this.pending.set(n.p,state)
   }
  }
  if(next.length)f.arrivals=next
  return f
 }
}

// A second spectral confirmation alone can be the tail of the first attack.
export function acceptArrival(key,previous,time,frame){
 if(!previous)return true
 const gap=time-previous.at
 return gap>=320||(gap>=145&&frame.renewed?.includes(key)===true)
}
