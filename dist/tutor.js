export function daily(previous,day){
 return previous?.day===day?previous:{day,minutes:previous?.minutes||10,seconds:0,correct:0,errors:0}
}
export function record(a,day,due,p,groupTime,ok,gap,wait){
 a.hands??=[{ok:0,miss:0},{ok:0,miss:0}]
 const match=due.find(n=>n.p===p)
 // Only assign errors to a hand if every outstanding note belongs to it.
 const hand=match?.h??(due.every(n=>n.h===due[0].h)?due[0]?.h:null)
 if(hand!=null)a.hands[hand][ok?'ok':'miss']++
 if(!ok&&due.length===1){
  a.confusions??={}
  const k=due[0].p+'-'+p
  a.confusions[k]=(a.confusions[k]||0)+1
 }
 if(wait!=null){
  a.observed=(a.observed||0)+1
  if(wait>.35){
   a.slow=(a.slow||0)+1
   a.hesitations??={}
   const k=groupTime.toFixed(3)
   a.hesitations[k]=(a.hesitations[k]||0)+1
  }
 }
 day[ok?'correct':'errors']++
 if(gap>0&&gap<=5)day.seconds+=gap
}
export function plan(a){
 const best=obj=>Object.entries(obj||{}).sort((a,b)=>b[1]-a[1])[0]
 const error=best(a.spots),delay=best(a.hesitations)
 const hands=a.hands||[]
 const rates=[0,1].map(i=>{
  const h=hands[i]
  return h&&h.ok+h.miss?Math.round(100*h.ok/(h.ok+h.miss)):null
 })
 const weaker=rates.every(v=>v!==null)&&Math.abs(rates[0]-rates[1])>=5?Number(rates[1]<rates[0]):null
 return {rates,weaker,at:Number(error?.[0]??delay?.[0]??0),error,delay,confusion:best(a.confusions)}
}
