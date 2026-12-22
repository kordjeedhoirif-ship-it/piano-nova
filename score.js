// Local MusicXML and compressed MusicXML import. Never resolve external URLs.
const list=(n,name)=>Array.from(n?.children||[]).filter(x=>!name||x.localName===name)
const one=(n,tag)=>list(n,tag)[0]
const value=(n,tag,def='')=>one(n,tag)?.textContent?.trim()||def
const attr=(n,k,def='')=>n?.getAttribute(k)||def
const descendants=(n,t)=>Array.from(n?.getElementsByTagNameNS('*',t)||[])
const dur={maxima:32,long:16,breve:8,whole:4,half:2,quarter:1,eighth:.5,'16th':.25,'32nd':.125,'64th':.0625,'128th':.03125}
const limit=24*1024*1024
function parse(bytes){
 if(bytes.length>limit)throw Error('Partition trop volumineuse. Essaie une partie ou un extrait.')
 const enc=bytes[0]===255?'utf-16le':bytes[0]===254?'utf-16be':new TextDecoder().decode(bytes.slice(0,200)).match(/encoding\s*=\s*["']([\w-]+)/i)?.[1]||'utf-8'
 const str=new TextDecoder(enc).decode(bytes)
 if(/<!ENTITY/i.test(str))throw Error('Les déclarations d’entités ne sont pas prises en charge.')
 const doc=new DOMParser().parseFromString(str,'application/xml')
 if(!doc.documentElement||doc.getElementsByTagName('parsererror').length)throw Error('Fichier XML illisible. Exporte la partition au format MusicXML.')
 return doc.documentElement
}
async function unpack(input){
 const a=new Uint8Array(input),v=new DataView(input)
 const short=i=>v.getUint16(i,true),long=i=>v.getUint32(i,true)
 let i=a.length-22
 while(i>=Math.max(0,a.length-65558)&&long(i)!==0x06054b50)i--
 if(i<0||long(i)!==0x06054b50)throw Error('Archive MXL invalide.')
 const count=short(i+10),entries=new Map()
 i=long(i+16)
 for(let j=0;j<count;j++){
  if(long(i)!==0x02014b50)throw Error('Archive MXL incomplète.')
  const len=short(i+28)
  const name=new TextDecoder().decode(a.subarray(i+46,i+46+len))
  entries.set(name,{size:long(i+24),packed:long(i+20),method:short(i+10),off:long(i+42)})
  i+=46+len+short(i+30)+short(i+32)
 }
 async function file(name){
  const e=entries.get(name)
  if(!e||e.size>limit)throw Error('Partition MXL absente ou trop volumineuse.')
  const start=e.off+30+short(e.off+26)+short(e.off+28)
  const bytes=a.slice(start,start+e.packed)
  if(!e.method)return bytes
  if(e.method!==8||typeof DecompressionStream==='undefined')throw Error('Exporte plutôt la partition en .musicxml non compressé.')
  const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const data=new Uint8Array(e.size)
  let pos=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if(pos+value.length>data.length){await reader.cancel();throw Error('Données compressées invalides.')}
   data.set(value,pos);pos+=value.length
  }
  if(pos!==e.size)throw Error('Partition compressée incomplète.')
  return data
 }
 let path
 if(entries.has('META-INF/container.xml')){
  const root=parse(await file('META-INF/container.xml'))
  path=attr(descendants(root,'rootfile')[0],'full-path')
 }
 if(!path)path=[...entries.keys()].find(k=>/\.(musicxml|xml)$/i.test(k)&&!k.startsWith('META-INF/'))
 return file(path)
}
export async function readScore(input){
 let bytes=new Uint8Array(input)
 if(bytes[0]===80&&bytes[1]===75)bytes=await unpack(input)
 const root=parse(bytes)
 const timewise=root.localName==='score-timewise'
 if(!timewise&&root.localName!=='score-partwise')throw Error('Ce document XML n’est pas une partition MusicXML.')
 const partNames=new Map(list(one(root,'part-list'),'score-part').map(p=>[attr(p,'id'),value(p,'part-name','Instrument')]))
 const parts=[]
 if(timewise){
  const byId=new Map()
  for(const measure of list(root,'measure')){
   for(const p of list(measure,'part')){
    const id=attr(p,'id')
    if(!byId.has(id))byId.set(id,[])
    byId.get(id).push(p)
   }
  }
  for(const [id,ms] of byId)parts.push({id,ms})
 }else for(const p of list(root,'part'))parts.push({id:attr(p,'id'),ms:list(p,'measure')})
 const name=value(one(root,'work'),'work-title')||value(root,'movement-title')
 const composer=descendants(root,'creator').find(n=>attr(n,'type')==='composer')?.textContent?.trim()
 let total=0
 for(const part of parts){
  part.name=partNames.get(part.id)||part.id||'Piano'
  let divisions=1,meter=[4,4],shift=0,staves=1,keys=0,ending=null
  const clefs={1:'G',2:'F'}
  part.bars=part.ms.map(m=>{
   let x=0,last=0,width=0,exitEnding=false
   const bar={notes:[],changes:[],rests:[],directions:[]}
   for(const item of list(m)){
    const kind=item.localName
    if(kind==='attributes'){
     divisions=Math.max(1,+value(item,'divisions',divisions)||1)
     const ts=one(item,'time')
     if(ts)meter=[value(ts,'beats','4').split('+').reduce((n,t)=>n+(+t||0),0)||4,+value(ts,'beat-type','4')||4]
     for(const c of list(item,'clef'))clefs[attr(c,'number',1)]=value(c,'sign')
     staves=Math.max(1,+value(item,'staves',staves)||1)
     const tr=one(item,'transpose')
     if(tr)shift=+value(tr,'chromatic',0)+12*+value(tr,'octave-change',0)
     keys=+value(one(item,'key'),'fifths',keys)||0
    }else if(kind==='direction'||kind==='sound'){
     const beat=descendants(item,'metronome')[0]
     const q=+(attr(kind==='sound'?item:one(item,'sound'),'tempo'))||parseFloat(value(beat,'per-minute'))*(dur[value(beat,'beat-unit')]||1)*(one(beat,'beat-unit-dot')?1.5:1)
     if(q>=8&&q<=500)bar.directions.push({at:Math.max(0,x+(+value(item,'offset')||0)/divisions),bpm:q})
    }else if(kind==='backup'||kind==='forward'){
     x=Math.max(0,x+(kind==='backup'?-1:1)*((+value(item,'duration')||0)/divisions))
     width=Math.max(width,x)
    }else if(kind==='barline'){
     const repeat=one(item,'repeat'),which=attr(repeat,'direction')
     if(which==='forward')bar.start=true
     if(which==='backward')bar.times=Math.min(8,Math.max(2,+attr(repeat,'times',2)||2))
     const mark=one(item,'ending')
     if(mark){if(attr(mark,'type')==='start')ending=attr(mark,'number').split(/\D+/).map(Number);else exitEnding=true}
    }else if(kind==='harmony'){
     const r=one(item,'root')
     if(r){const k=one(item,'kind'),a=+value(r,'root-alter',0)
      const chord=value(r,'root-step')+(a>0?'♯':a<0?'♭':'')+attr(k,'text',({minor:'m','minor-seventh':'m7',dominant:'7','major-seventh':'maj7',diminished:'dim'})[k?.textContent]||'')
      bar.changes.push({at:x,name:chord.slice(0,16)})}
    }else if(kind==='note'&&!one(item,'grace')){
     const length=+value(item,'duration')/divisions||((dur[value(item,'type')]||1)*(one(item,'dot')?1.5:1))
     if(!Number.isFinite(length)||length<=0||length>1024)throw Error('Durée MusicXML non valide.')
     if(!one(item,'chord')){last=x;x+=length}
     width=Math.max(width,last+length)
     const pitch=one(item,'pitch'),staff=+value(item,'staff',1),voice=value(item,'voice','1')
     const h=staff>1?0:staves>1?1:clefs[staff]==='F'?0:1
     if(pitch){
      const step=value(pitch,'step')
      const oct=+value(pitch,'octave'),alter=Math.round(+value(pitch,'alter',0))
      const p=12*(oct+1)+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[step]+alter+shift
      const ties=[...list(item,'tie'),...descendants(item,'tied')].map(e=>attr(e,'type'))
      if(p>=21&&p<=108&&attr(item,'dynamics')!=='0'){
       bar.notes.push({p,h,at:last,length,v:h?.8:.66,voice,staff,flat:alter<0,start:ties.includes('start'),stop:ties.includes('stop')})
       if(++total>80000)throw Error('Essaie une partition contenant moins de 80 000 notes.')
      }
     }else if(one(item,'rest'))bar.rests.push({at:last,length,h})
    }
   }
   bar.ending=ending;if(exitEnding)ending=null
   bar.width=width;bar.meter=meter;bar.keys=keys
   return bar
  })
  part.count=part.bars.reduce((sum,b)=>sum+b.notes.length,0)
  delete part.ms
 }
 const available=parts.filter(p=>p.count)
 if(!available.length)throw Error('Aucune note de piano trouvée dans cette partition.')
 return {name,composer,parts:available,all:parts}
}
export function arrangeScore(score,which=-1){
 const parts=which===-1?score.parts:[score.parts[which]]
 const bars=[],notes=[],rests=[],timing=[],changes=[],pending=new Map()
 let base=0,start=0,pass=1,done=0,afterRepeat=false
 const count=Math.max(...parts.map(p=>p.bars.length))
 for(let i=0;i<count;){
  if(++done>30000||notes.length>100000)throw Error('Trop de mesures ou de reprises pour cet appareil.')
  const src=parts.map(p=>p.bars[i]).filter(Boolean)
  const bar=src.find(b=>b.start||b.times||b.ending)||src[0]
  if(!bar){i++;continue}
  if(afterRepeat&&!bar.ending){pass=1;afterRepeat=false;start=i}
  if(bar.start&&pass===1)start=i
  if(bar.ending&&!bar.ending.includes(pass)){
   if(bar.times)afterRepeat=true
   i++;continue
  }
  const [num,den]=bar.meter
  const width=Math.max(...src.map(b=>b.width))||num*4/den
  bars.push({at:base,num,den,keys:bar.keys})
  const tempi=src.find(b=>b.directions.length)?.directions||score.all.find(p=>p.bars[i]?.directions.length)?.bars[i].directions||[]
  for(const e of tempi)timing.push({at:base+e.at,bpm:e.bpm})
  for(const c of src.find(b=>b.changes.length)?.changes||[])changes.push({...c,at:base+c.at})
  for(const part of parts){
   const current=part.bars[i];if(!current)continue
   for(const n of current.notes){
    const k=part.id+'.'+n.staff+'.'+n.voice+'.'+n.p
    const prev=n.stop&&pending.get(k)
    const at=base+n.at
    let record
    if(prev&&Math.abs(prev.end-at)<.02){record=prev;record.end=at+n.length}
    else{
     record={p:n.p,h:n.h,v:n.v,at,end:at+n.length,flat:n.flat}
     notes.push(record)
    }
    if(n.start)pending.set(k,record);else pending.delete(k)
   }
   for(const r of current.rests)rests.push({...r,at:base+r.at})
  }
  base+=width
  if(bar.times&&pass<bar.times){pass++;i=start;afterRepeat=false;continue}
  if(bar.times)afterRepeat=true
  i++
 }
 if(!notes.length)throw Error('Cette piste ne contient aucune note jouable.')
 timing.sort((a,b)=>a.at-b.at)
 if(!timing.length||timing[0].at>0)timing.unshift({at:0,bpm:96})
 let prev={at:0,t:0,bpm:96}
 for(const e of timing){e.t=prev.t+(e.at-prev.at)*60/prev.bpm;prev=e}
 function sec(q){
  let l=0,r=timing.length
  while(l+1<r){const i=(l+r)>>>1;if(timing[i].at<=q)l=i;else r=i}
  return timing[l].t+60*(q-timing[l].at)/timing[l].bpm
 }
 const ordered=notes.map(n=>({p:n.p,h:n.h,v:n.v,t:sec(n.at),d:sec(n.end)-sec(n.at),beats:n.end-n.at,flat:n.flat})).sort((a,b)=>a.t-b.t||a.p-b.p)
 const result=ordered.filter((n,i)=>!i||ordered[i-1].p!==n.p||Math.abs(ordered[i-1].t-n.t)>.0001)
 return {notes:result,bpm:Math.round(timing[0].bpm),timing,beats:bars[0].num*4/bars[0].den,
 bars:bars.map(b=>({...b,t:sec(b.at)})),rests:rests.map(r=>({...r,t:sec(r.at)})).sort((a,b)=>a.t-b.t),
 changes:changes.map(c=>({name:c.name,t:sec(c.at)})),end:sec(base),estimated:!score.all.some(p=>p.bars.some(b=>b.directions.length))}
}
