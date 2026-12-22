import {lower,clamp,black,label} from './engine.js'
const $=s=>document.getElementById(s)
const whites=Array.from({length:88},(_,i)=>21+i).filter(i=>!black(i))
const baseColors=[['#b0e8ff','#65baff','#4d91ff','83,165,255'],['#ffe0a6','#ffa56f','#ff805c','255,142,88']]
const whiteIndex=p=>whites.indexOf(black(p)?p-1:p)
export const codePitches={KeyQ:0,Digit2:1,KeyW:2,Digit3:3,KeyE:4,KeyR:5,Digit5:6,KeyT:7,Digit6:8,KeyY:9,Digit7:10,KeyU:11,KeyI:12,Digit9:13,KeyO:14,Digit0:15,KeyP:16,BracketLeft:17,Equal:18,BracketRight:19,KeyZ:-12,KeyS:-11,KeyX:-10,KeyD:-9,KeyC:-8,KeyV:-7,KeyG:-6,KeyB:-5,KeyH:-4,KeyN:-3,KeyJ:-2,KeyM:-1}
const azerty='A2Z3ER5T6Y7UI9O0P^=$WSXDCVGBHNJ,'
export function charFor(p,base){
 const k=Object.values(codePitches).indexOf(p-base)
 return k<0?'':azerty[k]
}
const scenes={
 nova:baseColors,
 neon:[['#bbffff','#28deff','#0079ff','19,216,255'],['#ffe5f8','#ff8ccb','#ff5899','255,93,177']],
 classic:[['#d7eaff','#8eb9e6','#779ccc','143,189,238'],['#fff2c7','#f7be72','#d78647','247,181,99']]
}
export class Stage{
 constructor(state){
  this.state=state;this.canvas=$('sheet');this.ctx=this.canvas.getContext('2d')
  this.keys=$('keys');this.roll=$('roll');this.nodes=new Map();this.lights=new Map();this.targets=new Set();this.fx=[]
  this.ob=new ResizeObserver(()=>this.resize());this.ob.observe(this.roll)
 }
 resize(){
  this.w=this.roll.clientWidth;this.h=this.roll.clientHeight
  const dpr= Math.min(devicePixelRatio||1,2.4)
  this.canvas.width=Math.round(this.w*dpr);this.canvas.height=Math.round(this.h*dpr)
  this.ctx.setTransform(dpr,0,0,dpr,0,0)
  this.layout(true)
  this.draw()
 }
 range(){
  const s=this.state,L=s.lesson
  const {w}=this
  let count=w<530?17:w<780?20:w<1024?23:25
  const all=L.notes
  const large=w<530?(s.pref.phoneKeys??true):s.pref.big
  if(large)count=w<530?10:w<760?12:15
  let first=whiteIndex(43)
  const min=s.low,max=s.high
  const upper=whiteIndex(max)+(black(max)?1:0)
  const span=upper-whiteIndex(min)+1
  if(!large&&w<530&&span<=13)count=Math.max(11,span+2)
  if(span+1<=(large?count:Math.max(count+3,27))){
   count=Math.max(count,span+1)
   if(w<1024||first>=whiteIndex(min)||first+count-1<=upper){
    first=Math.floor((whiteIndex(min)+upper+1-count)/2)
   }
  }else if(!large&&span+1<=Math.max(count,Math.floor(w/25))){
   count=span+2;first=whiteIndex(min)-1
  }else{
   const expected=s.snippet&&L.idx>s.snippet.b?L.groups[s.snippet.a]:L.group
   const firstNote=lower(all,expected?.t??L.t)
   const window=all.slice(firstNote,firstNote+15)
   const play=expected?.notes||all.slice(-1)
   let a=Math.min(...play.map(n=>whiteIndex(n.p))),b=Math.max(...play.map(n=>whiteIndex(n.p)))
   count=Math.max(count,b-a+3)
   for(const n of window){
    const i=whiteIndex(n.p)
    if(i-Math.min(i,a)+1<=count-2&&Math.max(i,b)-Math.min(i,a)+1<=count-2){a=Math.min(a,i);b=Math.max(b,i)}
   }
   first=this.first!==undefined&&this.count===count&&this.first<a&&this.first+count-2>=b?this.first:Math.floor((a+b+1-count)/2)
  }
  count=Math.min(count,whites.length)
  return [clamp(first,0,whites.length-count),count]
 }
 layout(force=false){
  if(!this.w)return
  const [first,count]=this.range()
  if(force||first!==this.first||count!==this.count){
   this.count=count;this.first=first
   this.kw=this.w/count;this.x=new Map();this.nodes.clear()
   const frag=document.createDocumentFragment(),s=this.state
   for(let p=whites[first];p<=whites[first+count-1];p++){
    const isB=black(p),i=whiteIndex(p)-first
    const off=({1:-.055,3:.055,6:-.075,8:0,10:.075})[p%12]||0
    const cx=(i+(isB?1+off:.5))*this.kw
    const k=document.createElement('div')
    k.className='key '+(isB?'black':'white')+(p%12===0?' tonic':'')
    const width=this.kw*(isB?.602:1)
    k.style.left=cx-width/2+'px';k.style.width=width+'px';k.dataset.p=p
    k.setAttribute('role','button');k.setAttribute('aria-label',label(p,s.pref.letters,true,s.flats))
    k.setAttribute('title',label(p,s.pref.letters,true,s.flats))
    const text=document.createElement('span')
    if(s.pref.kb)text.textContent=charFor(p,s.base)
    else if(!isB&&s.pref.names&&(this.kw>=18||p%12===0))text.textContent=label(p,s.pref.letters,p%12===0)
    if(this.kw<25)text.style.fontSize=(p%12===0?10:Math.min(11,this.kw*.51))+'px'
    k.append(text)
    this.nodes.set(p,k);this.x.set(p,cx);frag.append(k)
   }
   this.keys.replaceChildren(frag)
   this.makeGrid()
  }
  this.targets.clear()
  const L=this.state.lesson
  if(this.state.guided&&L.waiting&&this.state.pref.guide)for(const n of L.due){
   this.targets.add(n.p)
   const node=this.nodes.get(n.p)
   if(node){
    node.dataset.h=n.h
    const finger=this.state.pref.fingers&&L.fingers.get(n)
    if(finger)node.dataset.finger=finger
    else delete node.dataset.finger
   }
  }
  for(const [p,node] of this.nodes){
   node.classList.toggle('target',this.targets.has(p))
   node.classList.toggle('incorrect',this.state.guided&&L.wrong===p)
   node.classList.toggle('pressed',this.lights.has(p));node.classList.toggle('bad',!!this.lights.get(p)?.bad)
  }
 }
 makeGrid(){
  const {canvas,x,kw,w,h}=this
  this.bg=document.createElement('canvas');this.bg.width=canvas.width;this.bg.height=canvas.height
  const g=this.bg.getContext('2d')
  g.setTransform(this.ctx.getTransform())
  const grad=g.createLinearGradient(0,0,0,h)
  const scene=this.state.pref.scene||"nova"
  const bg=scene==='classic'?['#100f11','#21191b','#39241e']:scene==='neon'?['#030612','#090829','#1d0b32']:['#090d1c','#101225','#19182d']
  grad.addColorStop(0,bg[0]);grad.addColorStop(.7,bg[1]);grad.addColorStop(1,bg[2])
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(const [pos,color] of [[.22,scenes[scene][0][3]],[.76,scenes[scene][1][3]]]){
   const halo=g.createRadialGradient(w*pos,h*1.1,0,w*pos,h*1.1,Math.max(w*.36,h*.77))
   halo.addColorStop(0,'rgba('+color+',.19)');halo.addColorStop(1,'rgba('+color+',0)')
   g.fillStyle=halo;g.fillRect(0,0,w,h)
  }
  for(const [p,cx] of x)if(!black(p)){
   const a=[0,5].includes(p%12)
   if([2,5,9].includes(p%12)){g.fillStyle='rgba(114,122,155,.033)';g.fillRect(cx-kw/2,0,kw,h)}
   g.fillStyle=a?'#ffffff19':'#ffffff0d'
   g.fillRect(Math.round(cx-kw/2),0,a?1.4:1,h)
  }
 }
 light(p,id,bad=false,ms=0,h){
  const node=this.nodes.get(p)
  this.lights.set(p,{id,bad,h})
  if(node){node.classList.add('pressed');node.classList.toggle('bad',bad);if(h!==undefined)node.style.setProperty('--hit',h?'var(--orange)':'var(--blue)')}
  if(this.state.pref.sparkles&&!bad&&this.x.has(p)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const emit=performance.now()
   for(let i=0;i<8;i++)this.fx.push({emit,p,h,dx:(Math.random()-.5)*this.kw*1.6,dy:Math.random()*65+20})
   if(this.fx.length>120)this.fx.splice(0,this.fx.length-120)
  }
  if(ms){
   const current=this.lights.get(p)
   setTimeout(()=>{if(current===this.lights.get(p)){this.clear(p,id);this.draw()}},ms)
  }
 }
 clear(p,id){
  if(this.lights.get(p)?.id!==id)return
  const node=this.nodes.get(p)
  if(node){node.classList.remove('pressed','bad');node.style.removeProperty('--hit')}
  this.lights.delete(p)
 }
 stop(){for(const [p,{id}] of this.lights)this.clear(p,id)}
 get scale(){
  const beat=60/this.state.song.bpm
  return this.h/((this.h<220?5.85:this.h<345?6.55:7.55)*clamp(beat,.44,.96)*this.state.pref.zoom)
 }
 draw(){
  if(!this.bg||!this.h||!this.w)return
  const {w,h,kw,x,ctx:g,state:s}=this,L=s.lesson,colors=scenes[s.pref.scene]||baseColors
  const beat=60/s.song.bpm,measure=beat*s.song.beats,px=this.scale,t=L.t
  const ahead=h/px
  g.drawImage(this.bg,0,0,w,h)
  const gap=h<230?measure:measure/2
  for(let i=Math.ceil(t/gap);i*gap<=t+ahead;i++){
   const y=Math.round(h-(i*gap-t)*px)
   const main=h<230||i%2===0
   g.fillStyle=main?'#ffffff18':'#ffffff0c';g.fillRect(0,y,w,1)
   if(main&&w>=600){g.fillStyle='#777986';g.font='600 12px DM, sans-serif';g.textAlign='left';g.fillText(String(Math.round(i*gap/measure)+1),12,y-10)}
  }
  // Light lingers over the strike line as the corresponding key is played.
  for(const p of new Set([...this.targets,...this.lights.keys()])){
   if(!x.has(p))continue
   const c=x.get(p),lum=this.lights.get(p)
   const rgb=lum?lum.bad?'255,80,87':lum.h!==undefined?colors[lum.h][3]:'66,241,172':colors[this.nodes.get(p).dataset.h][3]
   const gl=g.createLinearGradient(0,h,0,h-Math.min(h,kw*3.7))
   gl.addColorStop(0,'rgba('+rgb+',.27)');gl.addColorStop(1,'rgba('+rgb+',0)')
   g.fillStyle=gl;g.fillRect(c-kw*.5,0,kw,h)
   const light=g.createRadialGradient(c,h,0,c,h,kw*1.45)
   light.addColorStop(0,'rgba('+rgb+',.38)');light.addColorStop(1,'rgba('+rgb+',0)')
   g.fillStyle=light;g.fillRect(c-kw*1.5,h-kw*1.5,kw*3,kw*1.5)
  }
  const i0=lower(L.notes,Math.max(0,t-8))
  const stack=new Map()
  for(let i=lower(L.notes,t+ahead+.06)-1;i>=i0;i--){
   const n=L.notes[i],p=n.p,c=x.get(p)
   if(c==null||n.t+n.d<t-.001||n.t<t-.01&&s.guided&&!this.lights.has(p))continue
   if(s.guided&&L.found.has(p)&&n.t<=t+.039)continue
   const isB=black(p),pal=colors[n.h]
   const bottom=h-(n.t-t)*px
   const bw=Math.min(74,kw*(isB?(kw<28?.79:.6):(kw<28?.9:.83)))
   const minH=Math.min(31,kw*.94,h*.168)
   const length=Math.max(minH,Math.min(n.d*px-3,bottom-(stack.get(p)??-Infinity)-3))
   stack.set(p,bottom)
   const top=bottom-length,a=c-bw/2
   const radius=Math.min(bw*.215,length*.29,11)
   const grad=g.createLinearGradient(a,top,a+bw,bottom)
   grad.addColorStop(0,pal[0]);grad.addColorStop(.43,pal[1]);grad.addColorStop(1,pal[2])
   g.beginPath()
   if(g.roundRect)g.roundRect(a,top,bw,length,radius)
   else g.rect(a,top,bw,length)
   const now=s.guided&&L.waiting&&L.group?.notes.includes(n)&&!L.found.has(n.p)
   g.shadowColor='rgba('+pal[3]+','+(now?.57:.23)+')';g.shadowBlur=now?21:10
   g.fillStyle=grad;g.fill();g.shadowBlur=0
   if(length>28&&bw>22){
    g.save();g.clip();g.fillStyle='#ffffff2e';g.fillRect(a+2,top+2,bw-4,2);g.fillRect(a+1.25,top+4,1.3,length-10);g.restore()
   }
   g.strokeStyle=now?'#ffffffab':'#ffffff40';g.lineWidth=now?1.7:1;g.stroke()
   const txt=label(p,s.pref.letters,false,n.flat)
   const fs=Math.min(18,Math.max(12,bw*(txt.length===1?.54:txt.length===2?.41:.33)),length*.66)
   if(bottom<=h+3&&length>9){
    g.fillStyle=n.h?'#421f0e':'#082449';g.textAlign='center'
    g.font='700 '+fs+'px DM, sans-serif'
    const digit=s.pref.fingers&&L.fingers.get(n)
    if(digit&&bw>=18&&length>=fs*2+20){
     g.beginPath();g.arc(c,top+11,8,0,Math.PI*2);g.fill()
     g.save();g.fillStyle='#fff';g.font='bold 12px sans-serif';g.fillText(String(digit),c,top+15);g.restore()
    }
    g.fillText(txt,c,bottom-Math.min(length*.5,fs*.94)+fs*.35,bw*.9)
   }
  }
  const time=performance.now()
  this.fx=this.fx.filter(o=>time-o.emit<450)
  for(const f of this.fx)if(x.has(f.p)){
   const a=(time-f.emit)/450
   g.fillStyle=f.h===undefined?'#90ffcd':colors[f.h][0];g.globalAlpha=Math.max(0,1-a)
   g.beginPath();g.arc(x.get(f.p)+f.dx*(.24+a),h-f.dy*(1-(1-a)**2),2*(1-a)+.6,0,Math.PI*2);g.fill()
  }
  g.globalAlpha=1
 }
}
