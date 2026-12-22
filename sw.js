const files=["app.js","app.webmanifest","backup.js","catalog.js","coach.js","engine.js","fingers.js","hits.js","icons.js","index.html","language.js","listening.js","live.js","media/400Regular.ttf","media/700Bold.ttf","media/DM-Sans-OFL.txt","media/GPL-2.txt","media/NotoMusic-OFL.txt","media/NotoMusic-Regular.ttf","media/TimGM6mb.txt","media/art.webp","media/icon180.png","media/icon192.png","media/icon512.png","media/nova.svg","media/p102.mp3","media/p105.mp3","media/p108.mp3","media/p21.mp3","media/p24.mp3","media/p27.mp3","media/p30.mp3","media/p33.mp3","media/p36.mp3","media/p39.mp3","media/p42.mp3","media/p45.mp3","media/p48.mp3","media/p51.mp3","media/p54.mp3","media/p57.mp3","media/p60.mp3","media/p63.mp3","media/p66.mp3","media/p69.mp3","media/p72.mp3","media/p75.mp3","media/p78.mp3","media/p81.mp3","media/p84.mp3","media/p87.mp3","media/p90.mp3","media/p93.mp3","media/p96.mp3","media/p99.mp3","mentor.js","mic-tap.js","mic-worker.js","midi.js","mobile.css","music.js","nova.css","path.js","refine.js","scan.js","score.js","spectrum.js","staff.js","style.css","transcribe.js","tutor.js","vendor/pdf.min.mjs","vendor/pdf.worker.min.mjs","vendor/pdfjs-LICENSE.txt","vendor/standard_fonts/FoxitDingbats.pfb","vendor/standard_fonts/FoxitFixed.pfb","vendor/standard_fonts/FoxitFixedBold.pfb","vendor/standard_fonts/FoxitFixedBoldItalic.pfb","vendor/standard_fonts/FoxitFixedItalic.pfb","vendor/standard_fonts/FoxitSerif.pfb","vendor/standard_fonts/FoxitSerifBold.pfb","vendor/standard_fonts/FoxitSerifBoldItalic.pfb","vendor/standard_fonts/FoxitSerifItalic.pfb","vendor/standard_fonts/FoxitSymbol.pfb","vendor/standard_fonts/LiberationSans-Bold.ttf","vendor/standard_fonts/LiberationSans-BoldItalic.ttf","vendor/standard_fonts/LiberationSans-Italic.ttf","vendor/standard_fonts/LiberationSans-Regular.ttf","view.js"],version="nova-pack-65b4a2e39c04cd"
const root=self.registration.scope
const urls=new Set(files.map(f=>new URL(f,root).href))
const home=new URL('index.html',root).href
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 const queue=[...urls]
 async function fetchNext(){
  while(queue.length){
   const url=queue.shift(),res=await fetch(url,{cache:'reload',redirect:'error'})
   if(!res.ok||res.status!==200||url!==home&&res.headers.get('Content-Type')?.includes('text/html'))throw Error('Missing asset')
   if(url===home&&!(await res.clone().text()).includes('id="stage"'))throw Error('Invalid shell')
   await cache.put(url,res)
  }
 }
 await Promise.all(Array.from({length:5},fetchNext))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys())if(name.startsWith('nova-pack-')&&name!==version)await caches.delete(name)
})()))
self.addEventListener('message',e=>{
 if(e.data==='check'&&e.ports[0])e.waitUntil((async()=>{
  const keys=new Set((await (await caches.open(version)).keys()).map(r=>r.url))
  e.ports[0].postMessage([...urls].every(u=>keys.has(u)))
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||req.headers.has('Range'))return
 const target=new URL(req.url)
 if(req.mode==='navigate')target.search=''
 const key=target.href===root?home:target.href
 if(!urls.has(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  if(key.includes('/media/')||key.includes('/vendor/')){
   const hit=await cache.match(key)
   if(hit)return hit
  }
  try{return await fetch(req)}
  catch(err){
   const fallback=await cache.match(key)
   if(fallback)return fallback
   throw err
  }
 })())
})
