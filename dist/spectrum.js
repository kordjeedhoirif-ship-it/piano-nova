const midi=f=>69+12*Math.log2(f/440)
export function spectrum(size,len){
 const real=new Float32Array(size),im=new Float32Array(size),mag=new Float32Array(size/2)
 const reverse=new Uint16Array(size),win=new Float32Array(len),cos=new Float32Array(size),sin=new Float32Array(size)
 for(let i=0;i<size;i++){
  reverse[i]=(reverse[i>>1]>>1)|((i&1)*size/2)
  cos[i]=Math.cos(-i*Math.PI*2/size);sin[i]=Math.sin(-i*Math.PI*2/size)
  if(i<len)win[i]=.5-.5*Math.cos(i*2*Math.PI/(len-1))
 }
 return (a,start)=>{
  real.fill(0);im.fill(0)
  for(let i=0;i<len;i++)real[reverse[i]]=(a[i+start]||0)*win[i]
  for(let h=1;h<size;h*=2){
   const step=size/(2*h)
   for(let j=0;j<size;j+=2*h)for(let k=0;k<h;k++){
    const u=j+k,v=u+h,x=cos[k*step],y=sin[k*step]
    const b=real[v]*x-im[v]*y,c=real[v]*y+im[v]*x
    real[v]=real[u]-b;im[v]=im[u]-c;real[u]+=b;im[u]+=c
   }
  }
  for(let i=0;i<size/2;i++)mag[i]=Math.sqrt(real[i]**2+im[i]**2)/len
  return mag
 }
}
export function peaks(m,hz,maxCount){
 let max=0,total=0
 const hi=Math.min(m.length-3,Math.floor(4350/hz))
 for(let i=3;i<hi;i++){max=Math.max(max,m[i]);total+=m[i]}
 if(max<.00048||max<total/hi*5)return []
 const peaks=[]
 for(let i=5;i<hi;i++){
  if(m[i]<max*.095||m[i]<m[i-1]||m[i]<m[i+1])continue
  const offset=.5*(m[i-1]-m[i+1])/(m[i-1]+m[i+1]-2*m[i]||1)
  const bin=i+offset,n=midi(bin*hz),p=Math.round(n)
  if(p<29||p>108||Math.abs(n-p)>.48)continue
  let value=m[i]
  for(let k=2;k<=6&&bin*k<hi-2;k++){
   const j=Math.round(bin*k)
   value+=Math.min(m[i]*2,Math.max(m[j],m[j-1],m[j+1]))*.96/k
  }
  const weight=p<45&&maxCount===1?.59:p>91?.69:1
  peaks.push({p,bin,power:m[i],value:value*weight})
 }
 peaks.sort((a,b)=>b.value-a.value)
 const picked=[]
 for(const note of peaks){
  if(note.value<peaks[0].value*.27||picked.length>=maxCount)break
  if(note.power<max*.155)continue
  let harmonic=false
  for(const other of picked){
   const k=note.bin/other.bin
   if(Math.abs(note.bin-other.bin)<2.9||k>1&&Math.abs(k-Math.round(k))<.021*Math.round(k)&&note.power<other.power*.78){harmonic=true;break}
  }
  if(!harmonic)picked.push(note)
 }
 return picked
}
