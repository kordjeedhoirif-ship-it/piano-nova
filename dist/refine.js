// Avoid cancelling a stereo piano recorded with a polarity inversion.
export function downmix(left,right){
 let l=0,r=0,c=0
 for(let i=0;i<left.length;i+=8){
  l+=left[i]*left[i];r+=right[i]*right[i];c+=left[i]*right[i]
 }
 if(c<-.65*Math.sqrt(l*r)||Math.min(l,r)<.01*Math.max(l,r)){
  if(r>l)left.set(right)
 }else for(let i=0;i<left.length;i++)left[i]=(left[i]+right[i])*.5
 return left
}
export function refine(source,{shift=0,grid=0,bpm=90,solo=false}){
 const step=grid?60/bpm/grid:0,notes=[]
 for(const n of source){
  const p=n.p+shift
  if(p<21||p>108)throw Error('Transposition hors des 88 touches du piano.')
  const t=step?Math.round(n.t/step)*step:n.t
  const d=step?Math.max(step,Math.round((n.t+n.d)/step)*step-t):n.d
  const prev=notes.at(-1)
  if(solo&&prev&&t-prev.t<.04){
   if(p>prev.p)Object.assign(prev,{...n,p,t:prev.t,d,h:1})
   continue
  }
  notes.push({...n,p,t,d,h:solo?1:n.h})
 }
 const next=new Map()
 for(let i=notes.length-1;i>=0;i--){
  const n=notes[i],key=solo?0:n.p,later=next.get(key)
  if(later&&later.t===n.t){later.d=Math.max(n.d,later.d);notes[i]=null;continue}
  if(later&&later.t<n.t+n.d)n.d=later.t-n.t
  next.set(key,n)
 }
 return notes.filter(Boolean)
}
