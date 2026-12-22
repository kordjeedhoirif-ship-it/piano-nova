// Standard MIDI Files, format 0 and 1. Read all tempo changes before converting ticks.
export function readMidi(buffer){
 const a=new Uint8Array(buffer),dv=new DataView(buffer)
 let i=0,end=a.length
 const error=m=>{throw new Error(m||'Fichier MIDI incomplet ou illisible.')}
 function take(n){if(i+n>end||n<0)error();i+=n;return i-n}
 function tag(){return String.fromCharCode(...a.subarray(i,take(4)+4))}
 const u32=()=>dv.getUint32(take(4)),u16=()=>dv.getUint16(take(2)),byte=()=>a[take(1)]
 function variable(){
  let v=0
  for(let n=0;n<4;n++){const q=byte();v=v*128+(q&127);if(!(q&128))return v}
  error()
 }
 if(tag()!=='MThd')error()
 const len=u32(),head=i
 if(len<6)error()
 const format=u16(),tracks=u16(),division=u16()
 if(format>1||division&0x8000||!division)error('Utilise un MIDI standard de type 0 ou 1 avec une résolution en temps musicaux.')
 if(!tracks||tracks>1024)error()
 take(head+len-i)
 const tempi=[{tick:0,us:500000}],raw=[]
 let beats=4
 for(let track=0;track<tracks;track++){
  const id=tag(),size=u32()
  if(id!=='MTrk'){take(size);track--;continue}
  end=i+size;if(end>a.length)error()
  let tick=0,running=0
  const on=new Map()
  function close(k){
   const note=on.get(k);if(!note)return
   note.stop=tick===note.start?tick+division/4:tick;on.delete(k)
   if(raw.length>=80000)error('Partition très dense. Exporte uniquement les pistes de piano.')
   raw.push(note)
  }
  while(i<end){
   tick+=variable()
   let cmd=byte()
   if(cmd<128){if(!running)error();cmd=running;i--}
   else if(cmd<240)running=cmd
   if(cmd===255){
    const type=byte(),n=variable(),loc=take(n)
    if(type===81&&n===3){
     const us=a[loc]*65536+a[loc+1]*256+a[loc+2]
     if(us>0)tempi.push({tick,us})
    }
    if(type===88&&n>1&&tick===0)beats=a[loc]||4
    if(type===47)break
   }else if(cmd===240||cmd===247)take(variable())
   else if(cmd<240){
    const kind=cmd>>4,channel=cmd&15,x=byte(),y=kind===12||kind===13?0:byte()
    if(channel===9||x<21||x>108||!([8,9].includes(kind)))continue
    const k=channel*128+x
    close(k)
    if(kind===9&&y>0)on.set(k,{start:tick,p:x,v:Math.min(1,.26+y/165),track})
   }else error()
  }
  for(const k of on.keys())close(k)
  i=end;end=a.length
 }
 if(!raw.length)error('Ce fichier ne contient aucune note de piano jouable.')
 tempi.sort((a,b)=>a.tick-b.tick)
 let prev={t:0,tick:0,us:500000}
 for(const e of tempi){e.t=prev.t+(e.tick-prev.tick)*prev.us/1e6/division;prev=e}
 const at=t=>{
  let l=0,r=tempi.length
  while(l+1<r){const m=(l+r)>>1;if(tempi[m].tick<=t)l=m;else r=m}
  const seg=tempi[l];return seg.t+(t-seg.tick)*seg.us/1e6/division
 }
 const groups=new Map()
 for(const n of raw){
  if(!groups.has(n.track))groups.set(n.track,{n:0,sum:0})
  const g=groups.get(n.track);g.sum+=n.p;g.n++
 }
 const avg=[...groups].map(([key,v])=>[key,v.sum/v.n]).sort((a,b)=>a[1]-b[1])
 const split=avg.length===2&&avg[1][1]-avg[0][1]>4
 const lone=groups.size===1&&raw.every(n=>n.p>=53)
 raw.sort((a,b)=>a.start-b.start||a.p-b.p)
 const begin=at(raw[0].start)
 const notes=[]
 for(const n of raw){
  if(notes.at(-1)?.p===n.p&&Math.abs(notes.at(-1).t-(at(n.start)-begin))<.001)continue
  const h=split?Number(n.track===avg[1][0]):lone?1:+(n.p>=60)
  notes.push({p:n.p,t:at(n.start)-begin,d:Math.max(.058,at(n.stop)-at(n.start)),h,v:n.v})
 }
 const bpm=Math.round(60000000/tempi.filter(e=>e.tick<=raw[0].start).at(-1).us)
 return {notes,bpm,beats}
}
export function writeMidi(song){
 const put=(n,l)=>Array.from({length:l},(_,i)=>(n>>(8*(l-1-i)))&255)
 const vlq=n=>{const r=[n&127];while(n>>=7)r.unshift((n&127)|128);return r}
 const bpm=Math.max(4,song.bpm),resolution=480
 const data=[77,84,104,100,0,0,0,6,0,1,0,2,...put(resolution,2)]
 const ticks=t=>Math.round(t*bpm/60*resolution)
 for(const h of [0,1]){
  const events=[]
  for(const {p,t,d,v,h:hand} of song.notes)if(h===hand){
   const start=ticks(t)
   events.push([start,144+h,p,Math.min(127,Math.round(v*110))],[Math.max(start+1,ticks(t+d)),128+h,p,0])
  }
  events.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  let last=0
  const track=!h?[0,255,81,3,...put(Math.round(60000000/bpm),3),0,255,88,4,song.beats,2,24,8]:[]
  for(const [t,...ev] of events){track.push(...vlq(t-last),...ev);last=t}
  track.push(0,255,47,0)
  data.push(77,84,114,107,...put(track.length,4))
  for(const x of track)data.push(x)
 }
 return new Uint8Array(data)
}
