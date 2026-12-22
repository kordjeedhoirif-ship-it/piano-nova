// Assisted optical reading of clean, horizontal printed staves.
// All coordinates remain in the page bitmap's frame for manual correction.
import {clamp} from './engine.js'
function findStaves(pix,w,h,cut=.23){
 const sums=new Uint32Array(h)
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)sums[y]+=pix[i]
 const rows=[]
 for(let a=1;a<h-1;a++){
  if(sums[a]<w*cut)continue
  let b=a,max=sums[a],y=a
  while(b<h-1&&sums[b+1]>w*cut*.78){b++;if(sums[b]>max){max=sums[b];y=b}}
  rows.push({a,b,y});a=b
 }
 const staves=[]
 for(let i=0;i<rows.length-4;i++){
  let best=null,low=1e9
  for(let j=i+4;j<=Math.min(i+7,rows.length-1);j++){
   const d=(rows[j].y-rows[i].y)/4
   if(d<5||d>w/18)continue
   const ls=[rows[i]]
   let err=0
   for(let r=1;r<=4;r++){
    const ex=rows[i].y+d*r
    const l=rows.slice(i+1,j+1).find(t=>Math.abs(t.y-ex)<=Math.max(1.6,d*.135))
    if(l){ls.push(l);err+=Math.abs(l.y-ex)}
   }
   if(ls.length===5&&err<low){best={top:rows[i].y,d,ls,j};low=err}
  }
  if(best){
   let min=w,max=0
   for(let x=0;x<w;x++){
    let n=0
    for(const l of best.ls)n+=pix[l.y*w+x]
    if(n>=4){min=Math.min(x,min);max=Math.max(x,max)}
   }
   if(max-min>w*cut*.95){staves.push({...best,min,max});i=best.j}
  }
 }
 return staves
}
export function guide(y1,y2,w){
 const top=Math.min(y1,y2),d=Math.abs(y2-y1)/4
 if(d<5||d>w/12)throw Error('Vise la première et la cinquième ligne de la même portée.')
 const ls=Array.from({length:5},(_,i)=>{const y=Math.round(top+i*d);return {a:y-1,b:y+1,y}})
 return {min:0,max:w-1,top,d,ls}
}
export function identify(gray,w,h,manual=null){
 const hist=new Uint32Array(256)
 for(const x of gray)hist[x]++
 let all=0
 for(let i=0;i<256;i++)all+=hist[i]*i
 let mass=0,sum=0,threshold=140,varMax=0
 for(let i=0;i<255;i++){
  mass+=hist[i];sum+=hist[i]*i
  if(!mass||mass>=gray.length)continue
  const score=mass*(gray.length-mass)*(sum/mass-(all-sum)/(gray.length-mass))**2
  if(score>varMax){threshold=i;varMax=score}
 }
 const pix=Uint8Array.from(gray,v=>+(v<=clamp(threshold+14,105,206)))
 let staves=manual||findStaves(pix,w,h)
 if(!staves.length&&!manual)staves=findStaves(pix,w,h,.14)
 const dots=[]
 for(let index=0;index<staves.length;index++){
  const {min,max,top,d,ls}=staves[index]
  const skip=new Set()
  for(const l of ls)for(let y=l.a;y<=l.b;y++)skip.add(y)
  const ink=(x,y)=>pix[Math.round(y)*w+Math.round(x)]||0
  const candidates=[]
  // Search on the lines, between them and up to two ledger lines beyond.
  for(let step=-5;step<=13;step++){
   const y=top+step*d/2
   for(let x=Math.round(min+d*3.1);x<max-d;x++){
    if(!ink(x-.32*d,y)&&!ink(x+.32*d,y)&&!ink(x,y-.25*d)&&!ink(x,y+.25*d))continue
    let edge=0,inside=0,halo=0,ne=0,ni=0,nh=0
    for(let i=-5;i<=5;i++){
     if(skip.has(Math.round(y+i*d*.15)))continue
     for(let j=-6;j<=6;j++){
      const radius=((j*.15+i*.035)/.62)**2+(i*.15/.455)**2
      const on=ink(x+d*.15*j,y+i*d*.15)
      if(radius<.34){inside+=on;ni++}
      else if(radius<.94){edge+=on;ne++}
      else if(radius>1.64&&radius<2.8){halo+=on;nh++}
     }
    }
    const a=inside/(ni||1),b=edge/(ne||1),c=halo/(nh||1),hollow=a<.48
    if((!hollow&&a<.73)||b<(hollow?.43:.56)||c>.41)continue
    let stem=0
    for(const sign of [-1,1])for(let q=.38;q<=.77;q+=.055){
     let score=0
     for(let u=0;u<10;u++)score+=ink(x+d*sign*q,y-d*sign*(.42+.18*u))
     stem=Math.max(stem,score)
    }
    if(stem<7&&(hollow?b<.64||c>.23:true))continue
    const confidence=b-c*.98+.2*(hollow?1-a:a)+stem*.046
    if(confidence<(hollow?.71:.85))continue
    candidates.push({x,y,staff:index,step,beats:hollow?stem<7?4:2:1,confidence})
   }
  }
  const picked=[]
  for(const n of candidates.sort((a,b)=>b.confidence-a.confidence)){
   if(picked.some(o=>Math.abs(o.x-n.x)<d*1.1&&Math.abs(o.y-n.y)<d*.88))continue
   picked.push(n)
  }
  dots.push(...picked)
 }
 return {staves,dots}
}
function systemOf(staff,paired){return paired?Math.floor(staff/2):staff}
export function musical(dots,staves,kind,bpm,fifths=0){
 const pair=kind==='piano'
 const events=[]
 for(const n of dots){
  const left=kind==='bass'||pair&&n.staff%2===1
  const index=(left?4:2)+8-n.step
  const p=12*((left?3:5)+Math.floor(index/7))+[0,2,4,5,7,9,11][(index+70)%7]
  events.push({sys:systemOf(n.staff,pair),x:n.x,h:left?0:1,flat:fifths<0,p:clamp(p+(fifths>0?[5,0,7,2,9,4,11].slice(0,fifths).includes(p%12)?1:0:fifths<0&&[11,4,9,2,7,0,5].slice(0,-fifths).includes(p%12)?-1:0),21,108),steps:n.beats,tolerance:(staves[n.staff]?.d||9)*.69})
 }
 events.sort((a,b)=>a.sys-b.sys||a.x-b.x)
 const notes=[],unit=60/bpm
 let last,start=0,width=0
 for(const e of events){
  if(!last||e.sys!==last.sys||e.x-last.x>e.tolerance){
   start+=width;width=0;last=e
  }
  width=Math.max(width,e.steps)
  notes.push({p:e.p,flat:e.flat,h:e.h,t:start*unit,d:e.steps*unit*.9,beats:e.steps,v:e.h?.8:.66})
 }
 return notes
}
// Estimate the slope by maximizing the concentration of ink along parallel lines.
export function tilt(gray,w,h){
 const xs=[],ys=[],step=Math.max(2,Math.floor(w/250))
 for(let x=0;x<w;x+=step)for(let y=0;y<h;y++)if(gray[y*w+x]<156){xs.push(x-w/2);ys.push(y)}
 if(xs.length<100)return 0
 const bins=new Uint32Array(h+w+4),skip=Math.max(1,Math.floor(xs.length/35000))
 function score(a){
  bins.fill(0)
  let sum=0
  for(let j=0;j<xs.length;j+=skip)sum+=bins[Math.round(ys[j]-xs[j]*a+w/2)]++
  return sum
 }
 const baseline=score(0)
 let best=baseline,slope=0
 for(let k=-40;k<=40;k++){
  const a=k*.0035,q=score(a)
  if(q>best){best=q;slope=a}
 }
 const rough=slope
 for(let k=-8;k<=8;k++){
  const a=rough+k*.00045,q=score(a)
  if(q>best){best=q;slope=a}
 }
 return best>baseline*1.12&&Math.abs(slope)>.0007?Math.atan(slope):0
}
async function renderPage(source,w,h){
 const k=Math.min(2.4,1470/w,2100/h)
 const canvas=document.createElement('canvas')
 canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)
 if(source.getViewport){
  await source.render({canvasContext:ctx,viewport:source.getViewport({scale:k}),canvas}).promise
 }else ctx.drawImage(source,0,0,canvas.width,canvas.height)
 const data=ctx.getImageData(0,0,canvas.width,canvas.height).data
 const gray=new Uint8Array(canvas.width*canvas.height)
 for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=(data[j]*3+data[j+1]*6+data[j+2])/10
 const normalized=source.getViewport?gray:balance(gray,canvas.width,canvas.height)
 const angle=tilt(normalized,canvas.width,canvas.height)
 if(angle){
  const copy=document.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0)
  ctx.save();ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(-angle)
  const k=1/(Math.cos(angle)+Math.abs(Math.sin(angle))*Math.max(canvas.width/canvas.height,canvas.height/canvas.width))
  ctx.scale(k,k);ctx.drawImage(copy,-copy.width/2,-copy.height/2);ctx.restore()
  copy.width=0
  const corrected=ctx.getImageData(0,0,canvas.width,canvas.height).data
  for(let i=0;i<gray.length;i++)gray[i]=corrected[i*4+1]
 }
 const res=identify(!angle?normalized:source.getViewport?gray:balance(gray,canvas.width,canvas.height),canvas.width,canvas.height)
 const image=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.91))
 const page={...res,angle,w:canvas.width,h:canvas.height,image}
 canvas.width=1;canvas.height=1
 return page
}
export async function scanFile(file,isPdf,progress,cancelled){
 const pages=[]
 if(isPdf){
  const pdf=await import('./vendor/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
  const reader=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWasm:false,standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href})
  try{
   const doc=await reader.promise
   if(doc.numPages>55)throw Error('Choisis un extrait de 55 pages maximum pour limiter la mémoire utilisée sur mobile.')
   for(let i=1;i<=doc.numPages&&!cancelled();i++){
    progress(i,doc.numPages)
    const page=await doc.getPage(i),v=page.getViewport({scale:1})
    pages.push(await renderPage(page,v.width,v.height))
    page.cleanup()
   }
  }finally{await reader.destroy()}
 }else{
  const url=URL.createObjectURL(file)
  try{
   const pic=new Image();pic.src=url;await pic.decode()
   pages.push(await renderPage(pic,pic.naturalWidth,pic.naturalHeight))
  }finally{URL.revokeObjectURL(url)}
 }
 return pages
}


// Normalize uneven lighting using the local paper brightness, leaving the preview intact.
export function balance(gray,w,h){
 const size=48,cols=Math.ceil(w/size),rows=Math.ceil(h/size)
 const bg=new Uint8Array(cols*rows),hist=new Uint32Array(256)
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  hist.fill(0)
  let count=0
  for(let y=r*size;y<Math.min(h,(r+1)*size);y+=2)
   for(let x=c*size;x<Math.min(w,(c+1)*size);x+=2){hist[gray[y*w+x]]++;count++}
  let k=0,sum=0
  while(k<255&&(sum+=hist[k])<count*.82)k++
  bg[r*cols+c]=Math.max(45,k)
 }
 const out=new Uint8Array(gray.length)
 for(let y=0;y<h;y++){
  const v=clamp(y/size-.5,0,rows-1),a=Math.floor(v)*cols,b=Math.min(a+cols,(rows-1)*cols),dy=v%1
  for(let x=0;x<w;x++){
   const u=clamp(x/size-.5,0,cols-1),i=Math.floor(u),j=Math.min(i+1,cols-1),dx=u-i
   const paper=(1-dy)*(bg[a+i]*(1-dx)+bg[a+j]*dx)+dy*(bg[b+i]*(1-dx)+bg[b+j]*dx)
   out[y*w+x]=clamp(255-390*(1-gray[y*w+x]/paper),0,255)
  }
 }
 return out
}
