export class Coach{
 constructor(){this.errors=new Map();this.reset()}
 reset(){this.loss=0;this.run=0;this.last=-Infinity}
 rate(target){return Math.max(.25,target-this.loss/100)}
 hit(result,index,now,active,target){
  if(result==='wrong'){
   if(now-this.last<350)return
   this.last=now
   this.errors.set(index,(this.errors.get(index)||0)+1)
   this.run=0
   if(active)this.loss=Math.min(40,Math.round(target*100)-25,this.loss+10)
  }else if(active&&result==='right'&&++this.run>=6){
   this.run=0;this.loss=Math.max(0,this.loss-5)
  }
 }
 hardest(){
  let best=-1,n=0
  for(const [i,count] of this.errors)if(count>=n){n=count;best=i}
  return best
 }
}
export function roomFloor(samples){
 const a=samples.filter(Number.isFinite).sort((a,b)=>a-b)
 if(a.length<8)return null
 const noise=a[Math.floor(a.length*.75)]
 if(noise>.005||a[Math.floor(a.length*.9)]>Math.max(.003,a[Math.floor(a.length*.25)]*5))return null
 return Math.min(.015,Math.max(.00095,noise*3))
}
