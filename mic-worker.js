import {Poly} from './live.js'
import {PianoTracker} from './listening.js'
let tracker,poly,last=-99
self.onmessage=({data})=>{
 if(data.port){
  tracker=new PianoTracker(data.rate,data.amp)
  poly=new Poly(data.rate)
  data.port.onmessage=({data:chunk})=>{
   const f=poly.push(tracker,tracker.push(chunk))
   if(f.hit||f.arrivals||tracker.elapsed-last>=54){last=tracker.elapsed;self.postMessage(f)}
  }
 }else if(tracker&&data.offset!=null)tracker.offset=data.offset
 else if(tracker)tracker.amp=data.amp
}
