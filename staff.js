import {clamp,lower,black,label} from './engine.js'
const steps=[0,0,1,1,2,3,3,4,4,5,5,6]
const pitchPos=n=>Math.floor(n.p/12)*7+steps[n.p%12]+Number(!!n.flat&&black(n.p))
const ink=['#73caff','#ffae72']
export class Staff{
 constructor(s,jump){
  this.s=s
  this.el=document.getElementById('notation');this.c=this.el.getContext('2d')
  this.targets=[]
  this.ob=new ResizeObserver(()=>this.resize());this.ob.observe(this.el)
  let drag=null
  this.el.onpointerdown=e=>{
   this.el.setPointerCapture(e.pointerId)
   drag={x:document.body.classList.contains("rotated")?e.clientY:e.clientX,t:this.s.lesson.t,id:e.pointerId}
  }
  this.el.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const delta=drag.x-(document.body.classList.contains("rotated")?e.clientY:e.clientX)
   if(!drag.moved&&Math.abs(delta)<6)return
   drag.moved=true;jump(drag.t+delta/this.scale,false)
  }
  this.el.onpointercancel=()=>drag=null
  this.el.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId)return
   const moved=drag.moved;drag=null
   if(moved)return
   const rect=this.el.getBoundingClientRect(),dx=document.body.classList.contains("rotated")?e.clientY-rect.top:e.clientX-rect.left
   const target=this.targets.reduce((a,x)=>!a||Math.abs(x.x-dx)<Math.abs(a.x-dx)?x:a,null)
   if(target)jump(target.t,true)
  }
  document.fonts.load('36px NotoMusic','𝄞𝄢').then(()=>this.resize()).catch(()=>{})
 }
 resize(){
  this.w=this.el.clientWidth;this.h=this.el.clientHeight
  const dpr=Math.min(devicePixelRatio||1,2.4)
  this.el.width=this.w*dpr;this.el.height=this.h*dpr
  this.c.setTransform(dpr,0,0,dpr,0,0)
  this.glyphs=new Map()
  this.draw()
 }
 draw(){
  const {c,w,h,s}=this
  if(!w||!h||document.getElementById('sheetstaff').hidden)return
  const L=s.lesson,{t}=L,sp=60/s.song.bpm
  c.clearRect(0,0,w,h)
  const extra=(s.song.source||s.song.changes?.length||!document.getElementById('micstate').hidden)&&h>115?28:0
  const mid=(h+extra)/2,d=Math.min(17,(h-extra)/17,w/31),lo=mid+6.6*d,up=mid-2.6*d
  const yH=[lo,up],left=clamp(w*.026,6,36),staffX=left+d*4.85
  const start=Math.max(staffX+2.7*d,Math.min(w*.24,288)),scale=Math.max(d*4.2,Math.min(w/7,100))*s.pref.spacing/sp
  this.scale=scale
  const xAt=time=>start+(time-t)*scale
  const past=t-(start-staffX)/scale,future=t+(w-start+15)/scale
  const list=L.groups
  const line=(x,y,j,k,clr,lw=1)=>{
   c.strokeStyle=clr;c.lineWidth=lw;c.beginPath();c.moveTo(x,y);c.lineTo(j,k);c.stroke()
  }
  const glyph=(t,x,y,sz,clr)=>{
   c.font=sz+'px NotoMusic, serif';c.textAlign='center';c.fillStyle=clr
   const key=t+sz
   if(!this.glyphs.has(key)){const m=c.measureText(t);this.glyphs.set(key,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5)}
   c.fillText(t,x,y+this.glyphs.get(key))
  }
  const bar=s.song.bars?.[Math.max(0,lower(s.song.bars,t+.0001)-1)]
  const num=bar?.num||Math.round(s.song.beats),den=bar?.den||4
  for(const hand of [0,1]){
   const y=yH[hand]
   c.globalAlpha=s.hands[hand]?1:.42
   for(let j=0;j<5;j++)line(left,y-j*d,w-3,y-j*d,'#757d9c99',.95)
   glyph(hand?'𝄞':'𝄢',left+1.6*d,y-(hand?1.98:2.16)*d,(hand?4.5:3.85)*d,'#dcdeef')
   c.fillStyle='#cccfe8';c.font='bold '+d*1.72+'px Georgia, serif';c.textAlign='center'
   c.fillText(num,left+d*3.86,y-2.45*d);c.fillText(den,left+d*3.86,y-.4*d)
  }
  c.globalAlpha=1
  line(left,up-4*d,left,lo,'#8188a2')
  c.save()
  c.beginPath();c.rect(staffX,0,w-staffX,h);c.clip()
  const at=xAt(t)
  c.fillStyle='#a88bff1a';c.fillRect(at-d*1.42,0,d*2.85,h)
  line(at,0,at,h,'#b1a2ffb0',1.45)
  const measureLine=(tx,i)=>{
   const x=xAt(tx)
   if(x<staffX||x>w)return
   line(x,up-4*d,x,lo,'#9b9fb568',1.05)
   if(h>110){c.font='600 11px DM';c.fillStyle='#939bb6';c.textAlign='left';c.fillText(i+1,x+5,Math.max(11,up-4*d-5))}
  }
  if(s.song.bars){
   const b=s.song.bars
   for(let i=lower(b,past);i<b.length&&b[i].t<=future;i++)measureLine(b[i].t,i)
  }else{
   const width=sp*s.song.beats
   for(let i=Math.max(0,Math.floor(past/width));i*width<=future;i++)measureLine(i*width,i)
  }
  if(s.song.rests){
   const rs=s.song.rests
   for(let i=lower(rs,past);i<rs.length&&rs[i].t<future;i++){
    const r=rs[i];if(!s.hands[r.h])continue
    glyph(r.length>=4?'𝄻':r.length>=2?'𝄼':r.length>=1?'𝄽':'𝄾',xAt(r.t),yH[r.h]-2*d,d*2.35,'#9ea6bc')
   }
  }
  this.targets=[]
  const edge=[-100,-100]
  for(let i=lower(list,past);i<list.length&&list[i].t<=future;i++){
   const group=list[i],x=xAt(group.t)
   this.targets.push({x,t:group.t})
   for(const hand of [0,1]){
    const ns=group.notes.filter(n=>n.h===hand)
    if(!ns.length)continue
    c.globalAlpha=i<L.idx?.58:1
    if(s.pref.solfege&&h>=121){
     const str=ns.map(n=>label(n.p,s.pref.letters,false,n.flat)).join('·')
     c.font='700 '+clamp(d*1.23,10,15)+'px DM';c.textAlign='center'
     const half=c.measureText(str).width/2
     if(x-half>edge[hand]||i===L.idx){
      c.fillStyle=i<L.idx?'#74cbb1':ink[hand]
      c.fillText(str,x,hand?yH[1]+d*2.85:h-3)
      edge[hand]=x+half+6
     }
    }
    const base=hand?37:25
    const points=ns.map(n=>pitchPos(n)-base)
    const coords=points.map(v=>{while(v>11)v-=7;while(v< -3)v+=7;return v})
    const low=Math.min(...coords),high=Math.max(...coords)
    const dir=(low+high)/2>=4?1:-1
    const y0=yH[hand],unit=n=>y0-n*d/2
    const color=i<L.idx?(s.guided?'#62ceac':'#858da8'):ink[hand]
    c.globalAlpha=i<L.idx?.58:1
    for(let n=-2;n>=low;n-=2)line(x-d*.97,unit(n),x+d*.97,unit(n),'#b2b6cb')
    for(let n=10;n<=high;n+=2)line(x-d*.97,unit(n),x+d*.97,unit(n),'#b2b6cb')
    let length=0
    for(const [k,n] of ns.entries()){
     const y=unit(coords[k]),u=coords[k]-coords[k-1]===1?x+d:x
     const v=n.beats||n.d/sp/.95
     length=Math.max(length,v)
     const current=i===L.idx&&s.guided&&!L.found.has(n.p)
     const fill=i===L.idx&&L.found.has(n.p)?'#67ecc1':color
     if(points[k]!==coords[k]){
      c.font='600 '+Math.max(7,d*.88)+'px DM';c.textAlign='center';c.fillStyle=fill
      const diff=points[k]-coords[k]
      c.fillText((Math.abs(diff)+1)+(diff>0?'va':'vb'),u,Math.max(9,Math.min(h-1,y+(diff>0?-.92:1.55)*d)))
     }
     if(black(n.p))glyph(n.flat?'♭':'♯',u-d*1.23,y,d*1.8,fill)
     c.beginPath();c.ellipse(u,y,d*.64,d*.437,-.32,0,Math.PI*2)
     c.fillStyle=fill
     if(current){c.shadowColor=fill;c.shadowBlur=10}
     if(v>=1.82){c.lineWidth=d*.19;c.strokeStyle=fill;c.stroke()}
     else c.fill()
     c.shadowBlur=0
     if([.75,1.5,3].some(z=>Math.abs(v-z)<.1*z)){c.beginPath();c.arc(u+d,y-.23*d,d*.13,0,Math.PI*2);c.fill()}
    }
    const tx=x-dir*d*.535,ty=unit(dir>0?low:high)+dir*3.02*d
    if(length<3.82){
     line(tx,unit(dir>0?high:low),tx,ty,color,Math.max(1.1,d*.125))
     if(length<.82)for(let f=0;f<(length<.42?2:1);f++){
      const y=ty-dir*f*.77*d
      c.beginPath();c.moveTo(tx,y);c.quadraticCurveTo(tx+1.5*d,y-dir*.55*d,tx+.78*d,y-dir*1.66*d)
      c.quadraticCurveTo(tx+.93*d,y-dir*.9*d,tx,y-dir*.46*d);c.fillStyle=color;c.fill()
     }
    }
   }
  }
  c.restore()
 }
}
