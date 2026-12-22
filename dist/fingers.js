// Minimum-cost hand positions. Mirror the pitch axis for the left hand.
const options=Array.from({length:6},()=>[])
for(let mask=1;mask<32;mask++){
 const digits=[1,2,3,4,5].filter(d=>mask&(1<<(d-1)))
 options[digits.length].push(digits)
}
const reach=[0,0,3,5,7,9]
const dark=p=>[1,3,6,8,10].includes(p%12)
export function fingering(groups){
 const result=new WeakMap()
 for(const hand of [0,1]){
  const dir=hand?1:-1
  let prev=[]
  const flush=()=>{
   let item=prev.reduce((a,b)=>a&&a.cost<=b.cost?a:b,null)
   while(item){
    item.notes.forEach((n,i)=>result.set(n,item.digits[i]))
    item=item.parent
   }
   prev=[]
  }
  for(const g of groups){
   const notes=g.notes.filter(n=>n.h===hand).sort((a,b)=>dir*(a.p-b.p))
   if(!notes.length)continue
   if(notes.length>5||Math.abs(notes.at(-1).p-notes[0].p)>12){flush();continue}
   if(prev.length&&g.t-prev[0].t>2)flush()
   prev=options[notes.length].map(digits=>{
    const offsets=digits.map((d,i)=>dir*notes[i].p-reach[d])
    const center=offsets.reduce((a,b)=>a+b)/digits.length
    let shape=0
    digits.forEach((d,i)=>{
     shape+=Math.abs(offsets[i]-center)*.6+(dark(notes[i].p)&&(d===1||d===5)?1.4:0)
     if(i&&Math.abs(notes[i].p-notes[i-1].p)>4&&d-digits[i-1]===1&&digits[i-1]!==1)shape+=5
    })
    let cost=Infinity,parent=null
    for(const old of prev){
     let move=Math.min(6,Math.abs(center-old.center)*.8)
     if(notes.length===1&&old.notes.length===1){
      const delta=dir*(notes[0].p-old.notes[0].p),df=digits[0]-old.digits[0]
      if(!delta&&df)move+=4
      if(delta&&delta*df<=0&&Math.abs(delta)<8)move+=delta>0&&digits[0]===1||delta<0&&old.digits[0]===1?1:6
     }
     if(old.cost+move<cost){cost=old.cost+move;parent=old}
    }
    return {notes,digits,center,t:g.t,parent,cost:shape+(parent?cost:0)}
   })
  }
  flush()
 }
 return result
}
