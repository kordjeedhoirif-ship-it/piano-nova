// Only a copy and transfer on the audio thread, every ~8 milliseconds.
class InputTap extends AudioWorkletProcessor{
 constructor(){
  super()
  this.port.onmessage=e=>{this.pipe=e.data}
  this.data=new Float32Array(128*Math.max(2,Math.round(sampleRate*.008/128)));this.pos=0
 }
 process(inputs){
  const ch=inputs[0]?.[0]
  if(ch&&this.pipe)for(let i=0;i<ch.length;i++){
   this.data[this.pos++]=ch[i]
   if(this.pos===this.data.length){
    const len=this.pos
    this.pipe.postMessage(this.data,[this.data.buffer]);this.data=new Float32Array(len);this.pos=0
   }
  }
  return true
 }
}
registerProcessor('nova-input',InputTap)
